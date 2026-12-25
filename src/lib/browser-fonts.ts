import fs from "node:fs";
import path from "node:path";

export type FontSetup = { copied: boolean; envPatch: Record<string, string> };

/**
 * Prepare the optional CJK font for the bundled Chromium.
 * The deliverable may not ship assets/sc.ttf; in that case we silently fall
 * back to system fonts instead of throwing ENOENT and blocking all browsing.
 */
export function prepareBrowserFonts(
  fontSrc = path.join(process.cwd(), "assets", "sc.ttf"),
  fontDir = "/tmp/fonts",
): FontSetup {
  try {
    if (fs.existsSync(/*turbopackIgnore: true*/ fontSrc)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ fontDir, { recursive: true });
      fs.copyFileSync(
        /*turbopackIgnore: true*/ fontSrc,
        path.join(fontDir, "sc.ttf"),
      );
      // Only override FONTCONFIG_PATH when a fontconfig file is present;
      // pointing it at an empty directory would hide system fonts.
      if (fs.existsSync(/*turbopackIgnore: true*/ path.join(fontDir, "fonts.conf"))) {
        return { copied: true, envPatch: { FONTCONFIG_PATH: fontDir } };
      }
      return { copied: true, envPatch: {} };
    }
  } catch (e) {
    console.warn(
      "[FinPilot] 可选中文字体拷贝失败，改用系统字体:",
      (e as Error).message.slice(0, 120),
    );
  }
  return { copied: false, envPatch: {} };
}
