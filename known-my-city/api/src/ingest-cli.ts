import { runAll } from './ingest.js'; import { pool } from './db.js';
console.table(await runAll(process.argv[2])); await pool.end();
