import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

export const PHOTO_BYTES = 3 * 1024 * 1024;
const LIMIT = 10;
const WINDOW_MS = 10 * 60 * 1000;

export class RequestError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function adminApp() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (getApps().length) return getApps()[0];
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST && process.env.FIRESTORE_EMULATOR_HOST && projectId?.startsWith('demo-')) {
    return initializeApp({ projectId });
  }
  return initializeApp({ credential: applicationDefault(), projectId });
}

export function simulatedProvider() {
  return process.env.FINANCEWISE_AI_SIMULATED === '1' &&
    Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST && process.env.FIRESTORE_EMULATOR_HOST &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.startsWith('demo-'));
}

export async function authenticate(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer ([^ ]+)$/i)?.[1];
  if (!token) throw new RequestError(401, 'Inicia sesión para usar IA.');
  const app = adminApp();
  const identity = await getAuth(app).verifyIdToken(token).catch(() => null);
  if (!identity) throw new RequestError(401, 'Tu sesión expiró. Inicia sesión de nuevo.');
  return { uid: identity.uid, db: getFirestore(app) };
}

export async function readBody(request: Request, maxBytes: number): Promise<unknown> {
  if (Number(request.headers.get('content-length')) > maxBytes) throw new RequestError(413, 'El archivo supera el tamaño permitido.');
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError(400, 'La solicitud está vacía.');
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      throw new RequestError(413, 'El archivo supera el tamaño permitido.');
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'La solicitud no tiene un formato válido.');
  }
}

export async function reserveRequest({ db, uid }: Awaited<ReturnType<typeof authenticate>>) {
  const now = Date.now();
  const quota = db.collection('cuotasIA').doc(uid);
  return db.runTransaction(async (transaction) => {
    const previous = (await transaction.get(quota)).data();
    const active = previous && now - previous.start < WINDOW_MS;
    const count = active ? previous.count : 0;
    if (count >= LIMIT) throw new RequestError(429, 'Alcanzaste el límite de IA. Intenta de nuevo en unos minutos.');
    transaction.set(quota, { start: active ? previous.start : now, count: count + 1 });
    return count + 1;
  });
}

export function aiErrorResponse(error: unknown) {
  if (error instanceof RequestError) return Response.json({ error: error.message }, { status: error.status });
  return Response.json({ error: 'El servicio de IA no está disponible. Puedes volver a intentarlo.' }, { status: 503 });
}
