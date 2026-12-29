import { m } from 'framer-motion';

import LoginIcon from '@mui/icons-material/Login';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';

import { transitionTap, varHover, varTap } from '../../components/animate/variants';
import { useTranslate } from '../../locales';
import { allLangs } from '../../locales/allLangs';
import { RouterLink } from '../../routes/components/RouterLink';
import { paths } from '../../routes/paths';
import { LanguagePopover } from './language/LanguagePopover';
import { SettingsButton } from './SettingsButton';

// ----------------------------------------------------------------------

const MotionIconButton = m.create(IconButton);

/** Header symbols for people who are not logged in: language, log in, sign up and settings. */
export function NoAuthHeaderActions({ loginHref = paths.auth.login }) {
  const { t } = useTranslate('auth');

  const links = [
    { href: loginHref, label: t('label.login'), icon: <LoginIcon /> },
    { href: paths.auth.signUp, label: t('label.signUp'), icon: <PersonAddIcon /> },
  ];

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 } }}>
      <LanguagePopover data={allLangs} />

      {links.map(({ href, label, icon }) => (
        <MotionIconButton
          key={href}
          component={RouterLink}
          href={href}
          aria-label={label}
          title={label}
          whileTap={varTap(0.96)}
          whileHover={varHover(1.08)}
          transition={transitionTap()}
          sx={{ width: 40, height: 40, color: 'primary.dark' }}
        >
          {icon}
        </MotionIconButton>
      ))}

      <SettingsButton />
    </Box>
  );
}
