import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "finpilot-store-test-"));
process.env.FINPILOT_STORE_DIR = dir;
const { syncLocalHistory, listLocalHistory, localStoreDir } = await import(
  "../src/lib/local-store.ts"
);
const owner = "11111111-2222-4333-8444-555555555555";
let cases = 0;

assert.equal(localStoreDir, dir);
assert.deepEqual(await listLocalHistory(owner), []);
cases++;

// Insert + list
await syncLocalHistory({ owner, body: { q: "贵州茅台", result: "ok" } });
let rows = await listLocalHistory(owner);
assert.equal(rows.length, 1);
assert.equal(rows[0].body.q, "贵州茅台");
assert.match(rows[0].id, /^[a-f0-9-]{36}$/);
assert(!Number.isNaN(Date.parse(rows[0].created)));
cases++;

// Delete by id
await syncLocalHistory({ owner, id: rows[0].id });
rows = await listLocalHistory(owner);
assert.equal(rows.length, 0);
cases++;

// Cap at 40 and sort descending by created
for (let i = 0; i < 48; i++) {
  await syncLocalHistory({ owner, body: { q: `q${i}` } });
}
rows = await listLocalHistory(owner);
assert.equal(rows.length, 40);
assert.equal(rows[0].body.q, "q47");
assert.equal(rows.at(-1).body.q, "q8");
cases++;

// Oversized body is ignored (same 1MB guard as the postgres history route)
const before = rows.length;
await syncLocalHistory({ owner, body: { blob: "x".repeat(1_000_001) } });
assert.equal((await listLocalHistory(owner)).length, before);
cases++;

// Invalid owner rejected
await assert.rejects(() => syncLocalHistory({ owner: "not-a-uuid" }));
await assert.rejects(() => listLocalHistory("not-a-uuid"));
cases++;

// Concurrent writes do not lose records
const owner2 = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
await Promise.all(
  Array.from({ length: 12 }, (_, i) =>
    syncLocalHistory({ owner: owner2, body: { q: `c${i}` } }),
  ),
);
assert.equal((await listLocalHistory(owner2)).length, 12);
cases++;

// Owners are isolated
assert.equal((await listLocalHistory(owner)).length, 40);
cases++;

rmSync(dir, { recursive: true, force: true });
console.log(`${cases} local-storage fallback cases passed`);
