// ocr.js — Texterkennung für Scans/Bilder, komplett clientseitig über Tesseract.js (kostenlos, keine Cloud-API).
// Tesseract.js wird per CDN geladen (siehe index.html) und vom Service Worker für Offline-Nutzung zwischengespeichert.

let workerPromise = null;

function getWorker() {
  if (!workerPromise) {
    workerPromise = Tesseract.createWorker('deu'); // deutsche Sprache als Standard
  }
  return workerPromise;
}

export async function recognizeImage(blobOrCanvas, onProgress) {
  const worker = await getWorker();
  if (onProgress) worker.setLogger?.(() => {}); // Tesseract.js v5 nutzt Promise-Progress anders, hier bewusst einfach gehalten
  const { data } = await worker.recognize(blobOrCanvas);
  return { text: data.text.trim(), confidence: data.confidence };
}

export async function recognizeCanvas(canvas) {
  return recognizeImage(canvas);
}
