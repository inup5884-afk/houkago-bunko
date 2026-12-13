const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'reading-time.js'), 'utf8');

function fixture(start = new Date(2026, 11, 13, 10).getTime()) {
  const data = {};
  const timers = new Map();
  const tabs = [];
  let wall = start;
  let clock = 0;
  let nextTimer = 0;
  let broken = false;

  function listeners() {
    const handlers = {};
    return {
      addEventListener(name, fn) { (handlers[name] ||= []).push(fn); },
      dispatch(name, value) { for (const fn of handlers[name] || []) fn(value); }
    };
  }

  function makeTab(focused = true, locks) {
    const window = listeners();
    tabs.push(window);
    const document = {
      ...listeners(),
      visibilityState: 'visible',
      hasFocus: () => focused
    };
    const methods = {
      getItem: key => data[key] ?? null,
      setItem(key, value) {
        if (broken) throw new Error('Storage is full');
        data[key] = value;
      },
      removeItem(key) { delete data[key]; }
    };
    const localStorage = new Proxy(data, {
      get(target, key) { return methods[key] ?? target[key]; }
    });
    const tab = vm.runInNewContext(source + '\nreadingTime', {
      Date: class extends Date { static now() { return wall; } },
      performance: { now: () => clock },
      window,
      document,
      localStorage,
      navigator: locks ? { locks } : {},
      setTimeout(fn, delay) {
        timers.set(++nextTimer, { fn, at: clock + delay });
        return nextTimer;
      },
      clearTimeout(id) { timers.delete(id); }
    });
    tab.install();
    return {
      ...tab,
      focus(value) {
        focused = value;
        window.dispatch(value ? 'focus' : 'blur');
      },
      visible(value) {
        document.visibilityState = value ? 'visible' : 'hidden';
        document.dispatch('visibilitychange');
      },
      show(value) { window.dispatch(value ? 'pageshow' : 'pagehide'); },
      input() { window.dispatch('keydown'); }
    };
  }

  function advance(milliseconds, runTimers = true) {
    const end = clock + milliseconds;
    while (runTimers) {
      const due = [...timers].filter(([, timer]) => timer.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      const [id, timer] = due;
      const time = Math.max(clock, timer.at);
      wall += time - clock;
      clock = time;
      timers.delete(id);
      timer.fn();
    }
    wall += end - clock;
    clock = end;
  }

  return {
    makeTab, advance, data,
    rollback(ms) { wall -= ms; },
    storageFailure() { broken = true; },
    sync() { for (const window of tabs) window.dispatch('storage', { key: 'houkago-reading-time-v1:enabled' }); }
  };
}

const sum = (tab, key = 'ms') => tab.read().rows.reduce((value, row) => value + row[key], 0);

function testMain() {
  const main = fixture();
  const game = main.makeTab();
  const since = game.read().since;
  game.set(1, 'main');
  game.event('page', 'first page');
  main.advance(60000);
  game.event('word', '縁側');
  main.advance(125000);
  assert.equal(sum(game), 180000);
  assert.equal(sum(game, 'pages'), 1);
  assert.equal(sum(game, 'words'), 1);
  assert.equal(game.read().rows[0].events[0].label, '縁側');
  game.input();
  main.advance(2100);
  const snapshot = JSON.stringify(main.data);
  assert.equal(sum(game), 182100);
  assert.equal(JSON.stringify(main.data), snapshot);
  const projectedId = game.read().rows.at(-1).id;
  game.visible(false);
  assert.equal(game.read().rows.at(-1).id, projectedId);
  main.advance(30000);
  game.event('choice', 'hidden');
  game.visible(true);
  main.advance(1900);
  game.focus(false);
  main.advance(68000);
  assert.equal(sum(game), 184000);
  game.focus(true);
  main.advance(1000);
  game.show(false);
  main.advance(26000);
  game.show(true);
  main.advance(1700);
  game.set(8, 'night');
  game.event('choice', '残る');
  main.advance(3500);
  game.set(0, 'study');
  game.event('right', 'Question');
  game.event('wrong', 'Another question');
  main.advance(1000);
  game.set(0, '');
  assert.equal(sum(game), 191200);
  assert.equal(sum(game, 'right'), 1);
  assert.equal(sum(game, 'wrong'), 1);
  assert.equal(game.read().rows.at(-2).kind, 'night');
  assert.equal(game.read().rows.at(-1).volume, 0);
  game.enable(false);
  assert.equal(game.read().enabled, false);
  const reopened = main.makeTab(false);
  assert.equal(reopened.read().since, since);
  assert.equal(reopened.read().enabled, false);
  assert.equal(sum(reopened), 191200);
}

function testDayBoundary() {
  const local = new Date(2026, 11, 12, 23, 59, 58).getTime();
  const midnight = fixture(local);
  const game = midnight.makeTab();
  game.set(12, 'side');
  midnight.advance(5000);
  assert.deepEqual(Array.from(game.read().rows, row => [row.day, row.ms]), [
    ['2026-12-12', 2000], ['2026-12-13', 3000]
  ]);
  assert.equal(game.read().rows[0].end, game.read().rows[1].start);

  const cutoff = fixture();
  cutoff.data['houkago-reading-time-v1:day:2026-09-14:old'] = '[]';
  cutoff.data['houkago-reading-time-v1:day:2026-09-15:new'] = '[]';
  cutoff.makeTab();
  assert.equal(Object.keys(cutoff.data).some(key => key.includes('09-14')), false);
  assert.equal(Object.keys(cutoff.data).some(key => key.includes('09-15')), true);
}

function testTabHandoff() {
  const multiple = fixture();
  const first = multiple.makeTab();
  const second = multiple.makeTab();
  first.set(1, 'main');
  second.set(2, 'side');
  multiple.advance(15000);
  assert.equal(sum(first), 15000);
  first.focus(false);
  second.input();
  multiple.advance(5000);
  assert.equal(sum(first), 20000);
  assert.equal(first.read().rows.at(-1).volume, 2);
  first.enable(false);
  multiple.sync();
  multiple.advance(10000);
  assert.equal(sum(second), 20000);
  assert.equal(second.read().enabled, false);
  second.enable(true);
  multiple.sync();
  multiple.advance(3000);
  assert.equal(sum(second), 23000);
}

function testClockAndStorage() {
  const clock = fixture();
  const game = clock.makeTab();
  game.set(1, 'main');
  clock.advance(5000);
  clock.rollback(300000);
  clock.advance(5000);
  assert.equal(sum(game), 5000);
  clock.advance(3600000, false);
  game.input();
  assert.equal(sum(game), 5000);
  clock.advance(5000);
  assert.equal(sum(game), 10000);

  const full = fixture();
  const running = full.makeTab();
  running.set(3, 'main');
  for (let i = 0; i < 110; i++) running.event('word', String(i));
  const row = running.read().rows[0];
  assert.equal(row.events.length, 100);
  assert.equal(row.events[0].label, '10');
  assert.equal(row.words, 110);
  full.storageFailure();
  running.event('page', '');
  assert.equal(running.read().failed, true);
  assert.equal(sum(running, 'pages'), 1);
}

function testStorageBudget() {
  const local = fixture();
  const game = local.makeTab();
  const older = 'houkago-reading-time-v1:day:2026-12-11:older';
  const recent = 'houkago-reading-time-v1:day:2026-12-12:recent';
  local.data[older] = JSON.stringify('x'.repeat(610000));
  local.data[recent] = JSON.stringify('y'.repeat(610000));
  for (let i = 0; i < 310; i++) {
    game.set(i % 2 + 1, 'main');
    game.event('page', '');
    game.event('word', String(i));
    local.advance(100);
  }
  const { rows } = game.read();
  assert.equal(sum(game), 31000);
  assert.equal(sum(game, 'pages'), 310);
  assert.equal(sum(game, 'words'), 310);
  assert.equal(rows.reduce((total, row) => total + row.events.length, 0), 100);
  assert.ok(rows.length < 300);
  assert.equal(older in local.data, false);
  assert.equal(recent in local.data, true);
}

async function testWebLocks() {
  let held = false;
  const locks = {
    async request(name, options, work) {
      assert.equal(name, 'houkago-reading-time-v1:active');
      assert.equal(options.ifAvailable, true);
      await Promise.resolve();
      if (held) return work(null);
      held = true;
      try { await work({}); }
      finally { held = false; }
    }
  };
  const drain = () => new Promise(resolve => setImmediate(resolve));
  const multiple = fixture();
  const first = multiple.makeTab(true, locks);
  const second = multiple.makeTab(true, locks);
  first.set(4, 'main');
  second.set(5, 'side');
  await drain();
  multiple.advance(5000);
  assert.equal(sum(second), 5000);
  first.focus(false);
  await drain();
  second.input();
  await drain();
  multiple.advance(5000);
  assert.equal(sum(first), 10000);
  assert.equal(first.read().rows.at(-1).volume, 5);
}

async function run() {
  testMain();
  testDayBoundary();
  testTabHandoff();
  testClockAndStorage();
  testStorageBudget();
  await testWebLocks();
  console.log('Reading time tests passed.');
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
