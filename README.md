<p align="center"><img src="docs/brand/parable-banner.png" alt="Parable: raised from the recycling bin" width="840"></p>

# Parable: Halloween costumes and knick-knacks from household recycling

> Photograph what's in your recycling bin and get a costume to wear or a knick-knack for the shelf, planned and sized so you can actually build it.

**[useparable.xyz](https://useparable.xyz)** · Built with [Kiro](https://kiro.dev) for Kiroween 2026, **Frankenstein** category

> **Judges, start here:** open [useparable.xyz](https://useparable.xyz) and pick a figure under **Start from one of ours**, or go to the [studio](https://useparable.xyz/design) and photograph or type a few materials. The first 3 designs need no sign-in. For saved designs and gallery sharing without an account, use **Continue as a guest** on the [sign-in page](https://useparable.xyz/auth/signin). How Kiro was used is [below](#how-kiro-was-used), and the specs, steering, hooks and agents are in [`.kiro/`](.kiro).

---

## What is Parable?

Upload photos of cardboard, foil, newspaper, burlap and other household waste, and Parable designs something around what you actually have. The studio makes two kinds of thing from the same scan:

- **A costume** (the default), sized to the wearer's measurements.
- **A knick-knack**: a small piece for a shelf, desk, windowsill, doorstep or table centrepiece, 10 to 40 cm tall. You pick a size (Mini 10 cm, Shelf 20 cm, Showpiece 35 cm, or exact centimetres) and where it's going. The mood is Halloween by default; the "Everyday" wish drops the spooky theme.

Both kinds go through the same steps:

- **Material scan**: a vision model identifies each material, its colour and its condition
- **Design**: components with cutting dimensions, assembly steps and safety notes
- **Customizer**: swap parts between the presets and recolour every part. Costumes mix the Boxbot 3000, Foil Knight, Newsprint Witch and Burlap Scarecrow; knick-knacks mix the Box Manor, Tin Lantern, Newsprint Pumpkin and Potion Bottle (body and top, plus an optional decor and light)
- **Final render**: one AI painting of your piece, worn by a person or standing on a shelf at dusk
- **Printable cutting sheet** with each piece's dimensions, and a **waste-diverted estimate** in kg

Anything that lights up uses battery LED tea lights or fairy lights. The prompts and the default safety notes never suggest a real flame near paper, card or fabric.

All illustrations on the site, including the hero work table, the costume figures, the knick-knacks and the footer, are drawn in code as deterministic SVG scratchboard engravings (`src/lib/art/`). No stock or AI-generated images are bundled.

## The Frankenstein connection

Parable stitches three different AI models and a hand-written SVG art engine into one flow. Every model is reached through [OpenRouter](https://openrouter.ai) with one API key:

| Part | Default model | Role |
|---|---|---|
| Vision | `google/gemini-2.5-flash-lite` | Identifies materials in uploaded photos |
| Text | `deepseek/deepseek-v4.1-flash-1017` | Writes the costume or knick-knack design as validated JSON |
| Image | `black-forest-labs/flux-3-image-klein` | Paints the final render, using the engraved sketch of your piece as the reference |
| Art engine | in-repo SVG code | Draws the costumes, knick-knacks and customizer previews |

Override any model with `OPENROUTER_VISION_MODEL`, `OPENROUTER_TEXT_MODEL` or `OPENROUTER_IMAGE_MODEL`. Without an OpenRouter key, the app falls back to Boundless (DeepSeek V4.1 Flash) for text and OpenAI (GPT-4o, DALL·E 3) for vision and images; the routing lives in `src/lib/ai/client.ts`.

All AI output is checked with Zod before use (`src/lib/ai/materialAnalysis.ts`, `src/lib/ai/costumeGeneration.ts`), and prompts live in `src/lib/ai/prompts.ts`.

### Two kinds, one architecture

Knick-knacks reuse the costume pipeline instead of adding a second one. `type MakeKind = "costume" | "knickknack"` (`src/lib/make/kind.ts`) runs through every layer, and costume is the default wherever `kind` is missing, so older clients and saved designs behave as before.

- **Catalogs**: `src/lib/costume/catalog.ts` and `src/lib/knickknack/catalog.ts` share one shape (slots, parts with recipes, presets, draw order), registered in `src/lib/make/catalog.ts`. Knick-knack part ids start with `kk-`, so no id collides with a costume part.
- **Art**: knick-knack parts are drawn on a shared 400×400 shelf canvas with its own anchors, so any top fits any body. Presets are served at `/art/knickknack/{id}.svg` and every part at `/art/part/{partId}.svg`.
- **APIs**: `/api/generate`, `/api/render`, `/api/designs/[id]` and `/api/patterns` accept `kind` and validate the look against that kind's catalog.
- **Studio URLs**: `/design?make=knickknack` opens knick-knack mode, `/design?remix=<preset>` starts from a preset of either kind, and `/design?design=<id>` opens a saved design (yours, or a public one read-only).

## Getting started

### Prerequisites
- Node.js 22+
- An [OpenRouter API key](https://openrouter.ai/keys) for the AI steps

The database is a local SQLite file, so there is nothing else to install.

### Installation

```bash
git clone https://github.com/dun999/parable.git
cd parable
npm install

cp .env.example .env.local
# Edit .env.local: set NEXTAUTH_SECRET (openssl rand -base64 32) and OPENROUTER_API_KEY

npm run db:generate   # Prisma client
npm run db:push       # creates prisma/prisma/dev.db
npm run dev
```

Upgrading an existing database: back up `prisma/prisma/dev.db`, then run `npm run db:push` again. It adds the `kind` (default `"costume"`) and `sizeJson` columns and makes body measurements optional; existing designs keep working.

Open [http://localhost:3000](http://localhost:3000). The studio is at `/design` and the public gallery at `/gallery`.

### Environment variables

See [`.env.example`](.env.example) for the full list. The minimum:

```env
DATABASE_URL="file:./prisma/dev.db"
NEXTAUTH_SECRET="your-secret"
OPENROUTER_API_KEY="sk-or-..."
```

You can try the studio without signing in. Anonymous visitors get 3 designs, costumes and knick-knacks counted together; signed-in users get unlimited designs. Sign-in uses GitHub, Google or an email magic link through Resend, and each needs its own credentials in `.env.local`. **Continue as a guest** on the sign-in page needs none: it makes an account with no email, so you can try saved designs, the profile and gallery sharing without handing over an account (5 guest sign-ins per visitor per hour).

Uploaded photos and renders go to Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set. Without it, renders are stored inline as data URLs and photos are not kept after the scan, which is fine for local use.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, TypeScript) |
| Styling | Tailwind CSS, self-hosted IM Fell English and Geist fonts |
| Auth | NextAuth.js (GitHub, Google, email magic link) and guest sign-in |
| Database | SQLite + Prisma ORM |
| Storage | Vercel Blob (optional) |
| AI | OpenRouter (vision, text and image models above), with Boundless and OpenAI as fallbacks |
| Testing | Vitest + Playwright |

## Running tests

```bash
npm run test        # unit and route tests (Vitest)
npm run lint
npm run test:e2e    # Playwright; starts `npm run dev` on port 3000
```

The e2e suites (`e2e/design-flow.spec.ts` for costumes, `e2e/knickknack-flow.spec.ts` for knick-knacks) mock every AI call in the browser, so they need no API key and cost nothing.

To run the e2e suite against a server that is already up, set `PLAYWRIGHT_BASE_URL`, for example `PLAYWRIGHT_BASE_URL=http://localhost:3200 npm run test:e2e`.

## How Kiro was used

The `.kiro/` directory is committed on purpose:

- **`specs/parable.md`**: the product spec with user stories and acceptance criteria
- **`specs/premium-redesign.md`**: the spec for the engraved-art redesign, workbench hero and continuous studio
- **`steering/project.md`**: stack and design decisions
- **`steering/conventions.md`**: code conventions (Zod at every boundary, `{ data, error }` API shape, tests next to code)
- **`steering/ai-integration.md`**: the material-analysis and costume-generation pipelines
- **`hooks/`**: on-save, pre-commit and post-generate hooks
- **`agents/`**: Costume Designer and Material Analyst agent definitions

## Deployment

The app runs anywhere Node runs. SQLite needs a persistent disk, so for serverless hosts such as Vercel, change the Prisma `provider` to `postgresql`, point `DATABASE_URL` at a Postgres database and run `npm run db:push`.

## Credits

- IM Fell English font by Igino Marini, SIL Open Font License 1.1 (`src/app/fonts/IMFellEnglish-OFL.txt`)
- Geist fonts by Vercel, SIL Open Font License 1.1

## License

[MIT](LICENSE)
