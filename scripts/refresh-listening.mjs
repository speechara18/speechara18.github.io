/**
 * Re-pull the playlists from Spotify.
 *
 * Spotify's embed page carries the whole tracklist in a public JSON payload, so this
 * needs no API key and no secret — which is what makes it safe to run in CI or on a
 * static host. Album art comes from the public oEmbed endpoint, one call per track.
 *
 *   npm run refresh:listening
 *
 * Edit PLAYLISTS below to add or reorder playlists, then re-run and commit the result.
 */
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'src/data/listening.json');
const IMG = join(ROOT, 'public/img');

const PLAYLISTS = [
  { id: '1Ie0gYGupKkJj5GB5M0cZB', cover: 'pl-soft-indian.jpg' },
  { id: '3BD0TbyZBPa7UpWD3ycoSu', cover: 'pl-classical.jpg' },
  { id: '5qioDcglrqgRSYN9BZRdUd', cover: 'pl-on-repeats.jpg' },
  { id: '0GPmINdAxJkbvsF4Imi7GM', cover: 'pl-2am-drive.jpg' },
  { id: '6LJs9hHkqmWd0YwV2DBgLY', cover: 'pl-travelling.jpg' },
];

const PER_LIST = 6; // how many tracks to embed art for
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const existing = JSON.parse(readFileSync(DATA, 'utf8'));
const out = [];

for (let li = 0; li < PLAYLISTS.length; li++) {
  const { id, cover } = PLAYLISTS[li];
  const html = await (await fetch(`https://open.spotify.com/embed/playlist/${id}`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  })).text();
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) { console.error(`FAIL ${id}: no payload`); continue; }
  const entity = JSON.parse(m[1])?.props?.pageProps?.state?.data?.entity;
  const picked = (entity?.trackList ?? []).filter((t) => t.title).slice(0, PER_LIST);

  const tracks = [];
  for (let ti = 0; ti < picked.length; ti++) {
    const t = picked[ti];
    const trackId = String(t.uri || '').split(':').pop();
    const art = `tr-${li}-${ti}.jpg`;
    try {
      const o = await (await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent('https://open.spotify.com/track/' + trackId)}`,
      )).json();
      if (o.thumbnail_url) {
        const buf = Buffer.from(await (await fetch(o.thumbnail_url)).arrayBuffer());
        if (buf.length > 2000) writeFileSync(join(IMG, art), buf);
      }
    } catch { /* keep whatever art is already committed */ }
    tracks.push({ id: trackId, title: t.title, artist: t.subtitle || '', ms: t.duration || 0, art });
    await sleep(110);
  }

  out.push({ id, name: entity?.name ?? id, cover, tracks });
  console.log(`${entity?.name}: ${tracks.length} of ${(entity?.trackList ?? []).length}`);
}

writeFileSync(DATA, JSON.stringify({ ...existing, playlists: out }, null, 2) + '\n');
console.log(`\nwrote ${DATA}`);
