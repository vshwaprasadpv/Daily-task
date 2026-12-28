import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPerformanceReviews, savePerformanceReviews } from '@/lib/appDataStore';

const MONTHS_LIST = [
  { key: '2026-01', short: 'Jan', label: 'January 2026', quarter: 'Q1', monthIndex: 0 },
  { key: '2026-02', short: 'Feb', label: 'February 2026', quarter: 'Q1', monthIndex: 1 },
  { key: '2026-03', short: 'Mar', label: 'March 2026', quarter: 'Q1', monthIndex: 2 },
  { key: '2026-04', short: 'Apr', label: 'April 2026', quarter: 'Q2', monthIndex: 3 },
  { key: '2026-05', short: 'May', label: 'May 2026', quarter: 'Q2', monthIndex: 4 },
  { key: '2026-06', short: 'Jun', label: 'June 2026', quarter: 'Q2', monthIndex: 5 },
  { key: '2026-07', short: 'Jul', label: 'July 2026', quarter: 'Q3', monthIndex: 6 },
  { key: '2026-08', short: 'Aug', label: 'August 2026', quarter: 'Q3', monthIndex: 7 },
  { key: '2026-09', short: 'Sep', label: 'September 2026', quarter: 'Q3', monthIndex: 8 },
  { key: '2026-10', short: 'Oct', label: 'October 2026', quarter: 'Q4', monthIndex: 9 },
  { key: '2026-11', short: 'Nov', label: 'November 2026', quarter: 'Q4', monthIndex: 10 },
  { key: '2026-12', short: 'Dec', label: 'December 2026', quarter: 'Q4', monthIndex: 11 },
];

