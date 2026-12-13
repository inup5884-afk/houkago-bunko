const readingTime = (() => {
  const prefix = 'houkago-reading-time-v1:';
  const sinceKey = prefix + 'since';
  const enabledKey = prefix + 'enabled';
  const leaseKey = prefix + 'lease';
  const rowPrefix = prefix + 'day:';
  const heartbeat = 5000;
  const idleLimit = 120000;
  const leaseDuration = heartbeat * 3;
  const eventLimit = 100;
  const dayRowLimit = 300;
  const storageLimit = 1200000;
  const kinds = ['main', 'night', 'side', 'study'];

  let installed = false;
  let failed = false;
  let tabId;
  let mode;
  let activeRow;
  let sequence = 0;
  let checkpoint;
  let lastInput;
  let presented = true;
  let focused = false;
  let lockPending = false;
  let releaseLock;
  let timer;
  let lastPruned;
  const dailyRows = new Map();
  const unsavedDays = new Set();

  function stored(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      failed = true;
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      failed = true;
      return false;
    }
  }

  function keys() {
    try {
      return Object.keys(localStorage).filter(key => key.startsWith(rowPrefix));
    } catch {
      failed = true;
      return [];
    }
  }

  function dayOf(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + month + '-' + day;
  }

  function earliestDay(now) {
    const date = new Date(now);
    date.setDate(date.getDate() - 89);
    return dayOf(date);
  }

  function prune(now) {
    const today = dayOf(new Date(now));
    if (lastPruned === today) return;
    const earliest = earliestDay(now);
    for (const key of keys()) {
      const day = key.slice(rowPrefix.length, rowPrefix.length + 10);
      if (day >= earliest) continue;
      try {
        localStorage.removeItem(key);
      } catch {
        failed = true;
      }
    }
    for (const day of dailyRows.keys()) {
      if (day < earliest) {
        dailyRows.delete(day);
        unsavedDays.delete(day);
      }
    }
    lastPruned = today;
  }

  function now() {
    return { wall: Date.now(), clock: performance.now() };
  }

  function enabled() {
    return stored(enabledKey, true) !== false;
  }

  function eligible(time) {
    return mode && presented && focused && document.visibilityState === 'visible' &&
      time.clock - lastInput < idleLimit && enabled();
  }

  function hasWebLocks() {
    return typeof navigator !== 'undefined' && typeof navigator.locks?.request === 'function';
  }

  function owns(time) {
    if (hasWebLocks()) return Boolean(releaseLock);
    const lease = stored(leaseKey, null);
    return lease?.owner === tabId && lease.expires > time.wall;
  }

  function stopOwning() {
    checkpoint = undefined;
    activeRow = undefined;
    if (releaseLock) {
      releaseLock();
      releaseLock = undefined;
    }
    if (!hasWebLocks() && stored(leaseKey, null)?.owner === tabId) {
      save(leaseKey, null);
    }
  }

  function tryOwning(time) {
    if (hasWebLocks()) {
      if (releaseLock || lockPending) return;
      lockPending = true;
      navigator.locks.request(prefix + 'active', { ifAvailable: true }, lock => {
        const acquired = now();
        if (!lock || !eligible(acquired)) return;
        checkpoint = acquired;
        return new Promise(resolve => { releaseLock = resolve; });
      }).catch(() => { failed = true; }).finally(() => { lockPending = false; });
      return;
    }

    // The short lease lets another tab take over if this tab disappears.
    const lease = stored(leaseKey, null);
    if (lease && lease.owner !== tabId && lease.expires > time.wall &&
      lease.expires <= time.wall + leaseDuration) return;
    if (!owns(time)) checkpoint = undefined;
    if (!save(leaseKey, { owner: tabId, expires: time.wall + leaseDuration })) return;
    if (!checkpoint && owns(time)) checkpoint = time;
  }

  function makeRow(id, day, wall) {
    return {
      id,
      day,
      start: wall,
      end: wall,
      ...mode,
      ms: 0,
      pages: 0,
      words: 0,
      right: 0,
      wrong: 0,
      events: []
    };
  }

  function rowAt(day, wall) {
    if (activeRow?.day === day) return activeRow;
    const row = makeRow(tabId + '-' + (++sequence), day, wall);
    if (!dailyRows.has(day)) dailyRows.set(day, []);
    dailyRows.get(day).push(row);
    activeRow = row;
    return row;
  }

  function compact(rows) {
    if (rows.length <= dayRowLimit) return;
    const groups = new Map();
    for (const row of rows.splice(0, Math.floor(dayRowLimit * 0.6))) {
      const key = row.volume + ':' + row.kind;
      const previous = groups.get(key);
      if (previous) {
        previous.start = Math.min(previous.start, row.start);
        previous.end = Math.max(previous.end, row.end);
        for (const field of ['ms', 'pages', 'words', 'right', 'wrong']) {
          previous[field] += row[field];
        }
        previous.events.push(...row.events);
      } else {
        groups.set(key, row);
      }
    }
    rows.unshift(...groups.values());
  }

  function storeRows(key, rows) {
    try {
      const encoded = JSON.stringify(rows);
      let size = key.length + encoded.length;
      const otherKeys = keys().filter(other => other !== key).sort();
      const sizes = otherKeys.map(other => other.length + (localStorage.getItem(other)?.length ?? 0));
      for (const length of sizes) size += length;
      for (let index = 0; size > storageLimit && index < otherKeys.length; index++) {
        localStorage.removeItem(otherKeys[index]);
        size -= sizes[index];
      }
      localStorage.setItem(key, encoded);
      return true;
    } catch {
      failed = true;
      return false;
    }
  }

  function persist(day) {
    const rows = dailyRows.get(day);
    compact(rows);
    const details = rows.flatMap(row => row.events).sort((a, b) => a.at - b.at);
    if (details.length > eventLimit) {
      const recent = new Set(details.slice(-eventLimit));
      for (const row of rows) row.events = row.events.filter(detail => recent.has(detail));
    }
    if (storeRows(rowPrefix + day + ':' + tabId, rows)) unsavedDays.delete(day);
    else unsavedDays.add(day);
  }

  function interval(time) {
    if (!checkpoint || !enabled() || !owns(time)) return;
    const elapsed = time.clock - checkpoint.clock;
    const wallElapsed = time.wall - checkpoint.wall;
    // Drop suspended intervals and wall-clock jumps, including clock rollback.
    if (elapsed <= 0 || elapsed > heartbeat * 2 || wallElapsed <= 0 ||
      Math.abs(elapsed - wallElapsed) > 2000) return;
    const duration = Math.floor(Math.min(wallElapsed, elapsed,
      lastInput + idleLimit - checkpoint.clock));
    if (duration > 0) return { start: checkpoint.wall, end: checkpoint.wall + duration };
  }

  function split({ start, end }, visit) {
    while (start < end) {
      const date = new Date(start);
      const day = dayOf(date);
      date.setHours(24, 0, 0, 0);
      const until = Math.min(end, date.getTime());
      visit(day, start, until);
      start = until;
    }
  }

  function flush(time) {
    const period = interval(time);
    if (period) {
      split(period, (day, start, end) => {
        const row = rowAt(day, start);
        row.ms += end - start;
        row.end = Math.max(row.end, end);
        persist(day);
      });
    } else if (checkpoint && (time.wall < checkpoint.wall ||
      time.clock - checkpoint.clock > heartbeat * 2)) {
      activeRow = undefined;
    }
    if (checkpoint) checkpoint = time;
  }

  function update(time) {
    if (eligible(time)) tryOwning(time);
    else if (checkpoint || releaseLock || activeRow) stopOwning();
  }

  function input() {
    const time = now();
    flush(time);
    if (time.clock - lastInput >= idleLimit) activeRow = undefined;
    lastInput = time.clock;
    update(time);
  }

  function visibility() {
    const time = now();
    flush(time);
    const previouslyFocused = focused;
    focused = document.visibilityState === 'visible' && document.hasFocus();
    if (focused && !previouslyFocused) lastInput = time.clock;
    update(time);
  }

  function install() {
    if (installed) return;
    installed = true;
    const time = now();
    tabId = globalThis.crypto?.randomUUID?.() || time.wall + '-' + Math.random().toString(36).slice(2);
    if (!stored(sinceKey, 0)) save(sinceKey, time.wall);
    prune(time.wall);
    visibility();

    function tick() {
      const current = now();
      flush(current);
      prune(current.wall);
      update(current);
      timer = setTimeout(tick, heartbeat);
    }

    timer = setTimeout(tick, heartbeat);
    for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
      window.addEventListener(event, input, { capture: true, passive: true });
    }
    window.addEventListener('focus', visibility);
    window.addEventListener('blur', () => {
      flush(now());
      focused = false;
      stopOwning();
    });
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', () => {
      clearTimeout(timer);
      flush(now());
      presented = false;
      stopOwning();
    });
    window.addEventListener('pageshow', () => {
      if (presented) return;
      presented = true;
      lastInput = now().clock;
      visibility();
      timer = setTimeout(tick, heartbeat);
    });
    window.addEventListener('storage', change => {
      if (change.key !== enabledKey && change.key !== null) return;
      // Discard the current interval if another tab disabled recording.
      if (!enabled()) stopOwning();
      else input();
    });
  }

  function set(volume, kind) {
    if (!installed) return;
    const time = now();
    flush(time);
    if (mode?.volume !== volume || mode?.kind !== kind || time.clock - lastInput >= idleLimit) {
      activeRow = undefined;
      checkpoint = undefined;
    }
    mode = Number.isInteger(volume) && volume >= 0 && volume <= 29 && kinds.includes(kind)
      ? { volume, kind }
      : undefined;
    lastInput = time.clock;
    if (mode && eligible(time) && owns(time) && !checkpoint) checkpoint = time;
    update(time);
  }

  function event(type, label) {
    if (!installed || typeof type !== 'string' || !type) return;
    input();
    const time = now();
    if (!eligible(time)) return;
    const day = dayOf(new Date(time.wall));
    const row = rowAt(day, time.wall);
    row.end = Math.max(row.end, time.wall);
    if (type === 'page') row.pages++;
    else {
      if (type === 'word') row.words++;
      if (type === 'right') row.right++;
      if (type === 'wrong') row.wrong++;
      row.events.push({ at: time.wall, type: type.slice(0, 32), label: String(label ?? '').slice(0, 160) });
    }
    persist(day);
  }

  function enable(value) {
    if (!installed || typeof value !== 'boolean' || value === enabled()) return;
    const time = now();
    if (!value) flush(time);
    if (!save(enabledKey, value)) return;
    if (value) input();
    else stopOwning();
  }

  function read() {
    const wall = Date.now();
    const earliest = earliestDay(wall);
    const latest = dayOf(new Date(wall));
    const rows = new Map();
    const storedDays = new Set(keys());
    for (const key of storedDays) {
      const day = key.slice(rowPrefix.length, rowPrefix.length + 10);
      if (day < earliest || day > latest) continue;
      const saved = stored(key, []);
      if (Array.isArray(saved)) saved.forEach(row => rows.set(row.id, row));
    }
    for (const [day, group] of dailyRows) {
      if (day < earliest || day > latest ||
        (!unsavedDays.has(day) && !storedDays.has(rowPrefix + day + ':' + tabId))) continue;
      for (const row of group) rows.set(row.id, { ...row, events: row.events.map(detail => ({ ...detail })) });
    }
    const period = installed && enabled() && interval(now());
    if (period) {
      let nextSequence = sequence;
      split(period, (day, start, end) => {
        const current = activeRow?.day === day && rows.get(activeRow.id);
        const row = current || makeRow(tabId + '-' + (++nextSequence), day, start);
        row.ms += end - start;
        row.end = Math.max(row.end, end);
        rows.set(row.id, row);
      });
    }
    const since = stored(sinceKey, 0);
    const recording = enabled();
    return { since, enabled: recording, failed, rows: [...rows.values()].sort((a, b) => a.start - b.start) };
  }

  return { install, set, event, enable, read };
})();
