import { useCallback, useEffect, useMemo, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

import { PageDocumentTitle } from '../../../components/documentTitle/PageDocumentTitle';
import { Iconify } from '../../../components/iconify';
import { PageLayout } from '../../../layouts/page/PageLayout';
import { fetchPersona } from '../../../api/services/personaService';
import { getApiErrorMessage } from '../../../api/axios';
import { useRouter } from '../../../routes/hooks/useRouter';
import { useParams } from '../../../routes/hooks/useParams';
import { useSearchParams } from '../../../routes/hooks/useSearchParams';
import { RouterLink } from '../../../routes/components/RouterLink';
import { paths } from '../../../routes/paths';
import { useTranslate } from '../../../locales';
import { resolvePersonaAvatarUrl } from '../../../utils/personaMedia';
import { PERSONA_STUDIO_SECTIONS } from './personaStudioConfig';
import { PersonaStudioOverviewSection } from './sections/PersonaStudioOverviewSection';
import { PersonaStudioEducationSection } from './sections/PersonaStudioEducationSection';
import { useActivePersona } from '../context/ActivePersonaContext';
import { PersonaStudioExperienceSection } from './sections/PersonaStudioExperienceSection';
import { PersonaStudioSkillsSection } from './sections/PersonaStudioSkillsSection';
import { PersonaStudioProjectsSection } from './sections/PersonaStudioProjectsSection';
import { PersonaStudioWebsitesSection } from './sections/PersonaStudioWebsitesSection';
import { PersonaStudioHobbiesSection } from './sections/PersonaStudioHobbiesSection';
import { PersonaStudioLanguagesSection } from './sections/PersonaStudioLanguagesSection';
import { PersonaStudioCertificatesSection } from './sections/PersonaStudioCertificatesSection';
import { PersonaStudioProductsSection } from './sections/PersonaStudioProductsSection';
import { PersonaStudioSocialSection } from './sections/PersonaStudioSocialSection';
import { PersonaStudioPostsSection } from './sections/PersonaStudioPostsSection';
import { PersonaStudioChatSection } from './sections/PersonaStudioChatSection';

const SECTION_COMPONENTS = {
  overview: PersonaStudioOverviewSection,
  education: PersonaStudioEducationSection,
  experience: PersonaStudioExperienceSection,
  skills: PersonaStudioSkillsSection,
  projects: PersonaStudioProjectsSection,
  websites: PersonaStudioWebsitesSection,
  hobbies: PersonaStudioHobbiesSection,
  languages: PersonaStudioLanguagesSection,
  certificates: PersonaStudioCertificatesSection,
  products: PersonaStudioProductsSection,
  social: PersonaStudioSocialSection,
  chat: PersonaStudioChatSection,
  posts: PersonaStudioPostsSection,
};

export function PersonaStudioView() {
  const theme = useTheme();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { t } = useTranslate('persona');
  const s = useCallback((key) => t(`studio.${key}`), [t]);

  const personaId = Number(params?.personaId);
  const sectionFromUrl = searchParams?.get('section') || 'overview';
  const [section, setSection] = useState(
    SECTION_COMPONENTS[sectionFromUrl] ? sectionFromUrl : 'overview'
  );
  const [persona, setPersona] = useState(null);
  const [loading, setLoading] = useState(true);
  const { dataVersion } = useActivePersona();

  useEffect(() => {
    if (SECTION_COMPONENTS[sectionFromUrl]) {
      setSection(sectionFromUrl);
    }
  }, [sectionFromUrl]);

  useEffect(() => {
    if (!Number.isFinite(personaId)) {
      router.push(paths.persona.manage);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    fetchPersona(personaId)
      .then((data) => {
        if (!cancelled) setPersona(data);
      })
      .catch((error) => {
        if (!cancelled) {
          enqueueSnackbar(getApiErrorMessage(error, t('message.loadDetailFail')), { variant: 'error' });
          router.push(paths.persona.manage);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [personaId, router, t, dataVersion]);

  const ActiveSection = SECTION_COMPONENTS[section] || PersonaStudioOverviewSection;

  const displayName = persona?.displayName?.trim() || s('unnamed');
  const avatarUrl = resolvePersonaAvatarUrl(persona);

  const breadcrumb = useMemo(
    () => [
      { label: t('label.manage'), href: paths.persona.manage },
      { label: displayName },
    ],
    [displayName, t]
  );

  const pickSection = (id) => {
    setSection(id);
    router.replace(paths.persona.studio(personaId, id));
  };

  if (!Number.isFinite(personaId)) {
    return null;
  }

  return (
    <PageLayout
      title={s('title')}
      subtitle={s('subtitle')}
      breadcrumb={breadcrumb}
      heading={
        <>
          <Box>
            <Button
              component={RouterLink}
              href={paths.persona.manage}
              color="inherit"
              startIcon={<Iconify icon="solar:arrow-left-linear" />}
              sx={{ ml: -1 }}
            >
              {t('label.manage')}
            </Button>
          </Box>
          <Typography variant="h4">{s('title')}</Typography>
          <Typography variant="body2" color="text.secondary">
            {s('subtitle')}
          </Typography>
        </>
      }
      maxWidth="xl"
    >
      <PageDocumentTitle title={`${displayName} · ${s('title')}`} />
      {loading ? (
        <Box sx={{ py: 10, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      ) : (
        <Stack direction={{ xs: 'column', lg: 'row' }} spacing={3} sx={{ alignItems: 'flex-start' }}>
          <Card
            sx={{
              width: { xs: 1, lg: 280 },
              flexShrink: 0,
              p: 2,
              position: { lg: 'sticky' },
              top: { lg: 88 },
              background: `linear-gradient(180deg, ${alpha(theme.palette.primary.main, 0.1)} 0%, ${theme.palette.background.paper} 40%)`,
            }}
          >
            <Stack spacing={1.5} sx={{ mb: 2, alignItems: 'center' }}>
              <Avatar src={avatarUrl} sx={{ width: 72, height: 72, fontSize: 28 }}>
                {displayName.charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="h6" sx={{ textAlign: 'center' }}>
                {displayName}
              </Typography>
              {persona?.headline && (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
                  {persona.headline}
                </Typography>
              )}
            </Stack>
            <List dense disablePadding>
              {PERSONA_STUDIO_SECTIONS.map((item) => (
                <ListItemButton
                  key={item.id}
                  selected={section === item.id}
                  onClick={() => pickSection(item.id)}
                  sx={{
                    borderRadius: 1.5,
                    mb: 0.5,
                    '&.Mui-selected': {
                      bgcolor: alpha(theme.palette[item.color]?.main || theme.palette.primary.main, 0.12),
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <Iconify icon={item.icon} width={22} sx={{ color: `${item.color}.main` }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={s(`nav.${item.id}`)}
                    slotProps={{ primary: { variant: 'body2' } }}
                  />
                </ListItemButton>
              ))}
            </List>
          </Card>
          <Box sx={{ flexGrow: 1, minWidth: 0, width: 1 }}>
            <ActiveSection personaId={personaId} />
          </Box>
        </Stack>
      )}
    </PageLayout>
  );
}