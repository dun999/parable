# Code Conventions

## TypeScript
- Strict mode enabled; no `any` without a comment explaining why
- Prefer `interface` for objects, `type` for unions/intersections
- All async functions must handle errors (try/catch or Result types)
- Use Zod for all external input validation: request bodies, URL segments and query params, AI responses and env
- Imports: `@/…` for anything outside the current folder; `./…` only for a file in the same folder

## File Naming
- Components: PascalCase (`MaterialTray.tsx`)
- Hooks: camelCase with `use` prefix (`useLookHistory.ts`)
- Server actions: camelCase files (none yet; sign-in uses inline actions in `app/auth/signin/page.tsx`)
- API routes: kebab-case directories (`app/api/analyze/route.ts`)
- Utility files: camelCase (`rateLimit.ts`)

## Component Structure
```
components/
  ui/          # generic, reusable primitives (Button, Field, Swatch)
  features/    # domain-specific components (DesignCard, Studio)
    studio/    # Studio and its parts (Customizer, MaterialTray)
  layout/      # page-level layout (Header, Footer)
```

## Styling
- UI colours come from the Tailwind tokens in `tailwind.config.ts`. Inside arbitrary values and in CSS, use `theme(colors.…)` instead of repeating a hex
- Literal colours belong only to artwork (the SVG engine in `src/lib/art`, the logo, the hero table, paint swatches) and third-party brand marks

## API Conventions
- All API responses: `{ data, error, meta? }`
- Errors include `code`, `message`, `details?`
- Routes that return a document (the printable cutting sheet) answer with HTML on success and the same `{ error }` JSON on failure
- An id that fails validation gets the same 404 as a missing record, so ids can't be probed
- Use HTTP status codes correctly
- Rate-limit AI endpoints

## Testing
- Every server action has at least one unit test
- Every API route has at least one integration test
- E2e tests cover the happy path of each major user flow
- Test files co-located: `foo.ts` → `foo.test.ts`, e2e in `e2e/`
- Tests mock `@/lib/env` instead of changing `process.env`

## Environment Variables
- All secrets via `.env.local` (never committed)
- Documented in `.env.example`
- Validated at startup with Zod schema in `lib/env.ts`
- Server code reads them through `env` from `lib/env.ts`, never `process.env`. The exceptions: `next.config.mjs` (it runs before the app), `lib/art/url.ts` (it runs in the browser, where Next only inlines literal `process.env.NEXT_PUBLIC_…` reads) and tooling outside `src/` (`playwright.config.ts`, `scripts/`)

## Git
- Conventional commits: `feat:`, `fix:`, `refactor:`, `style:`, `chore:`, `docs:`, `test:`
- Feature branches off `main`
- No force-push to `main`
