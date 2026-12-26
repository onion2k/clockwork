/**
 * The page round the plate: the buttons, the level's number and name, the
 * line of words and the list of levels, as `index.html` lays them out. It is
 * given what to show and tells what was pressed, and holds no rule of the
 * game. It writes to the page only what has changed, since it is shown the
 * game every frame.
 */
import type { Mark } from './game';
import { roman } from './words';

/** What is on the page round the plate. */
export interface PageState {
  number: number;
  name: string;
  line: string;
  canUndo: boolean;
  canClear: boolean;
  canHint: boolean;
  next: boolean;
  /** Whether it is solved, which the line is gold for. */
  won: boolean;
  muted: boolean;
  /** Whether the browser offers to install the game. */
  installable: boolean;
}

/** A chapter of the levels: its name, and how many of them there are in it. */
export interface Chapter {
  readonly name: string;
  readonly levels: number;
}

/** What was pressed, for whoever does it. */
export interface Presses {
  levels(): void;
  hint(): void;
  undo(): void;
  clear(): void;
  next(): void;
  choose(id: string): void;
  mute(): void;
  install(): void;
}

/** The room left between a button and the plate, in CSS pixels. */
const CLEAR = 8;

const one = <T extends Element>(selector: string) => document.querySelector(selector) as unknown as T;

export class Page {
  private readonly ui = one<HTMLElement>('#ui');
  private readonly figure = one<HTMLElement>('h1 span');
  private readonly title = one<HTMLElement>('h1').appendChild(document.createTextNode(''));
  private readonly line = one<HTMLElement>('#line');
  private readonly open = one<HTMLButtonElement>('#open');
  private readonly hint = one<HTMLButtonElement>('#hint');
  private readonly undo = one<HTMLButtonElement>('#undo');
  private readonly clear = one<HTMLButtonElement>('#clear');
  private readonly next = one<HTMLButtonElement>('#next');
  private readonly sound = one<HTMLButtonElement>('#sound');
  private readonly install = one<HTMLButtonElement>('#install');
  private readonly dialog = one<HTMLDialogElement>('#levels');
  private readonly chapters = one<HTMLElement>('#chapters');
  /** What was last written, so that nothing is written twice. */
  private readonly was: Partial<PageState> = {};

  constructor(private readonly presses: Presses) {
    this.open.addEventListener('click', () => presses.levels());
    this.hint.addEventListener('click', () => presses.hint());
    this.undo.addEventListener('click', () => presses.undo());
    this.clear.addEventListener('click', () => presses.clear());
    this.next.addEventListener('click', () => presses.next());
    this.sound.addEventListener('click', () => presses.mute());
    this.install.addEventListener('click', () => presses.install());
    one('#close').addEventListener('click', () => this.dialog.close());
  }

  /** The buttons and words seen: once the game is ready. */
  appear() {
    this.ui.classList.add('on');
  }

  show(state: PageState) {
    const { was } = this;
    if (was.number !== state.number) this.figure.textContent = roman((was.number = state.number));
    if (was.name !== state.name) this.title.data = was.name = state.name;
    if (was.line !== state.line) this.line.textContent = was.line = state.line;
    if (was.canUndo !== state.canUndo) this.undo.disabled = !(was.canUndo = state.canUndo);
    if (was.canClear !== state.canClear) this.clear.disabled = !(was.canClear = state.canClear);
    if (was.canHint !== state.canHint) this.hint.disabled = !(was.canHint = state.canHint);
    if (was.won !== state.won) this.line.classList.toggle('won', (was.won = state.won));
    if (was.next !== state.next) this.next.hidden = !(was.next = state.next);
    if (was.muted !== state.muted) this.sound.setAttribute('aria-pressed', String(!(was.muted = state.muted)));
    if (was.installable !== state.installable) this.install.hidden = !(was.installable = state.installable);
  }

  /** Whether the list of levels is open. */
  get listing() {
    return this.dialog.open;
  }

  /** The list of levels opened, at the chapter that has the one being played, which is marked and focused. */
  list(marks: readonly Mark[], chapters: readonly Chapter[], current: string) {
    const span = (className: string, content = '') => {
      const made = document.createElement('span');
      made.className = className;
      made.textContent = content;
      return made;
    };
    const mark = (className: string, on: boolean, what: string) => {
      const spot = span(`mark${className}${on ? ' on' : ''}`);
      if (on) {
        spot.setAttribute('role', 'img');
        spot.setAttribute('aria-label', what);
      }
      return spot;
    };
    let here: HTMLButtonElement | null = null,
      first = 0;
    const tile = ({ id, name, solved, under }: Mark, number: number) => {
      const button = document.createElement('button'),
        spots = span('marks');
      if (under !== null) spots.append(mark(' par', under, 'Under par'));
      spots.append(mark('', solved, 'Solved'));
      button.append(span('n', roman(number)), spots, span('name', name));
      if (id === current) {
        button.setAttribute('aria-current', 'true');
        here = button;
      }
      button.addEventListener('click', () => {
        this.dialog.close();
        this.presses.choose(id);
      });
      const row = document.createElement('li');
      row.append(button);
      return row;
    };
    this.chapters.replaceChildren(
      ...chapters.map(({ name, levels }) => {
        const its = marks.slice(first, first + levels),
          done = its.filter(({ solved }) => solved).length;
        const chapter = document.createElement('details'),
          heading = document.createElement('summary'),
          tiles = document.createElement('ol');
        // of those with one name the browser lets only one be open
        chapter.name = 'chapter';
        chapter.open = its.some(({ id }) => id === current);
        heading.append(span('name', name), span(done === levels ? 'of all' : 'of', `${done} of ${levels}`));
        heading.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6" /></svg>');
        tiles.append(...its.map((level, i) => tile(level, first + i + 1)));
        chapter.append(heading, tiles);
        first += levels;
        return chapter;
      }),
    );
    this.dialog.showModal();
    (here as HTMLButtonElement | null)?.focus();
  }

  /**
   * How much of the top and the foot of the screen, in CSS pixels, the plate and the tray must keep out of. On a
   * screen with room beside the plate the buttons stand there, and nothing need be kept.
   */
  keepClear(): [top: number, bottom: number] {
    if (matchMedia('(min-aspect-ratio: 4/5)').matches) return [0, 0];
    return [
      this.open.getBoundingClientRect().bottom + CLEAR,
      innerHeight - this.undo.getBoundingClientRect().top + CLEAR,
    ];
  }

  /** Where the line of words stands: its middle as a share of the screen's height, and the room it has there. */
  placeLine(middle: number, room: number) {
    this.ui.style.setProperty('--line-y', `${middle * 100}%`);
    this.ui.style.setProperty('--line-gap', `${room}px`);
  }
}
