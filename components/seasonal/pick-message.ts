/** Which greeting each list showed last time, so the next visit gets another. */
export const MESSAGE_STORAGE_KEY = "colibri-season-message";

/** One pick per list and page load. */
const picks = new Map<string, number>();

/** A random index in [0, length), different from the previous visit's. */
export const pickMessage = (key: string, length: number) => {
  const id = `${key}:${length}`;
  const cached = picks.get(id);
  if (cached !== undefined) return cached;

  let seen: Record<string, number> = {};
  try {
    seen = JSON.parse(localStorage.getItem(MESSAGE_STORAGE_KEY) ?? "{}") ?? {};
  } catch {
    // Unreadable storage: a plain random pick.
  }

  const last = seen[key];
  const repeatable = length < 2 || !(last >= 0 && last < length);
  let index = Math.floor(Math.random() * (repeatable ? length : length - 1));
  if (!repeatable && index >= last) index++;

  picks.set(id, index);
  try {
    localStorage.setItem(
      MESSAGE_STORAGE_KEY,
      JSON.stringify({ ...seen, [key]: index }),
    );
  } catch {
    // Private mode: nothing to remember.
  }
  return index;
};

/** Forgets this page load's picks (tests). */
export const resetPicks = () => picks.clear();
