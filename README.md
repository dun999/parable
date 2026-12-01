# 🎃 Parable — AI Sustainable Halloween Costume Designer

> Turn your household waste into a Halloween costume with AI.

**[useparable.xyz](https://useparable.xyz)** · Built for [Kiroween 2026](https://kiro.dev) — Frankenstein category

---

## What is Parable?

Parable is an AI-powered platform that transforms recycled household materials into creative, wearable Halloween costumes. Upload photos of your available waste materials, enter your body measurements, and receive a complete costume design — including:

- **Visual render** (DALL-E 3)
- **Cutting patterns** sized to your measurements
- **Step-by-step assembly instructions**
- **Safety recommendations**
- **Waste diversion impact estimate** (kg kept from landfill)

## The Frankenstein Connection

Parable stitches together multiple AI capabilities into one cohesive platform — just like Frankenstein's monster:

| AI Component | Role |
|---|---|
| **GPT-4o Vision** | Identifies materials from uploaded photos |
| **GPT-4o** | Generates costume concepts, components, and instructions |
| **DALL-E 3** | Renders the finished costume visually |

## Getting Started

### Prerequisites
- Node.js 22+
- PostgreSQL database
- OpenAI API key

### Installation

```bash
git clone https://github.com/your-org/parable
cd parable
npm install

# Set up environment
cp .env.example .env.local
# Edit .env.local with your credentials

# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Environment Variables

See [`.env.example`](.env.example) for all required variables. The minimum to get started:

```env
DATABASE_URL="postgresql://..."
NEXTAUTH_SECRET="your-secret"
OPENAI_API_KEY="sk-..."
```

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, TypeScript) |
| Styling | Tailwind CSS |
| Auth | NextAuth.js v5 (GitHub, Google, email magic link) |
| Database | PostgreSQL + Prisma ORM |
| Storage | Vercel Blob |
| AI | OpenAI GPT-4o + DALL-E 3 |
| Testing | Vitest + Playwright |
| Deployment | Vercel |

## Running Tests

```bash
# Unit tests
npm run test

# Unit tests with coverage
npm run test:coverage

# E2e tests (requires running dev server)
npm run test:e2e
```

## Kiro Configuration

The `.kiro/` directory contains:

- **`specs/parable.md`** — Full product specification with user stories and acceptance criteria
- **`steering/project.md`** — Stack and design decisions
- **`steering/conventions.md`** — Code conventions and patterns
- **`steering/ai-integration.md`** — AI pipeline guidance
- **`hooks/`** — On-save, pre-commit, and post-generate hooks
- **`agents/`** — Costume Designer and Material Analyst agent definitions

## Deployment

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-org/parable)

Set the environment variables in Vercel, run `npm run db:push` against your production database, and deploy.

## Contributing

This is an open-source project. PRs welcome — please follow the conventions in `.kiro/steering/conventions.md` and ensure tests pass before submitting.

## License

MIT
