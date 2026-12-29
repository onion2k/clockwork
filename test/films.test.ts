/** The picture show's films: what each has to be for it to be worth stopping for, on the machine's screen and on the button. */
import { describe, expect, it } from 'vitest';
import { PICTURE, pictures } from '../src/films';
import { FILMS } from '../src/level';
import { MOST_LAYERS } from '../src/machines/show';
import { MOMENT } from '../src/story';

/** What colour each place in a picture is, so many across and so many up: the last shape over it, as it is drawn. */
const seen = (cels: ReturnType<typeof pictures>[number], across = 40, up = 27): string[] =>
  Array.from({ length: across * up }, (_, i) => {
    const x = (((i % across) + 0.5) / across - 0.5) * PICTURE.w,
      y = ((Math.floor(i / across) + 0.5) / up - 0.5) * PICTURE.h;
    const over = cels.filter(({ line }) => {
      let inside = false;
      for (let n = 0, m = line.length - 1; n < line.length; m = n++) {
        const [a, b] = [line[n], line[m]];
        if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
      }
      return inside;
    });
    return (
      over
        .at(-1)
        ?.dye.map((c) => c.toFixed(3))
        .join() ?? 'nothing'
    );
  });
const apart = (a: string[], b: string[]) => a.filter((c, i) => c !== b[i]).length / a.length;

describe.each(FILMS)('the film of a %s', (kind) => {
  const film = pictures(kind),
    looks = film.map((cels) => seen(cels));

  it('is four pictures', () => {
    expect(film).toHaveLength(4);
  });

  it('has something all over its third, that was not there before, or there is nothing in it to jump at', () => {
    expect(apart(looks[MOMENT], looks[MOMENT - 1])).toBeGreaterThan(0.6);
    // and before that it is one thing that goes on, in the same place
    expect(apart(looks[MOMENT - 1], looks[0])).toBeLessThan(0.6);
  });

  it('has something else in each, or it would be as good to look at with the light never off it', () => {
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++) expect(apart(looks[i], looks[j]), `${i} and ${j}`).toBeGreaterThan(0.05);
  });

  it('fills every picture and goes over the edge of none, in no more shapes than there is room for on the screen', () => {
    for (const [i, cels] of film.entries()) {
      expect(looks[i]).not.toContain('nothing');
      expect(cels.length, `${i}`).toBeLessThanOrEqual(MOST_LAYERS);
      for (const { line } of cels)
        for (const [x, y] of line) {
          expect(Math.abs(x)).toBeLessThanOrEqual(PICTURE.w / 2 + 1e-6);
          expect(Math.abs(y)).toBeLessThanOrEqual(PICTURE.h / 2 + 1e-6);
        }
    }
  });
});

it('no two films are at all alike', () => {
  const all = FILMS.map((kind) => pictures(kind).map((cels) => seen(cels)));
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      for (const a of all[i])
        for (const b of all[j]) expect(apart(a, b), `${FILMS[i]} and ${FILMS[j]}`).toBeGreaterThan(0.5);
});
