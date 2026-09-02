# speechara18.github.io

Personal site — research, projects, playlists, bookshelf. Built with [Astro](https://astro.build);
static output, no framework runtime. All the interactive bits are plain DOM.

```
npm install
npm run dev      # http://localhost:4321
npm run build    # -> dist/
npm run preview  # serve dist/ locally
```

## Where the content lives

Nothing on the page is hardcoded in markup — every section reads from `src/data/`.
To change what the site says, edit JSON; you should rarely need to touch an `.astro` file.

| File | What it holds |
| --- | --- |
| `src/data/site.json` | Name, headline, school, contact links |
| `src/data/research.json` | `publications[]` and `labs[]` |
| `src/data/work.json` | Projects and volunteering |
| `src/data/books.json` | Every book on the shelf |
| `src/data/listening.json` | 5 playlists with tracklists, top artists, concert photos |

Components render them one-to-one: `Cover`, `Research`, `Work`, `Listening`, `Reading`,
`SayHi` — composed in `src/pages/index.astro`, wrapped by `src/layouts/Base.astro`.
Design tokens (colors, type scale, the `.print` photo frame, `.pill`, `.tape`) are in
`src/styles/global.css`; everything else is Astro-scoped per component.

Images all sit flat in `public/img/` by prefix: `bk-` book covers, `tr-` track art,
`pl-` playlist covers, `ar-` artist portraits, `ph-` photos.

## Adding a book

Append to `src/data/books.json`:

```json
{
  "slug": "night-circus",
  "title": "The Night Circus",
  "author": "Erin Morgenstern",
  "status": "Up next",
  "cover": null,
  "note": ""
}
```

Then `npm run refresh:covers` — it fetches the cover from Apple Books, writes
`public/img/bk-<slug>.jpg`, and fills in `cover`. It only touches books whose cover is
missing, so it's safe to re-run. If it prints `no confident match`, the cover has to go in
by hand (it matches on title *and* author on purpose: "The Hunger Games" alone comes back
as whatever Suzanne Collins title Apple ranks first).

`status` is one of `Reading now`, `Up next`, `Read`. For a series, list only the first book
and add `"series": "Throne of Glass", "seriesCount": 8` — the spine gets a *Series* tag.
`note` is what shows in the panel when you click a spine; empty ones read "Not written yet."

## Playlists

`npm run refresh:listening` re-pulls names, tracklists and artwork for the five playlists
listed at the top of `scripts/refresh-listening.mjs`. Swap an ID there to swap a playlist.

**There is no API key or secret in this repo, and there doesn't need to be.** Track data
comes from the public `__NEXT_DATA__` blob on Spotify's embed page and playlist titles from
oEmbed. Playback on the live site uses Spotify's IFrame API, which plays under the
*visitor's* own Spotify session — so a visitor without Spotify Premium gets 30-second
previews, and anyone logged in hears the full track. That's a Spotify rule, not a bug here.

The script preserves `totalPlaylists`, `artists` and `concerts`, which are hand-maintained.

## Deploying

`.github/workflows/deploy.yml` builds and publishes on every push to `main`.

One-time setup: **Settings → Pages → Source → GitHub Actions**. If Source is still set to
"Deploy from a branch", the workflow runs green but nothing goes live.

The leftover `index.md` at the repo root is from the old Jekyll placeholder. Astro serves
`src/pages/index.astro` instead, and only `dist/` gets deployed, so it's inert — safe to
delete whenever.

### If CI fails with "Cannot find native binding"

Astro's bundler ships a separate native binary per platform, and npm sometimes records
only *this* machine's binary in `package-lock.json` ([npm/cli#4828][bug]). The build then
passes on Windows and fails on the Linux runner.

npm won't fix this in place — with the old lockfile or `node_modules/` present it keeps or
prunes what's already there. Resolve it from `package.json` alone, in an empty directory:

```bash
mkdir /tmp/lock && cp package.json /tmp/lock && cd /tmp/lock
npm install --package-lock-only          # resolves every platform
cp package-lock.json /path/to/this/repo
```

Then `npm ci && npm run build` here to check it. A correct lockfile has ~15
`@rolldown/binding-*` entries, `linux-x64-gnu` among them:

```bash
grep -c '@rolldown/binding-' package-lock.json
```

[bug]: https://github.com/npm/cli/issues/4828
