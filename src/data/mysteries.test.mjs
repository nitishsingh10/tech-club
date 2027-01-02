import assert from 'node:assert/strict';
import test from 'node:test';
import { guides, guideIds, lines } from './guides.ts';
import {
  allEyes,
  activeQuest,
  canAccept,
  acceptWatch,
  checkpoints,
  nextQuest,
  equipped,
  guideHint,
  hintKey,
  observatoryOpen,
  carry,
  lightBeacon,
  turnEye,
  relayTime,
  combination,
  completed,
  discover,
  fresh,
  readJournal,
  ready,
  saveJournal,
} from './mysteries.ts';

const startWatch = acceptWatch(fresh, 'akari');
function play(...steps) {
  return steps.reduce((journal, id) => discover(journal, id)[0], startWatch);
}

test('A wrong disc breaks the thread but preserves discoveries', () => {
  const failed = play('bell', 'sun', 3, 0, 2);
  assert.deepEqual(failed, { ...startWatch, bell: true });
  assert.equal(play('bell', 3, 3, 0).thread, 2);
  assert.equal(play('bell', 3, 0, 1, 2, 0).thread, 4);
});

test('The vault needs all discoveries and alternates sun and steel digits', () => {
  for (const missing of ['bell', 'sun', 'blade', 2]) {
    assert.equal(
      ready(play(...['bell', 3, 0, 1, 2, 'sun', 'blade'].filter((id) => id !== missing))),
      false,
    );
  }
  const j = play('bell', 3, 0, 1, 2, 'blade', 'sun');
  assert.equal(ready(j), true);
  assert.deepEqual(completed(j), [true, true, false, false, false, false]);
  assert.equal(combination, '8347');
});

test('Reload restores the festival only after the lock has been opened', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let saved;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => saved,
      setItem: (_, value) => {
        saved = value;
      },
    },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  const winner = {
    ...play('bell', 3, 0, 1, 2, 'blade', 'sun'),
    open: true,
    contracts: 3,
    fires: 7,
    eyes: 31,
    relay: true,
  };
  for (const contracts of [4, 5, 6, 7]) {
    saveJournal({ ...winner, contracts });
    assert.deepEqual(readJournal(), winner);
  }
  saveJournal({ ...winner, grove: 3, disabled: 511 });
  assert.deepEqual(readJournal(), { ...winner, disabled: 63 });
  assert.equal(observatoryOpen(readJournal()), true);
  saveJournal({ ...winner, grove: 2, fires: 3 });
  assert.equal(activeQuest(readJournal()), 4);
  saveJournal(winner);
  assert.deepEqual(readJournal(), winner);
  saved = '{"open":true,"thread":9,"lanterns":true}';
  assert.deepEqual(readJournal(), fresh);
  saved = '{"bell":true,"eyes":64,"fires":4,"accepted":"yes"}';
  assert.deepEqual(readJournal(), { ...fresh, bell: true });
  saved = '{"bell":true,"thread":4}';
  assert.deepEqual(readJournal(), { ...fresh, bell: true, thread: 4 });
  saved = JSON.stringify({
    ...winner,
    contracts: undefined,
    accepted: true,
    lanterns: false,
    disabled: undefined,
  });
  assert.deepEqual(readJournal(), { ...winner, disabled: 4 });
  saved = 'bad data';
  assert.deepEqual(readJournal(), fresh);
});

test('The five eyes wrap at both ends and the original arrangement has a solution', () => {
  assert.equal(turnEye(0, 0), 19);
  assert.equal(turnEye(0, 4), 25);
  const states = new Set([fresh.eyes]);
  for (let i = 0; i < 5; i++)
    for (const state of [...states]) {
      const next = turnEye(state, i);
      assert.equal(turnEye(next, i), state);
      states.add(next);
    }
  assert.equal(states.has(allEyes), true);
  assert.equal(completed({ ...fresh, eyes: allEyes })[3], true);
});

const unlocked = { ...play('bell', 3, 0, 1, 2, 'sun', 'blade'), open: true };
const cave = acceptWatch(unlocked, 'ren');
const rooftops = { ...cave, eyes: allEyes };

