// Metres in world space. Walking forward decreases Z.
export const hallX = 18;
export const hallZ = -46;
export const clubZ = -66.5;
export const fireZ = -45.5;
export const courtRadius = 6.15;
export const forkZ = -30.7;
export const pathRadius = 6;
export const crossZ = -20.8;
export const beds = [
  [17.1, -19],
  [21.5, -29],
  [11.3, -37.5],
  [11.9, -23.1],
  [9.3, -51.3],
  [18.7, -56],
  [21.5, -63],
  [13.6, clubZ],
] as const;

export const inWestForest = (x: number, z: number) => x < -24.8 && x >= -55 && z >= -40 && z <= -18;
