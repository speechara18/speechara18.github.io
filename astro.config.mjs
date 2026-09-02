import { defineConfig } from 'astro/config';

// User site: served from the domain root, so no `base` prefix.
export default defineConfig({
  site: 'https://speechara18.github.io',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'auto' },
});
