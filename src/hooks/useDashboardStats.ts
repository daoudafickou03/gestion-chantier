import { useCallback, useEffect, useState } from 'react';
import { getDashboardStats } from '../api/dashboard';
import type { DashboardStats } from '../lib/types';

export function useDashboardStats() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await getDashboardStats();
      setStats(result);
    } catch (err) {
      setErrorMessage(
        'Impossible de charger les statistiques. Vérifie ta connexion et réessaie.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { stats, isLoading, errorMessage, reload: load };
}