import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

import { useAuthContext } from '../../../auth/hooks';
import { LoadingScreen } from '../../../components/loadingScreen/LoadingScreen';
import { GuestLayout } from '../../../layouts/social/GuestLayout';
import { usePathname } from '../../hooks/usePathname';
import { paths } from '../../paths';

// ----------------------------------------------------------------------

/** Shows the feed without login. Every other page, and every signed-in user, gets `children`. */
export function GuestHome({ children }) {
  const pathname = usePathname();
  const { authenticated, loading } = useAuthContext();

  if (loading || authenticated || pathname !== paths.main.home) return children;

  return (
    <GuestLayout>
      <Suspense fallback={<LoadingScreen />}>
        <Outlet />
      </Suspense>
    </GuestLayout>
  );
}
