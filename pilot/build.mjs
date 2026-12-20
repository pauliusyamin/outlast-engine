import { build } from "esbuild";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const { outputFiles } = await build({
  entryPoints: ["pilot/app.ts"], bundle: true, minify: true, write: false, target: "es2022"
});
const html = await readFile("pilot/index.html", "utf8");
await mkdir("dist", { recursive: true });
await writeFile("dist/Outlast.html", html.replace("/* application */", () => outputFiles[0].text));
