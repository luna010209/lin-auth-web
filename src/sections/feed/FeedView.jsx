import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import CircularProgress from '@mui/material/CircularProgress';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import { listPersonaFeed, listPublicFeed } from '../../api/services/personaResources';
import { useAuthContext } from '../../auth/hooks';
import { PageDocumentTitle } from '../../components/documentTitle/PageDocumentTitle';
import { useTranslate } from '../../locales';
import { useRouter } from '../../routes/hooks/useRouter';
import { useSearchParams } from '../../routes/hooks/useSearchParams';
import { paths } from '../../routes/paths';
import { FEED_MODE_KEY } from '../../storage/keys';
import { FEED_MODES, NETWORKS } from '../../utils/network';
import { useActivePersona } from '../persona/context/ActivePersonaContext';
import { FEED_SORTS } from './feedUtils';
import { LoginDialog } from './LoginDialog';
import { PostCard } from './PostCard';
import { StoryBar } from '../story/StoryBar';
import { StoryViewer } from '../story/StoryViewer';
import { PostComposer } from './PostComposer';
import { PostDialog } from './PostDialog';

// ----------------------------------------------------------------------

const PAGE_SIZE = 15;

function readStoredMode() {
  try {
    const stored = localStorage.getItem(FEED_MODE_KEY);
    // Only restore an explicit single-feed choice; BOTH is the default and not stored.
    return NETWORKS.includes(stored) ? stored : null;
  } catch {
    return null;
  }
}

function PostSkeleton() {
  return (
    <Box
      sx={(theme) => ({
        px: { xs: 2, sm: 3 },
        py: 2,
        display: 'flex',
        gap: 1.5,
        borderBottom: `1px solid ${theme.vars.palette.divider}`,
      })}
    >
      <Skeleton variant="circular" width={40} height={40} sx={{ flexShrink: 0 }} />
      <Box sx={{ flexGrow: 1 }}>
        <Skeleton width="35%" height={20} />
        <Skeleton width="95%" height={18} />
        <Skeleton width="70%" height={18} />
      </Box>
    </Box>
  );
}

