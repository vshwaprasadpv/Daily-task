'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { 
  BarChart2, 
  Clock, 
  Target, 
  TrendingUp, 
  Calendar,
  CheckCircle,
  FileDown,
  Briefcase,
  Layers,
  Sparkles,
  Star,
  Award,
  CheckCircle2,
  Save,
  Zap,
  Edit2,
  Check,
  X,
  Compass,
  FileText,
  AlertCircle,
  Users,
  UserCheck,
  Search,
  Filter,
  ArrowRight,
  ShieldCheck,
  User as UserIcon,
  MessageSquare,
  HelpCircle,
  Scale,
  Lock,
  Unlock,
  AlertTriangle,
  Activity,
  Download,
  Printer,
  FileSpreadsheet,
  Eye,
  Sliders,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  ExternalLink,
  Paperclip,
  Folder
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

// Custom dot for timeline line chart
const CustomDot = (props) => {
  const { cx, cy, payload } = props;
  const isWeekend = payload?.isWeekend;
  const isHoliday = payload?.isHoliday;
  
  if (!cx || !cy) return null;

  let strokeColor = "var(--primary)"; // Default accent
  if (isWeekend) strokeColor = "var(--danger)"; // Red for weekend
  if (isHoliday) strokeColor = "var(--warning)"; // Amber for holidays

  return (
    <circle 
      cx={cx} 
      cy={cy} 
      r={4} 
      stroke={strokeColor} 
      strokeWidth={2} 
      fill="var(--bg-card)" 
    />
  );
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const dataPoint = payload[0].payload;
    return (
      <div
        style={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--glass-border)', boxShadow: 'var(--shadow)' }}
        className="border p-3 rounded-xl text-xs backdrop-blur-xl"
      >
        <p className="text-[var(--text-secondary)] font-medium mb-1">
          {dataPoint.label ? dataPoint.label : new Date(dataPoint.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
        <p className="text-[var(--primary)] font-bold text-sm tabular-nums">
          {dataPoint.hours} Hours Worked
        </p>
        {dataPoint.isWeekend && (
          <p className="text-[var(--danger)] font-semibold mt-1">Weekend</p>
        )}
        {dataPoint.isHoliday && (
          <p className="text-[var(--warning)] font-semibold mt-0.5">Office Holiday</p>
        )}
      </div>
    );
  }
  return null;
};

// Configurable Star Rating Component (Amber for Self, Blue for Manager, Purple for Head)
const StarRating = ({ value, onChange, disabled = false, activeColor = 'amber' }) => {
  const [hoverVal, setHoverVal] = useState(0);

  let starFilledClass = 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]';
  if (activeColor === 'purple') {
    starFilledClass = 'fill-purple-400 text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.6)]';
  } else if (activeColor === 'blue' || activeColor === 'sky') {
    starFilledClass = 'fill-sky-400 text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.6)]';
  }

  return (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = (hoverVal || value) >= star;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onMouseEnter={() => !disabled && setHoverVal(star)}
            onMouseLeave={() => !disabled && setHoverVal(0)}
            onClick={() => onChange && onChange(star)}
            className={`p-0.5 transition-transform ${disabled ? 'cursor-default opacity-90' : 'hover:scale-110 focus:outline-none cursor-pointer'}`}
            title={`${star} Star${star > 1 ? 's' : ''}`}
          >
            <Star
              className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${
                filled
                  ? starFilledClass
                  : 'text-gray-600 hover:text-gray-400'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};

const MONTHS_OF_YEAR = [
  { key: '2026-01', short: 'Jan', full: 'January 2026', quarter: 'Q1' },
  { key: '2026-02', short: 'Feb', full: 'February 2026', quarter: 'Q1' },
  { key: '2026-03', short: 'Mar', full: 'March 2026', quarter: 'Q1' },
  { key: '2026-04', short: 'Apr', full: 'April 2026', quarter: 'Q2' },
  { key: '2026-05', short: 'May', full: 'May 2026', quarter: 'Q2' },
  { key: '2026-06', short: 'Jun', full: 'June 2026', quarter: 'Q2' },
  { key: '2026-07', short: 'Jul', full: 'July 2026', quarter: 'Q3' },
  { key: '2026-08', short: 'Aug', full: 'August 2026', quarter: 'Q3' },
  { key: '2026-09', short: 'Sep', full: 'September 2026', quarter: 'Q3' },
  { key: '2026-10', short: 'Oct', full: 'October 2026', quarter: 'Q4' },
  { key: '2026-11', short: 'Nov', full: 'November 2026', quarter: 'Q4' },
  { key: '2026-12', short: 'Dec', full: 'December 2026', quarter: 'Q4' },
];

const TASK_TYPES_LIST = [
  'Reel', 'Carousel', 'Static Post', 'Long Video', 'Short Video',
  'Motion Graphic', 'UI Design', 'Website Design', 'Landing Page',
  'Banner', 'Logo', 'Branding', 'Presentation', 'Thumbnail', 'Ad Creative', 'Other Work'
];

// Helper to safely parse file attachment strings
const parseLogFiles = (val) => {
  if (!val) return [];
  if (typeof val === 'string' && val.startsWith('[') && val.endsWith(']')) {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch (e) {
      return [val];
    }
  }
  return Array.isArray(val) ? val : [val];
};

const RATING_CATEGORIES = [
  {
    key: 'productivity',
    label: 'Productivity',
    icon: Zap,
    color: 'text-amber-400',
    description: 'Output efficiency, turnaround speed, and ability to handle concurrent creative tasks.'
  },
  {
    key: 'quality',
    label: 'Quality of Work',
    icon: Sparkles,
    color: 'text-indigo-400',
    description: 'Aesthetic finesse, brand consistency, creative standards, and low revision counts.'
  },
  {
    key: 'consistency',
    label: 'Consistency & Reliability',
    icon: Clock,
    color: 'text-emerald-400',
    description: 'Meeting strict deadlines, dependable execution, and consistent daily contribution.'
  },
  {
    key: 'targetAchievement',
    label: 'Target Achievement',
    icon: Target,
    color: 'text-purple-400',
    description: 'Meeting or exceeding monthly deliverable quotas and fulfilling strategic OKRs.'
  }
];

const RATING_LABELS = {
  1: 'Needs Improvement',
  2: 'Below Expectations',
  3: 'Meets Expectations',
  4: 'Exceeds Expectations',
  5: 'Outstanding / Role Model'
};

const QUARTER_PLAN_FIELDS = [
  {
    key: 'goals',
    label: 'Upcoming Quarter Goals',
    icon: Target,
    badge: 'Strategic Objectives',
    placeholder: 'e.g. Lead creative campaign production for key brand accounts, implement reusable template systems to cut turnaround time by 30%...',
  },
  {
    key: 'targets',
    label: 'Key Deliverables & Targets',
    icon: Layers,
    badge: 'Quantitative Milestones',
    placeholder: 'e.g. Maintain 30+ completed deliverables per month, keep revision cycles under 1.5 per deliverable...',
  },
  {
    key: 'priorities',
    label: 'Top Priorities & Focus Areas',
    icon: Zap,
    badge: 'Priority Focus',
    placeholder: 'e.g. Motion graphics in After Effects, AI-assisted asset ideation, cross-team creative collaboration for Q1 launches...',
  },
  {
    key: 'improvementPlans',
    label: 'Improvement & Skill Development',
    icon: TrendingUp,
    badge: 'Personal Growth',
    placeholder: 'e.g. Upskill in 3D animation, advance Figma component systems, improve proactive client communication...',
  }
];

export default function EmployeeReports() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [viewMode, setViewMode] = useState('individual'); // 'individual' or 'all'

  // Team summary state
  const [teamSummary, setTeamSummary] = useState(null);
  const [teamLoading, setTeamLoading] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  // Individual analytics & appraisal state
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('month');
  const [chartMode, setChartMode] = useState('daily'); // 'daily' or 'monthly'

  // Selected Month State (defaults to current month: '2026-10')
  const currentMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [editingMonthTarget, setEditingMonthTarget] = useState(false);
  const [tempMonthTarget, setTempMonthTarget] = useState(25);

  // Performance Review Data (Holding Self-Rating, Manager-Rating, and Head-Rating)
  const [reviewData, setReviewData] = useState({
    monthlyTarget: 25,
    monthTargets: {},
    ratings: {
      productivity: 5,
      quality: 5,
      consistency: 5,
      targetAchievement: 5
    },
    selfReflection: '',
    selfRatedAt: null,
    managerRatings: {
      productivity: 5,
      quality: 5,
      consistency: 5,
      targetAchievement: 5
    },
    managerFeedback: '',
    managerRatedBy: null,
    managerRatedAt: null,
    headRatings: {
      productivity: 5,
      quality: 5,
      consistency: 5,
      targetAchievement: 5
    },
    headFeedback: '',
    headRatedBy: null,
    headRatedAt: null,
    adminRatings: {
      productivity: 5,
      quality: 5,
      consistency: 5,
      targetAchievement: 5
    },
    adminFeedback: '',
    adminRatedBy: null,
    adminRatedAt: null,
    nextQuarterPlan: {
      goals: '',
      priorities: '',
      targets: '',
      improvementPlans: ''
    },
    updatedAt: null
  });

  const [savingSelf, setSavingSelf] = useState(false);
  const [savingManager, setSavingManager] = useState(false);
  const [savingHead, setSavingHead] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [editingTarget, setEditingTarget] = useState(false);
  const [tempTarget, setTempTarget] = useState(25);

  // Custom date range state
  const todayStr = new Date().toISOString().slice(0, 10);
  const firstDayOfMonthStr = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(firstDayOfMonthStr);
  const [endDate, setEndDate] = useState(todayStr);

  // Report Generator Modal State
  const [showGeneratorModal, setShowGeneratorModal] = useState(false);
  const [genScope, setGenScope] = useState('individual'); // 'individual' or 'team'
  const [genUserId, setGenUserId] = useState('');
  const [genTimeframe, setGenTimeframe] = useState('quarter');
  const [genStartDate, setGenStartDate] = useState(firstDayOfMonthStr);
  const [genEndDate, setGenEndDate] = useState(todayStr);
  const [isExportingCSV, setIsExportingCSV] = useState(false);

  // Super Admin: Ecosystem Monthly Target Manager State
  const [showTargetManagerModal, setShowTargetManagerModal] = useState(false);
  const [targetManagerTab, setTargetManagerTab] = useState('broadcast'); // 'broadcast' | 'individual'
  const [targetModalUserId, setTargetModalUserId] = useState('');
  const [targetModalMonth, setTargetModalMonth] = useState(currentMonthKey);
  const [targetModalVal, setTargetModalVal] = useState(25);
  const [targetModalGlobalDef, setTargetModalGlobalDef] = useState(25);
  const [individualMonthMap, setIndividualMonthMap] = useState({});
  const [savingTargetManager, setSavingTargetManager] = useState(false);
  const [applyToAllChecked, setApplyToAllChecked] = useState(false);

  // Month-Wise Work Log History Filter & Grouping State
  const [historySelectedMonth, setHistorySelectedMonth] = useState('all'); // 'all' or monthKey e.g. '2026-10'
  const [historyViewMode, setHistoryViewMode] = useState('grouped'); // 'grouped' (month-by-month cards) or 'flat'
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyTaskTypeFilter, setHistoryTaskTypeFilter] = useState('all');
  const [collapsedMonthSections, setCollapsedMonthSections] = useState({});
  const [selectedLogDetailModal, setSelectedLogDetailModal] = useState(null);

  const isPrivileged = currentUser && ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(currentUser.role);
  const isSuperAdmin = currentUser && currentUser.role === 'SUPER_ADMIN';

  // Find selected user object
  const targetUserObj = useMemo(() => {
    if (!selectedUserId || !currentUser) return currentUser;
    if (selectedUserId === currentUser.id) return currentUser;
    return usersList.find(u => u.id === selectedUserId) || currentUser;
  }, [selectedUserId, currentUser, usersList]);

  // Month-Wise Work Log History Calculation
  const { 
    monthWiseHistoryGroups, 
    allHistoryMonthsList, 
    totalHistoryLogsCount, 
    activeHistoryMonthMeta,
    displayedHistoryLogs 
  } = useMemo(() => {
    const baseLogs = (analytics?.allLogs && analytics.allLogs.length > 0) 
      ? analytics.allLogs 
      : (analytics?.history || []);

    const groupsMap = new Map();

    // Pre-populate all 12 calendar months from MONTHS_OF_YEAR
    MONTHS_OF_YEAR.forEach(m => {
      const targetVal = reviewData.monthTargets?.[m.key] || 
        (analytics?.monthlyStats?.find(s => s.monthKey === m.key)?.target) || 
        reviewData.monthlyTarget || 25;

      groupsMap.set(m.key, {
        monthKey: m.key,
        label: m.full,
        short: m.short,
        quarter: m.quarter,
        target: targetVal,
        logs: [],
        totalMinutes: 0,
        uniqueDays: new Set()
      });
    });

    baseLogs.forEach(log => {
      if (!log.date) return;
      const d = new Date(log.date);
      const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      
      if (!groupsMap.has(mKey)) {
        const monthMeta = MONTHS_OF_YEAR.find(m => m.key === mKey);
        const mLabel = monthMeta ? monthMeta.full : d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const mShort = monthMeta ? monthMeta.short : d.toLocaleDateString('en-US', { month: 'short' });
        const mQuarter = monthMeta ? monthMeta.quarter : `Q${Math.floor(d.getMonth() / 3) + 1}`;
        const targetVal = reviewData.monthTargets?.[mKey] || 
          (analytics?.monthlyStats?.find(s => s.monthKey === mKey)?.target) || 
          reviewData.monthlyTarget || 25;

        groupsMap.set(mKey, {
          monthKey: mKey,
          label: mLabel,
          short: mShort,
          quarter: mQuarter,
          target: targetVal,
          logs: [],
          totalMinutes: 0,
          uniqueDays: new Set()
        });
      }

      const g = groupsMap.get(mKey);
      g.logs.push(log);
      g.totalMinutes += (log.timeSpent || 0);
      g.uniqueDays.add(new Date(log.date).toISOString().slice(0, 10));
    });

    const sortedGroups = Array.from(groupsMap.values()).map(g => {
      const totalHours = Math.round((g.totalMinutes / 60) * 10) / 10;
      const deliverablesCount = g.logs.length;
      const targetVal = g.target;
      const achievementRate = targetVal > 0 ? Math.round((deliverablesCount / targetVal) * 100) : 100;

      // Filter logs by search & task type
      const filtered = g.logs.filter(log => {
        const matchesType = historyTaskTypeFilter === 'all' || log.taskType === historyTaskTypeFilter;
        if (!matchesType) return false;
        if (!historySearchQuery.trim()) return true;
        const q = historySearchQuery.toLowerCase().trim();
        return (
          (log.topic && log.topic.toLowerCase().includes(q)) ||
          (log.description && log.description.toLowerCase().includes(q)) ||
          (log.taskType && log.taskType.toLowerCase().includes(q)) ||
          (log.client?.name && log.client.name.toLowerCase().includes(q)) ||
          (log.project?.name && log.project.name.toLowerCase().includes(q)) ||
          (log.notes && log.notes.toLowerCase().includes(q)) ||
          (log.date && new Date(log.date).toLocaleDateString('en-IN').includes(q))
        );
      });

      return {
        ...g,
        totalHours,
        deliverablesCount,
        achievementRate,
        activeDays: g.uniqueDays.size,
        filteredLogs: filtered
      };
    }).sort((a, b) => a.monthKey.localeCompare(b.monthKey));

    // List of months for tabs bar
    const monthsList = sortedGroups.map(g => ({
      key: g.monthKey,
      short: g.short,
      label: g.label,
      quarter: g.quarter,
      count: g.deliverablesCount
    }));

    // If historySelectedMonth is a specific month
    const activeGroup = sortedGroups.find(g => g.monthKey === historySelectedMonth);

    // If flat table mode, which logs to display?
    let flatLogs = [];
    if (historySelectedMonth === 'all') {
      flatLogs = sortedGroups.flatMap(g => g.filteredLogs);
    } else if (activeGroup) {
      flatLogs = activeGroup.filteredLogs;
    } else {
      flatLogs = [];
    }

    return {
      monthWiseHistoryGroups: sortedGroups,
      allHistoryMonthsList: monthsList,
      totalHistoryLogsCount: baseLogs.length,
      activeHistoryMonthMeta: activeGroup || null,
      displayedHistoryLogs: flatLogs
    };
  }, [analytics, reviewData, historyTaskTypeFilter, historySearchQuery, historySelectedMonth]);

  const toggleMonthSection = (monthKey) => {
    setCollapsedMonthSections(prev => ({
      ...prev,
      [monthKey]: !prev[monthKey]
    }));
  };

  // Fetch individual analytics
  const fetchAnalytics = useCallback(async (targetId) => {
    if (!targetId) return;
    setLoading(true);
    try {
      let url = `/api/analytics/employee?userId=${targetId}&timeframe=${timeframe}`;
      if (timeframe === 'month' && selectedMonth) {
        url += `&month=${selectedMonth}`;
      }
      if (timeframe === 'custom' && startDate) {
        url += `&startDate=${startDate}`;
        if (endDate) url += `&endDate=${endDate}`;
      }
      const res = await fetch(url);
      if (res.status === 401 || res.status === 403) {
        if (!isPrivileged) {
          localStorage.removeItem('user');
          router.push('/login');
          return;
        }
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        console.warn('[Reports] Analytics response:', errData.error || res.statusText);
        return;
      }
      const data = await res.json();
      setAnalytics(data);
    } catch (err) {
      console.warn('[Reports] Analytics network warning:', err?.message);
    } finally {
      setLoading(false);
    }
  }, [timeframe, selectedMonth, startDate, endDate, router, isPrivileged]);

  // Fetch individual performance review
  const fetchPerformanceReview = useCallback(async (targetId) => {
    if (!targetId) return;
    try {
      const res = await fetch(`/api/performance-review?userId=${targetId}`);
      if (res.ok) {
        const data = await res.json();
        setReviewData(data);
        const curTarget = data.monthTargets?.[selectedMonth] || data.monthlyTarget || 25;
        setTempTarget(curTarget);
        setTempMonthTarget(curTarget);
      }
    } catch (e) {
      console.warn('Could not load performance review:', e?.message);
    }
  }, [selectedMonth]);

  // Fetch team summary for "All Reports"
  const fetchTeamSummary = useCallback(async () => {
    setTeamLoading(true);
    try {
      let url = `/api/analytics/team-summary?timeframe=${timeframe}`;
      if (timeframe === 'custom' && startDate) {
        url += `&startDate=${startDate}`;
        if (endDate) url += `&endDate=${endDate}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setTeamSummary(data);
      }
    } catch (e) {
      console.warn('Could not load team summary:', e?.message);
    } finally {
      setTeamLoading(false);
    }
  }, [timeframe, startDate, endDate]);

  // Initial user authentication & users list loading
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/login');
      return;
    }
    try {
      const sessionUser = JSON.parse(storedUser);
      setCurrentUser(sessionUser);

      let initialUserId = sessionUser.id;
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const queryUserId = params.get('userId');
        if (queryUserId) initialUserId = queryUserId;
      }
      setSelectedUserId(initialUserId);
      setGenUserId(initialUserId);

      if (['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(sessionUser.role)) {
        fetch('/api/users')
          .then(res => res.ok ? res.json() : [])
          .then(data => {
            if (Array.isArray(data)) {
              setUsersList(data);
            }
          })
          .catch(() => {});
      }

      // Sync live role and details from /api/auth/me
      fetch('/api/auth/me')
        .then(res => res.ok ? res.json() : null)
        .then(freshUser => {
          if (freshUser && freshUser.id) {
            setCurrentUser(freshUser);
            localStorage.setItem('user', JSON.stringify(freshUser));
            if (['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD'].includes(freshUser.role)) {
              fetch('/api/users')
                .then(r => r.ok ? r.json() : [])
                .then(uList => {
                  if (Array.isArray(uList)) setUsersList(uList);
                })
                .catch(() => {});
            }
          }
        })
        .catch(() => {});

      fetchAnalytics(initialUserId);
      fetchPerformanceReview(initialUserId);
    } catch (e) {
      localStorage.removeItem('user');
      router.push('/login');
    }
  }, [router, fetchAnalytics, fetchPerformanceReview]);

  // Refresh when selectedUserId, timeframe, or selectedMonth changes
  useEffect(() => {
    if (selectedUserId && viewMode === 'individual') {
      fetchAnalytics(selectedUserId);
      fetchPerformanceReview(selectedUserId);
    } else if (viewMode === 'all') {
      fetchTeamSummary();
    }
  }, [selectedUserId, viewMode, timeframe, selectedMonth, fetchAnalytics, fetchPerformanceReview, fetchTeamSummary]);

  const handleApplyCustomRange = (e) => {
    e?.preventDefault();
    if (viewMode === 'individual' && selectedUserId) {
      fetchAnalytics(selectedUserId);
    } else if (viewMode === 'all') {
      fetchTeamSummary();
    }
  };

  // 1. Save Self-Rating (by employee or lead, max 3 saves)
  const handleSaveSelfRating = async () => {
    if (!selectedUserId) return;
    const currentCount = Number(reviewData.selfRatingSubmissionCount) || 0;
    
    // Check if already locked
    if (!isPrivileged && currentCount >= 3) {
      alert('Rate Lock: You have already used all 3 saves for your self-rating. Your evaluation is locked.');
      return;
    }

    // Confirmation on 3rd attempt
    if (!isPrivileged && currentCount === 2) {
      const confirmSave = confirm(
        '⚠️ FINAL ATTEMPT WARNING:\n\nThis will be your 3rd and final save. After this submission, your Self-Rating Scorecard will be PERMANENTLY LOCKED for manager review.\n\nDo you want to proceed and lock your self-rating?'
      );
      if (!confirmSave) return;
    }

    setSavingSelf(true);
    setSaveSuccessMsg('');
    try {
      const res = await fetch('/api/performance-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          ratings: reviewData.ratings,
          selfReflection: reviewData.selfReflection
        })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to save self-rating');
      }
      setReviewData(json.review);
      const newCount = Number(json.review.selfRatingSubmissionCount) || (currentCount + 1);
      if (newCount >= 3) {
        setSaveSuccessMsg('Self-Rating saved (Attempt 3 of 3). Your rating is now LOCKED.');
      } else {
        setSaveSuccessMsg(`Self-Rating saved successfully (${newCount} of 3 used, ${3 - newCount} saves remaining).`);
      }
      setTimeout(() => setSaveSuccessMsg(''), 5000);
    } catch (err) {
      alert(err.message || 'Error saving self-rating');
    } finally {
      setSavingSelf(false);
    }
  };

  // Super Admin: Unlock / Reset Self-Rating attempts
  const handleUnlockSelfRating = async () => {
    if (!selectedUserId || !isPrivileged) return;
    if (!confirm(`Are you sure you want to unlock the self-rating for ${targetUserObj?.name || 'this employee'}?\n\nThis will reset their submission attempts to 0 of 3, allowing them to edit and save again.`)) return;

    try {
      const res = await fetch('/api/performance-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          resetSubmissionCount: true
        })
      });
      const json = await res.json();
      if (res.ok) {
        setReviewData(json.review);
        setSaveSuccessMsg(`Self-Rating unlocked for ${targetUserObj?.name || 'employee'}! (Reset to 0/3 saves)`);
        setTimeout(() => setSaveSuccessMsg(''), 5000);
      }
    } catch (err) {
      alert('Failed to unlock self-rating: ' + err.message);
    }
  };

  // 2. Save Manager Rating (by Reporting Manager / Team Lead / Super Admin)
  const handleSaveManagerRating = async () => {
    if (!selectedUserId || !isPrivileged) return;
    setSavingManager(true);
    setSaveSuccessMsg('');
    try {
      const res = await fetch('/api/performance-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          managerRatings: reviewData.managerRatings,
          managerFeedback: reviewData.managerFeedback,
          adminRatings: reviewData.managerRatings,
          adminFeedback: reviewData.managerFeedback
        })
      });
      if (res.ok) {
        const json = await res.json();
        setReviewData(json.review);
        setSaveSuccessMsg('Manager-Rating Performance Scorecard & Feedback saved successfully!');
        setTimeout(() => setSaveSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error('Error saving manager rating:', err);
    } finally {
      setSavingManager(false);
    }
  };

  // 3. Save Head Rating (by Department Head / Super Admin)
  const handleSaveHeadRating = async () => {
    if (!selectedUserId || !isPrivileged) return;
    setSavingHead(true);
    setSaveSuccessMsg('');
    try {
      const res = await fetch('/api/performance-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          headRatings: reviewData.headRatings,
          headFeedback: reviewData.headFeedback
        })
      });
      if (res.ok) {
        const json = await res.json();
        setReviewData(json.review);
        setSaveSuccessMsg('Head-Rating Performance Scorecard & Leadership Feedback saved successfully!');
        setTimeout(() => setSaveSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error('Error saving head rating:', err);
    } finally {
      setSavingHead(false);
    }
  };

  // Alias for backward compatibility
  const handleSaveAdminRating = handleSaveManagerRating;

  // 4. Save Next Quarter Strategic Plan
  const handleSaveQuarterPlan = async () => {
    if (!selectedUserId) return;
    setSavingPlan(true);
    setSaveSuccessMsg('');
    try {
      const res = await fetch('/api/performance-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          nextQuarterPlan: reviewData.nextQuarterPlan
        })
      });
      if (res.ok) {
        const json = await res.json();
        setReviewData(json.review);
        setSaveSuccessMsg('Next Quarter Strategic Plan saved successfully!');
        setTimeout(() => setSaveSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error('Error saving quarter plan:', err);
    } finally {
      setSavingPlan(false);
    }
  };

  // 5. Save Target (Individual or Broadcast to All)
  const handleSaveMonthTarget = async (mKey, targetVal, broadcastToAll = false) => {
    const val = Number(targetVal);
    if (isNaN(val) || val <= 0) {
      alert('Please enter a valid target greater than 0');
      return;
    }
    
    const targetUid = selectedUserId || currentUser?.id;
    if (!targetUid && !broadcastToAll) {
      alert('User session not found');
      return;
    }

    setEditingMonthTarget(false);
    setEditingTarget(false);

    // Optimistically update reviewData state immediately
    setReviewData(prev => ({
      ...prev,
      monthlyTarget: val,
      monthTargets: {
        ...(prev?.monthTargets || {}),
        [mKey]: val
      }
    }));

    // Optimistically update analytics metrics
    setAnalytics(prev => {
      if (!prev) return prev;
      const newMet = { ...(prev.metrics || {}) };
      newMet.monthlyTarget = val;
      newMet.selectedMonthTarget = val;
      if (timeframe === 'month') {
        newMet.effectiveTarget = val;
        const completed = Number(newMet.totalDeliverablesCompleted ?? newMet.totalTasks ?? 0);
        newMet.targetAchievementRate = val > 0 ? Math.round((completed / val) * 100) : 100;
      }
      return { ...prev, metrics: newMet };
    });

    try {
      const res = await fetch('/api/targets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: targetUid,
          month: mKey,
          target: val,
          applyToAll: broadcastToAll || applyToAllChecked
        })
      });
      const json = await res.json();
      if (res.ok) {
        if (broadcastToAll || applyToAllChecked) {
          setSaveSuccessMsg(`🚀 Target of ${val} deliverables for ${mKey} successfully applied to ALL employees across the ecosystem!`);
          if (fetchTeamSummary) fetchTeamSummary();
        } else {
          setSaveSuccessMsg(`Target for ${mKey} updated to ${val} deliverables!`);
        }
        setApplyToAllChecked(false);
        if (targetUid) {
          fetchAnalytics(targetUid);
          fetchPerformanceReview(targetUid);
        }
        setTimeout(() => setSaveSuccessMsg(''), 5000);
      } else {
        alert(json.error || 'Failed to update target');
        if (targetUid) fetchPerformanceReview(targetUid);
      }
    } catch (err) {
      console.error('Error saving month target:', err);
      alert('Error updating target: ' + err.message);
      if (targetUid) fetchPerformanceReview(targetUid);
    }
  };

  // Inline Monthly Target Update (Applies to currently active selectedMonth)
  const handleSaveTargetInline = async () => {
    const newTarget = Number(tempTarget);
    const targetUid = selectedUserId || currentUser?.id;
    if (isNaN(newTarget) || newTarget <= 0) {
      alert('Please enter a valid target greater than 0');
      return;
    }
    if (!targetUid) {
      alert('User session not found');
      return;
    }
    await handleSaveMonthTarget(selectedMonth, newTarget, applyToAllChecked);
  };

  // Open Target Ecosystem Manager Modal and load target matrix
  const handleOpenTargetManagerModal = async (initialUserId = null) => {
    const uid = initialUserId || selectedUserId || currentUser?.id;
    setTargetModalUserId(uid);
    setTargetModalMonth(selectedMonth || currentMonthKey);
    setTargetModalVal(monthlyTarget || 25);
    setShowTargetManagerModal(true);

    try {
      const res = await fetch(`/api/targets?userId=${uid}`);
      if (res.ok) {
        const data = await res.json();
        const map = {};
        (data.months || MONTHS_OF_YEAR).forEach(m => {
          const found = data.userTargets?.months?.find(x => x.monthKey === m.key);
          map[m.key] = found ? found.target : (data.globalTargets?.ecosystemMonthTargets?.[m.key] || data.globalTargets?.defaultMonthlyTarget || 25);
        });
        setIndividualMonthMap(map);
        if (data.globalTargets?.defaultMonthlyTarget) {
          setTargetModalGlobalDef(data.globalTargets.defaultMonthlyTarget);
        }
      }
    } catch (e) {
      console.warn('Could not load targets matrix:', e);
    }
  };

  // Broadcast target to all employees for targetModalMonth
  const handleBroadcastAllTarget = async () => {
    const val = Number(targetModalVal);
    if (isNaN(val) || val <= 0) return;
    setSavingTargetManager(true);

    try {
      const res = await fetch('/api/targets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applyToAll: true,
          month: targetModalMonth,
          target: val
        })
      });
      const json = await res.json();
      if (res.ok) {
        setSaveSuccessMsg(`🚀 Target of ${val} deliverables for ${targetModalMonth} successfully synchronized across ALL employees!`);
        if (fetchTeamSummary) fetchTeamSummary();
        if (selectedUserId) {
          fetchAnalytics(selectedUserId);
          fetchPerformanceReview(selectedUserId);
        }
        setShowTargetManagerModal(false);
        setTimeout(() => setSaveSuccessMsg(''), 5000);
      } else {
        alert(json.error || 'Failed to broadcast target');
      }
    } catch (err) {
      alert('Error broadcasting target: ' + err.message);
    } finally {
      setSavingTargetManager(false);
    }
  };

  // Set Company-Wide Global Default Target
  const handleSetGlobalDefault = async () => {
    const val = Number(targetModalGlobalDef);
    if (isNaN(val) || val <= 0) return;
    setSavingTargetManager(true);

    try {
      const res = await fetch('/api/targets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'all_users_global',
          defaultMonthlyTarget: val
        })
      });
      const json = await res.json();
      if (res.ok) {
        setSaveSuccessMsg(`🌐 Company baseline target set to ${val} deliverables/month for ALL employees!`);
        if (fetchTeamSummary) fetchTeamSummary();
        if (selectedUserId) {
          fetchAnalytics(selectedUserId);
          fetchPerformanceReview(selectedUserId);
        }
        setShowTargetManagerModal(false);
        setTimeout(() => setSaveSuccessMsg(''), 5000);
      } else {
        alert(json.error || 'Failed to set global target');
      }
    } catch (err) {
      alert('Error setting global default: ' + err.message);
    } finally {
      setSavingTargetManager(false);
    }
  };

  // Save 12-Month Targets for Individual Employee
  const handleSaveIndividualMatrix = async () => {
    const uid = targetModalUserId || selectedUserId || currentUser?.id;
    if (!uid) {
      alert('Please select an employee');
      return;
    }
    setSavingTargetManager(true);

    try {
      const res = await fetch('/api/targets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: uid,
          monthTargets: individualMonthMap
        })
      });
      const json = await res.json();
      if (res.ok) {
        setSaveSuccessMsg(`💾 12-Month Targets saved successfully for selected employee!`);
        if (selectedUserId === uid || !selectedUserId) {
          fetchAnalytics(uid);
          fetchPerformanceReview(uid);
        }
        if (fetchTeamSummary) fetchTeamSummary();
        setShowTargetManagerModal(false);
        setTimeout(() => setSaveSuccessMsg(''), 5000);
      } else {
        alert(json.error || 'Failed to save targets');
      }
    } catch (err) {
      alert('Error saving targets matrix: ' + err.message);
    } finally {
      setSavingTargetManager(false);
    }
  };

  const handleSwitchToEmployee = (userId) => {
    setSelectedUserId(userId);
    setViewMode('individual');
  };

  // ════════════════════════════════════════════════════════════════
  // REPORT DOWNLOAD & EXPORT HANDLERS (CSV & PRINT/PDF)
  // ════════════════════════════════════════════════════════════════

  // Download Individual Performance Report as CSV
  const handleDownloadIndividualCSV = (customUser = null, customAnalytics = null, customReview = null) => {
    const user = customUser || targetUserObj || currentUser;
    const data = customAnalytics || analytics;
    const review = customReview || reviewData || {};
    if (!user || !data) return;

    const rows = [];
    rows.push(['CREATIVE PRODUCTIVITY PLATFORM - INDIVIDUAL PERFORMANCE REPORT']);
    rows.push(['Generated At', new Date().toLocaleString('en-IN')]);
    rows.push(['Employee Name', `"${user.name || 'N/A'}"`]);
    rows.push(['Employee ID', `"${user.employeeId || 'N/A'}"`]);
    rows.push(['Email', `"${user.email || 'N/A'}"`]);
    rows.push(['Department', `"${user.department || 'Creative Team'}"`]);
    rows.push(['Role', `"${user.role || 'Member'}"`]);
    rows.push(['Report Timeframe', `"${getTimeframeLabel()}"`]);
    rows.push([]);

    // Core KPIs
    const mTarget = Number(review.monthlyTarget) || Number(data.metrics?.monthlyTarget) || 25;
    const isQuarter = (timeframe === 'quarter' || timeframe === 'current-quarter' || timeframe === 'last-quarter');
    const effTarget = isQuarter ? (mTarget * 3) : (timeframe === 'year' ? mTarget * 12 : mTarget);
    const completed = Number(data.metrics?.totalDeliverablesCompleted ?? data.metrics?.totalTasks ?? 0);
    const achRate = effTarget > 0 ? Math.round((completed / effTarget) * 100) : 100;

    rows.push(['--- CORE KPI & TARGET DELIVERABLES ---']);
    rows.push(['Assigned Monthly Target', mTarget]);
    rows.push(['Period Target', effTarget]);
    rows.push(['Total Deliverables Completed', completed]);
    rows.push(['Target Achievement Rate (%)', `${achRate}%`]);
    rows.push(['Total Effort Logged', `${data.metrics?.totalHours || 0} hrs`]);
    rows.push(['Average Daily Hours', `${data.metrics?.avgDailyHours || 0} hrs/day`]);
    rows.push(['Active Work Days', `${data.metrics?.workingDays || 0} days`]);
    rows.push(['Productivity Score', `${data.metrics?.productivityScore || 0} / 100`]);
    rows.push(['Productivity Status', data.metrics?.status || 'N/A']);
    rows.push([]);

    // Ratings Scorecard (3-Tier)
    const selfRatings = review.ratings || { productivity: 5, quality: 5, consistency: 5, targetAchievement: 5 };
    const selfAvg = (
      ((selfRatings.productivity || 5) + (selfRatings.quality || 5) + (selfRatings.consistency || 5) + (selfRatings.targetAchievement || 5)) / 4
    ).toFixed(1);

    const managerRatings = review.managerRatings || review.adminRatings || null;
    const managerAvg = managerRatings ? (
      ((managerRatings.productivity || 5) + (managerRatings.quality || 5) + (managerRatings.consistency || 5) + (managerRatings.targetAchievement || 5)) / 4
    ).toFixed(1) : 'Pending Review';

    const headRatings = review.headRatings || null;
    const headAvg = headRatings ? (
      ((headRatings.productivity || 5) + (headRatings.quality || 5) + (headRatings.consistency || 5) + (headRatings.targetAchievement || 5)) / 4
    ).toFixed(1) : 'Pending Review';

    const submissionCount = Number(review.selfRatingSubmissionCount) || 0;
    const isLocked = Boolean(review.isSelfRatingLocked) || submissionCount >= 3;

    rows.push(['--- 3-TIER PERFORMANCE SCORECARDS ---']);
    rows.push(['Evaluation Pillar', 'Self-Rating (/5.0)', 'Manager-Rating (/5.0)', 'Head-Rating (/5.0)']);
    rows.push(['Productivity', selfRatings.productivity || 5, managerRatings?.productivity || 'Pending', headRatings?.productivity || 'Pending']);
    rows.push(['Quality of Work', selfRatings.quality || 5, managerRatings?.quality || 'Pending', headRatings?.quality || 'Pending']);
    rows.push(['Consistency & Reliability', selfRatings.consistency || 5, managerRatings?.consistency || 'Pending', headRatings?.consistency || 'Pending']);
    rows.push(['Target Achievement', selfRatings.targetAchievement || 5, managerRatings?.targetAchievement || 'Pending', headRatings?.targetAchievement || 'Pending']);
    rows.push(['OVERALL SCORE', `${selfAvg} / 5.0`, managerAvg !== 'Pending Review' ? `${managerAvg} / 5.0` : managerAvg, headAvg !== 'Pending Review' ? `${headAvg} / 5.0` : headAvg]);
    rows.push(['Self-Rating Lock Status', isLocked ? 'LOCKED (3/3 Saves Used)' : `${Math.max(0, 3 - submissionCount)} of 3 Saves Left`]);
    if (review.selfNotes) rows.push(['Employee Self Reflection', `"${review.selfNotes.replace(/"/g, '""')}"`]);
    if (review.managerFeedback || review.adminFeedback) rows.push(['Manager Feedback & Coaching', `"${(review.managerFeedback || review.adminFeedback).replace(/"/g, '""')}"`]);
    if (review.headFeedback) rows.push(['Department Head Feedback', `"${review.headFeedback.replace(/"/g, '""')}"`]);
    rows.push([]);

    // Total 4 Quarters Breakdown
    if (data.allQuarters && data.allQuarters.length > 0) {
      rows.push(['--- TOTAL 4 QUARTERS PERFORMANCE BREAKDOWN ---']);
      rows.push(['Quarter', 'Months', 'Quarter Target Quota', 'Deliverables Completed', 'Achievement Rate (%)', 'Logged Effort (hrs)', 'Active Days', 'Status']);
      data.allQuarters.forEach(q => {
        rows.push([
          q.key,
          `"${q.months}"`,
          q.quarterTarget,
          q.completedDeliverables,
          `${q.achievementRate}%`,
          q.totalHours,
          q.activeDays,
          q.status
        ]);
      });
      if (data.annualSummary) {
        rows.push(['ANNUAL ROLLUP (2026)', 'Full Year', data.annualSummary.totalTarget, data.annualSummary.completedDeliverables, `${data.annualSummary.achievementRate}%`, data.annualSummary.totalHours, data.annualSummary.activeDays, 'All 4 Quarters']);
      }
      rows.push([]);
    } else if (data.quarterlyComparison) {
      const { currentQuarter, lastQuarter, qoq } = data.quarterlyComparison;
      rows.push(['--- QUARTERLY PERFORMANCE & ACHIEVEMENT TRACKING ---']);
      rows.push(['Metric', `Last Quarter (${lastQuarter?.label || 'Last Q'})`, `Current Quarter (${currentQuarter?.label || 'Current Q'})`, 'QoQ Delta']);
      rows.push(['Quarter Months', `"${lastQuarter?.months || ''}"`, `"${currentQuarter?.months || ''}"`, '-']);
      rows.push(['Quarterly Target Quota', lastQuarter?.quarterTarget || 75, currentQuarter?.quarterTarget || 75, '-']);
      rows.push(['Completed Deliverables', lastQuarter?.completedDeliverables || 0, currentQuarter?.completedDeliverables || 0, qoq?.deliverablesDelta ?? '-']);
      rows.push(['Target Achievement Rate (%)', `${lastQuarter?.achievementRate || 0}%`, `${currentQuarter?.achievementRate || 0}%`, `${qoq?.achievementDelta ?? '-'}%`]);
      rows.push(['Total Logged Effort', `${lastQuarter?.totalHours || 0} hrs`, `${currentQuarter?.totalHours || 0} hrs`, `${qoq?.hoursDelta ?? '-'} hrs`]);
      rows.push(['Active Work Days', `${lastQuarter?.activeDays || 0} days`, `${currentQuarter?.activeDays || 0} days`, '-']);
      rows.push(['Quarter Status', lastQuarter?.status || 'N/A', currentQuarter?.status || 'N/A', '-']);
      rows.push([]);
    }

    // Next Quarter Plan
    if (review.nextQuarterPlan) {
      rows.push(['--- NEXT QUARTER STRATEGIC PLAN ---']);
      rows.push(['Goals & Objectives', `"${(review.nextQuarterPlan.goals || '').replace(/"/g, '""')}"`]);
      rows.push(['Target Deliverables', `"${(review.nextQuarterPlan.targets || '').replace(/"/g, '""')}"`]);
      rows.push(['Strategic Priorities', `"${(review.nextQuarterPlan.priorities || '').replace(/"/g, '""')}"`]);
      rows.push(['Improvement Plans', `"${(review.nextQuarterPlan.improvementPlans || '').replace(/"/g, '""')}"`]);
      rows.push([]);
    }

    // Work Logs
    rows.push(['--- DETAILED WORK LOGS FOR PERIOD ---']);
    rows.push(['Date', 'Client', 'Project', 'Task Type', 'Topic', 'Hours Logged', 'Minutes Logged']);
    (data.history || []).forEach(log => {
      rows.push([
        new Date(log.date).toISOString().slice(0, 10),
        `"${(log.client?.name || 'General').replace(/"/g, '""')}"`,
        `"${(log.project?.name || 'N/A').replace(/"/g, '""')}"`,
        `"${(log.taskType || 'Other').replace(/"/g, '""')}"`,
        `"${(log.topic || '').replace(/"/g, '""')}"`,
        (log.timeSpent / 60).toFixed(2),
        log.timeSpent
      ]);
    });

    const csvContent = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const safeName = (user.name || 'Employee').replace(/[^a-zA-Z0-9]/g, '_');
    link.setAttribute('download', `Individual_Report_${safeName}_${timeframe}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Download Full Team Performance Matrix as CSV
  const handleDownloadTeamCSV = (customTeamData = null) => {
    const data = customTeamData || teamSummary;
    if (!data?.employees) return;
    const rows = [];
    rows.push(['CREATIVE PRODUCTIVITY PLATFORM - TEAM PERFORMANCE & APPRAISAL MATRIX']);
    rows.push(['Generated At', new Date().toLocaleString('en-IN')]);
    rows.push(['Timeframe Filter', `"${getTimeframeLabel()}"`]);
    rows.push(['Department Filter', departmentFilter]);
    rows.push(['Total Team Members', filteredTeamEmployees.length]);
    rows.push([]);

    rows.push([
      'Employee Name',
      'Employee ID',
      'Email',
      'Department',
      'Role',
      isQuarterlyTimeframe ? 'Quarter Target (Tasks)' : 'Monthly Target (Tasks)',
      'Completed Deliverables',
      'Target Achievement Rate (%)',
      'Total Hours Logged',
      'Active Work Days',
      'Avg Daily Hours',
      'Self-Rating Score (/5.0)',
      'Self-Rating Lock Status',
      'Manager-Rating (/5.0)',
      'Head-Rating (/5.0)',
      'Next Quarter Plan Status'
    ]);

    filteredTeamEmployees.forEach(emp => {
      const target = isQuarterlyTimeframe ? (emp.monthlyTarget * 3) : emp.monthlyTarget;
      rows.push([
        `"${emp.name.replace(/"/g, '""')}"`,
        `"${(emp.employeeId || '').replace(/"/g, '""')}"`,
        `"${(emp.email || '').replace(/"/g, '""')}"`,
        `"${(emp.department || '').replace(/"/g, '""')}"`,
        `"${(emp.role || '').replace(/"/g, '""')}"`,
        target,
        emp.completedDeliverables,
        `${emp.achievementRate}%`,
        emp.totalHours,
        emp.activeDays,
        emp.avgDailyHours,
        emp.avgRating,
        emp.isSelfRatingLocked ? 'LOCKED' : `${3 - (emp.selfRatingSubmissionCount || 0)} saves left`,
        emp.avgManagerRating ? `${emp.avgManagerRating}` : (emp.avgAdminRating ? `${emp.avgAdminRating}` : 'Pending'),
        emp.avgHeadRating ? `${emp.avgHeadRating}` : 'Pending',
        emp.hasNextQuarterPlan ? 'Submitted' : 'Pending'
      ]);
    });

    const csvContent = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Team_Performance_Matrix_${timeframe}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 1-Click Download Individual Report from Team Matrix row
  const handleDownloadDirectEmployeeReport = async (emp) => {
    setIsExportingCSV(true);
    try {
      let url = `/api/analytics/employee?userId=${emp.id}&timeframe=${timeframe}`;
      if (timeframe === 'custom' && startDate) {
        url += `&startDate=${startDate}&endDate=${endDate}`;
      }
      const [resAnal, resRev] = await Promise.all([
        fetch(url),
        fetch(`/api/performance-review?userId=${emp.id}`)
      ]);
      const dataAnal = resAnal.ok ? await resAnal.json() : null;
      const dataRev = resRev.ok ? await resRev.json() : null;
      if (dataAnal) {
        handleDownloadIndividualCSV(emp, dataAnal, dataRev);
        setSaveSuccessMsg(`Downloaded performance report for ${emp.name}!`);
        setTimeout(() => setSaveSuccessMsg(''), 4000);
      }
    } catch (e) {
      console.error('Download direct employee report failed', e);
    } finally {
      setIsExportingCSV(false);
    }
  };

  // Report Generator Modal: Generate & View in Screen
  const handleGenerateAndView = () => {
    setTimeframe(genTimeframe);
    if (genTimeframe === 'custom') {
      setStartDate(genStartDate);
      setEndDate(genEndDate);
    }
    if (genScope === 'individual') {
      setViewMode('individual');
      const targetId = genUserId || currentUser.id;
      setSelectedUserId(targetId);
      fetchAnalytics(targetId);
      fetchPerformanceReview(targetId);
      const chosenEmp = usersList.find(u => u.id === targetId)?.name || currentUser.name;
      setSaveSuccessMsg(`Generated Individual Performance Report for ${chosenEmp}!`);
    } else {
      setViewMode('all');
      fetchTeamSummary();
      setSaveSuccessMsg('Generated Team Performance Matrix Report!');
    }
    setShowGeneratorModal(false);
    setTimeout(() => setSaveSuccessMsg(''), 4000);
  };

  // Report Generator Modal: Download/Print PDF
  const handleGenerateAndDownloadPDF = () => {
    setTimeframe(genTimeframe);
    if (genTimeframe === 'custom') {
      setStartDate(genStartDate);
      setEndDate(genEndDate);
    }
    if (genScope === 'individual') {
      setViewMode('individual');
      const targetId = genUserId || currentUser.id;
      setSelectedUserId(targetId);
      fetchAnalytics(targetId);
      fetchPerformanceReview(targetId);
    } else {
      setViewMode('all');
      fetchTeamSummary();
    }
    setShowGeneratorModal(false);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  // Report Generator Modal: Export CSV
  const handleGenerateAndDownloadCSV = async () => {
    setIsExportingCSV(true);
    try {
      if (genScope === 'individual') {
        const targetId = genUserId || currentUser.id;
        const empObj = usersList.find(u => u.id === targetId) || currentUser;
        let url = `/api/analytics/employee?userId=${targetId}&timeframe=${genTimeframe}`;
        if (genTimeframe === 'custom' && genStartDate) {
          url += `&startDate=${genStartDate}&endDate=${genEndDate}`;
        }
        const [resAnal, resRev] = await Promise.all([
          fetch(url),
          fetch(`/api/performance-review?userId=${targetId}`)
        ]);
        const dataAnal = resAnal.ok ? await resAnal.json() : null;
        const dataRev = resRev.ok ? await resRev.json() : null;
        if (dataAnal) {
          handleDownloadIndividualCSV(empObj, dataAnal, dataRev);
          setSaveSuccessMsg(`Exported CSV report for ${empObj.name}!`);
          setTimeout(() => setSaveSuccessMsg(''), 4000);
        }
      } else {
        let url = `/api/analytics/team-summary?timeframe=${genTimeframe}`;
        if (genTimeframe === 'custom' && genStartDate) {
          url += `&startDate=${genStartDate}&endDate=${genEndDate}`;
        }
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          handleDownloadTeamCSV(data);
          setSaveSuccessMsg(`Exported Team Performance Matrix CSV!`);
          setTimeout(() => setSaveSuccessMsg(''), 4000);
        }
      }
    } catch (e) {
      console.error('Export CSV error:', e);
    } finally {
      setIsExportingCSV(false);
      setShowGeneratorModal(false);
    }
  };

  if (!currentUser) return null;

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#14b8a6'];

  const getTimeframeLabel = () => {
    switch (timeframe) {
      case 'today': return "Today's Performance";
      case 'week': return "This Week's Performance";
      case 'month': {
        const found = MONTHS_OF_YEAR.find(m => m.key === selectedMonth);
        return `${found ? found.full : 'This Month'} Performance`;
      }
      case 'quarter':
      case 'current-quarter':
      case 'Q4': return "Current Quarter (Q4 2026) Performance";
      case 'last-quarter':
      case 'Q3': return "Quarter 3 (Q3 2026) Performance";
      case 'Q1': return "Quarter 1 (Jan - Mar 2026) Performance";
      case 'Q2': return "Quarter 2 (Apr - Jun 2026) Performance";
      case 'year': return "This Year's Performance";
      case 'all': return "All-Time Performance";
      case 'custom': return `Custom Range (${new Date(startDate).toLocaleDateString('en-IN')} - ${new Date(endDate).toLocaleDateString('en-IN')})`;
      default: return "Performance Overview";
    }
  };

  // Calculations for Target Achievement & 3-Tier Ratings
  const isQuarterlyTimeframe = timeframe === 'quarter' || timeframe === 'current-quarter' || timeframe === 'last-quarter' || timeframe === 'Q1' || timeframe === 'Q2' || timeframe === 'Q3' || timeframe === 'Q4';
  
  // Assigned target specifically for selected month
  const currentSelectedMonthTarget = reviewData.monthTargets?.[selectedMonth] 
    ? Number(reviewData.monthTargets[selectedMonth]) 
    : (Number(reviewData.monthlyTarget) || 25);

  const monthlyTarget = (timeframe === 'month')
    ? currentSelectedMonthTarget
    : (Number(reviewData.monthlyTarget) || Number(analytics?.metrics?.monthlyTarget) || 25);

  const effectiveTarget = isQuarterlyTimeframe ? (monthlyTarget * 3) : (timeframe === 'year' ? (monthlyTarget * 12) : monthlyTarget);
  const completedDeliverables = Number(analytics?.metrics?.totalDeliverablesCompleted ?? analytics?.metrics?.totalTasks ?? 0);
  const achievementRate = effectiveTarget > 0 ? Math.round((completedDeliverables / effectiveTarget) * 100) : 100;

  // 1. Self-Rating Score Average (/5.0)
  const avgRatingNumber = (
    ((reviewData.ratings?.productivity || 5) +
     (reviewData.ratings?.quality || 5) +
     (reviewData.ratings?.consistency || 5) +
     (reviewData.ratings?.targetAchievement || 5)) / 4
  );
  const avgRating = avgRatingNumber.toFixed(1);

  // 2. Manager-Rating Score Average (/5.0)
  const managerRatings = reviewData.managerRatings || reviewData.adminRatings || { productivity: 5, quality: 5, consistency: 5, targetAchievement: 5 };
  const hasManagerRated = Boolean(reviewData.managerRatedAt || reviewData.adminRatedAt);
  const avgManagerRatingNumber = (
    ((managerRatings?.productivity || 5) +
     (managerRatings?.quality || 5) +
     (managerRatings?.consistency || 5) +
     (managerRatings?.targetAchievement || 5)) / 4
  );
  const avgManagerRating = avgManagerRatingNumber.toFixed(1);

  // 3. Head-Rating Score Average (/5.0)
  const headRatings = reviewData.headRatings || { productivity: 5, quality: 5, consistency: 5, targetAchievement: 5 };
  const hasHeadRated = Boolean(reviewData.headRatedAt);
  const avgHeadRatingNumber = (
    ((headRatings?.productivity || 5) +
     (headRatings?.quality || 5) +
     (headRatings?.consistency || 5) +
     (headRatings?.targetAchievement || 5)) / 4
  );
  const avgHeadRating = avgHeadRatingNumber.toFixed(1);

  // Backward compatibility alias for admin rating
  const hasAdminRated = hasManagerRated;
  const avgAdminRatingNumber = avgManagerRatingNumber;
  const avgAdminRating = avgManagerRating;

  // Self-Rating Max 3 Saves & Rate Lock Calculation
  const selfSubmissionCount = Number(reviewData.selfRatingSubmissionCount) || 0;
  const isSelfLocked = Boolean(reviewData.isSelfRatingLocked) || selfSubmissionCount >= 3;
  const selfSavesRemaining = Math.max(0, 3 - selfSubmissionCount);

  // Status styling for achievement
  let achievementBadge = {
    label: 'Target Exceeded',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
    barBg: 'bg-gradient-to-r from-emerald-500 to-teal-400'
  };
  if (achievementRate < 50) {
    achievementBadge = {
      label: 'Needs Acceleration',
      color: 'text-rose-400',
      bg: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
      barBg: 'bg-gradient-to-r from-rose-500 to-amber-500'
    };
  } else if (achievementRate < 80) {
    achievementBadge = {
      label: 'In Progress',
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
      barBg: 'bg-gradient-to-r from-amber-500 to-yellow-400'
    };
  } else if (achievementRate <= 100) {
    achievementBadge = {
      label: 'On Track',
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400',
      barBg: 'bg-gradient-to-r from-indigo-500 to-purple-500'
    };
  }

  // Filtered employees for team matrix view
  const filteredTeamEmployees = (teamSummary?.employees || []).filter(emp => {
    const matchesDept = departmentFilter === 'all' || emp.department === departmentFilter;
    const matchesSearch = !employeeSearch || 
      emp.name.toLowerCase().includes(employeeSearch.toLowerCase()) ||
      emp.email.toLowerCase().includes(employeeSearch.toLowerCase()) ||
      emp.role.toLowerCase().includes(employeeSearch.toLowerCase());
    return matchesDept && matchesSearch;
  });

  const uniqueDepartments = Array.from(new Set(usersList.map(u => u.department).filter(Boolean)));

  // 3-Way Rating calibration alignment indicators
  const selfVsManagerDiff = Math.abs(avgRatingNumber - avgManagerRatingNumber);
  const managerVsHeadDiff = Math.abs(avgManagerRatingNumber - avgHeadRatingNumber);
  const is3WayAligned = selfVsManagerDiff <= 0.5 && (!hasHeadRated || managerVsHeadDiff <= 0.5);



  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)]">
      <Sidebar />

      <main className="flex-1 flex flex-col min-h-screen overflow-y-auto overflow-x-hidden">
        {/* Header */}
        <header className="h-16 min-h-16 border-b border-[var(--glass-border)] bg-[var(--glass-header)] backdrop-blur-xl px-4 lg:px-8 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-10 print:static print:bg-white print:border-b-2">
          <div>
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2 print:text-black">
              <BarChart2 className="w-4 h-4 text-[var(--primary-light)]" />
              <span>Performance Reports & Appraisals</span>
              {isPrivileged && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-purple-500/20 to-indigo-500/20 border border-purple-500/30 text-purple-300 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-purple-400" />
                  {isSuperAdmin ? 'Super Admin Mode' : 'Admin Mode'}
                </span>
              )}
            </h2>
            <p className="text-[10px] text-[var(--text-muted)] print:text-gray-600">
              {isPrivileged 
                ? 'Super Admin master control: View individual scorecards, assign targets, and review team performance' 
                : 'Track your targets, deliverables achievement, self-evaluation, and next quarter strategic plans'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 print:hidden">
            {isPrivileged && (
              <button
                onClick={() => {
                  setGenScope(viewMode);
                  setGenUserId(selectedUserId || currentUser.id);
                  setGenTimeframe(timeframe);
                  setShowGeneratorModal(true);
                }}
                className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white text-[11px] font-bold py-2 px-3.5 rounded-xl flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                title="Generate custom Team or Individual Report"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Generate Report</span>
              </button>
            )}

            <button
              onClick={() => {
                if (viewMode === 'all') {
                  handleDownloadTeamCSV();
                } else {
                  handleDownloadIndividualCSV();
                }
              }}
              className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              title={viewMode === 'all' ? "Export Team Matrix to CSV" : "Export Individual Report to CSV"}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button 
              onClick={() => window.print()}
              className="bg-[rgba(99,102,241,0.1)] hover:bg-[rgba(99,102,241,0.18)] border border-[var(--primary)] text-[var(--primary-light)] text-[11px] font-bold py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
              title="Download or Print PDF"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          </div>
        </header>

        <div className="p-8 space-y-6">

          {/* Print-Only Professional Cover Header */}
          <div className="hidden print:block mb-8 p-6 border-b-2 border-black bg-white text-black">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-black">CREATIVE PRODUCTIVITY PLATFORM</h1>
                <h2 className="text-base font-bold text-gray-800 mt-1">
                  {viewMode === 'all' 
                    ? 'Team Performance & Appraisal Matrix' 
                    : `Individual Performance Report: ${targetUserObj?.name || currentUser.name}`}
                </h2>
                <p className="text-xs text-gray-600 mt-1">
                  Department: {targetUserObj?.department || 'Creative Team'} • Role: {targetUserObj?.role || 'Member'} • Employee ID: {targetUserObj?.employeeId || 'N/A'}
                </p>
              </div>
              <div className="text-right text-xs text-gray-700 space-y-1">
                <p className="font-bold">Timeframe: {getTimeframeLabel()}</p>
                <p>Report Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                <p>Generated By: {currentUser.name} ({currentUser.role})</p>
              </div>
            </div>
          </div>

          {/* PRIVILEGED CONTROLS: Super Admin View Mode & Employee Switcher */}
          {isPrivileged && (
            <div className="p-4 rounded-2xl glass-panel bg-gradient-to-r from-[rgba(99,102,241,0.06)] via-[rgba(168,85,247,0.06)] to-[rgba(7,7,15,0.6)] border border-[var(--primary)]/30 space-y-3.5 print:hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                
                {/* View Mode Switcher: Individual vs All Team Matrix & Report Generator */}
                <div className="flex items-center gap-1.5 bg-[#0d0d1f] border border-[var(--glass-border)] p-1 rounded-xl flex-wrap">
                  <button
                    onClick={() => setViewMode('individual')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'individual'
                        ? 'bg-[var(--primary)] text-white shadow-md'
                        : 'text-[var(--text-secondary)] hover:text-white'
                    }`}
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    <span>Individual Employee Report</span>
                  </button>

                  <button
                    onClick={() => setViewMode('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'all'
                        ? 'bg-[var(--primary)] text-white shadow-md'
                        : 'text-[var(--text-secondary)] hover:text-white'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>All Reports (Team Matrix)</span>
                  </button>

                  <button
                    onClick={() => {
                      setGenScope(viewMode);
                      setGenUserId(selectedUserId || currentUser.id);
                      setGenTimeframe(timeframe);
                      setShowGeneratorModal(true);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer bg-gradient-to-r from-purple-600/30 to-indigo-600/30 border border-purple-500/40 text-purple-200 hover:text-white hover:border-purple-400 shadow-sm"
                    title="Open Report Generator Wizard"
                  >
                    <Sliders className="w-3.5 h-3.5 text-amber-300" />
                    <span>Report Generator</span>
                  </button>

                  {isPrivileged && (
                    <button
                      onClick={() => handleOpenTargetManagerModal()}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer bg-gradient-to-r from-emerald-600/30 to-teal-600/30 border border-emerald-500/40 text-emerald-200 hover:text-white hover:border-emerald-400 shadow-sm"
                      title="Super Admin: Set Monthly Targets individual and month-wise across ecosystem"
                    >
                      <Target className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Target Ecosystem Manager</span>
                    </button>
                  )}
                </div>

                {/* Individual Employee Selector Dropdown (Active when viewMode === 'individual') */}
                {viewMode === 'individual' && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Select Employee:
                    </span>
                    <select
                      value={selectedUserId || ''}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="bg-[#111127] border border-[var(--primary)]/50 text-white text-xs font-bold py-2 px-3 rounded-xl focus:outline-none focus:border-[var(--primary-light)] cursor-pointer shadow-inner min-w-[220px]"
                    >
                      <option value={currentUser.id}>👤 {currentUser.name} (My Self - {currentUser.role})</option>
                      <optgroup label="── All Team Members ──">
                        {usersList.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} — {u.department || 'General'} ({u.role})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                )}
              </div>

              {/* Active Profile Info Banner when in Individual View */}
              {viewMode === 'individual' && targetUserObj && (
                <div className="p-3 bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-xs shadow-md">
                      {targetUserObj.name ? targetUserObj.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-white text-sm">{targetUserObj.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[rgba(99,102,241,0.15)] text-[var(--primary-light)] font-bold">
                          {targetUserObj.department || 'Creative Team'}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-[var(--text-secondary)] font-semibold">
                          {targetUserObj.role}
                        </span>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {targetUserObj.email} {targetUserObj.employeeId ? `• Emp ID: ${targetUserObj.employeeId}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => window.print()}
                      className="bg-[rgba(99,102,241,0.12)] hover:bg-[rgba(99,102,241,0.25)] border border-[var(--primary)]/40 text-[var(--primary-light)] text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                      title="Download or Print this employee's individual report as PDF"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                    <button
                      onClick={() => handleDownloadIndividualCSV()}
                      className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                      title="Download this employee's complete metrics and task logs as CSV"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download CSV</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Controls / Filter Bar (Timeframe, Custom Date Range) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-2xl glass-panel bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)] print:hidden">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-[#111127] border border-[var(--glass-border)] px-3 py-2 rounded-xl">
                <Calendar className="w-4 h-4 text-[var(--primary-light)]" />
                <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Timeframe:</span>
                <select 
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  className="bg-transparent text-xs text-white focus:outline-none font-bold cursor-pointer"
                >
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">Selected Month ({MONTHS_OF_YEAR.find(m => m.key === selectedMonth)?.short || 'Month'})</option>
                  <option value="quarter">Current Quarter (Q4 2026)</option>
                  <option value="last-quarter">Last Quarter (Q3 2026)</option>
                  <option value="Q1">Quarter 1 (Jan – Mar 2026)</option>
                  <option value="Q2">Quarter 2 (Apr – Jun 2026)</option>
                  <option value="Q3">Quarter 3 (Jul – Sep 2026)</option>
                  <option value="Q4">Quarter 4 (Oct – Dec 2026)</option>
                  <option value="year">Full Year (2026)</option>
                  <option value="all">All Time</option>
                  <option value="custom">Custom Date Range</option>
                </select>
              </div>

              {/* Explicit Month Selector dropdown when timeframe === 'month' */}
              {timeframe === 'month' && (
                <div className="flex items-center gap-2 bg-[#111127] border border-[var(--primary)]/40 px-3 py-2 rounded-xl">
                  <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Month:</span>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="bg-transparent text-xs text-white focus:outline-none font-bold cursor-pointer"
                  >
                    {MONTHS_OF_YEAR.map((m) => (
                      <option key={m.key} value={m.key} className="bg-[#111127] text-white">
                        {m.full} ({m.quarter})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Custom Date Inputs */}
              {timeframe === 'custom' && (
                <form onSubmit={handleApplyCustomRange} className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 bg-[#111127] border border-[var(--glass-border)] px-3 py-1.5 rounded-xl">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">From:</span>
                    <input 
                      type="date" 
                      value={startDate}
                      required
                      onChange={(e) => setStartDate(e.target.value)}
                      className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
                    />
                  </div>

                  <span className="text-[var(--text-muted)] text-xs">to</span>

                  <div className="flex items-center gap-1.5 bg-[#111127] border border-[var(--glass-border)] px-3 py-1.5 rounded-xl">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">To:</span>
                    <input 
                      type="date" 
                      value={endDate}
                      required
                      onChange={(e) => setEndDate(e.target.value)}
                      className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
                    />
                  </div>

                  <button
                    type="submit"
                    className="bg-[var(--primary)] hover:bg-[var(--primary-light)] text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer"
                  >
                    Apply Range
                  </button>
                </form>
              )}
            </div>

            <div className="text-xs font-medium text-[var(--primary-light)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <span>{getTimeframeLabel()}</span>
            </div>
          </div>

          {/* Success Message Banner */}
          {saveSuccessMsg && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between gap-3 text-xs text-emerald-400 animate-in fade-in duration-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-semibold">{saveSuccessMsg}</span>
              </div>
              <button onClick={() => setSaveSuccessMsg('')} className="text-emerald-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              MODE B: ALL REPORTS / TEAM PERFORMANCE MATRIX (SUPER ADMIN)
              ════════════════════════════════════════════════════════════════ */}
          {viewMode === 'all' && isPrivileged ? (
            <div className="space-y-6">
              {teamLoading || !teamSummary ? (
                <div className="flex flex-col items-center justify-center h-64 space-y-3">
                  <div className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs text-[var(--text-muted)]">Loading team performance matrix...</p>
                </div>
              ) : (
                <>
                  {/* Executive KPI Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between">
                      <div className="flex justify-between items-start mb-3">
                        <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
                          <Users className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-purple-500/10 text-purple-400">Team Size</span>
                      </div>
                      <h3 className="text-3xl font-extrabold text-white leading-none">{teamSummary.summary.totalEmployees}</h3>
                      <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">Active Employees</p>
                    </div>

                    <div className="p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between">
                      <div className="flex justify-between items-start mb-3">
                        <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400">Completed</span>
                      </div>
                      <h3 className="text-3xl font-extrabold text-white leading-none">{teamSummary.summary.totalDeliverables}</h3>
                      <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">Total Deliverables ({timeframe})</p>
                    </div>

                    <div className="p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between">
                      <div className="flex justify-between items-start mb-3">
                        <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
                          <Award className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-indigo-500/10 text-indigo-400">Company Avg</span>
                      </div>
                      <h3 className="text-3xl font-extrabold text-white leading-none">{teamSummary.summary.avgAchievementRate}%</h3>
                      <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">Team Target Achievement Rate</p>
                    </div>

                    <div className="p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between">
                      <div className="flex justify-between items-start mb-3">
                        <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                          <Clock className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-amber-500/10 text-amber-400">Total Effort</span>
                      </div>
                      <h3 className="text-3xl font-extrabold text-white leading-none">{teamSummary.summary.totalHours} <span className="text-sm font-medium text-[var(--text-muted)]">hrs</span></h3>
                      <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">Total Team Work Time</p>
                    </div>
                  </div>

                  {/* Team Filter & Search Controls */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)]">
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <div className="relative flex-1 sm:w-64">
                        <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={employeeSearch}
                          onChange={(e) => setEmployeeSearch(e.target.value)}
                          placeholder="Search employee name, role..."
                          className="w-full bg-[#111127] border border-[var(--glass-border)] rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-[var(--primary)]"
                        />
                      </div>

                      <select
                        value={departmentFilter}
                        onChange={(e) => setDepartmentFilter(e.target.value)}
                        className="bg-[#111127] border border-[var(--glass-border)] rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
                      >
                        <option value="all">All Departments</option>
                        {uniqueDepartments.map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    <span className="text-[11px] text-[var(--text-muted)]">
                      Showing {filteredTeamEmployees.length} of {teamSummary.employees.length} team members
                    </span>
                  </div>

                  {/* Company Performance Matrix Table with Both Ratings */}
                  <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <Users className="w-4 h-4 text-[var(--primary-light)]" />
                        <span>All Employee Performance & Appraisal Scorecard</span>
                      </h3>

                      <div className="flex items-center gap-2 flex-wrap print:hidden">
                        <button
                          onClick={() => window.print()}
                          className="bg-[rgba(99,102,241,0.1)] hover:bg-[rgba(99,102,241,0.2)] border border-[var(--primary)]/40 text-[var(--primary-light)] text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                          title="Print or Download Full Team Matrix as PDF"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print Team PDF</span>
                        </button>
                        <button
                          onClick={() => handleDownloadTeamCSV()}
                          className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                          title="Download Full Team Matrix as CSV"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Export Team CSV</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-[var(--glass-border)]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[rgba(0,0,0,0.35)]">
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Employee</th>
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">
                              {isQuarterlyTimeframe ? 'Quarter Target' : 'Assigned Target'}
                            </th>
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Completed</th>
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Achievement Rate (%)</th>
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Hours Worked</th>
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Self-Rating</th>
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Manager-Rating</th>
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Head-Rating</th>
                            <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--glass-border)]">
                          {filteredTeamEmployees.length === 0 ? (
                            <tr>
                              <td colSpan={9} className="text-center p-8 text-[var(--text-muted)]">
                                No employees found matching the filters.
                              </td>
                            </tr>
                          ) : (
                            filteredTeamEmployees.map((emp) => {
                              const empAch = emp.achievementRate;
                              let achBadgeClass = "bg-emerald-500/10 border-emerald-500/30 text-emerald-400";
                              let achLabel = "Exceeded";
                              if (empAch < 50) {
                                achBadgeClass = "bg-rose-500/10 border-rose-500/30 text-rose-400";
                                achLabel = "Attention";
                              } else if (empAch < 80) {
                                achBadgeClass = "bg-amber-500/10 border-amber-500/30 text-amber-400";
                                achLabel = "In Progress";
                              } else if (empAch <= 100) {
                                achBadgeClass = "bg-indigo-500/10 border-indigo-500/30 text-indigo-400";
                                achLabel = "On Track";
                              }

                              return (
                                <tr key={emp.id} className="hover:bg-[rgba(255,255,255,0.015)] transition-all">
                                  <td className="p-3.5">
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-xs">
                                        {emp.name.charAt(0).toUpperCase()}
                                      </div>
                                      <div>
                                        <span className="font-bold text-white block">{emp.name}</span>
                                        <span className="text-[10px] text-[var(--text-muted)] block">
                                          {emp.department} • {emp.role}
                                        </span>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="p-3.5 text-white font-extrabold">
                                    {isQuarterlyTimeframe ? (emp.monthlyTarget * 3) : emp.monthlyTarget} <span className="text-[10px] font-normal text-[var(--text-muted)]">{isQuarterlyTimeframe ? 'tasks (Qtr)' : 'tasks/mo'}</span>
                                  </td>

                                  <td className="p-3.5 text-white font-extrabold">
                                    {emp.completedDeliverables}
                                  </td>

                                  <td className="p-3.5">
                                    <div className="space-y-1.5 min-w-[130px]">
                                      <div className="flex items-center justify-between text-[11px] font-bold">
                                        <span className="text-white">{empAch}%</span>
                                        <span className={`text-[9px] px-1.5 py-0.2 rounded border ${achBadgeClass}`}>
                                          {achLabel}
                                        </span>
                                      </div>
                                      <div className="w-full bg-[rgba(255,255,255,0.06)] h-1.5 rounded-full overflow-hidden">
                                        <div 
                                          className={`h-full rounded-full ${empAch >= 100 ? 'bg-emerald-400' : empAch >= 80 ? 'bg-indigo-400' : empAch >= 50 ? 'bg-amber-400' : 'bg-rose-400'}`}
                                          style={{ width: `${Math.min(100, empAch)}%` }}
                                        ></div>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="p-3.5">
                                    <span className="text-white font-bold">{emp.totalHours} hrs</span>
                                    <span className="text-[10px] text-[var(--text-muted)] block">({emp.activeDays} active days)</span>
                                  </td>

                                  <td className="p-3.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <div className="flex items-center gap-1">
                                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                        <span className="font-extrabold text-white">{emp.avgRating}</span>
                                        <span className="text-[10px] text-[var(--text-muted)]">/ 5.0</span>
                                      </div>
                                      {emp.isSelfRatingLocked ? (
                                        <span className="px-1.5 py-0.2 rounded bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[9px] font-bold flex items-center gap-0.5" title="Rate locked (3/3 saves used)">
                                          <Lock className="w-2.5 h-2.5" />
                                          Locked
                                        </span>
                                      ) : (
                                        <span className="text-[9px] text-[var(--text-muted)]" title="Saves used">
                                          ({emp.selfRatingSubmissionCount || 0}/3)
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  {/* Manager-Rating Column */}
                                  <td className="p-3.5">
                                    {emp.avgManagerRating ? (
                                      <div className="flex items-center gap-1">
                                        <Star className="w-3.5 h-3.5 fill-sky-400 text-sky-400" />
                                        <span className="font-extrabold text-sky-300">{emp.avgManagerRating}</span>
                                        <span className="text-[10px] text-[var(--text-muted)]">/ 5.0</span>
                                      </div>
                                    ) : emp.avgAdminRating ? (
                                      <div className="flex items-center gap-1">
                                        <Star className="w-3.5 h-3.5 fill-sky-400 text-sky-400" />
                                        <span className="font-extrabold text-sky-300">{emp.avgAdminRating}</span>
                                        <span className="text-[10px] text-[var(--text-muted)]">/ 5.0</span>
                                      </div>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-300 text-[10px]">
                                        Pending
                                      </span>
                                    )}
                                  </td>

                                  {/* Head-Rating Column */}
                                  <td className="p-3.5">
                                    {emp.avgHeadRating ? (
                                      <div className="flex items-center gap-1">
                                        <Star className="w-3.5 h-3.5 fill-purple-400 text-purple-400" />
                                        <span className="font-extrabold text-purple-300">{emp.avgHeadRating}</span>
                                        <span className="text-[10px] text-[var(--text-muted)]">/ 5.0</span>
                                      </div>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20 text-purple-300 text-[10px]">
                                        Pending
                                      </span>
                                    )}
                                  </td>

                                  <td className="p-3.5 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5 justify-end">
                                      <button
                                        onClick={() => handleSwitchToEmployee(emp.id)}
                                        className="bg-[rgba(99,102,241,0.1)] hover:bg-[var(--primary)] text-[var(--primary-light)] hover:text-white border border-[var(--primary)] text-[10px] font-bold px-2.5 py-1.5 rounded-xl transition-all cursor-pointer inline-flex items-center gap-1"
                                        title="View Employee Performance Report"
                                      >
                                        <Eye className="w-3 h-3" />
                                        <span>View</span>
                                      </button>

                                      <button
                                        onClick={() => handleDownloadDirectEmployeeReport(emp)}
                                        disabled={isExportingCSV}
                                        className="bg-emerald-500/10 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 hover:text-white text-[10px] font-bold px-2.5 py-1.5 rounded-xl transition-all cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                                        title="Download Individual Performance Report CSV"
                                      >
                                        <Download className="w-3 h-3" />
                                        <span>Download</span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (

            /* ════════════════════════════════════════════════════════════════
               MODE A: INDIVIDUAL EMPLOYEE PERFORMANCE & APPRAISAL REPORT
               ════════════════════════════════════════════════════════════════ */
            <>
              {loading || !analytics ? (
                <div className="flex flex-col items-center justify-center h-64 space-y-3">
                  <div className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Loading performance metrics for {targetUserObj?.name || 'employee'}...
                  </p>
                </div>
              ) : (
                <>
                  {/* SECTION 1: Performance Target & Deliverables Core KPI Cards (6 Pillars) */}
                  <div className="space-y-4">
                    {/* Month Selector Bar & Assigned Target Tracker */}
                    <div className="p-4 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div>
                          <h3 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-purple-400" />
                            <span>Select Month & Set Monthly Target & Deliverables</span>
                            {isPrivileged && targetUserObj && (
                              <span className="text-[10px] font-normal text-indigo-400">
                                ({targetUserObj.name})
                              </span>
                            )}
                          </h3>
                          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                            Select any month to inspect deliverables, set assigned monthly target quotas, and view monthly completion rates.
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Active Month:</span>
                          <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#111127] border border-purple-500/40 text-purple-300 shadow-sm flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3 text-amber-300" />
                            {MONTHS_OF_YEAR.find(m => m.key === selectedMonth)?.full || selectedMonth}
                          </span>
                        </div>
                      </div>

                      {/* 12 Months Interactive Pills Selector */}
                      <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
                        {MONTHS_OF_YEAR.map((m) => {
                          const isSelected = selectedMonth === m.key;
                          const mStat = (analytics?.monthlyStats || []).find(s => s.monthKey === m.key);
                          const mTargetVal = reviewData.monthTargets?.[m.key] || mStat?.target || reviewData.monthlyTarget || 25;
                          const mDeliv = mStat?.completedDeliverables || 0;

                          return (
                            <button
                              key={m.key}
                              onClick={() => {
                                setSelectedMonth(m.key);
                                setTimeframe('month');
                              }}
                              className={`p-2 rounded-xl text-center transition-all cursor-pointer border flex flex-col items-center justify-between min-h-[58px] ${
                                isSelected
                                  ? 'bg-gradient-to-b from-purple-600 to-indigo-700 text-white border-purple-400 shadow-lg ring-1 ring-purple-400/50 scale-[1.03]'
                                  : 'bg-[#0f0f23] hover:bg-[#161633] text-gray-300 border-[var(--glass-border)]'
                              }`}
                              title={`${m.full} — Target: ${mTargetVal}, Completed: ${mDeliv}`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className={`text-[9px] font-extrabold uppercase ${isSelected ? 'text-purple-200' : 'text-gray-500'}`}>
                                  {m.quarter}
                                </span>
                                {mStat?.isCurrent && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" title="Current Month"></span>
                                )}
                              </div>
                              <span className="text-xs font-extrabold">{m.short}</span>
                              <span className={`text-[9px] font-semibold mt-0.5 ${isSelected ? 'text-purple-100' : 'text-gray-400'}`}>
                                {mDeliv}/{mTargetVal}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 6 Core KPI Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                      {/* Card 1: Monthly Targets */}
                      <div className="p-4 sm:p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between relative overflow-hidden group">
                        <div className="flex justify-between items-start mb-3">
                          <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
                            <Target className="w-4 h-4" />
                          </div>
                          
                          {editingTarget ? (
                            <div className="flex items-center gap-1">
                              <button 
                                onClick={handleSaveTargetInline}
                                className="p-1 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/40 rounded-lg transition-all cursor-pointer"
                                title="Save Target"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={() => { setEditingTarget(false); setTempTarget(monthlyTarget); }}
                                className="p-1 bg-gray-700 text-gray-300 hover:bg-gray-600 rounded-lg transition-all cursor-pointer"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => {
                                setTempTarget(monthlyTarget);
                                setEditingTarget(true);
                              }}
                              className="text-[10px] text-[var(--text-muted)] hover:text-white flex items-center gap-1 bg-[#111127] px-2 py-1 rounded-lg border border-[var(--glass-border)] transition-all cursor-pointer print:hidden"
                              title={isPrivileged ? "Set target assigned for this employee and month" : "Set target assigned for each month"}
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>Set Target</span>
                            </button>
                          )}
                        </div>

                        <div>
                          {editingTarget ? (
                            <div className="space-y-2 my-1">
                              <div className="flex items-center gap-2">
                                <input 
                                  type="number" 
                                  min="1"
                                  max="500"
                                  value={tempTarget}
                                  onChange={(e) => setTempTarget(e.target.value)}
                                  className="w-20 bg-[#111127] border border-[var(--primary)] px-2 py-1 rounded-lg text-xl font-extrabold text-white focus:outline-none"
                                  autoFocus
                                />
                                <span className="text-xs text-[var(--text-muted)] font-bold">tasks</span>
                              </div>
                              {isPrivileged && (
                                <label className="flex items-center gap-1.5 cursor-pointer text-[10px] text-amber-300 font-bold select-none bg-amber-500/10 px-2 py-1 rounded-lg border border-amber-500/20">
                                  <input
                                    type="checkbox"
                                    checked={applyToAllChecked}
                                    onChange={(e) => setApplyToAllChecked(e.target.checked)}
                                    className="rounded border-gray-600 text-amber-500 focus:ring-0 cursor-pointer w-3 h-3"
                                  />
                                  <span>Apply to ALL Employees</span>
                                </label>
                              )}
                            </div>
                          ) : (
                            <div>
                              <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-none">
                                {isQuarterlyTimeframe ? effectiveTarget : monthlyTarget} <span className="text-xs font-medium text-[var(--text-muted)]">tasks</span>
                              </h3>
                              {isQuarterlyTimeframe && (
                                <p className="text-[10px] text-purple-300 font-semibold mt-1">
                                  ({monthlyTarget}/mo × 3 months)
                                </p>
                              )}
                            </div>
                          )}
                          <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">
                            {isQuarterlyTimeframe ? 'Quarterly Target' : `Monthly Target (${MONTHS_OF_YEAR.find(m => m.key === selectedMonth)?.short || 'Month'})`}
                          </p>
                        </div>
                      </div>

                      {/* Card 2: Total Deliverables Completed */}
                      <div className="p-4 sm:p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between">
                        <div className="flex justify-between items-start mb-3">
                          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                            {isQuarterlyTimeframe ? 'Quarter Total' : 'Period Total'}
                          </span>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-none">
                              {completedDeliverables}
                            </h3>
                            <span className="text-xs text-[var(--text-muted)] font-medium">
                              / {effectiveTarget}
                            </span>
                          </div>
                          <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">
                            Completed Deliverables
                          </p>
                        </div>
                      </div>

                      {/* Card 3: Target Achievement Rate (%) */}
                      <div className="p-4 sm:p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between">
                        <div className="flex justify-between items-start mb-3">
                          <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
                            <Award className="w-4 h-4" />
                          </div>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${achievementBadge.bg}`}>
                            {achievementBadge.label}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-none">
                            {achievementRate}%
                          </h3>

                          {/* Progress Bar */}
                          <div className="w-full bg-[rgba(255,255,255,0.06)] h-1.5 mt-2.5 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-700 ${achievementBadge.barBg}`} 
                              style={{ width: `${Math.min(100, achievementRate)}%` }}
                            ></div>
                          </div>

                          <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">
                            Achievement Rate (%)
                          </p>
                        </div>
                      </div>

                      {/* Card 4: Self-Rating Score */}
                      <div className="p-4 sm:p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between relative overflow-hidden">
                        <div className="flex justify-between items-start mb-3">
                          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                            <Star className="w-4 h-4 fill-amber-400" />
                          </div>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400">
                            Self-Score
                          </span>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <h3 className="text-2xl sm:text-3xl font-extrabold text-amber-400 leading-none">
                              {avgRating} <span className="text-xs font-medium text-[var(--text-muted)]">/ 5.0</span>
                            </h3>
                          </div>

                          <div className="flex items-center gap-0.5 mt-2">
                            {[1, 2, 3, 4, 5].map((st) => (
                              <Star 
                                key={st}
                                className={`w-3 h-3 ${avgRatingNumber >= st ? 'fill-amber-400 text-amber-400' : 'text-gray-600'}`}
                              />
                            ))}
                          </div>

                          <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">
                            Self-Rating Score
                          </p>
                        </div>
                      </div>

                      {/* Card 5: Manager-Rating Score */}
                      <div className="p-4 sm:p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between relative overflow-hidden">
                        <div className="flex justify-between items-start mb-3">
                          <div className="p-2 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
                            <UserCheck className="w-4 h-4" />
                          </div>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-300">
                            Manager
                          </span>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <h3 className="text-2xl sm:text-3xl font-extrabold text-sky-300 leading-none">
                              {hasManagerRated ? avgManagerRating : '—'} <span className="text-xs font-medium text-[var(--text-muted)]">/ 5.0</span>
                            </h3>
                          </div>

                          <div className="flex items-center gap-0.5 mt-2">
                            {[1, 2, 3, 4, 5].map((st) => (
                              <Star 
                                key={st}
                                className={`w-3 h-3 ${hasManagerRated && avgManagerRatingNumber >= st ? 'fill-sky-400 text-sky-400' : 'text-gray-600'}`}
                              />
                            ))}
                          </div>

                          <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">
                            Manager-Rating
                          </p>
                        </div>
                      </div>

                      {/* Card 6: Head-Rating Score */}
                      <div className="p-4 sm:p-5 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between relative overflow-hidden">
                        <div className="flex justify-between items-start mb-3">
                          <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20 text-purple-300">
                            Head
                          </span>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <h3 className="text-2xl sm:text-3xl font-extrabold text-purple-300 leading-none">
                              {hasHeadRated ? avgHeadRating : '—'} <span className="text-xs font-medium text-[var(--text-muted)]">/ 5.0</span>
                            </h3>
                          </div>

                          <div className="flex items-center gap-0.5 mt-2">
                            {[1, 2, 3, 4, 5].map((st) => (
                              <Star 
                                key={st}
                                className={`w-3 h-3 ${hasHeadRated && avgHeadRatingNumber >= st ? 'fill-purple-400 text-purple-400' : 'text-gray-600'}`}
                              />
                            ))}
                          </div>

                          <p className="text-[10px] text-[var(--text-muted)] mt-2 font-semibold uppercase tracking-wider">
                            Head-Rating Score
                          </p>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* 3-Way Rating Calibration & Alignment Overview Banner */}
                  {(hasManagerRated || hasHeadRated) && (
                    <div className="p-3.5 bg-gradient-to-r from-amber-500/5 via-sky-500/5 to-purple-500/5 border border-[var(--glass-border)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Scale className="w-4 h-4 text-indigo-400 shrink-0" />
                        <span className="text-white font-semibold">
                          3-Tier Appraisal Alignment:
                        </span>
                        <span className="text-amber-400 font-bold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                          Self: {avgRating} / 5.0
                        </span>
                        <span className="text-gray-500 font-bold">vs</span>
                        <span className="text-sky-400 font-bold px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                          Manager: {hasManagerRated ? `${avgManagerRating} / 5.0` : 'Pending'}
                        </span>
                        <span className="text-gray-500 font-bold">vs</span>
                        <span className="text-purple-300 font-bold px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20">
                          Head: {hasHeadRated ? `${avgHeadRating} / 5.0` : 'Pending'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {is3WayAligned ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Consensus Aligned Evaluation
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-[10px] font-bold flex items-center gap-1">
                            <Activity className="w-3 h-3" />
                            Multi-Tier Appraisal Active
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* General Work Effort KPI Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="p-4 rounded-xl glass-panel bg-[rgba(255,255,255,0.015)] border border-[var(--glass-border)] flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider block">Logged Effort</span>
                        <h4 className="text-xl font-extrabold text-white mt-0.5">{analytics.metrics.totalHours} <span className="text-xs font-normal text-[var(--text-muted)]">hours</span></h4>
                        <span className="text-[10px] text-[var(--text-secondary)]">{analytics.metrics.workingDays || 0} active logging days</span>
                      </div>
                      <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
                        <Clock className="w-5 h-5" />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl glass-panel bg-[rgba(255,255,255,0.015)] border border-[var(--glass-border)] flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider block">Avg Daily Hours</span>
                        <h4 className="text-xl font-extrabold text-white mt-0.5">{analytics.metrics.avgDailyHours} <span className="text-xs font-normal text-[var(--text-muted)]">h / day</span></h4>
                        <span className="text-[10px] text-emerald-400 font-semibold">Productivity Score: {analytics.metrics.productivityScore}/100</span>
                      </div>
                      <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl">
                        <TrendingUp className="w-5 h-5" />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl glass-panel bg-[rgba(255,255,255,0.015)] border border-[var(--glass-border)] flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider block">OKR Goals Progress</span>
                        <h4 className="text-xl font-extrabold text-white mt-0.5">{analytics.metrics.okrProgress}%</h4>
                        <span className="text-[10px] text-[var(--text-secondary)]">Quarterly strategic key results</span>
                      </div>
                      <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl">
                        <Target className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  {/* ════════════════════════════════════════════════════════════════
                      SECTION: TOTAL 4 QUARTERS PERFORMANCE & DELIVERABLES (Q1, Q2, Q3, Q4)
                      ════════════════════════════════════════════════════════════════ */}
                  {(analytics?.allQuarters || analytics?.quarterlyComparison) && (
                    <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] space-y-6">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Layers className="w-5 h-5 text-indigo-400" />
                            <h3 className="text-sm font-extrabold text-white">
                              Total 4 Quarters Performance & Target Deliverables (Q1, Q2, Q3, Q4)
                            </h3>
                            {isPrivileged && targetUserObj && (
                              <span className="text-xs font-normal text-indigo-300">
                                ({targetUserObj.name})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--text-muted)] mt-1">
                            Quarterly breakdown of assigned target quotas, completed deliverables, achievement rates, and logged effort across all four quarters of 2026.
                          </p>
                        </div>

                        {/* Quick filter buttons to switch timeframe directly */}
                        <div className="flex items-center gap-1.5 flex-wrap print:hidden">
                          {['q1', 'q2', 'q3', 'q4'].map((qKey) => (
                            <button
                              key={qKey}
                              onClick={() => setTimeframe(qKey)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                                timeframe === qKey
                                  ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/20'
                                  : 'bg-[rgba(255,255,255,0.03)] border-[var(--glass-border)] text-[var(--text-muted)] hover:text-white hover:bg-[rgba(255,255,255,0.07)]'
                              }`}
                            >
                              <span>{qKey.toUpperCase()} Logs</span>
                            </button>
                          ))}
                          <button
                            onClick={() => setTimeframe('year-2026')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                              timeframe === 'year-2026'
                                ? 'bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-500/20'
                                : 'bg-[rgba(255,255,255,0.03)] border-[var(--glass-border)] text-[var(--text-muted)] hover:text-white hover:bg-[rgba(255,255,255,0.07)]'
                            }`}
                          >
                            <span>Full Year 2026</span>
                          </button>
                        </div>
                      </div>

                      {/* 4-QUARTER GRID (Q1, Q2, Q3, Q4) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                        {(analytics.allQuarters || [
                          analytics.quarterlyComparison?.lastQuarter,
                          analytics.quarterlyComparison?.currentQuarter
                        ].filter(Boolean)).map((q) => {
                          const isSelectedTimeframe = timeframe === q.key?.toLowerCase();
                          const isHighAchievement = q.achievementRate >= 100;
                          const isGoodAchievement = q.achievementRate >= 80;

                          return (
                            <div
                              key={q.key || q.label}
                              className={`p-4 rounded-xl border flex flex-col justify-between space-y-4 transition-all relative overflow-hidden ${
                                q.isCurrent
                                  ? 'bg-gradient-to-br from-purple-500/10 via-[rgba(13,13,31,0.8)] to-[rgba(7,7,15,0.9)] border-purple-500/40 shadow-lg shadow-purple-500/10 ring-1 ring-purple-500/20'
                                  : q.isPast
                                  ? 'bg-gradient-to-br from-emerald-500/5 via-[rgba(13,13,31,0.6)] to-[rgba(7,7,15,0.8)] border-emerald-500/20'
                                  : 'bg-[rgba(255,255,255,0.02)] border-[var(--glass-border)]'
                              } ${isSelectedTimeframe ? 'ring-2 ring-indigo-400' : ''}`}
                            >
                              <div className="space-y-3">
                                {/* Header: Quarter Key & Status */}
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                                        q.isCurrent
                                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                                          : (q.isPast || q.isClosed)
                                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                          : 'bg-gray-500/15 text-gray-400 border-gray-500/30'
                                      }`}>
                                        {q.isCurrent ? 'Current' : (q.isPast || q.isClosed) ? 'Closed' : 'Upcoming'}
                                      </span>
                                      <span className="text-xs font-bold text-white">{q.key || q.shortLabel || `Q${q.quarter}`}</span>
                                    </div>
                                    <h4 className="text-sm font-bold text-white mt-1">
                                      {q.months || q.label}
                                    </h4>
                                  </div>

                                  <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-md border shrink-0 ${
                                    isHighAchievement
                                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                      : isGoodAchievement
                                      ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
                                      : q.completedDeliverables > 0
                                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                                      : 'bg-gray-500/10 border-gray-500/20 text-gray-400'
                                  }`}>
                                    {q.status || (isHighAchievement ? 'Exceeded' : isGoodAchievement ? 'Achieved' : 'In Progress')}
                                  </span>
                                </div>

                                {/* Numbers: Deliverables vs Quota */}
                                <div className="p-3 rounded-xl bg-[#0a0a18] border border-[var(--glass-border)] space-y-2">
                                  <div className="flex items-baseline justify-between">
                                    <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">
                                      Deliverables
                                    </span>
                                    <div className="flex items-baseline gap-1">
                                      <span className="text-xl font-extrabold text-white">
                                        {q.completedDeliverables}
                                      </span>
                                      <span className="text-xs text-[var(--text-muted)]">
                                        / {q.quarterTarget || q.target || 75}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-baseline justify-between">
                                    <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">
                                      Achievement
                                    </span>
                                    <span className={`text-base font-extrabold ${
                                      isHighAchievement ? 'text-emerald-400' : isGoodAchievement ? 'text-indigo-300' : 'text-amber-400'
                                    }`}>
                                      {q.achievementRate}%
                                    </span>
                                  </div>

                                  {/* Progress bar */}
                                  <div className="w-full bg-[rgba(255,255,255,0.06)] h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all duration-500 ${
                                        isHighAchievement
                                          ? 'bg-emerald-400'
                                          : isGoodAchievement
                                          ? 'bg-indigo-500'
                                          : 'bg-gradient-to-r from-purple-500 to-amber-400'
                                      }`}
                                      style={{ width: `${Math.min(100, q.achievementRate)}%` }}
                                    ></div>
                                  </div>
                                </div>

                                {/* Effort Stats */}
                                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                                  <div className="p-2 rounded-lg bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)]">
                                    <span className="text-[9px] text-[var(--text-muted)] uppercase font-bold block">Effort</span>
                                    <span className="text-xs font-bold text-white mt-0.5 block">{q.totalHours} hrs</span>
                                  </div>
                                  <div className="p-2 rounded-lg bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)]">
                                    <span className="text-[9px] text-[var(--text-muted)] uppercase font-bold block">Active Days</span>
                                    <span className="text-xs font-bold text-white mt-0.5 block">{q.activeDays} days</span>
                                  </div>
                                </div>
                              </div>

                              {/* Card Footer: Filter by this quarter button */}
                              <div className="pt-2 border-t border-[var(--glass-border)] flex items-center justify-between">
                                <span className="text-[10px] text-[var(--text-muted)]">
                                  {q.quarterTarget - q.completedDeliverables > 0
                                    ? `${q.quarterTarget - q.completedDeliverables} rem.`
                                    : 'Quota Met'}
                                </span>
                                <button
                                  onClick={() => setTimeframe(q.key.toLowerCase())}
                                  className={`text-[10px] font-bold px-2 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer ${
                                    isSelectedTimeframe
                                      ? 'bg-indigo-500 text-white'
                                      : 'text-indigo-400 hover:bg-indigo-500/10'
                                  }`}
                                >
                                  <span>View {q.key} Logs</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* ANNUAL ROLLUP & MOMENTUM BANNER */}
                      {analytics.annualSummary && (
                        <div className="p-4 rounded-xl bg-[#0a0a18] border border-[var(--glass-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                              <Activity className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-xs font-bold text-white block">
                                2026 Full-Year Annual Performance Rollup (4 Quarters Combined)
                              </span>
                              <span className="text-[10px] text-[var(--text-muted)]">
                                Aggregated deliverables against full-year targets ({analytics.annualSummary.totalTarget} total quota) across Q1 through Q4.
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 flex-wrap text-xs">
                            <div className="flex items-center gap-2 bg-[rgba(255,255,255,0.02)] px-3 py-1.5 rounded-lg border border-[var(--glass-border)]">
                              <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Annual Target:</span>
                              <span className="text-white font-extrabold">{analytics.annualSummary.totalTarget} tasks</span>
                            </div>

                            <div className="flex items-center gap-2 bg-[rgba(255,255,255,0.02)] px-3 py-1.5 rounded-lg border border-[var(--glass-border)]">
                              <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Completed:</span>
                              <span className="text-indigo-300 font-extrabold">{analytics.annualSummary.completedDeliverables}</span>
                            </div>

                            <div className="flex items-center gap-2 bg-[rgba(255,255,255,0.02)] px-3 py-1.5 rounded-lg border border-[var(--glass-border)]">
                              <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Achievement:</span>
                              <span className={`font-extrabold ${
                                analytics.annualSummary.achievementRate >= 100 
                                  ? 'text-emerald-400' 
                                  : analytics.annualSummary.achievementRate >= 80 
                                  ? 'text-indigo-300' 
                                  : 'text-amber-400'
                              }`}>
                                {analytics.annualSummary.achievementRate}%
                              </span>
                            </div>

                            <div className="flex items-center gap-2 bg-[rgba(255,255,255,0.02)] px-3 py-1.5 rounded-lg border border-[var(--glass-border)]">
                              <span className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Total Effort:</span>
                              <span className="text-white font-extrabold">{analytics.annualSummary.totalHours} hrs</span>
                              <span className="text-[10px] text-[var(--text-muted)] font-normal">({analytics.annualSummary.activeDays}d)</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ════════════════════════════════════════════════════════════════
                      SECTION 2: 3-TIER SCORECARDS (SELF, MANAGER, HEAD)
                      ════════════════════════════════════════════════════════════════ */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* SCORECARD 1: Self-Rating Performance Scorecard */}
                    <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between space-y-6">
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                              <h3 className="text-sm font-extrabold text-white">
                                1. Self-Rating Scorecard
                              </h3>
                            </div>
                            <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                              Employee personal evaluation based on productivity, quality, consistency, and targets.
                            </p>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Attempt Counter Badge */}
                            {isSelfLocked ? (
                              <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-extrabold flex items-center gap-1">
                                <Lock className="w-3 h-3" />
                                <span>Rate Locked (3/3 Used)</span>
                              </span>
                            ) : (
                              <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 ${
                                selfSavesRemaining === 1 
                                  ? 'bg-orange-500/15 border-orange-500/40 text-orange-400 font-extrabold'
                                  : selfSavesRemaining === 2
                                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                              }`}>
                                {selfSavesRemaining === 1 && <AlertTriangle className="w-3 h-3 text-orange-400" />}
                                {selfSavesRemaining === 2 && <Clock className="w-3 h-3 text-amber-400" />}
                                {selfSavesRemaining === 3 && <ShieldCheck className="w-3 h-3 text-emerald-400" />}
                                <span>{selfSavesRemaining} of 3 Saves Left</span>
                              </span>
                            )}

                            <div className="bg-[#111127] border border-amber-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Self:</span>
                              <span className="text-xs font-extrabold text-amber-400">{avgRating} / 5.0</span>
                            </div>
                          </div>
                        </div>

                        {/* Rate Lock Alert Banner */}
                        {isSelfLocked && (
                          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center justify-between gap-3 text-rose-400 text-xs">
                            <div className="flex items-center gap-2">
                              <Lock className="w-4 h-4 shrink-0" />
                              <span className="font-semibold">
                                Rate Lock Active: Maximum 3 saves reached. Self-rating is permanently locked for manager review.
                              </span>
                            </div>
                          </div>
                        )}

                        {/* 4 Pillars Interactive Self-Rating */}
                        <div className="space-y-3">
                          {RATING_CATEGORIES.map((cat) => {
                            const CatIcon = cat.icon;
                            const curVal = reviewData.ratings?.[cat.key] || 5;

                            return (
                              <div 
                                key={cat.key} 
                                className="p-3.5 rounded-xl bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <CatIcon className="w-3.5 h-3.5 text-amber-400" />
                                    <span className="text-xs font-bold text-white">{cat.label}</span>
                                    <span className="text-[9px] font-semibold px-2 py-0.2 rounded bg-amber-500/10 text-amber-400">
                                      {RATING_LABELS[curVal]}
                                    </span>
                                  </div>
                                  <p className="text-[9px] text-[var(--text-muted)] mt-1 max-w-[280px]">
                                    {cat.description}
                                  </p>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <StarRating 
                                    value={curVal} 
                                    activeColor="amber"
                                    disabled={isSelfLocked && !isPrivileged}
                                    onChange={(val) => {
                                      if (isSelfLocked && !isPrivileged) return;
                                      setReviewData(prev => ({
                                        ...prev,
                                        ratings: {
                                          ...prev.ratings,
                                          [cat.key]: val
                                        }
                                      }));
                                    }} 
                                  />
                                  <span className="text-xs font-extrabold text-white w-4 text-right">{curVal}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Self Reflection & Notes */}
                        <div className="space-y-1.5 pt-2">
                          <label className="text-[11px] font-bold text-white flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-amber-400" />
                              Employee Self-Reflection & Achievements
                            </span>
                            <span className="text-[9px] text-[var(--text-muted)] font-normal">Personal reflection notes</span>
                          </label>
                          <textarea
                            rows={3}
                            disabled={isSelfLocked && !isPrivileged}
                            value={reviewData.selfReflection || ''}
                            onChange={(e) => {
                              if (isSelfLocked && !isPrivileged) return;
                              setReviewData(prev => ({ ...prev, selfReflection: e.target.value }));
                            }}
                            placeholder={isSelfLocked ? "Self-reflection is locked." : "Summarize key creative highlights, accomplishments, challenges overcome, and context for your self-rating..."}
                            className={`w-full bg-[#111127] border border-[var(--glass-border)] rounded-xl p-3 text-xs text-white placeholder-gray-500 transition-all resize-y ${
                              isSelfLocked && !isPrivileged ? 'opacity-60 cursor-not-allowed' : 'focus:outline-none focus:border-amber-400'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--glass-border)] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-[var(--text-muted)]">
                            {reviewData.selfRatedAt ? `Last saved: ${new Date(reviewData.selfRatedAt).toLocaleDateString('en-IN')}` : 'Not submitted yet'}
                          </span>
                          <span className="text-[10px] font-bold text-gray-500">
                            • ({selfSubmissionCount}/3 saves used)
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Super Admin Unlock Override Button */}
                          {isPrivileged && isSelfLocked && (
                            <button
                              onClick={handleUnlockSelfRating}
                              className="bg-purple-600/20 hover:bg-purple-600/40 border border-purple-500/40 text-purple-300 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-md print:hidden"
                              title="Super Admin override: Reset submission count to 0 and allow employee 3 new saves"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Unlock Self-Rating (Reset to 0/3)</span>
                            </button>
                          )}

                          {isSelfLocked && !isPrivileged ? (
                            <div className="bg-gray-800/80 border border-gray-700 text-gray-400 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2 cursor-not-allowed">
                              <Lock className="w-3.5 h-3.5 text-rose-400" />
                              <span>Rate Locked (0 Saves Left)</span>
                            </div>
                          ) : (
                            <button
                              onClick={handleSaveSelfRating}
                              disabled={savingSelf || (isSelfLocked && !isPrivileged)}
                              className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2 transition-all shadow-md cursor-pointer print:hidden"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>
                                {savingSelf 
                                  ? 'Saving...' 
                                  : `Save Self-Rating (${selfSavesRemaining} left)`}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* SCORECARD 2: Manager-Rating Performance Scorecard */}
                    <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between space-y-6 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 blur-2xl rounded-full"></div>
                      
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <UserCheck className="w-4 h-4 text-sky-400" />
                              <h3 className="text-sm font-extrabold text-white">
                                2. Manager-Rating Scorecard
                              </h3>
                            </div>
                            <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                              Reporting Manager / Team Lead evaluation across core pillars.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="bg-[#111127] border border-sky-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Manager:</span>
                              <span className="text-xs font-extrabold text-sky-300">
                                {hasManagerRated ? `${avgManagerRating} / 5.0` : 'Pending'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 4 Pillars Manager Rating */}
                        <div className="space-y-3">
                          {RATING_CATEGORIES.map((cat) => {
                            const CatIcon = cat.icon;
                            const curVal = reviewData.managerRatings?.[cat.key] || reviewData.adminRatings?.[cat.key] || 5;

                            return (
                              <div 
                                key={cat.key} 
                                className="p-3.5 rounded-xl bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <CatIcon className="w-3.5 h-3.5 text-sky-400" />
                                    <span className="text-xs font-bold text-white">{cat.label}</span>
                                    <span className="text-[9px] font-semibold px-2 py-0.2 rounded bg-sky-500/10 text-sky-300">
                                      {RATING_LABELS[curVal]}
                                    </span>
                                  </div>
                                  <p className="text-[9px] text-[var(--text-muted)] mt-1 max-w-[280px]">
                                    {cat.description}
                                  </p>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <StarRating 
                                    value={curVal} 
                                    activeColor="sky"
                                    disabled={!isPrivileged}
                                    onChange={(val) => {
                                      if (!isPrivileged) return;
                                      setReviewData(prev => ({
                                        ...prev,
                                        managerRatings: {
                                          ...prev.managerRatings,
                                          [cat.key]: val
                                        },
                                        adminRatings: {
                                          ...prev.adminRatings,
                                          [cat.key]: val
                                        }
                                      }));
                                    }} 
                                  />
                                  <span className="text-xs font-extrabold text-sky-300 w-4 text-right">{curVal}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Manager Feedback & Remarks */}
                        <div className="space-y-1.5 pt-2">
                          <label className="text-[11px] font-bold text-white flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                              Manager Appraisal Feedback & Coaching
                            </span>
                            <span className="text-[9px] text-[var(--text-muted)] font-normal">
                              {isPrivileged ? "Direct managerial review notes" : "Manager feedback remarks"}
                            </span>
                          </label>

                          {isPrivileged ? (
                            <textarea
                              rows={3}
                              value={reviewData.managerFeedback || reviewData.adminFeedback || ''}
                              onChange={(e) => setReviewData(prev => ({ ...prev, managerFeedback: e.target.value, adminFeedback: e.target.value }))}
                              placeholder="Provide direct manager feedback on deliverables, workflow execution, quality, and coaching..."
                              className="w-full bg-[#111127] border border-[var(--glass-border)] rounded-xl p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-sky-400 transition-all resize-y"
                            />
                          ) : (
                            <div className="w-full bg-[#111127] border border-[var(--glass-border)] rounded-xl p-3 text-xs text-gray-300 min-h-[76px]">
                              {reviewData.managerFeedback || reviewData.adminFeedback || (
                                <span className="text-[var(--text-muted)] italic">
                                  No manager feedback remarks entered yet.
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--glass-border)] flex items-center justify-between">
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {reviewData.managerRatedBy || reviewData.adminRatedBy
                            ? `Reviewed by: ${reviewData.managerRatedBy || reviewData.adminRatedBy}` 
                            : 'Pending manager evaluation'}
                        </span>

                        {isPrivileged && (
                          <button
                            onClick={handleSaveManagerRating}
                            disabled={savingManager}
                            className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2 transition-all shadow-md cursor-pointer print:hidden"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{savingManager ? 'Saving...' : 'Save Manager Appraisal'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* SCORECARD 3: Head-Rating Performance Scorecard */}
                    <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] flex flex-col justify-between space-y-6 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 blur-2xl rounded-full"></div>
                      
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="w-4 h-4 text-purple-400" />
                              <h3 className="text-sm font-extrabold text-white">
                                3. Head-Rating Scorecard
                              </h3>
                            </div>
                            <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                              Department Head / Executive leadership scorecard & strategic remarks.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="bg-[#111127] border border-purple-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Head:</span>
                              <span className="text-xs font-extrabold text-purple-300">
                                {hasHeadRated ? `${avgHeadRating} / 5.0` : 'Pending'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 4 Pillars Head Rating */}
                        <div className="space-y-3">
                          {RATING_CATEGORIES.map((cat) => {
                            const CatIcon = cat.icon;
                            const curVal = reviewData.headRatings?.[cat.key] || 5;

                            return (
                              <div 
                                key={cat.key} 
                                className="p-3.5 rounded-xl bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <CatIcon className="w-3.5 h-3.5 text-purple-400" />
                                    <span className="text-xs font-bold text-white">{cat.label}</span>
                                    <span className="text-[9px] font-semibold px-2 py-0.2 rounded bg-purple-500/10 text-purple-300">
                                      {RATING_LABELS[curVal]}
                                    </span>
                                  </div>
                                  <p className="text-[9px] text-[var(--text-muted)] mt-1 max-w-[280px]">
                                    {cat.description}
                                  </p>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <StarRating 
                                    value={curVal} 
                                    activeColor="purple"
                                    disabled={!isPrivileged}
                                    onChange={(val) => {
                                      if (!isPrivileged) return;
                                      setReviewData(prev => ({
                                        ...prev,
                                        headRatings: {
                                          ...prev.headRatings,
                                          [cat.key]: val
                                        }
                                      }));
                                    }} 
                                  />
                                  <span className="text-xs font-extrabold text-purple-300 w-4 text-right">{curVal}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Head Feedback & Strategic Remarks */}
                        <div className="space-y-1.5 pt-2">
                          <label className="text-[11px] font-bold text-white flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                              Head / Leadership Strategic Remarks
                            </span>
                            <span className="text-[9px] text-[var(--text-muted)] font-normal">
                              {isPrivileged ? "Executive appraisal guidance" : "Department Head feedback"}
                            </span>
                          </label>

                          {isPrivileged ? (
                            <textarea
                              rows={3}
                              value={reviewData.headFeedback || ''}
                              onChange={(e) => setReviewData(prev => ({ ...prev, headFeedback: e.target.value }))}
                              placeholder="Provide Department Head / Executive evaluation, strategic impact, and long-term appraisal..."
                              className="w-full bg-[#111127] border border-[var(--glass-border)] rounded-xl p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400 transition-all resize-y"
                            />
                          ) : (
                            <div className="w-full bg-[#111127] border border-[var(--glass-border)] rounded-xl p-3 text-xs text-gray-300 min-h-[76px]">
                              {reviewData.headFeedback || (
                                <span className="text-[var(--text-muted)] italic">
                                  No executive leadership feedback remarks entered yet.
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--glass-border)] flex items-center justify-between">
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {reviewData.headRatedBy 
                            ? `Reviewed by: ${reviewData.headRatedBy}` 
                            : 'Pending leadership evaluation'}
                        </span>

                        {isPrivileged && (
                          <button
                            onClick={handleSaveHeadRating}
                            disabled={savingHead}
                            className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2 transition-all shadow-md cursor-pointer print:hidden"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{savingHead ? 'Saving...' : 'Save Head Appraisal'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                  </div>

                  {/* ════════════════════════════════════════════════════════════════
                      SECTION 3: NEXT QUARTER PLAN
                      ════════════════════════════════════════════════════════════════ */}
                  <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
                      <div>
                        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                          <Compass className="w-4 h-4 text-emerald-400" />
                          <span>Next Quarter Strategic Plan</span>
                          {isPrivileged && targetUserObj && (
                            <span className="text-xs font-normal text-emerald-300">
                              (Roadmap for {targetUserObj.name})
                            </span>
                          )}
                        </h3>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          Goals, targets, priorities, and improvement plans for the upcoming quarter.
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        {reviewData.updatedAt && (
                          <span className="text-[10px] text-[var(--text-muted)] hidden md:inline">
                            Last updated: {new Date(reviewData.updatedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        )}
                        <button
                          onClick={handleSaveQuarterPlan}
                          disabled={savingPlan}
                          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2 transition-all shadow-md cursor-pointer print:hidden"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingPlan ? 'Saving...' : 'Save Next Quarter Plan'}</span>
                        </button>
                      </div>
                    </div>

                    {/* 4 Quarter Plan Input Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {QUARTER_PLAN_FIELDS.map((field) => {
                        const FieldIcon = field.icon;
                        const val = reviewData.nextQuarterPlan?.[field.key] || '';

                        return (
                          <div 
                            key={field.key}
                            className="p-4 rounded-xl bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)] flex flex-col space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-white flex items-center gap-2">
                                <FieldIcon className="w-3.5 h-3.5 text-[var(--primary-light)]" />
                                {field.label}
                              </label>
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-[rgba(99,102,241,0.1)] text-[var(--primary-light)] uppercase tracking-wider">
                                {field.badge}
                              </span>
                            </div>

                            <textarea
                              rows={3}
                              value={val}
                              onChange={(e) => {
                                const newPlan = { ...reviewData.nextQuarterPlan, [field.key]: e.target.value };
                                setReviewData(prev => ({ ...prev, nextQuarterPlan: newPlan }));
                              }}
                              placeholder={field.placeholder}
                              className="w-full bg-[#111127] border border-[var(--glass-border)] rounded-xl p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[var(--primary)] transition-all resize-y leading-relaxed"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ════════════════════════════════════════════════════════════════
                      SECTION 4: CHARTS GRID
                      ════════════════════════════════════════════════════════════════ */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* Timeline Line Chart */}
                    <div className="lg:col-span-2 p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)]">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Work Hours Timeline</h3>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                              {chartMode === 'daily' 
                                ? `${analytics.metrics.totalHours || 0}h Logged` 
                                : `${analytics.charts.monthlyTimeline.reduce((acc, p) => acc + (p.hours || 0), 0).toFixed(1)}h Total Year`}
                            </span>
                          </div>
                          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                            {chartMode === 'daily' 
                              ? `Chronological breakdown of logged hours for ${timeframe === 'month' ? (MONTHS_OF_YEAR.find(m => m.key === selectedMonth)?.full || selectedMonth) : getTimeframeLabel()}`
                              : '12-Month rolling trend of total logged hours across the year'}
                          </p>
                        </div>
                        
                        {/* Daily / Monthly View Toggle & Month Quick Select */}
                        <div className="flex items-center gap-2 flex-wrap print:hidden">
                          {chartMode === 'daily' && timeframe === 'month' && (
                            <div className="relative">
                              <select
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(e.target.value)}
                                className="bg-[#111127] border border-[var(--glass-border)] rounded-xl py-1 px-2.5 text-[11px] font-bold text-white focus:outline-none focus:border-indigo-400 cursor-pointer hover:bg-[#181835] transition-all"
                                title="Select month to view timeline"
                              >
                                {MONTHS_OF_YEAR.map((m) => (
                                  <option key={m.key} value={m.key}>
                                    {m.short} 2026
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          <div className="flex items-center bg-[rgba(255,255,255,0.03)] border border-[var(--glass-border)] rounded-xl p-1 gap-1">
                            <button
                              onClick={() => setChartMode('daily')}
                              className={`px-3 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                chartMode === 'daily' 
                                  ? 'bg-[var(--primary)] text-white shadow-md' 
                                  : 'text-[var(--text-secondary)] hover:text-white'
                              }`}
                            >
                              Timeline View
                            </button>
                            <button
                              onClick={() => setChartMode('monthly')}
                              className={`px-3 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                chartMode === 'monthly' 
                                  ? 'bg-[var(--primary)] text-white shadow-md' 
                                  : 'text-[var(--text-secondary)] hover:text-white'
                              }`}
                            >
                              12-Month Trend
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="h-[260px] w-full">
                        {(!analytics.charts.dailyTimeline || analytics.charts.dailyTimeline.length === 0) ? (
                          <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">No timeline data available for this range</div>
                        ) : (
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartMode === 'daily' ? analytics.charts.dailyTimeline : analytics.charts.monthlyTimeline}>
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                              <XAxis 
                                dataKey="label" 
                                stroke="var(--chart-tick)" 
                                fontSize={10}
                                tickLine={false}
                              />
                              <YAxis stroke="var(--chart-tick)" fontSize={10} unit="h" />
                              <RechartsTooltip content={<CustomTooltip />} />
                              <Line 
                                type="monotone" 
                                dataKey="hours" 
                                stroke="var(--primary)" 
                                strokeWidth={3} 
                                dot={<CustomDot />} 
                                activeDot={{ r: 6 }} 
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        )}
                      </div>

                      {chartMode === 'daily' && analytics.metrics.totalHours === 0 && (
                        <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center justify-between flex-wrap gap-2">
                          <span>
                            No work hours logged for <strong>{MONTHS_OF_YEAR.find(m => m.key === selectedMonth)?.full || selectedMonth}</strong>. Select another month or view historical trend.
                          </span>
                          <button
                            type="button"
                            onClick={() => setChartMode('monthly')}
                            className="font-bold underline text-amber-200 hover:text-white cursor-pointer ml-auto"
                          >
                            Switch to 12-Month Trend →
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Task Type Distribution Pie Chart */}
                    <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)]">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Task Type Breakdown</h3>
                      <div className="h-[260px] w-full flex items-center justify-center">
                        {analytics.charts.taskType.length === 0 ? (
                          <p className="text-xs text-[var(--text-muted)]">No tasks recorded in this period</p>
                        ) : (
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={analytics.charts.taskType}
                                innerRadius={60}
                                outerRadius={85}
                                paddingAngle={4}
                                dataKey="value"
                                stroke="none"
                              >
                                {analytics.charts.taskType.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Pie>
                              <RechartsTooltip 
                                contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--glass-border)', borderRadius: '12px', boxShadow: 'var(--shadow)' }}
                                itemStyle={{ color: 'var(--text-primary)', fontSize: '12px' }}
                              />
                              <Legend wrapperStyle={{ fontSize: '10px' }} />
                            </PieChart>
                          </ResponsiveContainer>
                        )}
                      </div>
                    </div>

                  </div>

                  {/* ════════════════════════════════════════════════════════════════
                      SECTION 5: CLIENT & PROJECT DISTRIBUTION CARDS
                      ════════════════════════════════════════════════════════════════ */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Client Distribution */}
                    <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)]">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-[var(--primary-light)]" />
                        Effort by Client (Hours)
                      </h3>
                      {analytics.charts.clientHours.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)] p-4 text-center">No client data in this range.</p>
                      ) : (
                        <div className="space-y-3">
                          {analytics.charts.clientHours.map((c, i) => {
                            const pct = analytics.metrics.totalHours > 0 ? Math.round((c.hours / analytics.metrics.totalHours) * 100) : 0;
                            return (
                              <div key={i} className="space-y-1">
                                <div className="flex justify-between text-xs font-medium">
                                  <span className="text-white">{c.name}</span>
                                  <span className="text-[var(--text-muted)]">{c.hours} hrs ({pct}%)</span>
                                </div>
                                <div className="w-full bg-[rgba(255,255,255,0.05)] h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-[var(--primary-light)] h-full" style={{ width: `${pct}%` }}></div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Project Distribution */}
                    <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)]">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-[var(--success)]" />
                        Effort by Project (Hours)
                      </h3>
                      {analytics.charts.projectHours.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)] p-4 text-center">No project assignments in this range.</p>
                      ) : (
                        <div className="space-y-3">
                          {analytics.charts.projectHours.map((p, i) => {
                            const pct = analytics.metrics.totalHours > 0 ? Math.round((p.hours / analytics.metrics.totalHours) * 100) : 0;
                            return (
                              <div key={i} className="space-y-1">
                                <div className="flex justify-between text-xs font-medium">
                                  <span className="text-white">{p.name}</span>
                                  <span className="text-[var(--text-muted)]">{p.hours} hrs ({pct}%)</span>
                                </div>
                                <div className="w-full bg-[rgba(255,255,255,0.05)] h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-[var(--success)] h-full" style={{ width: `${pct}%` }}></div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ════════════════════════════════════════════════════════════════
                      SECTION 6: MONTH-WISE WORK LOG HISTORY & DELIVERABLES
                      ════════════════════════════════════════════════════════════════ */}
                  <div className="p-6 rounded-2xl glass-panel bg-[var(--glass-bg)] border-[var(--glass-border)] mt-6 space-y-5 print:border-none print:p-0">
                    {/* Header Bar */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                            <CalendarDays className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                              <span>Month-Wise Work Log History</span>
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 normal-case">
                                {totalHistoryLogsCount} Total Deliverables
                              </span>
                            </h3>
                            <p className="text-xs text-[var(--text-muted)] mt-0.5">
                              Audit deliverables month-by-month, track target quotas vs completed work, and review effort hours.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Right View Controls & Actions */}
                      <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
                        {/* View Mode Toggle: Grouped vs Flat */}
                        <div className="flex items-center p-1 rounded-xl bg-[#090915] border border-[var(--glass-border)]">
                          <button
                            type="button"
                            onClick={() => setHistoryViewMode('grouped')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                              historyViewMode === 'grouped'
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'text-gray-400 hover:text-white'
                            }`}
                            title="Grouped by Month view"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Grouped by Month</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setHistoryViewMode('flat')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                              historyViewMode === 'flat'
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'text-gray-400 hover:text-white'
                            }`}
                            title="Flat Table view"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>Flat Table</span>
                          </button>
                        </div>

                        {/* Expand All / Collapse All in Grouped View */}
                        {historyViewMode === 'grouped' && monthWiseHistoryGroups.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const allCollapsed = monthWiseHistoryGroups.every(g => collapsedMonthSections[g.monthKey]);
                              const nextState = {};
                              monthWiseHistoryGroups.forEach(g => {
                                nextState[g.monthKey] = !allCollapsed;
                              });
                              setCollapsedMonthSections(nextState);
                            }}
                            className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--glass-border)] bg-[rgba(255,255,255,0.03)] text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            {monthWiseHistoryGroups.every(g => collapsedMonthSections[g.monthKey]) ? (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" />
                                <span>Expand All</span>
                              </>
                            ) : (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" />
                                <span>Collapse All</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Month Filter Selector Pills Bar */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Filter by Month:</span>
                        </span>
                        {historySelectedMonth !== 'all' && (
                          <button
                            type="button"
                            onClick={() => setHistorySelectedMonth('all')}
                            className="text-[11px] text-indigo-400 hover:text-indigo-300 cursor-pointer font-semibold underline"
                          >
                            Show All Months
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
                        {/* All Months Pill */}
                        <button
                          type="button"
                          onClick={() => setHistorySelectedMonth('all')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-2 cursor-pointer ${
                            historySelectedMonth === 'all'
                              ? 'bg-indigo-600/25 border-indigo-500 text-white shadow-md shadow-indigo-500/10'
                              : 'bg-[rgba(255,255,255,0.03)] border-[var(--glass-border)] text-gray-400 hover:text-white hover:border-gray-600'
                          }`}
                        >
                          <span>All Months</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                            historySelectedMonth === 'all' ? 'bg-indigo-500/40 text-white' : 'bg-white/10 text-gray-400'
                          }`}>
                            {totalHistoryLogsCount}
                          </span>
                        </button>

                        {/* Individual Month Pills */}
                        {allHistoryMonthsList.map((m) => {
                          const isSelected = historySelectedMonth === m.key;
                          return (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() => setHistorySelectedMonth(m.key)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-2 cursor-pointer ${
                                isSelected
                                  ? 'bg-indigo-600/25 border-indigo-500 text-white shadow-md shadow-indigo-500/10'
                                  : 'bg-[rgba(255,255,255,0.03)] border-[var(--glass-border)] text-gray-400 hover:text-white hover:border-gray-600'
                              }`}
                            >
                              <span>{m.short} 2026</span>
                              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                                isSelected ? 'bg-indigo-500/40 text-white' : (m.count > 0 ? 'bg-white/10 text-gray-300' : 'bg-white/5 text-gray-500')
                              }`}>
                                {m.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Search & Task Type Filter Bar */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#080814] border border-[var(--glass-border)]">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                        {/* Search Input */}
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            placeholder="Search topic, client, project, description..."
                            value={historySearchQuery}
                            onChange={(e) => setHistorySearchQuery(e.target.value)}
                            className="w-full bg-[#111126] border border-[var(--glass-border)] rounded-lg pl-9 pr-8 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-all"
                          />
                          {historySearchQuery && (
                            <button
                              type="button"
                              onClick={() => setHistorySearchQuery('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Task Type Filter Dropdown */}
                        <div className="flex items-center gap-1.5 min-w-[170px]">
                          <Filter className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                          <select
                            value={historyTaskTypeFilter}
                            onChange={(e) => setHistoryTaskTypeFilter(e.target.value)}
                            className="w-full bg-[#111126] border border-[var(--glass-border)] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all cursor-pointer"
                          >
                            <option value="all">All Task Types</option>
                            {TASK_TYPES_LIST.map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Active Filter Clear & Summary */}
                      {(historySearchQuery || historyTaskTypeFilter !== 'all' || historySelectedMonth !== 'all') && (
                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => {
                              setHistorySearchQuery('');
                              setHistoryTaskTypeFilter('all');
                              setHistorySelectedMonth('all');
                            }}
                            className="text-[11px] text-gray-400 hover:text-rose-400 transition-colors cursor-pointer font-medium"
                          >
                            Reset Filters
                          </button>
                        </div>
                      )}
                    </div>

                    {/* ════════════════════════════════════════════════════════════
                        VIEW 1: GROUPED BY MONTH (DEFAULT & PRIMARY)
                        ════════════════════════════════════════════════════════════ */}
                    {historyViewMode === 'grouped' && (
                      <div className="space-y-4">
                        {(historySelectedMonth === 'all' 
                          ? monthWiseHistoryGroups.filter(g => g.logs.length > 0) 
                          : monthWiseHistoryGroups.filter(g => g.monthKey === historySelectedMonth)
                        ).length === 0 ? (
                          <div className="p-8 text-center rounded-xl border border-[var(--glass-border)] bg-[rgba(255,255,255,0.01)] text-[var(--text-muted)] text-xs">
                            {historySelectedMonth === 'all' 
                              ? 'No work logs recorded for this employee yet.' 
                              : `No work logs recorded for ${activeHistoryMonthMeta?.label || historySelectedMonth} yet.`}
                          </div>
                        ) : (
                          (historySelectedMonth === 'all' 
                            ? monthWiseHistoryGroups.filter(g => g.logs.length > 0) 
                            : monthWiseHistoryGroups.filter(g => g.monthKey === historySelectedMonth)
                          ).map((group) => {
                            const isCollapsed = Boolean(collapsedMonthSections[group.monthKey]);
                            const isCurrent = group.monthKey === currentMonthKey;

                            return (
                              <div
                                key={group.monthKey}
                                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                                  isCurrent
                                    ? 'border-indigo-500/40 bg-[rgba(15,15,35,0.7)] shadow-lg shadow-indigo-500/5'
                                    : 'border-[var(--glass-border)] bg-[rgba(12,12,24,0.6)]'
                                }`}
                              >
                                {/* Accordion Header */}
                                <div
                                  onClick={() => toggleMonthSection(group.monthKey)}
                                  className="p-4 sm:p-4.5 cursor-pointer hover:bg-[rgba(255,255,255,0.02)] transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 select-none"
                                >
                                  {/* Left Title & Quarter Tag */}
                                  <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-xl border ${
                                      isCurrent 
                                        ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300' 
                                        : 'bg-white/5 border-[var(--glass-border)] text-gray-300'
                                    }`}>
                                      <Calendar className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h4 className="text-sm font-extrabold text-white">
                                          {group.label}
                                        </h4>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-300">
                                          {group.quarter}
                                        </span>
                                        {isCurrent && (
                                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                                            Current Month
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                                        {group.deliverablesCount} Deliverable{group.deliverablesCount !== 1 ? 's' : ''} Logged
                                        {group.filteredLogs.length !== group.deliverablesCount && (
                                          <span className="text-indigo-400 font-medium"> • {group.filteredLogs.length} matching search</span>
                                        )}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Center Statistics Metrics Pills */}
                                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                                    {/* Target */}
                                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[rgba(255,255,255,0.04)] border border-[var(--glass-border)] text-xs">
                                      <Target className="w-3.5 h-3.5 text-indigo-400" />
                                      <span className="text-[var(--text-muted)] text-[11px]">Target:</span>
                                      <span className="font-bold text-white">{group.target}</span>
                                    </div>

                                    {/* Achievement with Mini Progress Bar */}
                                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[rgba(255,255,255,0.04)] border border-[var(--glass-border)] text-xs">
                                      <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                                      <span className="text-[var(--text-muted)] text-[11px]">Achieved:</span>
                                      <span className={`font-bold ${
                                        group.achievementRate >= 100 
                                          ? 'text-emerald-400' 
                                          : group.achievementRate >= 75 
                                          ? 'text-indigo-300' 
                                          : 'text-amber-400'
                                      }`}>
                                        {group.achievementRate}%
                                      </span>
                                      <div className="w-14 bg-white/10 h-1.5 rounded-full overflow-hidden hidden sm:block">
                                        <div
                                          className={`h-full rounded-full transition-all duration-300 ${
                                            group.achievementRate >= 100 
                                              ? 'bg-emerald-400' 
                                              : group.achievementRate >= 75 
                                              ? 'bg-indigo-400' 
                                              : 'bg-amber-400'
                                          }`}
                                          style={{ width: `${Math.min(group.achievementRate, 100)}%` }}
                                        />
                                      </div>
                                    </div>

                                    {/* Total Effort Hours */}
                                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[rgba(255,255,255,0.04)] border border-[var(--glass-border)] text-xs">
                                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                                      <span className="text-[var(--text-muted)] text-[11px]">Effort:</span>
                                      <span className="font-bold text-white">{group.totalHours}h</span>
                                    </div>

                                    {/* Active Logging Days */}
                                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[rgba(255,255,255,0.04)] border border-[var(--glass-border)] text-xs">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
                                      <span className="text-[var(--text-muted)] text-[11px]">Active:</span>
                                      <span className="font-bold text-white">{group.activeDays} days</span>
                                    </div>

                                    {/* Toggle Icon */}
                                    <div className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white transition-colors ml-auto lg:ml-0">
                                      {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                                    </div>
                                  </div>
                                </div>

                                {/* Accordion Body (Table) */}
                                {!isCollapsed && (
                                  <div className="border-t border-[var(--glass-border)] bg-[rgba(0,0,0,0.2)]">
                                    {group.filteredLogs.length === 0 ? (
                                      <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                                        No logs found matching your search or filters for {group.label}.
                                      </div>
                                    ) : (
                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs">
                                          <thead>
                                            <tr className="bg-[rgba(0,0,0,0.35)] border-b border-[var(--glass-border)]">
                                              <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">Date & Day</th>
                                              <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Client & Project</th>
                                              <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Deliverable Type</th>
                                              <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Topic / Deliverable</th>
                                              <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">Time Spent</th>
                                              <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Details</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-[var(--glass-border)]">
                                            {group.filteredLogs.map((log) => {
                                              const logDate = new Date(log.date);
                                              const dayName = logDate.toLocaleDateString('en-US', { weekday: 'short' });
                                              const formattedDate = logDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                                              const hours = Math.floor(log.timeSpent / 60);
                                              const mins = log.timeSpent % 60;
                                              const hasFiles = Boolean(log.attachmentUrl || log.finalFile || log.workFile);

                                              return (
                                                <tr
                                                  key={log.id}
                                                  className="hover:bg-[rgba(255,255,255,0.025)] transition-all group"
                                                >
                                                  {/* Date & Day */}
                                                  <td className="p-3.5 whitespace-nowrap">
                                                    <div className="font-semibold text-white">
                                                      {formattedDate}
                                                    </div>
                                                    <span className="text-[10px] font-medium text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-white/5 inline-block mt-0.5">
                                                      {dayName}
                                                    </span>
                                                  </td>

                                                  {/* Client & Project */}
                                                  <td className="p-3.5">
                                                    <div className="font-bold text-white flex items-center gap-1.5">
                                                      <span>{log.client?.name || 'General Client'}</span>
                                                    </div>
                                                    {log.project ? (
                                                      <div className="text-[10px] text-[var(--text-muted)] flex items-center gap-1 mt-0.5">
                                                        <Folder className="w-2.5 h-2.5 text-indigo-400" />
                                                        <span className="truncate max-w-[150px]">{log.project.name}</span>
                                                      </div>
                                                    ) : (
                                                      <span className="text-[10px] text-gray-500 block mt-0.5">General Task</span>
                                                    )}
                                                  </td>

                                                  {/* Task Type */}
                                                  <td className="p-3.5 whitespace-nowrap">
                                                    <span className="bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 px-2.5 py-1 rounded-lg text-[10px] font-bold inline-block">
                                                      {log.taskType}
                                                    </span>
                                                  </td>

                                                  {/* Topic, Description snippet & File Badges */}
                                                  <td className="p-3.5 max-w-[280px]">
                                                    <div className="font-semibold text-white truncate" title={log.topic}>
                                                      {log.topic}
                                                    </div>
                                                    {log.description && (
                                                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 mt-0.5" title={log.description}>
                                                        {log.description}
                                                      </p>
                                                    )}
                                                    {hasFiles && (
                                                      <div className="flex items-center gap-1.5 mt-1 text-[10px] text-indigo-400">
                                                        <Paperclip className="w-2.5 h-2.5" />
                                                        <span>Attached Files</span>
                                                      </div>
                                                    )}
                                                  </td>

                                                  {/* Time Spent */}
                                                  <td className="p-3.5 whitespace-nowrap font-bold text-indigo-300">
                                                    <div className="flex items-center gap-1">
                                                      <Clock className="w-3 h-3 text-indigo-400" />
                                                      <span>{hours}h {mins}m</span>
                                                    </div>
                                                  </td>

                                                  {/* Action: View Modal */}
                                                  <td className="p-3.5 text-right whitespace-nowrap">
                                                    <button
                                                      type="button"
                                                      onClick={() => setSelectedLogDetailModal(log)}
                                                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-indigo-600 hover:text-white text-gray-300 text-[11px] font-semibold transition-all border border-[var(--glass-border)] cursor-pointer inline-flex items-center gap-1.5"
                                                      title="View complete deliverable details"
                                                    >
                                                      <Eye className="w-3 h-3" />
                                                      <span>View</span>
                                                    </button>
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {/* ════════════════════════════════════════════════════════════
                        VIEW 2: FLAT TABLE VIEW
                        ════════════════════════════════════════════════════════════ */}
                    {historyViewMode === 'flat' && (
                      <div className="space-y-3">
                        {/* Summary Header for Flat View */}
                        <div className="p-3 rounded-xl bg-[#0a0a1a] border border-[var(--glass-border)] flex items-center justify-between text-xs">
                          <span className="text-[var(--text-muted)]">
                            {historySelectedMonth === 'all'
                              ? `Showing all ${displayedHistoryLogs.length} logs across the entire year`
                              : `Showing ${displayedHistoryLogs.length} logs for ${activeHistoryMonthMeta?.label || historySelectedMonth}`}
                          </span>
                          <span className="text-white font-bold">
                            Total Effort: {Math.round((displayedHistoryLogs.reduce((acc, l) => acc + (l.timeSpent || 0), 0) / 60) * 10) / 10} hours
                          </span>
                        </div>

                        <div className="overflow-x-auto rounded-xl border border-[var(--glass-border)] bg-[rgba(0,0,0,0.25)]">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[rgba(0,0,0,0.35)] border-b border-[var(--glass-border)]">
                                <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">Date & Day</th>
                                <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Client & Project</th>
                                <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Task Type</th>
                                <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider">Topic</th>
                                <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">Time Spent</th>
                                <th className="p-3.5 font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Details</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--glass-border)]">
                              {displayedHistoryLogs.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="text-center p-8 text-[var(--text-muted)]">
                                    No work logs found matching your filter criteria.
                                  </td>
                                </tr>
                              ) : (
                                displayedHistoryLogs.map((log) => {
                                  const logDate = new Date(log.date);
                                  const dayName = logDate.toLocaleDateString('en-US', { weekday: 'short' });
                                  const formattedDate = logDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                                  const hours = Math.floor(log.timeSpent / 60);
                                  const mins = log.timeSpent % 60;
                                  const hasFiles = Boolean(log.attachmentUrl || log.finalFile || log.workFile);

                                  return (
                                    <tr key={log.id} className="hover:bg-[rgba(255,255,255,0.02)] transition-all">
                                      <td className="p-3.5 whitespace-nowrap">
                                        <div className="font-semibold text-white">{formattedDate}</div>
                                        <span className="text-[10px] text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-white/5 inline-block mt-0.5">
                                          {dayName}
                                        </span>
                                      </td>
                                      <td className="p-3.5">
                                        <span className="font-bold text-white block">{log.client?.name || 'General Client'}</span>
                                        {log.project && (
                                          <span className="text-[var(--text-muted)] text-[10px] flex items-center gap-1 mt-0.5">
                                            <Folder className="w-2.5 h-2.5 text-indigo-400" />
                                            {log.project.name}
                                          </span>
                                        )}
                                      </td>
                                      <td className="p-3.5 whitespace-nowrap">
                                        <span className="bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded-md text-[10px] font-bold">
                                          {log.taskType}
                                        </span>
                                      </td>
                                      <td className="p-3.5 max-w-[280px]">
                                        <div className="font-semibold text-white truncate">{log.topic}</div>
                                        {log.description && (
                                          <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 mt-0.5">
                                            {log.description}
                                          </p>
                                        )}
                                        {hasFiles && (
                                          <div className="flex items-center gap-1 mt-0.5 text-[10px] text-indigo-400">
                                            <Paperclip className="w-2.5 h-2.5" />
                                            <span>Files Attached</span>
                                          </div>
                                        )}
                                      </td>
                                      <td className="p-3.5 whitespace-nowrap font-bold text-indigo-300">
                                        {hours}h {mins}m
                                      </td>
                                      <td className="p-3.5 text-right whitespace-nowrap">
                                        <button
                                          type="button"
                                          onClick={() => setSelectedLogDetailModal(log)}
                                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-indigo-600 hover:text-white text-gray-300 text-[11px] font-semibold transition-all border border-[var(--glass-border)] cursor-pointer inline-flex items-center gap-1"
                                        >
                                          <Eye className="w-3 h-3" />
                                          <span>View</span>
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>

                </>
              )}
            </>
          )}

        </div>

        {/* ════════════════════════════════════════════════════════════════
            REPORT GENERATOR MODAL (SUPER ADMIN & PRIVILEGED MANAGERS)
            ════════════════════════════════════════════════════════════════ */}
        {showGeneratorModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 print:hidden">
            <div className="bg-[#0e0e1f] border border-[var(--glass-border)] rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-6 relative max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-[var(--glass-border)] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 rounded-xl text-indigo-400">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        Generate Performance Report
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Select report type, team member, and period to view or download customized reports.
                      </p>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setShowGeneratorModal(false)}
                  className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Step 1: Select Report Scope (Individual vs Team) */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-white uppercase tracking-wider block">
                  1. Select Report Type:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGenScope('individual')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                      genScope === 'individual'
                        ? 'bg-[var(--primary)]/15 border-[var(--primary)] text-white shadow-md'
                        : 'bg-[#111127] border-[var(--glass-border)] text-gray-400 hover:text-white hover:border-gray-600'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${genScope === 'individual' ? 'bg-[var(--primary)] text-white' : 'bg-white/5 text-gray-400'}`}>
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block text-white">Individual Report</span>
                      <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">
                        Single employee appraisal, scorecards, targets & work logs
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenScope('team')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                      genScope === 'team'
                        ? 'bg-[var(--primary)]/15 border-[var(--primary)] text-white shadow-md'
                        : 'bg-[#111127] border-[var(--glass-border)] text-gray-400 hover:text-white hover:border-gray-600'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${genScope === 'team' ? 'bg-[var(--primary)] text-white' : 'bg-white/5 text-gray-400'}`}>
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block text-white">Team Report (Matrix)</span>
                      <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">
                        All-employee comparative matrix, targets & team averages
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Step 2: Select Employee (Active only if genScope === 'individual') */}
              {genScope === 'individual' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-white uppercase tracking-wider block">
                    2. Select Team Member:
                  </label>
                  <select
                    value={genUserId || ''}
                    onChange={(e) => setGenUserId(e.target.value)}
                    className="w-full bg-[#111127] border border-[var(--primary)]/50 text-white text-xs font-bold py-2.5 px-3 rounded-xl focus:outline-none focus:border-[var(--primary-light)] cursor-pointer"
                  >
                    <option value={currentUser.id}>👤 {currentUser.name} (My Self - {currentUser.role})</option>
                    <optgroup label="── All Team Members ──">
                      {usersList.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} — {u.department || 'General'} ({u.role})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              )}

              {/* Step 3: Select Timeframe */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-white uppercase tracking-wider block">
                  {genScope === 'individual' ? '3. Select Report Period:' : '2. Select Report Period:'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'quarter', label: 'Current Quarter (Q4)' },
                    { id: 'last-quarter', label: 'Last Quarter (Q3)' },
                    { id: 'month', label: 'This Month' },
                    { id: 'week', label: 'This Week' },
                    { id: 'today', label: 'Today' },
                    { id: 'year', label: 'This Year' },
                    { id: 'all', label: 'All Time' },
                    { id: 'custom', label: 'Custom Range' },
                  ].map((tf) => (
                    <button
                      key={tf.id}
                      type="button"
                      onClick={() => setGenTimeframe(tf.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all text-center border cursor-pointer ${
                        genTimeframe === tf.id
                          ? 'bg-[var(--primary)] text-white border-[var(--primary-light)] shadow-sm'
                          : 'bg-[#111127] border-[var(--glass-border)] text-gray-400 hover:text-white'
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>

                {/* Custom Date Inputs if Custom Selected */}
                {genTimeframe === 'custom' && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="space-y-1">
                      <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase">From Date:</span>
                      <input
                        type="date"
                        value={genStartDate}
                        onChange={(e) => setGenStartDate(e.target.value)}
                        className="w-full bg-[#111127] border border-[var(--glass-border)] text-white text-xs p-2 rounded-xl focus:outline-none cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase">To Date:</span>
                      <input
                        type="date"
                        value={genEndDate}
                        onChange={(e) => setGenEndDate(e.target.value)}
                        className="w-full bg-[#111127] border border-[var(--glass-border)] text-white text-xs p-2 rounded-xl focus:outline-none cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="border-t border-[var(--glass-border)] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-[11px] text-[var(--text-muted)]">
                  Choose how you want to generate this report:
                </span>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleGenerateAndView}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Report</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateAndDownloadPDF}
                    className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateAndDownloadCSV}
                    disabled={isExportingCSV}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>{isExportingCSV ? 'Exporting...' : 'Export CSV'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TARGET ECOSYSTEM MANAGER MODAL (SUPER ADMIN & MANAGERS)
            ════════════════════════════════════════════════════════════════ */}
        {showTargetManagerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 print:hidden">
            <div className="bg-[#0e0e1f] border border-[var(--glass-border)] rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-6 relative max-h-[92vh] overflow-y-auto">
              
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-[var(--glass-border)] pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                    <Target className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                      <span>Monthly Target Ecosystem Manager</span>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        Super Admin
                      </span>
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Configure monthly deliverable quotas individually or broadcast company-wide across all 12 months.
                    </p>
                  </div>
                </div>

                <button 
                  onClick={() => setShowTargetManagerModal(false)}
                  className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tabs Navigation */}
              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[#080814] border border-[var(--glass-border)]">
                <button
                  type="button"
                  onClick={() => setTargetManagerTab('broadcast')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    targetManagerTab === 'broadcast'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>1. Broadcast Target to ALL Employees</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetManagerTab('individual')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    targetManagerTab === 'individual'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>2. Individual 12-Month Matrix</span>
                </button>
              </div>

              {/* ──────────────── TAB 1: BROADCAST TO ALL EMPLOYEES ──────────────── */}
              {targetManagerTab === 'broadcast' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-4">
                    <div>
                      <span className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider block">
                        A. Broadcast Target for a Specific Month
                      </span>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        Select any month of 2026 to assign a uniform deliverable target to every active employee in the company.
                      </p>
                    </div>

                    {/* 12-Month Selector */}
                    <div>
                      <label className="text-[10px] font-bold text-[var(--text-secondary)] uppercase block mb-2">
                        Select Month to Broadcast:
                      </label>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {MONTHS_OF_YEAR.map((m) => {
                          const isSel = targetModalMonth === m.key;
                          return (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() => setTargetModalMonth(m.key)}
                              className={`p-2 rounded-xl text-center transition-all cursor-pointer border text-xs font-bold flex flex-col items-center justify-center ${
                                isSel
                                  ? 'bg-emerald-600 text-white border-emerald-400 shadow-md ring-1 ring-emerald-400/50'
                                  : 'bg-[#111127] text-gray-300 border-[var(--glass-border)] hover:bg-[#181838]'
                              }`}
                            >
                              <span className="text-[9px] text-gray-400 uppercase">{m.quarter}</span>
                              <span>{m.short}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Target Input & Quick Presets */}
                    <div className="p-3.5 rounded-xl bg-[#0a0a18] border border-[var(--glass-border)] space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <label className="text-xs font-bold text-white block">
                            Target Deliverables for {MONTHS_OF_YEAR.find(m => m.key === targetModalMonth)?.full || targetModalMonth}:
                          </label>
                          <span className="text-[10px] text-[var(--text-muted)]">
                            Assigned task completion goal per employee for this month
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            min="1"
                            max="500"
                            value={targetModalVal}
                            onChange={(e) => setTargetModalVal(e.target.value)}
                            className="w-24 bg-[#111127] border border-emerald-500/50 rounded-xl px-3 py-2 text-xl font-extrabold text-white text-center focus:outline-none focus:border-emerald-400"
                          />
                          <span className="text-xs text-[var(--text-muted)] font-bold">tasks</span>
                        </div>
                      </div>

                      {/* Quick Presets */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-[var(--glass-border)]">
                        <span className="text-[10px] text-[var(--text-muted)] font-semibold uppercase">Presets:</span>
                        {[20, 25, 30, 35, 40, 50, 60].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setTargetModalVal(num)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              Number(targetModalVal) === num
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400'
                                : 'bg-white/5 text-gray-400 border-[var(--glass-border)] hover:text-white'
                            }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Broadcast CTA Button */}
                    <button
                      type="button"
                      onClick={handleBroadcastAllTarget}
                      disabled={savingTargetManager}
                      className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/20 cursor-pointer disabled:opacity-50"
                    >
                      <Zap className="w-4 h-4" />
                      <span>
                        {savingTargetManager
                          ? 'Synchronizing Ecosystem...'
                          : `🚀 Apply ${targetModalVal} Tasks Target to ALL Employees for ${MONTHS_OF_YEAR.find(m => m.key === targetModalMonth)?.short || targetModalMonth}`}
                      </span>
                    </button>
                  </div>

                  {/* Section B: Global Company Baseline */}
                  <div className="p-4 rounded-xl bg-[rgba(255,255,255,0.02)] border border-[var(--glass-border)] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-extrabold text-white uppercase tracking-wider block">
                          B. Company-Wide Baseline Default Target
                        </span>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          Used as the fallback target for any month that does not have an explicit quota override.
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="number"
                          min="1"
                          max="500"
                          value={targetModalGlobalDef}
                          onChange={(e) => setTargetModalGlobalDef(e.target.value)}
                          className="w-20 bg-[#111127] border border-[var(--glass-border)] rounded-xl px-2.5 py-1.5 text-base font-extrabold text-white text-center focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleSetGlobalDefault}
                          disabled={savingTargetManager}
                          className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                        >
                          Set Global
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ──────────────── TAB 2: INDIVIDUAL 12-MONTH MATRIX ──────────────── */}
              {targetManagerTab === 'individual' && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {/* Select Employee */}
                  <div className="p-3.5 rounded-xl bg-[#0a0a18] border border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <label className="text-xs font-bold text-white block">
                        Select Employee for 12-Month Target Setup:
                      </label>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        Customize deliverable targets per month for this specific team member
                      </span>
                    </div>

                    <select
                      value={targetModalUserId || ''}
                      onChange={async (e) => {
                        const newUid = e.target.value;
                        setTargetModalUserId(newUid);
                        try {
                          const res = await fetch(`/api/targets?userId=${newUid}`);
                          if (res.ok) {
                            const data = await res.json();
                            const map = {};
                            MONTHS_OF_YEAR.forEach(m => {
                              const found = data.userTargets?.months?.find(x => x.monthKey === m.key);
                              map[m.key] = found ? found.target : (data.globalTargets?.ecosystemMonthTargets?.[m.key] || 25);
                            });
                            setIndividualMonthMap(map);
                          }
                        } catch (err) {}
                      }}
                      className="bg-[#111127] border border-indigo-500/40 text-white text-xs font-bold py-2 px-3 rounded-xl focus:outline-none cursor-pointer min-w-[220px]"
                    >
                      {usersList.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} — {u.department || 'General'} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Fill All 12 Months Helper */}
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20 flex-wrap">
                    <span className="text-xs text-indigo-300 font-semibold">
                      Quick Action: Set uniform quota for all 12 months:
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        max="500"
                        defaultValue={25}
                        id="batchQuickVal"
                        className="w-16 bg-[#111127] border border-[var(--glass-border)] rounded-lg px-2 py-1 text-xs font-extrabold text-white text-center focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById('batchQuickVal');
                          const val = Number(el?.value || 25);
                          const newMap = {};
                          MONTHS_OF_YEAR.forEach(m => { newMap[m.key] = val; });
                          setIndividualMonthMap(newMap);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold px-3 py-1 rounded-lg transition-all cursor-pointer"
                      >
                        Fill All 12 Months
                      </button>
                    </div>
                  </div>

                  {/* 12-Month Matrix Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[300px] overflow-y-auto p-1">
                    {MONTHS_OF_YEAR.map((m) => {
                      const curVal = individualMonthMap[m.key] !== undefined ? individualMonthMap[m.key] : 25;
                      return (
                        <div 
                          key={m.key} 
                          className="p-3 rounded-xl bg-[#0a0a18] border border-[var(--glass-border)] flex flex-col justify-between space-y-2 hover:border-indigo-500/30 transition-all"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-white">{m.short} 2026</span>
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                              {m.quarter}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="1"
                              max="500"
                              value={curVal}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setIndividualMonthMap(prev => ({
                                  ...prev,
                                  [m.key]: v
                                }));
                              }}
                              className="w-full bg-[#111127] border border-[var(--glass-border)] focus:border-indigo-400 rounded-lg p-1.5 text-sm font-extrabold text-white text-center focus:outline-none"
                            />
                            <span className="text-[10px] text-gray-400 font-bold">tasks</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Annual Rollup Summary for Employee */}
                  <div className="p-3 rounded-xl bg-[#080814] border border-[var(--glass-border)] flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Total Annual Quota Sum (12 Months):
                    </span>
                    <span className="text-sm font-extrabold text-emerald-400">
                      {Object.values(individualMonthMap).reduce((acc, v) => acc + (Number(v) || 0), 0)} tasks / year
                    </span>
                  </div>

                  {/* Save Individual Matrix Button */}
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowTargetManagerModal(false)}
                      className="px-4 py-2.5 rounded-xl border border-[var(--glass-border)] text-gray-400 hover:text-white text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveIndividualMatrix}
                      disabled={savingTargetManager}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingTargetManager ? 'Saving...' : 'Save 12-Month Targets'}</span>
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            DELIVERABLE LOG DETAILS MODAL
            ════════════════════════════════════════════════════════════════ */}
        {selectedLogDetailModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 print:hidden">
            <div className="bg-[#0e0e1f] border border-[var(--glass-border)] rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-[var(--glass-border)] pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 rounded-xl text-indigo-400">
                    <FileText className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">
                      Work Log Deliverable Details
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Logged on {new Date(selectedLogDetailModal.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLogDetailModal(null)}
                  className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Badges / Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-[#080814] border border-[var(--glass-border)]">
                  <span className="text-[10px] text-[var(--text-muted)] block uppercase font-bold tracking-wider">Client</span>
                  <span className="text-xs font-bold text-white block mt-0.5 truncate">
                    {selectedLogDetailModal.client?.name || 'General Client'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#080814] border border-[var(--glass-border)]">
                  <span className="text-[10px] text-[var(--text-muted)] block uppercase font-bold tracking-wider">Project</span>
                  <span className="text-xs font-bold text-white block mt-0.5 truncate">
                    {selectedLogDetailModal.project?.name || 'General Project'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#080814] border border-[var(--glass-border)]">
                  <span className="text-[10px] text-[var(--text-muted)] block uppercase font-bold tracking-wider">Task Type</span>
                  <span className="text-xs font-bold text-indigo-300 block mt-0.5">
                    {selectedLogDetailModal.taskType}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#080814] border border-[var(--glass-border)]">
                  <span className="text-[10px] text-[var(--text-muted)] block uppercase font-bold tracking-wider">Time Spent</span>
                  <span className="text-xs font-bold text-emerald-400 block mt-0.5">
                    {Math.floor(selectedLogDetailModal.timeSpent / 60)}h {selectedLogDetailModal.timeSpent % 60}m
                  </span>
                </div>
              </div>

              {/* Topic / Task Title */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                  Deliverable Topic:
                </label>
                <div className="p-3.5 rounded-xl bg-[#080814] border border-[var(--glass-border)] text-sm font-bold text-white">
                  {selectedLogDetailModal.topic}
                </div>
              </div>

              {/* Full Description */}
              {selectedLogDetailModal.description && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                    Description & Specifications:
                  </label>
                  <div className="p-3.5 rounded-xl bg-[#080814] border border-[var(--glass-border)] text-xs text-gray-300 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {selectedLogDetailModal.description}
                  </div>
                </div>
              )}

              {/* Notes or Feedback if present */}
              {selectedLogDetailModal.notes && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                    Notes & Remarks:
                  </label>
                  <div className="p-3.5 rounded-xl bg-[#080814] border border-[var(--glass-border)] text-xs text-gray-300 leading-relaxed whitespace-pre-wrap">
                    {selectedLogDetailModal.notes}
                  </div>
                </div>
              )}

              {/* Attachments & Files */}
              {(() => {
                const workFiles = parseLogFiles(selectedLogDetailModal.workFile);
                const finalFiles = parseLogFiles(selectedLogDetailModal.finalFile);
                const attachFiles = parseLogFiles(selectedLogDetailModal.attachmentUrl);
                const totalFilesCount = workFiles.length + finalFiles.length + attachFiles.length;

                if (totalFilesCount === 0) return null;

                return (
                  <div className="space-y-2 pt-1 border-t border-[var(--glass-border)]">
                    <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
                      <Paperclip className="w-3 h-3 text-indigo-400" />
                      <span>Deliverable Assets & Links ({totalFilesCount}):</span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {/* Work Files */}
                      {workFiles.map((f, i) => (
                        <a
                          key={`work-${i}`}
                          href={f}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 rounded-xl bg-[#121226] border border-[var(--glass-border)] hover:border-indigo-500 flex items-center justify-between text-xs text-gray-300 hover:text-white transition-all group"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Briefcase className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                            <span className="truncate font-medium">Work File #{i + 1}</span>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-indigo-400 transition-colors flex-shrink-0" />
                        </a>
                      ))}

                      {/* Final Deliverables */}
                      {finalFiles.map((f, i) => (
                        <a
                          key={`final-${i}`}
                          href={f}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 rounded-xl bg-[#121226] border border-[var(--glass-border)] hover:border-emerald-500 flex items-center justify-between text-xs text-gray-300 hover:text-white transition-all group"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                            <span className="truncate font-medium text-emerald-300">Final Deliverable #{i + 1}</span>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-emerald-400 transition-colors flex-shrink-0" />
                        </a>
                      ))}

                      {/* General Attachments */}
                      {attachFiles.map((f, i) => (
                        <a
                          key={`att-${i}`}
                          href={f}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 rounded-xl bg-[#121226] border border-[var(--glass-border)] hover:border-sky-500 flex items-center justify-between text-xs text-gray-300 hover:text-white transition-all group"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Paperclip className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                            <span className="truncate font-medium">Attachment #{i + 1}</span>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-sky-400 transition-colors flex-shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Close Button */}
              <div className="flex justify-end pt-3 border-t border-[var(--glass-border)]">
                <button
                  type="button"
                  onClick={() => setSelectedLogDetailModal(null)}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md cursor-pointer"
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
