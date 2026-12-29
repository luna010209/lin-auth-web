import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { fetchPersonas } from '../../api/services/personaService';
import { useAuthContext } from '../hooks';
import { usePathname } from '../../routes/hooks/usePathname';
import { useSearchParams } from '../../routes/hooks/useSearchParams';
import { paths } from '../../routes/paths';
import { isProfileIncomplete } from '../../utils/profile';

// ----------------------------------------------------------------------

/** When profile is complete but the user has no personas, send them to persona onboarding. */
export function PersonaOnboardingGuard({ children }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuthContext();
  const [hasPersona, setHasPersona] = useState(true);

  const onProfile =
    pathname === paths.profile.root || pathname.startsWith(`${paths.profile.root}/`);
  const onPersona =
    pathname === paths.persona.manage || pathname.startsWith(`${paths.persona.manage}/`);
  const needsPersona =
    !authLoading && Boolean(user) && !isProfileIncomplete(user) && !onProfile && !onPersona;

  // Checks again after the profile and persona pages, where the first persona is created.
  useEffect(() => {
    if (!needsPersona) return undefined;

    let cancelled = false;

    fetchPersonas()
      .then((list) => {
        if (!cancelled) setHasPersona(Array.isArray(list) && list.length > 0);
      })
      .catch(() => {
        if (!cancelled) setHasPersona(true);
      });

    return () => {
      cancelled = true;
      setHasPersona(true);
    };
  }, [needsPersona, user]);

  if (needsPersona && !hasPersona) {
    const params = new URLSearchParams({ onboarding: '1' });
    if (searchParams?.get('compose') === '1') {
      params.set('compose', '1');
    }
    return (
      <Navigate
        to={`${paths.persona.manage}?${params.toString()}`}
        replace
        state={{ from: pathname }}
      />
    );
  }

  return children;
}