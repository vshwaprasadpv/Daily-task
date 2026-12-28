import { NextResponse } from 'next/server';
import { createDatabaseBackup } from '@/lib/backupService';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await createDatabaseBackup({ isAutomated: true });
    return NextResponse.json({
      success: true,
      filename: result.filename,
      size: result.size,
      totalRecords: result.totalRecords,
    });
  } catch (err) {
    console.error('[API /api/cron/backup] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
