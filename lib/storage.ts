import { env } from 'cloudflare:workers';
import { initial, type State, type Entry } from './model';
function db() {
  const binding = (env as unknown as { DB?: D1Database }).DB;
  if (!binding)
    throw Error('Workspace database is unavailable. Please retry shortly.');
  return binding;
}
export async function readWorkspace(owner: string): Promise<State> {
  const row = await db()
    .prepare('SELECT state FROM workspaces WHERE owner = ?')
    .bind(owner)
    .first<{ state: string }>();
  return row ? JSON.parse(row.state) : structuredClone(initial);
}
export async function writeWorkspace(
  owner: string,
  revision: number,
  change: { action: string; target?: number; start?: string; entry?: Entry },
) {
  const current = await readWorkspace(owner);
  if (current.revision !== revision)
    throw Error(
      'This workspace changed in another session. Refresh before saving.',
    );
  const next = structuredClone(current);
  let message = 'Updated weekly revenue target';
  if (change.action === 'goal') {
    next.target = change.target!;
    next.start = change.start!;
  } else {
    const item = change.entry!;
    const i = next.entries.findIndex((x) => x.id === item.id);
    if (i < 0) next.entries.push(item);
    else next.entries[i] = { ...item, created: next.entries[i].created };
    message = `${i < 0 ? 'Added' : 'Updated'} ${item.kind}: ${item.title}`;
  }
  next.revision++;
  next.activity.unshift({
    id: crypto.randomUUID(),
    text: message,
    time: new Date().toISOString(),
  });
  // D1 batch is transactional. A duplicate revision snapshot aborts the whole batch,
  // preventing stale writes even when two requests read the same revision.
  try {
    await db()
      .batch([
        db()
          .prepare(
            'INSERT INTO workspaces (owner,state,revision) VALUES (?,?,0) ON CONFLICT(owner) DO NOTHING',
          )
          .bind(owner, JSON.stringify(initial)),
        db()
          .prepare(
            'INSERT INTO snapshots (id,owner,revision,state,created) SELECT ?,owner,revision,state,? FROM workspaces WHERE owner=? AND revision=?',
          )
          .bind(crypto.randomUUID(), new Date().toISOString(), owner, revision),
        db()
          .prepare(
            'UPDATE workspaces SET state=?,revision=? WHERE owner=? AND revision=?',
          )
          .bind(JSON.stringify(next), next.revision, owner, revision),
      ])
      .then((results) => {
        if (results[1].meta.changes !== 1 || results[2].meta.changes !== 1)
          throw Error('revision_conflict');
      });
  } catch {
    throw Error(
      'Save could not complete. Refresh the workspace and try again.',
    );
  }
  return next;
}
