import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const firebase = fileURLToPath(new URL('../node_modules/firebase-tools/lib/bin/firebase.js', import.meta.url));
const project = 'demo-financewise';
const env = {
  ...process.env,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: project,
  NEXT_PUBLIC_FIREBASE_API_KEY: 'demo-key',
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: project + '.firebaseapp.com',
  NEXT_PUBLIC_FIREBASE_EMULATORS: '1',
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  FINANCEWISE_AI_SIMULATED: '1',
  FINANCEWISE_AI_FAIL_FIRST: '1',
  FINANCEWISE_NEXT_DIST_DIR: '.next-review',
};
const testing = process.argv.includes('--test');
const result = spawnSync(process.execPath, [
  firebase, 'emulators:exec', '--only', 'auth,firestore', '--project', project,
  testing ? 'npm run review:browser' : 'npm run review:app',
], { env, stdio: 'inherit' });
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