test('Akari starts the chain and Ren requires the open lock', () => {
  assert.equal(activeQuest(fresh), -1);
  assert.equal(acceptWatch(fresh, 'ren'), fresh);
  assert.equal(discover(fresh, 'bell')[0], fresh);
  assert.equal(activeQuest(startWatch), 0);
  assert.equal(play('sun', 'blade', 3), startWatch);
  assert.equal(canAccept(play('bell', 3, 0, 1, 2, 'blade', 'sun'), 'ren'), false);
  assert.equal(nextQuest(unlocked), 3);
  assert.equal(activeQuest(unlocked), -1);
  assert.equal(activeQuest(cave), 3);
  assert.equal(lightBeacon(cave, 'west')[0], cave);
  assert.equal(activeQuest({ ...cave, thread: 3, relay: true }), 1);
});
test('The west fire must lead to the east, then the summit', () => {
  assert.equal(lightBeacon(rooftops, 'east')[0], rooftops);
  const [one] = lightBeacon(rooftops, 'west');
  assert.equal(lightBeacon(one, 'summit')[0], one);
  const [both] = lightBeacon(one, 'east');
  assert.equal(activeQuest(both), 4);
  assert.equal(activeQuest(lightBeacon(both, 'summit')[0]), 5);
  assert.equal(lightBeacon({ ...rooftops, fires: 2 }, 'west')[0].fires, 3);
});
test('Both rings, bridge and gate must be crossed in order and within the time limit', () => {
  const start = { left: relayTime, step: 0 };
  for (const checkpoint of checkpoints.slice(1)) assert.equal(carry(start, 1, ...checkpoint).step, 0);
  const bridge = checkpoints.slice(0, 3).reduce((run, point) => carry(run, 4, ...point), start);
  assert.deepEqual(bridge, { left: relayTime - 12, step: 3 });
  assert.equal(carry(bridge, bridge.left, 0, 0), 'lost');
  assert.equal(carry(bridge, bridge.left - 0.1, 0, 0), 'won');
});
test('Finishing the ember run opens the mirror with no further objectives', () => {
  const before = { ...rooftops, fires: 7 };
  assert.equal(activeQuest(before), 5);
  const after = { ...before, relay: true };
  assert.equal(nextQuest(after), 6);
  assert.equal(activeQuest(after), -1);
  assert(observatoryOpen(after));
});

const finished = {
  ...play('bell', 3, 0, 1, 2, 'sun', 'blade'),
  contracts: 3,
  relay: true,
  eyes: 31,
  open: true,
  fires: 7,
};

test('Each reward can be turned off independently without losing the observatory', () => {
  for (let i = 0; i < 6; i++) {
    const toggled = { ...finished, disabled: 1 << i };
    assert.equal(observatoryOpen(toggled), true);
    for (let other = 0; other < 6; other++) {
      assert.equal(equipped(toggled, other), i !== other);
      assert.equal(equipped({ ...finished, contracts: 0 }, other), false);
    }
  }
});

test('The moon mirror needs every mission and both guards', () => {
  for (const missing of [
    { bell: false },
    { thread: 3 },
    { open: false },
    { eyes: 30 },
    { relay: false },
    { fires: 3 },
    { contracts: 1 },
    { contracts: 2 },
  ]) {
    assert.equal(observatoryOpen({ ...finished, ...missing }), false);
  }
});

test('Only rewards from the guide you visited are active', () => {
  for (const [bit, missions] of [
    [1, [0, 1, 2]],
    [2, [3, 4, 5]],
  ]) {
    for (let i = 0; i < 6; i++)
      assert.equal(equipped({ ...finished, contracts: bit }, i), missions.includes(i));
  }
});

test('Returning guides use the next unfinished step as their clue', () => {
  assert.match(guideHint(play('bell', 3, 0), 1), /blades/);
  assert.match(guideHint(play('bell', 3, 0, 1, 2, 'sun'), 2), /sword/);
  assert.equal(hintKey({ ...fresh, fires: 3 }, 4), 'summit');
  assert.match(guideHint({ ...fresh, fires: 3 }, 4), /moon.*west wall/);
  assert.match(guideHint({ ...fresh, eyes: turnEye(allEyes, 0) }, 3), /One touch/);
});

test('The two guards cover all six missions with text hints', () => {
  assert.equal(guideIds.length, 2);
  assert.deepEqual(guideIds.flatMap((id) => guides[id].tasks).sort(), [0, 1, 2, 3, 4, 5]);
  for (const id of guideIds) {
    for (const key of ['hello', 'offer', 'back', 'one', 'thanks', 'finish']) assert.ok(lines[id][key]);
    for (const task of guides[id].tasks) {
      for (const progress of [
        fresh,
        finished,
        { ...fresh, bell: true },
        { ...fresh, bell: true, thread: 4 },
      ])
        assert.ok(guideHint(progress, task));
    }
  }
});
