export const places = [
  {
    id: 'gate',
    name: 'Sanctuary Gate',
    section: 'Home',
  },
  {
    id: 'nexus',
    name: 'The Nexus',
    section: 'About',
  },
  {
    id: 'domains',
    name: 'Domain Court',
    section: 'Domains',
  },
  {
    id: 'dojo',
    name: 'Coding Dojo',
    section: 'Events',
  },
  {
    id: 'garuda',
    name: 'Garuda Hall',
    section: 'Programs',
  },
  {
    id: 'clubhouse',
    name: 'Clubhouse',
    section: 'Clubhouse',
  },
];

export type Panel =
  | 'voyagers'
  | 'builders'
  | 'map'
  | 'journal'
  | 'conversation'
  | 'tourEnd'
  | 'iris'
  | 'vault'
  | 'controls'
  | 'join'
  | 'register'
  | 'detail'
  | 'room'
  | 'menu'
  | null;
