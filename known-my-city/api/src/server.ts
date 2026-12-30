import { app } from './app.js'; import { runAll } from './ingest.js'; import { migrate } from './migrate.js'; import { recheck } from './youtube.js';
await migrate();
const port = Number(process.env.PORT ?? 4000); app.listen(port, () => console.log('Known My City API on ' + port));
const every = Number(process.env.INGEST_MINUTES ?? 20);
if (every > 0) { let busy = false; setInterval(async () => { if (busy) return; busy = true; try { await runAll(); } catch (e) { console.error(e); } finally { busy = false; } }, every * 60000); }
const videos = () => recheck().catch(e => console.error(e)); void videos(); setInterval(videos, 6 * 36e5);
