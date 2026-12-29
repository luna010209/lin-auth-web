import { useCallback, useEffect, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { alpha } from '@mui/material/styles';

import { Iconify } from '../../../../components/iconify';
import { EmptyContent } from '../../../../components/emptyContent/EmptyContent';
import { NetworkLabels } from '../../../../components/networkToggle/NetworkLabels';
import { NetworkToggle } from '../../../../components/networkToggle/NetworkToggle';
import { PhotoPicker } from '../../../../components/photoPicker/PhotoPicker';
import { getApiErrorMessage } from '../../../../api/axios';
import {
  createPersonaPostWithMedia,
  createPostComment,
  listPersonaFeed,
  listPersonaPosts,
  listPostComments,
  listSavedPosts,
  reactToPost,
  removePostReaction,
  savePost,
  unsavePost,
  updatePersonaPost,
} from '../../../../api/services/personaResources';
import { updatePersona } from '../../../../api/services/personaService';
import { POST_REACTIONS } from '../personaStudioConfig';
import { useHeicConverter } from '../../../../hooks/useHeicConverter';
import { useTranslate } from '../../../../locales';
import { formatDateTime } from '../../../../utils/formatTime';
import { NETWORK_CHOICES, feedsOf, postChoicesOf } from '../../../../utils/network';
import { MAX_POST_PHOTOS } from '../../../../utils/photoFile';
import { PostMedia } from '../../../feed/PostMedia';
import { useActivePersona } from '../../context/ActivePersonaContext';

function PostCard({ post, personaId, s, onRefresh }) {
  const [expanded, setExpanded] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentBody, setCommentBody] = useState('');
  const [reaction, setReaction] = useState('LIKE');
  const [editOpen, setEditOpen] = useState(false);
  const [title, setTitle] = useState(post.title || '');
  const [description, setDescription] = useState(post.description || '');

  const loadComments = async () => {
    const page = await listPostComments(personaId, post.id, { limit: 20 });
    setComments(page?.items || []);
  };

  const toggleComments = async () => {
    const next = !expanded;
    setExpanded(next);
    if (next) await loadComments();
  };

  return (
    <Card sx={{ p: 2, borderRadius: 3, boxShadow: (t) => `0 12px 40px ${alpha(t.palette.grey[500], 0.12)}` }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="h6">{post.title || s('posts.untitled')}</Typography>
          <Typography variant="caption" color="text.secondary">{formatDateTime(post.createdAt)}</Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          {post.network && <NetworkLabels network={post.network} />}
          {post.saved && <Chip size="small" color="warning" label={s('posts.saved')} />}
        </Stack>
      </Stack>
      {post.description && (
        <Typography variant="body2" sx={{ mt: 1.5, whiteSpace: 'pre-wrap' }}>{post.description}</Typography>
      )}
      <Box sx={{ maxWidth: 600 }}>
        <PostMedia images={post.images} videos={post.videos} />
      </Box>
      <Stack direction="row" sx={{ mt: 2, flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <Button size="small" startIcon={<Iconify icon="solar:chat-round-line-bold" />} onClick={toggleComments}>
          {s('posts.comments')}
        </Button>
        <Button size="small" onClick={async () => {
          try {
            if (post.saved) await unsavePost(personaId, post.id);
            else await savePost(personaId, post.id);
            onRefresh();
          } catch (error) {
            enqueueSnackbar(getApiErrorMessage(error), { variant: 'error' });
          }
        }}>
          {post.saved ? s('posts.unsave') : s('posts.save')}
        </Button>
        <TextField select size="small" value={reaction} onChange={(e) => setReaction(e.target.value)} sx={{ width: 130 }}>
          {POST_REACTIONS.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
        </TextField>
        <Button size="small" color="error" onClick={async () => {
          try {
            await reactToPost(personaId, post.id, reaction);
            enqueueSnackbar(s('posts.reacted'), { variant: 'success' });
          } catch (error) {
            enqueueSnackbar(getApiErrorMessage(error), { variant: 'error' });
          }
        }}>{s('posts.react')}</Button>
        <Button size="small" onClick={async () => { await removePostReaction(personaId, post.id); }}>{s('posts.clearReaction')}</Button>
        {Number(post.personaId) === Number(personaId) && (
          <Button size="small" onClick={() => setEditOpen((v) => !v)}>{s('edit')}</Button>
        )}
      </Stack>
      <Collapse in={editOpen}>
        <Stack spacing={1} sx={{ mt: 2 }}>
          <TextField label={s('posts.title')} value={title} onChange={(e) => setTitle(e.target.value)} fullWidth />
          <TextField label={s('description')} value={description} onChange={(e) => setDescription(e.target.value)} multiline minRows={2} fullWidth />
          <Button variant="contained" size="small" onClick={async () => {
            try {
              await updatePersonaPost(personaId, post.id, { title: title.trim(), description: description.trim() || null });
              setEditOpen(false);
              onRefresh();
            } catch (error) {
              enqueueSnackbar(getApiErrorMessage(error), { variant: 'error' });
            }
          }}>{s('save')}</Button>
        </Stack>
      </Collapse>
      <Collapse in={expanded}>
        <Divider sx={{ my: 2 }} />
        <Stack spacing={1}>
          {comments.map((c) => (
            <Typography key={c.id} variant="body2">#{c.id}: {c.body}</Typography>
          ))}
        </Stack>
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <TextField size="small" fullWidth placeholder={s('posts.commentPlaceholder')} value={commentBody} onChange={(e) => setCommentBody(e.target.value)} />
          <Button size="small" onClick={async () => {
            if (!commentBody.trim()) return;
            try {
              await createPostComment(personaId, post.id, { body: commentBody.trim() });
              setCommentBody('');
              await loadComments();
            } catch (error) {
              enqueueSnackbar(getApiErrorMessage(error), { variant: 'error' });
            }
          }}>{s('posts.send')}</Button>
        </Stack>
      </Collapse>
    </Card>
  );
}

export function PersonaStudioPostsSection({ personaId }) {
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);
  const [tab, setTab] = useState(0);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [composerOpen, setComposerOpen] = useState(false);
  const { t: tFeed } = useTranslate('feed');
  const { personas, refresh } = useActivePersona();
  const currentPersona = personas.find((persona) => persona.id === personaId);
  const personaNetwork = currentPersona?.network;
  const validNetworks = postChoicesOf(personaNetwork);
  const feeds = feedsOf(personaNetwork);
  const [chosenNetwork, setNetwork] = useState(null);
  const network = validNetworks.includes(chosenNetwork) ? chosenNetwork : validNetworks[0];
  const [pendingNetwork, setPendingNetwork] = useState(null);
  const [upgradingTo, setUpgradingTo] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const { convert, converting } = useHeicConverter();
  const [chosenFeed, setFeedMode] = useState(null);
  const feedMode = feeds.includes(chosenFeed) ? chosenFeed : feeds[0];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let page;
      if (tab === 0) page = await listPersonaPosts(personaId, { limit: 20 });
      else if (tab === 1) page = await listPersonaFeed(personaId, { mode: feedMode, limit: 20 });
      else page = await listSavedPosts(personaId, { limit: 20 });
      setPosts(page?.items || []);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('loadFail')), { variant: 'error' });
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [feedMode, personaId, s, tab]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    if (!title.trim() && !description.trim() && !files.length) {
      enqueueSnackbar(s('posts.contentRequired'), { variant: 'warning' });
      return;
    }
    try {
      setPublishing(true);
      await createPersonaPostWithMedia(
        personaId,
        {
          network,
          title: title.trim() || undefined,
          description: description.trim() || undefined,
        },
        files
      );
      enqueueSnackbar(s('posts.published'), { variant: 'success' });
      setComposerOpen(false);
      setTitle('');
      setDescription('');
      setFiles([]);
      if (tab === 0) load();
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, s('saveFail')), { variant: 'error' });
    } finally {
      setPublishing(false);
    }
  };

  const handleNetworkChange = (next) => {
    if (validNetworks.includes(next)) {
      setNetwork(next);
    } else {
      setPendingNetwork(next);
    }
  };

  const confirmUpgrade = async (targetNetwork) => {
    if (!currentPersona) return;
    try {
      setUpgradingTo(targetNetwork);
      await updatePersona(currentPersona.id, {
        displayName: currentPersona.displayName,
        headline: currentPersona.headline,
        bio: currentPersona.bio,
        network: targetNetwork,
      });
      await refresh();
      setNetwork(pendingNetwork);
    } catch (error) {
      enqueueSnackbar(getApiErrorMessage(error, ''), { variant: 'error' });
    } finally {
      setUpgradingTo(null);
      setPendingNetwork(null);
    }
  };

  return (
    <>
    <Box>
      <Stack direction="row" sx={{ mb: 2, justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5">{s('nav.posts')}</Typography>
        <Button variant="contained" startIcon={<Iconify icon="solar:pen-new-round-bold" />} onClick={() => setComposerOpen(true)}>
          {s('posts.compose')}
        </Button>
      </Stack>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={s('posts.mine')} />
        <Tab label={s('posts.feed')} />
        <Tab label={s('posts.bookmarks')} />
      </Tabs>
      {tab === 1 && (
        <TextField select size="small" label={s('posts.feedMode')} value={feedMode} onChange={(e) => setFeedMode(e.target.value)} sx={{ mb: 2, minWidth: 200 }}>
          {feeds.map((feed) => (
            <MenuItem key={feed} value={feed}>{tFeed(`feed.mode.${feed}`)}</MenuItem>
          ))}
        </TextField>
      )}
      <Collapse in={composerOpen}>
        <Card sx={{ p: 2, mb: 2, bgcolor: 'primary.lighter' }}>
          <Stack spacing={2}>
            <NetworkToggle
              label={tFeed('composer.postTo')}
              options={NETWORK_CHOICES}
              value={network}
              onChange={handleNetworkChange}
              disabled={publishing}
            />
            <TextField label={s('posts.title')} value={title} onChange={(e) => setTitle(e.target.value)} fullWidth />
            <TextField label={s('description')} value={description} onChange={(e) => setDescription(e.target.value)} multiline minRows={3} fullWidth />
            <PhotoPicker
              files={files}
              onAdd={async (picked) => {
                const ready = await convert(picked);
                setFiles((current) => [...current, ...ready].slice(0, MAX_POST_PHOTOS));
              }}
              onRemove={(index) => setFiles((current) => current.filter((_, i) => i !== index))}
              disabled={publishing || converting}
              converting={converting}
            />
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button onClick={() => setComposerOpen(false)}>{s('cancel')}</Button>
              <Button variant="contained" onClick={handleCreate} disabled={publishing || converting}>{s('posts.publish')}</Button>
            </Stack>
          </Stack>
        </Card>
      </Collapse>
      {loading ? (
        <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>
      ) : !posts.length ? (
        <EmptyContent title={s('posts.empty')} />
      ) : (
        <Stack spacing={2}>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} personaId={personaId} s={s} onRefresh={load} />
          ))}
        </Stack>
      )}
    </Box>

      <Dialog open={!!pendingNetwork} onClose={() => setPendingNetwork(null)}>
        <DialogTitle>{tFeed('composer.changeNetwork.title')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {tFeed('composer.changeNetwork.text', { name: currentPersona?.displayName, current: personaNetwork ? tFeed(`feed.mode.${personaNetwork}`) : '' })}
          </DialogContentText>
          <DialogContentText sx={{ mt: 1, color: 'text.secondary' }}>
            {tFeed('composer.changeNetwork.note', { name: currentPersona?.displayName })}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingNetwork(null)} disabled={!!upgradingTo}>
            {tFeed('composer.changeNetwork.cancel', { current: personaNetwork ? tFeed(`feed.mode.${personaNetwork}`) : '' })}
          </Button>
          {pendingNetwork !== 'BOTH' && (
            <Button onClick={() => confirmUpgrade(pendingNetwork)} variant="outlined" disabled={!!upgradingTo}>
              {upgradingTo === pendingNetwork
                ? <CircularProgress size={18} color="inherit" />
                : tFeed('composer.changeNetwork.confirmTarget', { target: pendingNetwork ? tFeed(`feed.mode.${pendingNetwork}`) : '' })}
            </Button>
          )}
          <Button onClick={() => confirmUpgrade('BOTH')} variant="contained" disabled={!!upgradingTo}>
            {upgradingTo === 'BOTH'
              ? <CircularProgress size={18} color="inherit" />
              : tFeed('composer.changeNetwork.confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}