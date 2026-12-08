// demoData.js — Beispieldaten, klar als Demo gekennzeichnet. Werden NIE mit echten Unterlagen vermischt
// (eigenes demo:true-Flag auf jedem Objekt, eigener Button zum Entfernen in den Einstellungen).
import { DB, uid } from './db.js';

const DEMO_TEXT_BY_SUBJECT = [
  'Die Nachfrage beschreibt die Menge eines Gutes, die Haushalte bei einem bestimmten Preis kaufen möchten. Das Angebot ist die Menge, die Anbieter zu einem Preis verkaufen möchten. Der Gleichgewichtspreis bedeutet den Preis, bei dem Angebot und Nachfrage übereinstimmen.',
  'Eine Zelle ist die kleinste strukturelle und funktionelle Einheit aller Lebewesen. Der Zellkern bedeutet den Teil der Zelle, der die Erbinformation (DNA) enthält. Mitochondrien sind die Organellen, die für die Energiegewinnung der Zelle zuständig sind.',
  'Der Satz des Pythagoras bedeutet die Beziehung a² + b² = c² in einem rechtwinkligen Dreieck, wobei c die Hypotenuse ist. Die Hypotenuse ist die längste Seite eines rechtwinkligen Dreiecks, sie liegt dem rechten Winkel gegenüber.',
  'Der Föderalismus bezeichnet die Aufteilung staatlicher Aufgaben zwischen Bund und Kantonen in der Schweiz. Die Volksinitiative ist ein Instrument, mit dem Stimmberechtigte eine Verfassungsänderung vorschlagen können.',
];

export async function installDemoData() {
  const subjects = await DB.getAll('subjects');
  for (let i = 0; i < subjects.length && i < 4; i++) {
    const subject = subjects[i];
    const doc = {
      id: uid(),
      subjectId: subject.id,
      topic: 'Demo-Thema',
      filename: 'demo-unterlage.txt',
      mimeType: 'text/plain',
      importDate: new Date().toISOString(),
      status: 'verarbeitet',
      blob: new Blob([DEMO_TEXT_BY_SUBJECT[i]], { type: 'text/plain' }),
      pages: [{ index: 1, text: DEMO_TEXT_BY_SUBJECT[i], recognized: true }],
      demo: true,
    };
    await DB.put('documents', doc);
  }
}

export async function removeDemoData() {
  const documents = await DB.getAll('documents');
  const cards = await DB.getAll('cards');
  for (const d of documents.filter((d) => d.demo)) await DB.delete('documents', d.id);
  for (const c of cards.filter((c) => c.demo)) await DB.delete('cards', c.id);
}