export function FeedView() {
  const { t } = useTranslate('feed');
  const router = useRouter();
  const searchParams = useSearchParams();
  const location = useLocation();
  const { authenticated } = useAuthContext();
  const { personas, activePersona, loading: personaLoading, dataVersion } = useActivePersona();

  const [sort, setSort] = useState(FEED_SORTS[0]);
  const [feed, setFeed] = useState({ items: [], nextCursor: null, hasNext: false });
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [errorMessage, setErrorMessage] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [storyGroup, setStoryGroup] = useState(null);
  const [storyGroups, setStoryGroups] = useState([]);

  const composerRef = useRef(null);
  const sentinelRef = useRef(null);
  const requestRef = useRef(0);

  const viewerId = activePersona?.id ?? null;
  const canRead = !authenticated || viewerId != null;
  // URL param wins → localStorage fallback → persona network → first tab
  const urlMode = searchParams?.get('mode');
  const mode = (FEED_MODES.includes(urlMode) ? urlMode : null)
    ?? readStoredMode()
    ?? (NETWORKS.includes(activePersona?.network) ? activePersona.network : NETWORKS[0]);

  const fetchPage = useCallback(
    (params) =>
      viewerId == null ? listPublicFeed(params) : listPersonaFeed(viewerId, params),
    [viewerId]
  );

  const loadFirstPage = useCallback(async () => {
    if (!canRead) return;
    const requestId = ++requestRef.current;
    setStatus('loading');

    try {
      const page = await fetchPage({ mode, sort, limit: PAGE_SIZE });
      if (requestId !== requestRef.current) return;
      setFeed({
        items: page?.items ?? [],
        nextCursor: page?.nextCursor ?? null,
        hasNext: Boolean(page?.hasNext),
      });
      setStatus('ready');
    } catch (error) {
      if (requestId !== requestRef.current) return;
      setErrorMessage(getApiErrorMessage(error, t('feed.loadFail')));
      setStatus('error');
    }
  }, [canRead, fetchPage, mode, sort, t]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage, dataVersion]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !feed.hasNext || !feed.nextCursor) return;
    const requestId = requestRef.current;
    setLoadingMore(true);

    try {
      const page = await fetchPage({
        mode,
        sort,
        limit: PAGE_SIZE,
        cursor: feed.nextCursor,
      });
      if (requestId !== requestRef.current) return;
      setFeed((current) => {
        const seen = new Set(current.items.map((item) => item.id));
        return {
          items: [...current.items, ...(page?.items ?? []).filter((item) => !seen.has(item.id))],
          nextCursor: page?.nextCursor ?? null,
          hasNext: Boolean(page?.hasNext),
        };
      });
    } catch {
      // Stop auto-loading; the "Show more" button stays for a manual retry.
      setFeed((current) => ({ ...current, hasNext: false }));
    } finally {
      setLoadingMore(false);
    }
  }, [feed.hasNext, feed.nextCursor, fetchPage, loadingMore, mode, sort]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || status !== 'ready' || !feed.hasNext) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [feed.hasNext, loadMore, status]);

  // The rail's "Create" button lands here with ?compose=1.
  const wantsCompose = searchParams?.get('compose') === '1';
  useEffect(() => {
    if (!wantsCompose || viewerId == null) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    composerRef.current?.focus();
    router.replace(paths.main.home);
  }, [router, viewerId, wantsCompose]);

  // ?postId=12 opens that post in a pop-up on top of the feed.
  const openPostId = Number(searchParams?.get('postId')) || null;

  const openPost = (postId) =>
    router.push(paths.main.post(postId), { state: { fromFeed: true } });

  // After a click in the feed, closing is the same as the Back button. A link has no feed to go back to.
  const closePost = () => {
    if (location.state?.fromFeed) router.back();
    else router.replace(paths.main.home);
  };

  const askLogin = () => setLoginOpen(true);

  const changeMode = (next) => {
    router.replace(`${paths.main.home}?mode=${next}`);
    // Also keep localStorage as fallback for direct /home navigation with no param.
    try {
      if (NETWORKS.includes(next)) localStorage.setItem(FEED_MODE_KEY, next);
      else localStorage.removeItem(FEED_MODE_KEY);
    } catch {
      // not persisted
    }
  };

  // Shows the new post, also when it only went to the other feed.
  const handlePosted = (network) => {
    // Post with this network appears in the current mode's tab?
    const appearsInCurrent = mode === 'BOTH' || network === mode || network === 'BOTH';
    if (appearsInCurrent) loadFirstPage();
    else changeMode(network);
  };

  const patchPost = useCallback((postId, patch) => {
    setFeed((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === postId ? { ...item, ...patch } : item)),
    }));
  }, []);

  const ownPersonaById = useMemo(
    () => new Map(personas.map((persona) => [persona.id, persona])),
    [personas]
  );

  const isOwn = (post) => ownPersonaById.has(post.personaId);

  const resolveAuthor = (post) => {
    const own = ownPersonaById.get(post.personaId);
    return {
      id: post.personaId,
      displayName: post.personaName ?? own?.displayName ?? null,
      headline: post.personaHeadline ?? own?.headline ?? null,
      avatarUrl: post.personaAvatarUrl ?? own?.avatarUrl ?? null,
      avatarKey: own?.avatarKey ?? null,
    };
  };

  const renderBody = () => {
    if (status === 'loading' || personaLoading) {
      return Array.from({ length: 5 }, (_, index) => <PostSkeleton key={index} />);
    }

    if (status === 'error') {
      return (
        <Stack spacing={2} sx={{ py: 8, px: 3, alignItems: 'center', textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {errorMessage}
          </Typography>
          <Button variant="outlined" color="inherit" onClick={loadFirstPage}>
            {t('feed.retry')}
          </Button>
        </Stack>
      );
    }

    if (feed.items.length === 0) {
      return (
        <Stack spacing={1} sx={{ py: 10, px: 3, alignItems: 'center', textAlign: 'center' }}>
          <Typography variant="h6">{t(`feed.empty.${mode}.title`)}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 360 }}>
            {t(`feed.empty.${mode}.description`)}
          </Typography>
        </Stack>
      );
    }

    return (
      <>
        {feed.items.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            author={resolveAuthor(post)}
            viewer={activePersona}
            own={isOwn(post)}
            onPatch={patchPost}
            onView={openPost}
            onLogin={askLogin}
          />
        ))}

        <Box ref={sentinelRef} sx={{ py: 3, display: 'flex', justifyContent: 'center' }}>
          {loadingMore && <CircularProgress size={22} color="inherit" />}
          {!loadingMore && !feed.hasNext && feed.nextCursor && (
            <Button color="inherit" onClick={() => setFeed((c) => ({ ...c, hasNext: true }))}>
              {t('feed.showMore')}
            </Button>
          )}
          {!loadingMore && !feed.nextCursor && (
            <Typography variant="caption" color="text.disabled">
              {t('feed.end')}
            </Typography>
          )}
        </Box>
      </>
    );
  };

  return (
    <>
      <PageDocumentTitle title={t('feed.title')} />

      <Box
        sx={(theme) => ({
          width: 1,
          maxWidth: 640,
          mx: 'auto',
          flex: '1 1 auto',
          borderInline: { sm: `1px solid ${theme.vars.palette.divider}` },
        })}
      >
        <Box
          sx={(theme) => ({
            position: 'sticky',
            // Below the top bar, which guests also have on a wide screen (1px over it, so no gap shows)
            top: authenticated
              ? { xs: 60, md: 0 }
              : {
                  xs: 'calc(var(--layout-header-mobile-height) - 1px)',
                  md: 'calc(var(--layout-header-desktop-height) - 1px)',
                },
            zIndex: theme.zIndex.appBar - 1,
            px: { xs: 2, sm: 3 },
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            bgcolor: 'background.default',
            borderBottom: `1px solid ${theme.vars.palette.divider}`,
          })}
        >
          <Box
            role="tablist"
            aria-label={t('feed.modeLabel')}
            sx={{ p: 0.5, display: 'flex', borderRadius: 999, bgcolor: 'background.neutral' }}
          >
            {FEED_MODES.map((value) => {
              const selected = value === mode;
              return (
                <ButtonBase
                  key={value}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => changeMode(value)}
                  sx={{
                    px: 2,
                    height: 32,
                    borderRadius: 999,
                    typography: 'subtitle2',
                    color: selected ? 'text.primary' : 'text.secondary',
                    bgcolor: selected ? 'background.paper' : 'transparent',
                    boxShadow: selected ? 1 : 0,
                  }}
                >
                  {t(`feed.mode.${value}`)}
                </ButtonBase>
              );
            })}
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Stack direction="row" spacing={0.5}>
            {FEED_SORTS.map((value) => (
              <ButtonBase
                key={value}
                aria-pressed={value === sort}
                onClick={() => setSort(value)}
                sx={{
                  px: 1,
                  height: 32,
                  borderRadius: 1,
                  typography: 'body2',
                  fontWeight: value === sort ? 600 : 400,
                  color: value === sort ? 'text.primary' : 'text.disabled',
                }}
              >
                {t(`feed.sort.${value}`)}
              </ButtonBase>
            ))}
          </Stack>
        </Box>

        {viewerId && (
          <StoryBar
            viewerId={viewerId}
            mode={mode}
            onGroupsLoaded={setStoryGroups}
            onOpenStory={(group) => setStoryGroup(group)}
          />
        )}

        {activePersona && (
          <PostComposer
            ref={composerRef}
            viewer={activePersona}
            feedMode={mode}
            onPosted={handlePosted}
          />
        )}

        {renderBody()}
      </Box>

      {openPostId != null && canRead && (
        <PostDialog
          key={`${viewerId}-${openPostId}`}
          postId={openPostId}
          feedPost={feed.items.find((item) => item.id === openPostId)}
          viewer={activePersona}
          resolveAuthor={resolveAuthor}
          isOwn={isOwn}
          onPatch={patchPost}
          onLogin={askLogin}
          onClose={closePost}
        />
      )}

      <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} />

      {storyGroup && (
        <StoryViewer
          group={storyGroup}
          groups={storyGroups}
          viewerId={viewerId}
          onClose={() => setStoryGroup(null)}
        />
      )}
    </>
  );
}