// GET /api/targets - Returns full targets matrix (all users, all 12 months, ecosystem defaults)
export async function GET(req) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const month = searchParams.get('month');

    const reviewsData = await getPerformanceReviews();
    const globalConfig = reviewsData['_global'] || {
      defaultMonthlyTarget: 25,
      ecosystemMonthTargets: {}
    };

    // If a non-privileged user requests, only return their targets
    const isPrivileged = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userSession.role);
    const targetUserId = (isPrivileged && userId) ? userId : userSession.id;

    // Fetch all active users if privileged, or just the current user
    const users = await prisma.user.findMany({
      where: isPrivileged && !userId ? { status: 'ACTIVE' } : { id: targetUserId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        employeeId: true,
        profilePictureUrl: true
      },
      orderBy: { name: 'asc' }
    });

    const userTargetsMatrix = users.map(u => {
      const uRev = reviewsData[u.id]?.current || {};
      const baseMonthlyTarget = Number(uRev.monthlyTarget) || Number(globalConfig.defaultMonthlyTarget) || 25;
      const uMonthTargets = uRev.monthTargets || {};

      const months = MONTHS_LIST.map(m => {
        const targetVal = uMonthTargets[m.key] !== undefined
          ? Number(uMonthTargets[m.key])
          : (globalConfig.ecosystemMonthTargets?.[m.key] !== undefined
              ? Number(globalConfig.ecosystemMonthTargets[m.key])
              : baseMonthlyTarget);

        const isCustomOverride = uMonthTargets[m.key] !== undefined;

        return {
          monthKey: m.key,
          short: m.short,
          label: m.label,
          quarter: m.quarter,
          target: targetVal,
          isCustomOverride
        };
      });

      const totalAnnualTarget = months.reduce((sum, m) => sum + m.target, 0);

      return {
        user: u,
        baseMonthlyTarget,
        monthTargets: uMonthTargets,
        months,
        totalAnnualTarget
      };
    });

    return NextResponse.json({
      months: MONTHS_LIST,
      globalTargets: {
        defaultMonthlyTarget: Number(globalConfig.defaultMonthlyTarget) || 25,
        ecosystemMonthTargets: globalConfig.ecosystemMonthTargets || {},
        updatedAt: globalConfig.updatedAt || null,
        updatedBy: globalConfig.updatedBy || null
      },
      matrix: userTargetsMatrix,
      userTargets: userTargetsMatrix[0] || null
    });
  } catch (err) {
    console.error('[API /api/targets GET] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/targets - Unified Target Setter (Individual & All Employees, Month-Wise)
export async function POST(req) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const isPrivileged = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userSession.role);
    const body = await req.json();
    const {
      mode = 'individual_month', // 'individual_month' | 'individual_all_months' | 'all_users_month' | 'all_users_global'
      userId,
      month, // e.g. '2026-10'
      target, // number, e.g. 35
      monthTargets, // object { '2026-01': 25, '2026-02': 30, ... }
      defaultMonthlyTarget, // number, e.g. 30
      applyToAll = false
    } = body;

    const targetUserId = userId || userSession.id;

    // Permissions:
    // - Super Admin / Admin / Team Lead: Can set targets for anyone, broadcast to all, set company defaults.
    // - Regular Team Member: Can set their own monthly target.
    if (!isPrivileged) {
      if (applyToAll || mode === 'all_users_month' || mode === 'all_users_global' || defaultMonthlyTarget !== undefined) {
        return NextResponse.json({ error: 'Forbidden. Only Super Admin and Managers can broadcast targets to all employees.' }, { status: 403 });
      }
      if (userId && userId !== userSession.id) {
        return NextResponse.json({ error: 'Forbidden. You can only set your own monthly target.' }, { status: 403 });
      }
    }

    const allReviews = await getPerformanceReviews();
    if (!allReviews['_global']) {
      allReviews['_global'] = {
        defaultMonthlyTarget: 25,
        ecosystemMonthTargets: {}
      };
    }

    const nowIso = new Date().toISOString();
    const updaterLabel = `${userSession.name} (${userSession.role.replace('_', ' ')})`;

    // Fetch all active users
    const allUsers = await prisma.user.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, name: true }
    });

    // ─────────────────────────────────────────────────────────────
    // CASE 1: BROADCAST TO ALL EMPLOYEES FOR A SPECIFIC MONTH
    // ─────────────────────────────────────────────────────────────
    if (applyToAll || mode === 'all_users_month') {
      const targetVal = Number(target);
      if (isNaN(targetVal) || targetVal <= 0) {
        return NextResponse.json({ error: 'Valid target number required' }, { status: 400 });
      }
      if (!month) {
        return NextResponse.json({ error: 'Target month is required (YYYY-MM)' }, { status: 400 });
      }

      // Update global ecosystem default
      allReviews['_global'].ecosystemMonthTargets = allReviews['_global'].ecosystemMonthTargets || {};
      allReviews['_global'].ecosystemMonthTargets[month] = targetVal;
      allReviews['_global'].updatedAt = nowIso;
      allReviews['_global'].updatedBy = updaterLabel;

      // Broadcast update across all users
      allUsers.forEach(u => {
        if (!allReviews[u.id]) allReviews[u.id] = {};
        if (!allReviews[u.id].current) allReviews[u.id].current = { monthlyTarget: 25 };
        
        allReviews[u.id].current.monthTargets = allReviews[u.id].current.monthTargets || {};
        allReviews[u.id].current.monthTargets[month] = targetVal;
        allReviews[u.id].current.updatedAt = nowIso;
      });

      await savePerformanceReviews(allReviews);

      // Log activity
      try {
        await prisma.activity.create({
          data: {
            userId: userSession.id,
            userLabel: userSession.name,
            action: 'SYNC_TARGET_ALL_USERS',
            details: `Set monthly target of ${targetVal} deliverables for ${month} across ALL ${allUsers.length} team members.`
          }
        });
      } catch (e) {}

      return NextResponse.json({
        success: true,
        message: `Successfully set target of ${targetVal} deliverables for ${month} across ALL ${allUsers.length} employees!`,
        month,
        target: targetVal,
        updatedCount: allUsers.length,
        ecosystemMonthTargets: allReviews['_global'].ecosystemMonthTargets
      });
    }

    // ─────────────────────────────────────────────────────────────
    // CASE 2: BROADCAST GLOBAL DEFAULT MONTHLY TARGET TO ALL EMPLOYEES
    // ─────────────────────────────────────────────────────────────
    if (mode === 'all_users_global' || defaultMonthlyTarget !== undefined) {
      const defTarget = Number(defaultMonthlyTarget || target);
      if (isNaN(defTarget) || defTarget <= 0) {
        return NextResponse.json({ error: 'Valid default target number required' }, { status: 400 });
      }

      allReviews['_global'].defaultMonthlyTarget = defTarget;
      allReviews['_global'].updatedAt = nowIso;
      allReviews['_global'].updatedBy = updaterLabel;

      allUsers.forEach(u => {
        if (!allReviews[u.id]) allReviews[u.id] = {};
        if (!allReviews[u.id].current) allReviews[u.id].current = {};
        allReviews[u.id].current.monthlyTarget = defTarget;
        allReviews[u.id].current.updatedAt = nowIso;
      });

      await savePerformanceReviews(allReviews);

      return NextResponse.json({
        success: true,
        message: `Successfully set default monthly target of ${defTarget} deliverables for ALL employees!`,
        defaultMonthlyTarget: defTarget,
        updatedCount: allUsers.length
      });
    }

    // ─────────────────────────────────────────────────────────────
    // CASE 3: INDIVIDUAL EMPLOYEE TARGET SETTING (MONTH-WISE OR ALL MONTHS)
    // ─────────────────────────────────────────────────────────────
    if (!targetUserId) {
      return NextResponse.json({ error: 'targetUserId is required for individual target setting' }, { status: 400 });
    }

    if (!allReviews[targetUserId]) allReviews[targetUserId] = {};
    if (!allReviews[targetUserId].current) allReviews[targetUserId].current = { monthlyTarget: 25 };

    const userCurrent = allReviews[targetUserId].current;
    userCurrent.monthTargets = userCurrent.monthTargets || {};

    if (month && target !== undefined) {
      const targetVal = Number(target);
      if (!isNaN(targetVal) && targetVal > 0) {
        userCurrent.monthTargets[month] = targetVal;
      }
    }

    if (monthTargets && typeof monthTargets === 'object') {
      Object.entries(monthTargets).forEach(([mKey, mVal]) => {
        const num = Number(mVal);
        if (!isNaN(num) && num > 0) {
          userCurrent.monthTargets[mKey] = num;
        }
      });
    }

    userCurrent.updatedAt = nowIso;
    await savePerformanceReviews(allReviews);

    // Activity log
    try {
      await prisma.activity.create({
        data: {
          userId: userSession.id,
          userLabel: userSession.name,
          action: 'UPDATE_EMPLOYEE_TARGET',
          details: `Updated monthly target(s) for user ${targetUserId}.`
        }
      });
    } catch (e) {}

    return NextResponse.json({
      success: true,
      message: 'Employee monthly target updated successfully!',
      userId: targetUserId,
      monthTargets: userCurrent.monthTargets,
      baseMonthlyTarget: userCurrent.monthlyTarget
    });
  } catch (err) {
    console.error('[API /api/targets POST] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
