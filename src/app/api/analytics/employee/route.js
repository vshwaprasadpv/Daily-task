import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getPerformanceReviews, getHolidays } from '@/lib/appDataStore';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const requestedUserId = searchParams.get('userId');
    const targetUserId = requestedUserId || userSession.id;

    // Security: Only allow users to view their own, unless admin/team lead
    if (userSession.id !== targetUserId && !['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userSession.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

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
        filterStart = new Date(Date.UTC(my, mm - 1, 1, 0, 0, 0, 0));
        const lastDay = new Date(Date.UTC(my, mm, 0)).getUTCDate();
        filterEnd = new Date(Date.UTC(my, mm - 1, lastDay, 23, 59, 59, 999));
      } else {
        const my = now.getFullYear();
        const mm = now.getMonth() + 1;
        filterStart = new Date(Date.UTC(my, mm - 1, 1, 0, 0, 0, 0));
        const lastDay = new Date(Date.UTC(my, mm, 0)).getUTCDate();
        filterEnd = new Date(Date.UTC(my, mm - 1, lastDay, 23, 59, 59, 999));
      }
    } else if (timeframe === 'quarter' || timeframe === 'current-quarter' || timeframe === 'Q4') {
      filterStart = currentQStart;
      filterEnd = endOfToday;
    } else if (timeframe === 'last-quarter' || timeframe === 'Q3') {
      filterStart = lastQStart;
      filterEnd = lastQEnd;
    } else if (timeframe === 'Q1') {
      filterStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      filterEnd = new Date(now.getFullYear(), 3, 0, 23, 59, 59, 999);
    } else if (timeframe === 'Q2') {
      filterStart = new Date(now.getFullYear(), 3, 1, 0, 0, 0, 0);
      filterEnd = new Date(now.getFullYear(), 6, 0, 23, 59, 59, 999);
    } else if (timeframe === 'year') {
      filterStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      filterEnd = endOfToday;
    } else if (timeframe === 'custom' && startDateParam) {
      const [sy, sm, sd] = startDateParam.split('-').map(Number);
      filterStart = new Date(Date.UTC(sy, sm - 1, sd, 0, 0, 0, 0));
      if (endDateParam) {
        const [ey, em, ed] = endDateParam.split('-').map(Number);
        filterEnd = new Date(Date.UTC(ey, em - 1, ed, 23, 59, 59, 999));
      } else {
        filterEnd = new Date(Date.UTC(sy, sm - 1, sd, 23, 59, 59, 999));
      }
    } else if (timeframe === 'all') {
      filterStart = new Date(0);
      filterEnd = new Date(now.getFullYear() + 1, 11, 31, 23, 59, 59, 999);
    }

    // Fetch user's data
    const workLogs = await prisma.workLog.findMany({
      where: { userId: targetUserId },
      include: { client: true, project: true },
      orderBy: { date: 'desc' }
    });

    const okrs = await prisma.okr.findMany({
      where: { userId: targetUserId },
      include: { keyResults: true }
    });

    // Compute Metrics based on filterStart & filterEnd
    let tasksToday = 0;
    let tasksThisWeek = 0;
    let tasksThisMonth = 0;
    let totalHours = 0;

    const taskTypeDistribution = {};
    const clientDistribution = {};
    const projectDistribution = {};
    const dailyTimelineMap = {};

    const filteredLogs = workLogs.filter(log => {
      const logDate = new Date(log.date);
      return logDate >= filterStart && logDate <= filterEnd;
    });

    filteredLogs.forEach(log => {
      const logDate = new Date(log.date);
      
      if (logDate >= startOfToday && logDate <= endOfToday) tasksToday++;
      if (logDate >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay(), 0, 0, 0, 0)) tasksThisWeek++;
      if (logDate >= new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)) tasksThisMonth++;
      
      const hours = (log.timeSpent / 60);
      totalHours += hours;

      // Task Type
      const tType = log.taskType || 'Other';
      taskTypeDistribution[tType] = (taskTypeDistribution[tType] || 0) + 1;
      
      // Client
      const cName = log.client?.name || 'Internal/General';
      clientDistribution[cName] = (clientDistribution[cName] || 0) + hours;

      // Project
      if (log.project) {
        const pName = log.project.name;
        projectDistribution[pName] = (projectDistribution[pName] || 0) + hours;
      }

      // Group by date for timeline
      const dateStr = logDate.toISOString().slice(0, 10);
      dailyTimelineMap[dateStr] = (dailyTimelineMap[dateStr] || 0) + hours;
    });

    // Formatting for Recharts
    const taskTypeChart = Object.keys(taskTypeDistribution).map(k => ({ name: k, value: taskTypeDistribution[k] }));
    const clientChart = Object.keys(clientDistribution).map(k => ({ name: k, hours: Math.round(clientDistribution[k] * 10) / 10 }));
    const projectChart = Object.keys(projectDistribution).map(k => ({ name: k, hours: Math.round(projectDistribution[k] * 10) / 10 }));
    
    // Load office holidays list
    const holidays = await getHolidays();

    // Determine Timeline Range (accurately matching filterStart & filterEnd in UTC)
    const dailyTimeline = [];

    const tStartUTC = Date.UTC(filterStart.getUTCFullYear(), filterStart.getUTCMonth(), filterStart.getUTCDate());
    const tEndUTC = Date.UTC(filterEnd.getUTCFullYear(), filterEnd.getUTCMonth(), filterEnd.getUTCDate());

    let loopStartUTC = tStartUTC;
    let daysDiff = Math.max(1, Math.round((tEndUTC - tStartUTC) / (24 * 60 * 60 * 1000)) + 1);

    // If range is longer than 62 days (e.g. year/all), show recent 31 days up to end
    if (daysDiff > 62) {
      loopStartUTC = Math.max(tStartUTC, tEndUTC - 30 * 24 * 60 * 60 * 1000);
      daysDiff = Math.min(31, Math.round((tEndUTC - loopStartUTC) / (24 * 60 * 60 * 1000)) + 1);
    }

    for (let i = 0; i < daysDiff; i++) {
      const d = new Date(loopStartUTC + i * 24 * 60 * 60 * 1000);
      const dateStr = d.toISOString().slice(0, 10);
      
      const dayOfWeek = d.getUTCDay(); // 0 is Sunday, 6 is Saturday
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isHoliday = holidays.includes(dateStr);

      dailyTimeline.push({
        date: dateStr,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        isWeekend,
        isHoliday,
        hours: Math.round((dailyTimelineMap[dateStr] || 0) * 10) / 10
      });
    }

    // Monthly timeline calculation (rolling 12 months)
    const monthlyTimeline = [];
    const monthlyTimelineMap = {};
    workLogs.forEach(log => {
      const logDate = new Date(log.date);
      const yearMonth = `${logDate.getFullYear()}-${String(logDate.getMonth() + 1).padStart(2, '0')}`;
      monthlyTimelineMap[yearMonth] = (monthlyTimelineMap[yearMonth] || 0) + (log.timeSpent / 60);
    });

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      monthlyTimeline.push({
        date: yearMonth,
        label: monthLabel,
        hours: Math.round((monthlyTimelineMap[yearMonth] || 0) * 10) / 10
      });
    }

    // OKR Progress Calculation
    let okrProgress = 0;
    if (okrs.length > 0) {
      let totalCurrent = 0;
      let totalTarget = 0;
      okrs.forEach(okr => {
        if (okr.keyResults && okr.keyResults.length > 0) {
          okr.keyResults.forEach(kr => {
            totalCurrent += (kr.current || 0);
            totalTarget += (kr.target || 1);
          });
        } else if (okr.progress !== undefined) {
          totalCurrent += okr.progress;
          totalTarget += 100;
        }
      });
      okrProgress = totalTarget > 0 ? Math.min(100, Math.round((totalCurrent / totalTarget) * 100)) : 0;
    }

    // Working Days & Productivity Metrics
    const uniqueDays = new Set(filteredLogs.map(l => new Date(l.date).toISOString().slice(0, 10))).size;
    const avgDailyHours = uniqueDays > 0 ? (totalHours / uniqueDays) : 0;

    // Productivity Score (0-100)
    const baseHourScore = avgDailyHours >= 7 ? 50 : (avgDailyHours / 7) * 50;
    const baseOkrScore = (okrProgress / 100) * 50;
    const prodScore = Math.min(100, Math.round(baseHourScore + baseOkrScore));

    // Monthly Target & Achievement Rate
    let monthlyTarget = 25;
    let monthTargets = {};
    let globalConfig = {};
    try {
      const revData = await getPerformanceReviews();
      if (revData) {
        globalConfig = revData['_global'] || {};
        if (globalConfig.defaultMonthlyTarget) {
          monthlyTarget = Number(globalConfig.defaultMonthlyTarget);
        }
        if (globalConfig.ecosystemMonthTargets) {
          monthTargets = { ...globalConfig.ecosystemMonthTargets };
        }
        if (revData[targetUserId]?.current) {
          if (revData[targetUserId].current.monthlyTarget) {
            monthlyTarget = Number(revData[targetUserId].current.monthlyTarget);
          }
          if (revData[targetUserId].current.monthTargets) {
            monthTargets = { ...monthTargets, ...revData[targetUserId].current.monthTargets };
          }
        }
      }
    } catch (e) {}

    const activeMonthKey = monthParam || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const selectedMonthTarget = (monthTargets && monthTargets[activeMonthKey])
      ? Number(monthTargets[activeMonthKey])
      : monthlyTarget;

    // Calculate Current Quarter & Last Quarter performance metrics
    const quarterlyTarget = (monthlyTarget || 25) * 3;
    const isQuarterly = (timeframe === 'quarter' || timeframe === 'current-quarter' || timeframe === 'last-quarter' || timeframe === 'Q1' || timeframe === 'Q2' || timeframe === 'Q3' || timeframe === 'Q4');
    let effectiveTarget = monthlyTarget;
    if (timeframe === 'month') {
      effectiveTarget = selectedMonthTarget;
    } else if (isQuarterly) {
      effectiveTarget = quarterlyTarget;
    } else if (timeframe === 'year') {
      effectiveTarget = monthlyTarget * 12;
    }

    const totalDeliverablesCompleted = filteredLogs.length;
    const targetAchievementRate = effectiveTarget > 0 
      ? Math.round((totalDeliverablesCompleted / effectiveTarget) * 100) 
      : 100;
    const currentQLogs = workLogs.filter(l => {
      const d = new Date(l.date);
      return d >= currentQStart && d <= currentQEnd;
    });
    const lastQLogs = workLogs.filter(l => {
      const d = new Date(l.date);
      return d >= lastQStart && d <= lastQEnd;
    });

    const currentQHours = Math.round((currentQLogs.reduce((acc, l) => acc + l.timeSpent, 0) / 60) * 10) / 10;
    const lastQHours = Math.round((lastQLogs.reduce((acc, l) => acc + l.timeSpent, 0) / 60) * 10) / 10;

    const currentQDeliverables = currentQLogs.length;
    const lastQDeliverables = lastQLogs.length;

    const currentQAchievement = quarterlyTarget > 0 ? Math.round((currentQDeliverables / quarterlyTarget) * 100) : 100;
    const lastQAchievement = quarterlyTarget > 0 ? Math.round((lastQDeliverables / quarterlyTarget) * 100) : 100;

    const currentQDays = new Set(currentQLogs.map(l => new Date(l.date).toISOString().slice(0, 10))).size;
    const lastQDays = new Set(lastQLogs.map(l => new Date(l.date).toISOString().slice(0, 10))).size;

    const currentQMonthsNames = ['Jan - Mar', 'Apr - Jun', 'Jul - Sep', 'Oct - Dec'];
    const currentQNum = currentQIdx + 1;
    const lastQNum = (currentQIdx === 0 ? 4 : currentQIdx);

    const quarterlyComparison = {
      currentQuarter: {
        number: currentQNum,
        year: now.getFullYear(),
        label: `Q${currentQNum} ${now.getFullYear()}`,
        months: `${currentQMonthsNames[currentQIdx]} ${now.getFullYear()}`,
        quarterTarget: quarterlyTarget,
        completedDeliverables: currentQDeliverables,
        achievementRate: currentQAchievement,
        totalHours: currentQHours,
        activeDays: currentQDays,
        status: currentQAchievement >= 100 ? 'Target Exceeded' : currentQAchievement >= 80 ? 'On Track' : 'In Progress'
      },
      lastQuarter: {
        number: lastQNum,
        year: lastQYear,
        label: `Q${lastQNum} ${lastQYear}`,
        months: `${currentQMonthsNames[lastQNum - 1]} ${lastQYear}`,
        quarterTarget: quarterlyTarget,
        completedDeliverables: lastQDeliverables,
        achievementRate: lastQAchievement,
        totalHours: lastQHours,
        activeDays: lastQDays,
        status: lastQAchievement >= 100 ? 'Target Exceeded' : lastQAchievement >= 80 ? 'On Track' : lastQAchievement >= 50 ? 'In Progress' : 'Needs Attention'
      },
      qoq: {
        deliverablesDelta: currentQDeliverables - lastQDeliverables,
        achievementDelta: currentQAchievement - lastQAchievement,
        hoursDelta: Math.round((currentQHours - lastQHours) * 10) / 10
      }
    };

    // Calculate All 4 Quarters for the full year
    const year = now.getFullYear();
    const qMonthsLabels = ['Jan - Mar', 'Apr - Jun', 'Jul - Sep', 'Oct - Dec'];
    const allQuarters = [1, 2, 3, 4].map(qNum => {
      const qStart = new Date(year, (qNum - 1) * 3, 1, 0, 0, 0, 0);
      const qEnd = new Date(year, qNum * 3, 0, 23, 59, 59, 999);
      const qLogs = workLogs.filter(l => {
        const d = new Date(l.date);
        return d >= qStart && d <= qEnd;
      });
      const qDeliverables = qLogs.length;
      const qHours = Math.round((qLogs.reduce((acc, l) => acc + l.timeSpent, 0) / 60) * 10) / 10;
      const qDays = new Set(qLogs.map(l => new Date(l.date).toISOString().slice(0, 10))).size;

      let qTarget = 0;
      for (let m = (qNum - 1) * 3 + 1; m <= qNum * 3; m++) {
        const mKey = `${year}-${String(m).padStart(2, '0')}`;
        qTarget += (monthTargets[mKey] ? Number(monthTargets[mKey]) : monthlyTarget);
      }
      const qAch = qTarget > 0 ? Math.round((qDeliverables / qTarget) * 100) : 100;

      let status = 'Upcoming';
      if (qNum < currentQIdx + 1) {
        status = qAch >= 100 ? 'Target Exceeded' : qAch >= 80 ? 'On Track' : qAch >= 50 ? 'Partially Met' : 'Needs Attention';
      } else if (qNum === currentQIdx + 1) {
        status = qAch >= 100 ? 'Target Exceeded' : qAch >= 80 ? 'On Track' : 'In Progress';
      }

      return {
        quarter: qNum,
        label: `Q${qNum} ${year}`,
        shortLabel: `Q${qNum}`,
        months: `${qMonthsLabels[qNum - 1]} ${year}`,
        target: qTarget,
        completedDeliverables: qDeliverables,
        achievementRate: qAch,
        totalHours: qHours,
        activeDays: qDays,
        isCurrent: qNum === currentQIdx + 1,
        isClosed: qNum < currentQIdx + 1,
        status
      };
    });

    const annualSummary = {
      year,
      totalTarget: allQuarters.reduce((acc, q) => acc + q.target, 0),
      completedDeliverables: allQuarters.reduce((acc, q) => acc + q.completedDeliverables, 0),
      totalHours: Math.round(allQuarters.reduce((acc, q) => acc + q.totalHours, 0) * 10) / 10,
      achievementRate: 0
    };
    annualSummary.achievementRate = annualSummary.totalTarget > 0 
      ? Math.round((annualSummary.completedDeliverables / annualSummary.totalTarget) * 100) 
      : 100;

    // Calculate All 12 Months Breakdown for the current year
    const monthNamesList = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyStats = [];
    for (let m = 1; m <= 12; m++) {
      const mKey = `${year}-${String(m).padStart(2, '0')}`;
      const mStart = new Date(year, m - 1, 1, 0, 0, 0, 0);
      const mEnd = new Date(year, m, 0, 23, 59, 59, 999);
      const mLogs = workLogs.filter(l => {
        const d = new Date(l.date);
        return d >= mStart && d <= mEnd;
      });
      const mDeliv = mLogs.length;
      const mHours = Math.round((mLogs.reduce((acc, l) => acc + l.timeSpent, 0) / 60) * 10) / 10;
      const mDays = new Set(mLogs.map(l => new Date(l.date).toISOString().slice(0, 10))).size;
      const mTarget = monthTargets[mKey] ? Number(monthTargets[mKey]) : monthlyTarget;
      const mAch = mTarget > 0 ? Math.round((mDeliv / mTarget) * 100) : 100;

      monthlyStats.push({
        monthKey: mKey,
        monthIndex: m - 1,
        monthName: monthNamesList[m - 1],
        label: `${monthNamesList[m - 1]} ${year}`,
        target: mTarget,
        completedDeliverables: mDeliv,
        achievementRate: mAch,
        totalHours: mHours,
        activeDays: mDays,
        isCurrent: (m - 1) === now.getMonth()
      });
    }

    return NextResponse.json({
      metrics: {
        tasksToday,
        tasksThisWeek,
        tasksThisMonth,
        totalTasks: filteredLogs.length,
        totalDeliverablesCompleted,
        monthlyTarget: selectedMonthTarget,
        baseMonthlyTarget: monthlyTarget,
        monthTargets,
        effectiveTarget,
        quarterlyTarget,
        isQuarterly,
        targetAchievementRate,
        selectedMonthTarget,
        selectedMonthKey: activeMonthKey,
        totalHours: Math.round(totalHours * 10) / 10,
        avgDailyHours: Math.round(avgDailyHours * 10) / 10,
        workingDays: uniqueDays,
        okrProgress,
        productivityScore: prodScore,
        status: prodScore >= 80 ? 'Excellent' : prodScore >= 50 ? 'Good' : 'Needs Attention'
      },
      charts: {
        taskType: taskTypeChart,
        clientHours: clientChart,
        projectHours: projectChart,
        dailyTimeline,
        monthlyTimeline
      },
      quarterlyComparison,
      allQuarters,
      annualSummary,
      monthlyStats,
      history: filteredLogs.slice(0, 200), // Return up to 200 logs
      allLogs: workLogs.slice(0, 500) // All logs across all months for month-wise history views
    });
  } catch (err) {
    console.error('[API /api/analytics/employee] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
