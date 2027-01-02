import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { enqueueSnackbar } from 'notistack';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';

import { getApiErrorMessage } from '../../api/axios';
import {
  followPersona,
  getPersonaProfile,
  getPublicPersonaInfo,
  listPublicPersonaPosts,
  unfollowPersona,
} from '../../api/services/personaResources';
import { Iconify } from '../../components/iconify';
import { NetworkLabels } from '../../components/networkToggle/NetworkLabels';
import { useTranslate } from '../../locales';
import { resolvePersonaAvatarUrl } from '../../utils/personaMedia';
import { fDate } from '../../utils/formatTime';
import { useActivePersona } from './context/ActivePersonaContext';
import { FollowersDialog } from './FollowersDialog';
import { PostCard } from '../feed/PostCard';

// ----------------------------------------------------------------------

function StatItem({ label, value, onClick }) {
  return (
    <Stack
      alignItems="center"
      onClick={onClick}
      sx={{
        minWidth: 64,
        cursor: onClick ? 'pointer' : 'default',
        borderRadius: 1,
        px: 1,
        py: 0.5,
        '&:hover': onClick ? { bgcolor: 'action.hover' } : {},
      }}
    >
      <Typography variant="h6">{value}</Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Stack>
  );
}

function InfoSection({ icon, title, children }) {
  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Iconify icon={icon} width={20} sx={{ color: 'primary.main' }} />
        <Typography variant="subtitle1">{title}</Typography>
      </Stack>
      {children}
    </Stack>
  );
}

function ProfileAboutContent({ info }) {
  if (!info) return null;

  const { educations, experiences, skills, hobbies, languages, websites } = info;
  const hasContent = [educations, experiences, skills, hobbies, languages, websites].some(
    (arr) => arr?.length > 0
  );

  if (!hasContent) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <Iconify icon="solar:info-circle-bold-duotone" width={48} sx={{ color: 'text.disabled', mb: 1 }} />
        <Typography variant="body2" color="text.secondary">
          No information yet
        </Typography>
      </Box>
    );
  }

  return (
    <Stack spacing={3} divider={<Divider />}>
      {experiences?.length > 0 && (
        <InfoSection icon="solar:briefcase-bold" title="Experience">
          {experiences.map((exp) => (
            <Box key={exp.id} sx={{ pl: 3.5 }}>
              <Typography variant="subtitle2">{exp.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {exp.company}
                {exp.location ? ` · ${exp.location}` : ''}
              </Typography>
              <Typography variant="caption" color="text.disabled">
                {fDate(exp.startDate, 'MMM YYYY')}
                {' — '}
                {exp.endDate ? fDate(exp.endDate, 'MMM YYYY') : 'Present'}
              </Typography>
              {exp.description && (
                <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-line' }}>
                  {exp.description}
                </Typography>
              )}
            </Box>
          ))}
        </InfoSection>
      )}

      {educations?.length > 0 && (
        <InfoSection icon="solar:square-academic-cap-bold" title="Education">
          {educations.map((edu) => (
            <Box key={edu.id} sx={{ pl: 3.5 }}>
              <Typography variant="subtitle2">{edu.school}</Typography>
              <Typography variant="body2" color="text.secondary">
                {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(' · ')}
              </Typography>
              <Typography variant="caption" color="text.disabled">
                {fDate(edu.startDate, 'MMM YYYY')}
                {' — '}
                {edu.endDate ? fDate(edu.endDate, 'MMM YYYY') : 'Present'}
              </Typography>
            </Box>
          ))}
        </InfoSection>
      )}

      {skills?.length > 0 && (
        <InfoSection icon="solar:star-bold" title="Skills">
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pl: 3.5 }}>
            {skills.map((s) => (
              <Chip
                key={s.id}
                label={s.proficiency ? `${s.name} · ${s.proficiency}` : s.name}
                size="small"
                variant="outlined"
              />
            ))}
          </Box>
        </InfoSection>
      )}

      {languages?.length > 0 && (
        <InfoSection icon="solar:translation-bold" title="Languages">
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pl: 3.5 }}>
            {languages.map((lang) => (
              <Chip key={lang.id} label={lang.language} size="small" variant="outlined" />
            ))}
          </Box>
        </InfoSection>
      )}

      {hobbies?.length > 0 && (
        <InfoSection icon="solar:heart-bold" title="Hobbies">
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pl: 3.5 }}>
            {hobbies.map((h) => (
              <Chip key={h.id} label={h.name} size="small" variant="outlined" />
            ))}
          </Box>
        </InfoSection>
      )}

      {websites?.length > 0 && (
        <InfoSection icon="solar:global-bold" title="Websites">
          <Stack spacing={0.5} sx={{ pl: 3.5 }}>
            {websites.map((w) => (
              <Link
                key={w.id}
                href={w.url}
                target="_blank"
                rel="noopener"
                variant="body2"
                underline="hover"
              >
                {w.label || w.url}
              </Link>
            ))}
          </Stack>
        </InfoSection>
      )}
    </Stack>
  );
}

// ----------------------------------------------------------------------

