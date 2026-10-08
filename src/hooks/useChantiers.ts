import { useCallback, useEffect, useState } from 'react';
import { listChantiers } from '../api/chantiers';
import type { Chantier, ChantierStatut } from '../lib/types';

export function useChantiers(searchQuery: string, statutFilter?: ChantierStatut) {
  const [chantiers, setChantiers] = useState<(Chantier & { clientNom?: string })[]>(
    []
  );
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
        const result = await listChantiers(searchQuery, statutFilter);
        setChantiers(result);
      } catch (err) {
        setErrorMessage(
          'Impossible de charger les chantiers. Vérifie ta connexion et réessaie.'
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [searchQuery, statutFilter]
  );

  useEffect(() => {
    load();
  }, [load]);

  return {
    chantiers,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh: () => load(true),
    reload: () => load(false),
  };
}