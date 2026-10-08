import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Dimensions,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import Icon from '@expo/vector-icons/Feather';
import { useMedias } from '../../../hooks/useMedias';
import { useEtapes } from '../../../hooks/useEtapes';
import { uploadMedia, archiveMedia, DUREE_VIDEO_MAX_SECONDES } from '../../../api/medias';
import { colors, spacing, radius } from '../../../lib/theme';
import type { Media } from '../../../lib/types';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function MediasTab({ chantierId }: { chantierId: string }) {
  const { medias, isLoading, errorMessage, reload } = useMedias(chantierId);
  const { etapes } = useEtapes(chantierId);

  const [filtreEtapeId, setFiltreEtapeId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const mediasFiltres = filtreEtapeId
    ? medias.filter((m) => m.etapeId === filtreEtapeId)
    : medias;

  async function handleAjouterPhoto() {
    setUploadError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setUploadError("Autorise l'accès aux photos pour continuer.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (result.canceled || !result.assets?.[0]) return;

    setIsUploading(true);
    try {
      // Compression avant upload (décision D8) : pas besoin de la
      // résolution native de l'appareil photo pour un usage terrain.
      const compressed = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1280 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
      );

      await uploadMedia(chantierId, compressed.uri, 'PHOTO', {
        etapeId: filtreEtapeId ?? undefined,
      });
      reload();
    } catch (err: any) {
      console.error('Erreur upload photo :', err?.message ?? err);
      setUploadError("Impossible d'ajouter la photo. Vérifie ta connexion.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleAjouterVideo() {
    setUploadError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setUploadError("Autorise l'accès aux vidéos pour continuer.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 0.7,
    });
    if (result.canceled || !result.assets?.[0]) return;

    // ImagePicker ne renseigne pas toujours `duration` (fréquent sur
    // Android selon la galerie utilisée) : un `undefined` ne doit JAMAIS
    // être traité comme "0 seconde", sinon la limite de durée (D8) est
    // silencieusement contournée. Si la durée est inconnue, on demande
    // confirmation à l'utilisateur plutôt que de bloquer ou d'accepter
    // sans vérifier.
    const rawDurationMs = result.assets[0].duration;
    const dureeConnue = typeof rawDurationMs === 'number' && rawDurationMs > 0;
    const dureeSecondes = dureeConnue ? Math.round(rawDurationMs / 1000) : undefined;

    if (dureeConnue && dureeSecondes! > DUREE_VIDEO_MAX_SECONDES) {
      setUploadError(
        `Vidéo trop longue (${dureeSecondes}s). Limite : ${DUREE_VIDEO_MAX_SECONDES}s — choisis un extrait plus court.`
      );
      return;
    }

    if (!dureeConnue) {
      const confirmer = await new Promise<boolean>((resolve) => {
        Alert.alert(
          'Durée inconnue',
          `Impossible de vérifier automatiquement la durée de cette vidéo. Assure-toi qu'elle dure moins de ${DUREE_VIDEO_MAX_SECONDES} secondes avant de continuer.`,
          [
            { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Continuer', onPress: () => resolve(true) },
          ]
        );
      });
      if (!confirmer) return;
    }

    setIsUploading(true);
    try {
      await uploadMedia(chantierId, result.assets[0].uri, 'VIDEO', {
        etapeId: filtreEtapeId ?? undefined,
        dureeSecondes,
      });
      reload();
    } catch (err: any) {
      console.error('Erreur upload vidéo :', err?.message ?? err);
      setUploadError("Impossible d'ajouter la vidéo. Vérifie ta connexion.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSupprimer(media: Media) {
    Alert.alert('Supprimer ce média ?', 'Cette action est définitive.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await archiveMedia(media.id);
            reload();
          } catch (err) {
            setUploadError('Impossible de supprimer ce média.');
          }
        },
      },
    ]);
  }

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterRow}
        contentContainerStyle={{ gap: spacing.sm }}
      >
        <Pressable
          style={[styles.chip, filtreEtapeId === null && styles.chipActive]}
          onPress={() => setFiltreEtapeId(null)}
        >
          <Text
            style={[
              styles.chipText,
              filtreEtapeId === null && styles.chipTextActive,
            ]}
          >
            Tout
          </Text>
        </Pressable>
        {etapes.map((etape) => {
          const isActive = filtreEtapeId === etape.id;
          return (
            <Pressable
              key={etape.id}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => setFiltreEtapeId(etape.id)}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {etape.nom}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {uploadError && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{uploadError}</Text>
        </View>
      )}

      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.md }} />
      ) : errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : mediasFiltres.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>Aucun média pour l'instant.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {mediasFiltres.map((media) => (
            <MediaThumbnail
              key={media.id}
              media={media}
              onPress={() => media.type === 'PHOTO' && setPreviewUrl(media.url)}
              onDelete={() => handleSupprimer(media)}
            />
          ))}
        </View>
      )}

      <View style={styles.actionRow}>
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.actionButtonPressed,
          ]}
          onPress={handleAjouterPhoto}
          disabled={isUploading}
        >
          {isUploading ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <>
              <Icon name="camera" size={16} color={colors.textPrimary} />
              <Text style={styles.actionButtonText}>Ajouter une photo</Text>
            </>
          )}
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.actionButtonPressed,
          ]}
          onPress={handleAjouterVideo}
          disabled={isUploading}
        >
          <Icon name="video" size={16} color={colors.textPrimary} />
          <Text style={styles.actionButtonText}>Ajouter une vidéo</Text>
        </Pressable>
      </View>

      <Modal visible={Boolean(previewUrl)} transparent onRequestClose={() => setPreviewUrl(null)}>
        <Pressable style={styles.previewOverlay} onPress={() => setPreviewUrl(null)}>
          {previewUrl && (
            <Image source={{ uri: previewUrl }} style={styles.previewImage} resizeMode="contain" />
          )}
        </Pressable>
      </Modal>
    </View>
  );
}

function MediaThumbnail({
  media,
  onPress,
  onDelete,
}: {
  media: Media;
  onPress: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.thumbnail}>
      {media.type === 'PHOTO' ? (
        <Pressable style={StyleSheet.absoluteFill} onPress={onPress}>
          <Image source={{ uri: media.url }} style={styles.thumbnailImage} />
        </Pressable>
      ) : (
        <View style={styles.videoPlaceholder}>
          <Icon name="video" size={22} color={colors.textMuted} />
          {media.dureeSecondes ? (
            <Text style={styles.videoDuree}>{media.dureeSecondes}s</Text>
          ) : null}
        </View>
      )}
      <Pressable style={styles.deleteButton} onPress={onDelete} hitSlop={8}>
        <Icon name="trash-2" size={13} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const THUMB_SIZE = (SCREEN_WIDTH - spacing.md * 2 - spacing.xs * 2) / 3;

const styles = StyleSheet.create({
  filterRow: {
    flexGrow: 0,
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  chipText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.accent,
    fontWeight: '500',
  },
  errorBox: {
    backgroundColor: colors.dangerLight,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  thumbnail: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    position: 'relative',
  },
  deleteButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  videoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  videoDuree: {
    fontSize: 10,
    color: colors.textMuted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 48,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  actionButtonPressed: {
    backgroundColor: colors.background,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: '100%',
    height: '80%',
  },
});