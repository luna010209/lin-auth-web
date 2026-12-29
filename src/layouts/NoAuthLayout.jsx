import { merge } from 'es-toolkit';
import Container from '@mui/material/Container';

import { NoAuthHeaderActions } from './components/NoAuthHeaderActions';
import { Logo } from '../components/logo';
import { HeaderSection, LayoutSection } from './core';
import { useSettingsContext } from '../components/settings';

// ----------------------------------------------------------------------

export function NoAuthLayout({
  sx,
  cssVars,
  children,
  slotProps,
  layoutQuery = 'md',
  contentMaxWidth = 'sm',
  contentAlign = 'center',
}) {

  const settings = useSettingsContext();

  const renderHeader = () => {
    const headerSlotProps = {
      container: { maxWidth: false }
    };

    const isDarkMode = settings.state.colorScheme === 'dark';
    const headerSx = {
      boxShadow: isDarkMode
        ? '0px 4px 6px rgba(225, 225, 225, 0.2)' // Dark theme shadow
        : '0px 4px 6px rgba(0, 0, 0, 0.1)', // Light theme shadow
      ...slotProps?.header?.sx,
    };

    const headerSlots = {
      leftArea: <Logo isSingle={false} />,
      rightArea: <NoAuthHeaderActions />,
    };

    return (
      <HeaderSection
        layoutQuery={layoutQuery}
        {...slotProps?.header}
        slots={{ ...headerSlots, ...slotProps?.header?.slots }}
        slotProps={merge(headerSlotProps, slotProps?.header?.slotProps ?? {})}
        sx={headerSx}
      />
    );
  };

  return (
    <LayoutSection
      /** **************************************
       * @Header
       *************************************** */
      headerSection={renderHeader()}
      /** **************************************
       * @Footer
       *************************************** */
      // footerSection={renderFooter()}
      /** **************************************
       * @Styles
       *************************************** */
      cssVars={{ '--layout-simple-content-compact-width': '448px', ...cssVars }}
      sx={sx}
    >
      {/* Main Content */}
      <Container
        maxWidth={contentMaxWidth}
        sx={{ flex: 1, display: 'flex', alignItems: contentAlign, py: { xs: 3, md: 4 } }}
      >
        {children}
      </Container>
    </LayoutSection>
  );
}
