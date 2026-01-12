import express, { Request, Response } from 'express';
import cors from 'cors';
// Remote job scrapers
import { scrapeRemotive } from './scrapers/remotive';
import { scrapeRemoteOK } from './scrapers/remoteok';
import { scrapeReddit } from './scrapers/reddit';
import { scrapeHackerNews } from './scrapers/hackernews';
import { scrapeWeWorkRemotely } from './scrapers/weworkremotely';
import { scrapeJobicy } from './scrapers/jobicy';
import { scrapeArbeitnow } from './scrapers/arbeitnow';
import { scrapeWorkingNomads } from './scrapers/workingnomads';
import { scrapeHimalayas } from './scrapers/himalayas';
// Local job scrapers (working ones only)
import { scrapeLinkedIn } from './scrapers/linkedin';
import { scrapeCraigslist } from './scrapers/craigslist';
import { scrapeTalent } from './scrapers/talent';
import type { Opportunity } from './types';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: ['https://gigradar.netlify.app', 'http://localhost:5173'],
  credentials: true
}));
app.use(express.json());

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get available sources
app.get('/api/sources', (_req: Request, res: Response) => {
  res.json({
    sources: [
      // Remote job sources
      { id: 'remotive', name: 'Remotive', description: 'Curated remote jobs', type: 'remote' },
      { id: 'remoteok', name: 'RemoteOK', description: 'Remote job board', type: 'remote' },
      { id: 'weworkremotely', name: 'We Work Remotely', description: 'Premium remote jobs', type: 'remote' },
      { id: 'jobicy', name: 'Jobicy', description: 'Remote job listings', type: 'remote' },
      { id: 'arbeitnow', name: 'Arbeitnow', description: 'EU & Remote jobs', type: 'remote' },
      { id: 'workingnomads', name: 'Working Nomads', description: 'Digital nomad jobs', type: 'remote' },
      { id: 'himalayas', name: 'Himalayas', description: 'Remote job search', type: 'remote' },
      { id: 'reddit', name: 'Reddit', description: 'r/forhire, r/slavelabour', type: 'remote' },
      { id: 'hn', name: 'Hacker News', description: 'Who is Hiring threads', type: 'remote' },
      // Local job sources (Buffalo, NY)
      { id: 'linkedin', name: 'LinkedIn', description: 'Professional network jobs', type: 'local' },
      { id: 'craigslist', name: 'Craigslist', description: 'Buffalo area jobs & gigs', type: 'local' },
      { id: 'talent', name: 'Talent.com', description: 'Job aggregator', type: 'local' },
    ]
  });
});

// Default location for Buffalo NY area
const DEFAULT_LOCATION = 'Buffalo, NY';

