# Parable — Project Steering

## What We're Building
Parable (useparable.xyz) is an AI-powered sustainable custom Halloween costume design platform. Users upload photos of recycled household materials, enter body measurements, and receive personalized costume designs — including visual concepts, a printable cutting sheet, assembly instructions, safety notes, and waste reduction estimates. The same scan can also become a knick-knack: a small decoration for a shelf, desk, windowsill, doorstep or table, sized by height and place instead of body measurements.

## Stack
- **Framework**: Next.js 14 (App Router, TypeScript)
- **Styling**: Tailwind CSS + custom design system (dark Halloween-meets-eco aesthetic)
- **Auth**: NextAuth.js (GitHub + Google OAuth, plus email magic link), and guest sign-in: an account with no email and a database session (`src/lib/guest.ts`)
- **Database**: SQLite via Prisma ORM (local file `prisma/prisma/dev.db`)
- **Storage**: Vercel Blob, optional. Without `BLOB_READ_WRITE_TOKEN`, uploaded photos and renders are inline data URLs, and the photos are not kept after the scan
- **AI**: OpenRouter is primary, with one key (`OPENROUTER_API_KEY`) for all three jobs. Routing and defaults live in `src/lib/ai/client.ts`
  - **Vision**: Gemini 2.5 Flash Lite (`google/gemini-2.5-flash-lite`) identifies materials in uploaded photos
  - **Text**: DeepSeek V4.1 Flash (`deepseek/deepseek-v4.1-flash-1017`) writes the costume or knick-knack design as JSON
  - **Images**: FLUX.3 Klein (`black-forest-labs/flux-3-image-klein`) paints the final render, using the engraved sketch as its reference image
  - **Fallbacks**, used only without an OpenRouter key: Boundless (DeepSeek V4.1 Flash) for text, OpenAI GPT-4o for vision (and for text when Boundless isn't set), DALL·E 3 for images
  - Each OpenRouter model can be overridden with `OPENROUTER_VISION_MODEL`, `OPENROUTER_TEXT_MODEL` or `OPENROUTER_IMAGE_MODEL`
- **Testing**: Vitest (unit), Playwright (e2e)
- **Deployment target**: Vercel

## Design Principles
- Polished, distinctive "lantern-lit workshop" look: warm workbench black, cream ink, one ember accent. Tokens live in `tailwind.config.ts`:
  - `ground` `#100e0b` for the page, `ground-raised` `#18150f` for surfaces
  - `ink` `#efe3c8` for text, then `ink-body` `#c2b8a3`, `ink-muted` `#9a907c` and `ink-faint` `#8c8270`. Every text colour passes WCAG AA on both grounds
  - `accent` `#d9702e` (hover `#e8843f`), the only accent colour
  - `sage` `#9fb087` for eco and impact numbers only, `danger` `#e59a82` for errors
  - `line` (ink at 10%) for hairlines, `line-strong` (ink at 40%) for control borders that need 3:1 contrast
  - IM Fell English for display type, Geist for body and UI text
- Mobile-first responsive layout
- Accessible (WCAG AA)
- Never break existing functionality when making changes
- Keep secrets in environment variables, never in code

## Key Features
1. Material upload & CV identification (Gemini 2.5 Flash Lite vision)
2. Body measurement input with size guide
3. Costume concept generation (DeepSeek V4.1 Flash) with an on-demand FLUX.3 Klein render
4. Printable cutting sheet (HTML)
5. Step-by-step assembly instructions
6. Safety recommendations
7. Waste reduction impact estimate
8. User accounts with saved designs
9. Public design gallery
10. Knick-knack mode: the studio's Costume | Knick-knack switch turns the same scan into a small decoration, sized by height and place. Anything that lights up uses battery LEDs only
11. Customizer: swap parts between the presets, recolour every part, shuffle, undo/redo and reset to the original; the build plan follows the mix
12. Engraved SVG art engine (`src/lib/art/`): every illustration, figure and part preview is drawn in code as a deterministic scratchboard engraving and served as static SVG under `/art/`

## Kiroween Hackathon
- Category: **Frankenstein** (stitches together multiple AI capabilities)
- Repo must have public `.kiro/` directory with specs, steering, hooks, agents
- Domain: useparable.xyz
