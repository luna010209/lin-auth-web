import { useCallback, useState } from 'react';

import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import GlobalStyles from '@mui/material/GlobalStyles';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';

import { Iconify } from '../../components/iconify';
import { Logo } from '../../components/logo/Logo';
import { useTranslate } from '../../locales';
import { RouterLink } from '../../routes/components/RouterLink';
import { usePathname } from '../../routes/hooks/usePathname';
import { useRouter } from '../../routes/hooks/useRouter';
import { paths } from '../../routes/paths';
import { AssistantMascot } from '../../sections/assistant/AssistantMascot';
import { AssistantPanel } from '../../sections/assistant/AssistantPanel';
import { AssistantProvider } from '../../sections/assistant/AssistantProvider';
import { AssistantSymbol } from '../../sections/assistant/AssistantSymbol';
import { ActivePersonaProvider } from '../../sections/persona/context/ActivePersonaContext';
import { PageHeaderProvider } from '../page';
import { MoreMenu } from './MoreMenu';
import { PersonaSwitcher } from './PersonaSwitcher';

// ----------------------------------------------------------------------

const RAIL_WIDTH = 76;
const BAR_HEIGHT = 60;

const NAV_ITEMS = [
  {
    key: 'home',
    href: paths.main.home,
    icon: 'solar:home-angle-linear',
    activeIcon: 'solar:home-angle-bold',
    match: (pathname) => pathname === paths.main.home,
  },
  {
    key: 'personas',
    href: paths.persona.manage,
    icon: 'solar:users-group-rounded-linear',
    activeIcon: 'solar:users-group-rounded-bold',
    match: (pathname) => pathname.startsWith(paths.persona.manage),
  },
  {
    key: 'account',
    href: paths.profile.root,
    icon: 'solar:user-circle-linear',
    activeIcon: 'solar:user-circle-bold',
    match: (pathname) => pathname.startsWith(paths.profile.root),
  },
];

const CREATE_MENU_ITEMS = [
  { key: 'post', icon: 'solar:document-text-linear', available: true },
  { key: 'reel', icon: 'solar:videocamera-record-linear', available: true },
  { key: 'story', icon: 'solar:gallery-circle-linear', available: true },
];

// Pages built on PageLayout still read the dashboard content spacing variables.
const bodyVars = (theme) => ({
  body: {
    '--layout-dashboard-content-pt': theme.spacing(3),
    // Enough to scroll the last buttons out from under the mascot
    '--layout-dashboard-content-pb': theme.spacing(13),
    '--layout-dashboard-content-px': theme.spacing(3),
    '--social-bar-height': `${BAR_HEIGHT}px`,
  },
});

function NavButton({ item, active, label, tooltipPlacement }) {
  return (
    <Tooltip title={label} placement={tooltipPlacement}>
      <IconButton
        component={RouterLink}
        href={item.href}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        sx={{
          width: 48,
          height: 48,
          borderRadius: 1.5,
          color: active ? 'text.primary' : 'text.disabled',
          '&:hover': { color: 'text.primary' },
        }}
      >
        <Iconify icon={active ? item.activeIcon : item.icon} width={28} />
      </IconButton>
    </Tooltip>
  );
}

