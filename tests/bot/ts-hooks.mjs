// Lets plain Node (as in a solver worker thread) import the game's TypeScript sources: Node strips
// the types itself; this resolves the extensionless relative imports the sources use to .ts files.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export async function resolve(specifier, context, next) {
  if ((specifier.startsWith('.') || specifier.startsWith('/')) && !/\.[cm]?[jt]s$/.test(specifier) && context.parentURL) {
    const url = new URL(specifier, context.parentURL);
    for (const ext of ['.ts', '/index.ts']) {
      const candidate = new URL(url.href + ext);
      if (existsSync(fileURLToPath(candidate))) return next(candidate.href, context);
    }
  }
  return next(specifier, context);
}
