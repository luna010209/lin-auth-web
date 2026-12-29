import Box from '@mui/material/Box';

import { useTranslate } from '../../locales';
import { feedsOf } from '../../utils/network';
import { Iconify } from '../iconify';
import { Label } from '../label';

// ----------------------------------------------------------------------

const STYLES = {
  SOCIAL: { color: 'warning', icon: 'solar:users-group-rounded-bold' },
  PROFESSIONAL: { color: 'info', icon: 'solar:case-round-bold' },
};

/** Shows the type of a persona or a post; Both shows two labels. `compact` leaves only the symbols on a phone. */
export function NetworkLabels({ network, compact, sx }) {
  const { t } = useTranslate('feed');

  return (
    <Box sx={[{ display: 'inline-flex', flexShrink: 0, gap: 0.5 }, sx]}>
      {feedsOf(network).map((feed) => {
        const name = t(`feed.mode.${feed}`);
        return (
          <Label key={feed} variant="soft" color={STYLES[feed].color} title={name} sx={{ gap: 0.5 }}>
            <Iconify icon={STYLES[feed].icon} width={14} />
            {/* With compact, screen readers still get the word on a phone */}
            <Box
              component="span"
              sx={compact && { fontSize: { xs: 0, sm: 12 }, ml: { xs: -0.5, sm: 0 } }}
            >
              {name}
            </Box>
          </Label>
        );
      })}
    </Box>
  );
}
