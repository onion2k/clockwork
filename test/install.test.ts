/**
 * The page as an app, with no page: the worker asked for, and the browser's offer to install kept and taken. An offer
 * shown with none to take would be a button that does nothing.
 */
import { describe, expect, it, vi } from 'vitest';
import { InstallOffer, registerWorker, type InstallPrompt, type OfferTarget } from '../src/install';

describe('the worker', () => {
  it('is asked for beside the page, as a module, and says when it is ready', async () => {
    const register = vi.fn(() => Promise.resolve({}));
    const states: string[] = [];
    registerWorker({ register }, (s) => states.push(s));
    expect(register).toHaveBeenCalledWith('./sw.js', { type: 'module' });
    expect(states).toEqual(['asked']);
    await Promise.resolve();
    expect(states).toEqual(['asked', 'ready']);
  });

  it('that the browser refuses is said on the console, and stops nothing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const states: string[] = [];
    const why = new Error('no');
    registerWorker({ register: () => Promise.reject(why) }, (s) => states.push(s));
    await new Promise((done) => setTimeout(done, 0));
    expect(states).toEqual(['asked', 'failed']);
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('offline'), why);
    error.mockRestore();
  });
});

/** A window that keeps its listeners, for the test to tell of an event. */
function windowLike() {
  const listeners: Record<string, ((e?: unknown) => void)[]> = {};
  const target = {
    addEventListener(type: string, listener: (e?: unknown) => void) {
      (listeners[type] ??= []).push(listener);
    },
  } as OfferTarget;
  return { target, tell: (type: string, event?: unknown) => listeners[type].forEach((l) => l(event)) };
}

/** The browser's offer, and what has been done with it, in order. */
function offerOf() {
  const done: string[] = [];
  const event: InstallPrompt = {
    preventDefault: () => void done.push('stopped'),
    prompt: () => Promise.resolve(void done.push('asked')),
  };
  return { event, done };
}

describe('the offer to install', () => {
  it('is none until the browser makes one, and is taken once', () => {
    const { target, tell } = windowLike();
    const offer = new InstallOffer(target);
    expect(offer.offered).toBe(false);
    expect(offer.take()).toBe(false);
    const { event, done } = offerOf();
    tell('beforeinstallprompt', event);
    // the browser's own bar is stopped, and nothing is asked until the button is pressed
    expect(done).toEqual(['stopped']);
    expect(offer.offered).toBe(true);
    expect(offer.take()).toBe(true);
    expect(done).toEqual(['stopped', 'asked']);
    expect(offer.offered).toBe(false);
    expect(offer.take()).toBe(false);
    expect(done).toEqual(['stopped', 'asked']);
  });

  it('goes when the game is installed some other way', () => {
    const { target, tell } = windowLike();
    const offer = new InstallOffer(target);
    tell('beforeinstallprompt', offerOf().event);
    tell('appinstalled');
    expect(offer.offered).toBe(false);
  });
});
