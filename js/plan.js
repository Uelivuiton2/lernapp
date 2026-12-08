// plan.js — Lernplan bis zum Zieltermin. Einfache, nachvollziehbare Verteilung:
// 1) unverarbeitetes Material zuerst, 2) regelmäßige Wiederholungen, 3) Pufferzeit, 4) Ruhetage frei.
import { DB } from './db.js';
import { getProfile } from './profile.js';

const DAY_NAMES = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export async function buildWeekPlan(startDate = new Date()) {
  const profile = await getProfile();
  const allCards = await DB.getAll('cards');
  const confirmed = allCards.filter((c) => c.confirmed);
  const today = new Date().toISOString().slice(0, 10);
  const due = confirmed.filter((c) => c.dueDate <= today);
  const unconfirmedCount = allCards.filter((c) => !c.confirmed).length;

  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const dayName = DAY_NAMES[d.getDay()];
    const isRest = dayName === profile.restDay;
    days.push({
      date: d.toISOString().slice(0, 10),
      dayName,
      isRest,
      minutes: isRest ? 0 : profile.timePerDayMinutes,
      dueReviews: isRest ? 0 : Math.min(due.length, Math.ceil(profile.timePerDayMinutes / 2)), // grobe Schätzung: 2 Min/Karte
      goal: isRest ? 'Ruhetag' : (unconfirmedCount > 0 ? 'Neues Material bearbeiten + Wiederholungen' : 'Wiederholungen + gemischter Test'),
    });
  }
  return days;
}

// Schätzt, ob der Zieltermin mit dem aktuellen Pensum noch realistisch ist.
export async function estimateOnTrack() {
  const profile = await getProfile();
  const allCards = await DB.getAll('cards');
  const target = new Date(profile.targetDate);
  const today = new Date();
  const daysLeft = Math.max(1, Math.round((target - today) / 86400000));
  const learningDaysPerWeek = profile.learningDays.length;
  const totalLearningDays = Math.floor((daysLeft / 7) * learningDaysPerWeek);
  const totalMinutesAvailable = totalLearningDays * profile.timePerDayMinutes;

  const unconfirmed = allCards.filter((c) => !c.confirmed).length;
  const minutesNeededForNewMaterial = unconfirmed * 3; // grobe Schätzung: 3 Min je neue Karte zum Erarbeiten
  const minutesNeededForRepetition = allCards.length * 0.5 * (daysLeft / 7); // wöchentliche Wiederholungslast, grob

  const minutesNeeded = minutesNeededForNewMaterial + minutesNeededForRepetition;
  const onTrack = totalMinutesAvailable >= minutesNeeded;

  return {
    daysLeft,
    totalMinutesAvailable,
    minutesNeeded: Math.round(minutesNeeded),
    onTrack,
    suggestion: onTrack
      ? null
      : 'Das aktuelle Lernpensum reicht laut grober Schätzung nicht für den Zieltermin. Erhöhe die tägliche Lernzeit, füge einen Lerntag hinzu oder priorisiere die wichtigsten Themen.',
  };
}
