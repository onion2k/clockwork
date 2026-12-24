/**
 * Where a session that is being recorded is written, for `npm run record`:
 * the dev server puts `recorder.ts` on the page, and what that sends is added
 * to a file in `sessions/`, a line for each thing that happened. It is this
 * machine's alone: the server listens to nobody else, git leaves the folder
 * out, and it is no part of what is built, since it is only there in the
 * `record` mode of the dev server.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export const FOLDER = 'sessions';
/** The most a page may send at once, in characters: a second of play is a few thousand. */
export const MOST = 2_000_000;

/** What a page sent put at the end of its session's file; the file, or null for a name that is not a session's. */
export function keep(folder: string, session: string, lines: string): string | null {
  // the name comes from the page, so nothing that could lead out of the folder is one
  if (!/^[\w-]{1,64}$/.test(session) || lines.length > MOST) return null;
  mkdirSync(folder, { recursive: true });
  const file = join(folder, `${session}.jsonl`);
  appendFileSync(file, lines);
  return file;
}

export function sessions(folder = FOLDER): Plugin {
  return {
    name: 'sessions',
    apply: (_config, { command, mode }) => command === 'serve' && mode === 'record',
    transformIndexHtml: () => [
      { tag: 'script', attrs: { type: 'module', src: '/scripts/recorder.ts' }, injectTo: 'body' },
    ],
    configureServer(server) {
      const told = new Set<string>();
      server.middlewares.use('/__session', (req, res) => {
        const session = new URL(req.url ?? '', 'http://localhost').searchParams.get('id') ?? '';
        let lines = '';
        req.setEncoding('utf8');
        req.on('data', (some: string) => {
          if (lines.length <= MOST) lines += some;
        });
        req.on('end', () => {
          const file = req.method === 'POST' ? keep(folder, session, lines) : null;
          if (file && !told.has(file)) server.config.logger.info(`recording to ${file}`);
          if (file) told.add(file);
          res.statusCode = file ? 204 : 400;
          res.end();
        });
      });
    },
  };
}
