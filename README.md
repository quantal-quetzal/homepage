[![Gitpod Ready-to-Code](https://img.shields.io/badge/Gitpod-Ready--to--Code-blue?logo=gitpod)](https://gitpod.io/#https://github.com/quantal-quetzal/homepage)

# Homepage

The [personal training toolkit](training/README.md) contains the Felix wordmark, printable session plan and German invoice generator.

## Trainingswerkstatt

The `/coach` route provides local season planning, cycle timelines, a weekly
calendar, and a training editor. The German documentation covers the current
workflows, local storage, and the target design for a compact plan view with a
separate cycle editing mode. See the [Trainingswerkstatt README](docs/coach/README.md).

## Development

```sh
pnpm install
pnpm dev
```

Create the production build with `pnpm build` and preview it locally with
`pnpm preview`.

## Social metadata and static route documents

The Vite plugin in `vite.config.ts` generates an HTML document for each
shareable route and a sitemap using the same canonical URLs. Netlify serves
directory URLs with a trailing slash. The homepage supplies the template for
the route metadata and the shared Person identifier.

The training page also includes the full React markup at build time.
`src/prerender.tsx` loads it with an in-memory router. The browser hydrates
that markup and applies seasonal wording after the first render. Keep the
initial render independent of the build date and browser-only state.
Other routes render on the client. No production Node server is required.

### Adding a shareable route

1. Add the page to `src/router.tsx`.
2. Add its metadata to `src/seo.ts`. Publication metadata is generated
   automatically from `src/data/publications.ts`.
3. Add an exact `200` rewrite from the public route to its generated
   `<route>/index.html` document in `netlify.toml`.
4. Run `pnpm check`, then optionally inspect the generated document in `dist/`
   to confirm its canonical URL and Open Graph values.

Do not remove the build plugin unless route-specific previews are no longer
required or the site moves to an SSR/prerendering framework.

## Regression tests

The project includes regression tests for the main routes and linked PDF
resources. Run them with `pnpm test`. Use `pnpm typecheck` for strict TypeScript
validation. `pnpm check` runs the type checker, tests, and production build,
matching the validation performed in CI.
