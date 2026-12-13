import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { ChannelInfo, ChannelReport, VideoStats } from './models';
import { buildReport } from './metrics';

const API = 'https://www.googleapis.com/youtube/v3';

/**
 * Reads public data from the YouTube Data API v3 with an API key.
 * Quota per analysis: search 100 units, then about 3 units per channel.
 */
@Injectable({ providedIn: 'root' })
export class YoutubeService {
  private http = inject(HttpClient);

  searchChannelIds(query: string, key: string, max = 8): Observable<string[]> {
    const params = new HttpParams({ fromObject: {
      part: 'snippet', type: 'channel', q: query, maxResults: max, key } });
    return this.http.get<any>(`${API}/search`, { params }).pipe(
      map(r => (r.items ?? []).map((i: any) => i.id?.channelId ?? i.snippet?.channelId).filter(Boolean)));
  }

  getChannels(ids: string[], key: string): Observable<ChannelInfo[]> {
    if (!ids.length) return of([]);
    const params = new HttpParams({ fromObject: {
      part: 'snippet,statistics,contentDetails', id: ids.join(','), key } });
    return this.http.get<any>(`${API}/channels`, { params }).pipe(
      map(r => (r.items ?? []).map((c: any): ChannelInfo => ({
        id: c.id,
        title: c.snippet?.title ?? '',
        thumbnail: c.snippet?.thumbnails?.default?.url ?? '',
        subscribers: c.statistics?.hiddenSubscriberCount ? null : Number(c.statistics?.subscriberCount ?? 0),
        totalViews: Number(c.statistics?.viewCount ?? 0),
        videoCount: Number(c.statistics?.videoCount ?? 0),
        uploadsPlaylistId: c.contentDetails?.relatedPlaylists?.uploads ?? '',
      }))));
  }

  getRecentVideos(uploadsPlaylistId: string, key: string, max = 10): Observable<VideoStats[]> {
    if (!uploadsPlaylistId) return of([]);
    const params = new HttpParams({ fromObject: {
      part: 'contentDetails', playlistId: uploadsPlaylistId, maxResults: max, key } });
    return this.http.get<any>(`${API}/playlistItems`, { params }).pipe(
      map(r => (r.items ?? []).map((i: any) => i.contentDetails?.videoId).filter(Boolean) as string[]),
      switchMap(ids => {
        if (!ids.length) return of([]);
        const vp = new HttpParams({ fromObject: { part: 'snippet,statistics', id: ids.join(','), key } });
        return this.http.get<any>(`${API}/videos`, { params: vp }).pipe(
          map(r => (r.items ?? []).map((v: any): VideoStats => ({
            id: v.id,
            title: v.snippet?.title ?? '',
            publishedAt: v.snippet?.publishedAt ?? '',
            views: Number(v.statistics?.viewCount ?? 0),
            likes: v.statistics?.likeCount === undefined ? null : Number(v.statistics.likeCount),
            comments: v.statistics?.commentCount === undefined ? null : Number(v.statistics.commentCount),
          }))));
      }));
  }

  /** Search, then build a report for each channel, best score first. */
  analyze(query: string, key: string): Observable<ChannelReport[]> {
    return this.searchChannelIds(query, key).pipe(
      switchMap(ids => this.getChannels(ids, key)),
      switchMap(channels => channels.length
        ? forkJoin(channels.map(c => this.getRecentVideos(c.uploadsPlaylistId, key).pipe(
            map(videos => buildReport(c, videos)))))
        : of([] as ChannelReport[])),
      map(reports => [...reports].sort((a, b) => b.score - a.score)));
  }
}
