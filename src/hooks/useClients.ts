import { useCallback, useEffect, useState } from 'react';
import { listClients } from '../api/clients';
import type { Client } from '../lib/types';

// Patron réutilisé ensuite pour useChantiers, useOuvriers : gère le
// chargement, l'erreur, la recherche et le rafraîchissement d'une liste.
export function useClients(searchQuery: string) {
  const [clients, setClients] = useState<Client[]>([]);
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
        const result = await listClients(searchQuery);
        setClients(result);
      } catch (err) {
        setErrorMessage(
          "Impossible de charger les clients. Vérifie ta connexion et réessaie."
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
    clients,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh: () => load(true),
    reload: () => load(false),
  };
}