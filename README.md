# Renu's Dev — Vercel-ready portfolio

Static personal portfolio with a Vercel serverless function for the live AI News feed.

## AI News
- Fetches Google News RSS search results through `/api/ai-news`.
- Shows only stories published in the previous 48 hours, sorted newest first.
- Refreshes in the browser every 15 minutes.
- Vercel caches successful API responses for 15 minutes.
- No placeholder headlines are shown if the feed fails.

## Verify the news function
After deployment, open `https://YOUR-DOMAIN.vercel.app/api/ai-news`.
A working endpoint returns JSON with `updatedAt`, `windowHours`, and `stories`.

## Edit
- Projects: `data/projects.js`
- News function: `api/ai-news.js`
- Page content and contact links: `index.html`
- Styling: `styles.css`

The resume remains in `assets/resume.pdf`. There is no Download Resume button.
