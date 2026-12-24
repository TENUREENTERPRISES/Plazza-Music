export type TabId =
  | 'discover'
  | 'explore'
  | 'studio'
  | 'live'
  | 'profile'
  | 'settings'
  | 'hall-of-fame';

export interface DiscoverTag {
  label: string;
  variant: 'default' | 'dot' | 'featured';
}

export interface DiscoverItem {
  id: string;
  artistName: string;
  handle: string;
  verified: boolean;
  avatarUrl: string;
  mediaUrl: string;
  captionLine1: string;
  captionLine2: string;
  tags: DiscoverTag[];
  trackTitle: string;
  trackArtist: string;
  likes: string;
  likeCountNumeric: number;
  comments: string;
  shares: string;
  isFollowing: boolean;
  isLiked: boolean;
}

export type ExploreCategoryId = 'trending' | 'artists' | 'releases' | 'anticipated';

export interface FeaturedRelease {
  id: string;
  artist: string;
  title: string;
  subtitle: string;
  imageUrl: string;
}

export interface TrendingArtist {
  id: string;
  displayName: string;
  fullName: string;
  genre: string;
  avatarUrl: string;
  followers: string;
}

export type StudioTabId = 'create' | 'content' | 'analytics';

export interface StudioContentItem {
  id: string;
  title: string;
  duration: string;
  thumbnailUrl: string;
  metaText: string;
  status: 'scheduled' | 'published' | 'draft';
  views?: string;
}

export type LiveTabId = 'live-now' | 'upcoming' | 'past';

export interface LiveEventItem {
  id: string;
  title: string;
  dateTime: string;
  thumbnailUrl: string;
  reminderSet: boolean;
  viewers?: string;
}

export type ProfileTabId = 'content' | 'releases' | 'playlists' | 'liked';

export interface ProfileVideoItem {
  id: string;
  title: string;
  views: string;
  thumbnailUrl: string;
  objectPosition?: string;
}

export interface ProfileReleaseItem {
  id: string;
  title: string;
  type: string;
  year: string;
  plays: string;
  coverUrl: string;
}

export interface ProfilePlaylistItem {
  id: string;
  title: string;
  trackCount: number;
  coverUrl: string;
}

export interface ProfileData {
  name: string;
  handle: string;
  verified: boolean;
  avatarUrl: string;
  followers: string;
  following: string;
  releases: string;
  bioLine1: string;
  bioLine2: string;
  linkLabel: string;
}
