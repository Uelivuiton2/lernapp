// materials.js — Import, Textextraktion und Verwaltung der Original-Unterlagen.
import { DB, uid } from './db.js';
import { recognizeCanvas } from './ocr.js';

export async function importFile(file, subjectId, topic) {
  const doc = {
    id: uid(),
    subjectId,
    topic: topic || 'Ohne Thema',
    filename: file.name,
    mimeType: file.type,
    importDate: new Date().toISOString(),
    status: 'importiert',
    blob: file, // Originaldatei unverändert gespeichert
    pages: [],
    demo: false,
  };
  await DB.put('documents', doc);
  try {
    await processDocument(doc);
  } catch (err) {
    console.error('Verarbeitung fehlgeschlagen', err);
    doc.status = 'Fehler bei Verarbeitung';
    await DB.put('documents', doc);
  }
  return doc;
}

async function processDocument(doc) {
  const name = doc.filename.toLowerCase();
  if (name.endsWith('.txt')) {
    const text = await doc.blob.text();
    doc.pages = [{ index: 1, text, recognized: true }];
  } else if (name.endsWith('.pdf')) {
    doc.pages = await extractPdf(doc.blob);
  } else if (name.endsWith('.docx')) {
    const arrayBuffer = await doc.blob.arrayBuffer();
    const result = await window.mammoth.extractRawText({ arrayBuffer });
    doc.pages = [{ index: 1, text: result.value, recognized: true }];
  } else if (name.endsWith('.pptx')) {
    doc.pages = await extractPptx(doc.blob);
  } else if (/\.(png|jpe?g|webp|bmp)$/.test(name)) {
    doc.pages = [{ index: 1, text: '', recognized: false, needsOcr: true }];
  } else {
    doc.pages = [{ index: 1, text: '', recognized: false, needsOcr: false, note: 'Dateityp nicht automatisch lesbar.' }];
  }
  doc.status = 'verarbeitet';
  await DB.put('documents', doc);
}

async function extractPdf(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((it) => it.str).join(' ').trim();
    if (text.length > 10) {
      pages.push({ index: i, text, recognized: true });
    } else {
      // Keine Textebene gefunden -> wahrscheinlich Scan, Seite rendern für spätere OCR
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      pages.push({ index: i, text: '', recognized: false, needsOcr: true, canvasDataUrl: canvas.toDataURL('image/png') });
    }
  }
  return pages;
}

async function extractPptx(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const zip = await window.JSZip.loadAsync(arrayBuffer);
  const slideFiles = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml/)[1], 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml/)[1], 10);
      return na - nb;
    });
  const pages = [];
  for (let i = 0; i < slideFiles.length; i++) {
    const xml = await zip.files[slideFiles[i]].async('string');
    const text = [...xml.matchAll(/<a:t>(.*?)<\/a:t>/g)].map((m) => decodeXml(m[1])).join(' ').trim();
    pages.push({ index: i + 1, text, recognized: text.length > 0 });
  }
  return pages;
}

function decodeXml(s) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

// Führt OCR für eine Seite nach, die noch nicht erkannt wurde (Scan oder Bild).
export async function runOcrForPage(doc, pageIndex, onProgress) {
  const page = doc.pages.find((p) => p.index === pageIndex);
  if (!page) return;
  let source;
  if (page.canvasDataUrl) {
    source = page.canvasDataUrl;
  } else {
    source = doc.blob;
  }
  const { text } = await recognizeCanvas ? await recognizeImageSource(source, onProgress) : { text: '' };
  page.text = text;
  page.recognized = true;
  page.needsOcr = false;
  await DB.put('documents', doc);
  return page;
}

async function recognizeImageSource(source, onProgress) {
  const { recognizeImage } = await import('./ocr.js');
  return recognizeImage(source, onProgress);
}

export async function listDocuments(subjectId) {
  return DB.getAllByIndex('documents', 'subjectId', subjectId);
}

export async function deleteDocument(docId) {
  const cards = await DB.getAllByIndex('cards', 'documentId', docId);
  for (const c of cards) await DB.delete('cards', c.id);
  await DB.delete('documents', docId);
}

// Abdeckung: wie viele Seiten/Folien haben mind. eine zugeordnete Lernkarte
export async function coverageFor(doc) {
  const cards = await DB.getAllByIndex('cards', 'documentId', doc.id);
  const coveredPages = new Set(cards.map((c) => c.sourcePage));
  const totalPages = doc.pages.length || 1;
  return { covered: coveredPages.size, total: totalPages, cardCount: cards.length };
}
