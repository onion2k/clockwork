/**
 * A garden with no pattern in it: what says how it is to be raked, the stones a wrong rake has run over, and what the
 * levels gate refuses of one, for a player with only the stones to go by.
 */
import { describe, expect, it } from 'vitest';
import { idle, missed } from '../scripts/levels';
import type { Finish } from '../src/finishes';
import { Drawing, type Swung } from '../src/drawing';
import { guideOf, isCranked, readLevel, type CrankedPlan, type Level, type SlatePlan } from '../src/level';
import { LEVELS } from '../src/levels';
import { drawSand } from '../src/machines/sand';
import { SPRING_SPEED } from '../src/motion';
import { Rig } from '../src/rig';
import { gap, garden, level as plate } from './plates';

const DT = 1 / 60;

/** The garden's rig with this for its stones and the rest. */
const withGarden = (more: object, guide = 'stones'): Level => {
  const there = garden(),
    rig = there.rig as SlatePlan;
  return readLevel({ ...there, rig: { ...rig, garden: { ...rig.garden, guide, ...more } } });
};

/** A rig that is stepped as the page does it. */
function run(level: Level) {
  const rig = new Rig();
  rig.opened(level);
  let spring = 0;
  const go = (seconds: number, speed: number, { right = false, still = false, found = false } = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      if (!still) spring += SPRING_SPEED * DT;
      rig.step(DT, spring, speed, right ? (found ? Infinity : 0) : -1, 0);
    }
  };
  const drawing = rig.drawing!;
  return { go, drawing, crank: drawing.cranks[0] };
}
const marked = (drawing: Drawing) => drawing.over.flatMap((on, i) => (on ? [i] : []));
/** How far up the one rake is. */
const up = (drawing: Drawing, crank: Swung) => crank.up(crank.plan.pens[0], drawing.at);

describe('what guides a garden', () => {
  it('is the pattern pressed in it where nothing is said, and what is said where it is', () => {
    expect((garden().rig as SlatePlan).garden!.guide).toBe('pressed');
    for (const guide of ['pressed', 'arrows', 'stones'] as const) {
      expect((garden(guide).rig as SlatePlan).garden!.guide).toBe(guide);
      expect(guideOf(garden(guide))).toBe(guide);
      expect(readLevel(garden(guide))).toEqual(garden(guide));
    }
    expect(guideOf(garden())).toBe('pressed');
    expect(readLevel(garden())).toEqual(garden());
  });
  it('is refused by name where it is none there is', () => {
    for (const guide of ['moss', '', 1, null])
      expect(() => withGarden({ guide }, guide as string)).toThrow(/guided by nothing there is/);
  });
  it('is the pattern on every level with no garden, whatever it has', () => {
    expect(guideOf(plate('first-turn'))).toBe('pressed');
    const bare = LEVELS.filter(({ rig }) => !(rig && isCranked(rig) && rig.garden));
    expect(bare.length).toBeGreaterThan(0);
    for (const level of bare) expect(guideOf(level), level.id).toBe('pressed');
  });
});

describe('the sand of a garden with no pattern', () => {
  /** What is made to draw a bed, a thing for each pool, by what it is made of. */
  const made = (level: Level) => {
    const pools: Finish[] = [];
    const pool = (_: unknown, finish: Finish) => {
      pools.push(finish);
      return { add: () => {}, dab: () => {}, tint: () => {} };
    };
    const plan = level.rig as CrankedPlan;
    drawSand([0, 0], level, plan, () => {}, pool as never);
    return pools;
  };
  /** The long one, with the same stones going by. */
  const long = (guide: string) => {
    const there = LEVELS.find((l) => l.id === 'garland')!,
      rig = there.rig as SlatePlan;
    return readLevel({ ...there, rig: { ...rig, garden: { ...rig.garden, guide } } });
  };

  it.each([
    ['round', (guide: string) => withGarden({}, guide)],
    ['long', long],
  ])('has nothing made to press in a %s bed, and all the rest as it was', (_, level) => {
    const pressed = made(level('pressed'));
    for (const guide of ['arrows', 'stones']) {
      expect(made(level(guide)), guide).toHaveLength(pressed.length - 1);
    }
  });
});

