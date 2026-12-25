/** Local draft persistence: gift content plus media blobs in IndexedDB, so work survives a reload. */
const DB_NAME = 'nuestro-wrapped-local';
const GIFT_KEY = 'gift';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore('gift'); req.result.createObjectStore('files'); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalDraft(gift: unknown, files: Record<string, Blob>): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['gift', 'files'], 'readwrite');
    tx.objectStore('gift').put(gift, GIFT_KEY);
    const store = tx.objectStore('files');
    store.clear();
    for (const [path, blob] of Object.entries(files)) store.put(blob, path);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadLocalDraft(): Promise<{ gift: unknown; files: Record<string, Blob> } | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['gift', 'files'], 'readonly');
    const giftReq = tx.objectStore('gift').get(GIFT_KEY);
    const blobsReq = tx.objectStore('files').getAll();
    const keysReq = tx.objectStore('files').getAllKeys();
    tx.oncomplete = () => {
      if (!giftReq.result) return resolve(null);
      const files: Record<string, Blob> = {};
      keysReq.result.forEach((key, i) => { files[String(key)] = blobsReq.result[i] as Blob; });
      resolve({ gift: giftReq.result, files });
    };
    tx.onerror = () => reject(tx.error);
  });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
