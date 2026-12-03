# 🎃 Parable — sustainable Halloween costumes from household waste

> Photograph what's in your recycling bin, get a costume you can actually build.

**[useparable.xyz](https://useparable.xyz)** · Built with [Kiro](https://kiro.dev) for Kiroween 2026, **Frankenstein** category

---

## What is Parable?

Upload photos of cardboard, foil, newspaper, burlap and other household waste, enter your measurements, and Parable designs a costume around what you actually have:

- **Material scan**: a vision model identifies each material, its colour, condition and how useful it is for costumes
- **Costume design**: components, cutting dimensions sized to your body, assembly steps and safety notes
- **Customizer**: swap parts between the four base costumes (Boxbot, Foil Knight, Newsprint Witch, Burlap Scarecrow) and recolour every part
- **Final render**: one AI painting of your customized figure
- **Printable cutting sheet** with each piece's dimensions, and a **waste-diverted estimate** in kg

All illustrations on the site, including the hero work table, the costume figures and the footer, are drawn in code as deterministic SVG scratchboard engravings (`src/lib/art/`). No stock or AI-generated images are bundled.

## The Frankenstein connection

Parable stitches three different AI models and a hand-written SVG art engine into one flow. Every model is reached through [OpenRouter](https://openrouter.ai) with one API key:

| Part | Default model | Role |
|---|---|---|
| Vision | `google/gemini-2.5-flash-lite` | Identifies materials in uploaded photos |
| Text | `deepseek/deepseek-v4.1-flash-1017` | Writes the costume design as validated JSON |
| Image | `black-forest-labs/flux-3-image-klein` | Paints the final render from your customized figure |
| Art engine | in-repo SVG code | Draws the costumes and customizer previews |

Override any model with `OPENROUTER_VISION_MODEL`, `OPENROUTER_TEXT_MODEL` or `OPENROUTER_IMAGE_MODEL`. All AI output is checked with Zod before use (`src/lib/schemas.ts`), and prompts live in `src/lib/ai/prompts.ts`.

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

Open [http://localhost:3000](http://localhost:3000). The studio is at `/design` and the public gallery at `/gallery`.

### Environment variables

See [`.env.example`](.env.example) for the full list. The minimum:

```env
DATABASE_URL="file:./prisma/dev.db"
NEXTAUTH_SECRET="your-secret"
OPENROUTER_API_KEY="sk-or-..."
```

You can try the studio without signing in. Anonymous visitors get 3 designs; signed-in users get unlimited designs. Sign-in uses GitHub, Google or an email magic link through Resend, and each needs its own credentials in `.env.local`.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, TypeScript) |
| Styling | Tailwind CSS, self-hosted IM Fell English and Geist fonts |
| Auth | NextAuth.js (GitHub, Google, email magic link) |
| Database | SQLite + Prisma ORM |
| AI | OpenRouter (vision, text and image models above) |
| Testing | Vitest + Playwright |

## Running tests

```bash
npm run test        # unit and route tests (Vitest)
npm run lint
npm run test:e2e    # Playwright; starts `npm run dev` on port 3000
```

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
