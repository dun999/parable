# Code Conventions

## TypeScript
- Strict mode enabled; no `any` without a comment explaining why
- Prefer `interface` for objects, `type` for unions/intersections
- All async functions must handle errors (try/catch or Result types)
- Use Zod for all external input validation

## File Naming
- Components: PascalCase (`MaterialUpload.tsx`)
- Hooks: camelCase with `use` prefix (`useMaterials.ts`)
- Server actions: camelCase (`generateCostume.ts`)
- API routes: kebab-case directories (`app/api/material-analysis/route.ts`)
- Utility files: camelCase (`formatMeasurements.ts`)

## Component Structure
```
components/
  ui/          # generic, reusable primitives (Button, Card, Input)
  features/    # domain-specific components (MaterialGrid, CostumeCard)
  layout/      # page-level layout (Header, Footer, Sidebar)
```

## API Conventions
- All API responses: `{ data, error, meta? }`
- Errors include `code`, `message`, `details?`
- Use HTTP status codes correctly
- Rate-limit AI endpoints

## Testing
- Every server action has at least one unit test
- Every API route has at least one integration test
- E2e tests cover the happy path of each major user flow
- Test files co-located: `foo.ts` → `foo.test.ts`, e2e in `e2e/`

## Environment Variables
- All secrets via `.env.local` (never committed)
- Documented in `.env.example`
- Validated at startup with Zod schema in `lib/env.ts`

## Git
- Conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`
- Feature branches off `main`
- No force-push to `main`
