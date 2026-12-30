/** Where the dog is: how far the blue wheel has run him, and when he pushes the bar that changes the red one over. */
import { describe, expect, it } from 'vitest';
import { runOf, Shuttle } from '../src/shuttle';
import { SHIFTS } from './plates';

/** One whose blue wheel goes against the spring with the red one down, so that out is a turn of less than nothing. */
const dog = (run = 1) => new Shuttle(SHIFTS[0], run);
const OUT = -1,
  HOME = 1;

describe('the dog', () => {
  it('runs as far as the blue wheel takes him, and no further than either end', () => {
    const it_ = dog(2);
    expect(it_.at).toBe(0);
    it_.step(OUT * 0.5, false, false);
    expect(it_.at).toBeCloseTo(0.25, 12);
    it_.step(HOME * 0.2, false, false);
    expect(it_.at).toBeCloseTo(0.15, 12);
    it_.step(HOME * 9, false, false);
    expect(it_.at).toBe(0);
    it_.step(OUT * 9, false, false);
    expect(it_.at).toBe(1);
  });

  it('pushes the bar as he comes to an end, the far one with red down and the one at home with it up', () => {
    const it_ = dog();
    expect(it_.step(OUT * 0.6, false, false)).toBe(false);
    expect(it_.step(OUT * 0.6, false, false)).toBe(true);
    expect(it_.step(HOME * 0.6, true, false)).toBe(false);
    expect(it_.step(HOME * 0.6, true, false)).toBe(true);
    // and neither bar does anything the other way about
    const other = dog();
    expect(other.step(OUT * 2, true, false)).toBe(false);
    expect(other.step(HOME * 2, false, false)).toBe(false);
  });

  it('runs on the spot against an end he was at already, until the plate is solved', () => {
    const it_ = dog();
    // at home with red up, and blue taking him homeward
    for (let i = 0; i < 100; i++) expect(it_.step(HOME * 0.1, true, false)).toBe(false);
    expect(it_.step(HOME * 0.1, true, true)).toBe(true);
    it_.step(OUT, false, false);
    for (let i = 0; i < 100; i++) expect(it_.step(OUT * 0.1, false, false)).toBe(false);
    expect(it_.step(OUT * 0.1, false, true)).toBe(true);
    // standing against it he pushes nothing, solved or not
    expect(it_.step(0, false, true)).toBe(false);
  });

  it('has a run of one turn of the blue wheel, for now', () => {
    for (const one of SHIFTS) expect(runOf(one)).toBe(1);
  });
});
