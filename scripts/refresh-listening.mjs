/**
 * Re-pull playlist names, tracklists and artwork from Spotify.
 *
 *   npm run refresh:listening
 *
 * No API key and no secret in this repo. Spotify's public embed page ships the whole
 * tracklist as JSON in a __NEXT_DATA__ script tag, and oEmbed gives the playlist's own
 * name and cover. Playback on the site works the same way -- the IFrame API plays under
 * the visitor's own Spotify session, not under an account of mine.
 *
 * Edit PLAYLISTS below to change which five appear, then run this. It keeps the first
 * TRACKS_PER of each playlist, downloads the art into public/img, and rewrites
 * src/data/listening.json -- preserving totalPlaylists, artists and concerts, which are
 * hand-maintained.
 */
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const PLAYLISTS = [
  { id: '1Ie0gYGupKkJj5GB5M0cZB', cover: 'pl-soft-indian.jpg' },
  { id: '3BD0TbyZBPa7UpWD3ycoSu', cover: 'pl-classical.jpg' },
  { id: '5qioDcglrqgRSYN9BZRdUd', cover: 'pl-on-repeats.jpg' },
  { id: '0GPmINdAxJkbvsF4Imi7GM', cover: 'pl-2am-drive.jpg' },
  { id: '6LJs9hHkqmWd0YwV2DBgLY', cover: 'pl-travelling.jpg' },
];
const TRACKS_PER = 6;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'src/data/listening.json');
const IMG = join(ROOT, 'public/img');
const UA = { headers: { 'user-agent': 'Mozilla/5.0' } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function grab(url, file) {
  const buf = Buffer.from(await (await fetch(url, UA)).arrayBuffer());
  writeFileSync(join(IMG, file), buf);
  return file;
}

// Biggest image in a Spotify "sources" array; they come back smallest-first sometimes.
const biggest = (sources = []) =>
  sources.reduce((a, b) => ((b.width ?? 0) > (a?.width ?? 0) ? b : a), null)?.url;

async function playlist({ id, cover }, index) {
  const html = await (await fetch('https://open.spotify.com/embed/playlist/' + id, UA)).text();
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('no __NEXT_DATA__ for ' + id + ' (Spotify changed the embed page)');

  const entity = JSON.parse(m[1]).props.pageProps.state.data.entity;
  const oembed = await (
    await fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent('https://open.spotify.com/playlist/' + id), UA)
  ).json();

  await grab(oembed.thumbnail_url ?? biggest(entity.visualIdentity?.image), cover);

  const tracks = [];
  for (const [i, item] of (entity.trackList ?? []).slice(0, TRACKS_PER).entries()) {
    const art = 'tr-' + index + '-' + i + '.jpg';
    const src = biggest(item.visualIdentity?.image);
    if (src) await grab(src, art);
    tracks.push({
      id: item.uri.split(':').pop(),
      title: item.title,
      artist: item.subtitle,
      ms: item.duration,
      art: src ? art : null,
    });
    await sleep(80);
  }

  console.log(index + '  ' + (oembed.title ?? entity.name) + '  ' + tracks.length + ' tracks');
  return { id, name: (oembed.title ?? entity.name).toLowerCase(), cover, tracks };
}

const prev = JSON.parse(readFileSync(DATA, 'utf8'));
const playlists = [];
for (const [i, entry] of PLAYLISTS.entries()) {
  playlists.push(await playlist(entry, i));
  await sleep(200);
}

writeFileSync(
  DATA,
  JSON.stringify(
    { totalPlaylists: prev.totalPlaylists, artists: prev.artists, concerts: prev.concerts, playlists },
    null,
    2,
  ) + '\n',
);
console.log('\nwrote src/data/listening.json');
