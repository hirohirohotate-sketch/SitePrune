import { gzipSync } from "node:zlib";
import { readFileSync, statSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const entry = resolve(root, "dist/client.js");
const limitBytes = Number(process.env.SITE_PRUNE_CLIENT_GZIP_LIMIT ?? 10 * 1024);
const visited = new Set();
const chunks = [];

collect(entry);

const source = chunks.join("\n");
const gzipBytes = gzipSync(source).length;
const rawBytes = Buffer.byteLength(source);

console.log(`SitePrune client import graph: ${rawBytes} bytes raw, ${gzipBytes} bytes gzip`);
console.log(`Limit: ${limitBytes} bytes gzip`);

if (gzipBytes > limitBytes) {
  console.error(`Client gzip size exceeds limit by ${gzipBytes - limitBytes} bytes.`);
  process.exit(1);
}

function collect(filePath) {
  const resolved = resolveImport(filePath);
  if (visited.has(resolved)) return;
  visited.add(resolved);

  const source = readFileSync(resolved, "utf8").replace(/\/\/# sourceMappingURL=.*$/gm, "");
  chunks.push(`// ${relativeToRoot(resolved)}\n${source}`);

  for (const specifier of findLocalImports(source)) {
    collect(resolve(dirname(resolved), specifier));
  }
}

function findLocalImports(source) {
  const imports = [];
  const importPattern = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?["']([^"']+)["']/g;
  let match;

  while ((match = importPattern.exec(source)) !== null) {
    const specifier = match[1];
    if (specifier.startsWith(".")) imports.push(specifier);
  }

  return imports;
}

function resolveImport(filePath) {
  if (extname(filePath)) return filePath;

  const jsPath = `${filePath}.js`;
  statSync(jsPath);
  return jsPath;
}

function relativeToRoot(filePath) {
  return filePath.replace(`${root}\\`, "").replace(`${root}/`, "").replaceAll("\\", "/");
}
