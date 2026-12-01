# AUREON

React + TypeScript website rebuilt from the Runable design in `workspace-files/`.

## Stack

- Vite + React + TypeScript
- Sass/SCSS
- React Router
- Hardcoded cases, blog posts, legal pages, and marketing content
- GitHub Pages deployment via GitHub Actions
- Playwright smoke/visual checks

## Local Development

```bash
npm install
npm run dev
```

## Checks

```bash
npm run lint
npm run build
npm run test:visual
```

`npm run test` runs lint, build, and Playwright checks.

## Routes

The build renders route content and metadata to static HTML. React hydrates that HTML in the browser.
Portuguese lives at the root and English at `/en/`. Articles keep their localized slugs, and the language selector links to the equivalent page. The build generates `dist/sitemap.xml` with reciprocal alternates. Update the route modification date in `vite.config.ts` when those pages change significantly. Article dates come from the blog catalog.

- `/`
- `/services`
- `/cases`
- `/cases/:id`
- `/blog`
- `/blog/:id`
- `/about`
- `/faq`
- `/privacy`
- `/terms`

## Deploy

Pushes to `main` run `.github/workflows/pages.yml`, deploy the root-base build to the detected Hostinger public root over SSH, check `https://aureondigital.co`, then build with the GitHub Pages base path and deploy `dist/`.

Hostinger serves the prerendered routes via Apache. The generated `.htaccess` keeps legacy redirects and uses the bilingual `404.html` for missing routes. Vite preview mirrors these HTTP statuses for local tests.

## Design Source

`workspace-files/` is kept as local Runable reference material and is ignored by Git.
