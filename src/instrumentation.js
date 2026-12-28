/**
 * Next.js Server Instrumentation Hook
 * Executes automatically when the Next.js server runtime boots.
 */
export async function register() {
  // Run in-process node-cron only on long-lived servers (not on Vercel serverless functions)
  if (process.env.NEXT_RUNTIME === 'nodejs' && !process.env.VERCEL) {
    const { startAutoBackupCron } = await import('@/lib/backupService');
    startAutoBackupCron();
  }
}
