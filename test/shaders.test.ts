/**
 * What is taken out of the renderer's shaders as the game is built: the notes in them, and nothing else. A shader is text
 * that the renderer cuts up and puts together again by finding lines of it, so one line wrongly touched is a surface that
 * is never made, and only on the page that is built. What a graphics card is really given is held in
 * `smoke/install.spec.ts`.
 */
import { describe, expect, it } from 'vitest';
import { noteless, shaders } from '../scripts/shaders';

/** This between the marks of a template, as it is in a file of code. */
const text = (inside: string) => `export const S = \`${inside}\`;\n`;

describe('a shader with its notes taken out', () => {
  it('loses a line that is a note, and the end of one that has a note after it', () => {
    expect(noteless(text('fn a() {\n  // why it is so\n  let b = 1.0; // and what it is\n}\n'))).toBe(
      text('fn a() {\n  let b = 1.0;\n}\n'),
    );
  });

  it('keeps its lines, and how far in each of them is, since other shaders are made by finding them', () => {
    const plain = text('fn a() {\n\n    let b = 1.0;\n  return;   \n}');
    expect(noteless(plain)).toBe(plain);
  });

  it('loses what is between the marks of a longer note, and not what is after it', () => {
    expect(noteless(text('/* one\n two // three\n*/fn a() {} /* four */ fn b() {}\n'))).toBe(
      text('fn a() {}  fn b() {}\n'),
    );
  });

  it('keeps what is put into it, and a note that something is put into, which goes on after that', () => {
    const put = text('const N = ${n}; let m = ${`x${n}`};\n  // as many as ${n} of them\n  let c = 1;\n');
    expect(noteless(put)).toBe(put);
    expect(noteless(text('a ${n} // gone\nb ${m} c // gone\n'))).toBe(text('a ${n}\nb ${m} c\n'));
  });

  it('keeps a note that has no end to its line, or what is put after the text would be read', () => {
    const open = text('let a = 1; // this');
    expect(noteless(open)).toBe(open);
  });

  it('leaves alone the code round it, its own notes and its strings, and a template that is an address', () => {
    const code =
      "// a note of the code's\nconst at = 'https://one.two'; // another\nconst to = 'let a; // three\\n';\nconst u = `https://${at}/\n`;\nconst r = /`\\/\\/\\n/;\n";
    expect(noteless(code)).toBe(code);
  });

  it('leaves alone one that is written with marks for its lines, which are not seen for lines here', () => {
    const marked = text('let a; // one\\n let b;\n');
    expect(noteless(marked)).toBe(marked);
  });

  it('is done as the game is built and not as it is worked on, to the renderer and to nothing else', () => {
    const plugin = shaders();
    expect(plugin.apply).toBe('build');
    const { transform } = plugin as unknown as { transform: (code: string, id: string) => { code: string } | null };
    const code = text('a; // b\n');
    expect(transform(code, '/x/node_modules/artshape-render/src/game/shaders.ts')).toEqual({ code: text('a;\n'), map: null }); // prettier-ignore
    expect(transform(code, '/x/node_modules/artshape-sound/src/a.ts')).toBe(null);
    expect(transform(code, '/x/src/main.ts')).toBe(null);
  });
});
