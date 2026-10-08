import { useCallback, useEffect, useState } from 'react';
import { listPaiements } from '../api/paiements';
import type { Paiement } from '../lib/types';

export function usePaiements(chantierId: string) {
  const [paiements, setPaiements] = useState<Paiement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await listPaiements(chantierId);
      setPaiements(result);
    } catch (err) {
      setErrorMessage(
        'Impossible de charger les paiements. Vérifie ta connexion et réessaie.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [chantierId]);

  useEffect(() => {
    load();
  }, [load]);

  const total = paiements.reduce((sum, p) => sum + p.montant, 0);

  return { paiements, total, isLoading, errorMessage, reload: load };
}