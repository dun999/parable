# Parable — Project Steering

## What We're Building
Parable (useparable.xyz) is an AI-powered sustainable custom Halloween costume design platform. Users upload photos of recycled household materials, enter body measurements, and receive personalized costume designs — including visual concepts, cutting patterns, assembly instructions, safety notes, and waste reduction estimates.

## Stack
- **Framework**: Next.js 14 (App Router, TypeScript)
- **Styling**: Tailwind CSS + custom design system (dark Halloween-meets-eco aesthetic)
- **Auth**: NextAuth.js (GitHub + Google OAuth, plus email magic link)
- **Database**: PostgreSQL via Prisma ORM
- **Storage**: Vercel Blob (or S3-compatible) for uploaded images and generated assets
- **AI — Vision**: OpenAI GPT-4o vision for material identification from photos
- **AI — Design**: OpenAI GPT-4o for costume concept generation, instructions, patterns
- **AI — Images**: DALL-E 3 for visual costume concept rendering
- **Testing**: Vitest (unit), Playwright (e2e)
- **Deployment target**: Vercel

## Design Principles
- Polished, distinctive: dark background (#0a0a0f), orange-to-purple gradient accents, earthy greens for sustainability signals
- Mobile-first responsive layout
- Accessible (WCAG AA)
- Never break existing functionality when making changes
- Keep secrets in environment variables, never in code

## Key Features
1. Material upload & CV identification (GPT-4o vision)
2. Body measurement input with size guide
3. Costume concept generation with DALL-E 3 rendering
4. Printable cutting patterns (SVG)
5. Step-by-step assembly instructions
6. Safety recommendations
7. Waste reduction impact estimate
8. User accounts with saved designs
9. Public design gallery

## Kiroween Hackathon
- Category: **Frankenstein** (stitches together multiple AI capabilities)
- Repo must have public `.kiro/` directory with specs, steering, hooks, agents
- Domain: useparable.xyz
