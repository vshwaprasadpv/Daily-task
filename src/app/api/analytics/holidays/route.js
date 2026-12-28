import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getHolidays, saveHolidays } from '@/lib/appDataStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const holidays = await getHolidays();
    return NextResponse.json(holidays);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(userSession.role);
    if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { date } = await req.json();
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'Invalid date format (expected YYYY-MM-DD)' }, { status: 400 });
    }

    const holidays = await getHolidays();
    if (!holidays.includes(date)) {
      holidays.push(date);
      holidays.sort();
      await saveHolidays(holidays);
    }

    return NextResponse.json({ success: true, holidays });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(userSession.role);
    if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { date } = await req.json();
    if (!date) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 });
    }

    let holidays = await getHolidays();
    holidays = holidays.filter(d => d !== date);
    await saveHolidays(holidays);

    return NextResponse.json({ success: true, holidays });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
