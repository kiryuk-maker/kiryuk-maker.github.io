// High-definition edition: never read or write ordinary-game storage keys.
const PREFIX = 'gameshub.hd.';
export const hdStorage = {
  getItem(key) { return localStorage.getItem(PREFIX + key); },
  setItem(key, value) { localStorage.setItem(PREFIX + key, value); },
  removeItem(key) { localStorage.removeItem(PREFIX + key); }
};
