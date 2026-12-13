export interface VideoStats {
  id: string;
  title: string;
  publishedAt: string; // ISO date
  views: number;
  likes: number | null; // null when the creator hides likes
  comments: number | null; // null when comments are off
}

export interface ChannelInfo {
  id: string;
  title: string;
  thumbnail: string;
  subscribers: number | null; // null when hidden
  totalViews: number;
  videoCount: number;
  uploadsPlaylistId: string;
}

export interface ChannelReport {
  channel: ChannelInfo;
  videos: VideoStats[];
  avgViews: number;
  medianViews: number;
  engagementRate: number; // (likes + comments) / views, recent videos
  viewsPerSubscriber: number | null;
  uploadsPer30Days: number;
  score: number; // 0-100
  notes: string[];
}
