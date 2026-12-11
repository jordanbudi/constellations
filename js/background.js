// The stage background: what the phone shows around the card, so it looks like
// you just pulled out your phone (a home-screen or Notes screenshot, say).
//
// Uploaded images are kept in IndexedDB, not localStorage. localStorage only
// holds about 5 MB and a full-resolution iPhone screenshot can be bigger than
// that, which is why some apps say an image is "too detailed to save". We also
// shrink the image to your screen's pixel size and re-save it as a JPEG first.

const DB = "constellations";
const STORE = "files";
const KEY = "background";

function db() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => reject(t.error);
  });
}

// Scales an image file down to at most the screen's physical pixel size and
// returns a JPEG Blob.
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const dpr = window.devicePixelRatio || 1;
  const maxW = Math.round(screen.width * dpr);
  const maxH = Math.round(screen.height * dpr);
  const scale = Math.min(1, maxW / bitmap.width, maxH / bitmap.height);
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d").drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return new Promise((resolve) => c.toBlob(resolve, "image/jpeg", 0.9));
}

export async function saveBackground(file) {
  const blob = await shrink(file);
  await tx("readwrite", (s) => s.put(blob, KEY));
  return blob;
}

export async function loadBackground() {
  try {
    return (await tx("readonly", (s) => s.get(KEY))) || null;
  } catch {
    return null;
  }
}

export async function clearBackground() {
  await tx("readwrite", (s) => s.delete(KEY));
}

let currentUrl = null;

// Applies the chosen background to an element (the stage's back layer).
export async function applyBackground(el, settings) {
  el.style.backgroundImage = "";
  el.style.backgroundColor = settings.background === "white" ? "#fff" : "#000";
  if (settings.background !== "custom") return;
  const blob = await loadBackground();
  if (!blob) return;
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(blob);
  el.style.backgroundImage = `url("${currentUrl}")`;
}
