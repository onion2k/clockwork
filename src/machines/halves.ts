/** What each half of a machine is painted: the spring's red, as its ruby is, and the last wheel's blue, as its sapphire is; and another last wheel's yellow. */
import type { Finish } from '../finishes';

/** A lacquer over metal, so that what is cut in it still shines. */
export const HALF: readonly [Finish, Finish, Finish] = [
  { albedo: [0.62, 0.05, 0.035], roughness: 0.34, surface: { metal: 0.75, coat: 0.5, coatRoughness: 0.25 } },
  { albedo: [0.05, 0.17, 0.6], roughness: 0.34, surface: { metal: 0.75, coat: 0.5, coatRoughness: 0.25 } },
  { albedo: [0.82, 0.5, 0.03], roughness: 0.34, surface: { metal: 0.6, coat: 0.5, coatRoughness: 0.25 } },
];
