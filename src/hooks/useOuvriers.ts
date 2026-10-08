import { useCallback, useEffect, useState } from 'react';
import { listOuvriers } from '../api/ouvriers';
import type { Ouvrier } from '../lib/types';

export function useOuvriers(searchQuery: string) {
  const [ouvriers, setOuvriers] = useState<Ouvrier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const result = await listOuvriers(searchQuery);
        setOuvriers(result);
      } catch (err) {
        setErrorMessage(
          'Impossible de charger les ouvriers. Vérifie ta connexion et réessaie.'
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [searchQuery]
  );

  useEffect(() => {
    load();
  }, [load]);

  return {
    ouvriers,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh: () => load(true),
    reload: () => load(false),
  };
}