function CreateButton({ label, tooltipPlacement, onSelect }) {
  const { t } = useTranslate('feed');
  const [anchorEl, setAnchorEl] = useState(null);

  const handleClick = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleSelect = (item) => {
    handleClose();
    if (item.available) onSelect(item.key);
  };

  return (
    <>
      <Tooltip title={label} placement={tooltipPlacement}>
        <IconButton
          onClick={handleClick}
          aria-label={label}
          sx={{
            width: 48,
            height: 48,
            borderRadius: 1.5,
            color: 'text.disabled',
            '&:hover': { color: 'text.primary' },
          }}
        >
          <Iconify icon="solar:add-square-linear" width={28} />
        </IconButton>
      </Tooltip>

      <Menu
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={tooltipPlacement === 'right'
          ? { vertical: 'center', horizontal: 'right' }
          : { vertical: 'top', horizontal: 'center' }}
        transformOrigin={tooltipPlacement === 'right'
          ? { vertical: 'center', horizontal: 'left' }
          : { vertical: 'bottom', horizontal: 'center' }}
        slotProps={{ paper: { sx: { width: 200 } } }}
      >
        {CREATE_MENU_ITEMS.map((item) => (
          <MenuItem
            key={item.key}
            onClick={() => handleSelect(item)}
            disabled={!item.available}
            sx={{ gap: 1, py: 1 }}
          >
            <Iconify icon={item.icon} width={22} sx={{ flexShrink: 0 }} />
            <Box component="span" sx={{ flexGrow: 1 }}>
              {t(`shell.create.${item.key}`)}
            </Box>
            {!item.available && (
              <Chip label={t('shell.create.comingSoon')} size="small" variant="outlined" sx={{ height: 20, fontSize: 11 }} />
            )}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function AssistantButton({ active, label, tooltipPlacement }) {
  return (
    <Tooltip title={label} placement={tooltipPlacement}>
      <IconButton
        component={RouterLink}
        href={paths.ai.root}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        sx={{
          width: 48,
          height: 48,
          borderRadius: 1.5,
          color: active ? 'text.primary' : 'text.disabled',
          '&:hover': { color: 'text.primary' },
        }}
      >
        <AssistantSymbol />
      </IconButton>
    </Tooltip>
  );
}

/** Lin AI's mascot in the bottom right corner. It stays there while the page scrolls and opens the chat. */
function MascotButton({ onClick, label }) {
  return (
    <Tooltip title={label} placement="left">
      <ButtonBase
        onClick={onClick}
        aria-label={label}
        sx={(theme) => ({
          position: 'fixed',
          right: { xs: 12, md: 24 },
          bottom: { xs: `calc(${BAR_HEIGHT + 12}px + env(safe-area-inset-bottom))`, md: 24 },
          width: { xs: 56, md: 64 },
          height: { xs: 56, md: 64 },
          borderRadius: '50%',
          zIndex: theme.zIndex.fab,
          bgcolor: 'background.paper',
          boxShadow: theme.vars.customShadows.z12,
          '& svg': { width: '84%', height: '84%' },
        })}
      >
        <AssistantMascot />
      </ButtonBase>
    </Tooltip>
  );
}

/** App shell for signed-in pages: icon rail on desktop, top + bottom bars on mobile. */
export function SocialLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslate('feed');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const isAssistantPage = pathname.startsWith(paths.ai.root);

  const handleCreate = useCallback(
    (key) => {
      const routes = { post: paths.main.createPost, reel: paths.main.createReel, story: paths.main.createStory };
      if (routes[key]) router.push(routes[key]);
    },
    [router],
  );

  const navButtons = (tooltipPlacement) => (
    <>
      {NAV_ITEMS.map((item, index) => (
        <Box key={item.key} sx={{ display: 'contents' }}>
          <NavButton
            item={item}
            active={item.match(pathname)}
            label={t(`shell.nav.${item.key}`)}
            tooltipPlacement={tooltipPlacement}
          />
          {index === 0 && (
            <CreateButton
              label={t('shell.nav.create')}
              tooltipPlacement={tooltipPlacement}
              onSelect={handleCreate}
            />
          )}
        </Box>
      ))}
      <AssistantButton
        active={isAssistantPage}
        label={t('shell.nav.assistant')}
        tooltipPlacement={tooltipPlacement}
      />
    </>
  );

  return (
    <PageHeaderProvider>
      <ActivePersonaProvider>
        <AssistantProvider>
          <GlobalStyles styles={bodyVars} />

          <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default' }}>
            {/* Desktop rail */}
            <Box
              component="nav"
              sx={(theme) => ({
                display: { xs: 'none', md: 'flex' },
                position: 'fixed',
                inset: '0 auto 0 0',
                width: RAIL_WIDTH,
                py: 2,
                flexDirection: 'column',
                alignItems: 'center',
                zIndex: theme.zIndex.appBar,
                bgcolor: 'background.default',
                borderRight: `1px solid ${theme.vars.palette.divider}`,
              })}
            >
              <Logo href={paths.main.home} />

              <Box
                sx={{
                  flex: '1 1 auto',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 1,
                }}
              >
                {navButtons('right')}
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                <PersonaSwitcher />
                <MoreMenu />
              </Box>
            </Box>

            {/* Mobile top bar */}
            <Box
              component="header"
              sx={(theme) => ({
                display: { xs: 'flex', md: 'none' },
                position: 'sticky',
                top: 0,
                height: BAR_HEIGHT,
                px: 2,
                alignItems: 'center',
                justifyContent: 'space-between',
                zIndex: theme.zIndex.appBar,
                bgcolor: 'background.default',
                borderBottom: `1px solid ${theme.vars.palette.divider}`,
              })}
            >
              <PersonaSwitcher
                size={30}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                transformOrigin={{ vertical: 'top', horizontal: 'left' }}
              />
              <Logo href={paths.main.home} sx={{ width: 32, height: 32 }} />
              <MoreMenu
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                sx={{ width: 40, height: 40, mr: -1 }}
              />
            </Box>

            <Box
              component="main"
              sx={{
                pl: { md: `${RAIL_WIDTH}px` },
                pb: { xs: `calc(${BAR_HEIGHT}px + env(safe-area-inset-bottom))`, md: 0 },
                minHeight: { md: '100dvh' },
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {children}
            </Box>

            {/* Mobile bottom bar */}
            <Box
              component="nav"
              sx={(theme) => ({
                display: { xs: 'flex', md: 'none' },
                position: 'fixed',
                inset: 'auto 0 0 0',
                height: `calc(${BAR_HEIGHT}px + env(safe-area-inset-bottom))`,
                pb: 'env(safe-area-inset-bottom)',
                alignItems: 'center',
                justifyContent: 'space-around',
                zIndex: theme.zIndex.appBar,
                bgcolor: 'background.default',
                borderTop: `1px solid ${theme.vars.palette.divider}`,
              })}
            >
              {navButtons('top')}
            </Box>
          </Box>

          {!isAssistantPage && (
            <>
              <MascotButton
                onClick={() => setAssistantOpen(true)}
                label={t('shell.nav.assistant')}
              />
              <AssistantPanel open={assistantOpen} onClose={() => setAssistantOpen(false)} />
            </>
          )}
        </AssistantProvider>
      </ActivePersonaProvider>
    </PageHeaderProvider>
  );
}
