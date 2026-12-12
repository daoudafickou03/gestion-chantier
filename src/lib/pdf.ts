// Génère un PDF à partir du snapshot figé d'un document, et le partage
// via la share sheet native (cf. décision D3 : partage WhatsApp natif,
// et note de révision phase2-architecture.md : PDF généré côté téléphone,
// jamais stocké — régénérable à tout moment depuis donneesSnapshot).
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { formatFCFA } from './utils';
import type { BlocDocument, DocumentGenere, DocumentType } from './types';

function baseStyles(): string {
  // Volontairement sobre : un PDF n'a pas les mêmes contraintes de
  // lisibilité extérieure que l'app (cf. design system Phase 3), mais
  // reste cohérent avec la couleur d'accent terracotta.
  return `
    <style>
      body { font-family: -apple-system, Helvetica, Arial, sans-serif; padding: 32px; color: #1A1A18; }
      h1 { font-size: 20px; color: #C1440E; margin-bottom: 4px; }
      .subtitle { font-size: 13px; color: #5B5A54; margin-bottom: 24px; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      td { padding: 8px 0; border-bottom: 1px solid #DAD7CE; font-size: 14px; }
      td.label { color: #5B5A54; }
      td.value { text-align: right; }
      .total-row td { font-weight: bold; font-size: 16px; border-top: 2px solid #1A1A18; border-bottom: none; }
      .footer { margin-top: 40px; font-size: 11px; color: #8A897F; }
    </style>
  `;
}

function buildHtmlDecharge(snapshot: any): string {
  const travauxRows = (snapshot.travaux ?? [])
    .map(
      (t: any) =>
        `<tr><td class="label">${t.nom}</td><td class="value">${
          t.montant ? formatFCFA(t.montant) : '—'
        }</td></tr>`
    )
    .join('');

  return `
    <html><head>${baseStyles()}</head><body>
      <h1>Décharge</h1>
      <div class="subtitle">${snapshot.date}</div>
      <table>
        <tr><td class="label">Client</td><td class="value">${snapshot.client?.nom ?? '—'}</td></tr>
        <tr><td class="label">Chantier</td><td class="value">${snapshot.chantier?.nom ?? '—'}</td></tr>
        ${snapshot.chantier?.adresse ? `<tr><td class="label">Adresse</td><td class="value">${snapshot.chantier.adresse}</td></tr>` : ''}
      </table>
      ${travauxRows ? `<table>${travauxRows}</table>` : ''}
      <table>
        <tr class="total-row"><td>Montant</td><td class="value">${formatFCFA(snapshot.montant)}</td></tr>
      </table>
      <div class="footer">Document généré automatiquement — Carnet de chantier</div>
    </body></html>
  `;
}

function buildHtmlRecu(snapshot: any): string {
  return `
    <html><head>${baseStyles()}</head><body>
      <h1>Reçu</h1>
      <div class="subtitle">${snapshot.date}</div>
      <table>
        <tr><td class="label">Client</td><td class="value">${snapshot.client?.nom ?? '—'}</td></tr>
        <tr><td class="label">Motif</td><td class="value">${snapshot.motif ?? '—'}</td></tr>
        <tr class="total-row"><td>Montant reçu</td><td class="value">${formatFCFA(snapshot.montant)}</td></tr>
      </table>
      <div class="footer">Document généré automatiquement — Carnet de chantier</div>
    </body></html>
  `;
}

