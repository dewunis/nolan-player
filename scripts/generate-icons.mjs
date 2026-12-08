import { mkdir, readFile, writeFile, copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const source = await readFile("assets/branding/logo.svg", "utf8");
const path = source.match(/<path\b[^>]*\/>/)?.[0];
if (!path) throw new Error("The logo master must contain one self-closing path.");
await mkdir("src/assets/branding", { recursive: true });
for (const [name, color] of [["logo", "#4F46E5"], ["logo-light", "#4F46E5"], ["logo-dark", "#818CF8"]]) {
    const svg = source.replaceAll("#4F46E5", color);
    if (name !== "logo") await writeFile(`assets/branding/${name}.svg`, svg);
    await writeFile(`src/assets/branding/${name}.svg`, svg);
}
const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <title>Nolan Player application icon</title>
  <rect x="64" y="64" width="896" height="896" rx="208" fill="#4F46E5"/>
  <g transform="translate(64 64) scale(14)">${path.replace("#4F46E5", "#FFFFFF")}</g>
</svg>\n`;
await writeFile("assets/branding/app-icon.svg", icon);
function tauri(...args) {
    const result = spawnSync(process.execPath, ["run", "tauri", "icon", ...args], { cwd: root, stdio: "inherit" });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Tauri icon exited with ${result.status}`);
}
const temporary = await mkdtemp(join(tmpdir(), "nolan-icons-"));
try {
    tauri("./assets/branding/app-icon.svg", "--output", temporary, "--png", "1024");
    await copyFile(join(temporary, "1024x1024.png"), "assets/branding/app-icon.png");
} finally {
    await rm(temporary, { recursive: true, force: true });
}
tauri("./assets/branding/app-icon.png");
