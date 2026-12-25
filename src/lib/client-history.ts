/** Browser-side cache / fallback for history & task records (no external deps). */
export type CachedEntry = { id: string; created: string; body: unknown };

const key = (owner: string) => `fpHistory:${owner}`;

export function readCached<T>(owner: string): T[] {
  try {
    const raw = localStorage.getItem(key(owner));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed.slice(0, 40) as T[]) : [];
  } catch {
    return [];
  }
}

export function writeCached<T>(owner: string, rows: T[]) {
  try {
    localStorage.setItem(key(owner), JSON.stringify(rows.slice(0, 40)));
  } catch {
    // Quota exceeded or storage disabled: in-memory state still works.
  }
}

export function applyLocalChange<T extends CachedEntry>(
  rows: T[],
  change: { id?: string; body?: unknown },
): T[] {
  let next = change.id ? rows.filter((r) => r.id !== change.id) : rows.slice();
  if (change.body && JSON.stringify(change.body).length < 1_000_000) {
    next = [
      {
        id: crypto.randomUUID(),
        created: new Date().toISOString(),
        body: change.body,
      } as T,
      ...next,
    ];
  }
  return next
    .sort((a, b) => b.created.localeCompare(a.created))
    .slice(0, 40);
}
