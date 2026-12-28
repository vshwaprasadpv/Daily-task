import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { createDatabaseBackup, listStoredBackups } from '@/lib/backupService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession || !['SUPER_ADMIN', 'ADMIN'].includes(userSession.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const backups = await listStoredBackups();
    return NextResponse.json(backups);
  } catch (err) {
    console.error('[API /api/backups GET] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession || !['SUPER_ADMIN', 'ADMIN'].includes(userSession.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const result = await createDatabaseBackup({ userSession, isAutomated: false });

    return NextResponse.json({
      success: true,
      filename: result.filename,
      size: result.size,
      totalRecords: result.totalRecords
    });
  } catch (err) {
    console.error('[API /api/backups POST] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