describe('the stones a rake has run over', () => {
  it('are those it has been all the way up on, and no others', () => {
    const { drawing, crank } = run(garden('stones')),
      [rake] = crank.plan.pens,
      [x, y] = gap(0),
      // as near as this and it is all the way up on a stone that reaches 3.5, being 4.6 wide
      full = 3.5 + 4.6 / 2 - 1.4,
      over = [false, false];
    expect(crank.mounted(rake, x + full + 0.05, y, over)).toBe(false);
    expect(over).toEqual([false, false]);
    expect(crank.mounted(rake, x + full - 0.05, y, over)).toBe(true);
    expect(over).toEqual([true, false]);
    expect(crank.mounted(rake, x + full - 0.05, y)).toBe(true);
    expect(drawing.over).toEqual([false, false]);
  });

  it('take a rake that is just all the way up to be so', () => {
    // a rake 2 wide at the middle of a stone that reaches 0.4 is up on it by just as much as it climbs
    const { crank } = run(withGarden({ stones: [{ x: 0, y: 17, r: 0.4 }] }));
    expect(crank.mounted({ ...crank.plan.pens[0], wide: 2 }, 0, 17)).toBe(true);
  });

  it('are kept from when a wrong rake is first up on one, and the right one is up on none', () => {
    for (const speed of [2, -1]) {
      const { drawing, go } = run(garden('stones'));
      expect(marked(drawing)).toEqual([]);
      go(12, speed);
      expect(marked(drawing).length, `${speed}`).toBeGreaterThan(0);
    }
    const { drawing, go } = run(garden('stones'));
    go(12, 1);
    expect(marked(drawing)).toEqual([]);
  });

  it('are those that were seen under it, a frame at a time', () => {
    const { drawing, crank, go } = run(garden('stones')),
      [rake] = crank.plan.pens,
      seen = new Set<number>();
    for (let t = 0; t < 12; t += DT) {
      go(DT, 2);
      if (crank.slip) continue;
      const [x, y] = crank.tip(rake, drawing.at, crank.angle);
      (garden().rig as SlatePlan).garden!.stones.forEach((s, i) => {
        if ((s.r + rake.wide / 2 - Math.hypot(x - s.x, y - s.y)) / 1.4 >= 1) seen.add(i);
      });
    }
    expect(seen.size).toBeGreaterThan(0);
    for (const i of seen) expect(drawing.over[i]).toBe(true);
  });

  it('are none again once the train is another, and are counted from there', () => {
    const { drawing, go } = run(garden('stones'));
    go(12, 2);
    expect(marked(drawing).length).toBeGreaterThan(0);
    go(DT, -1);
    expect(marked(drawing)).toEqual([]);
    go(12, -1);
    expect(marked(drawing).length).toBeGreaterThan(0);
  });

  it('are none once the plate is right, and none is counted while it is', () => {
    const { drawing, go } = run(garden('stones'));
    go(12, 2);
    go(DT, 1, { right: true });
    expect(marked(drawing)).toEqual([]);
    go(12, 1, { right: true });
    expect(marked(drawing)).toEqual([]);
    const found = run(garden('stones'));
    found.go(1, 1, { right: true, found: true });
    expect(marked(found.drawing)).toEqual([]);
    // a plate that the rake would not be lifted on if it were not right has nothing marked either, while it is said to be
    const told = run(garden('stones'));
    told.go(12, 2, { right: true });
    expect(marked(told.drawing)).toEqual([]);
  });

  it('are kept while the train is locked, which changes nothing of what is drawn', () => {
    const { drawing, go } = run(garden('stones'));
    go(12, 2);
    const was = marked(drawing);
    go(2, 0, { still: true });
    expect(marked(drawing)).toEqual(was);
  });

  it('are none for a crank that stands while the bed goes round under it, though it runs up on them', () => {
    const { drawing, crank, go } = run(garden('stones'));
    let most = 0;
    go(2, 1);
    go(DT, 0);
    // put as far from the middle as the stones are, so that they go by under it every turn
    crank.angle = Math.acos((17.6 ** 2 - 14.3 ** 2 - 7.6 ** 2) / (2 * 14.3 * 7.6));
    for (let t = 0; t < 26; t += DT) {
      go(DT, 0);
      most = Math.max(most, up(drawing, crank));
    }
    expect(most).toBe(1);
    expect(marked(drawing)).toEqual([]);
  });

  it('are none while the crank is still coming round to where its rake begins', () => {
    for (const before of [0.4, 1.7, 3.1]) {
      const { drawing, crank, go } = run(garden('stones'));
      go(before, 2.5);
      go(DT, 2);
      expect(marked(drawing)).toEqual([]);
      for (; crank.slip; go(DT, 2)) expect(marked(drawing)).toEqual([]);
    }
  });

  it('are kept in the one list from first to last', () => {
    const { drawing, go } = run(garden('stones')),
      { over } = drawing;
    go(12, 2);
    go(12, -1);
    expect(drawing.over).toBe(over);
    expect(over).toHaveLength(2);
  });
});

