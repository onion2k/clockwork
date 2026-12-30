/**
 * The page round the plate: the buttons, the level's number and name, the
 * line of words and the list of levels, with the puzzles for the days over
 * them, as `index.html` lays them out. It is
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
  /** Whether there is a spring to let go, on a level that waits and is not solved, and whether it can be: not on a bare plate, nor while it runs. */
  run: boolean;
  canRun: boolean;
  /** Whether it is solved, which the line is gold for. */
  won: boolean;
  muted: boolean;
  /** Whether the browser offers to install the game. */
  installable: boolean;
  /** Whether there is an easel to go over to, whether that is where the eye is or is going, and whether it is the most of what is seen. */
  easel: boolean;
  /** Whether what is on it draws. */
  draws: boolean;
  away: boolean;
  over: boolean;
}

/** A chapter of the levels: its name, and how many of them there are in it. */
export interface Chapter {
  readonly name: string;
  readonly levels: number;
}

/** A part of the game: its name, and its chapters. Its levels are numbered by themselves. */
export interface Part {
  readonly name: string;
  readonly chapters: readonly Chapter[];
}

/** A day's puzzle in the list, with the day of the month, which it is numbered by. */
export interface DayMark extends Mark {
  readonly day: number;
}

/** What was pressed, for whoever does it. */
export interface Presses {
  levels(): void;
  hint(): void;
  undo(): void;
  clear(): void;
  /** Over to the easel, or back to the plate. */
  easel(): void;
  next(): void;
  /** The spring let go, where it waits. */
  run(): void;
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
  private readonly go = one<HTMLButtonElement>('#run');
  private readonly easel = one<HTMLButtonElement>('#easel');
  /** What is on that button: the drawing as it is made, very small. */
  readonly little = one<HTMLCanvasElement>('#easel canvas');
  private readonly sound = one<HTMLButtonElement>('#sound');
  private readonly install = one<HTMLButtonElement>('#install');
  private readonly dialog = one<HTMLDialogElement>('#levels');
  private readonly days = one<HTMLElement>('#days');
  private readonly parts = one<HTMLElement>('#parts');
  private readonly chapters = one<HTMLElement>('#chapters');
  /** What was last written, so that nothing is written twice. */
  private readonly was: Partial<PageState> = {};

  constructor(private readonly presses: Presses) {
    this.open.addEventListener('click', () => presses.levels());
    this.hint.addEventListener('click', () => presses.hint());
    this.undo.addEventListener('click', () => presses.undo());
    this.clear.addEventListener('click', () => presses.clear());
    this.next.addEventListener('click', () => presses.next());
    this.go.addEventListener('click', () => presses.run());
    this.easel.addEventListener('click', () => presses.easel());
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
    if (was.run !== state.run) this.go.hidden = !(was.run = state.run);
    if (was.canRun !== state.canRun) this.go.disabled = !(was.canRun = state.canRun);
    if (was.muted !== state.muted) this.sound.setAttribute('aria-pressed', String(!(was.muted = state.muted)));
    if (was.easel !== state.easel) this.easel.hidden = !(was.easel = state.easel);
    if (was.away !== state.away || was.draws !== state.draws) {
      was.draws = state.draws;
      this.ui.classList.toggle('away', (was.away = state.away));
      this.easel.setAttribute(
        'aria-label',
        state.away ? 'Back to the plate' : `Look at the ${state.draws ? 'drawing' : 'machine'}`,
      );
    }
    if (was.over !== state.over) this.ui.classList.toggle('over', (was.over = state.over));
    if (was.installable !== state.installable) this.install.hidden = !(was.installable = state.installable);
  }

  /** Whether the list of levels is open. */
  get listing() {
    return this.dialog.open;
  }

