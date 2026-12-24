import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { SongLink } from '../lib/songLinks';

export type InteractionEntityType =
  | 'post'
  | 'artist'
  | 'release'
  | 'live_event'
  | 'playlist';

export type InteractionType =
  | 'like'
  | 'bookmark'
  | 'follow'
  | 'reminder'
  | 'save'
  | 'share';

export interface DbArtist {
  id: string;
  slug: string;
  display_name: string;
  full_name: string;
  handle: string;
  verified: boolean;
  genre: string;
  avatar_url: string;
  banner_url?: string | null;
  followers_label: string;
  followers_count?: number;
  following_count: number;
  releases_count: number;
  bio_line_1: string;
  bio_line_2: string;
  link_label: string;
  is_trending: boolean;
  sort_order: number;
}

export interface DbPost {
  id: string;
  artist_id: string;
  owner_user_id?: string | null;
  feed_scope: 'for_you' | 'following' | 'both';
  title: string;
  subtitle: string;
  caption_line_1: string;
  caption_line_2: string;
  media_url: string;
  mobile_media_url: string;
  track_title: string;
  duration: string;
  status: 'published' | 'scheduled' | 'draft' | 'private';
  meta_text: string;
  likes_label: string;
  comments_label: string;
  bookmarks_label: string;
  shares_label: string;
  likes_count?: number;
  comments_count?: number;
  bookmarks_count?: number;
  shares_count?: number;
  views_count?: number;
  views_label: string;
  object_position: string;
  tags: { label: string; variant: 'music' | 'dot' | 'featured' }[];
  song_links?: SongLink[];
  show_in_studio: boolean;
  show_in_profile_grid: boolean;
  sort_order: number;
}

export interface DbRelease {
  id: string;
  artist_id: string;
  title: string;
  subtitle: string;
  release_type: string;
  year: string;
  plays_label: string;
  cover_url: string;
  is_featured: boolean;
  sort_order: number;
}

export interface DbLiveEvent {
  id: string;
  artist_id: string;
  title: string;
  subtitle: string;
  status: 'live_now' | 'upcoming' | 'past';
  date_time_label: string;
  thumbnail_url: string;
  viewers_label: string;
  is_hero: boolean;
  default_reminder: boolean;
  sort_order: number;
}

export interface DbPlaylist {
  id: string;
  owner_user_id?: string | null;
  title: string;
  curator: string;
  description: string;
  mood: string;
  track_count: number;
  saves_label: string;
  cover_url: string;
  is_community: boolean;
  is_featured: boolean;
  sort_order: number;
}

export interface DbPlaylistItem {
  id: string;
  playlist_id: string;
  post_id: string;
  position: number;
  added_at: string;
}

export interface FeedOverride {
  title: string;
  postIds: string[];
}

export interface AudioQueueState {
  title: string;
  postIds: string[];
  currentIndex: number;
  isPlaying: boolean;
  shuffle: boolean;
}

