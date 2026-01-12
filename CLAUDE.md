# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GigRadar is a job aggregation platform that scrapes opportunities from 12 different sources (9 remote + 3 Buffalo, NY local) and displays them in a unified interface. The application streams results in real-time using Server-Sent Events (SSE).

**Architecture:** Monorepo with Express backend (TypeScript + CommonJS) and React frontend (TypeScript + Vite)

## Development Commands

### Root Level
```bash
# Install all dependencies (root + backend + frontend)
npm run install:all

# Run both backend and frontend concurrently
npm run dev

# Run individually
npm run dev:backend   # Starts backend on http://localhost:3001
npm run dev:frontend  # Starts frontend on http://localhost:5173

# Build both projects
npm run build
```

### Backend (`/backend`)
```bash
cd backend

# Development with hot reload
npm run dev

# Build TypeScript to /dist
npm run build

# Run production build
npm start
```

### Frontend (`/frontend`)
```bash
cd frontend

# Development server with hot reload
npm run dev

# Type check and build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

## Architecture

### Backend Architecture (`/backend/src`)

**Server (`server.ts`):** Express server with SSE streaming endpoint `/api/search` that orchestrates parallel scraper execution

**Type System (`types.ts`):** Shared types and utility functions:
- `Opportunity` interface: Core data model for all scraped jobs
- `OpportunityCallback`: Streaming callback pattern used by all scrapers
- Fast pay detection: Keywords and logic for identifying quick payment opportunities
- Category detection: Auto-categorizes jobs (freelance, gig, remote-job, tech, writing, etc.)
- Pay rate extraction: Regex patterns for various payment formats

**Scrapers (`/scrapers/*.ts`):** Each scraper exports a single function with signature:
```typescript
async function scrapeSomething(
  query: string,
  callback: OpportunityCallback,
  location?: string  // Only for local job scrapers
): Promise<void>
```

Scrapers call the callback immediately when an opportunity is found, enabling real-time streaming to the frontend.

**Remote Scrapers (9):** remotive, remoteok, reddit, hackernews, weworkremotely, jobicy, arbeitnow, workingnomads, himalayas

**Local Scrapers (3):** linkedin, craigslist, talent (all support location parameter, default: Buffalo, NY)

### Frontend Architecture (`/frontend/src`)

**Single Page App:** All UI in `App.tsx` - no routing or separate components

**SSE Integration:** Uses `fetch()` with `getReader()` to consume Server-Sent Events stream from `/api/search` endpoint

**Real-time Updates:** As each scraper finds opportunities, they immediately appear in the UI via streaming updates

**State Management:** React hooks only (useState, useCallback) - no external state libraries

**Search Modes:** Three preset filter modes (All/Remote/Local) that auto-select relevant sources

**Type Definitions (`types.ts`):** Frontend mirror of backend types plus UI-specific types (SearchFilters, SourceStatus)

### Data Flow

1. User initiates search → POST `/api/search` with query, sources, location, filters
2. Backend starts all selected scrapers in parallel
3. Each scraper calls callback with individual opportunities as found
4. Callback sends SSE event `{ type: 'opportunity', source, opportunity }`
5. Frontend reads stream and immediately appends to UI state
6. When scraper completes, sends `{ type: 'source_complete', source, error? }`
7. When all complete, sends `{ type: 'complete' }`

## Key Patterns

**Adding a New Scraper:**
1. Create `/backend/src/scrapers/newsource.ts` implementing the scraper function signature
2. Import and add to parallel execution in `server.ts` (line ~88-187)
3. Add source metadata to `/api/sources` endpoint (line ~31-50)
4. Add to frontend `SOURCES` constant in `/frontend/src/types.ts`

**Scraper Implementation Pattern:**
- Use axios for HTTP requests with timeout (15s recommended)
- Use cheerio for HTML parsing
- Call `detectFastPay()`, `detectCategory()`, `extractPayRate()` utilities
- Call callback for each opportunity immediately (don't batch)
- Add delays between requests for rate limiting
- Handle errors gracefully (throw to mark source as failed)

**TypeScript Configuration:**
- Backend: CommonJS modules (`"type": "commonjs"` in package.json)
- Frontend: ES modules (`"type": "module"` in package.json)
- Both use TypeScript 5.9.3 with strict mode

**Styling:** TailwindCSS v4 with custom utility classes (card, btn-primary, tag, etc.) defined in `/frontend/src/index.css`

## Common Development Workflows

**Testing a Single Scraper:**
Modify `server.ts` to only run one scraper temporarily, or use frontend source filters

**Debugging SSE Stream:**
Check browser DevTools Network tab for `/api/search` request with EventStream type

**Fast Pay Detection:**
Keywords defined in `FAST_PAY_KEYWORDS` in `backend/src/types.ts` - adjust threshold or keywords there

**Location Support:**
Only local scrapers (linkedin, craigslist, talent) accept location parameter. Buffalo, NY area locations defined in `BUFFALO_LOCATIONS` constant in frontend.

**API Timeout Issues:**
Default timeout is 15s per scraper in axios config - adjust if scrapers consistently fail
