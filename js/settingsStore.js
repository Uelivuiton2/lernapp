// settingsStore.js — Einstellungen: Fachnamen, Zieltermin, Sprache, KI/OCR-Umschalter, Darstellung.
import { DB } from './db.js';

const DEFAULT_SETTINGS = {
  id: 'main',
  subjectNames: ['Fach 1', 'Fach 2', 'Fach 3', 'Fach 4'],
  targetDate: '2027-08-31',
  language: 'de',
  fontSize: 'normal', // 'normal' | 'gross'
  aiEnabled: false, // Optionale KI-Funktionen: standardmäßig AUS. Keine externe API ohne ausdrückliche Aktivierung.
  aiProvider: null, // z.B. 'lokal' oder 'extern' — erst relevant, wenn aiEnabled = true
  ocrEnabled: true,
  notificationsEnabled: false,
};

export async function getSettings() {
  const s = await DB.get('settings', 'main');
  return s ? { ...DEFAULT_SETTINGS, ...s } : { ...DEFAULT_SETTINGS };
}

export async function saveSettings(settings) {
  await DB.put('settings', { ...settings, id: 'main' });
  return settings;
}

export async function ensureSubjects() {
  const settings = await getSettings();
  const existing = await DB.getAll('subjects');
  if (existing.length > 0) return existing;
  const subjects = settings.subjectNames.map((name, i) => ({ id: `fach-${i + 1}`, name, order: i }));
  for (const s of subjects) await DB.put('subjects', s);
  return subjects;
}

export async function renameSubject(id, name) {
  const subj = await DB.get('subjects', id);
  if (!subj) return;
  subj.name = name;
  await DB.put('subjects', subj);
  const settings = await getSettings();
  const idx = parseInt(id.replace('fach-', ''), 10) - 1;
  if (idx >= 0) settings.subjectNames[idx] = name;
  await saveSettings(settings);
}