// Search endpoint with Server-Sent Events for streaming results
app.post('/api/search', async (req: Request, res: Response) => {
  const {
    query = 'jobs',
    sources = [
      // Remote sources
      'remotive', 'remoteok', 'reddit', 'hn', 'jobicy', 'workingnomads', 'weworkremotely', 'arbeitnow', 'himalayas',
      // Local sources
      'linkedin', 'craigslist', 'talent'
    ],
    location = DEFAULT_LOCATION,
    fastPayOnly = false
  } = req.body;

  // Set up SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (data: object) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const sendOpportunity = (source: string, opportunity: Opportunity) => {
    sendEvent({ type: 'opportunity', source, opportunity });
  };

  const sendSourceComplete = (source: string, error?: string) => {
    sendEvent({ type: 'source_complete', source, error });
  };

  // Run scrapers in parallel
  const scraperPromises: Promise<void>[] = [];

  // REMOTE JOB SCRAPERS
  if (sources.includes('remotive')) {
    scraperPromises.push(
      scrapeRemotive(query, (opp) => sendOpportunity('remotive', opp))
        .then(() => sendSourceComplete('remotive'))
        .catch((err) => sendSourceComplete('remotive', err.message))
    );
  }

  if (sources.includes('remoteok')) {
    scraperPromises.push(
      scrapeRemoteOK(query, (opp) => sendOpportunity('remoteok', opp))
        .then(() => sendSourceComplete('remoteok'))
        .catch((err) => sendSourceComplete('remoteok', err.message))
    );
  }

  if (sources.includes('reddit')) {
    scraperPromises.push(
      scrapeReddit(query, (opp) => sendOpportunity('reddit', opp))
        .then(() => sendSourceComplete('reddit'))
        .catch((err) => sendSourceComplete('reddit', err.message))
    );
  }

  if (sources.includes('hn')) {
    scraperPromises.push(
      scrapeHackerNews(query, (opp) => sendOpportunity('hn', opp))
        .then(() => sendSourceComplete('hn'))
        .catch((err) => sendSourceComplete('hn', err.message))
    );
  }

  if (sources.includes('weworkremotely')) {
    scraperPromises.push(
      scrapeWeWorkRemotely(query, (opp) => sendOpportunity('weworkremotely', opp))
        .then(() => sendSourceComplete('weworkremotely'))
        .catch((err) => sendSourceComplete('weworkremotely', err.message))
    );
  }

  if (sources.includes('jobicy')) {
    scraperPromises.push(
      scrapeJobicy(query, (opp) => sendOpportunity('jobicy', opp))
        .then(() => sendSourceComplete('jobicy'))
        .catch((err) => sendSourceComplete('jobicy', err.message))
    );
  }

  if (sources.includes('arbeitnow')) {
    scraperPromises.push(
      scrapeArbeitnow(query, (opp) => sendOpportunity('arbeitnow', opp))
        .then(() => sendSourceComplete('arbeitnow'))
        .catch((err) => sendSourceComplete('arbeitnow', err.message))
    );
  }

  if (sources.includes('workingnomads')) {
    scraperPromises.push(
      scrapeWorkingNomads(query, (opp) => sendOpportunity('workingnomads', opp))
        .then(() => sendSourceComplete('workingnomads'))
        .catch((err) => sendSourceComplete('workingnomads', err.message))
    );
  }

  if (sources.includes('himalayas')) {
    scraperPromises.push(
      scrapeHimalayas(query, (opp) => sendOpportunity('himalayas', opp))
        .then(() => sendSourceComplete('himalayas'))
        .catch((err) => sendSourceComplete('himalayas', err.message))
    );
  }

  // LOCAL JOB SCRAPERS (with location support)
  if (sources.includes('linkedin')) {
    scraperPromises.push(
      scrapeLinkedIn(query, (opp) => sendOpportunity('linkedin', opp), location)
        .then(() => sendSourceComplete('linkedin'))
        .catch((err) => sendSourceComplete('linkedin', err.message))
    );
  }

  if (sources.includes('craigslist')) {
    scraperPromises.push(
      scrapeCraigslist(query, (opp) => sendOpportunity('craigslist', opp))
        .then(() => sendSourceComplete('craigslist'))
        .catch((err) => sendSourceComplete('craigslist', err.message))
    );
  }

  if (sources.includes('talent')) {
    scraperPromises.push(
      scrapeTalent(query, (opp) => sendOpportunity('talent', opp), location)
        .then(() => sendSourceComplete('talent'))
        .catch((err) => sendSourceComplete('talent', err.message))
    );
  }

  await Promise.allSettled(scraperPromises);

  sendEvent({ type: 'complete' });
  res.end();
});

app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════════════════════════╗
  ║                                                               ║
  ║   👑 GigRadar API Server v3.0 - THE KING                      ║
  ║   ══════════════════════════════════════                      ║
  ║                                                               ║
  ║   Running on: http://localhost:${PORT}                          ║
  ║                                                               ║
  ║   REMOTE SOURCES (9):                                         ║
  ║   ├── Remotive, RemoteOK, We Work Remotely                    ║
  ║   ├── Jobicy, Arbeitnow, Working Nomads, Himalayas            ║
  ║   └── Reddit, Hacker News                                     ║
  ║                                                               ║
  ║   LOCAL SOURCES (3 - Buffalo, NY):                            ║
  ║   └── LinkedIn, Craigslist, Talent.com                        ║
  ║                                                               ║
  ║   Total: 12 sources                                           ║
  ║                                                               ║
  ╚═══════════════════════════════════════════════════════════════╝
  `);
});
