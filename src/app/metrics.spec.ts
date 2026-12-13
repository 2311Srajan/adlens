import { average, buildReport, engagementRate, median, placementScore, scale, toCsv, uploadsPer30Days } from './metrics';
import { ChannelInfo, VideoStats } from './models';

const now = new Date('2026-12-13T00:00:00Z');
const v = (views: number, likes: number | null, comments: number | null, daysAgo: number): VideoStats => ({
  id: String(views), title: 't', views, likes, comments,
  publishedAt: new Date(now.getTime() - daysAgo * 86400000).toISOString() });
const channel = (subs: number | null): ChannelInfo => ({
  id: 'c1', title: 'Chan, "One"', thumbnail: '', subscribers: subs, totalViews: 0, videoCount: 0, uploadsPlaylistId: 'u' });

describe('metrics', () => {
  it('averages and medians', () => {
    expect(average([])).toBe(0);
    expect(average([1, 2, 3])).toBe(2);
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it('computes engagement over total views and treats hidden counts as 0', () => {
    expect(engagementRate([v(1000, 40, 10, 1), v(1000, null, 50, 2)])).toBeCloseTo(0.05);
    expect(engagementRate([v(0, 0, 0, 1)])).toBe(0);
  });

  it('computes uploads per 30 days from the oldest video', () => {
    const vids = [v(1, 0, 0, 5), v(1, 0, 0, 10), v(1, 0, 0, 15)];
    expect(uploadsPer30Days(vids, now)).toBeCloseTo(6);
    expect(uploadsPer30Days([], now)).toBe(0);
  });

  it('clamps scale and scores within 0-100', () => {
    expect(scale(-1, 0, 1)).toBe(0);
    expect(scale(2, 0, 1)).toBe(1);
    expect(placementScore(1, 1, 100)).toBe(100);
    expect(placementScore(0, 0, 0)).toBe(0);
    expect(placementScore(0, null, 0)).toBe(15); // unknown reach counts as the midpoint
  });

  it('builds a report with notes for hidden data', () => {
    const r = buildReport(channel(null), [v(100, null, 1, 1)], now);
    expect(r.viewsPerSubscriber).toBeNull();
    expect(r.notes).toContain('Subscriber count is hidden');
    expect(r.notes).toContain('Likes hidden on some videos');
    expect(r.notes).toContain('Only 1 recent videos');
  });

  it('escapes CSV cells', () => {
    const csv = toCsv([buildReport(channel(1000), [v(100, 5, 0, 1)], now)]);
    const [header, row] = csv.split('\n');
    expect(header.startsWith('channel,channel_id')).toBeTrue();
    expect(row.startsWith('"Chan, ""One""",c1,1000,100')).toBeTrue();
  });
});
