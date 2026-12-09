// db.js — IndexedDB wrapper. Kein Build-Schritt nötig, läuft direkt im Browser.
const DB_NAME = 'lernapp-db';
const DB_VERSION = 3;
const STORES = ['subjects', 'documents', 'cards', 'reviews', 'profile', 'settings', 'folderLink', 'syncedFiles', 'realContentMeta'];

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('subjects')) db.createObjectStore('subjects', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('documents')) {
        const s = db.createObjectStore('documents', { keyPath: 'id' });
        s.createIndex('subjectId', 'subjectId');
      }
      if (!db.objectStoreNames.contains('cards')) {
        const s = db.createObjectStore('cards', { keyPath: 'id' });
        s.createIndex('subjectId', 'subjectId');
        s.createIndex('documentId', 'documentId');
      }
      if (!db.objectStoreNames.contains('reviews')) {
        const s = db.createObjectStore('reviews', { keyPath: 'id' });
        s.createIndex('cardId', 'cardId');
      }
      if (!db.objectStoreNames.contains('profile')) db.createObjectStore('profile', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('folderLink')) db.createObjectStore('folderLink', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('syncedFiles')) db.createObjectStore('syncedFiles', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('realContentMeta')) db.createObjectStore('realContentMeta', { keyPath: 'id' });
    };
    req.onsuccess = (e) => {
      const db = e.target.result;
      // Falls in einem anderen Tab/Fenster eine neuere Version der App läuft,
      // gibt diese Verbindung die Datenbank frei, statt das Upgrade dort blockieren zu lassen.
      db.onversionchange = () => { db.close(); dbPromise = null; };
      resolve(db);
    };
    req.onerror = (e) => reject(e.target.error);
    req.onblocked = () => {
      // Eine ältere, noch offene Verbindung (z. B. ein weiterer Tab) blockiert das Upgrade.
      console.warn('IndexedDB-Upgrade blockiert: bitte alle anderen Tabs/Fenster der Lern-App schliessen und neu laden.');
    };
  });
  return dbPromise;
}

async function tx(storeName, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(storeName, mode);
    const store = t.objectStore(storeName);
    const result = fn(store);
    t.oncomplete = () => resolve(result && result.__pending ? result.value : result);
    t.onerror = () => reject(t.error);
  });
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const DB = {
  async put(store, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, 'readwrite');
      t.objectStore(store).put(value);
      t.oncomplete = () => resolve(value);
      t.onerror = () => reject(t.error);
    });
  },
  async get(store, id) {
    const db = await openDB();
    return reqToPromise(db.transaction(store, 'readonly').objectStore(store).get(id));
  },
  async getAll(store) {
    const db = await openDB();
    return reqToPromise(db.transaction(store, 'readonly').objectStore(store).getAll());
  },
  async getAllByIndex(store, indexName, value) {
    const db = await openDB();
    return reqToPromise(db.transaction(store, 'readonly').objectStore(store).index(indexName).getAll(value));
  },
  async delete(store, id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, 'readwrite');
      t.objectStore(store).delete(id);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  },
  async clearAll() {
    const db = await openDB();
    return Promise.all(STORES.map((s) => new Promise((resolve, reject) => {
      const t = db.transaction(s, 'readwrite');
      t.objectStore(s).clear();
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    })));
  },
  STORES,
};

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}