  /**
   * The list of levels opened, at the part and the chapter that have the one being played, which is marked and focused.
   * Each of the others has open the first of its chapters that there is something left to do in. Over them are today's
   * puzzle and the days before it, which `days` has newest first, and the latter are closed unless one of them is played.
   */
  list(marks: readonly Mark[], parts: readonly Part[], current: string, days: readonly DayMark[] = []) {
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
    const marksOf = ({ solved, under }: Mark) => {
      const spots = span('marks');
      if (under !== null) spots.append(mark(' par', under, 'Under par'));
      spots.append(mark('', solved, 'Solved'));
      return spots;
    };
    /** A button that opens a level, marked where it is the one being played. */
    const opens = (id: string) => {
      const button = document.createElement('button');
      if (id === current) {
        button.setAttribute('aria-current', 'true');
        here = button;
      }
      button.addEventListener('click', () => {
        this.dialog.close();
        this.presses.choose(id);
      });
      return button;
    };
    const tile = (level: Mark, number: number) => {
      const button = opens(level.id);
      button.append(span('n', roman(number)), marksOf(level), span('name', level.name));
      const row = document.createElement('li');
      row.append(button);
      return row;
    };
    /** So many of so many, which is gold when it is all of them. */
    const count = (its: readonly Mark[]) => {
      const done = its.filter(({ solved }) => solved).length;
      return span(done === its.length ? 'of all' : 'of', `${done} of ${its.length}`);
    };
    const ARROW = '<svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6" /></svg>';
    const dated: HTMLElement[] = [];
    if (days.length) {
      const [now, ...before] = days,
        button = opens(now.id),
        said = span('said', 'Today');
      button.id = 'today';
      said.append(Object.assign(document.createElement('small'), { textContent: now.name }));
      button.append(span('n', roman(now.day)), said, marksOf(now));
      dated.push(button);
      if (before.length) {
        const past = document.createElement('details'),
          heading = document.createElement('summary'),
          tiles = document.createElement('ol');
        heading.append(span('name', 'Days before'), count(before));
        heading.insertAdjacentHTML('beforeend', ARROW);
        tiles.append(...before.map((level) => tile(level, level.day)));
        past.append(heading, tiles);
        past.open = before.some(({ id }) => id === current);
        dated.push(past);
      }
    }
    this.days.replaceChildren(...dated);
    const made = parts.map(({ name, chapters }, which) => {
      const before = first,
        section = document.createElement('section'),
        turn = document.createElement('button');
      const headed = chapters.map(({ name, levels }) => {
        const its = marks.slice(first, first + levels);
        const chapter = document.createElement('details'),
          heading = document.createElement('summary'),
          tiles = document.createElement('ol');
        // of those with one name the browser lets only one be open
        chapter.name = `chapter-${which}`;
        heading.append(span('name', name), count(its));
        heading.insertAdjacentHTML('beforeend', ARROW);
        tiles.append(...its.map((level, i) => tile(level, first - before + i + 1)));
        chapter.append(heading, tiles);
        first += levels;
        return { chapter, its };
      });
      const all = marks.slice(before, first),
        playing = headed.find(({ its }) => its.some(({ id }) => id === current)),
        left = headed.find(({ its }) => its.some(({ solved }) => !solved));
      (playing ?? left ?? headed[0]).chapter.open = true;
      section.append(...headed.map(({ chapter }) => chapter));
      turn.append(span('name', name), count(all));
      return { section, turn, here: playing !== undefined, left: left !== undefined };
    });
    const show = (which: HTMLElement) => {
      for (const { section, turn } of made) {
        section.hidden = section !== which;
        turn.setAttribute('aria-pressed', String(section === which));
      }
    };
    for (const { section, turn } of made) turn.addEventListener('click', () => show(section));
    // with a day open no part has what is played, and the first with something left to do is shown
    show((made.find(({ here }) => here) ?? made.find(({ left }) => left) ?? made[0]).section);
    this.parts.replaceChildren(...made.map(({ turn }) => turn));
    this.chapters.replaceChildren(...made.map(({ section }) => section));
    this.dialog.showModal();
    (here as HTMLButtonElement | null)?.focus();
  }

  /**
   * How much of the top, the foot and each side of the screen, in CSS pixels, the plate and the tray must keep out of. On a
   * screen with room beside the plate the buttons stand there, and nothing need be kept but what the level's name takes, if
   * an easel is to be seen as well; on one with none there is no seeing both.
   */
  keepClear(): [top: number, bottom: number, side: number] {
    if (matchMedia('(min-aspect-ratio: 4/5)').matches) {
      const name = one('h1').getBoundingClientRect();
      return [0, 0, name.right - this.ui.getBoundingClientRect().left + CLEAR];
    }
    return [
      this.open.getBoundingClientRect().bottom + CLEAR,
      innerHeight - this.undo.getBoundingClientRect().top + CLEAR,
      innerWidth / 2,
    ];
  }

  /** The buttons further out to either side, for a plate and its easel to be seen between them. */
  spread(both: boolean) {
    this.ui.classList.toggle('both', both);
  }

  /**
   * Where the line of words stands: between the plate and the tray, whose shares of the screen are given, and how large that
   * is in CSS pixels; and while the easel is looked at, under the foot of that.
   */
  placeLine(gap: { across: number; middle: number; height: number }, tall: number, wide: number, foot: number) {
    const { style } = this.ui,
      room = gap.height * tall;
    style.setProperty('--line-x', `${(gap.across - 0.5) * wide}px`);
    style.setProperty('--line-y', `${gap.middle * 100}%`);
    style.setProperty('--line-gap', `${room}px`);
    style.setProperty('--foot-y', `calc(${foot * 100}% + ${room / 2 + 4}px)`);
  }

  /** The button pressed for a key. */
  press(which: 'easel') {
    this[which].click();
  }
}
