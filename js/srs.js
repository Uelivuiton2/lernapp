// srs.js — einfacher, nachvollziehbarer Spaced-Repetition-Algorithmus (SM-2-Variante).
// Erklärung für die README: Jede Karte hat 'ease' (Leichtigkeitsfaktor, Start 2.5),
// 'interval' (Tage bis zur nächsten Wiederholung) und 'dueDate'.
// Nach jeder Antwort wird das Intervall angepasst:
//  - "falsch": Intervall zurück auf 1 Tag, ease sinkt leicht, Karte kommt bald wieder.
//  - "teilweise richtig" / "unsicher": Intervall wächst nur langsam (x1.3), ease sinkt leicht.
//  - "richtig": Intervall wächst normal (x ease).
//  - "sicher gewusst": Intervall wächst etwas stärker (x ease x1.3), ease steigt leicht.
// Ein Maximalintervall verhindert, dass Karten für immer verschwinden (Auffrischung).
const MAX_INTERVAL_DAYS = 60; // auch "sicher beherrschte" Inhalte kommen spätestens alle 60 Tage wieder
const MIN_EASE = 1.3;

export function nextReview(card, result) {
  let ease = card.ease ?? 2.5;
  let interval = card.interval ?? 0;

  switch (result) {
    case 'falsch':
      interval = 1;
      ease = Math.max(MIN_EASE, ease - 0.2);
      break;
    case 'teilweise':
    case 'unsicher':
      interval = interval <= 0 ? 1 : Math.min(MAX_INTERVAL_DAYS, Math.round(interval * 1.3));
      ease = Math.max(MIN_EASE, ease - 0.05);
      break;
    case 'richtig':
      interval = interval <= 0 ? 2 : Math.min(MAX_INTERVAL_DAYS, Math.round(interval * ease));
      break;
    case 'sicher':
      interval = interval <= 0 ? 4 : Math.min(MAX_INTERVAL_DAYS, Math.round(interval * ease * 1.3));
      ease = Math.min(3.2, ease + 0.05);
      break;
    default:
      interval = interval <= 0 ? 1 : interval;
  }

  const due = new Date();
  due.setDate(due.getDate() + interval);

  return {
    ease,
    interval,
    dueDate: due.toISOString().slice(0, 10),
    lastResult: result,
  };
}

// Grober Beherrschungsstand für die Fortschrittsanzeige (0-100).
// "sicher beherrscht" erfordert mehrere richtige Antworten mit zeitlichem Abstand (Interval > 14 Tage).
export function masteryLevel(card, reviewHistory) {
  if (!reviewHistory || reviewHistory.length === 0) return 'neu';
  const last = reviewHistory[reviewHistory.length - 1];
  if (last.result === 'falsch') return 'schwierig';
  if (last.result === 'teilweise' || last.result === 'unsicher') return 'unsicher';
  const goodStreak = [...reviewHistory].reverse().findIndex((r) => r.result === 'falsch');
  const streakLen = goodStreak === -1 ? reviewHistory.length : goodStreak;
  if (streakLen >= 2 && (card.interval ?? 0) >= 14) return 'sicher beherrscht';
  return 'bekannt';
}
