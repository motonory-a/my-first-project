import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

// DOT-KANTEI-ICON-02 の納品QAから転記。差し替え時も実ファイルから自動更新しない。
const expected = JSON.parse(readFileSync(new URL("./icon_b.json", import.meta.url)));
export function checkIcons(config, read = path => readFileSync(new URL("../" + path, import.meta.url))) {
  const adaptive = config.android?.adaptiveIcon;
  const plugin = name => config.plugins?.find(p => Array.isArray(p) && p[0] === name)?.[1];
  const items = [
    ["icon", config.icon], ["icon", config.ios?.icon],
    ["foreground", adaptive?.foregroundImage], ["background", adaptive?.backgroundImage],
    ["mono", adaptive?.monochromeImage], ["notification", plugin("expo-notifications")?.icon],
    ["launch", config.splash?.image], ["launch", plugin("expo-splash-screen")?.image],
    ["play", "./review/google-play-512.png"]
  ];
  const errors = [];
  for (const [role, path] of items) {
    try {
      if (!path || createHash("sha256").update(read(path)).digest("hex") !== expected[role])
        errors.push(role);
    } catch {
      errors.push(role);
    }
  }
  return errors;
}
