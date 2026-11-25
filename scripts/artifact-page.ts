/// <reference types="node" />
/**
 * Writes dist/artifact.html: dist/index.html without its document skeleton
 * (doctype, html, head and body tags). A claude.ai Artifact host adds its own
 * skeleton, so the published page is this fragment plus the files in dist/assets.
 *   npm run build && npm run artifact
 * Publish it with the runtime capabilities that keep progress in each
 * viewer's Claude account (see docs/PUBLISHING.md).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('dist/index.html', 'utf8');
const head = src.match(/<head>([\s\S]*?)<\/head>/)?.[1];
const body = src.match(/<body>([\s\S]*?)<\/body>/)?.[1];
if (!head || !body) throw new Error('dist/index.html has no <head> or <body>: run npm run build first');

const keep = (re: RegExp) => [...head.matchAll(re)].map((m) => m[0].trim());
const scripts = keep(/<script type="module"[^>]*><\/script>/g);
if (!scripts.length) throw new Error('no module script found in dist/index.html');

const out = [
  '<title>Axiom Atlas</title>',
  ...keep(/<meta name="description"[^>]*>/g),
  ...keep(/<link rel="stylesheet"[^>]*>/g),
  ...keep(/<link rel="modulepreload"[^>]*>/g),
  ...scripts,
  body.trim(),
].join('\n');

writeFileSync('dist/artifact.html', out + '\n');
console.log(`Wrote dist/artifact.html (${out.length} bytes)`);
console.log('Publish it with capabilities {"db":{},"user":{}} so progress is kept in each viewer\'s Claude account (docs/PUBLISHING.md).');
