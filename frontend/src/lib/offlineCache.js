const key = (name) => `krikbuzz:${name}`;

export function load(name) {
  try { return JSON.parse(localStorage.getItem(key(name))); } catch { return null; }
}
export function save(name, value) {
  try { localStorage.setItem(key(name), JSON.stringify(value)); } catch { /* storage full or blocked */ }
}
export function remove(name) {
  try { localStorage.removeItem(key(name)); } catch { /* storage blocked */ }
}