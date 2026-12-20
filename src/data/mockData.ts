import type {
  DiscoverItem,
  FeaturedRelease,
  LiveEventItem,
  ProfileData,
  ProfilePlaylistItem,
  ProfileReleaseItem,
  ProfileVideoItem,
  StudioContentItem,
  TrendingArtist,
} from '../types/plazza';

export const DISCOVER_ITEMS: DiscoverItem[] = [
  {
    id: 'midnight-drive',
    artistName: 'Kairo',
    handle: '@kairofficial',
    verified: true,
    avatarUrl: '/images/kairo-discover.jpg',
    mediaUrl: '/images/kairo-discover.jpg',
    captionLine1: '"Midnight Drive" — Official Video',
    captionLine2: 'Out now on PLAZZA Music.',
    tags: [
      { label: 'Music Video', variant: 'default' },
      { label: 'Pop', variant: 'dot' },
      { label: 'New Release', variant: 'featured' },
    ],
    trackTitle: 'Midnight Drive',
    trackArtist: 'Kairo',
    likes: '24.6K',
    likeCountNumeric: 24600,
    comments: '512',
    shares: '3,480',
    isFollowing: false,
    isLiked: true,
  },
  {
    id: 'falling-back-live',
    artistName: 'Noah Rivers',
    handle: '@noahrivers',
    verified: true,
    avatarUrl: '/images/noah-featured.jpg',
    mediaUrl: '/images/live-concert.jpg',
    captionLine1: '"Falling Back" — Live in London',
    captionLine2: 'Full session streaming tonight.',
    tags: [
      { label: 'Live Clip', variant: 'default' },
      { label: 'Indie', variant: 'dot' },
      { label: 'Trending', variant: 'featured' },
    ],
    trackTitle: 'Falling Back',
    trackArtist: 'Noah Rivers',
    likes: '18.2K',
    likeCountNumeric: 18200,
    comments: '394',
    shares: '2,110',
    isFollowing: true,
    isLiked: false,
  },
  {
    id: 'afterglow-ep',
    artistName: 'Sienna',
    handle: '@siennamusic',
    verified: true,
    avatarUrl: '/images/sienna-portrait.jpg',
    mediaUrl: '/images/studio-mic.jpg',
    captionLine1: '"Afterglow" — Studio Vocal Take',
    captionLine2: 'EP dropping this Sunday.',
    tags: [
      { label: 'Studio Take', variant: 'default' },
      { label: 'R&B', variant: 'dot' },
      { label: 'Preview', variant: 'featured' },
    ],
    trackTitle: 'Afterglow',
    trackArtist: 'Sienna',
    likes: '12.9K',
    likeCountNumeric: 12900,
    comments: '281',
    shares: '1,420',
    isFollowing: false,
    isLiked: false,
  },
];

export const FEATURED_RELEASES: FeaturedRelease[] = [
  {
    id: 'falling-back',
    artist: 'Noah Rivers',
    title: 'Falling Back',
    subtitle: 'Featured Single',
    imageUrl: '/images/noah-featured.jpg',
  },
  {
    id: 'midnight-drive-feat',
    artist: 'Kairo',
    title: 'Midnight Drive',
    subtitle: 'Official Video',
    imageUrl: '/images/kairo-discover.jpg',
  },
  {
    id: 'amber-stage',
    artist: 'Noah Rivers',
    title: 'Live in London',
    subtitle: 'Concert Film',
    imageUrl: '/images/live-concert.jpg',
  },
  {
    id: 'late-night-cut',
    artist: 'Ella V',
    title: 'Quiet Hours',
    subtitle: 'Acoustic EP',
    imageUrl: '/images/studio-headphones.jpg',
  },
];

export const GENRES: string[] = [
  'Pop',
  'Rap',
  'Indie',
  'R&B',
  'Rock',
  'Electronic',
  'Acoustic',
  'More',
];

export const TRENDING_ARTISTS: TrendingArtist[] = [
  {
    id: 'noah-r',
    displayName: 'Noah R.',
    fullName: 'Noah Rivers',
    genre: 'Indie',
    avatarUrl: '/images/noah-featured.jpg',
    followers: '890K',
  },
  {
    id: 'kairo',
    displayName: 'Kairo',
    fullName: 'Kairo',
    genre: 'Pop',
    avatarUrl: '/images/kairo-discover.jpg',
    followers: '1.2M',
  },
  {
    id: 'sienna',
    displayName: 'Sienna',
    fullName: 'Sienna',
    genre: 'R&B',
    avatarUrl: '/images/sienna-portrait.jpg',
    followers: '640K',
  },
  {
    id: 'ella-v',
    displayName: 'Ella V',
    fullName: 'Ella V',
    genre: 'Acoustic',
    avatarUrl: '/images/ella-portrait.jpg',
    followers: '510K',
  },
];

export const STUDIO_CONTENT_ITEMS: StudioContentItem[] = [
  {
    id: 'falling-back-teaser',
    title: 'Falling Back (Teaser)',
    duration: '0:30',
    thumbnailUrl: '/images/noah-featured.jpg',
    metaText: 'Scheduled · 22 Dec',
    status: 'scheduled',
  },
  {
    id: 'studio-session-2',
    title: 'Studio Session #2',
    duration: '1:12',
    thumbnailUrl: '/images/studio-headphones.jpg',
    metaText: '1.4M views · 4 days ago',
    status: 'published',
    views: '1.4M',
  },
  {
    id: 'behind-the-song',
    title: 'Behind the Song',
    duration: '5:08',
    thumbnailUrl: '/images/studio-mic.jpg',
    metaText: '682K views · 1 week ago',
    status: 'published',
    views: '682K',
  },
];

