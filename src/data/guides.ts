export const guides = {
  akari: {
    name: 'Akari',
    location: 'in the ivory mask',
    title: 'Keeper of the bridge',
    x: -0.93,
    z: 3.08,
    yaw: 0.34,
    color: '#ffb58e',
    bit: 1,
    tasks: [0, 1, 2],
  },
  ren: {
    name: 'Ren',
    location: 'in the midnight mask',
    title: 'River scout',
    x: 2.27,
    z: 3.05,
    yaw: -0.63,
    color: '#8ee4f2',
    bit: 2,
    tasks: [3, 4, 5],
  },
} as const;
export type Guide = keyof typeof guides;
export const guideIds = Object.keys(guides) as Guide[];
export const patrons: Guide[] = [];
for (const id of guideIds) for (const task of guides[id].tasks) patrons[task] = id;
export const gifts = [
  ['Lantern moth', 'A golden companion flutters beside you.'],
  ['Gilded steps', 'Your footfalls send rings of light across the ground.'],
  ['Sky lanterns', 'A procession of lanterns floats over the sanctuary.'],
  ['River stars', 'Blue fireflies gather over the river and in the grotto.'],
  ['Second wind', 'Press Jump again in midair for a second leap outdoors.'],
  ['Ember stride', 'Move 25% faster on the outdoor paths.'],
];

export const lines: Record<Guide, Record<string, string>> = {
  akari: {
    hello: 'The bell has fallen silent. Even the thread that binds the court is coming undone.',
    offer:
      'Ring the bell, weave the thread through the four monuments, then find what the fire guards. The first two will help you open the last.',
    back: 'Which part of the trail have you lost?',
    one: 'I can see the thread catching the light again. Where do you need a hand?',
    thanks: 'The lock is open. Take the lantern light to Ren, the guard in the midnight mask.',
    finish: 'The moon mirror is open. Walk around the table and look at the back wall.',
    bell: 'Halfway across the bridge, turn away from the falls. Jump for the red cord.',
    thread: 'Start at Open Source. Check the brass on the back of each monument.',
    web: 'The branch is holding. Where would a spider stretch its web?',
    blades: 'Two strands tied. Now look for the crossed blades.',
    mind: 'One end left. Follow it to the mind that learns.',
    missingBell: 'Before you can open the lock, wake the bell on the bridge.',
    missingThread: 'The lock will stay closed until the thread binds all four monuments.',
    blade: 'Read the stand beneath the sword in the dojo.',
    sun: 'Read the little sun between the desks in Garuda Hall.',
    lock: 'Stand behind the fire. Alternate the digits of the sun and the sword. Start with the sun.',
    pair: 'Read the little sun in Garuda Hall, and the sword stand in the dojo.',
  },
  ren: {
    hello: 'Last night I dropped my torch at the falls. Five eyes blinked back at me through the water.',
    offer:
      'Your lantern lights the way behind the falls. Wake the eyes there. They guard the way to the roofs. Light all three watchfires to kindle the last ember.',
    back: 'Where did you get stuck?',
    one: 'You’ve made a start. Which trail are you following now?',
    thanks: 'The watchfires are burning and the river shines again. I owe you one.',
    finish: 'See that mirror behind the table? Go through it and turn the star wheel.',
    cave: 'Follow the bank on the courtyard side. Jump across the wet rocks, then walk right through the spray.',
    eyes: 'Work backwards. Which three eyes would you want dark just before your last move?',
    near: 'One touch left. Find the middle of the three dark eyes. Count around the circle.',
    run: 'From the torch east of the fire, cut west through the first ring, east through the second, then cross the bridge and gate.',
    sky: 'Face the little brass moon near the back of the dojo’s courtyard wall. Release the catch, then climb.',
    east: 'The west flame is burning. Follow the courtyard side of Garuda Hall toward the clubhouse.',
    west: 'I see the east flame. Try the far end of the dojo wall facing the fire.',
    summit:
      'Both halls are lit. Find the last brass moon along the west wall of the clubhouse, just past the middle.',
  },
};
