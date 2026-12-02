// Voice recordings kept on this device (IndexedDB), keyed by clip id (voiceLines.js). Each is saved
// with the text it was recorded for, so a recording whose words have since changed (a renamed
// employee, a new cut-off time) is treated as outdated instead of saying the wrong thing.

const DB = 'checkin-voice';
const STORE = 'clips';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

// id -> { blob, text, savedAt }
export async function loadRecordings() {
  const out = new Map();
  const db = await open();
  await new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).openCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) return resolve();
      out.set(cur.key, cur.value);
      cur.continue();
    };
    req.onerror = () => reject(req.error);
  });
  return out;
}

export const saveRecording = (id, blob, text) =>
  run('readwrite', (s) => s.put({ blob, text, savedAt: new Date().toISOString() }, id));

export const deleteRecording = (id) => run('readwrite', (s) => s.delete(id));
