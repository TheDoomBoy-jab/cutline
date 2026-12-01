import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';

export function openJobs(path) {
  const lock = path === ':memory:' ? null : new DatabaseSync(path + '.lock');
  try {lock?.exec('BEGIN EXCLUSIVE');}
  catch (error) {lock?.close(); throw Error('This report directory is already in use.', {cause:error});}
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS catalog (name TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY, fingerprint TEXT UNIQUE NOT NULL, name TEXT NOT NULL, bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'queued', dispatched INTEGER NOT NULL DEFAULT 0,
      result TEXT, error TEXT
    );`);
  db.prepare("INSERT OR IGNORE INTO catalog VALUES ('instance', ?)").run(randomUUID());
  const instanceId = db.prepare("SELECT value FROM catalog WHERE name = 'instance'").get().value;
  const get = db.prepare('SELECT rowid AS seq, * FROM jobs WHERE id = ?');
  const byHash = db.prepare('SELECT rowid AS seq, * FROM jobs WHERE fingerprint = ?');
  const add = db.prepare('INSERT INTO jobs (id, fingerprint, name, bytes, created_at) VALUES (?, ?, ?, ?, ?)');
  const count = db.prepare("SELECT count(*) AS count FROM jobs WHERE state = 'queued'");
  const pending = db.prepare("SELECT id FROM jobs WHERE state = 'queued' AND dispatched = 0 ORDER BY rowid LIMIT 50");
  const sent = db.prepare('UPDATE jobs SET dispatched = 1 WHERE id = ?');
  const finish = db.prepare("UPDATE jobs SET state = ?, result = ?, error = ? WHERE id = ? AND state = 'queued'");
  const list = db.prepare('SELECT rowid AS seq, id, name, bytes, state, created_at, error FROM jobs WHERE rowid < ? ORDER BY rowid DESC LIMIT ?');
  return {
    instanceId,
    get: id => get.get(id),
    count: () => count.get().count,
    add(job) {
      const existing = byHash.get(job.fingerprint);
      if (existing) return {entry: existing, duplicate: true};
      add.run(job.id, job.fingerprint, job.name, job.bytes, job.createdAt);
      return {entry: get.get(job.id), duplicate: false};
    },
    pending: () => pending.all(),
    redispatchOnStartup: () => db.exec("UPDATE jobs SET dispatched = 0 WHERE state = 'queued'"),
    sent: id => sent.run(id),
    finish: (id, result, error) => finish.run(result ? 'done' : 'failed', result ? JSON.stringify(result) : null, error, id),
    list: (before, limit) => list.all(before, limit),
    close() {db.close(); lock?.close();},
  };
}
