import pg from 'pg';
pg.types.setTypeParser(1082, v => v);            // keep DATE as YYYY-MM-DD
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const q = async <T = any>(sql: string, args: any[] = []): Promise<T[]> => (await pool.query(sql, args)).rows as T[];
export const one = async <T = any>(sql: string, args: any[] = []): Promise<T | undefined> => (await q<T>(sql, args))[0];
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}
