import { buildOpenApiSpec } from '../src/shared/docs/openapi.js';

const spec = buildOpenApiSpec();
const paths = Object.keys(spec.paths || {}).sort();

if (paths.length === 0) {
  process.stderr.write('No OpenAPI paths registered\n');
  process.exit(1);
}

process.stdout.write(`Verified ${paths.length} OpenAPI paths in registry:\n`);
for (const p of paths) {
  const methods = Object.keys(spec.paths[p])
    .map((m) => m.toUpperCase())
    .join(', ');
  process.stdout.write(`  ${methods.padEnd(14)} ${p}\n`);
}
