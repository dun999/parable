# Spec: Parable — AI Sustainable Halloween Costume Designer

## Overview
Parable transforms recycled household materials into personalized Halloween costumes, and small decorations called knick-knacks, using computer vision, generative AI, and interactive design tools. Users photograph available waste materials, enter body measurements (or, for a knick-knack, a size and a place), and receive complete designs with visual renders, a printable cutting sheet, assembly instructions, safety notes, and sustainability impact metrics.

## Target Users
- Eco-conscious families preparing for Halloween
- Budget-conscious costume makers
- Creative DIY enthusiasts
- Parents seeking low-waste, fun activities with children

---

## User Stories

### Authentication
- As a visitor, I can browse the public gallery without signing in
- As a user, I can sign up with GitHub, Google, or email magic link
- As a visitor, I can continue as a guest: an account with no email, kept on this browser by its session cookie for 30 days, so I can try saved designs, the profile and gallery sharing. Guest sign-ins are limited to 5 per visitor per hour
- As a user, my saved designs persist across sessions
- As a user, I can see my design history and generation count

### Material Upload & Analysis
- As a user, I can upload up to 10 photos of household materials
- As a user, I can drag-and-drop images onto the upload zone
- After upload, the system identifies materials via the vision model (Gemini 2.5 Flash Lite) within 10 seconds
- Identified materials are shown as editable cards (name, color, quantity, condition)
- I can manually add materials the AI missed
- I can remove materials I don't want to use
- Material images are stored securely and linked to my session

### Body Measurements
- As a user, I can enter my body measurements (height, chest, waist, hips, inseam, arm length, head circumference)
- A size guide with illustrated diagrams explains how to measure
- Measurements auto-save to my profile once I'm signed in (not built yet: they are saved with each design)
- I can enter measurements for multiple family members

### Costume Generation
- Given materials + measurements, clicking "Generate Costume" triggers the AI pipeline
- Generation takes under 30 seconds and shows a progress indicator
- The AI (DeepSeek V4.1 Flash) returns:
  - Costume name and narrative concept
  - List of components with which materials to use
  - Estimated waste diverted in kg
  - Difficulty level (easy/medium/hard)
  - Estimated completion time
  - Safety notes
- FLUX.3 Klein paints the finished costume on a person, on demand after I customise it, using the engraved sketch of my look as its reference
- Up to 3 costume variations are shown for the same materials
- I can regenerate individual variations or the full set

### Patterns & Instructions
- As a user, I can view step-by-step assembly instructions
- Each step includes a text description and optional illustration
- I can open a printable cutting sheet (HTML, with a print button)
- Patterns are sized to my measurements
- Safety recommendations are highlighted in a dedicated section

### Sustainability Impact
- Each design shows estimated kg of waste diverted from landfill
- My profile accumulates total waste diverted across all designs
- A community counter shows total Parable waste diverted globally

### Gallery
- Public gallery shows the 24 newest shared designs, without the maker's name
- As a signed-in user, I can share one of my designs in the gallery from the studio, and take it out again. Signed out, the studio offers sign-in first and brings me back to the design
- Sharing a design I made before signing in attaches it to my account, so it shows in my profile and counts toward my total
- Anyone can open a shared design read-only. It shows the cutting list but never my body measurements
- Anyone can remix a shared design in the studio (swap parts, repaint, paint it, print its cutting sheet); only the owner's changes are saved
- Gallery filtered by difficulty, material type, style

### Knick-knacks
- As a user, I can switch the studio between Costume and Knick-knack. Each mode keeps its own result while I switch, and `/design?make=knickknack` opens knick-knack mode directly
- The same scanned materials feed both kinds, so I never photograph anything twice
- Instead of body measurements, I pick a size (Mini 10 cm, Shelf 20 cm, Showpiece 35 cm, or an exact height and width in cm) and where it goes (shelf, desk, windowsill, doorstep or table centrepiece)
- Every dimension in the cutting list follows the size I picked
- I can add wishes (Spooky, Cute, Everyday, Lights up, Kid can make it, Under an hour, or my own words). Everyday drops the Halloween theme so the piece works all year
- A knick-knack design has everything a costume design has: name, concept, components with cutting instructions, assembly steps, safety notes, build time, difficulty and kg of waste diverted
- Anything that lights up uses a battery LED tea light or battery fairy lights. No design, safety note or render suggests a candle or any real flame, and the LED rule is always the first safety note
- I can start from one of four presets (Box Manor, Tin Lantern, Newsprint Pumpkin, Potion Bottle) and mix their parts (body, top, and the optional decor and light), recolouring each one
- I can paint the finished piece standing on a shelf at dusk, and print its cutting sheet
- Knick-knacks count toward the same 3 free designs as costumes, and appear in my profile and the gallery under a Costumes / Knick-knacks filter

---

## Technical Requirements