export interface DbNotification {
  id: string;
  recipient_user_id: string;
  actor_user_id: string | null;
  type: 'like' | 'comment' | 'follow' | 'live';
  entity_id: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface PlazzaDataContextValue {
  connected: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  currentArtist: DbArtist | null;
  artists: DbArtist[];
  posts: DbPost[];
  releases: DbRelease[];
  liveEvents: DbLiveEvent[];
  playlists: DbPlaylist[];
  playlistItems: DbPlaylistItem[];
  playlistModalPostId: string | null;
  openAddToPlaylist: (postId: string) => void;
  closeAddToPlaylist: () => void;
  createPlaylist: (title: string, description?: string, coverUrl?: string) => Promise<DbPlaylist>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addPostToPlaylist: (playlistId: string, postId: string) => Promise<void>;
  removePostFromPlaylist: (playlistId: string, postId: string) => Promise<void>;
  getPlaylistPostIds: (playlistId: string) => string[];
  feedOverride: FeedOverride | null;
  openFeedCollection: (title: string, postIds: string[], initialPostId?: string) => void;
  clearFeedOverride: () => void;
  audioQueue: AudioQueueState | null;
  startAudioQueue: (title: string, postIds: string[], startIndex?: number) => void;
  toggleAudioQueuePlay: () => void;
  nextAudioTrack: () => void;
  prevAudioTrack: () => void;
  toggleAudioShuffle: () => void;
  setAudioQueueIndex: (index: number) => void;
  stopAudioQueue: () => void;
  notifications: DbNotification[];
  unreadNotificationsCount: number;
  notificationsModalOpen: boolean;
  openNotifications: () => void;
  closeNotifications: () => void;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  uploadModalOpen: boolean;
  setUploadModalOpen: (open: boolean) => void;
  uploadModalMode: 'upload' | 'record';
  goLiveModalOpen: boolean;
  setGoLiveModalOpen: (open: boolean) => void;
  openGoLive: () => void;
  createLiveEvent: (input: {
    title: string;
    subtitle: string;
    status: 'live_now' | 'upcoming';
    date_time_label: string;
    thumbnail_url?: string;
  }) => Promise<void>;
  endLiveEvent: (eventId: string) => Promise<void>;
  deleteLiveEvent: (eventId: string) => Promise<void>;
  editProfileModalOpen: boolean;
  setEditProfileModalOpen: (open: boolean) => void;
  commentsPostId: string | null;
  openComments: (postId: string) => void;
  closeComments: () => void;
  viewingArtistId: string | null;
  setViewingArtistId: (artistId: string | null) => void;
  selectedPostId: string | null;
  setSelectedPostId: (postId: string | null) => void;
  hasMorePosts: boolean;
  loadMorePosts: () => Promise<void>;
  openUploadVideo: (mode?: 'upload' | 'record') => void;
  openEditProfile: () => void;
  deletePost: (postId: string, mediaUrl?: string) => Promise<void>;
  updatePostStatus: (
    postId: string,
    status: 'published' | 'scheduled' | 'draft' | 'private',
  ) => Promise<void>;
  recordShare: (postId: string) => Promise<void>;
  recordView: (postId: string) => Promise<void>;
  ensureArtistProfile: (
    activeUser: User,
    displayName?: string,
    handle?: string,
  ) => Promise<void>;
  updateArtistProfile: (updates: {
    display_name?: string;
    full_name?: string;
    handle?: string;
    bio_line_1?: string;
    bio_line_2?: string;
    link_label?: string;
    genre?: string;
    avatar_url?: string;
    banner_url?: string;
  }) => Promise<void>;
  hasInteraction: (
    entityType: InteractionEntityType,
    entityId: string,
    interactionType: InteractionType,
  ) => boolean;
  getInteractionCount: (
    entityType: InteractionEntityType,
    interactionType: InteractionType,
  ) => number;
  toggleInteraction: (
    entityType: InteractionEntityType,
    entityId: string,
    interactionType: InteractionType,
  ) => Promise<void>;
  refreshCatalog: () => Promise<void>;
  signOut: () => Promise<void>;
}

const PlazzaDataContext = createContext<PlazzaDataContextValue | null>(null);

function makeKey(
  entityType: InteractionEntityType,
  entityId: string,
  interactionType: InteractionType,
) {
  return `${entityType}:${entityId}:${interactionType}`;
}

export function PlazzaDataProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadModalMode, setUploadModalMode] = useState<'upload' | 'record'>('upload');
  const [goLiveModalOpen, setGoLiveModalOpen] = useState(false);
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [playlistModalPostId, setPlaylistModalPostId] = useState<string | null>(null);
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);
  const [notifications, setNotifications] = useState<DbNotification[]>([]);
  const [feedOverride, setFeedOverride] = useState<FeedOverride | null>(null);
  const [audioQueue, setAudioQueue] = useState<AudioQueueState | null>(null);
  const [viewingArtistId, setViewingArtistId] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const didAutoPromptRef = useRef(false);

  const PAGE_SIZE = 20;

  const dedupePosts = (rows: DbPost[]) => {
    const seen = new Set<string>();
    const out: DbPost[] = [];
    for (const r of rows) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        out.push(r);
      }
    }
    return out;
  };

  const [artists, setArtists] = useState<DbArtist[]>([]);
  const [posts, setPosts] = useState<DbPost[]>([]);
  const [releases, setReleases] = useState<DbRelease[]>([]);
  const [liveEvents, setLiveEvents] = useState<DbLiveEvent[]>([]);
  const [playlists, setPlaylists] = useState<DbPlaylist[]>([]);
  const [playlistItems, setPlaylistItems] = useState<DbPlaylistItem[]>([]);
  const [interactions, setInteractions] = useState<Set<string>>(() => new Set());

  const refreshCatalog = useCallback(async () => {
    try {
      const [
        artistsRes,
        postsRes,
        releasesRes,
        liveRes,
        playlistsRes,
        playlistItemsRes,
      ] = await Promise.all([
        supabase.from('artists').select('*').order('sort_order'),
        supabase
          .from('posts')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false })
          .range(0, PAGE_SIZE - 1),
        supabase.from('releases').select('*').order('sort_order'),
        supabase.from('live_events').select('*').order('sort_order'),
        supabase.from('playlists').select('*').order('sort_order'),
        supabase.from('playlist_items').select('*').order('position', { ascending: true }),
      ]);

      if (
        !artistsRes.error &&
        !postsRes.error &&
        !releasesRes.error &&
        !liveRes.error &&
        !playlistsRes.error
      ) {
        const fetchedPosts = dedupePosts((postsRes.data as DbPost[]) ?? []);
        setArtists((artistsRes.data as DbArtist[]) ?? []);
        setPosts(fetchedPosts);
        setHasMorePosts(fetchedPosts.length >= PAGE_SIZE);
        setReleases((releasesRes.data as DbRelease[]) ?? []);
        setLiveEvents((liveRes.data as DbLiveEvent[]) ?? []);
        setPlaylists((playlistsRes.data as DbPlaylist[]) ?? []);
        if (!playlistItemsRes.error && playlistItemsRes.data) {
          setPlaylistItems(playlistItemsRes.data as DbPlaylistItem[]);
        }
        setConnected(true);
      }
    } catch {
      // Keep local fallback data if offline
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMorePosts = useCallback(async () => {
    if (!hasMorePosts) return;
    const from = posts.length;
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (!error && data) {
      const incoming = data as DbPost[];
      setPosts((prev) => dedupePosts([...prev, ...incoming]));
      setHasMorePosts(incoming.length >= PAGE_SIZE);
    }
  }, [hasMorePosts, posts.length]);

  const ensureArtistProfile = useCallback(
    async (activeUser: User, displayName?: string, handle?: string) => {
      const emailPrefix = activeUser.email?.split('@')[0] ?? 'artist';
      const cleanName = (displayName || emailPrefix).trim() || 'Artist';
      const rawHandle = (handle || `@${emailPrefix}`).trim().toLowerCase();
      const formattedHandle = rawHandle.startsWith('@')
        ? rawHandle.replace(/[^a-z0-9_@.-]/g, '')
        : `@${rawHandle.replace(/[^a-z0-9_.-]/g, '')}`;
      const slug = `${formattedHandle.replace('@', '')}-${activeUser.id.slice(0, 6)}`;

      await supabase.from('artists').upsert(
        {
          id: activeUser.id,
          slug,
          display_name: cleanName.slice(0, 24),
          full_name: cleanName,
          handle: `${formattedHandle}_${activeUser.id.slice(0, 4)}`.slice(0, 32),
          verified: false,
          genre: 'Pop',
          avatar_url: '/images/kairo-discover.jpg',
          followers_label: '1',
          following_count: 0,
          releases_count: 0,
          bio_line_1: 'Creator on PLAZZA Music.',
          bio_line_2: '',
          link_label: '',
          is_trending: false,
          sort_order: 100,
        },
        { onConflict: 'id', ignoreDuplicates: true },
      );
    },
    [],
  );

  const loadInteractions = useCallback(async (userId: string) => {
    const [intRes, notifRes] = await Promise.all([
      supabase
        .from('user_interactions')
        .select('entity_type, entity_id, interaction_type')
        .eq('user_id', userId),
      supabase
        .from('notifications')
        .select('*')
        .eq('recipient_user_id', userId)
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    if (!intRes.error && intRes.data) {
      const next = new Set<string>();
      for (const row of intRes.data) {
        next.add(
          makeKey(
            row.entity_type as InteractionEntityType,
            row.entity_id as string,
            row.interaction_type as InteractionType,
          ),
        );
      }
      setInteractions(next);
    }

    if (!notifRes.error && notifRes.data) {
      setNotifications(notifRes.data as DbNotification[]);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        void loadInteractions(data.session.user.id);
      } else {
        didAutoPromptRef.current = true;
        setAuthModalOpen(true);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setViewingArtistId(null);
        setSelectedPostId(null);
        setCommentsPostId(null);
        setPlaylistModalPostId(null);
        setFeedOverride(null);
        setAudioQueue(null);
        setNotificationsModalOpen(false);
        setEditProfileModalOpen(false);
        setUploadModalOpen(false);
        if (nextSession?.user) {
          void ensureArtistProfile(nextSession.user).then(() => refreshCatalog());
          void loadInteractions(nextSession.user.id);
        } else {
          setInteractions(new Set());
          setNotifications([]);
          setAuthModalOpen(true);
          void refreshCatalog();
        }
      },
    );

    // Keep feed & accounts synced live across all accounts and browser tabs
    const channel = supabase
      .channel('plazza-public-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'posts' },
        () => {
          void refreshCatalog();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'artists' },
        () => {
          void refreshCatalog();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'live_events' },
        () => {
          void refreshCatalog();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'playlists' },
        () => {
          void refreshCatalog();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'playlist_items' },
        () => {
          void refreshCatalog();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          void supabase.auth.getSession().then(({ data }) => {
            if (data.session?.user) {
              void loadInteractions(data.session.user.id);
            }
          });
        },
      )
      .subscribe();

    const handleFocus = () => {
      void refreshCatalog();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      listener.subscription.unsubscribe();
      void supabase.removeChannel(channel);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshCatalog, loadInteractions, ensureArtistProfile]);

  const openUploadVideo = useCallback(
    (mode: 'upload' | 'record' = 'upload') => {
      if (!session?.user) {
        setAuthModalOpen(true);
        return;
      }
      setUploadModalMode(mode);
      setUploadModalOpen(true);
    },
    [session],
  );

  const openGoLive = useCallback(() => {
    if (!session?.user) {
      setAuthModalOpen(true);
      return;
    }
    setGoLiveModalOpen(true);
  }, [session]);

  const createLiveEvent = useCallback(
    async (input: {
      title: string;
      subtitle: string;
      status: 'live_now' | 'upcoming';
      date_time_label: string;
      thumbnail_url?: string;
    }) => {
      if (!session?.user) {
        setAuthModalOpen(true);
        throw new Error('Please sign in first.');
      }
      await ensureArtistProfile(session.user);
      const artist = artists.find((a) => a.id === session.user.id);
      const id = `live-${Date.now()}`;
      const { error } = await supabase.from('live_events').insert({
        id,
        artist_id: session.user.id,
        title: input.title.trim(),
        subtitle: input.subtitle.trim() || 'Live on PLAZZA Music',
        status: input.status,
        date_time_label: input.date_time_label,
        thumbnail_url:
          input.thumbnail_url || artist?.avatar_url || '/images/plazza-icon.png',
        viewers_label: input.status === 'live_now' ? '1' : '0',
        is_hero: input.status === 'live_now',
        default_reminder: false,
        sort_order: input.status === 'live_now' ? 0 : 10,
      });
      if (error) throw error;
      await refreshCatalog();
    },
    [session, artists, ensureArtistProfile, refreshCatalog],
  );

  const endLiveEvent = useCallback(
    async (eventId: string) => {
      if (!session?.user) return;
      const { error } = await supabase
        .from('live_events')
        .update({ status: 'past', is_hero: false })
        .eq('id', eventId)
        .eq('artist_id', session.user.id);
      if (error) throw error;
      setLiveEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId ? { ...ev, status: 'past', is_hero: false } : ev,
        ),
      );
      await refreshCatalog();
    },
    [session, refreshCatalog],
  );

  const deleteLiveEvent = useCallback(
    async (eventId: string) => {
      if (!session?.user) return;
      const { error } = await supabase
        .from('live_events')
        .delete()
        .eq('id', eventId)
        .eq('artist_id', session.user.id);
      if (error) throw error;
      setLiveEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      await refreshCatalog();
    },
    [session, refreshCatalog],
  );

  const deletePost = useCallback(
    async (postId: string, mediaUrl?: string) => {
      if (!session?.user) {
        setAuthModalOpen(true);
        return;
      }
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId)
        .eq('owner_user_id', session.user.id);
      if (error) throw error;

      // Best-effort cleanup of uploaded file in Supabase Storage
      if (mediaUrl && mediaUrl.includes('/plazza-videos/')) {
        const storagePath = mediaUrl.split('/plazza-videos/')[1]?.split('?')[0];
        if (storagePath) {
          await supabase.storage.from('plazza-videos').remove([decodeURIComponent(storagePath)]);
        }
      }
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      await refreshCatalog();
    },
    [session, refreshCatalog],
  );

  const updatePostStatus = useCallback(
    async (
      postId: string,
      status: 'published' | 'scheduled' | 'draft' | 'private',
    ) => {
      if (!session?.user) {
        setAuthModalOpen(true);
        return;
      }
      const metaText =
        status === 'published'
          ? 'Live on For You'
          : status === 'scheduled'
            ? 'Scheduled · Soon'
            : status === 'private'
              ? 'Private · Only you'
              : 'Draft · Saved';
      const { error } = await supabase
        .from('posts')
        .update({ status, meta_text: metaText })
        .eq('id', postId)
        .eq('owner_user_id', session.user.id);
      if (error) throw error;
      await refreshCatalog();
    },
    [session, refreshCatalog],
  );

  const recordShare = useCallback(
    async (postId: string) => {
      const shareUrl = `${window.location.origin}/?post=${encodeURIComponent(postId)}`;
      void navigator.clipboard?.writeText(shareUrl).catch(() => {});

      if (!session?.user) return;
      const key = makeKey('post', postId, 'share');
      if (interactions.has(key)) return;

      setInteractions((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, shares_count: (p.shares_count ?? 0) + 1 } : p,
        ),
      );

      await supabase.from('user_interactions').upsert(
        {
          user_id: session.user.id,
          entity_type: 'post',
          entity_id: postId,
          interaction_type: 'share',
        },
        { onConflict: 'user_id,entity_type,entity_id,interaction_type', ignoreDuplicates: true },
      );
    },
    [interactions, session],
  );

  const recordView = useCallback(async (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextCount = (p.views_count ?? 0) + 1;
        const nextLabel =
          nextCount >= 1_000_000
            ? `${(nextCount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
            : nextCount >= 1_000
              ? `${(nextCount / 1_000).toFixed(1).replace(/\.0$/, '')}K`
              : String(nextCount);
        return {
          ...p,
          views_count: nextCount,
          views_label: nextLabel,
        };
      }),
    );

    try {
      await supabase.rpc('increment_post_view', { p_post_id: postId });
    } catch {
      // ignore transient view telemetry errors
    }
  }, []);

  const openEditProfile = useCallback(() => {
    if (!session?.user) {
      setAuthModalOpen(true);
      return;
    }
    setEditProfileModalOpen(true);
  }, [session]);

  const updateArtistProfile = useCallback(
    async (updates: {
      display_name?: string;
      full_name?: string;
      handle?: string;
      bio_line_1?: string;
      bio_line_2?: string;
      link_label?: string;
      genre?: string;
      avatar_url?: string;
      banner_url?: string;
    }) => {
      if (!session?.user) {
        setAuthModalOpen(true);
        return;
      }
      await ensureArtistProfile(session.user);
      const { error } = await supabase
        .from('artists')
        .update(updates)
        .eq('id', session.user.id);
      if (error) throw error;
      setArtists((prev) =>
        prev.map((a) => (a.id === session.user.id ? { ...a, ...updates } : a)),
      );
      await refreshCatalog();
    },
    [session, ensureArtistProfile, refreshCatalog],
  );

  const currentArtist = session?.user
    ? (artists.find((a) => a.id === session.user.id) ?? null)
    : null;

  const hasInteraction = useCallback(
    (
      entityType: InteractionEntityType,
      entityId: string,
      interactionType: InteractionType,
    ) => interactions.has(makeKey(entityType, entityId, interactionType)),
    [interactions],
  );

  const getInteractionCount = useCallback(
    (entityType: InteractionEntityType, interactionType: InteractionType) => {
      const prefix = `${entityType}:`;
      const suffix = `:${interactionType}`;
      let count = 0;
      interactions.forEach((key) => {
        if (key.startsWith(prefix) && key.endsWith(suffix)) count += 1;
      });
      return count;
    },
    [interactions],
  );

  const openComments = useCallback((postId: string) => {
    setCommentsPostId(postId);
  }, []);

  const closeComments = useCallback(() => {
    setCommentsPostId(null);
  }, []);

  const openAddToPlaylist = useCallback(
    (postId: string) => {
      if (!session?.user) {
        setAuthModalOpen(true);
        return;
      }
      setPlaylistModalPostId(postId);
    },
    [session],
  );

  const closeAddToPlaylist = useCallback(() => {
    setPlaylistModalPostId(null);
  }, []);

  const createPlaylist = useCallback(
    async (title: string, description = '', coverUrl?: string) => {
      if (!session?.user) {
        setAuthModalOpen(true);
        throw new Error('Please sign in first.');
      }
      const cleanTitle = title.trim();
      if (!cleanTitle) throw new Error('Playlist title is required.');
      const artist = artists.find((a) => a.id === session.user.id);
      const id = `pl-${Date.now()}`;
      const newPlaylist: DbPlaylist = {
        id,
        owner_user_id: session.user.id,
        title: cleanTitle,
        curator: artist?.handle || `@${session.user.email?.split('@')[0] || 'artist'}`,
        description: description.trim() || 'Created on PLAZZA Music',
        mood: 'Playlist',
        track_count: 0,
        saves_label: '0',
        cover_url: coverUrl || artist?.avatar_url || '/images/plazza-icon.png',
        is_community: true,
        is_featured: false,
        sort_order: 10,
      };
      const { error } = await supabase.from('playlists').insert(newPlaylist);
      if (error) throw error;
      setPlaylists((prev) => [newPlaylist, ...prev]);
      await refreshCatalog();
      return newPlaylist;
    },
    [session, artists, refreshCatalog],
  );

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      if (!session?.user) return;
      const { error } = await supabase
        .from('playlists')
        .delete()
        .eq('id', playlistId)
        .eq('owner_user_id', session.user.id);
      if (error) throw error;
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      setPlaylistItems((prev) => prev.filter((pi) => pi.playlist_id !== playlistId));
      await refreshCatalog();
    },
    [session, refreshCatalog],
  );

  const addPostToPlaylist = useCallback(
    async (playlistId: string, postId: string) => {
      if (!session?.user) {
        setAuthModalOpen(true);
        return;
      }
      const existing = playlistItems.filter((pi) => pi.playlist_id === playlistId);
      if (existing.some((pi) => pi.post_id === postId)) return;
      const position = existing.length;
      const { data, error } = await supabase
        .from('playlist_items')
        .insert({ playlist_id: playlistId, post_id: postId, position })
        .select()
        .single();
      if (error) throw error;
      if (data) {
        setPlaylistItems((prev) => [...prev, data as DbPlaylistItem]);
      }
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId ? { ...p, track_count: p.track_count + 1 } : p,
        ),
      );
    },
    [session, playlistItems],
  );

  const removePostFromPlaylist = useCallback(
    async (playlistId: string, postId: string) => {
      if (!session?.user) return;
      const { error } = await supabase
        .from('playlist_items')
        .delete()
        .eq('playlist_id', playlistId)
        .eq('post_id', postId);
      if (error) throw error;
      setPlaylistItems((prev) =>
        prev.filter((pi) => !(pi.playlist_id === playlistId && pi.post_id === postId)),
      );
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? { ...p, track_count: Math.max(0, p.track_count - 1) }
            : p,
        ),
      );
    },
    [session],
  );

  const getPlaylistPostIds = useCallback(
    (playlistId: string) =>
      playlistItems
        .filter((pi) => pi.playlist_id === playlistId)
        .sort((a, b) => a.position - b.position)
        .map((pi) => pi.post_id),
    [playlistItems],
  );

  const openFeedCollection = useCallback(
    (title: string, postIds: string[], initialPostId?: string) => {
      if (postIds.length === 0) return;
      setFeedOverride({ title, postIds });
      if (initialPostId) {
        setSelectedPostId(initialPostId);
      }
    },
    [],
  );

  const clearFeedOverride = useCallback(() => {
    setFeedOverride(null);
  }, []);

  const startAudioQueue = useCallback(
    (title: string, postIds: string[], startIndex = 0) => {
      if (postIds.length === 0) return;
      // Pause foreground feed videos so only background playlist audio plays
      document.querySelectorAll('video').forEach((v) => {
        v.pause();
        v.muted = true;
      });
      setAudioQueue({
        title,
        postIds,
        currentIndex: Math.max(0, Math.min(postIds.length - 1, startIndex)),
        isPlaying: true,
        shuffle: false,
      });
    },
    [],
  );

  const toggleAudioQueuePlay = useCallback(() => {
    setAudioQueue((prev) => (prev ? { ...prev, isPlaying: !prev.isPlaying } : null));
  }, []);

  const nextAudioTrack = useCallback(() => {
    setAudioQueue((prev) => {
      if (!prev || prev.postIds.length === 0) return prev;
      if (prev.shuffle && prev.postIds.length > 1) {
        let next = prev.currentIndex;
        while (next === prev.currentIndex) {
          next = Math.floor(Math.random() * prev.postIds.length);
        }
        return { ...prev, currentIndex: next, isPlaying: true };
      }
      return {
        ...prev,
        currentIndex: (prev.currentIndex + 1) % prev.postIds.length,
        isPlaying: true,
      };
    });
  }, []);

  const prevAudioTrack = useCallback(() => {
    setAudioQueue((prev) => {
      if (!prev || prev.postIds.length === 0) return prev;
      return {
        ...prev,
        currentIndex:
          (prev.currentIndex - 1 + prev.postIds.length) % prev.postIds.length,
        isPlaying: true,
      };
    });
  }, []);

  const toggleAudioShuffle = useCallback(() => {
    setAudioQueue((prev) => (prev ? { ...prev, shuffle: !prev.shuffle } : null));
  }, []);

  const setAudioQueueIndex = useCallback((index: number) => {
    setAudioQueue((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        currentIndex: Math.max(0, Math.min(prev.postIds.length - 1, index)),
        isPlaying: true,
      };
    });
  }, []);

  const stopAudioQueue = useCallback(() => {
    setAudioQueue(null);
  }, []);

  const unreadNotificationsCount = notifications.filter((n) => !n.is_read).length;

  const openNotifications = useCallback(() => {
    setNotificationsModalOpen(true);
    if (session?.user) {
      void loadInteractions(session.user.id);
    }
  }, [session, loadInteractions]);

  const closeNotifications = useCallback(() => {
    setNotificationsModalOpen(false);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (!session?.user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_user_id', session.user.id)
      .eq('is_read', false);
  }, [session]);

  const deleteNotification = useCallback(
    async (id: string) => {
      if (!session?.user) return;
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      await supabase
        .from('notifications')
        .delete()
        .eq('id', id)
        .eq('recipient_user_id', session.user.id);
    },
    [session],
  );

  const toggleInteraction = useCallback(
    async (
      entityType: InteractionEntityType,
      entityId: string,
      interactionType: InteractionType,
    ) => {
      if (!session?.user) {
        setAuthModalOpen(true);
        return;
      }

      // Prevent self-follow
      if (
        entityType === 'artist' &&
        interactionType === 'follow' &&
        entityId === session.user.id
      ) {
        return;
      }

      const key = makeKey(entityType, entityId, interactionType);
      const currentlyOn = interactions.has(key);
      const delta = currentlyOn ? -1 : 1;

      // Optimistic interaction state update
      setInteractions((prev) => {
        const next = new Set(prev);
        if (currentlyOn) next.delete(key);
        else next.add(key);
        return next;
      });

      // Optimistic live counter updates
      if (entityType === 'post') {
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== entityId) return p;
            if (interactionType === 'like') {
              return { ...p, likes_count: Math.max(0, (p.likes_count ?? 0) + delta) };
            }
            if (interactionType === 'bookmark') {
              return {
                ...p,
                bookmarks_count: Math.max(0, (p.bookmarks_count ?? 0) + delta),
              };
            }
            return p;
          }),
        );
      } else if (entityType === 'artist' && interactionType === 'follow') {
        setArtists((prev) =>
          prev.map((a) => {
            if (a.id === entityId) {
              return {
                ...a,
                followers_count: Math.max(0, (a.followers_count ?? 0) + delta),
              };
            }
            if (a.id === session.user.id) {
              return {
                ...a,
                following_count: Math.max(0, (a.following_count ?? 0) + delta),
              };
            }
            return a;
          }),
        );
      }

      if (currentlyOn) {
        await supabase
          .from('user_interactions')
          .delete()
          .eq('user_id', session.user.id)
          .eq('entity_type', entityType)
          .eq('entity_id', entityId)
          .eq('interaction_type', interactionType);
      } else {
        await supabase.from('user_interactions').upsert(
          {
            user_id: session.user.id,
            entity_type: entityType,
            entity_id: entityId,
            interaction_type: interactionType,
          },
          {
            onConflict: 'user_id,entity_type,entity_id,interaction_type',
            ignoreDuplicates: true,
          },
        );
      }
    },
    [interactions, session],
  );

  const signOut = useCallback(async () => {
    setViewingArtistId(null);
    setSelectedPostId(null);
    setCommentsPostId(null);
    setPlaylistModalPostId(null);
    setFeedOverride(null);
    setAudioQueue(null);
    setNotificationsModalOpen(false);
    setEditProfileModalOpen(false);
    setUploadModalOpen(false);
    setInteractions(new Set());
    setNotifications([]);
    await supabase.auth.signOut();
    setSession(null);
    setAuthModalOpen(true);
    await refreshCatalog();
  }, [refreshCatalog]);

  return (
    <PlazzaDataContext.Provider
      value={{
        connected,
        loading,
        session,
        user: session?.user ?? null,
        currentArtist,
        artists,
        posts,
        releases,
        liveEvents,
        playlists,
        playlistItems,
        playlistModalPostId,
        openAddToPlaylist,
        closeAddToPlaylist,
        createPlaylist,
        deletePlaylist,
        addPostToPlaylist,
        removePostFromPlaylist,
        getPlaylistPostIds,
        feedOverride,
        openFeedCollection,
        clearFeedOverride,
        audioQueue,
        startAudioQueue,
        toggleAudioQueuePlay,
        nextAudioTrack,
        prevAudioTrack,
        toggleAudioShuffle,
        setAudioQueueIndex,
        stopAudioQueue,
        notifications,
        unreadNotificationsCount,
        notificationsModalOpen,
        openNotifications,
        closeNotifications,
        markAllNotificationsRead,
        deleteNotification,
        authModalOpen,
        setAuthModalOpen,
        uploadModalOpen,
        setUploadModalOpen,
        uploadModalMode,
        goLiveModalOpen,
        setGoLiveModalOpen,
        openGoLive,
        createLiveEvent,
        endLiveEvent,
        deleteLiveEvent,
        editProfileModalOpen,
        setEditProfileModalOpen,
        commentsPostId,
        openComments,
        closeComments,
        viewingArtistId,
        setViewingArtistId,
        selectedPostId,
        setSelectedPostId,
        hasMorePosts,
        loadMorePosts,
        openUploadVideo,
        openEditProfile,
        deletePost,
        updatePostStatus,
        recordShare,
        recordView,
        ensureArtistProfile,
        updateArtistProfile,
        hasInteraction,
        getInteractionCount,
        toggleInteraction,
        refreshCatalog,
        signOut,
      }}
    >
      {children}
    </PlazzaDataContext.Provider>
  );
}

export function usePlazzaData() {
  const ctx = useContext(PlazzaDataContext);
  if (!ctx) {
    throw new Error('usePlazzaData must be used inside PlazzaDataProvider');
  }
  return ctx;
}
