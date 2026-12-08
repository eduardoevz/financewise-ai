import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export const PHOTO_BYTES = 3 * 1024 * 1024;
const LIMIT = 10;
const WINDOW_MS = 10 * 60 * 1000;

export class RequestError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function simulatedProvider() {
  return process.env.FINANCEWISE_AI_SIMULATED === '1' &&
    Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST && process.env.FIRESTORE_EMULATOR_HOST &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.startsWith('demo-'));
}

export async function authenticate(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer ([^ ]+)$/i)?.[1];
  if (!token) throw new RequestError(401, 'Inicia sesión para usar IA.');
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'finanzasapp-7f3df';
  const app = getApps()[0] ?? initializeApp({ projectId });
  const identity = await getAuth(app).verifyIdToken(token).catch(() => null);
  if (!identity || !/^[A-Za-z0-9_-]{1,128}$/.test(identity.uid)) {
    throw new RequestError(401, 'Tu sesión expiró. Inicia sesión de nuevo.');
  }

  const emulator = projectId.startsWith('demo-') ? process.env.FIRESTORE_EMULATOR_HOST : undefined;
  const origin = emulator ? 'http://' + emulator : 'https://firestore.googleapis.com';
  const database = 'projects/' + projectId + '/databases/(default)';
  const base = origin + '/v1/' + database + '/documents';
  return { base, database, token, uid: identity.uid };
}

type RequestContext = Awaited<ReturnType<typeof authenticate>>;

interface FirestoreValue {
  integerValue?: string | number;
  doubleValue?: number;
  timestampValue?: string;
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

interface FirestoreDocument {
  updateTime: string;
  fields?: Record<string, FirestoreValue>;
}

async function firestore(context: RequestContext, path: string, body?: unknown) {
  return fetch(context.base + path, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + context.token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  });
}

async function getDocument(context: RequestContext, path: string): Promise<FirestoreDocument | null> {
  const result = await firestore(context, path);
  if (result.status === 404) return null;
  if (result.status === 401) throw new RequestError(401, 'Tu sesión expiró. Inicia sesión de nuevo.');
  if (!result.ok) throw new Error('No se pudo leer el documento en Firestore.');
  return result.json();
}

function decodeStatement(value?: FirestoreValue) {
  const fields = value?.mapValue?.fields;
  if (!fields) return undefined;

  function decodePeriod(period?: FirestoreValue) {
    return Object.fromEntries(Object.entries(period?.mapValue?.fields ?? {}).map(([account, amount]) => [
      account,
      amount.integerValue === undefined ? amount.doubleValue : Number(amount.integerValue),
    ]));
  }

  return {
    periodoActual: decodePeriod(fields.periodoActual),
    periodoAnterior: decodePeriod(fields.periodoAnterior),
  };
}

export async function readReport(context: RequestContext, reportId: string) {
  const document = await getDocument(context, '/usuarios/' + context.uid + '/reportes/' + reportId);
  if (!document) return null;
  const fields = document.fields ?? {};
  const legacy = fields.estadosFinancieros?.mapValue?.fields;
  return {
    balanceSheet: decodeStatement(fields.balanceSheet ?? legacy?.balanceSheet),
    incomeStatement: decodeStatement(fields.incomeStatement ?? legacy?.incomeStatement),
  };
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

export async function reserveRequest(context: RequestContext) {
  const path = '/usuarios/' + context.uid + '/cuotasIA/principal';
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await getDocument(context, path);
    const start = Date.parse(current?.fields?.start?.timestampValue ?? '');
    const active = current && Number.isFinite(start) && Date.now() - start < WINDOW_MS;
    const count = active ? Number(current.fields?.count?.integerValue) : 0;
    if (count >= LIMIT) throw new RequestError(429, 'Alcanzaste el límite de IA. Intenta de nuevo en unos minutos.');

    const response = await firestore(context, ':commit', {
      writes: [{
        update: {
          name: context.database + '/documents' + path,
          fields: { count: { integerValue: String(count + 1) } },
        },
        updateMask: { fieldPaths: ['count'] },
        currentDocument: current ? { updateTime: current.updateTime } : { exists: false },
        ...(!active && { updateTransforms: [{ fieldPath: 'start', setToServerValue: 'REQUEST_TIME' }] }),
      }],
    });
    if (response.ok) return count + 1;
    if (![400, 403, 409, 412].includes(response.status)) break;
  }
  throw new Error('No se pudo reservar la cuota de IA.');
}

export function aiErrorResponse(error: unknown) {
  if (error instanceof RequestError) return Response.json({ error: error.message }, { status: error.status });
  return Response.json({ error: 'El servicio de IA no está disponible. Puedes volver a intentarlo.' }, { status: 503 });
}
