import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Converter from 'openapi-to-postmanv2';
import { buildOpenApiSpec } from '../src/shared/docs/openapi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.resolve(__dirname, '../docs');
const postmanDir = path.join(docsDir, 'postman');

function convertToPostman(openapiSpec) {
  return new Promise((resolve, reject) => {
    Converter.convert(
      { type: 'json', data: openapiSpec },
      { folderStrategy: 'Tags', requestParametersResolution: 'Example' },
      (err, result) => {
        if (err || !result?.result) {
          return reject(err || new Error(result?.reason || 'Conversion failed'));
        }
        return resolve(result.output[0].data);
      }
    );
  });
}

async function run() {
  const spec = buildOpenApiSpec();
  await fs.mkdir(postmanDir, { recursive: true });
  await fs.writeFile(path.join(docsDir, 'openapi.json'), JSON.stringify(spec, null, 2));

  const collection = await convertToPostman(spec);
  collection.auth = {
    type: 'bearer',
    bearer: [{ key: 'token', value: '{{accessToken}}', type: 'string' }],
  };

  await fs.writeFile(path.join(postmanDir, 'blessings.postman_collection.json'), JSON.stringify(collection, null, 2));

  const localEnv = {
    name: 'Blessings Local',
    values: [
      { key: 'baseUrl', value: 'http://127.0.0.1:4000/api/v1', enabled: true },
      { key: 'accessToken', value: '', enabled: true },
    ],
  };
  const prodEnv = {
    name: 'Blessings Production',
    values: [
      { key: 'baseUrl', value: 'https://blessings.ckrtechnologies.in/api/v1', enabled: true },
      { key: 'accessToken', value: '', enabled: true },
    ],
  };

  await fs.writeFile(
    path.join(postmanDir, 'blessings.local.postman_environment.json'),
    JSON.stringify(localEnv, null, 2)
  );
  await fs.writeFile(
    path.join(postmanDir, 'blessings.production.postman_environment.json'),
    JSON.stringify(prodEnv, null, 2)
  );

  process.stdout.write(
    `Exported OpenAPI (${Object.keys(spec.paths).length} paths) & Postman collection to backend/docs/postman/\n`
  );
}

run();
