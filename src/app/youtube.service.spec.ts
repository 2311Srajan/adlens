import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { YoutubeService } from './youtube.service';

describe('YoutubeService', () => {
  let svc: YoutubeService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    svc = TestBed.inject(YoutubeService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('chains search, channels, playlist items and videos into ranked reports', () => {
    let result: any[] = [];
    svc.analyze('phones', 'KEY').subscribe(r => (result = r));

    const search = http.expectOne(r => r.url.endsWith('/search'));
    expect(search.request.params.get('type')).toBe('channel');
    expect(search.request.params.get('key')).toBe('KEY');
    search.flush({ items: [{ id: { channelId: 'A' } }, { id: { channelId: 'B' } }] });

    const ch = http.expectOne(r => r.url.endsWith('/channels'));
    expect(ch.request.params.get('id')).toBe('A,B');
    ch.flush({ items: [
      { id: 'A', snippet: { title: 'Low' }, statistics: { subscriberCount: '1000', viewCount: '1', videoCount: '1' }, contentDetails: { relatedPlaylists: { uploads: 'UA' } } },
      { id: 'B', snippet: { title: 'High' }, statistics: { hiddenSubscriberCount: true, viewCount: '1', videoCount: '1' }, contentDetails: { relatedPlaylists: { uploads: 'UB' } } },
    ] });

    const pls = http.match(r => r.url.endsWith('/playlistItems'));
    expect(pls.length).toBe(2);
    pls.find(p => p.request.params.get('playlistId') === 'UA')!.flush({ items: [{ contentDetails: { videoId: 'va' } }] });
    pls.find(p => p.request.params.get('playlistId') === 'UB')!.flush({ items: [{ contentDetails: { videoId: 'vb' } }] });

    const vids = http.match(r => r.url.endsWith('/videos'));
    const now = new Date().toISOString();
    vids.find(x => x.request.params.get('id') === 'va')!.flush({ items: [{ id: 'va', snippet: { publishedAt: now }, statistics: { viewCount: '1000', likeCount: '5', commentCount: '0' } }] });
    vids.find(x => x.request.params.get('id') === 'vb')!.flush({ items: [{ id: 'vb', snippet: { publishedAt: now }, statistics: { viewCount: '1000', commentCount: '80' } }] });

    expect(result.map(r => r.channel.title)).toEqual(['High', 'Low']);
    expect(result[0].channel.subscribers).toBeNull();
    expect(result[0].videos[0].likes).toBeNull();
  });

  it('returns no reports when the search finds nothing', () => {
    let result: any[] | undefined;
    svc.analyze('zzz', 'KEY').subscribe(r => (result = r));
    http.expectOne(r => r.url.endsWith('/search')).flush({ items: [] });
    expect(result).toEqual([]);
  });
});
