import { DOMAINS } from '../data/clubData.ts';

export const topics = ['Cross-domain', ...DOMAINS.map((d) => d.name)];
export const formats = ['Guided walkthrough', 'Hands-on workshop', 'Mentor guidance'] as const;
export interface Post {
  id: string;
  name: string;
  text: string;
  topic: string;
  kind: 'Team';
  parent: string;
}
export function removeThread<T extends Post>(posts: T[], id: string) {
  return posts.filter((p) => p.id !== id && p.parent !== id);
}