export function PersonaProfileView() {
  const { personaId } = useParams();
  const { t } = useTranslate('feed');
  const { activePersona } = useActivePersona();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTab, setDialogTab] = useState(0);

  const openDialog = (tabIndex) => {
    setDialogTab(tabIndex);
    setDialogOpen(true);
  };

  const isSelf = activePersona && String(activePersona.id) === String(personaId);

  const loadProfile = useCallback(async () => {
    try {
      const data = await getPersonaProfile(personaId, activePersona?.id);
      setProfile(data);
    } catch (err) {
      enqueueSnackbar(getApiErrorMessage(err), { variant: 'error' });
    }
  }, [personaId, activePersona?.id]);

  const loadPosts = useCallback(async () => {
    try {
      const data = await listPublicPersonaPosts(personaId);
      setPosts(Array.isArray(data) ? data : data?.items || []);
    } catch {
      // posts may not be available
    }
  }, [personaId]);

  const loadInfo = useCallback(async () => {
    try {
      const data = await getPublicPersonaInfo(personaId);
      setInfo(data);
    } catch {
      // info may not be available
    }
  }, [personaId]);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadProfile(), loadPosts(), loadInfo()]).finally(() => setLoading(false));
  }, [loadProfile, loadPosts, loadInfo]);

  const handleFollow = async () => {
    if (!activePersona) return;
    const wasFollowing = profile.followStatus === 'FOLLOWING';
    setProfile((prev) => ({
      ...prev,
      followStatus: wasFollowing ? 'NONE' : 'FOLLOWING',
      followerCount: prev.followerCount + (wasFollowing ? -1 : 1),
    }));
    try {
      if (wasFollowing) {
        await unfollowPersona(activePersona.id, Number(personaId));
      } else {
        await followPersona(activePersona.id, Number(personaId));
      }
    } catch (err) {
      setProfile((prev) => ({
        ...prev,
        followStatus: wasFollowing ? 'FOLLOWING' : 'NONE',
        followerCount: prev.followerCount + (wasFollowing ? 1 : -1),
      }));
      enqueueSnackbar(getApiErrorMessage(err), { variant: 'error' });
    }
  };


  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!profile) {
    return (
      <Container maxWidth="sm" sx={{ py: 6, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          {t('personaProfile.notFound')}
        </Typography>
      </Container>
    );
  }

  const avatarUrl = resolvePersonaAvatarUrl(profile);
  const name = profile.displayName?.trim() || '';

  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Card sx={{ overflow: 'visible' }}>
        {/* Hero */}
        <Box
          sx={{
            height: 120,
            background: (theme) =>
              `linear-gradient(135deg, ${theme.vars.palette.primary.lighter} 0%, ${theme.vars.palette.primary.main} 100%)`,
            borderRadius: '12px 12px 0 0',
          }}
        />

        <Stack alignItems="center" sx={{ mt: -6, px: 3, pb: 2 }}>
          <Avatar
            src={avatarUrl || undefined}
            alt={name}
            sx={{
              width: 96,
              height: 96,
              fontSize: 40,
              fontWeight: 600,
              border: (theme) => `4px solid ${theme.vars.palette.background.paper}`,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
          >
            {name.charAt(0).toUpperCase() || null}
          </Avatar>

          <Typography variant="h5" sx={{ mt: 1.5 }}>
            {name}
          </Typography>

          {profile.headline && (
            <Typography variant="body2" color="text.secondary" textAlign="center">
              {profile.headline}
            </Typography>
          )}

          <NetworkLabels network={profile.network} sx={{ mt: 0.5 }} />

          {/* Stats */}
          <Stack direction="row" spacing={4} sx={{ mt: 2 }}>
            <StatItem label={t('personaProfile.followers')} value={profile.followerCount} onClick={() => openDialog(0)} />
            <StatItem label={t('personaProfile.following')} value={profile.followingCount} onClick={() => openDialog(1)} />
          </Stack>

          {/* Actions */}
          {!isSelf && activePersona && (
            <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
              <Button
                variant={profile.followStatus === 'FOLLOWING' ? 'outlined' : 'contained'}
                size="small"
                startIcon={
                  <Iconify
                    icon={
                      profile.followStatus === 'FOLLOWING'
                        ? 'solar:check-circle-bold'
                        : 'solar:add-circle-bold'
                    }
                    width={18}
                  />
                }
                onClick={handleFollow}
                disabled={actionLoading}
              >
                {profile.followStatus === 'FOLLOWING'
                  ? t('personaProfile.following')
                  : t('personaProfile.follow')}
              </Button>
            </Stack>
          )}
        </Stack>

        {/* Bio */}
        {profile.bio && (
          <>
            <Divider />
            <Box sx={{ px: 3, py: 2 }}>
              <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                {profile.bio}
              </Typography>
            </Box>
          </>
        )}

        <Divider />

        {/* Tabs */}
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
          <Tab label={t('personaProfile.posts')} />
          <Tab label="About" />
        </Tabs>
      </Card>

      {/* Posts list */}
      {tab === 0 && (
        <Stack spacing={2} sx={{ mt: 2 }}>
          {posts.length === 0 ? (
            <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 4 }}>
              {t('personaProfile.noPosts')}
            </Typography>
          ) : (
            (Array.isArray(posts) ? posts : []).map((post) => (
              <PostCard
                key={post.id}
                post={post}
                author={{
                  id: profile.id,
                  displayName: profile.displayName,
                  avatarUrl: profile.avatarUrl,
                }}
                viewer={activePersona}
              />
            ))
          )}
        </Stack>
      )}

      {/* About tab */}
      {tab === 1 && (
        <Card sx={{ mt: 2, p: 3 }}>
          <ProfileAboutContent info={info} />
        </Card>
      )}
      <FollowersDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        personaId={personaId}
        initialTab={dialogTab}
      />
    </Container>
  );
}
