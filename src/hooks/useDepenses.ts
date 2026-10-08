import { useCallback, useEffect, useState } from 'react';
import { listDepenses } from '../api/depenses';
import type { Depense } from '../lib/types';

export function useDepenses(chantierId: string) {
  const [depenses, setDepenses] = useState<Depense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await listDepenses(chantierId);
      setDepenses(result);
    } catch (err) {
      setErrorMessage(
        'Impossible de charger les dépenses. Vérifie ta connexion et réessaie.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [chantierId]);

  useEffect(() => {
    load();
  }, [load]);

  const total = depenses.reduce((sum, d) => sum + d.montant, 0);

  return { depenses, total, isLoading, errorMessage, reload: load };
}