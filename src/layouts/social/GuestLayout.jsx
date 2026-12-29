import Box from '@mui/material/Box';

import { Logo } from '../../components/logo';
import { useSettingsContext } from '../../components/settings';
import { useLoginPath } from '../../routes/hooks/useLoginPath';
import { ActivePersonaProvider } from '../../sections/persona/context/ActivePersonaContext';
import { NoAuthHeaderActions } from '../components/NoAuthHeaderActions';
import { HeaderSection, LayoutSection } from '../core';

// ----------------------------------------------------------------------

/** App shell for people who are not logged in, with the same header as the login page. */
export function GuestLayout({ children }) {
  const settings = useSettingsContext();
  const loginPath = useLoginPath();

  const isDarkMode = settings.state.colorScheme === 'dark';

  return (
    <ActivePersonaProvider>
      <LayoutSection
        headerSection={
          <HeaderSection
            slots={{
              leftArea: <Logo isSingle={false} />,
              rightArea: <NoAuthHeaderActions loginHref={loginPath} />,
            }}
            slotProps={{ container: { maxWidth: false } }}
            sx={{
              // Posts scroll under this header
              bgcolor: 'background.default',
              boxShadow: isDarkMode
                ? '0px 4px 6px rgba(225, 225, 225, 0.2)'
                : '0px 4px 6px rgba(0, 0, 0, 0.1)',
            }}
          />
        }
        sx={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'background.default',
        }}
      >
        <Box
          component="main"
          sx={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}
        >
          {children}
        </Box>
      </LayoutSection>
    </ActivePersonaProvider>
  );
}
