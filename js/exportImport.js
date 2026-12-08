// exportImport.js — vollständiger Export/Import (Originaldateien, Karten, Quellenangaben, Verlauf, Einstellungen).
import { DB } from './db.js';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, mimeType) {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
  return new Blob([new Uint8Array(byteNumbers)], { type: mimeType });
}

export async function exportAll() {
  const [subjects, documents, cards, reviews, profile, settings] = await Promise.all([
    DB.getAll('subjects'), DB.getAll('documents'), DB.getAll('cards'),
    DB.getAll('reviews'), DB.getAll('profile'), DB.getAll('settings'),
  ]);

  const documentsExport = await Promise.all(documents.map(async (d) => ({
    ...d,
    blob: undefined,
    blobBase64: d.blob ? await blobToBase64(d.blob) : null,
    pages: d.pages.map((p) => ({ ...p, canvasDataUrl: undefined })), // Bilddaten nicht doppelt im Export
  })));

  return {
    exportedAt: new Date().toISOString(),
    version: 1,
    subjects, cards, reviews, profile, settings,
    documents: documentsExport,
  };
}

export async function downloadExport() {
  const data = await exportAll();
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lernapp-export-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadCsvSummary() {
  const cards = await DB.getAll('cards');
  const rows = [['Fach', 'Thema', 'Typ', 'Frage', 'Bestätigt', 'Nächste Wiederholung']];
  for (const c of cards) rows.push([c.subjectId, c.topic, c.type, c.front.replace(/\n/g, ' '), c.confirmed ? 'ja' : 'nein', c.dueDate]);
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lernapp-karten-uebersicht.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export async function importFromFile(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  if (!data.version) throw new Error('Ungültige Export-Datei.');

  for (const s of data.subjects || []) await DB.put('subjects', s);
  for (const c of data.cards || []) await DB.put('cards', c);
  for (const r of data.reviews || []) await DB.put('reviews', r);
  for (const p of data.profile || []) await DB.put('profile', p);
  for (const st of data.settings || []) await DB.put('settings', st);
  for (const d of data.documents || []) {
    const doc = { ...d };
    if (d.blobBase64) {
      doc.blob = base64ToBlob(d.blobBase64, d.mimeType || 'application/octet-stream');
    }
    delete doc.blobBase64;
    await DB.put('documents', doc);
  }
  return data;
}
