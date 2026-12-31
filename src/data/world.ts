export const places = [
  {
    id: 'gate',
    name: 'Sanctuary Gate',
    section: 'Home',
    challenge: {
      title: 'Open the gate',
      question: 'The lock counts in binary. Which decimal number does 1011 represent?',
      choices: ['9', '11', '13'],
      answer: 1,
      hint: 'The place values from left to right are 8, 4, 2 and 1.',
      explanation: 'The three active bits give you 8 + 2 + 1, or 11.',
    },
  },
  {
    id: 'nexus',
    name: 'The Nexus',
    section: 'About',
    challenge: {
      title: 'Cross the bridge',
      question: 'A stack receives A, then B, then C. Which item comes out on the first pop?',
      choices: ['A', 'B', 'C'],
      answer: 2,
      hint: 'Picture a stack of plates.',
      explanation: 'Stacks follow last in, first out. C is on top.',
    },
  },
  {
    id: 'domains',
    name: 'Domain Court',
    section: 'Domains',
    challenge: {
      title: 'Decode the cube',
      question:
        'A cube has 8 vertices. If you connect every pair of vertices exactly once, how many connections are there?',
      choices: ['12', '28', '56'],
      answer: 1,
      hint: 'Each vertex connects to seven others. Count each connection only once.',
      explanation: 'There are 8 × 7 endpoints. Each connection has two ends, so there are 28 connections.',
    },
  },
  {
    id: 'dojo',
    name: 'Coding Dojo',
    section: 'Events',
    challenge: {
      title: 'Find the target',
      question: 'How many times do you need to halve 64 possibilities to narrow them down to one?',
      choices: ['6', '8', '32'],
      answer: 0,
      hint: 'Write down the powers of two from 1 to 64.',
      explanation: 'Six halvings take you from 64 to 32, 16, 8, 4, 2 and finally 1.',
    },
  },
  {
    id: 'garuda',
    name: 'Garuda Hall',
    section: 'Programs',
    challenge: {
      title: 'Find your desk',
      question: 'You want a guided session on a topic you choose. Which desk takes learning requests?',
      choices: ['Core Builders', 'Voyagers'],
      answer: 1,
      hint: 'Look for the compass on the right.',
      explanation:
        'Voyagers guides your learning. Core Builders brings teams together for projects and competitions.',
    },
  },
  {
    id: 'clubhouse',
    name: 'Clubhouse',
    section: 'Clubhouse',
    challenge: {
      title: 'Find the shortest route',
      question:
        'Each staircase in a building connects two floors. Which algorithm finds a route with the fewest staircases when every crossing costs one step?',
      choices: ['Breadth-first search', 'Binary search', 'Merge sort'],
      answer: 0,
      hint: 'Explore all rooms one step away before checking those two steps away.',
      explanation:
        'Breadth-first search visits nodes in order of their distance from the start in an unweighted graph.',
    },
  },
];

export type Panel =
  | 'voyagers'
  | 'builders'
  | 'map'
  | 'controls'
  | 'quest'
  | 'join'
  | 'register'
  | 'detail'
  | 'room'
  | 'menu'
  | null;
