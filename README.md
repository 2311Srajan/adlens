# AdLens

Shortlist YouTube channels for an ad placement. Type a topic or audience, and AdLens ranks the channels it finds on recent engagement, reach and upload consistency, using the **YouTube Data API v3**.

Built with **Angular 19** (standalone components, signals), TypeScript and RxJS.

## What it does

1. Searches for channels on a topic (`search.list`).
2. Reads each channel's statistics and uploads playlist (`channels.list`).
3. Reads the latest 10 videos and their views, likes and comments (`playlistItems.list`, `videos.list`).
4. Calculates, per channel:
   - **Engagement rate** = (likes + comments) / views over the recent videos
   - **Average and median views** of recent videos
   - **Views per subscriber** (how much of the audience actually watches)
   - **Uploads per 30 days**
5. Gives a **placement score** (0–100): 50% engagement, 30% views per subscriber, 20% upload consistency.
6. Lets you sort, compare up to 3 channels side by side, and export a CSV.

Hidden subscriber counts, hidden likes and disabled comments are flagged in the Notes column, not guessed.

> The score is a rule of thumb for shortlisting, not a Google metric. The scaling ranges (8% engagement, 0.3 views per subscriber, 8 uploads a month count as full marks) are my own assumptions.

## Run it

```bash
npm ci
npm start          # http://localhost:4200
npm test           # unit tests
```

Without an API key the app shows **invented sample channels**, clearly labelled. For real data:

1. In Google Cloud Console, create a project and enable **YouTube Data API v3**.
2. Create an API key (restrict it to YouTube Data API v3 and your site).
3. Paste it into the page. It stays in memory and is sent only to `googleapis.com`.

One analysis uses about 125 quota units (search costs 100). The free daily quota is 10,000 units.

## Tests

`npm test` runs 8 unit tests: the metrics (engagement, medians, upload rate, score limits, CSV escaping) and the API service, which is checked against mocked HTTP responses for the full search → channels → playlist → videos chain.

## Deploy

`.github/workflows/ci.yml` runs the tests, builds, and publishes to GitHub Pages on every push to `main`. In the repo settings, set Pages → Source to **GitHub Actions**.

## Limitations

- Only the latest 10 videos per channel are used, so one viral video can move the numbers.
- YouTube search returns at most 8 channels here, ranked by YouTube, not by AdLens.
- No audience demographics: those need the YouTube Analytics API and the channel owner's permission.
