import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getPerformanceReviews, savePerformanceReviews } from '@/lib/appDataStore';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const requestedUserId = searchParams.get('userId');
    const targetUserId = requestedUserId || userSession.id;
    const period = searchParams.get('period') || 'current';

    // Security: Only allow users to view their own, unless admin/team lead
    if (userSession.id !== targetUserId && !['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userSession.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const allReviews = await getPerformanceReviews();
    const userReviews = allReviews[targetUserId] || {};
    const existing = userReviews[period] || {};

    const selfRatingSubmissionCount = Number(existing.selfRatingSubmissionCount) || 0;
    const isSelfRatingLocked = selfRatingSubmissionCount >= 3;

    const globalConfig = allReviews['_global'] || {};
    const effectiveMonthlyTarget = existing.monthlyTarget ?? (globalConfig.defaultMonthlyTarget ?? 25);
    const combinedMonthTargets = { ...(globalConfig.ecosystemMonthTargets || {}), ...(existing.monthTargets || {}) };

    const review = {
      monthlyTarget: effectiveMonthlyTarget,
      monthTargets: combinedMonthTargets,
      ratings: existing.ratings || {
        productivity: 5,
        quality: 5,
        consistency: 5,
        targetAchievement: 5
      },
      selfReflection: existing.selfReflection || '',
      selfRatedAt: existing.selfRatedAt || null,
      selfRatingSubmissionCount,
      isSelfRatingLocked,
      managerRatings: existing.managerRatings || existing.adminRatings || {
        productivity: 5,
        quality: 5,
        consistency: 5,
        targetAchievement: 5
      },
      managerFeedback: existing.managerFeedback || existing.adminFeedback || '',
      managerRatedBy: existing.managerRatedBy || existing.adminRatedBy || null,
      managerRatedAt: existing.managerRatedAt || existing.adminRatedAt || null,
      headRatings: existing.headRatings || {
        productivity: 5,
        quality: 5,
        consistency: 5,
        targetAchievement: 5
      },
      headFeedback: existing.headFeedback || '',
      headRatedBy: existing.headRatedBy || null,
      headRatedAt: existing.headRatedAt || null,
      adminRatings: existing.managerRatings || existing.adminRatings || {
        productivity: 5,
        quality: 5,
        consistency: 5,
        targetAchievement: 5
      },
      adminFeedback: existing.managerFeedback || existing.adminFeedback || '',
      adminRatedBy: existing.managerRatedBy || existing.adminRatedBy || null,
      adminRatedAt: existing.managerRatedAt || existing.adminRatedAt || null,
      nextQuarterPlan: existing.nextQuarterPlan || {
        goals: '',
        priorities: '',
        targets: '',
        improvementPlans: ''
      },
      updatedAt: existing.updatedAt || null
    };

    return NextResponse.json(review);
  } catch (err) {
    console.error('[API /api/performance-review GET] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const userSession = await getAuthenticatedUser();
    if (!userSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { 
      userId, 
      period = 'current', 
      monthlyTarget, 
      selectedMonth,
      monthTarget,
      monthTargets: incomingMonthTargets,
      ratings, 
      selfReflection, 
      managerRatings,
      managerFeedback,
      headRatings,
      headFeedback,
      adminRatings, 
      adminFeedback, 
      nextQuarterPlan,
      resetSubmissionCount // If Super Admin wants to unlock
    } = body;
    const targetUserId = userId || userSession.id;

    const isPrivileged = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(userSession.role);

    // Security check
    if (userSession.id !== targetUserId && !isPrivileged) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const allReviews = await getPerformanceReviews();
    if (!allReviews[targetUserId]) {
      allReviews[targetUserId] = {};
    }

    const existing = allReviews[targetUserId][period] || {};
    const nowIso = new Date().toISOString();
    let currentSubmissionCount = Number(existing.selfRatingSubmissionCount) || 0;

    // Super Admin reset unlock
    if (isPrivileged && resetSubmissionCount === true) {
      currentSubmissionCount = 0;
    }

    // Super Admin: Broadcast Month Target or Base Target to ALL employees
    if (isPrivileged && (body.applyToAll === true || body.targetAll === true)) {
      const allUsers = await prisma.user.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, name: true }
      });

      if (!allReviews['_global']) {
        allReviews['_global'] = { defaultMonthlyTarget: 25, ecosystemMonthTargets: {} };
      }

      if (selectedMonth && monthTarget !== undefined) {
        const val = Number(monthTarget) || 25;
        allReviews['_global'].ecosystemMonthTargets = allReviews['_global'].ecosystemMonthTargets || {};
        allReviews['_global'].ecosystemMonthTargets[selectedMonth] = val;
        allReviews['_global'].updatedAt = nowIso;
        allReviews['_global'].updatedBy = `${userSession.name} (${userSession.role.replace('_', ' ')})`;

        allUsers.forEach(u => {
          if (!allReviews[u.id]) allReviews[u.id] = {};
          if (!allReviews[u.id][period]) allReviews[u.id][period] = { monthlyTarget: 25 };
          allReviews[u.id][period].monthTargets = allReviews[u.id][period].monthTargets || {};
          allReviews[u.id][period].monthTargets[selectedMonth] = val;
          allReviews[u.id][period].updatedAt = nowIso;
        });
      }

      if (monthlyTarget !== undefined) {
        const val = Number(monthlyTarget) || 25;
        allReviews['_global'].defaultMonthlyTarget = val;
        allReviews['_global'].updatedAt = nowIso;
        allReviews['_global'].updatedBy = `${userSession.name} (${userSession.role.replace('_', ' ')})`;

        allUsers.forEach(u => {
          if (!allReviews[u.id]) allReviews[u.id] = {};
          if (!allReviews[u.id][period]) allReviews[u.id][period] = {};
          allReviews[u.id][period].monthlyTarget = val;
          allReviews[u.id][period].updatedAt = nowIso;
        });
      }

      await savePerformanceReviews(allReviews);
      return NextResponse.json({ 
        success: true, 
        message: `Updated target across ALL ${allUsers.length} employees!`, 
        review: allReviews[targetUserId]?.[period] || existing 
      });
    }

    // Month targets mapping
    const updatedMonthTargets = { ...(existing.monthTargets || {}) };
    if (selectedMonth && monthTarget !== undefined) {
      updatedMonthTargets[selectedMonth] = Number(monthTarget) || 25;
    }
    if (incomingMonthTargets && typeof incomingMonthTargets === 'object') {
      Object.assign(updatedMonthTargets, incomingMonthTargets);
    }

    // Prepare updated record
    const updatedReview = {
      ...existing,
      monthlyTarget: monthlyTarget !== undefined ? (Number(monthlyTarget) || 25) : (existing.monthlyTarget ?? 25),
      monthTargets: updatedMonthTargets,
      selfRatingSubmissionCount: currentSubmissionCount,
      updatedAt: nowIso
    };

    // Update Employee Self-Ratings with MAX 3 SAVES ENFORCEMENT
    if (ratings !== undefined || selfReflection !== undefined) {
      if (!isPrivileged && currentSubmissionCount >= 3) {
        return NextResponse.json({ 
          error: 'Rate Lock: Self-Rating has reached the maximum limit of 3 saves and is now locked.' 
        }, { status: 403 });
      }

      if (ratings !== undefined) {
        updatedReview.ratings = {
          productivity: Number(ratings?.productivity) || 5,
          quality: Number(ratings?.quality) || 5,
          consistency: Number(ratings?.consistency) || 5,
          targetAchievement: Number(ratings?.targetAchievement) || 5
        };
      }
      if (selfReflection !== undefined) {
        updatedReview.selfReflection = selfReflection;
      }
      updatedReview.selfRatedAt = nowIso;

      if (!isPrivileged) {
        updatedReview.selfRatingSubmissionCount = currentSubmissionCount + 1;
      }
    }

    // Update Manager Ratings (only if user has privileged role)
    if (isPrivileged && (managerRatings !== undefined || managerFeedback !== undefined || adminRatings !== undefined || adminFeedback !== undefined)) {
      const targetMgrRatings = managerRatings || adminRatings;
      if (targetMgrRatings !== undefined) {
        updatedReview.managerRatings = {
          productivity: Number(targetMgrRatings?.productivity) || 5,
          quality: Number(targetMgrRatings?.quality) || 5,
          consistency: Number(targetMgrRatings?.consistency) || 5,
          targetAchievement: Number(targetMgrRatings?.targetAchievement) || 5
        };
        updatedReview.adminRatings = updatedReview.managerRatings;
      }
      const targetMgrFeedback = managerFeedback !== undefined ? managerFeedback : adminFeedback;
      if (targetMgrFeedback !== undefined) {
        updatedReview.managerFeedback = targetMgrFeedback;
        updatedReview.adminFeedback = targetMgrFeedback;
      }
      updatedReview.managerRatedBy = `${userSession.name} (${userSession.role.replace('_', ' ')})`;
      updatedReview.managerRatedAt = nowIso;
      updatedReview.adminRatedBy = updatedReview.managerRatedBy;
      updatedReview.adminRatedAt = nowIso;
    }

    // Update Head Ratings (only if user has privileged role)
    if (isPrivileged && (headRatings !== undefined || headFeedback !== undefined)) {
      if (headRatings !== undefined) {
        updatedReview.headRatings = {
          productivity: Number(headRatings?.productivity) || 5,
          quality: Number(headRatings?.quality) || 5,
          consistency: Number(headRatings?.consistency) || 5,
          targetAchievement: Number(headRatings?.targetAchievement) || 5
        };
      }
      if (headFeedback !== undefined) {
        updatedReview.headFeedback = headFeedback;
      }
      updatedReview.headRatedBy = `${userSession.name} (${userSession.role.replace('_', ' ')})`;
      updatedReview.headRatedAt = nowIso;
    }

    // Update Next Quarter Plan if provided
    if (nextQuarterPlan !== undefined) {
      updatedReview.nextQuarterPlan = {
        goals: nextQuarterPlan?.goals || '',
        priorities: nextQuarterPlan?.priorities || '',
        targets: nextQuarterPlan?.targets || '',
        improvementPlans: nextQuarterPlan?.improvementPlans || ''
      };
    }

    updatedReview.isSelfRatingLocked = (updatedReview.selfRatingSubmissionCount || 0) >= 3;

    allReviews[targetUserId][period] = updatedReview;
    await savePerformanceReviews(allReviews);

    // Activity log
    try {
      await prisma.activity.create({
        data: {
          userId: userSession.id,
          userLabel: userSession.name,
          action: 'UPDATE_PERFORMANCE_REVIEW',
          details: `Updated review for ${targetUserId} (${period}), submission count: ${updatedReview.selfRatingSubmissionCount}/3`
        }
      });
    } catch (e) {
      console.warn('Could not log activity:', e?.message);
    }

    return NextResponse.json({ success: true, review: updatedReview });
  } catch (err) {
    console.error('[API /api/performance-review POST] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
