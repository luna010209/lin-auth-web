import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { fetchPersonas } from '../../../api/services/personaService';
import { useAuthContext } from '../../../auth/hooks';
import { ACTIVE_PERSONA_KEY } from '../../../storage/keys';

// ----------------------------------------------------------------------

const ActivePersonaContext = createContext(null);

function readStoredId(userKey) {
  try {
    const raw = localStorage.getItem(`${ACTIVE_PERSONA_KEY}:${userKey}`);
    const id = Number(raw);
    return raw != null && Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}

function writeStoredId(userKey, id) {
  try {
    localStorage.setItem(`${ACTIVE_PERSONA_KEY}:${userKey}`, String(id));
  } catch {
    // storage unavailable: the choice just won't survive a reload
  }
}

/** Loads the signed-in user's personas and tracks which one they are currently acting as. A guest has none. */
export function ActivePersonaProvider({ children }) {
  const { user } = useAuthContext();
  const signedIn = Boolean(user);
  const userKey = user?.id ?? user?.username ?? 'anonymous';

  const [personas, setPersonas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(() => readStoredId(userKey));
  // Goes up when the assistant changes posts or personas, so open pages load again.
  const [dataVersion, setDataVersion] = useState(0);

  const refresh = useCallback(async () => {
    if (!signedIn) {
      setPersonas([]);
      setLoading(false);
      return;
    }
    try {
      const list = await fetchPersonas();
      setPersonas(Array.isArray(list) ? list : []);
    } catch {
      setPersonas([]);
    } finally {
      setLoading(false);
    }
  }, [signedIn]);

  useEffect(() => {
    setActiveId(readStoredId(userKey));
    refresh();
  }, [refresh, userKey]);

  const syncPersonas = useCallback((list) => {
    setPersonas(Array.isArray(list) ? list : []);
    setLoading(false);
  }, []);

  const bumpDataVersion = useCallback(() => setDataVersion((version) => version + 1), []);

  const setActivePersonaId = useCallback(
    (id) => {
      setActiveId(id);
      writeStoredId(userKey, id);
    },
    [userKey]
  );

  const activePersona = useMemo(
    () => personas.find((p) => p.id === activeId) ?? personas[0] ?? null,
    [activeId, personas]
  );

  const value = useMemo(
    () => ({
      personas,
      loading,
      activePersona,
      setActivePersonaId,
      refresh,
      syncPersonas,
      dataVersion,
      bumpDataVersion,
    }),
    [
      personas,
      loading,
      activePersona,
      setActivePersonaId,
      refresh,
      syncPersonas,
      dataVersion,
      bumpDataVersion,
    ]
  );

  return <ActivePersonaContext.Provider value={value}>{children}</ActivePersonaContext.Provider>;
}

export function useActivePersona() {
  const context = useContext(ActivePersonaContext);

  if (!context) {
    throw new Error('useActivePersona must be used within ActivePersonaProvider');
  }

  return context;
}