describe('the gate on a garden with no pattern', () => {
  const sand = (id: string) => LEVELS.find((l) => l.id === id)!;
  const bare = (id: string, more: object = {}, guide = 'stones'): Level => {
    const there = sand(id),
      rig = there.rig as SlatePlan;
    return readLevel({ ...there, rig: { ...rig, garden: { ...rig.garden, guide, ...more } } });
  };
  /** Widdershins' own rake and stones, with one more across from the first and nothing in the middle of them. */
  const four = (guide = 'stones') => {
    const { stones } = (sand('widdershins').rig as SlatePlan).garden!;
    return bare('widdershins', { middle: 'none', stones: [...stones, { x: -16, y: 0, r: 2.6 }] }, guide);
  };
  const gets = /: a last wheel at -?\d\/\d can go \d\.\d\d turns of the bed round every stone$/;

  it('refuses Snowflake as it stands, whose stones a wrong wheel can go round, and at too many speeds', () => {
    const said = missed(bare('snowflake'));
    for (const speed of ['-2/1', '-1/2', '1/1'])
      expect(said).toContainEqual(
        expect.stringMatching(new RegExp(`^snowflake: a last wheel at ${speed} can go .+ round every stone$`)),
      );
    expect(said.filter((line) => gets.test(line)).length).toBeGreaterThan(2);
    // and it can be wrong on each wheel at more speeds than there may be
    expect(said).toContainEqual(
      expect.stringMatching(/^snowflake: a last wheel can go at 4 wrong speeds, .+, and 3 is the most$/),
    );
  });

  it('passes the gardens there are, where every wrong wheel runs into a stone wherever it is begun', () => {
    for (const id of ['stepping-stones', 'still-water', 'the-long-shore']) expect(missed(sand(id)), id).toEqual([]);
  });

  it('refuses stones that a wrong wheel can go round from a few places only', () => {
    // from 24 places evenly round its crank each of these comes to a stone within a turn, and between two of them it does not
    const said = missed(four());
    expect(said.length).toBeGreaterThan(0);
    for (const line of said) expect(line).toMatch(gets);
    // with the arrows to say how it should go, it is refused just as much, for no pattern says it
    expect(missed(four('arrows'))).toEqual(said);
    // and by the gate that all the levels go through
    expect(idle([four()])).toEqual(expect.arrayContaining(said));
  });

  it('refuses one with something in the middle, which a wrong rake is not lifted over', () => {
    expect(missed(bare('stepping-stones', { middle: 'tree' }))).toEqual([
      'stepping-stones: a wrong rake is not lifted over the tree in the middle of its garden',
    ]);
  });

  it('asks nothing of a garden with its pattern, or of a level with none', () => {
    expect(missed(sand('snowflake'))).toEqual([]);
    expect(missed(plate('first-turn'))).toEqual([]);
  });
});
