import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
export const workspaces = sqliteTable('workspaces', {
  owner: text('owner').primaryKey(),
  state: text('state').notNull(),
  revision: integer('revision').notNull().default(0),
});
export const snapshots = sqliteTable(
  'snapshots',
  {
    id: text('id').primaryKey(),
    owner: text('owner').notNull(),
    revision: integer('revision').notNull(),
    state: text('state').notNull(),
    created: text('created').notNull(),
  },
  (t) => [uniqueIndex('snapshot_owner_revision').on(t.owner, t.revision)],
);
