/**
 * What the trial has on the page that the game has not: four small buttons once a level is solved, that say how it felt, and
 * one in the list that sends the tally. It is put on the page here, style and all, so that the game's own page has none of it.
 * Nothing is sent but by a press, and then by what the player picks to send it with.
 */
import { FEELS, type Felt, type Went } from '../tally';

/** What was pressed, for whoever does it. */
interface Presses {
  feel(felt: Felt): void;
  seenBefore(): void;
  /** All of the tally, as it is sent. */
  text(): string;
}

const SAID: Readonly<Record<Felt, string>> = { easy: 'Too easy', good: 'Good', hard: 'Too hard' };

const STYLE = `
  #felt {
    position: absolute;
    left: var(--edge);
    right: var(--edge);
    top: var(--tray-y);
    transform: translateY(-50%);
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }
  #felt.none {
    display: none;
  }
  #felt button {
    height: 46px;
    padding: 0 2px;
    border-radius: 10px;
    background: #0b0a0a;
    font-size: 14px;
    line-height: 1.1;
  }
  #felt [aria-pressed='true'],
  #send:active {
    color: #1c1408;
    background: var(--gold);
    border-color: var(--gold);
  }
  #send {
    min-height: 48px;
    margin: 0 0 14px;
    border-radius: 24px;
    font-size: 17px;
  }
  #sent {
    height: 120px;
    margin: 0 0 14px;
    font: 13px/1.4 monospace;
    color: var(--ink);
    background: #14110d;
    border: 1px solid var(--line);
    user-select: text;
    -webkit-user-select: text;
  }
  /* there is one part to it, no going under par, and no name to a level but its step's, which is over it already */
  #parts,
  .key,
  li .name {
    display: none;
  }
  li button {
    align-items: center;
    min-height: 52px;
  }
  @media (min-aspect-ratio: 4/5) {
    #felt {
      left: auto;
      right: 0;
      top: auto;
      transform: none;
      bottom: 134px;
      width: 104px;
      grid-template-columns: 1fr;
    }
  }
  @media (min-aspect-ratio: 4/5) and (max-height: 480px) {
    #felt {
      bottom: 202px;
      width: 116px;
      grid-template-columns: 1fr 1fr;
    }
    #felt button {
      font-size: 13px;
    }
  }
`;

const button = (id: string, says: string, does: () => void) => {
  const made = document.createElement('button');
  if (id) made.id = id;
  made.textContent = says;
  made.addEventListener('click', does);
  return made;
};

export class Asking {
  private readonly group = document.createElement('div');
  private readonly feels: readonly HTMLButtonElement[];
  private readonly again: HTMLButtonElement;
  private readonly send: HTMLButtonElement;
  private was = '';

  constructor(private readonly presses: Presses) {
    const { group } = this;
    group.id = 'felt';
    group.className = 'none';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'How it felt');
    this.feels = FEELS.map((felt) => button('', SAID[felt], () => presses.feel(felt)));
    this.again = button('', 'Seen it before', () => presses.seenBefore());
    group.append(...this.feels, this.again);
    this.send = button('send', 'Send how it went', () => void this.sendIt());
    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.append(style);
    document.querySelector('#ui')!.append(group);
    document.querySelector('#parts')!.before(this.send);
  }

  /**
   * Where the tray is, as parts of the screen down from its top. On a tall screen the buttons lie on it, which is done with
   * once a level is solved: with a place of their own they would make the plate a fifth smaller on the narrowest phone, and
   * every level harder than it is.
   */
  lie({ top, bottom }: { top: number; bottom: number }) {
    this.group.style.setProperty('--tray-y', `${(top + bottom) * 50}%`);
  }

  /** The buttons shown where the level is solved, with those that are pressed. */
  show(solved: boolean, { felt, again }: Readonly<Went>) {
    // every frame is told, and the page is written to only where something has changed
    const now = `${solved} ${felt} ${again}`;
    if (now === this.was) return;
    this.was = now;
    this.group.classList.toggle('none', !solved);
    this.feels.forEach((b, i) => b.setAttribute('aria-pressed', String(FEELS[i] === felt)));
    this.again.setAttribute('aria-pressed', String(again));
  }

  /** The tally sent: by the phone's own sheet where it has one, or else copied, or else shown to be copied by hand. */
  private async sendIt() {
    const text = this.presses.text();
    // the types do not say that some browsers have neither
    const { share, clipboard } = navigator as Partial<Navigator>;
    if (share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        // closed with nothing picked, which is an answer
        if ((error as Error).name === 'AbortError') return;
      }
    }
    try {
      if (!clipboard) throw new Error('nowhere to copy to');
      await clipboard.writeText(text);
      this.send.textContent = 'Copied: paste it to Claude';
    } catch {
      this.lay(text);
    }
  }

  private lay(text: string) {
    const old = document.querySelector<HTMLTextAreaElement>('#sent'),
      sent = old ?? document.createElement('textarea');
    sent.id = 'sent';
    sent.readOnly = true;
    sent.value = text;
    if (!old) this.send.after(sent);
    sent.focus();
    sent.select();
  }
}
