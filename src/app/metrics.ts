import { ChannelInfo, ChannelReport, VideoStats } from './models';

const DAY_MS = 24 * 60 * 60 * 1000;

export function average(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** (likes + comments) / views over the given videos. Hidden counts count as 0. */
export function engagementRate(videos: VideoStats[]): number {
  const views = videos.reduce((a, v) => a + v.views, 0);
  if (views === 0) return 0;
  const interactions = videos.reduce((a, v) => a + (v.likes ?? 0) + (v.comments ?? 0), 0);
  return interactions / views;
}

/** Uploads per 30 days, measured from the oldest video in the sample to `now`. */
export function uploadsPer30Days(videos: VideoStats[], now: Date): number {
  if (!videos.length) return 0;
  const oldest = Math.min(...videos.map(v => new Date(v.publishedAt).getTime()));
  const days = Math.max((now.getTime() - oldest) / DAY_MS, 1);
  return (videos.length / days) * 30;
}

/** Maps x onto 0..1 between lo and hi, clamped. */
export function scale(x: number, lo: number, hi: number): number {
  if (hi <= lo) return 0;
  return Math.min(Math.max((x - lo) / (hi - lo), 0), 1);
}

/**
 * Placement score, 0-100. Weights: engagement 50%, views per subscriber 30%,
 * upload consistency 20%. Ranges are documented in the README; they are
 * rules of thumb, not Google benchmarks.
 */
export function placementScore(er: number, vps: number | null, per30: number): number {
  const e = scale(er, 0, 0.08);
  const v = vps === null ? 0.5 : scale(vps, 0, 0.3);
  const c = scale(per30, 0, 8);
  return Math.round((0.5 * e + 0.3 * v + 0.2 * c) * 100);
}

export function buildReport(channel: ChannelInfo, videos: VideoStats[], now = new Date()): ChannelReport {
  const views = videos.map(v => v.views);
  const avgViews = average(views);
  const er = engagementRate(videos);
  const vps = channel.subscribers ? avgViews / channel.subscribers : null;
  const per30 = uploadsPer30Days(videos, now);
  const notes: string[] = [];
  if (channel.subscribers === null) notes.push('Subscriber count is hidden');
  if (videos.some(v => v.likes === null)) notes.push('Likes hidden on some videos');
  if (videos.some(v => v.comments === null)) notes.push('Comments off on some videos');
  if (videos.length < 5) notes.push(`Only ${videos.length} recent videos`);
  return {
    channel, videos, avgViews, medianViews: median(views), engagementRate: er,
    viewsPerSubscriber: vps, uploadsPer30Days: per30,
    score: placementScore(er, vps, per30), notes,
  };
}

function csvCell(value: string | number | null): string {
  const s = value === null ? '' : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(reports: ChannelReport[]): string {
  const header = ['channel', 'channel_id', 'subscribers', 'avg_views', 'median_views',
    'engagement_rate', 'views_per_subscriber', 'uploads_per_30_days', 'score', 'notes'];
  const rows = reports.map(r => [
    r.channel.title, r.channel.id, r.channel.subscribers, Math.round(r.avgViews),
    Math.round(r.medianViews), r.engagementRate.toFixed(4),
    r.viewsPerSubscriber === null ? null : r.viewsPerSubscriber.toFixed(4),
    r.uploadsPer30Days.toFixed(2), r.score, r.notes.join('; '),
  ].map(csvCell).join(','));
  return [header.join(','), ...rows].join('\n');
}
