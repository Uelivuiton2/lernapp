// profile.js — Lernprofil (keine feste Lerntyp-Zuordnung), Standortbestimmung und laufende Anpassung.
import { DB } from './db.js';

const DEFAULT_PROFILE = {
  id: 'main',
  done: false,
  knownTopics: {}, // topic -> 'kenne ich schon' | 'teilweise' | 'neu'
  confidence: {}, // topic -> 0-1
  timePerDayMinutes: 30,
  timePerWeekMinutes: 180,
  learningDays: ['Mo', 'Di', 'Mi', 'Do', 'Fr'],
  restDay: 'So',
  targetDate: '2027-08-31',
  formatStrengths: {}, // type -> erfolgsquote, wird laufend aktualisiert
  lastAdjustmentReason: '',
};

export async function getProfile() {
  const p = await DB.get('profile', 'main');
  return p || { ...DEFAULT_PROFILE };
}

export async function saveProfile(profile) {
  await DB.put('profile', { ...profile, id: 'main' });
  return profile;
}

// Wird nach Lerneinheiten aufgerufen, um Formatstärken zu aktualisieren (kein fester "Lerntyp").
export async function recordFormatResult(type, correct) {
  const profile = await getProfile();
  const stats = profile.formatStrengths[type] || { correct: 0, total: 0 };
  stats.total += 1;
  if (correct) stats.correct += 1;
  profile.formatStrengths[type] = stats;
  profile.lastAdjustmentReason = `Format "${type}" aktualisiert anhand von ${stats.total} Antworten.`;
  await saveProfile(profile);
}
