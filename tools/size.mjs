import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const js = fs.readFileSync(path.join(root, "src", "rig-ui.mjs"));
const css = fs.readFileSync(path.join(root, "src", "rig-ui.css"));
const jsGz = zlib.gzipSync(js, { level: 9 });
const cssGz = zlib.gzipSync(css, { level: 9 });
const allGz = zlib.gzipSync(Buffer.concat([css, js]), { level: 9 });

console.log(`rig-ui.mjs : ${js.length} B raw  / ${jsGz.length} B gzip`);
console.log(`rig-ui.css : ${css.length} B raw  / ${cssGz.length} B gzip`);
console.log(`combined   : ${js.length + css.length} B raw / ${allGz.length} B gzip`);
