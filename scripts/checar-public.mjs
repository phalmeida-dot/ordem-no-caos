import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const publicDir = path.resolve("public");
const listaPath = path.join(publicDir, "LISTA.txt");

if (!fs.existsSync(listaPath)) {
  console.error("public/LISTA.txt não encontrado.");
  process.exit(1);
}

const expected = new Map();
for (const line of fs.readFileSync(listaPath, "utf8").split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  const [hash, ...rest] = trimmed.split(/\s+/);
  expected.set(rest.join(" "), hash);
}

function walk(dir, rel = "") {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out = out.concat(walk(full, nextRel));
    else if (nextRel !== "LISTA.txt") out.push(nextRel);
  }
  return out;
}

const actualFiles = walk(publicDir).sort();
let errors = 0;

for (const file of actualFiles) {
  if (!expected.has(file)) {
    console.error(`ERRO: arquivo não autorizado em public/: ${file}`);
    errors++;
    continue;
  }
  const sha = crypto.createHash("sha256").update(fs.readFileSync(path.join(publicDir, file))).digest("hex");
  if (sha !== expected.get(file)) {
    console.error(`ERRO: SHA-256 divergente em public/${file}`);
    errors++;
  }
}

for (const file of expected.keys()) {
  if (!actualFiles.includes(file)) {
    console.error(`ERRO: arquivo listado em public/LISTA.txt ausente: ${file}`);
    errors++;
  }
}

if (errors > 0) {
  process.exit(1);
}
console.log(`OK: ${actualFiles.length} arquivos em public/ conferidos com SHA-256.`);
