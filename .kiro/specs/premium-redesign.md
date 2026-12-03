# Spec: Premium redesign — engraved art, workbench hero, continuous studio

Status: in progress · Owner: Kiro · Date: 2026-12-03

## Goals
1. Replace the pixel-art look with one consistent, hand-crafted illustration style.
2. Hero: an interactive, 360° round work table with four detailed costume miniatures
   placed at irregular spots ("dropped on the table"), not a uniform spinning wheel.
3. One continuous design studio instead of a step-by-step wizard.
4. After scanning, users fully customize the costume: swap parts between costumes,
   recolor every part, then render one final AI image.

## Decisions (agreed with the user)
| Topic | Decision |
|-------|----------|
| Imagery source | Drawn in code. No AI-generated imagery for the site itself. |
| Art style | Scratchboard engraving: warm ink lines on near-black, tone made by line width. |
| Theme | Dark (`#0a0a0f`), steering palette kept. |
| Hero | 4 miniatures on a round tree-slice table; drag to turn 360°; they drop in on load. |
| Costumes | Boxbot (cardboard), Foil Knight (foil), Newsprint Witch (newspaper), Burlap Scarecrow (burlap + flannel). |
| Customizer | Layered vector preview (instant) + one "Render" button that calls DALL·E 3. |
| Flow | Single page: drop photos → materials appear → measurements → design appears → customize. |

## Art pipeline
- `src/lib/art/core/*` — deterministic engraving engine (seeded RNG, noise, variable-width
  hatch ribbons, stipple, strokes). Server-only.
- `src/lib/art/parts/*` — one draw function per costume part. Every part is drawn on the
  same 400×720 figure canvas against shared anchors, so any head fits any body.
- Colors are CSS custom properties with fallbacks: `var(--head-main,#b3814a)`. Static
  `<img>` uses the fallbacks; inline SVG in the studio is recolored live by setting the
  variables on the container. No re-render of path data is needed to recolor.
- `src/app/art/[...slug]/route.ts` serves every part, figure and scene as a static SVG
  generated at build time (`force-static` + `generateStaticParams`).

## Data model
- `src/lib/costume/catalog.ts` (shared, no drawing code): slots, part ids, names, materials,
  default colors, build recipes, preset looks.
- `CostumeLook` = `{ parts: Record<Slot, PartId | "none">, colors: Record<Slot, {main, trim}> }`.
- The generation prompt asks the model to pick a `look` from the catalog. The response is
  validated with Zod; if it is missing or invalid, `inferLook()` maps components/materials
  to parts by keyword.
- `CostumeDesign.customizationJson` (new, nullable) stores the user's look.

## API changes
| Route | Change |
|-------|--------|
| `POST /api/generate` | Response design gains optional `look`. |
| `POST /api/render` | New. Renders a look with DALL·E 3. Rate limited. |
| `PATCH /api/designs/[id]` | New. Saves a look (owner = user id or session id). |
| `POST /api/patterns` | New. Printable pattern sheet from a posted plan (for remixes). |

## Acceptance criteria
- [ ] Hero table turns by drag, touch, and arrow keys; inertia; settles on a costume.
- [ ] Miniatures sit at irregular positions with correct depth order and scale.
- [ ] Reduced-motion users get no drop animation and no idle drift.
- [ ] No cards or divider lines on the landing page; footer is a full engraved scene.
- [ ] Studio is one page; no step bar; results appear in place.
- [ ] Every slot can be swapped to any compatible part; every slot can be recolored.
- [ ] Undo/redo, shuffle, reset to the AI's pick.
- [ ] Build plan (components, totals) updates when parts change.
- [ ] Render button produces one DALL·E image or a graceful error.
- [ ] `tsc`, `next lint`, `vitest`, `next build` pass.
