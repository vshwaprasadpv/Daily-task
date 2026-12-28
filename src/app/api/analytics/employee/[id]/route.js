import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getHolidays } from '@/lib/appDataStore';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;

    // Security: Only allow users to view their own, unless admin/team lead
    if (userSession.id !== id && !['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userSession.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const timeframe = searchParams.get('timeframe') || 'month';
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    let filterStart = new Date(0);
    let filterEnd = new Date(now.getFullYear() + 1, 11, 31, 23, 59, 59, 999);

    if (timeframe === 'today') {
      filterStart = startOfToday;
      filterEnd = endOfToday;
    } else if (timeframe === 'week') {
      const dayOfWeek = now.getDay();
      filterStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek, 0, 0, 0, 0);
      filterEnd = endOfToday;
    } else if (timeframe === 'month') {
      filterStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      filterEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    } else if (timeframe === 'quarter') {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      filterStart = new Date(now.getFullYear(), qMonth, 1, 0, 0, 0, 0);
      filterEnd = endOfToday;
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

    // Fetch user's data
    const workLogs = await prisma.workLog.findMany({
      where: { userId: id },
      include: { client: true, project: true },
      orderBy: { date: 'desc' }
    });

    const okrs = await prisma.okr.findMany({
      where: { userId: id },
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

    // Determine Timeline Range (for custom, use exact selected range; otherwise 30 days)
    const dailyTimeline = [];
    let timelineStart = new Date(now.getTime() - (29 * 24 * 60 * 60 * 1000));
    let timelineEnd = new Date(now);

    if (timeframe === 'custom' && startDateParam) {
      const [sy, sm, sd] = startDateParam.split('-').map(Number);
      timelineStart = new Date(sy, sm - 1, sd);
      if (endDateParam) {
        const [ey, em, ed] = endDateParam.split('-').map(Number);
        timelineEnd = new Date(ey, em - 1, ed);
      } else {
        timelineEnd = new Date(sy, sm - 1, sd);
      }
    } else if (timeframe === 'month') {
      timelineStart = new Date(now.getFullYear(), now.getMonth(), 1);
      timelineEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (timeframe === 'week') {
      timelineStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
      timelineEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + 6);
    } else if (timeframe === 'today') {
      timelineStart = startOfToday;
      timelineEnd = startOfToday;
    }

    // Limit daily points to max 60 days to prevent chart clutter; if range is longer, generate weekly/monthly points
    const msDiff = timelineEnd.getTime() - timelineStart.getTime();
    const daysDiff = Math.max(1, Math.min(60, Math.floor(msDiff / (24 * 60 * 60 * 1000)) + 1));

    for (let i = 0; i < daysDiff; i++) {
      const d = new Date(timelineStart);
      d.setDate(timelineStart.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      
      const dayOfWeek = d.getDay(); // 0 is Sunday, 6 is Saturday
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isHoliday = holidays.includes(dateStr);

      dailyTimeline.push({
        date: dateStr,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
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

    return NextResponse.json({
      metrics: {
        tasksToday,
        tasksThisWeek,
        tasksThisMonth,
        totalTasks: filteredLogs.length,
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
      history: filteredLogs.slice(0, 100) // Return up to 100 logs
    });
  } catch (err) {
    console.error('[API /api/analytics/employee] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
