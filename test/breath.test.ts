/** What `test/breath.ts` is for: a file of tests that wait for nothing still lets what is waiting be heard between them. */
import { describe, expect, it } from 'vitest';

describe('between two tests', () => {
  let heard = false;
  it('is where something that is waiting', () => {
    setImmediate(() => (heard = true));
    expect(heard).toBe(false);
  });
  it('is heard', () => {
    expect(heard).toBe(true);
  });
});
