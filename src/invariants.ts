/**
 * What must always be true of the game, however it has been played: the
 * rules that, broken, are a bug whatever the feature was.
 *
 * Every part fits with the others there, and the tray is never overdrawn.
 * Locked and solved are what the rules say of the plate. Every angle is a
 * number, and on a plate that is not locked every two wheels that mesh are in
 * each other's teeth, turning or not. The undo list is within its limit. The
 * save has the plate that is on the table, and no record better than can be.
 *
 * Checked by the fuzzer after everything it does, by the test API on asking,
 * and by the unit tests. Each broken rule is a line saying what and where.
 */
import { UNDO_LIMIT, type Game } from './game';
import { follow, TEETH } from './phase';
import type { SavedPart } from './progress';
import { fits, meshes, solved, speeds, type Part } from './train';

const TURN = Math.PI * 2;
/** How far out of its gap a tooth may be, in teeth. */
const CLOSE = 0.01;
const SPRING: Part = { hole: 0, tier: 0, size: 1 };

export function checkInvariants(game: Game): string[] {
  const out: string[] = [];
  const { level, placed, motion, progress } = game;
  const name = ({ hole, tier, size }: Part) => `a ${size} at hole ${hole} tier ${tier}`;

  placed.forEach((part, i) => {
    const why = fits(
      level,
      placed.filter((_, k) => k !== i),
      part,
    );
    if (why) out.push(`${name(part)} does not fit: ${why}`);
  });

  const { tray } = level;
  if (tray.kind === 'budget') {
    if (placed.length > tray.cap) out.push(`${placed.length} wheels, over the cap of ${tray.cap}`);
  } else
    for (let size = 1; size <= 4; size++) {
      const has = tray.sizes.filter((s) => s === size).length,
        used = placed.filter((p) => p.size === size).length;
      if (used > has) out.push(`${used} wheels of size ${size}, and the tray has ${has}`);
    }

  const turning = speeds(level, placed);
  if (game.locked !== (turning === 'locked')) out.push(`locked is ${game.locked}, and the plate says otherwise`);
  if (game.solved !== solved(level, placed)) out.push(`solved is ${game.solved}, and the plate says otherwise`);

  const angle = (p: Part) => (p.hole === SPRING.hole ? motion.spring : motion.angle(p.hole, p.tier));
  const figures = [motion.spring, ...placed.map(angle), ...motion.dials.flatMap((d) => [d.hand, d.frame])];
  if (!figures.every(Number.isFinite)) out.push(`an angle is not a number: ${figures.join(', ')}`);
  else if (turning !== 'locked' && !game.locked) {
    const wheels = [SPRING, ...placed];
    for (const a of wheels)
      for (const b of wheels) {
        if (!meshes(level, a, b)) continue;
        const pitch = TURN / (TEETH * b.size);
        const gap = follow(level, a, angle(a), b) - angle(b);
        const off = Math.abs(gap - Math.round(gap / pitch) * pitch) / pitch;
        if (off > CLOSE) out.push(`${name(b)} is ${off.toFixed(2)} of a tooth out of its teeth with ${name(a)}`);
      }
  }

  if (game.undoDepth > UNDO_LIMIT) out.push(`the undo list is ${game.undoDepth} long, over ${UNDO_LIMIT}`);

  const { save } = progress;
  const plates: Partial<Record<string, SavedPart[]>> = save.plates;
  const records: Partial<Record<string, number>> = save.solved;
  const saved = (plates[level.id] ?? []).map(([hole, tier, size]) => `${hole} ${tier} ${size}`).join();
  const table = placed.map((p) => `${p.hole} ${p.tier} ${p.size}`).join();
  if (save.at !== level.id) out.push(`the save is at ${save.at}, with ${level.id} on the table`);
  if (saved !== table) out.push(`the save has [${saved}], and the table [${table}]`);

  for (const { id } of game.levels) {
    const record = records[id],
      best = game.answers[id]?.[0]?.length;
    if (record !== undefined && best !== undefined && record < best)
      out.push(`the record on ${id} is ${record} wheels, and no answer has fewer than ${best}`);
  }
  return out;
}