export const STUDIO_DRAFTS: StudioContentItem[] = [
  {
    id: 'draft-1',
    title: 'Midnight Drive (Acoustic)',
    duration: '2:45',
    thumbnailUrl: '/images/skyline-silhouette.jpg',
    metaText: 'Draft · Edited 2h ago',
    status: 'draft',
  },
  {
    id: 'draft-2',
    title: 'Late Night Synth Loop',
    duration: '0:48',
    thumbnailUrl: '/images/studio-headphones.jpg',
    metaText: 'Draft · Edited yesterday',
    status: 'draft',
  },
  {
    id: 'draft-3',
    title: 'Tour Diary Teaser',
    duration: '1:20',
    thumbnailUrl: '/images/live-concert.jpg',
    metaText: 'Draft · Edited 3 days ago',
    status: 'draft',
  },
];

export const LIVE_HERO_EVENT = {
  id: 'noah-london',
  artist: 'Noah Rivers',
  verified: true,
  subtitle: 'Live from London',
  viewers: '12.4K',
  imageUrl: '/images/live-concert.jpg',
};

export const UPCOMING_LIVE_EVENTS: LiveEventItem[] = [
  {
    id: 'kairo-acoustic',
    title: 'Kairo — Acoustic Live',
    dateTime: 'Fri 22 Dec · 19:00',
    thumbnailUrl: '/images/kairo-discover.jpg',
    reminderSet: true,
  },
  {
    id: 'ella-studio',
    title: 'Ella V — Live Studio',
    dateTime: 'Sat 23 Dec · 20:00',
    thumbnailUrl: '/images/ella-portrait.jpg',
    reminderSet: false,
  },
  {
    id: 'sienna-ep',
    title: 'Sienna — EP Launch',
    dateTime: 'Sun 24 Dec · 18:00',
    thumbnailUrl: '/images/sienna-portrait.jpg',
    reminderSet: false,
  },
];

export const PAST_LIVE_EVENTS: LiveEventItem[] = [
  {
    id: 'kairo-rooftop',
    title: 'Kairo — Rooftop Set',
    dateTime: '14 Dec · 186K watched',
    thumbnailUrl: '/images/skyline-silhouette.jpg',
    reminderSet: false,
    viewers: '186K',
  },
  {
    id: 'noah-sessions',
    title: 'Noah Rivers — Warmup Live',
    dateTime: '08 Dec · 242K watched',
    thumbnailUrl: '/images/noah-featured.jpg',
    reminderSet: false,
    viewers: '242K',
  },
];

export const PROFILE_DATA: ProfileData = {
  name: 'Kairo',
  handle: '@kairofficial',
  verified: true,
  avatarUrl: '/images/kairo-discover.jpg',
  followers: '1.2M',
  following: '248',
  releases: '28',
  bioLine1: 'Singer, songwriter & producer.',
  bioLine2: 'New single "Midnight Drive" out now.',
  linkLabel: 'plazza.music/kairo',
};

export const PROFILE_CONTENT_GRID: ProfileVideoItem[] = [
  {
    id: 'pv-1',
    title: 'Midnight Drive',
    views: '2.4M',
    thumbnailUrl: '/images/kairo-discover.jpg',
    objectPosition: '50% 25%',
  },
  {
    id: 'pv-2',
    title: 'Live Encore',
    views: '1.4M',
    thumbnailUrl: '/images/live-concert.jpg',
    objectPosition: '50% 35%',
  },
  {
    id: 'pv-3',
    title: 'Studio Session #2',
    views: '682K',
    thumbnailUrl: '/images/studio-headphones.jpg',
    objectPosition: '50% 30%',
  },
  {
    id: 'pv-4',
    title: 'Behind the Song',
    views: '910K',
    thumbnailUrl: '/images/studio-mic.jpg',
    objectPosition: '50% 25%',
  },
  {
    id: 'pv-5',
    title: 'Skyline Acoustic',
    views: '745K',
    thumbnailUrl: '/images/skyline-silhouette.jpg',
    objectPosition: '50% 35%',
  },
  {
    id: 'pv-6',
    title: 'After Dark Cut',
    views: '386K',
    thumbnailUrl: '/images/noah-featured.jpg',
    objectPosition: '55% 25%',
  },
];

export const PROFILE_RELEASES: ProfileReleaseItem[] = [
  {
    id: 'rel-1',
    title: 'Midnight Drive',
    type: 'Single',
    year: '2026',
    plays: '8.4M',
    coverUrl: '/images/kairo-discover.jpg',
  },
  {
    id: 'rel-2',
    title: 'Neon Horizon',
    type: 'EP',
    year: '2026',
    plays: '14.2M',
    coverUrl: '/images/skyline-silhouette.jpg',
  },
  {
    id: 'rel-3',
    title: 'Late Night Tape',
    type: 'Album',
    year: '2025',
    plays: '26.9M',
    coverUrl: '/images/studio-headphones.jpg',
  },
];

export const PROFILE_PLAYLISTS: ProfilePlaylistItem[] = [
  {
    id: 'pl-1',
    title: 'After Hours Picks',
    trackCount: 24,
    coverUrl: '/images/live-concert.jpg',
  },
  {
    id: 'pl-2',
    title: 'Studio Favorites',
    trackCount: 18,
    coverUrl: '/images/studio-mic.jpg',
  },
];
