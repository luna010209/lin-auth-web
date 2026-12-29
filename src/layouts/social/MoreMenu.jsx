import { useState } from 'react';

import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Popover from '@mui/material/Popover';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { useColorScheme } from '@mui/material/styles';

import { useAuthContext } from '../../auth/hooks';
import { FlagIcon } from '../../components/hookForm/flagIcon/FlagIcon';
import { Iconify } from '../../components/iconify';
import { useSettingsContext } from '../../components/settings';
import { allLangs, useLanguages, useTranslate } from '../../locales';
import { useRouter } from '../../routes/hooks/useRouter';
import { paths } from '../../routes/paths';

// ----------------------------------------------------------------------

/** Appearance, language and log out — everything the old header toolbar held. */
export function MoreMenu({ anchorOrigin, transformOrigin, sx }) {
  const { t } = useTranslate('feed');
  const router = useRouter();
  const { authenticated, logout } = useAuthContext();
  const settings = useSettingsContext();
  const { mode, setMode } = useColorScheme();
  const { language, updateLanguage } = useLanguages();
  const [anchorEl, setAnchorEl] = useState(null);

  const isDark = mode === 'dark';

  const toggleDark = () => {
    const next = isDark ? 'light' : 'dark';
    setMode(next);
    settings.setState({ colorScheme: next });
  };

  const handleLogout = () => {
    setAnchorEl(null);
    logout();
    router.push(paths.auth.login);
  };

  return (
    <>
      <IconButton
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-label={t('shell.more')}
        title={t('shell.more')}
        sx={[{ width: 48, height: 48, color: 'text.secondary' }, sx]}
      >
        <Iconify icon="solar:hamburger-menu-linear" width={26} />
      </IconButton>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={anchorOrigin ?? { vertical: 'top', horizontal: 'right' }}
        transformOrigin={transformOrigin ?? { vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: 240, p: 0.5 } } }}
      >
        <MenuList disablePadding>
          <MenuItem onClick={toggleDark} sx={{ gap: 1.5, borderRadius: 1 }}>
            <Iconify icon="solar:moon-linear" width={20} />
            <Typography variant="body2" sx={{ flexGrow: 1 }}>
              {t('shell.darkMode')}
            </Typography>
            <Switch size="small" checked={isDark} tabIndex={-1} sx={{ pointerEvents: 'none' }} />
          </MenuItem>
        </MenuList>

        <Divider sx={{ my: 0.5 }} />

        <Typography variant="overline" color="text.secondary" sx={{ px: 1.5, display: 'block' }}>
          {t('shell.language')}
        </Typography>
        <MenuList disablePadding>
          {allLangs.map((lang) => (
            <MenuItem
              key={lang.value}
              selected={lang.value === language}
              onClick={() => updateLanguage(lang.value)}
              sx={{ gap: 1.5, borderRadius: 1, typography: 'body2' }}
            >
              <FlagIcon code={lang.countryCode} />
              {lang.label}
            </MenuItem>
          ))}
        </MenuList>

        {authenticated && <Divider sx={{ my: 0.5 }} />}

        {authenticated && (
          <MenuList disablePadding>
            <MenuItem
              onClick={handleLogout}
              sx={{ gap: 1.5, borderRadius: 1, color: 'error.main' }}
            >
              <Iconify icon="solar:logout-2-linear" width={20} />
              <Typography variant="body2">{t('shell.logout')}</Typography>
            </MenuItem>
          </MenuList>
        )}
      </Popover>
    </>
  );
}
