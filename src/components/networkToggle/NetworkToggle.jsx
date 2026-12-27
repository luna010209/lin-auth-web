import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';

import { useTranslate } from '../../locales';

// ----------------------------------------------------------------------

/**
 * Chooses Social, Professional or Both. An empty `value` means nothing is chosen yet.
 * With one option there is nothing to choose, so it is only shown as text.
 */
export function NetworkToggle({ label, options, value, onChange, disabled }) {
  const { t } = useTranslate('feed');

  return (
    <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
        {options.length === 1 && `: ${t(`feed.mode.${options[0]}`)}`}
      </Typography>
      {options.length > 1 && (
        <ToggleButtonGroup
          exclusive
          size="small"
          value={value || null}
          // Pressing the chosen one again sends null, but a type is always needed
          onChange={(_, next) => next && onChange(next)}
          disabled={disabled}
          aria-label={label}
        >
          {options.map((network) => (
            <ToggleButton key={network} value={network} sx={{ px: 1.5 }}>
              {t(`feed.mode.${network}`)}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}
    </Stack>
  );
}
