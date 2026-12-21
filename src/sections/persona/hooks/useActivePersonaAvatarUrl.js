import { useEffect, useState } from 'react';

import { fetchPersona } from '../../../api/services/personaService';
import { resolvePersonaAvatarUrl } from '../../../utils/personaMedia';
import { useActivePersona } from '../context/ActivePersonaContext';

// ----------------------------------------------------------------------

/** Latest avatar URL for the active persona (refetches detail so uploads show immediately). */
export function useActivePersonaAvatarUrl() {
  const { activePersona } = useActivePersona();
  const [avatarUrl, setAvatarUrl] = useState(null);

  useEffect(() => {
    if (!activePersona?.id) {
      setAvatarUrl(null);
      return undefined;
    }

    let cancelled = false;

    (async () => {
      try {
        const fresh = await fetchPersona(activePersona.id);
        if (!cancelled) {
          setAvatarUrl(resolvePersonaAvatarUrl(fresh));
        }
      } catch {
        if (!cancelled) {
          setAvatarUrl(resolvePersonaAvatarUrl(activePersona));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activePersona?.id, activePersona?.avatarUrl, activePersona?.avatarKey]);

  return { avatarUrl, activePersona };
}