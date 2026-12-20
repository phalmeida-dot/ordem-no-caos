import fs from "node:fs";
import path from "node:path";

const RULES = [
  { name: "gmail", regex: /[A-Za-z0-9._%+-]+@gmail\.com/gi },
  { name: "live-com", regex: /[A-Za-z0-9._%+-]+@live\.com/gi },
  { name: "supabase-url", regex: /[a-z0-9]{20}\.supabase\.co/gi },
  { name: "supabase-ref", regex: /@supabase\/supabase-js/gi },
  { name: "lovable-ref", regex: /lovable-tagger|lovableproject\.com|lovable\.app/gi },
  { name: "jwt-token", regex: /\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/g },
  { name: "bitcoin-bech32", regex: /\bbc1[ac-hj-np-z02-9]{11,71}\b/g },
  { name: "lightning", regex: /\b(lnbc[0-9a-z]{20,}|lnurl[0-9a-z]{20,})\b/gi },
  { name: "google-api-key", regex: /\bAIza[0-9A-Za-z_-]{30,}\b/g },
  { name: "btc-image", regex: /btc-onchain|btc-lightning/gi },
];

const IGNORE_DIRS = new Set(["node_modules", ".git", "dist", "android/.gradle", "android/build", "android/app/build"]);
const IGNORE_FILES = new Set(["package-lock.json", "scripts/scan-segredos.mjs"]);

function walk(dir, rel = "") {
  let hits = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (IGNORE_DIRS.has(entry.name) || IGNORE_DIRS.has(nextRel)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      hits = hits.concat(walk(full, nextRel));
    } else if (!IGNORE_FILES.has(nextRel)) {
      const buf = fs.readFileSync(full);
      // Pula binários puros
      if (buf.includes(0)) continue;
      const text = buf.toString("utf8");
      for (const rule of RULES) {
        rule.regex.lastIndex = 0;
        const m = rule.regex.exec(text);
        if (m) {
          hits.push({ file: nextRel, rule: rule.name });
        }
      }
    }
  }
  return hits;
}

const hits = walk(process.cwd());
if (hits.length > 0) {
  for (const h of hits) {
    console.error(`ACHADO [${h.rule}] em ${h.file}`);
  }
  process.exit(1);
}
console.log("OK: 0 achados de segredos ou dados pessoais na árvore.");
