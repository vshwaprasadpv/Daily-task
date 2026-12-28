import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getPerformanceReviews } from '@/lib/appDataStore';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession || !['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userSession.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const timeframe = searchParams.get('timeframe') || 'month';
    const monthParam = searchParams.get('month'); // e.g. "2026-10"
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    let filterStart = new Date(0);
    let filterEnd = new Date(now.getFullYear() + 1, 11, 31, 23, 59, 59, 999);

    const currentQIdx = Math.floor(now.getMonth() / 3);
    const currentQStart = new Date(now.getFullYear(), currentQIdx * 3, 1, 0, 0, 0, 0);
    const currentQEnd = new Date(now.getFullYear(), currentQIdx * 3 + 3, 0, 23, 59, 59, 999);

    let lastQYear = now.getFullYear();
    let lastQMonth = (currentQIdx - 1) * 3;
    if (lastQMonth < 0) {
      lastQMonth = 9;
      lastQYear -= 1;
    }
    const lastQStart = new Date(lastQYear, lastQMonth, 1, 0, 0, 0, 0);
    const lastQEnd = new Date(lastQYear, lastQMonth + 3, 0, 23, 59, 59, 999);

    if (timeframe === 'today') {
      filterStart = startOfToday;
      filterEnd = endOfToday;
    } else if (timeframe === 'week') {
      const dayOfWeek = now.getDay();
      filterStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek, 0, 0, 0, 0);
      filterEnd = endOfToday;
    } else if (timeframe === 'month') {
      if (monthParam) {
        const [my, mm] = monthParam.split('-').map(Number);
        filterStart = new Date(my, mm - 1, 1, 0, 0, 0, 0);
        filterEnd = new Date(my, mm, 0, 23, 59, 59, 999);
      } else {
        filterStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        filterEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      }
    } else if (timeframe === 'quarter' || timeframe === 'current-quarter') {
      filterStart = currentQStart;
      filterEnd = endOfToday;
    } else if (timeframe === 'last-quarter') {
      filterStart = lastQStart;
      filterEnd = lastQEnd;
    } else if (timeframe === 'year') {
      filterStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      filterEnd = endOfToday;
    } else if (timeframe === 'custom' && startDateParam) {
      const [sy, sm, sd] = startDateParam.split('-').map(Number);
      filterStart = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
      if (endDateParam) {
        const [ey, em, ed] = endDateParam.split('-').map(Number);
        filterEnd = new Date(ey, em - 1, ed, 23, 59, 59, 999);
      } else {
        filterEnd = new Date(sy, sm - 1, sd, 23, 59, 59, 999);
      }
    } else if (timeframe === 'all') {
      filterStart = new Date(0);
      filterEnd = new Date(now.getFullYear() + 1, 11, 31, 23, 59, 59, 999);
    }

    // Load performance reviews cache
    let reviewsData = {};
    try {
      reviewsData = await getPerformanceReviews();
    } catch (e) {
      console.warn('Could not read performance reviews:', e?.message);
    }

    // Fetch all active users
    const users = await prisma.user.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        employeeId: true,
        profilePictureUrl: true,
        joiningDate: true
      },
      orderBy: { name: 'asc' }
    });

    // Fetch all logs in date range
    const workLogs = await prisma.workLog.findMany({
      where: {
        date: {
          gte: filterStart,
          lte: filterEnd
        }
      },
      select: {
        userId: true,
        timeSpent: true,
        date: true,
        taskType: true
      }
    });

    // Group logs by user
    const userLogsMap = {};
    workLogs.forEach(log => {
      if (!userLogsMap[log.userId]) {
        userLogsMap[log.userId] = {
          deliverablesCount: 0,
          totalMinutes: 0,
          uniqueDates: new Set(),
          lastDate: null
        };
      }
      userLogsMap[log.userId].deliverablesCount += 1;
      userLogsMap[log.userId].totalMinutes += log.timeSpent;
      const dStr = new Date(log.date).toISOString().slice(0, 10);
      userLogsMap[log.userId].uniqueDates.add(dStr);
      if (!userLogsMap[log.userId].lastDate || new Date(log.date) > new Date(userLogsMap[log.userId].lastDate)) {
        userLogsMap[log.userId].lastDate = log.date;
      }
    });

    // Build employees matrix
    let totalTeamDeliverables = 0;
    let totalTeamMinutes = 0;

    const employees = users.map(u => {
      const uLogs = userLogsMap[u.id] || { deliverablesCount: 0, totalMinutes: 0, uniqueDates: new Set(), lastDate: null };
      const userReview = reviewsData[u.id]?.current || {};
      const globalConfig = reviewsData['_global'] || {};
      const baseMonthlyTarget = Number(userReview.monthlyTarget) || Number(globalConfig.defaultMonthlyTarget) || 25;
      const uMonthTargets = { ...(globalConfig.ecosystemMonthTargets || {}), ...(userReview.monthTargets || {}) };
      
      const activeMonthKey = monthParam || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const monthlyTarget = uMonthTargets[activeMonthKey] !== undefined ? Number(uMonthTargets[activeMonthKey]) : baseMonthlyTarget;

      const isQuarterly = (timeframe === 'quarter' || timeframe === 'current-quarter' || timeframe === 'last-quarter' || timeframe === 'Q1' || timeframe === 'Q2' || timeframe === 'Q3' || timeframe === 'Q4');
      const effectiveTarget = isQuarterly ? monthlyTarget * 3 : (timeframe === 'year' ? monthlyTarget * 12 : monthlyTarget);
      const completedDeliverables = uLogs.deliverablesCount;
      const achievementRate = effectiveTarget > 0 ? Math.round((completedDeliverables / effectiveTarget) * 100) : 100;
      const totalHours = Math.round((uLogs.totalMinutes / 60) * 10) / 10;
      const activeDays = uLogs.uniqueDates.size;
      const avgDailyHours = activeDays > 0 ? Math.round((totalHours / activeDays) * 10) / 10 : 0;

      // Self Ratings
      const ratings = userReview.ratings || { productivity: 5, quality: 5, consistency: 5, targetAchievement: 5 };
      const avgRating = Number(
        (((ratings.productivity || 5) + (ratings.quality || 5) + (ratings.consistency || 5) + (ratings.targetAchievement || 5)) / 4).toFixed(1)
      );

      // Super Admin / Manager / Head Ratings
      const managerRatings = userReview.managerRatings || userReview.adminRatings || null;
      const avgManagerRating = managerRatings ? Number(
        (((managerRatings.productivity || 5) + (managerRatings.quality || 5) + (managerRatings.consistency || 5) + (managerRatings.targetAchievement || 5)) / 4).toFixed(1)
      ) : null;

      const headRatings = userReview.headRatings || null;
      const avgHeadRating = headRatings ? Number(
        (((headRatings.productivity || 5) + (headRatings.quality || 5) + (headRatings.consistency || 5) + (headRatings.targetAchievement || 5)) / 4).toFixed(1)
      ) : null;

      const adminRatings = managerRatings;
      const avgAdminRating = avgManagerRating;

      // Productivity Score (0-100)
      const baseHourScore = avgDailyHours >= 7 ? 50 : (avgDailyHours / 7) * 50;
      const prodScore = Math.min(100, Math.round(baseHourScore + Math.min(50, (achievementRate / 100) * 50)));

      const hasNextQuarterPlan = Boolean(
        userReview.nextQuarterPlan &&
        (userReview.nextQuarterPlan.goals || userReview.nextQuarterPlan.targets || userReview.nextQuarterPlan.priorities || userReview.nextQuarterPlan.improvementPlans)
      );

      totalTeamDeliverables += completedDeliverables;
      totalTeamMinutes += uLogs.totalMinutes;

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department || 'General',
        employeeId: u.employeeId,
        profilePictureUrl: u.profilePictureUrl,
        monthlyTarget,
        completedDeliverables,
        achievementRate,
        totalHours,
        activeDays,
        avgDailyHours,
        productivityScore: prodScore,
        ratings,
        avgRating,
        selfRatingSubmissionCount: Number(userReview.selfRatingSubmissionCount) || 0,
        isSelfRatingLocked: (Number(userReview.selfRatingSubmissionCount) || 0) >= 3,
        managerRatings,
        avgManagerRating,
        managerFeedback: userReview.managerFeedback || userReview.adminFeedback || '',
        managerRatedBy: userReview.managerRatedBy || userReview.adminRatedBy || null,
        managerRatedAt: userReview.managerRatedAt || userReview.adminRatedAt || null,
        headRatings,
        avgHeadRating,
        headFeedback: userReview.headFeedback || '',
        headRatedBy: userReview.headRatedBy || null,
        headRatedAt: userReview.headRatedAt || null,
        adminRatings,
        avgAdminRating,
        adminFeedback: userReview.managerFeedback || userReview.adminFeedback || '',
        adminRatedBy: userReview.managerRatedBy || userReview.adminRatedBy || null,
        adminRatedAt: userReview.managerRatedAt || userReview.adminRatedAt || null,
        hasNextQuarterPlan,
        lastActiveDate: uLogs.lastDate,
        updatedAt: userReview.updatedAt || null
      };
    });

    const totalHoursTeam = Math.round((totalTeamMinutes / 60) * 10) / 10;
    const avgTeamAchievement = employees.length > 0 
      ? Math.round(employees.reduce((acc, curr) => acc + curr.achievementRate, 0) / employees.length)
      : 0;

    return NextResponse.json({
      summary: {
        totalEmployees: employees.length,
        totalDeliverables: totalTeamDeliverables,
        totalHours: totalHoursTeam,
        avgAchievementRate: avgTeamAchievement,
        timeframe
      },
      employees
    });
  } catch (err) {
    console.error('[API /api/analytics/team-summary] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