function buildHtmlFacture(snapshot: any): string {
  const lignesRows = (snapshot.lignes ?? [])
    .map(
      (l: any) =>
        `<tr><td class="label">${l.description}</td><td class="value">${formatFCFA(l.montant)}</td></tr>`
    )
    .join('');

  return `
    <html><head>${baseStyles()}</head><body>
      <h1>Facture ${snapshot.numero ?? ''}</h1>
      <div class="subtitle">${snapshot.date}</div>
      <table>
        <tr><td class="label">Client</td><td class="value">${snapshot.client?.nom ?? '—'}</td></tr>
        <tr><td class="label">Chantier</td><td class="value">${snapshot.chantier?.nom ?? '—'}</td></tr>
      </table>
      ${lignesRows ? `<table><tr><td class="label"><strong>Détail facturé</strong></td><td></td></tr>${lignesRows}</table>` : ''}
      <table>
        <tr class="total-row"><td>Montant facturé</td><td class="value">${formatFCFA(snapshot.montantFacture ?? snapshot.montantPrevu)}</td></tr>
      </table>
      <table>
        <tr><td class="label">Montant total du chantier</td><td class="value">${formatFCFA(snapshot.montantPrevu)}</td></tr>
        <tr><td class="label">Reçu à ce jour</td><td class="value">${formatFCFA(snapshot.totalRecu)}</td></tr>
        <tr class="total-row"><td>Reste à payer (chantier)</td><td class="value">${formatFCFA(snapshot.resteAPayer)}</td></tr>
      </table>
      <div class="footer">Document généré automatiquement — Carnet de chantier</div>
    </body></html>
  `;
}

function buildHtml(document: { type: DocumentType; donneesSnapshot: unknown }): string {
  const snapshot = document.donneesSnapshot as any;
  switch (document.type) {
    case 'DECHARGE':
      return buildHtmlDecharge(snapshot);
    case 'RECU':
      return buildHtmlRecu(snapshot);
    case 'FACTURE':
      return buildHtmlFacture(snapshot);
  }
}

// Ouvre l'aperçu natif d'impression (Print.printAsync), qui affiche le
// rendu réel du document — sans rien enregistrer en base ni consommer de
// numéro de facture. C'est l'étape "Prévisualiser" du workflow (Phase 1,
// section 5.12 : Créer → Prévisualiser → Générer PDF → Partager).
export async function voirDocument(document: {
  type: DocumentType;
  donneesSnapshot: unknown;
}): Promise<void> {
  const html = buildHtml(document);
  await Print.printAsync({ html });
}

// Génère le PDF (fichier temporaire sur l'appareil) et ouvre la share
// sheet native pour l'envoyer, notamment vers WhatsApp (décision D3).
export async function partagerDocument(document: DocumentGenere): Promise<void> {
  const html = buildHtml(document);
  const { uri } = await Print.printToFileAsync({ html });

  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error('Le partage n\'est pas disponible sur cet appareil.');
  }
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
}


// --- Documents libres (saisie façon traitement de texte) ---

// Le texte est saisi librement par l'utilisateur : on échappe les caractères
// HTML pour qu'un "<" ou un "&" ne casse pas le rendu du PDF.
function escapeHtml(texte: string): string {
  return texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Rendu volontairement proche d'un document Word : police à empattements,
// titres centrés en gras, texte courant interligné.
function buildHtmlLibre(blocs: BlocDocument[]): string {
  const corps = blocs
    .map((bloc) => {
      // Un bloc vide donne une ligne blanche (espacement entre sections).
      const texte = escapeHtml(bloc.texte).replace(/\n/g, '<br/>') || '&nbsp;';
      if (bloc.type === 'titre') return `<h1 class="titre">${texte}</h1>`;
      if (bloc.type === 'gras') return `<p class="texte gras">${texte}</p>`;
      return `<p class="texte">${texte}</p>`;
    })
    .join('');

  return `
    <html><head><meta charset="utf-8" /><style>
      body { font-family: 'Times New Roman', Times, serif; padding: 40px; color: #000000; }
      h1.titre { text-align: center; font-size: 28px; font-weight: bold; margin: 28px 0 14px; }
      p.texte { font-size: 18px; line-height: 1.6; margin: 6px 0; }
      p.gras { font-weight: bold; }
    </style></head><body>${corps}</body></html>
  `;
}

// Aperçu natif, sans rien enregistrer (comme voirDocument).
export async function voirDocumentLibre(blocs: BlocDocument[]): Promise<void> {
  await Print.printAsync({ html: buildHtmlLibre(blocs) });
}

// Génère le PDF et ouvre la share sheet native (WhatsApp, etc.).
export async function partagerDocumentLibre(blocs: BlocDocument[]): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html: buildHtmlLibre(blocs) });

  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error("Le partage n'est pas disponible sur cet appareil.");
  }
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
}