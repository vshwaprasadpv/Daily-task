import prisma from './prisma.js';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { PassThrough } from 'stream';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { ZipArchive } = require('archiver');
const cron = require('node-cron');
const extract = require('extract-zip').default || require('extract-zip');

const backupsDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'backups')
  : path.join(process.cwd(), 'backups');

/**
 * Lists backups stored in PostgreSQL (and local backups/ directory when running locally).
 */
export async function listStoredBackups() {
  const byFilename = new Map();

  try {
    const dbBackups = await prisma.databaseBackup.findMany({
      select: {
        id: true,
        filename: true,
        isAutomated: true,
        size: true,
        totalRecords: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    for (const b of dbBackups) {
      byFilename.set(b.filename, {
        id: b.filename,
        filename: b.filename,
        isAutomated: b.isAutomated,
        createdAt: b.createdAt,
        size: b.size,
        totalRecords: b.totalRecords,
      });
    }
  } catch (err) {
    console.warn('[BackupService] Could not query DatabaseBackup table:', err?.message);
  }

  if (!process.env.VERCEL) {
    try {
      if (fs.existsSync(backupsDir)) {
        for (const file of fs.readdirSync(backupsDir).filter(f => f.endsWith('.zip'))) {
          if (!byFilename.has(file)) {
            const stats = fs.statSync(path.join(backupsDir, file));
            byFilename.set(file, {
              id: file,
              filename: file,
              isAutomated: file.includes('-hourly') || file.includes('-auto'),
              createdAt: stats.mtime,
              size: stats.size,
            });
          }
        }
      }
    } catch (err) {
      console.warn('[BackupService] Local backup scan skipped:', err?.message);
    }
  }

  return Array.from(byFilename.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Creates a full database backup archive (JSON dump of all 16 Prisma models + SQLite dev.db if present)
 */
export async function createDatabaseBackup({ userSession = null, isAutomated = false } = {}) {
  try {
    console.log(`[BackupService] Starting ${isAutomated ? 'Automated' : 'Manual'} database backup...`);

    // Fetch all data across all tables
    const [
      users,
      clients,
      projects,
      workLogs,
      okrs,
      okrUpdates,
      keyResults,
      activities,
      notifications,
      passwords,
      passwordRoleAccess,
      passwordUserAccess,
      passwordLogs,
      assets,
      assetCheckouts,
      assetMaintenances
    ] = await Promise.all([
      prisma.user.findMany().catch(() => []),
      prisma.client.findMany().catch(() => []),
      prisma.project.findMany().catch(() => []),
      prisma.workLog.findMany().catch(() => []),
      prisma.okr.findMany().catch(() => []),
      prisma.okrUpdate.findMany().catch(() => []),
      prisma.keyResult.findMany().catch(() => []),
      prisma.activity.findMany().catch(() => []),
      prisma.notification.findMany().catch(() => []),
      prisma.passwordRecord.findMany().catch(() => []),
      prisma.passwordRoleAccess.findMany().catch(() => []),
      prisma.passwordUserAccess.findMany().catch(() => []),
      prisma.passwordLog.findMany().catch(() => []),
      prisma.asset.findMany().catch(() => []),
      prisma.assetCheckout.findMany().catch(() => []),
      prisma.assetMaintenance.findMany().catch(() => [])
    ]);

    const recordCounts = {
      users: users.length,
      clients: clients.length,
      projects: projects.length,
      workLogs: workLogs.length,
      okrs: okrs.length,
      okrUpdates: okrUpdates.length,
      keyResults: keyResults.length,
      activities: activities.length,
      notifications: notifications.length,
      passwords: passwords.length,
      passwordRoleAccess: passwordRoleAccess.length,
      passwordUserAccess: passwordUserAccess.length,
      passwordLogs: passwordLogs.length,
      assets: assets.length,
      assetCheckouts: assetCheckouts.length,
      assetMaintenances: assetMaintenances.length
    };

    const totalRecords = Object.values(recordCounts).reduce((a, b) => a + b, 0);

    const exportPayload = {
      metadata: {
        version: '2.0',
        exportedAt: new Date().toISOString(),
        isAutomated,
        databaseProvider: process.env.DATABASE_URL?.startsWith('postgres') ? 'postgresql' : 'sqlite',
        totalRecords,
        recordCounts
      },
      data: {
        users,
        clients,
        projects,
        workLogs,
        okrs,
        okrUpdates,
        keyResults,
        activities,
        notifications,
        passwords,
        passwordRoleAccess,
        passwordUserAccess,
        passwordLogs,
        assets,
        assetCheckouts,
        assetMaintenances
      }
    };

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFilename = isAutomated
      ? `backup-${timestamp}-hourly.zip`
      : `backup-${timestamp}.zip`;

    // Build zip archive in memory so it works on read-only serverless filesystems
    const zipBuffer = await new Promise((resolve, reject) => {
      const stream = new PassThrough();
      const chunks = [];
      stream.on('data', chunk => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);

      const archive = new ZipArchive({ zlib: { level: 9 } });
      archive.on('error', reject);
      archive.pipe(stream);

      archive.append(JSON.stringify(exportPayload, null, 2), { name: 'database_export.json' });

      const dbPath = path.join(process.cwd(), 'prisma', 'dev.db');
      if (fs.existsSync(dbPath)) {
        archive.file(dbPath, { name: 'dev.db' });
      }

      archive.finalize();
    });

    const createdRecord = await prisma.databaseBackup.create({
      data: {
        filename: backupFilename,
        isAutomated,
        size: zipBuffer.length,
        totalRecords,
        zipData: zipBuffer,
      },
    });

    // Retain at most the 25 most recent automated backups in PostgreSQL
    if (isAutomated) {
      try {
        const oldAuto = await prisma.databaseBackup.findMany({
          where: { isAutomated: true },
          select: { id: true },
          orderBy: { createdAt: 'desc' },
          skip: 25,
        });
        if (oldAuto.length > 0) {
          await prisma.databaseBackup.deleteMany({
            where: { id: { in: oldAuto.map(r => r.id) } },
          });
        }
      } catch (pruneErr) {
        console.warn('[BackupService] Could not prune older backups:', pruneErr?.message);
      }
    }

    // Best-effort local disk mirror outside Vercel
    if (!process.env.VERCEL) {
      try {
        if (!fs.existsSync(backupsDir)) {
          fs.mkdirSync(backupsDir, { recursive: true });
        }
        fs.writeFileSync(path.join(backupsDir, backupFilename), zipBuffer);
      } catch (diskErr) {
        console.warn('[BackupService] Local mirror skipped:', diskErr?.message);
      }
    }

    console.log(`[BackupService] ✅ Backup created: ${backupFilename} (${(zipBuffer.length / 1024).toFixed(1)} KB, ${totalRecords} records)`);

    // Log the backup activity
    try {
      await prisma.activity.create({
        data: {
          userId: userSession?.id || null,
          userLabel: userSession?.name || 'Automated Backup Scheduler',
          action: isAutomated ? 'AUTO_BACKUP_1H' : 'CREATE_BACKUP',
          details: `${isAutomated ? 'Automated' : 'Manual'} database backup saved: ${backupFilename} (${totalRecords} records)`
        }
      });
    } catch (actErr) {
      console.warn('[BackupService] Could not log activity record:', actErr?.message);
    }

    return {
      success: true,
      filename: backupFilename,
      size: zipBuffer.length,
      totalRecords,
      recordCounts,
      createdAt: createdRecord.createdAt
    };
  } catch (err) {
    console.error('[BackupService] ❌ Backup failed:', err);
    throw err;
  }
}

/**
 * Restores a database backup from a zip file path or Buffer
 */
export async function restoreDatabaseFromBackup(source, userSession) {
  const workDir = path.join(os.tmpdir(), `backup-restore-${Date.now()}`);
  const tempExtractDir = path.join(workDir, 'extracted');
  let filePath = typeof source === 'string' ? source : null;

  try {
    if (!fs.existsSync(tempExtractDir)) {
      fs.mkdirSync(tempExtractDir, { recursive: true });
    }

    if (Buffer.isBuffer(source)) {
      filePath = path.join(workDir, 'archive.zip');
      fs.writeFileSync(filePath, source);
    }

    if (!filePath || !fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
      throw new Error('Backup file does not exist');
    }

    // Extract archive
    await extract(filePath, { dir: tempExtractDir });

    const jsonExportPath = path.join(tempExtractDir, 'database_export.json');
    const legacyDbPath = path.join(tempExtractDir, 'dev.db');

    let restoredRecordsCount = 0;

    if (fs.existsSync(/*turbopackIgnore: true*/ jsonExportPath)) {
      // 1. JSON Data Restoration (Postgres & SQLite compatible)
      console.log('[BackupService] Found database_export.json in archive. Restoring via Prisma...');
      const fileRaw = fs.readFileSync(/*turbopackIgnore: true*/ jsonExportPath, 'utf8');
      const backupData = JSON.parse(fileRaw);
      const data = backupData.data || backupData;

      // 1. Users
      if (Array.isArray(data.users)) {
        for (const u of data.users) {
          const { workLogs, okrs, activities, notifications, createdPasswords, passwordAccess, passwordLogs, assetCheckouts, ...userData } = u;
          await prisma.user.upsert({
            where: { id: u.id },
            update: userData,
            create: userData
          });
          restoredRecordsCount++;
        }
      }

      // 2. Clients
      if (Array.isArray(data.clients)) {
        for (const c of data.clients) {
          const { projects, workLogs, passwordRecords, ...clientData } = c;
          await prisma.client.upsert({
            where: { id: c.id },
            update: clientData,
            create: clientData
          });
          restoredRecordsCount++;
        }
      }

      // 3. Projects
      if (Array.isArray(data.projects)) {
        for (const p of data.projects) {
          const { client, workLogs, ...projectData } = p;
          await prisma.project.upsert({
            where: { id: p.id },
            update: projectData,
            create: projectData
          });
          restoredRecordsCount++;
        }
      }

      // 4. WorkLogs
      if (Array.isArray(data.workLogs)) {
        for (const w of data.workLogs) {
          const { user, client, project, ...workLogData } = w;
          await prisma.workLog.upsert({
            where: { id: w.id },
            update: workLogData,
            create: workLogData
          });
          restoredRecordsCount++;
        }
      }

      // 5. OKRs
      if (Array.isArray(data.okrs)) {
        for (const o of data.okrs) {
          const { user, keyResults, updates, ...okrData } = o;
          await prisma.okr.upsert({
            where: { id: o.id },
            update: okrData,
            create: okrData
          });
          restoredRecordsCount++;
        }
      }

      // 6. KeyResults
      if (Array.isArray(data.keyResults)) {
        for (const kr of data.keyResults) {
          const { okr, ...krData } = kr;
          await prisma.keyResult.upsert({
            where: { id: kr.id },
            update: krData,
            create: krData
          });
          restoredRecordsCount++;
        }
      }

      // 7. OKR Updates
      if (Array.isArray(data.okrUpdates)) {
        for (const up of data.okrUpdates) {
          const { okr, ...upData } = up;
          await prisma.okrUpdate.upsert({
            where: { id: up.id },
            update: upData,
            create: upData
          });
          restoredRecordsCount++;
        }
      }

      // 8. Passwords
      if (Array.isArray(data.passwords || data.passwordRecords)) {
        const pwList = data.passwords || data.passwordRecords;
        for (const pw of pwList) {
          const { client, createdBy, roleAccess, userAccess, logs, ...pwData } = pw;
          await prisma.passwordRecord.upsert({
            where: { id: pw.id },
            update: pwData,
            create: pwData
          });
          restoredRecordsCount++;
        }
      }

      // 9. Password Role Access
      if (Array.isArray(data.passwordRoleAccess)) {
        for (const ra of data.passwordRoleAccess) {
          const { password, ...raData } = ra;
          await prisma.passwordRoleAccess.upsert({
            where: { id: ra.id },
            update: raData,
            create: raData
          });
          restoredRecordsCount++;
        }
      }

      // 10. Password User Access
      if (Array.isArray(data.passwordUserAccess)) {
        for (const ua of data.passwordUserAccess) {
          const { password, user, ...uaData } = ua;
          await prisma.passwordUserAccess.upsert({
            where: { id: ua.id },
            update: uaData,
            create: uaData
          });
          restoredRecordsCount++;
        }
      }

      // 11. Password Logs
      if (Array.isArray(data.passwordLogs)) {
        for (const pl of data.passwordLogs) {
          const { password, user, ...plData } = pl;
          await prisma.passwordLog.upsert({
            where: { id: pl.id },
            update: plData,
            create: plData
          });
          restoredRecordsCount++;
        }
      }

      // 12. Assets
      if (Array.isArray(data.assets)) {
        for (const a of data.assets) {
          const { checkouts, maintenances, ...assetData } = a;
          await prisma.asset.upsert({
            where: { id: a.id },
            update: assetData,
            create: assetData
          });
          restoredRecordsCount++;
        }
      }

      // 13. Asset Checkouts
      if (Array.isArray(data.assetCheckouts)) {
        for (const co of data.assetCheckouts) {
          const { asset, user, ...coData } = co;
          await prisma.assetCheckout.upsert({
            where: { id: co.id },
            update: coData,
            create: coData
          });
          restoredRecordsCount++;
        }
      }

      // 14. Asset Maintenances
      if (Array.isArray(data.assetMaintenances)) {
        for (const m of data.assetMaintenances) {
          const { asset, ...mData } = m;
          await prisma.assetMaintenance.upsert({
            where: { id: m.id },
            update: mData,
            create: mData
          });
          restoredRecordsCount++;
        }
      }

      // 15. Activities
      if (Array.isArray(data.activities)) {
        for (const act of data.activities) {
          const { user, ...actData } = act;
          await prisma.activity.upsert({
            where: { id: act.id },
            update: actData,
            create: actData
          });
          restoredRecordsCount++;
        }
      }

      // 16. Notifications
      if (Array.isArray(data.notifications)) {
        for (const n of data.notifications) {
          const { user, ...nData } = n;
          await prisma.notification.upsert({
            where: { id: n.id },
            update: nData,
            create: nData
          });
          restoredRecordsCount++;
        }
      }
    } else if (fs.existsSync(legacyDbPath)) {
      // 2. Legacy SQLite dev.db restoration fallback
      console.log('[BackupService] Restoring legacy SQLite dev.db file...');
      const targetDir = path.join(process.cwd(), 'prisma');
      const targetDb = path.join(targetDir, 'dev.db');
      
      await prisma.$disconnect();
      fs.copyFileSync(legacyDbPath, targetDb);
      restoredRecordsCount = 1;
    } else {
      throw new Error('Invalid backup archive: missing database_export.json or dev.db');
    }

    // Log the restore event
    try {
      await prisma.activity.create({
        data: {
          userId: userSession?.id || null,
          userLabel: userSession?.name || 'Administrator',
          action: 'RESTORE_BACKUP',
          details: `Restored database backup (${restoredRecordsCount} records processed)`
        }
      });
    } catch (e) {
      console.warn('[BackupService] Activity logging error:', e?.message);
    }

    return {
      success: true,
      recordsProcessed: restoredRecordsCount
    };
  } finally {
    // Cleanup temporary extraction folder
    try {
      if (fs.existsSync(workDir)) {
        fs.rmSync(workDir, { recursive: true, force: true });
      }
    } catch (err) {
      console.warn('[BackupService] Could not clean up temp folder:', err?.message);
    }
  }
}

/**
 * Initializes and starts the automated 1-hour recurring database backup cron job
 */
export function startAutoBackupCron() {
  if (globalThis.__autoBackupCronStarted) {
    console.log('[Auto-Backup] Cron scheduler already active.');
    return;
  }

  globalThis.__autoBackupCronStarted = true;
  console.log('[Auto-Backup] ⏱️ Initializing Automated 1-Hour Database Backup Cron Scheduler...');

  // Schedule cron to run at the start of every hour ('0 * * * *')
  cron.schedule('0 * * * *', async () => {
    console.log(`[Auto-Backup] ⏰ Triggering hourly automated database backup (${new Date().toLocaleString('en-IN')})...`);
    try {
      await createDatabaseBackup({ isAutomated: true });
    } catch (err) {
      console.error('[Auto-Backup] ❌ Scheduled hourly backup failed:', err);
    }
  });

  // Also verify if there's a recent backup on server startup; if not, take one after 10 seconds
  setTimeout(async () => {
    try {
      if (!fs.existsSync(backupsDir)) {
        fs.mkdirSync(backupsDir, { recursive: true });
      }
      const files = fs.readdirSync(backupsDir).filter(f => f.endsWith('.zip'));
      let needsInitialBackup = false;

      if (files.length === 0) {
        needsInitialBackup = true;
      } else {
        const stats = files.map(f => fs.statSync(path.join(backupsDir, f)));
        const mostRecent = Math.max(...stats.map(s => s.mtime.getTime()));
        const oneHourAgo = Date.now() - (60 * 60 * 1000);
        if (mostRecent < oneHourAgo) {
          needsInitialBackup = true;
        }
      }

      if (needsInitialBackup) {
        console.log('[Auto-Backup] No backup detected in the last 1 hour. Creating initial baseline backup...');
        await createDatabaseBackup({ isAutomated: true });
      }
    } catch (initErr) {
      console.warn('[Auto-Backup] Baseline check error:', initErr?.message);
    }
  }, 10000);

  console.log('[Auto-Backup] 🚀 Automated 1-Hour Database Backup System is ACTIVE.');
}
