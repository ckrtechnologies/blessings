// Builds every domain's theme: <domain>/theme/source/**/*.json → <domain>/theme/css/index.css (scoped) + theme/index.js
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const only = process.argv[2];
const domains = fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'theme/source')) && (!only || d === only));

const readAll = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return readAll(p);
  return e.name.endsWith('.json') && e.name !== 'meta.json' ? [JSON.parse(fs.readFileSync(p, 'utf8'))] : [];
});

const flatten = (obj, prefix = '', out = {}) => {
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('$')) continue;
    const name = prefix ? `${prefix}-${k}` : k;
    if (v && typeof v === 'object' && !('value' in v)) flatten(v, name, out);
    else out[name] = typeof v === 'object' ? v.value : v;
  }
  return out;
};
const ref = (v) => String(v).replace(/\{([a-z0-9-]+)\}/gi, 'var(--$1)');

for (const d of domains) {
  const src = path.join(root, d, 'theme/source');
  const meta = JSON.parse(fs.readFileSync(path.join(src, 'meta.json'), 'utf8'));
  const vars = Object.assign({}, ...readAll(src).map((j) => flatten(j)));
  const body = Object.entries(vars).map(([k, v]) => `  --${k}: ${ref(v)};`).join('\n');
  const css = `/* GENERATED from ${d}/theme/source — do not edit. ${meta.intakeVersion} · ${meta.tokensVersion} */\n[data-domain="${d}"] {\n${body}\n}\n`;
  fs.mkdirSync(path.join(root, d, 'theme/css'), { recursive: true });
  fs.writeFileSync(path.join(root, d, 'theme/css/index.css'), css);
  fs.writeFileSync(path.join(root, d, 'theme/index.js'), `// GENERATED\nexport const meta = ${JSON.stringify(meta)};\nexport const tokens = ${JSON.stringify(vars, null, 2)};\n`);
  console.log(`tokens: ${d} (${Object.keys(vars).length} vars)`);
}
