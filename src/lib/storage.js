export function readValue(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
export function readJSON(key, fallback, validate = () => true) {
  try {
    const value = JSON.parse(readValue(key, 'null'));
    return value !== null && validate(value) ? value : fallback;
  } catch { return fallback; }
}
export function saveValue(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
