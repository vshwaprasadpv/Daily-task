import { NextResponse } from 'next/server';
import { getAuthenticatedUser, verifyPassword } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { restoreDatabaseFromBackup } from '@/lib/backupService';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const backupsDir = path.join(process.cwd(), 'backups');

export async function POST(req, { params }) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession || !['SUPER_ADMIN', 'ADMIN'].includes(userSession.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const verifyPwd = req.headers.get('x-verify-password');
    if (!verifyPwd) {
      return NextResponse.json({ error: 'Password verification required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userSession.id } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const isValid = await verifyPassword(verifyPwd, user.passwordHash);
    if (!isValid) return NextResponse.json({ error: 'Invalid password. Restore denied.' }, { status: 403 });

    const { id } = await params;
    const safeFilename = path.basename(id);

    const dbBackup = await prisma.databaseBackup.findUnique({
      where: { filename: safeFilename },
      select: { zipData: true },
    });

    let result;
    if (dbBackup && dbBackup.zipData) {
      result = await restoreDatabaseFromBackup(Buffer.from(dbBackup.zipData), userSession);
    } else if (!process.env.VERCEL && fs.existsSync(/*turbopackIgnore: true*/ path.join(backupsDir, safeFilename))) {
      result = await restoreDatabaseFromBackup(path.join(backupsDir, safeFilename), userSession);
    } else {
      return NextResponse.json({ error: 'Backup file not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error('[API Restore] Failed:', err);
    return NextResponse.json({ error: `Restore failed: ${err.message}` }, { status: 500 });
  }
}
