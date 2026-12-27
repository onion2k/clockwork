/** The recording of a session: the lines not yet sent, and the file they go in. What it hears is the page's. */
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Lines, MOST_LINES, changed } from '../scripts/recorder';
import { MOST, keep, sessions } from '../scripts/sessions';

describe('the lines not yet sent', () => {
  it('are each what happened and when, and are given once', () => {
    let now = 12.4;
    const lines = new Lines(() => now);
    lines.add('down', { x: 3 });
    now = 20;
    lines.add('up');
    expect(lines.take()).toBe('{"t":12,"what":"down","x":3}\n{"t":20,"what":"up"}\n');
    expect(lines.take()).toBe('');
  });

  it('are never more than so many, and say how many went', () => {
    const lines = new Lines(() => 0);
    for (let i = 0; i < MOST_LINES + 3; i++) lines.add('move', { i });
    const all = lines.take().trim().split('\n');
    expect(all).toHaveLength(MOST_LINES + 1);
    expect(JSON.parse(all[0])).toEqual({ t: 0, what: 'lost', lines: 3 });
    expect(JSON.parse(all[1])).toMatchObject({ i: 3 });
    lines.add('up');
    expect(lines.take()).toBe('{"t":0,"what":"up"}\n');
  });
});

describe('what the trial keeps of how its levels went', () => {
  it('is written down as it is found, and again only where it has changed', () => {
    let kept: string | null = null;
    const tally = changed(() => kept);
    expect(tally()).toBe(null);
    kept = '{"a":1}';
    expect([tally(), tally()]).toEqual(['{"a":1}', null]);
    kept = '{"a":2}';
    expect([tally(), tally()]).toEqual(['{"a":2}', null]);
  });
});

describe('the file of a session', () => {
  let folder = '';
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'sessions-'));
  });
  afterEach(() => rmSync(folder, { recursive: true }));

  it('is made, and added to', () => {
    const within = join(folder, 'new');
    const file = keep(within, '2026-12-24-ab', 'one\n')!;
    expect(keep(within, '2026-12-24-ab', 'two\n')).toBe(file);
    expect(readFileSync(file, 'utf8')).toBe('one\ntwo\n');
  });

  it('is never outside the folder, nor made of more than a page could have to say', () => {
    for (const name of ['', '../out', 'a/b', 'a.b', '%2e%2e', 'x'.repeat(65)])
      expect(keep(folder, name, 'x')).toBe(null);
    expect(keep(folder, 'big', 'x'.repeat(MOST + 1))).toBe(null);
    expect(readdirSync(folder)).toEqual([]);
    expect(existsSync(join(folder, '..', 'out.jsonl'))).toBe(false);
  });

  it('is only there when the dev server is told to record', () => {
    const apply = sessions().apply as (config: object, env: { command: string; mode: string }) => boolean;
    expect(apply({}, { command: 'serve', mode: 'record' })).toBe(true);
    expect(apply({}, { command: 'serve', mode: 'development' })).toBe(false);
    expect(apply({}, { command: 'build', mode: 'record' })).toBe(false);
    expect(apply({}, { command: 'build', mode: 'production' })).toBe(false);
  });
});
