import { useCallback, useEffect, useState } from 'react';
import { listEtapes } from '../api/etapes';
import type { Etape } from '../lib/types';

export function useEtapes(chantierId: string) {
  const [etapes, setEtapes] = useState<Etape[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await listEtapes(chantierId);
      setEtapes(result);
    } catch (err) {
      setErrorMessage(
        'Impossible de charger les travaux. Vérifie ta connexion et réessaie.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [chantierId]);

  useEffect(() => {
    load();
  }, [load]);

  return { etapes, isLoading, errorMessage, reload: load };
}