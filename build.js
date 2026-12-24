import { build } from "esbuild";
import {
  readFileSync as read,
  mkdirSync,
  writeFileSync,
  cpSync,
} from "node:fs";
mkdirSync("dist/server", { recursive: true });
let js = (
  await build({
    entryPoints: ["client.js"],
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
  })
).outputFiles[0].text;
let files = {
  "/sw.js": ["text/javascript", read("sw.js", "utf8")],
  "/manifest.webmanifest": [
    "application/manifest+json",
    read("manifest.webmanifest", "utf8"),
  ],
  "/shield.svg": ["image/svg+xml", read("shield.svg", "utf8")],
  "/": ["text/html", read("index.html", "utf8")],
  "/app.js": ["text/javascript", js],
  "/style.css": [
    "text/css",
    read("node_modules/leaflet/dist/leaflet.css", "utf8") +
      read("style.css", "utf8"),
  ],
};
for (let i of [12, 32, 47, 60])
  files["/" + i + ".jpg"] = [
    "image/jpeg",
    read("assets/" + i + ".jpg", "base64"),
  ];
await build({
  entryPoints: ["worker.js"],
  bundle: true,
  format: "esm",
  outfile: "dist/server/index.js",
  define: { FILES: JSON.stringify(files) },
});
cpSync("drizzle", "dist/drizzle", { recursive: true });
