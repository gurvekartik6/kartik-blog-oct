import { app, initializeApp } from './app.js';
import { connectDatabase } from './db.js';
import { env } from './config/env.js';
import { newsletterQueue } from './services/queue.js';
import {startMaintenance} from './services/maintenance.js';
import {startNewsletterScheduler} from './services/newsletter-scheduler.js';

await connectDatabase();
await initializeApp();
const stopMaintenance=startMaintenance();
const stopNewsletterScheduler=startNewsletterScheduler();
const server = app.listen(env.PORT, () => console.log(`API listening on http://localhost:${env.PORT}`));

async function shutdown(signal) {
  stopMaintenance();
  stopNewsletterScheduler();
  console.log(`${signal} received; shutting down`);
  server.close(async () => {
    await newsletterQueue.close().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
