# speechara18.github.io

Personal site for Sathwika Peechara. Astro, no framework runtime, deployed to GitHub
Pages by Actions on every push to `main`.

## Running it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # -> dist/
```

## Where the content lives

Nothing that changes is in the markup. Edit these and rebuild:

| File | Holds |
| --- | --- |
| `src/data/site.json` | Name, blurb, "currently", contact links, cover photo prints |
| `src/data/research.json` | Publications and the four labs |
| `src/data/work.json` | Projects and involvement |
| `src/data/books.json` | The library — one entry per book, `note` is yours to fill |
| `src/data/listening.json` | Playlists, tracks, artists, concert photos |

Images all live in `public/img/` and are referenced by filename from the data files.

### Book notes

Each book in `books.json` has a `note` field, empty by default. Fill it in and it shows
under **Notes:** in the panel; leave it empty and the panel says "Not written yet."

### Adding a book

Append to `books.json` with `"cover": null`, then:

```bash
npm run refresh:covers
```

That pulls official publisher artwork from the Apple Books search API and writes the
filename back into `books.json`. It matches on title *and* author — matching on title
alone returns the wrong book often enough to matter.

### Refreshing the playlists

```bash
npm run refresh:listening
```

Re-reads the tracklists straight from Spotify's embed payload (public, no API key) and
re-downloads each track's album art. Add or reorder playlists in the `PLAYLISTS` array
at the top of `scripts/refresh-listening.mjs`.

## How the interactive bits work

- **The nameplate.** A magenta plate sits behind the name and tracks the pointer, capped
  at 6px and 0.7° so it reads as a second ink pass without blurring the letterforms.
  **Double-click the name** and it flips to Telugu, with two prints from Hyderabad
  appearing in the space the shorter name leaves.
- **The turntable.** Playback is Spotify's `iframe-api`, so there is no token and no
  secret anywhere in this repo — it uses the listener's own session. Premium listeners
  get full tracks, everyone else gets a preview and a link out. The platter only spins
  while playing, and the tonearm lands the stylus 114px from the spindle, between the
  label and the rim.
- **The library.** Every spine is a button; clicking one loads it into the panel. Spine
  heights are computed from title length so nothing clips.

## Accessibility

Colours were chosen against measured contrast, not by eye. The magenta `#e8367f` is a
**fill only** — it measures 3.5:1 as text on the ground, so type uses `--accent-ink`
(`#ff7bb0`, 8.0:1) instead. Body text runs 12.8:1, labels 7.0:1.

Motion respects `prefers-reduced-motion`. There is a skip link, the transport and spines
are real buttons, and the platter is keyboard-operable.
