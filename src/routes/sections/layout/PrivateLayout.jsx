import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

import { SocialLayout } from '../../../layouts/social/SocialLayout';
import { LoadingScreen } from '../../../components/loadingScreen/LoadingScreen';

// ----------------------------------------------------------------------

/** Private shell: auth-required pages only */
export default function PrivateLayout() {
  return (
    <SocialLayout>
      <Suspense fallback={<LoadingScreen />}>
        <Outlet />
      </Suspense>
    </SocialLayout>
  );
}
