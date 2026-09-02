/**
 * Fetch any missing book covers from the Apple Books search API.
 *
 * Apple serves official publisher artwork, which is why these covers look sharp; Open
 * Library mostly holds user-uploaded photographs of physical copies. No key needed.
 *
 *   npm run refresh:covers
 *
 * To add a book: put it in src/data/books.json with "cover": null, then run this.
 * Candidates must match on title AND author, or "The Hunger Games" comes back as
 * whichever Suzanne Collins book Apple happens to rank first.
 */
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'src/data/books.json');
const IMG = join(ROOT, 'public/img');

const books = JSON.parse(readFileSync(DATA, 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const norm = (s) => s.toLowerCase()
  .replace(/\(.*?\)/g, ' ')
  .replace(/[^a-z0-9 ]/g, ' ')
  .replace(/\b(the|a|an)\b/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

function score(target, candidate) {
  const a = norm(target);
  const b = norm(candidate);
  if (a === b) return 1;
  if (b.startsWith(a) || a.startsWith(b)) return 0.9;
  const aw = new Set(a.split(' '));
  const bw = new Set(b.split(' '));
  let hit = 0;
  for (const w of aw) if (bw.has(w)) hit++;
  return hit / Math.max(aw.size, 1);
}

let added = 0;
const missing = [];

for (const b of books) {
  const file = 'bk-' + b.slug + '.jpg';
  if (b.cover && existsSync(join(IMG, file))) continue;

  let best = null;
  for (const term of [b.title + ' ' + b.author, b.title]) {
    try {
      const res = await fetch(
        'https://itunes.apple.com/search?term=' + encodeURIComponent(term) + '&entity=ebook&limit=12',
      );
      const json = await res.json();
      for (const r of json.results ?? []) {
        if (!r.artworkUrl100) continue;
        const s = score(b.title, r.trackName || '');
        const surname = norm(b.author).split(' ').pop();
        if (s >= 0.8 && norm(r.artistName || '').includes(surname) && (!best || s > best.s)) {
          best = { s, r };
        }
      }
    } catch {
      // try the next search term
    }
    if (best) break;
    await sleep(120);
  }

  if (!best) {
    missing.push(b.title);
    await sleep(120);
    continue;
  }

  const url = best.r.artworkUrl100.replace(/\/100x100bb\.\w+$/, '/500x500bb.jpg');
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  if (buf.length < 4000) {
    missing.push(b.title);
    continue;
  }
  writeFileSync(join(IMG, file), buf);
  b.cover = file;
  added++;
  console.log('ok   ' + b.title + '  ' + (buf.length / 1024).toFixed(0) + 'kb');
  await sleep(120);
}

writeFileSync(DATA, JSON.stringify(books, null, 2) + '\n');
console.log('\n' + added + ' covers added');
if (missing.length) console.log('no confident match: ' + missing.join(', '));
