import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { NetworkToggle } from '../../components/networkToggle/NetworkToggle';
import { useTranslate } from '../../locales';
import { NETWORK_CHOICES, feedsOf } from '../../utils/network';

// ----------------------------------------------------------------------

/** Chooses the type of a persona. `savedValue` is its type now, only for an existing persona. */
export function PersonaNetworkPicker({ value, savedValue, onChange, disabled }) {
  const { t } = useTranslate('persona');
  const turnsOff =
    Boolean(savedValue) && feedsOf(savedValue).some((feed) => !feedsOf(value).includes(feed));

  return (
    <Box>
      <NetworkToggle
        label={t('label.network')}
        options={NETWORK_CHOICES}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      <Typography
        variant="caption"
        sx={{ mt: 0.5, display: 'block', color: turnsOff ? 'warning.main' : 'text.secondary' }}
      >
        {t(turnsOff ? 'message.networkOff' : 'message.networkHelper')}
      </Typography>
    </Box>
  );
}
