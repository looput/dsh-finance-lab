import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { prepareBrowserFonts } = await import(
  "../src/lib/browser-fonts.ts"
);
let cases = 0;

// P0: missing assets/sc.ttf must not throw ENOENT, must fall back to system fonts
const missing = prepareBrowserFonts(
  join(tmpdir(), "finpilot-no-such-font.ttf"),
  join(tmpdir(), "finpilot-fonts-empty"),
);
assert.equal(missing.copied, false);
assert.deepEqual(missing.envPatch, {});
cases++;

// When the font exists but there is no fonts.conf, copy it without breaking fontconfig
const dir = mkdtempSync(join(tmpdir(), "finpilot-font-test-"));
const fontSrc = join(dir, "sc.ttf");
const fontDir = join(dir, "fonts");
writeFileSync(fontSrc, Buffer.from("fake-ttf-bytes"));
const copied = prepareBrowserFonts(fontSrc, fontDir);
assert.equal(copied.copied, true);
assert.deepEqual(copied.envPatch, {});
assert(existsSync(join(fontDir, "sc.ttf")));
cases++;

// When fonts.conf exists, expose FONTCONFIG_PATH
writeFileSync(join(fontDir, "fonts.conf"), "<fontconfig/>");
const withConf = prepareBrowserFonts(fontSrc, fontDir);
assert.deepEqual(withConf.envPatch, { FONTCONFIG_PATH: fontDir });
cases++;

// Unwritable target directory must also not throw
const blocked = prepareBrowserFonts(fontSrc, join(fontSrc, "not-a-dir"));
assert.equal(blocked.copied, false);
assert.deepEqual(blocked.envPatch, {});
cases++;

rmSync(dir, { recursive: true, force: true });
console.log(`${cases} browser-fonts fallback cases passed`);
