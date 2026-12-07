import { createSign } from 'crypto';

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
  private_key_id: string;
};

let account: ServiceAccount | null = null;
let cachedToken: { value: string; expires: number } | null = null;

const serviceAccount = (): ServiceAccount => {
  if (!account) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set');
    account = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
  }
  return account as ServiceAccount;
};

// A self-signed JWT works as a bearer token for Google APIs, so there's no
// token exchange round trip.
const token = () => {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expires > now + 300) return cachedToken.value;

  const sa = serviceAccount();
  const encode = (part: object) =>
    Buffer.from(JSON.stringify(part)).toString('base64url');
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT', kid: sa.private_key_id })}.${encode({
    iss: sa.client_email,
    sub: sa.client_email,
    aud: 'https://firestore.googleapis.com/',
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign('RSA-SHA256')
    .update(unsigned)
    .sign(sa.private_key, 'base64url');

  cachedToken = { value: `${unsigned}.${signature}`, expires: now + 3600 };
  return cachedToken.value;
};

const root = () =>
  `projects/${serviceAccount().project_id}/databases/(default)/documents`;

const docName = (path: string) => `${root()}/${path}`;

export class FirestoreError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

const request = async <T>(method: string, url: string, body?: unknown): Promise<T> => {
  const response = await fetch(`https://firestore.googleapis.com/v1/${url}`, {
    method,
    headers: {
      Authorization: `Bearer ${token()}`,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await response.json()) as any;
  if (!response.ok) {
    throw new FirestoreError(
      response.status,
      json?.error?.status ?? 'UNKNOWN',
      json?.error?.message ?? response.statusText
    );
  }
  return json as T;
};

type Value =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { timestampValue: string }
  | { arrayValue: { values?: Value[] } }
  | { mapValue: { fields?: Record<string, Value> } };

export type Data = { [key: string]: unknown };

const toValue = (value: unknown): Value => {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  return { mapValue: { fields: toFields(value as Data) } };
};

const toFields = (data: Data) => {
  const fields: Record<string, Value> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) fields[key] = toValue(value);
  }
  return fields;
};

const fromValue = (value: Value): unknown => {
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(fromValue);
  if ('mapValue' in value) return fromFields(value.mapValue.fields ?? {});
  return null;
};

const fromFields = (fields: Record<string, Value>): Data => {
  const data: Data = {};
  for (const [key, value] of Object.entries(fields)) data[key] = fromValue(value);
  return data;
};

export const getDoc = async <T = Data>(
  path: string,
  transaction?: string
): Promise<T | null> => {
  try {
    const query = transaction ? `?transaction=${encodeURIComponent(transaction)}` : '';
    const doc = await request<{ fields?: Record<string, Value> }>(
      'GET',
      `${docName(path)}${query}`
    );
    return fromFields(doc.fields ?? {}) as T;
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) return null;
    throw error;
  }
};

export const listDocs = async <T = Data>(collection: string): Promise<(T & { id: string })[]> => {
  const docs: (T & { id: string })[] = [];
  let pageToken = '';
  do {
    const query = new URLSearchParams({ pageSize: '300', ...(pageToken ? { pageToken } : {}) });
    const page = await request<{
      documents?: { name: string; fields?: Record<string, Value> }[];
      nextPageToken?: string;
    }>('GET', `${docName(collection)}?${query}`);
    for (const doc of page.documents ?? []) {
      docs.push({ ...(fromFields(doc.fields ?? {}) as T), id: doc.name.split('/').pop()! });
    }
    pageToken = page.nextPageToken ?? '';
  } while (pageToken);
  return docs;
};

export type Write =
  | { set: string; data: Data }
  | { delete: string }
  | { increment: string; by: Record<string, number> };

const toWrite = (write: Write) => {
  if ('set' in write) {
    return { update: { name: docName(write.set), fields: toFields(write.data) } };
  }
  if ('delete' in write) return { delete: docName(write.delete) };
  return {
    update: { name: docName(write.increment), fields: {} },
    updateMask: { fieldPaths: [] },
    updateTransforms: Object.entries(write.by).map(([fieldPath, by]) => ({
      fieldPath,
      increment: { integerValue: String(by) },
    })),
  };
};

export const commit = (writes: Write[], transaction?: string) =>
  request('POST', `${root()}:commit`, {
    writes: writes.map(toWrite),
    ...(transaction ? { transaction } : {}),
  });

// Runs `fn` in a read-write transaction, retrying when Firestore aborts it
// because of contention.
export const runTransaction = async <T>(
  fn: (tx: {
    get: <D = Data>(path: string) => Promise<D | null>;
  }) => Promise<{ writes: Write[]; result: T }>
): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    const { transaction } = await request<{ transaction: string }>(
      'POST',
      `${root()}:beginTransaction`,
      {}
    );
    try {
      const { writes, result } = await fn({
        get: (path) => getDoc(path, transaction),
      });
      await commit(writes, transaction);
      return result;
    } catch (error) {
      const retry =
        error instanceof FirestoreError && error.code === 'ABORTED' && attempt < 4;
      if (!retry) {
        await request('POST', `${root()}:rollback`, { transaction }).catch(() => {});
        throw error;
      }
    }
  }
};
