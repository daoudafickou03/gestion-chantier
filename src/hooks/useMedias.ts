import { useCallback, useEffect, useState } from 'react';
import { listMediasByChantier } from '../api/medias';
import type { Media } from '../lib/types';

export function useMedias(chantierId: string) {
  const [medias, setMedias] = useState<Media[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await listMediasByChantier(chantierId);
      setMedias(result);
    } catch (err) {
      setErrorMessage(
        'Impossible de charger les médias. Vérifie ta connexion et réessaie.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [chantierId]);

  useEffect(() => {
    load();
  }, [load]);

  return { medias, isLoading, errorMessage, reload: load };
}