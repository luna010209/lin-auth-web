import { useCallback, useEffect, useState } from 'react';

export function usePersonaCollection(personaId, listFn) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(Boolean(personaId));
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (!personaId) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await listFn(personaId);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [personaId, listFn]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, setItems, loading, error, reload };
}