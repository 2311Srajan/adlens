import { ChannelInfo, ChannelReport, VideoStats } from './models';
import { buildReport } from './metrics';

/** Invented channels for the demo mode. Not real YouTube data. */
function videos(prefix: string, n: number, everyDays: number, views: number[], er: number, now: Date): VideoStats[] {
  return Array.from({ length: n }, (_, i) => {
    const v = views[i % views.length];
    return {
      id: `${prefix}-v${i}`, title: `${prefix} sample video ${i + 1}`,
      publishedAt: new Date(now.getTime() - (i + 1) * everyDays * 86400000).toISOString(),
      views: v, likes: Math.round(v * er * 0.9), comments: Math.round(v * er * 0.1),
    };
  });
}

export function sampleReports(now = new Date()): ChannelReport[] {
  const ch = (id: string, title: string, subs: number | null): ChannelInfo => ({
    id, title, thumbnail: '', subscribers: subs, totalViews: 0, videoCount: 10, uploadsPlaylistId: '' });
  return [
    buildReport(ch('sample-a', 'Sample: Budget Tech Reviews', 420000), videos('A', 10, 3, [52000, 61000, 48000], 0.055, now), now),
    buildReport(ch('sample-b', 'Sample: Big Gadget News', 2100000), videos('B', 10, 1, [90000, 120000, 75000], 0.018, now), now),
    buildReport(ch('sample-c', 'Sample: Mobile Photography Tips', 95000), videos('C', 8, 7, [30000, 22000, 41000], 0.071, now), now),
    buildReport(ch('sample-d', 'Sample: Unboxing Daily', null), videos('D', 10, 2, [15000, 9000, 12000], 0.012, now), now),
  ].sort((a, b) => b.score - a.score);
}
