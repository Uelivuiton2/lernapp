// folderSync.js — Verknüpft einen lokalen Ordner (z. B. den Desktop-Ordner "Schule")
// über die File System Access API (nur Chrome/Edge) mit der App. Beim Öffnen der
// App bzw. per Klick auf "Jetzt synchronisieren" werden neue oder geänderte Dateien
// aus den Unterordnern automatisch dem passenden Fach importiert — ohne manuellen
// Datei-Upload. Es wird nichts verändert oder gelöscht im Original-Ordner.
import { DB } from './db.js';
import { importFile, deleteDocument } from './materials.js';

const LINK_ID = 'main';
const IGNORE = '__ignore__';
const SKIP_NAMES = /^(\.|thumbs\.db$|desktop\.ini$|~\$)/i;

export function isSupported() {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export async function getLink() {
  if (!isSupported()) return null;
  return (await DB.get('folderLink', LINK_ID)) || null;
}

export async function linkFolder() {
  const handle = await window.showDirectoryPicker({ id: 'lernapp-material', mode: 'read' });
  const link = { id: LINK_ID, handle, mapping: {}, lastSync: null, lastUnmapped: [] };
  await DB.put('folderLink', link);
  // Bereits vorhandene Sync-Markierungen (von einem früheren Ordner) verwerfen.
  const old = await DB.getAll('syncedFiles');
  for (const f of old) await DB.delete('syncedFiles', f.id);
  return link;
}

export async function unlinkFolder() {
  await DB.delete('folderLink', LINK_ID);
  const old = await DB.getAll('syncedFiles');
  for (const f of old) await DB.delete('syncedFiles', f.id);
}

// Prüft den Berechtigungsstatus, ohne den Nutzer zu fragen (kein Klick nötig).
export async function hasSilentPermission(handle) {
  try {
    return (await handle.queryPermission({ mode: 'read' })) === 'granted';
  } catch {
    return false;
  }
}

// Fragt aktiv nach Zugriff — MUSS aus einem Klick-Handler aufgerufen werden.
export async function requestPermission(handle) {
  try {
    return (await handle.requestPermission({ mode: 'read' })) === 'granted';
  } catch {
    return false;
  }
}

export async function setMapping(topFolder, subjectIdOrIgnore) {
  const link = await getLink();
  if (!link) return;
  link.mapping = link.mapping || {};
  link.mapping[topFolder] = subjectIdOrIgnore;
  link.lastUnmapped = (link.lastUnmapped || []).filter((f) => f !== topFolder);
  await DB.put('folderLink', link);
}

async function* walk(dirHandle, path = '') {
  for await (const [name, handle] of dirHandle.entries()) {
    if (SKIP_NAMES.test(name)) continue;
    const relPath = path ? `${path}/${name}` : name;
    if (handle.kind === 'file') {
      yield { path: relPath, handle };
    } else if (handle.kind === 'directory') {
      yield* walk(handle, relPath);
    }
  }
}

// Durchsucht den verknüpften Ordner, importiert neue/geänderte Dateien automatisch
// in das passende Fach (erkannt per Unterordnername) und merkt sich, was schon
// importiert wurde, damit nichts doppelt angelegt wird.
export async function scanFolder(subjects) {
  const link = await getLink();
  if (!link) return { linked: false };

  const granted = await hasSilentPermission(link.handle);
  if (!granted) return { linked: true, needsPermission: true };

  const mapping = { ...(link.mapping || {}) };
  const unmapped = new Set();
  const result = { linked: true, needsPermission: false, imported: 0, updated: 0, unmappedFolders: [] };

  for await (const entry of walk(link.handle)) {
    const segments = entry.path.split('/');
    if (segments.length < 2) continue; // Dateien direkt im Wurzelordner werden ignoriert — gehören in ein Fach-Unterordner.
    const topFolder = segments[0];

    let subjectId = mapping[topFolder];
    if (subjectId === undefined) {
      const match = subjects.find((s) => s.name.trim().toLowerCase() === topFolder.trim().toLowerCase());
      if (match) {
        subjectId = match.id;
        mapping[topFolder] = subjectId;
      }
    }
    if (subjectId === undefined) {
      unmapped.add(topFolder);
      continue;
    }
    if (subjectId === IGNORE) continue;

    let file;
    try {
      file = await entry.handle.getFile();
    } catch {
      continue; // z. B. gerade in Bearbeitung/gesperrt — beim nächsten Sync erneut versuchen
    }

    const existing = await DB.get('syncedFiles', entry.path);
    if (existing && existing.size === file.size && existing.lastModified === file.lastModified) {
      continue; // unverändert
    }

    const topic = segments.length > 2 ? segments.slice(1, -1).join(' / ') : 'Ordner-Import';
    if (existing && existing.documentId) {
      try { await deleteDocument(existing.documentId); } catch { /* bereits gelöscht */ }
    }
    const doc = await importFile(file, subjectId, topic);
    await DB.put('syncedFiles', {
      id: entry.path, subjectId, documentId: doc.id, size: file.size, lastModified: file.lastModified,
    });
    if (existing) result.updated++; else result.imported++;
  }

  link.mapping = mapping;
  link.lastSync = new Date().toISOString();
  link.lastUnmapped = [...unmapped];
  await DB.put('folderLink', link);
  result.unmappedFolders = [...unmapped];
  return result;
}
