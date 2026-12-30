/** What a trial's page kept of how its levels went, made into the text that it sent. */
import { describe, expect, it } from 'vitest';
import { textOf } from '../scripts/tally';

const IDS = ['t-1', 't-2', 't-3'];
const text = (kept: object) => textOf(IDS, JSON.stringify(kept));
const line = (went: object) => text({ 't-1': went }).split('\n')[1];

describe('what was kept, as it is sent', () => {
  it('is a line to each level that was opened, by its number and its id, and how it went', () => {
    // in the order of the levels and not of what was kept
    expect(
      text({
        't-3': { undos: 1, hints: 1 },
        't-1': { time: 94.4, on: 3, off: 1, clears: 1, solved: true, felt: 'good', again: true },
      }),
    ).toBe(
      [
        'Clockwork trial: 2 of 3 levels opened, 1 solved',
        '1 t-1 solved 94s on 3 off 1 clears 1 undos 0 hints 0 stuck 0 gold 0 good again',
        '3 t-3 open 0s on 0 off 0 clears 0 undos 1 hints 1 stuck 0 gold 0',
      ].join('\n'),
    );
  });

  it('is only what was tapped of how it felt', () => {
    expect(line({ again: true })).toBe('1 t-1 open 0s on 0 off 0 clears 0 undos 0 hints 0 stuck 0 gold 0 again');
  });

  it('says the goes after the gold, and nothing of them where there were none', () => {
    expect(line({ goes: 2, solved: true })).toMatch(/ stuck 0 gold 0 goes 2$/);
    expect(line({ on: 1 })).toBe('1 t-1 open 0s on 1 off 0 clears 0 undos 0 hints 0 stuck 0 gold 0');
  });

  it.each([
    '',
    'nonsense',
    'null',
    '7',
    '[]',
    '{"t-1":null}',
    '{"t-9":{"on":1}}',
    '{"t-1":{"on":"many","off":true,"time":-4,"felt":"odd","solved":1,"again":"yes"}}',
  ])('is nothing where what was kept is the wrong shape: %s', (kept) => {
    expect(textOf(IDS, kept)).toBe('Clockwork trial: 0 of 3 levels opened, 0 solved');
  });
});
