# Spec: Parable — AI Sustainable Halloween Costume Designer

## Overview
Parable transforms recycled household materials into personalized Halloween costumes using computer vision, generative AI, and interactive design tools. Users photograph available waste materials, enter body measurements, and receive complete costume designs with visual renders, cutting patterns, assembly instructions, safety notes, and sustainability impact metrics.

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
- As a user, my saved designs persist across sessions
- As a user, I can see my design history and generation count

### Material Upload & Analysis
- As a user, I can upload up to 10 photos of household materials
- As a user, I can drag-and-drop images onto the upload zone
- After upload, the system identifies materials via GPT-4o vision within 10 seconds
- Identified materials are shown as editable cards (name, color, quantity, condition)
- I can manually add materials the AI missed
- I can remove materials I don't want to use
- Material images are stored securely and linked to my session

### Body Measurements
- As a user, I can enter my body measurements (height, chest, waist, hips, inseam, arm length, head circumference)
- A size guide with illustrated diagrams explains how to measure
- Measurements auto-save to my profile once I'm signed in
- I can enter measurements for multiple family members

### Costume Generation
- Given materials + measurements, clicking "Generate Costume" triggers the AI pipeline
- Generation takes under 30 seconds and shows a progress indicator
- The AI returns:
  - Costume name and narrative concept
  - List of components with which materials to use
  - Estimated waste diverted in kg
  - Difficulty level (easy/medium/hard)
  - Estimated completion time
  - Safety notes
- DALL-E 3 generates a visual render of the finished costume
- Up to 3 costume variations are shown for the same materials
- I can regenerate individual variations or the full set

### Patterns & Instructions
- As a user, I can view step-by-step assembly instructions
- Each step includes a text description and optional illustration
- I can download printable cutting patterns as PDF
- Patterns are sized to my measurements
- Safety recommendations are highlighted in a dedicated section

### Sustainability Impact
- Each design shows estimated kg of waste diverted from landfill
- My profile accumulates total waste diverted across all designs
- A community counter shows total Parable waste diverted globally

### Gallery
- Public gallery shows top-rated community designs (anonymized)
- Designs can be saved/forked by other users
- Gallery filtered by difficulty, material type, style

---

## Technical Requirements

### Performance
- Material analysis: < 10 seconds P90
- Costume generation: < 30 seconds P90
- Page load: < 3 seconds on 4G
- Images optimized via Next.js Image with lazy loading

### Security
- File upload validation: type (jpeg/png/webp), size (max 10MB per image)
- AI outputs validated with Zod before display
- CSRF protection on all mutations
- Rate limiting on AI endpoints: 10 requests/hour per IP, 20 per authenticated user/hour
- No user data shared with other users without explicit sharing action

### Accessibility
- WCAG 2.1 AA compliance
- Keyboard navigation for all interactions
- Screen reader labels on all interactive elements
- Color contrast ratios meet AA standards

### Storage
- Uploaded images stored in Vercel Blob / S3
- Generated renders stored and URL-linked in DB
- Designs expire after 90 days for anonymous users, never for authenticated users

---

## Data Model

### User
- id, email, name, image, provider
- totalWasteDivertedKg
- createdAt, updatedAt

### MaterialAnalysis
- id, userId (nullable), sessionId
- images[] (blob URLs)
- identifiedMaterials (JSON)
- createdAt

### BodyMeasurements
- id, userId (nullable), sessionId, label (default "me")
- heightCm, chestCm, waistCm, hipsCm, inseamCm, armLengthCm, headCircumferenceCm
- createdAt, updatedAt

### CostumeDesign
- id, userId (nullable), sessionId
- materialAnalysisId, measurementsId
- costumeName, concept, components (JSON), assemblySteps (JSON)
- safetyNotes (JSON), wasteDivertedKg, estimatedTimeHours, difficultyLevel
- renderImageUrl, patternsUrl
- isPublic, likes
- createdAt, updatedAt

---

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with hero, how-it-works, gallery preview |
| `/design` | Main design flow (multi-step) |
| `/design/[id]` | View a specific design |
| `/gallery` | Public community gallery |
| `/profile` | User profile, saved designs, impact stats |
| `/api/upload` | POST: upload material images |
| `/api/analyze` | POST: run material analysis |
| `/api/generate` | POST: generate costume designs |
| `/api/patterns/[id]` | GET: download patterns PDF |
| `/api/designs/[id]` | GET/PUT/DELETE: manage designs |

---

## Acceptance Criteria

### Must Have (MVP)
- [x] User can upload material photos and see AI-identified materials
- [x] User can enter body measurements
- [x] System generates at least 1 costume design with visual render
- [x] Design shows assembly instructions and safety notes
- [x] Design shows waste reduction estimate
- [x] User can download printable patterns (PDF)
- [x] Auth with at least one OAuth provider
- [x] Responsive on mobile and desktop
- [x] .kiro directory with spec, steering, hooks

### Should Have
- [ ] 3 costume variations per generation
- [ ] Public gallery
- [ ] Cumulative waste reduction counter
- [ ] Measurement profiles for family members
- [ ] Manual material editing

### Nice to Have
- [ ] Animation on costume render reveal
- [ ] Social sharing
- [ ] Costume difficulty filter in gallery
- [ ] Print-friendly pattern layout