### Performance
- Material analysis: < 10 seconds P90
- Costume generation: < 30 seconds P90
- Page load: < 3 seconds on 4G
- Images below the fold lazy-load; the engraved art is static SVG with long cache headers, versioned by a hash of the art code, and renders are stored as compressed WebP

### Security
- File upload validation: type (jpeg/png/webp), size (max 10MB per image)
- AI outputs validated with Zod before display
- CSRF protection on all mutations
- Rate limiting on AI endpoints, in memory per server instance: `/api/generate` 8 requests per 10 minutes per IP; `/api/analyze` 20 per 10 minutes per IP; `/api/render` 3 per hour per anonymous session or 12 per hour per signed-in user, plus 12 per hour per IP
- No user data shared with other users without explicit sharing action

### Accessibility
- WCAG 2.1 AA compliance
- Keyboard navigation for all interactions
- Screen reader labels on all interactive elements
- Color contrast ratios meet AA standards

### Storage
- Uploaded images and renders stored in Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set; without it they stay inline as data URLs, and uploaded photos are not kept after the scan
- Generated renders stored and URL-linked in DB
- Designs from anonymous sessions should expire after 90 days, and never for signed-in users (not built yet: nothing expires)

---

## Data Model
SQLite via Prisma (`prisma/schema.prisma`). Lists and objects are stored as JSON strings, because SQLite has no JSON column type. NextAuth's own tables (`Account`, `Session`, `VerificationToken`) are left out here.

### User
- id, name, email, emailVerified, image (the sign-in provider is on `Account`; a guest has no email and no `Account`, only a `Session`)
- totalWasteDivertedKg, generationsUsed
- createdAt, updatedAt

### MaterialAnalysis
- id, userId (nullable), sessionId
- imageUrlsJson (Blob URLs only; inline photos are not stored)
- identifiedMaterialsJson
- createdAt
- Hand-typed materials get a row too, with no images

### BodyMeasurements
- id, userId (nullable), sessionId, label (default "me")
- heightCm, chestCm, waistCm, hipsCm, inseamCm, armLengthCm, headCircumferenceCm
- createdAt, updatedAt

### CostumeDesign (both kinds)
- id, userId (nullable), sessionId
- kind: "costume" (default) or "knickknack"
- materialAnalysisId, measurementsId (nullable; knick-knacks have none), sizeJson (knick-knacks only: preset, heightCm, widthCm, place)
- costumeName, concept, componentsJson, assemblyStepsJson, safetyNotesJson
- wasteDivertedKg, estimatedTimeHours, difficultyLevel
- renderImageUrl, customizationJson (the customised look), patternsData (unused)
- isPublic (set when the owner shares it in the gallery), likes (unused)
- createdAt, updatedAt

### GlobalStats
- id ("singleton"), totalWasteDivertedKg, totalDesignsCreated

---

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page: work-table hero, how it works, dressing room, presets. Regenerated at most once a minute, so the community counter stays current |
| `/design` | The studio, one page for both kinds. `?make=knickknack` opens knick-knack mode, `?remix=<preset>` starts from a preset, `?design=<id>` opens a saved design |
| `/gallery` | Public community gallery, filterable by kind |
| `/profile` | User profile, saved designs, impact stats |
| `/auth/signin` | Sign-in: GitHub, Google, email magic link, or continue as a guest |
| `/privacy` | What Parable keeps, and who else handles it |
| `/art/...` | Engraved SVGs generated at build time: figures, knick-knacks, parts, scenes |
| `/api/auth/[...nextauth]` | NextAuth's sign-in, callback, CSRF and session endpoints |
| `/api/upload` | POST: upload material images |
| `/api/analyze` | POST: run material analysis |
| `/api/generate` | POST: generate a costume or knick-knack design |
| `/api/render` | POST: paint a customised look |
| `/api/patterns` | POST: printable HTML cutting sheet for any look (remixes and customised designs) |
| `/api/patterns/[id]` | GET: printable HTML cutting sheet for a saved design |
| `/api/designs/[id]` | GET: open a saved design (its owner, or anyone if public; measurements go to the owner only); PATCH: save the customised look |
| `/api/designs/[id]/share` | PUT: share a design in the gallery or take it out (`{ isPublic }`). Signed-in owners only |

---

## Acceptance Criteria

### Must Have (MVP)
- [x] User can upload material photos and see AI-identified materials
- [x] User can enter body measurements
- [x] System generates at least 1 costume design with visual render
- [x] Design shows assembly instructions and safety notes
- [x] Design shows waste reduction estimate
- [x] User can print a cutting sheet (printable HTML)
- [x] Auth with at least one OAuth provider
- [x] Responsive on mobile and desktop
- [x] .kiro directory with spec, steering, hooks

### Should Have
- [ ] 3 costume variations per generation
- [x] Public gallery
- [x] Cumulative waste reduction counter
- [ ] Measurement profiles for family members
- [x] Manual material editing

### Nice to Have
- [ ] Animation on costume render reveal
- [ ] Social sharing
- [ ] Costume difficulty filter in gallery
- [x] Print-friendly cutting sheet
