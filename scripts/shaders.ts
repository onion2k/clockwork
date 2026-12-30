/**
 * The notes taken out of the renderer's shaders as the game is built. A shader
 * is text in the renderer's code, so what is said of it there in passing was
 * sent to every player and read by nobody: it was a twentieth of the download.
 *
 * Nothing but the notes goes. The renderer makes some of its shaders out of
 * others, by finding lines of them and putting others there, so the lines and
 * how far in each is are left as they are. The code round a shader is parsed,
 * and not guessed at, or a string with two strokes in it would be cut short.
 */
import { parseAst, type Plugin } from 'vite';

/** Whose shaders they are: the game has none of its own. */
const RENDERER = '/artshape-render/src/';

/** A note between marks; a line that is a note and no more; and one after something on its line, which has to have an end to it. */
const NOTES = /\/\*[\s\S]*?\*\/|\n[ \t]*\/\/[^\n]*(?=\n)|[ \t]*\/\/[^\n]*(?=\n)/g;

/** Where the text of every template in this is, between whatever is put into them. */
function* texts(node: unknown): Generator<readonly [start: number, end: number]> {
  if (Array.isArray(node)) for (const each of node) yield* texts(each);
  else if (node && typeof node === 'object') {
    const { type, start, end } = node as { type?: string; start: number; end: number };
    if (type === 'TemplateElement') yield [start, end];
    else yield* texts(Object.values(node));
  }
}

/** This code, with the notes gone from the templates in it. One that has its lines marked, and not made, is left as it is. */
export function noteless(code: string): string {
  if (!code.includes('`')) return code;
  let out = '',
    from = 0;
  // what is put into a template is given before the text round it, and may have a template of its own
  for (const [start, end] of [...texts(parseAst(code))].sort(([a], [b]) => a - b)) {
    const text = code.slice(start, end);
    if (text.includes('\\n')) continue;
    out += code.slice(from, start) + text.replace(NOTES, '');
    from = end;
  }
  return out + code.slice(from);
}

export const shaders = (): Plugin => ({
  name: 'shaders',
  apply: 'build',
  // once it is plain script, which is all that the parser knows
  enforce: 'post',
  transform: (code, id) => (id.includes(RENDERER) ? { code: noteless(code), map: null } : null),
});
