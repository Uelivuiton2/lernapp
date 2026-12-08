// explain.js — Regelbasierte Erklärfunktion (zwei Stufen), läuft ohne KI.
// Wenn später ein lokales Modell oder ein separat aktivierter KI-Dienst eingeschaltet wird,
// kann eine KI-Funktion diese Funktionen ersetzen (siehe settings.js: aiEnabled).

export function explainSimple(card) {
  const text = card.back || '';
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const short = sentences.slice(0, 2).join(' ');
  return {
    level: 1,
    label: 'Erklär es ganz einfach',
    text: short || text,
    source: 'regelbasiert (keine KI)',
    reference: { documentId: card.documentId, page: card.sourcePage },
  };
}

export function explainSimpler(card) {
  const text = card.back || '';
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const steps = sentences.length > 1 ? sentences : splitByComma(text);
  return {
    level: 2,
    label: 'Erklär es noch einfacher',
    steps,
    followUpQuestion: 'Welcher Teil ist noch unklar: der Fachbegriff, ein Beispiel oder der Zusammenhang?',
    source: 'regelbasiert (keine KI)',
    reference: { documentId: card.documentId, page: card.sourcePage },
  };
}

function splitByComma(text) {
  return text.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
}
