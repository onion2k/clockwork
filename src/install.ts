/**
 * The page as an app: the service worker asked for, and the browser's offer
 * to install the game, kept until the player presses Install. It is handed
 * what it needs of the browser, and knows nothing of the page or the game.
 */

/** Where the worker has got to: not asked for, asked for, there, or refused. */
export type WorkerState = 'none' | 'asked' | 'ready' | 'failed';

/** What is needed of `navigator.serviceWorker`. */
export interface WorkerContainer {
  register(url: string, options: { type: 'module' }): Promise<unknown>;
}

/** The worker asked for, from beside the page, and how that goes told as it does. One that is refused stops nothing. */
export function registerWorker(container: WorkerContainer, tell: (state: WorkerState) => void): void {
  tell('asked');
  container.register('./sw.js', { type: 'module' }).then(
    () => tell('ready'),
    (why: unknown) => {
      console.error('The game will not open offline: its worker was refused.', why);
      tell('failed');
    },
  );
}

/** The browser's offer, as `beforeinstallprompt` brings it. */
export interface InstallPrompt {
  preventDefault(): void;
  prompt(): Promise<unknown>;
}

/** What is needed of the window. */
export interface OfferTarget {
  addEventListener(type: 'beforeinstallprompt', listener: (event: InstallPrompt) => void): void;
  addEventListener(type: 'appinstalled', listener: () => void): void;
}

/**
 * The browser's offer to install the game. Chrome and Edge make one, on a phone or a desktop, where the game may be
 * installed and is not; it is kept, and their own way of asking is stopped, so that the game never asks and only answers.
 * Safari makes none, and there the game is put on the home screen from its Share menu.
 */
export class InstallOffer {
  private kept: InstallPrompt | null = null;

  constructor(target: OfferTarget) {
    target.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.kept = event;
    });
    target.addEventListener('appinstalled', () => {
      this.kept = null;
    });
  }

  /** Whether there is an offer to take. */
  get offered(): boolean {
    return this.kept !== null;
  }

  /** The offer taken, which has the browser ask the player: once, as a browser's offer can be. False where there is none. */
  take(): boolean {
    const offer = this.kept;
    this.kept = null;
    void offer?.prompt();
    return offer !== null;
  }
}
