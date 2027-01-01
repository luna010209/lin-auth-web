import { useState } from 'react';

import Avatar from '@mui/material/Avatar';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Popover from '@mui/material/Popover';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../components/iconify';
import { NetworkLabels } from '../../components/networkToggle/NetworkLabels';
import { useTranslate } from '../../locales';
import { RouterLink } from '../../routes/components/RouterLink';
import { paths } from '../../routes/paths';
import { useActivePersona } from '../../sections/persona/context/ActivePersonaContext';
import { resolvePersonaAvatarUrl } from '../../utils/personaMedia';

// ----------------------------------------------------------------------

export function PersonaAvatar({ persona, size = 36, sx }) {
  const name = persona?.displayName?.trim() || '';

  return (
    <Avatar
      src={resolvePersonaAvatarUrl(persona) || undefined}
      alt={name}
      sx={[{ width: size, height: size, fontSize: size * 0.42, fontWeight: 600 }, sx]}
    >
      {name.charAt(0).toUpperCase() || null}
    </Avatar>
  );
}

/** Avatar of the persona you are acting as; opens a list to switch identity. */
export function PersonaSwitcher({ size = 36, anchorOrigin, transformOrigin }) {
  const { t } = useTranslate('feed');
  const { personas, activePersona, setActivePersonaId } = useActivePersona();
  const [anchorEl, setAnchorEl] = useState(null);

  if (!activePersona) {
    return null;
  }

  const close = () => setAnchorEl(null);

  return (
    <>
      <ButtonBase
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-label={t('shell.switchPersona')}
        title={t('shell.switchPersona')}
        sx={(theme) => ({
          p: '2px',
          borderRadius: '50%',
          border: `1.5px solid ${theme.vars.palette.divider}`,
        })}
      >
        <PersonaAvatar persona={activePersona} size={size} />
      </ButtonBase>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={close}
        anchorOrigin={anchorOrigin ?? { vertical: 'top', horizontal: 'right' }}
        transformOrigin={transformOrigin ?? { vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: 280, p: 0.5 } } }}
      >
        <Typography variant="overline" color="text.secondary" sx={{ px: 1.5, pt: 1, display: 'block' }}>
          {t('shell.actingAs')}
        </Typography>

        <MenuList disablePadding sx={{ py: 0.5, maxHeight: 320, overflowY: 'auto' }}>
          {personas.map((persona) => {
            const selected = persona.id === activePersona.id;

            return (
              <MenuItem
                key={persona.id}
                selected={selected}
                onClick={() => {
                  setActivePersonaId(persona.id);
                  close();
                }}
                sx={{ gap: 1.5, borderRadius: 1, py: 1 }}
              >
                <PersonaAvatar persona={persona} size={36} />
                <ListItemText
                  primary={persona.displayName?.trim() || t('shell.unnamed')}
                  secondary={
                    <>
                      <NetworkLabels network={persona.network} sx={{ my: 0.25 }} />
                      {persona.headline?.trim() && (
                        <Typography variant="caption" component="div" noWrap>
                          {persona.headline}
                        </Typography>
                      )}
                    </>
                  }
                  slotProps={{
                    primary: { variant: 'subtitle2', noWrap: true },
                    secondary: { component: 'div' },
                  }}
                />
                {selected && (
                  <Iconify icon="solar:check-circle-bold" width={20} sx={{ color: 'primary.main' }} />
                )}
              </MenuItem>
            );
          })}
        </MenuList>

        <Divider sx={{ my: 0.5 }} />

        <MenuList disablePadding>
          <MenuItem
            component={RouterLink}
            href={paths.persona.profile(activePersona.id)}
            onClick={close}
            sx={{ gap: 1.5, borderRadius: 1, color: 'text.secondary' }}
          >
            <Iconify icon="solar:eye-linear" width={20} />
            {t('shell.viewProfile')}
          </MenuItem>
          <MenuItem
            component={RouterLink}
            href={paths.persona.studio(activePersona.id)}
            onClick={close}
            sx={{ gap: 1.5, borderRadius: 1, color: 'text.secondary' }}
          >
            <Iconify icon="solar:palette-linear" width={20} />
            {t('shell.openStudio')}
          </MenuItem>
          <MenuItem
            component={RouterLink}
            href={paths.persona.manage}
            onClick={close}
            sx={{ gap: 1.5, borderRadius: 1, color: 'text.secondary' }}
          >
            <Iconify icon="solar:settings-linear" width={20} />
            {t('shell.managePersonas')}
          </MenuItem>
        </MenuList>
      </Popover>
    </>
  );
}
