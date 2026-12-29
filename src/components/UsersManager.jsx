import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  Activity,
  Search,
  Download,
  Eye,
  X,
  Phone,
  Mail,
  MapPin,
  Clock,
  ShieldCheck,
  AlertCircle,
  Calendar,
  LogIn
} from 'lucide-react';
import { apiFetch } from '../api/client';

function toIstDateStr(raw) {
  if (!raw) return '';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function getIstOffsetDateStr(daysAgo = 0) {
  const now = new Date();
  const istNowStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [y, m, d] = istNowStr.split('-').map(Number);
  const utcMid = new Date(Date.UTC(y, m - 1, d - daysAgo));
  return utcMid.toISOString().slice(0, 10);
}

function formatDateTime(raw) {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

function formatShortDate(ymd) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function csvEscape(val) {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

function getActivityBadgeStyle(type) {
  if (type === 'login_verified' || type === 'booking_created' || type === 'review_submitted') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (type === 'otp_failed' || type === 'booking_cancelled') {
    return 'bg-red-50 text-red-700 border-red-200';
  }
  if (type === 'otp_sent' || type === 'otp_resent') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  return 'bg-stone-100 text-gray-700 border-stone-200';
}

export default function UsersManager({ usersData, onToast }) {
  const [liveData, setLiveData] = useState(usersData || {});
  useEffect(() => {
    setLiveData(usersData || {});
  }, [usersData]);

  const users = liveData?.users || [];
  const recentLogins = liveData?.recentLogins || [];
  const recentActivities = liveData?.recentActivities || [];
  const summary = liveData?.summary || {};
  const loginStats = liveData?.loginStats || {};
  const dailySummary = liveData?.dailySummary || [];

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('customers');

  const [datePreset, setDatePreset] = useState('all'); // all | today | yesterday | 7d | 30d | custom
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filterUsersByDate, setFilterUsersByDate] = useState(true);
  const [loadingDateFilter, setLoadingDateFilter] = useState(false);

  const [activityTab, setActivityTab] = useState('all'); // all | logins
  const [activityTypeFilter, setActivityTypeFilter] = useState('all');
  const [activitySearch, setActivitySearch] = useState('');
  const [showDailyTable, setShowDailyTable] = useState(true);

  const [detailModal, setDetailModal] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const todayIst = getIstOffsetDateStr(0);
  const yesterdayIst = getIstOffsetDateStr(1);

  const activeRangeBounds = useMemo(() => {
    if (datePreset === 'today') return { from: todayIst, to: todayIst, label: "Today's Data" };
    if (datePreset === 'yesterday') {
      return { from: yesterdayIst, to: yesterdayIst, label: "Yesterday's Data" };
    }
    if (datePreset === '7d') {
      return { from: getIstOffsetDateStr(6), to: todayIst, label: 'Last 7 Days' };
    }
    if (datePreset === '30d') {
      return { from: getIstOffsetDateStr(29), to: todayIst, label: 'Last 30 Days' };
    }
    if (datePreset === 'custom' && (fromDate || toDate)) {
      const label =
        fromDate && toDate && fromDate === toDate
          ? formatShortDate(fromDate)
          : `${fromDate ? formatShortDate(fromDate) : 'Start'} – ${
              toDate ? formatShortDate(toDate) : 'Today'
            }`;
      return { from: fromDate || '', to: toDate || '', label };
    }
    return { from: '', to: '', label: 'All Time' };
  }, [datePreset, fromDate, toDate, todayIst, yesterdayIst]);

  function matchesDateBounds(rawTs) {
    if (!activeRangeBounds.from && !activeRangeBounds.to) return true;
    const ymd = toIstDateStr(rawTs);
    if (!ymd) return false;
    if (activeRangeBounds.from && ymd < activeRangeBounds.from) return false;
    if (activeRangeBounds.to && ymd > activeRangeBounds.to) return false;
    return true;
  }

  async function applyServerDateFilter(nextPreset, nextFrom = '', nextTo = '') {
    setDatePreset(nextPreset);
    setFromDate(nextFrom);
    setToDate(nextTo);

    const baseActivities = usersData?.recentActivities || [];
    const baseLogins = usersData?.recentLogins || [];
    const canFilterLocally = baseActivities.length < 250 && baseLogins.length < 150;
    if (canFilterLocally && nextPreset !== 'custom') {
      return;
    }

    const qs = new URLSearchParams();
    qs.set('datePreset', nextPreset);
    if (nextFrom) qs.set('fromDate', nextFrom);
    if (nextTo) qs.set('toDate', nextTo);

    setLoadingDateFilter(true);
    try {
      const fresh = await apiFetch(`/admin/users?${qs.toString()}`);
      if (fresh && Array.isArray(fresh.users)) {
        setLiveData(fresh);
      }
    } catch {
      // Keep client-side filtering responsive even if backend endpoint has a transient error
    } finally {
      setLoadingDateFilter(false);
    }
  }

  const customersOnlyCount =
    summary.total_customers ?? users.filter((u) => u.role === 'customer').length;
  const verifiedCustomersCount =
    summary.verified_customers ??
    users.filter((u) => u.role === 'customer' && Number(u.is_verified ?? 1) === 1).length;
  const unverifiedCustomersCount =
    summary.unverified_customers ??
    users.filter((u) => u.role === 'customer' && Number(u.is_verified ?? 1) === 0).length;
  const activeTodayCount = summary.active_today ?? 0;

  // Derived fallback counts when backend doesn't yet have loginStats
  const todayLoginsCount =
    loginStats.today_logins ??
    recentLogins.filter((l) => toIstDateStr(l.logged_in_at) === todayIst).length;
  const todayUniqueLoginsCount =
    loginStats.today_unique_logins ??
    users.filter((u) => u.role === 'customer' && toIstDateStr(u.last_login_at) === todayIst).length;
  const yesterdayLoginsCount =
    loginStats.yesterday_logins ??
    recentLogins.filter((l) => toIstDateStr(l.logged_in_at) === yesterdayIst).length;
  const yesterdayUniqueLoginsCount =
    loginStats.yesterday_unique_logins ??
    users.filter((u) => u.role === 'customer' && toIstDateStr(u.last_login_at) === yesterdayIst)
      .length;
  const last7dLoginsCount =
    loginStats.last_7d_logins ??
    recentLogins.filter((l) => toIstDateStr(l.logged_in_at) >= getIstOffsetDateStr(6)).length;
  const last7dUniqueLoginsCount = loginStats.last_7d_unique_logins ?? 0;
  const last30dLoginsCount = loginStats.last_30d_logins ?? recentLogins.length;

  // Set of user_ids / phones who had activity or login inside the selected date range
  const activeIdsInRange = useMemo(() => {
    const ids = new Set();
    if (datePreset === 'all') return ids;
    for (const act of recentActivities) {
      if (matchesDateBounds(act.created_at) && act.user_id) ids.add(act.user_id);
    }
    for (const lg of recentLogins) {
      if (matchesDateBounds(lg.logged_in_at) && lg.user_id) ids.add(lg.user_id);
    }
    return ids;
  }, [datePreset, recentActivities, recentLogins, activeRangeBounds]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const isVerified = Number(u.is_verified ?? 1) === 1;
      if (filterMode === 'customers' && u.role !== 'customer') return false;
      if (filterMode === 'verified' && (u.role !== 'customer' || !isVerified)) return false;
      if (filterMode === 'unverified' && (u.role !== 'customer' || isVerified)) return false;
      if (filterMode === 'booked' && Number(u.bookings_count || 0) === 0) return false;

      if (datePreset !== 'all' && filterUsersByDate) {
        const hitUserTimestamp =
          matchesDateBounds(u.last_activity_at) ||
          matchesDateBounds(u.last_login_at) ||
          matchesDateBounds(u.last_otp_at) ||
          matchesDateBounds(u.created_at) ||
          activeIdsInRange.has(u.id);
        if (!hitUserTimestamp) return false;
      }

      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.saved_city || '').toLowerCase().includes(q) ||
        (u.last_booking_city || '').toLowerCase().includes(q) ||
        (u.last_activity_type || '').toLowerCase().includes(q) ||
        (u.last_login_ip || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, filterMode, datePreset, filterUsersByDate, activeRangeBounds, activeIdsInRange]);

  const filteredActivities = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return recentActivities.filter((a) => {
      if (!matchesDateBounds(a.created_at)) return false;
      if (activityTypeFilter !== 'all') {
        if (activityTypeFilter === 'otp_sent') {
          if (a.activity_type !== 'otp_sent' && a.activity_type !== 'otp_resent') return false;
        } else if (a.activity_type !== activityTypeFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        (a.user_name || '').toLowerCase().includes(q) ||
        (a.phone || '').toLowerCase().includes(q) ||
        (a.title || '').toLowerCase().includes(q) ||
        (a.details || '').toLowerCase().includes(q) ||
        (a.activity_type || '').toLowerCase().includes(q)
      );
    });
  }, [recentActivities, activitySearch, activityTypeFilter, activeRangeBounds]);

  const filteredLogins = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return recentLogins.filter((l) => {
      if (!matchesDateBounds(l.logged_in_at)) return false;
      if (!q) return true;
      return (
        (l.user_name || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.login_method || '').toLowerCase().includes(q) ||
        (l.ip_address || '').toLowerCase().includes(q)
      );
    });
  }, [recentLogins, activitySearch, activeRangeBounds]);

  async function openUserHistory(userId) {
    setLoadingDetail(true);
    setDetailModal({ loading: true, userId });
    try {
      const res = await apiFetch(`/admin/users/${userId}/history`);
      setDetailModal(res);
    } catch (err) {
      setDetailModal(null);
      onToast?.(err.message || 'Failed to load user activity history', 'error');
    } finally {
      setLoadingDetail(false);
    }
  }

  function exportCsv() {
    if (!filteredUsers.length) {
      onToast?.('No users match the current filter to export', 'error');
      return;
    }
    const headers = [
      'ID',
      'Name',
      'Role',
      'Verification Status',
      'Phone',
      'Email',
      'City',
      'OTP Attempts',
      'Login Count',
      'Last Activity',
      'Last Activity Time',
      'Last Login',
      'Last IP',
      'Bookings',
      'Total Spent (INR)',
      'Registered At'
    ];
    const rows = filteredUsers.map((u) => [
      u.id,
      u.name,
      u.role,
      Number(u.is_verified ?? 1) === 1 ? 'Verified' : 'Unverified (OTP Pending)',
      u.phone || '',
      u.email || '',
      u.saved_city || u.last_booking_city || '',
      Number(u.otp_attempts || 0),
      Number(u.login_count || 0),
      u.last_activity_type || '',
      u.last_activity_at ? formatDateTime(u.last_activity_at) : '',
      u.last_login_at ? formatDateTime(u.last_login_at) : '',
      u.last_login_ip || '',
      Number(u.bookings_count || 0),
      Number(u.total_spent || 0),
      formatDateTime(u.created_at)
    ]);
    const csv = [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bnh-users-${activeRangeBounds.from || 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast?.(`Exported ${filteredUsers.length} user records`);
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500">Total Users &amp; Leads</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#121014] mt-1">
              {customersOnlyCount.toLocaleString('en-IN')}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-rose-50 text-[#7A132B] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500">Verified Users</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-1">
              {verifiedCustomersCount.toLocaleString('en-IN')}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500">Unverified (OTP Pending)</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1">
              {unverifiedCustomersCount.toLocaleString('en-IN')}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500">Active Today (Users)</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600 mt-1">
              {activeTodayCount.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Yesterday: {Number(summary.active_yesterday || 0)}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* NEW: Date-Wise Login Overview Section (Today / Yesterday / 7D / 30D + Daily Breakdown) */}
      <div className="bg-white rounded-3xl border border-rose-100 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#121014] flex items-center gap-2">
              <LogIn className="w-4 h-4 text-[#7A132B]" />
              Login Analytics &amp; Date-Wise Breakdown
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Click Today, Yesterday, Last 7 Days, Last 30 Days or any date row to filter users &amp; activity logs
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowDailyTable((v) => !v)}
            className="text-xs font-bold text-[#7A132B] bg-rose-50 hover:bg-rose-100 px-3.5 py-1.5 rounded-full cursor-pointer transition"
          >
            {showDailyTable ? 'Hide Day-by-Day Table' : 'Show Day-by-Day Table'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => applyServerDateFilter('today', todayIst, todayIst)}
            className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
              datePreset === 'today'
                ? 'border-[#7A132B] bg-rose-50/70 ring-1 ring-[#7A132B]'
                : 'border-stone-200 bg-[#FBF9F5] hover:border-rose-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#7A132B]">Today&apos;s Logins</span>
              <span className="text-[10px] font-semibold text-gray-500">
                {formatShortDate(todayIst)}
              </span>
            </div>
            <p className="text-2xl font-extrabold text-[#121014] mt-1.5">
              {todayLoginsCount}{' '}
              <span className="text-xs font-semibold text-gray-500">
                ({todayUniqueLoginsCount} unique)
              </span>
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              OTP Req: <strong>{Number(loginStats.today_otp_requests || 0)}</strong> • Events:{' '}
              <strong>{Number(loginStats.today_activities || 0)}</strong>
            </p>
          </button>

          <button
            type="button"
            onClick={() => applyServerDateFilter('yesterday', yesterdayIst, yesterdayIst)}
            className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
              datePreset === 'yesterday'
                ? 'border-[#7A132B] bg-rose-50/70 ring-1 ring-[#7A132B]'
                : 'border-stone-200 bg-[#FBF9F5] hover:border-rose-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-700">Yesterday&apos;s Logins</span>
              <span className="text-[10px] font-semibold text-gray-500">
                {formatShortDate(yesterdayIst)}
              </span>
            </div>
            <p className="text-2xl font-extrabold text-[#121014] mt-1.5">
              {yesterdayLoginsCount}{' '}
              <span className="text-xs font-semibold text-gray-500">
                ({yesterdayUniqueLoginsCount} unique)
              </span>
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              OTP Req: <strong>{Number(loginStats.yesterday_otp_requests || 0)}</strong> • Events:{' '}
              <strong>{Number(loginStats.yesterday_activities || 0)}</strong>
            </p>
          </button>

          <button
            type="button"
            onClick={() => applyServerDateFilter('7d', getIstOffsetDateStr(6), todayIst)}
            className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
              datePreset === '7d'
                ? 'border-[#7A132B] bg-rose-50/70 ring-1 ring-[#7A132B]'
                : 'border-stone-200 bg-[#FBF9F5] hover:border-rose-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700">Last 7 Days Logins</span>
              <span className="text-[10px] font-semibold text-gray-500">7D</span>
            </div>
            <p className="text-2xl font-extrabold text-[#121014] mt-1.5">
              {last7dLoginsCount}{' '}
              <span className="text-xs font-semibold text-gray-500">
                ({last7dUniqueLoginsCount} unique)
              </span>
            </p>
            <p className="text-[11px] text-gray-500 mt-1">Verified OTP &amp; portal logins</p>
          </button>

          <button
            type="button"
            onClick={() => applyServerDateFilter('30d', getIstOffsetDateStr(29), todayIst)}
            className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
              datePreset === '30d'
                ? 'border-[#7A132B] bg-rose-50/70 ring-1 ring-[#7A132B]'
                : 'border-stone-200 bg-[#FBF9F5] hover:border-rose-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-800">Last 30 Days Logins</span>
              <span className="text-[10px] font-semibold text-gray-500">30D</span>
            </div>
            <p className="text-2xl font-extrabold text-[#121014] mt-1.5">{last30dLoginsCount}</p>
            <p className="text-[11px] text-gray-500 mt-1">
              Click to view 30-day users &amp; activity
            </p>
          </button>
        </div>

        {/* Date Filter Toolbar (Applies to Users List & Login Activity) */}
        <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-gray-600 flex items-center gap-1 mr-1">
              <Calendar className="w-3.5 h-3.5 text-[#7A132B]" /> Date Filter:
            </span>
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  applyServerDateFilter(
                    p.id,
                    p.id === 'today'
                      ? todayIst
                      : p.id === 'yesterday'
                        ? yesterdayIst
                        : p.id === '7d'
                          ? getIstOffsetDateStr(6)
                          : p.id === '30d'
                            ? getIstOffsetDateStr(29)
                            : '',
                    p.id === 'yesterday' ? yesterdayIst : p.id === 'all' ? '' : todayIst
                  )
                }
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  datePreset === p.id
                    ? 'bg-[#121014] text-[#F5D06B]'
                    : 'bg-stone-100 text-gray-600 hover:bg-rose-50 hover:text-[#7A132B]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={fromDate}
              max={todayIst}
              onChange={(e) => applyServerDateFilter('custom', e.target.value, toDate || e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-stone-200 text-xs bg-white focus:outline-none focus:border-[#7A132B]"
              aria-label="From date"
            />
            <span className="text-gray-400 font-semibold">to</span>
            <input
              type="date"
              value={toDate}
              max={todayIst}
              onChange={(e) => applyServerDateFilter('custom', fromDate || e.target.value, e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-stone-200 text-xs bg-white focus:outline-none focus:border-[#7A132B]"
              aria-label="To date"
            />
            {datePreset !== 'all' && (
              <button
                type="button"
                onClick={() => applyServerDateFilter('all', '', '')}
                className="px-3 py-1.5 rounded-xl bg-rose-50 text-[#7A132B] font-bold hover:bg-rose-100 cursor-pointer"
              >
                Clear ({activeRangeBounds.label})
              </button>
            )}
          </div>
        </div>

        {/* 14-Day Date-Wise Table */}
        {showDailyTable && (
          <div className="overflow-x-auto border border-stone-200/80 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-gray-500">
                  <th className="py-2.5 px-3.5 font-semibold">Date (IST)</th>
                  <th className="py-2.5 px-3 font-semibold">Unique Logins</th>
                  <th className="py-2.5 px-3 font-semibold">Verified Logins</th>
                  <th className="py-2.5 px-3 font-semibold">OTP Requests</th>
                  <th className="py-2.5 px-3 font-semibold">OTP Failed</th>
                  <th className="py-2.5 px-3 font-semibold">Bookings</th>
                  <th className="py-2.5 px-3 font-semibold">Total Activities</th>
                  <th className="py-2.5 px-3.5 text-right font-semibold">Filter</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {dailySummary.map((row) => {
                  const isToday = row.date === todayIst;
                  const isYesterday = row.date === yesterdayIst;
                  const isSelected =
                    datePreset === 'custom' && fromDate === row.date && toDate === row.date;
                  return (
                    <tr
                      key={row.date}
                      className={`hover:bg-rose-50/40 transition ${
                        isSelected ? 'bg-rose-50/70' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3.5 font-bold text-[#121014]">
                        {formatShortDate(row.date)}
                        {isToday && (
                          <span className="ml-2 text-[10px] font-bold bg-rose-100 text-[#7A132B] px-2 py-0.5 rounded-full">
                            Today
                          </span>
                        )}
                        {isYesterday && (
                          <span className="ml-2 text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                            Yesterday
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-extrabold text-emerald-700">
                        {row.unique_login_users}
                      </td>
                      <td className="py-2.5 px-3 font-bold">{row.verified_logins}</td>
                      <td className="py-2.5 px-3 text-amber-800 font-semibold">
                        {row.otp_requests}
                      </td>
                      <td className="py-2.5 px-3 text-red-600 font-semibold">{row.otp_failed}</td>
                      <td className="py-2.5 px-3 font-bold text-[#7A132B]">
                        {row.bookings_placed}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-gray-700">
                        {row.total_activities}
                      </td>
                      <td className="py-2.5 px-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => applyServerDateFilter('custom', row.date, row.date)}
                          className="text-[11px] font-bold text-[#7A132B] hover:underline cursor-pointer"
                        >
                          View Day →
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {dailySummary.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-gray-400">
                      Date-wise login &amp; OTP summary will populate as users log in or request OTPs.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Filters + Search + CSV Export + Users Table */}
      <div className="bg-white rounded-3xl border border-rose-100 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'customers', label: 'All Customers & Leads' },
              { id: 'verified', label: 'Verified Only' },
              { id: 'unverified', label: `Unverified OTP (${unverifiedCustomersCount})` },
              { id: 'booked', label: 'With Bookings' },
              { id: 'all', label: 'All Accounts' }
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilterMode(pill.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  filterMode === pill.id
                    ? 'bg-[#7A132B] text-white'
                    : 'bg-stone-100 text-gray-600 hover:bg-rose-50 hover:text-[#7A132B]'
                }`}
              >
                {pill.label}
              </button>
            ))}

            {datePreset !== 'all' && (
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A132B] bg-rose-50 px-3 py-1.5 rounded-full cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterUsersByDate}
                  onChange={(e) => setFilterUsersByDate(e.target.checked)}
                />
                Only users active on {activeRangeBounds.label}
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, activity, city..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#121014] hover:bg-[#7A132B] text-white text-xs font-bold transition cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV ({filteredUsers.length})
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-gray-500">
                <th className="py-3 pr-3 font-semibold">User &amp; Status</th>
                <th className="py-3 px-3 font-semibold">Mobile &amp; Email</th>
                <th className="py-3 px-3 font-semibold">City / Address</th>
                <th className="py-3 px-3 font-semibold">Last Activity &amp; Logins</th>
                <th className="py-3 px-3 font-semibold">Bookings &amp; Spend</th>
                <th className="py-3 pl-3 text-right font-semibold">Activity Log</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredUsers.map((u) => {
                const isVerified = Number(u.is_verified ?? 1) === 1;
                const city = u.saved_city || u.last_booking_city || '—';
                const isPlaceholderEmail = String(u.email || '').endsWith('@bnhbeauty.local');
                return (
                  <tr key={u.id} className="hover:bg-rose-50/30 transition">
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-8 h-8 rounded-full font-extrabold flex items-center justify-center shrink-0 uppercase ${
                            isVerified
                              ? 'bg-rose-100 text-[#7A132B]'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {(u.name || 'U').slice(0, 1)}
                        </span>
                        <div>
                          <p className="font-bold text-[#121014] text-sm leading-tight">
                            {u.name}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="text-[10px] text-gray-400">#{u.id}</span>
                            {u.role === 'admin' ? (
                              <span className="text-[9px] font-bold bg-[#121014] text-[#F5D06B] px-1.5 py-0.5 rounded uppercase">
                                Admin
                              </span>
                            ) : isVerified ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                                <UserCheck className="w-2.5 h-2.5" /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                                <AlertCircle className="w-2.5 h-2.5" /> Unverified OTP
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 space-y-0.5">
                      <p className="font-bold text-[#121014] flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#7A132B]" />
                        {u.phone || '—'}
                      </p>
                      <p className="text-[11px] text-gray-500 flex items-center gap-1">
                        <Mail className="w-3 h-3 text-gray-400" />
                        {isPlaceholderEmail ? 'Phone OTP User' : u.email}
                      </p>
                    </td>

                    <td className="py-3.5 px-3 max-w-[190px]">
                      <p className="font-semibold text-[#121014] flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                        <span className="truncate">{city}</span>
                      </p>
                      {u.saved_address && (
                        <p className="text-[11px] text-gray-400 truncate mt-0.5">
                          {u.saved_address}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-3 space-y-0.5">
                      <p className="font-bold text-[#121014]">
                        {u.last_activity_type ||
                          (u.last_login_at ? 'Logged In' : 'Registered')}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {formatDateTime(u.last_activity_at || u.last_login_at || u.last_otp_at || u.created_at)}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {Number(u.login_count || 0)} login(s) • {Number(u.otp_attempts || 0)} OTP req(s) •{' '}
                        {Number(u.activity_count || 0)} events
                      </p>
                    </td>

                    <td className="py-3.5 px-3">
                      <p className="font-extrabold text-[#121014]">
                        {Number(u.bookings_count || 0)} booking(s)
                      </p>
                      <p className="text-[11px] font-bold text-emerald-700">
                        ₹{Number(u.total_spent || 0).toLocaleString('en-IN')} spent
                      </p>
                    </td>

                    <td className="py-3.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => openUserHistory(u.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-[#7A132B] text-[#7A132B] hover:text-white font-bold text-[11px] transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Activity
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-400 text-xs">
                    No matching users found for {activeRangeBounds.label}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Date-Filtered Login & User Activity List */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#121014] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#7A132B]" />
              Login &amp; User Activity List — {activeRangeBounds.label}
              {loadingDateFilter && <span className="text-xs text-gray-400">(Updating...)</span>}
            </h3>
            <p className="text-[11px] text-gray-500">
              Date-wise verified logins, unverified OTP numbers, failed OTPs, bookings, addresses &amp; reviews
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-stone-100 rounded-full p-1 text-xs">
              <button
                type="button"
                onClick={() => setActivityTab('all')}
                className={`px-3 py-1 rounded-full font-bold cursor-pointer transition ${
                  activityTab === 'all' ? 'bg-[#7A132B] text-white' : 'text-gray-600'
                }`}
              >
                All Activity ({filteredActivities.length})
              </button>
              <button
                type="button"
                onClick={() => setActivityTab('logins')}
                className={`px-3 py-1 rounded-full font-bold cursor-pointer transition ${
                  activityTab === 'logins' ? 'bg-[#7A132B] text-white' : 'text-gray-600'
                }`}
              >
                Logins Only ({filteredLogins.length})
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={activitySearch}
                onChange={(e) => setActivitySearch(e.target.value)}
                placeholder="Search phone or action..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>
          </div>
        </div>

        {activityTab === 'all' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Actions' },
              { id: 'login_verified', label: 'Verified Logins' },
              { id: 'otp_sent', label: 'OTP Sent / Resent' },
              { id: 'otp_failed', label: 'OTP Failed' },
              { id: 'booking_created', label: 'Bookings Placed' },
              { id: 'address_saved', label: 'Address Saved' },
              { id: 'review_submitted', label: 'Reviews' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActivityTypeFilter(t.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                  activityTypeFilter === t.id
                    ? 'bg-rose-50 border-[#7A132B] text-[#7A132B]'
                    : 'bg-white border-stone-200 text-gray-600 hover:border-rose-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {activityTab === 'logins' ? (
          filteredLogins.length === 0 ? (
            <p className="text-xs text-gray-400 py-6 text-center">
              No verified logins recorded for {activeRangeBounds.label}.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredLogins.slice(0, 48).map((log) => (
                <div
                  key={log.id}
                  onClick={() => log.user_id && openUserHistory(log.user_id)}
                  className={`p-3 rounded-2xl border border-stone-200/80 bg-[#FBF9F5] space-y-1 text-xs ${
                    log.user_id ? 'cursor-pointer hover:border-rose-200 transition' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                      {log.login_method} Login
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {formatDateTime(log.logged_in_at)}
                    </span>
                  </div>
                  <p className="font-bold text-[#121014] truncate">
                    {log.user_name || log.phone || log.email}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate">
                    {log.phone || log.email}
                    {log.ip_address ? ` • IP: ${log.ip_address}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )
        ) : filteredActivities.length === 0 ? (
          <p className="text-xs text-gray-400 py-6 text-center">
            No user activities match {activeRangeBounds.label}.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredActivities.slice(0, 48).map((act) => (
              <div
                key={act.id}
                onClick={() => act.user_id && openUserHistory(act.user_id)}
                className={`p-3 rounded-2xl border border-stone-200/80 bg-[#FBF9F5] space-y-1.5 text-xs ${
                  act.user_id ? 'cursor-pointer hover:border-rose-200 transition' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getActivityBadgeStyle(
                      act.activity_type
                    )}`}
                  >
                    {act.title}
                  </span>
                  {Number(act.is_verified ?? 1) === 0 && (
                    <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                      Unverified
                    </span>
                  )}
                </div>
                <p className="font-bold text-[#121014] truncate">
                  {act.user_name || act.phone || act.email}
                  {act.phone ? ` (${act.phone})` : ''}
                </p>
                {act.details && (
                  <p className="text-[11px] text-gray-600 line-clamp-2">{act.details}</p>
                )}
                <p className="text-[10px] text-gray-400">
                  {formatDateTime(act.created_at)}
                  {act.ip_address ? ` • IP: ${act.ip_address}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* User Full Activity & Profile Modal */}
      {detailModal && (
        <div
          onClick={() => setDetailModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-5 max-h-[88vh] overflow-y-auto shadow-2xl"
          >
            {loadingDetail || detailModal.loading ? (
              <p className="text-xs text-gray-500 py-10 text-center">Loading user activity...</p>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-[#7A132B]">
                        User Profile #{detailModal.user?.id}
                      </p>
                      {Number(detailModal.user?.is_verified ?? 1) === 1 ? (
                        <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                          Verified
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                          Unverified OTP
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-[#121014] mt-0.5">
                      {detailModal.user?.name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      Phone: <strong>{detailModal.user?.phone || '—'}</strong> • Email:{' '}
                      <strong>{detailModal.user?.email}</strong>
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Joined: {formatDateTime(detailModal.user?.created_at)} • OTP Req:{' '}
                      {detailModal.user?.otp_attempts || 0} • Verified Logins:{' '}
                      {detailModal.user?.login_count || 0} • Last IP:{' '}
                      {detailModal.user?.last_login_ip || '—'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailModal(null)}
                    className="p-1.5 rounded-full hover:bg-stone-100 text-gray-500 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Every Activity Timeline */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Complete Activity Timeline ({detailModal.activityLogs?.length || 0})
                  </h4>
                  {detailModal.activityLogs?.length ? (
                    <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden max-h-64 overflow-y-auto">
                      {detailModal.activityLogs.map((a) => (
                        <div key={a.id} className="px-3.5 py-2.5 bg-white text-xs space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getActivityBadgeStyle(
                                a.activity_type
                              )}`}
                            >
                              {a.title}
                            </span>
                            <span className="text-[10px] text-gray-400">
                              {formatDateTime(a.created_at)}
                            </span>
                          </div>
                          {a.details && <p className="text-gray-600 text-[11px]">{a.details}</p>}
                          {a.ip_address && (
                            <p className="text-[10px] text-gray-400">IP: {a.ip_address}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No activity recorded yet.</p>
                  )}
                </div>

                {/* Saved Addresses */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Saved Addresses ({detailModal.addresses?.length || 0})
                  </h4>
                  {detailModal.addresses?.length ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {detailModal.addresses.map((addr) => (
                        <div
                          key={addr.id}
                          className="p-3 rounded-xl border border-stone-200 bg-stone-50 text-xs"
                        >
                          <span className="font-bold text-[#7A132B]">{addr.label}</span> —{' '}
                          <span className="font-semibold">{addr.city}</span>
                          <p className="text-gray-600 mt-1">{addr.address}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No saved addresses yet.</p>
                  )}
                </div>

                {/* Bookings */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Bookings History ({detailModal.bookings?.length || 0})
                  </h4>
                  {detailModal.bookings?.length ? (
                    <div className="space-y-2">
                      {detailModal.bookings.map((b) => (
                        <div
                          key={b.id}
                          className="p-3 rounded-xl border border-rose-100 bg-rose-50/30 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#7A132B]">{b.booking_code}</span> •{' '}
                            <span>
                              {b.booking_date} ({b.time_slot})
                            </span>
                            <p className="text-gray-500 text-[11px]">{b.address}</p>
                          </div>
                          <div className="text-right">
                            <span className="font-extrabold text-[#121014]">₹{b.total}</span>
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-white border border-stone-200 font-semibold text-[10px]">
                              {b.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No bookings placed yet.</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
