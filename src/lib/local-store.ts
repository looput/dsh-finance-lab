import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type LocalReport = {
  id: string;
  owner: string;
  created: string;
  body: unknown;
};

const LIMIT = 40;
const MAX_BODY = 1_000_000;
const OWNER_RE = /^[a-f0-9-]{36}$/;

export const localStoreDir =
  process.env.FINPILOT_STORE_DIR ||
  path.join(process.env.TMPDIR || "/tmp", "finpilot-local-store");

function fileFor(owner: string) {
  return path.join(localStoreDir, `${owner}.json`);
}

const globalForStore = globalThis as typeof globalThis & {
  __finpilotLocalStoreChain?: Map<string, Promise<unknown>>;
};
const chains =
  (globalForStore.__finpilotLocalStoreChain ??= new Map<string, Promise<unknown>>());

/** Serialize read-modify-write per owner so concurrent requests cannot lose records. */
function withLock<T>(owner: string, fn: () => T): Promise<T> {
  const prev = chains.get(owner) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  chains.set(
    owner,
    next.catch(() => {}),
  );
  void next.then(
    () => {
      if (chains.get(owner) === next) chains.delete(owner);
    },
    () => {
      if (chains.get(owner) === next) chains.delete(owner);
    },
  );
  return next;
}

function readFile(owner: string): LocalReport[] {
  try {
    const raw = fs.readFileSync(fileFor(owner), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is LocalReport =>
        !!r &&
        typeof r === "object" &&
        typeof (r as LocalReport).id === "string" &&
        typeof (r as LocalReport).created === "string",
    );
  } catch {
    return [];
  }
}

function writeFile(owner: string, rows: LocalReport[]) {
  fs.mkdirSync(localStoreDir, { recursive: true });
  const target = fileFor(owner);
  const tmp = `${target}.${process.pid}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(rows), "utf8");
  fs.renameSync(tmp, target);
}

export async function syncLocalHistory(input: {
  owner: string;
  id?: string;
  body?: unknown;
}): Promise<LocalReport[]> {
  const { owner, id, body } = input;
  if (!OWNER_RE.test(owner)) throw new Error("invalid owner");
  return withLock(owner, () => {
    let rows = readFile(owner);
    if (id) rows = rows.filter((r) => r.id !== id);
    if (body && JSON.stringify(body).length < MAX_BODY) {
      rows.unshift({
        id: crypto.randomUUID(),
        owner,
        created: new Date().toISOString(),
        body,
      });
    }
    rows = rows
      .sort((a, b) => b.created.localeCompare(a.created))
      .slice(0, LIMIT);
    writeFile(owner, rows);
    return rows;
  });
}

export async function listLocalHistory(owner: string): Promise<LocalReport[]> {
  if (!OWNER_RE.test(owner)) throw new Error("invalid owner");
  return readFile(owner)
    .sort((a, b) => b.created.localeCompare(a.created))
    .slice(0, LIMIT);
}
