# AI Readiness Auditor

A web application that analyzes websites and generates an AI Readiness Score (0-100), helping you understand how effectively modern AI crawlers can access and extract information from your site.

## What It Does

Enter any website URL and get instant feedback on:

- **Technical Accessibility** (20%): Can AI crawlers reach your content? Checks robots.txt permissions, meta tags, sitemap, link quality, and JavaScript dependency.
- **Semantic Structure** (30%): Is your content well-organized? Evaluates heading hierarchy and semantic HTML5 elements.
- **Entity Context** (30%): Can AI understand your entities? Detects Schema.org structured data markup.
- **Training Formats** (20%): Is your content training-friendly? Identifies FAQ and Q&A patterns.

Each analysis provides actionable recommendations to improve your score.

## Quick Start

```bash
npm install
npm run dev
```

## Tech Stack

- Next.js 14+ with App Router
- TypeScript
- Tailwind CSS
- Cheerio for HTML parsing
- Deployed on Vercel

## How It Works

1. Enter a website URL
2. The server fetches and parses the HTML
3. Four analyzers run in parallel to evaluate different aspects
4. Results are combined into a weighted score (0-100)
5. You get a visual dashboard with specific recommendations

## API Endpoint

**POST /api/audit**

```json
{
  "url": "https://example.com"
}
```

Returns an AI Readiness Score with detailed metrics and issues.

