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
  views_label: string;
  object_position: string;
  tags: { label: string; variant: 'music' | 'dot' | 'featured' }[];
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
  const [interactions, setInteractions] = useState<Set<string>>(() => new Set());

  const refreshCatalog = useCallback(async () => {
    try {
      const [artistsRes, postsRes, releasesRes, liveRes, playlistsRes] =
        await Promise.all([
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
    const { data, error } = await supabase
      .from('user_interactions')
      .select('entity_type, entity_id, interaction_type')
      .eq('user_id', userId);

    if (!error && data) {
      const next = new Set<string>();
      for (const row of data) {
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
  }, []);

  useEffect(() => {
    void refreshCatalog();

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        void loadInteractions(data.session.user.id);
      } else if (!didAutoPromptRef.current) {
        didAutoPromptRef.current = true;
        // Prompt login / signup popup once on first load if signed out
        window.setTimeout(() => setAuthModalOpen(true), 500);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        if (nextSession?.user) {
          void ensureArtistProfile(nextSession.user);
          void loadInteractions(nextSession.user.id);
        } else {
          setInteractions(new Set());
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
    await supabase.auth.signOut();
  }, []);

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
