import { readWorkspace, writeWorkspace } from '@/lib/storage';
import { initial, stages, type Entry } from '@/lib/model';
import { env } from 'cloudflare:workers';
export const dynamic = 'force-dynamic';
function config() {
  const e = env as unknown as Record<string, string>;
  return { url: e.SUPABASE_URL, key: e.SUPABASE_SECRET_KEY };
}
function user(req: Request) {
  return (
    req.headers.get('oai-authenticated-user-id') ||
    (process.env.NODE_ENV === 'development' ? 'local-preview' : null)
  );
}
function response(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
async function rpc(name: string, body: object) {
  const c = config();
  if (!c.url || !c.key)
    throw Error(
      'Supabase connection is being configured. Records will be available once setup is complete.',
    );
  const r = await fetch(`${c.url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: c.key,
      Authorization: `Bearer ${c.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const e = (await r.json().catch(() => ({}))) as { message?: string };
    if (e.message?.includes('revision_conflict'))
      throw Error(
        'This workspace changed in another session. Refresh before saving.',
      );
    throw Error(
      'Database request failed. Please retry or check the connection.',
    );
  }
  return r.json();
}
export async function GET(req: Request) {
  const uid = user(req);
  if (!uid)
    return response(
      { error: 'Sign in to access this private workspace.' },
      401,
    );
  try {
    const state =
      config().url && config().key
        ? (await rpc('mm_read_workspace', { p_owner: uid })) || initial
        : await readWorkspace(uid);
    if (new URL(req.url).searchParams.has('export'))
      return response({
        format: 'magic-mirror-backup-v1',
        exportedAt: new Date().toISOString(),
        state,
      });
    return response({
      state,
      storage: config().url && config().key ? 'Supabase' : 'Hosted database',
    });
  } catch (e) {
    return response({ error: (e as Error).message }, 503);
  }
}
function validDate(s: unknown) {
  return (
    typeof s === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) &&
    new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s
  );
}
export async function POST(req: Request) {
  const uid = user(req);
  if (!uid) return response({ error: 'Sign in to save changes.' }, 401);
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin)
    return response({ error: 'Invalid request origin.' }, 403);
  try {
    const raw = await req.text();
    if (raw.length > 100000)
      return response({ error: 'Record is too large.' }, 413);
    const b = JSON.parse(raw);
    if (!Number.isInteger(b.revision) || b.revision < 0)
      return response({ error: 'Refresh the workspace before saving.' }, 400);
    let payload: {
      action: string;
      target?: number;
      start?: string;
      entry?: Entry;
    };
    if (b.action === 'goal') {
      if (
        !Number.isFinite(b.target) ||
        b.target < 1 ||
        b.target > 100000000 ||
        !validDate(b.start)
      )
        return response({ error: 'Enter a valid target and start date.' }, 400);
      payload = { action: 'goal', target: b.target, start: b.start };
    } else if (b.action === 'save') {
      const x = b.entry as Entry;
      if (
        !x ||
        !stages[x.kind] ||
        !stages[x.kind].includes(x.stage) ||
        typeof x.title !== 'string' ||
        !x.title.trim() ||
        x.title.length > 180 ||
        !Number.isFinite(x.value) ||
        x.value < 0 ||
        x.value > 100000000 ||
        !validDate(x.date)
      )
        return response(
          { error: 'Check the title, status, amount, and date.' },
          400,
        );
      for (const field of ['client', 'platform', 'notes', 'url', 'id'] as const)
        if (
          typeof x[field] !== 'string' ||
          x[field].length > (field === 'notes' ? 20000 : 2000)
        )
          return response({ error: 'Invalid record details.' }, 400);
      if (x.url && !/^https?:\/\//i.test(x.url))
        return response({ error: 'Use an http or https source link.' }, 400);
      payload = {
        action: 'save',
        entry: {
          ...x,
          title: x.title.trim(),
          id: x.id || crypto.randomUUID(),
          created: new Date().toISOString(),
        },
      };
    } else return response({ error: 'Unsupported operation.' }, 400);
    const state =
      config().url && config().key
        ? await rpc('mm_update_workspace', {
            p_owner: uid,
            p_revision: b.revision,
            p_change: payload,
          })
        : await writeWorkspace(uid, b.revision, payload);
    return response({ state });
  } catch (e) {
    return response(
      {
        error:
          e instanceof SyntaxError ? 'Invalid request.' : (e as Error).message,
      },
      409,
    );
  }
}
