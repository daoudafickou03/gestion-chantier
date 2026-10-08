// Couche d'accès aux données Media (0009_medias.sql). Gère l'upload vers
// Supabase Storage (bucket "medias", public en lecture) en plus de
// l'enregistrement de la ligne en base.
// Expo SDK 54 a déplacé l'API historique (readAsStringAsync, EncodingType)
// vers 'expo-file-system/legacy' — l'import par défaut expose maintenant
// une toute nouvelle API basée sur les classes File/Directory.
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../lib/supabase';
import type { Media, MediaType } from '../lib/types';

// Limite de durée vidéo (décision D8, Phase 1 — révisée à 180s à la
// demande, initialement fixée à 30-60s) : les vidéos restent secondaires,
// cette limite maîtrise le coût de stockage/bande passante.
export const DUREE_VIDEO_MAX_SECONDES = 180;

type MediaRow = {
  id: string;
  chantier_id: string;
  etape_id: string | null;
  type: MediaType;
  url: string;
  duree_secondes: number | null;
  date: string;
  archive: boolean;
};

function fromRow(row: MediaRow): Media {
  return {
    id: row.id,
    chantierId: row.chantier_id,
    etapeId: row.etape_id ?? undefined,
    type: row.type,
    url: row.url,
    dureeSecondes: row.duree_secondes ?? undefined,
    date: row.date,
    archive: row.archive,
  };
}

export async function listMediasByChantier(chantierId: string): Promise<Media[]> {
  const { data, error } = await supabase
    .from('medias')
    .select('*')
    .eq('chantier_id', chantierId)
    .eq('archive', false)
    .order('date', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as MediaRow[]).map(fromRow);
}

// Upload le fichier vers Supabase Storage, puis crée la ligne Media.
// `fileUri` est le chemin local du fichier (retourné par expo-image-picker,
// éventuellement déjà compressé pour une photo par expo-image-manipulator).
export async function uploadMedia(
  chantierId: string,
  fileUri: string,
  type: MediaType,
  options: { etapeId?: string; dureeSecondes?: number } = {}
): Promise<Media> {
  const extension = type === 'PHOTO' ? 'jpg' : 'mp4';
  const path = `${chantierId}/${Date.now()}.${extension}`;

  // React Native ne supporte pas fetch(uri).blob() de façon fiable pour
  // les fichiers locaux sur toutes les plateformes : on passe par une
  // lecture en base64 puis un décodage en ArrayBuffer, méthode robuste
  // recommandée pour Supabase Storage en React Native/Expo.
  const base64 = await FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const { error: uploadError } = await supabase.storage
    .from('medias')
    .upload(path, decode(base64), {
      contentType: type === 'PHOTO' ? 'image/jpeg' : 'video/mp4',
    });

  if (uploadError) throw new Error(uploadError.message);

  const { data: publicUrlData } = supabase.storage.from('medias').getPublicUrl(path);

  const { data, error } = await supabase
    .from('medias')
    .insert({
      chantier_id: chantierId,
      etape_id: options.etapeId ?? null,
      type,
      url: publicUrlData.publicUrl,
      duree_secondes: options.dureeSecondes ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return fromRow(data as MediaRow);
}

export async function archiveMedia(id: string): Promise<void> {
  const { error } = await supabase
    .from('medias')
    .update({ archive: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}