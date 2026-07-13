import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthProvider';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { mapAssetsFromDb } from '../lib/db-map';
import {
  Loader2, Package, CheckCircle2, XCircle, AlertTriangle,
  ClipboardList, Wrench, ArrowRight, Calendar, RefreshCw,
  TrendingUp, Activity, BarChart2
} from 'lucide-react';

/* ─── Types ────────────────────────────────────────────────── */
interface Stats {
  totalAssets: number;
  operationalAssets: number;
  outOfServiceAssets: number;
  activeIssues: number;
  resolvedIssues: number;
  myAssignments: number;
}

/* ─── Tiny SVG chart primitives ────────────────────────────── */
function DonutChart({ slices }: { slices: { value: number; color: string; label: string }[] }) {
  const total = slices.reduce((s, d) => s + d.value, 0);
  if (total === 0) return (
    <div className="flex items-center justify-center h-32 text-sm text-gray-400">No data</div>
  );
  let cumulative = 0;
  const r = 50, cx = 60, cy = 60, strokeW = 18;
  const circumference = 2 * Math.PI * r;
  const paths = slices.map((s) => {
    const pct = s.value / total;
    const offset = circumference * (1 - cumulative - pct);
    const dash = circumference * pct;
    cumulative += pct;
    return { ...s, dash, offset };
  });

  return (
    <div className="flex flex-col items-center gap-3">
      <svg viewBox="0 0 120 120" className="w-28 h-28">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f3f4f6" strokeWidth={strokeW} />
        {paths.map((p, i) => (
          <circle
            key={i}
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={p.color}
            strokeWidth={strokeW}
            strokeDasharray={`${p.dash} ${circumference - p.dash}`}
            strokeDashoffset={p.offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.5s ease' }}
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        ))}
        <text x={cx} y={cy - 4} textAnchor="middle" className="text-sm" fill="#111827" style={{ fontSize: 18, fontWeight: 700 }}>{total}</text>
        <text x={cx} y={cy + 13} textAnchor="middle" fill="#6b7280" style={{ fontSize: 9 }}>total</text>
      </svg>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        {slices.map((s, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs text-gray-600">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
            {s.label} ({s.value})
          </div>
        ))}
      </div>
    </div>
  );
}

function BarChart({ bars }: { bars: { label: string; value: number; color: string }[] }) {
  const max = Math.max(...bars.map(b => b.value), 1);
  return (
    <div className="flex items-end gap-2 h-28 pt-2">
      {bars.map((b, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <span className="text-xs font-semibold text-gray-700">{b.value > 0 ? b.value : ''}</span>
          <div className="w-full rounded-t-lg transition-all duration-500" style={{
            height: `${(b.value / max) * 80}px`,
            background: b.color,
            minHeight: b.value > 0 ? 4 : 0,
          }} />
          <span className="text-[10px] text-gray-500 text-center leading-tight">{b.label}</span>
        </div>
      ))}
    </div>
  );
}

function LineChart({ points, color = '#6366f1' }: { points: { label: string; value: number }[]; color?: string }) {
  const w = 280, h = 80, pad = 12;
  const max = Math.max(...points.map(p => p.value), 1);
  if (points.length < 2) return <div className="flex items-center justify-center h-20 text-sm text-gray-400">Not enough data</div>;
  const xs = points.map((_, i) => pad + (i / (points.length - 1)) * (w - pad * 2));
  const ys = points.map(p => pad + (1 - p.value / max) * (h - pad * 2));
  const pathD = xs.map((x, i) => `${i === 0 ? 'M' : 'L'} ${x} ${ys[i]}`).join(' ');
  const areaD = `${pathD} L ${xs[xs.length - 1]} ${h} L ${xs[0]} ${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-20">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill="url(#lg)" />
      <path d={pathD} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {xs.map((x, i) => (
        <circle key={i} cx={x} cy={ys[i]} r="3" fill={color} />
      ))}
    </svg>
  );
}

/* ─── Stat Card ────────────────────────────────────────────── */
function StatCard({ label, value, icon, color, sub, loading }: {
  label: string; value: number; icon: React.ReactNode;
  color: string; sub?: string; loading: boolean;
}) {
  return (
    <div className={`bg-white rounded-xl border p-5 shadow-sm flex items-center gap-4 ${color}`}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center opacity-90 flex-shrink-0" style={{ background: 'currentColor' }}>
        <span className="text-white">{icon}</span>
      </div>
      <div className="min-w-0">
        {loading ? (
          <div className="h-8 w-16 bg-gray-100 rounded animate-pulse mb-1" />
        ) : (
          <p className="text-3xl font-bold text-gray-900">{value}</p>
        )}
        <p className="text-sm font-medium text-gray-600 leading-tight">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

/* ─── Skeleton ─────────────────────────────────────────────── */
function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`bg-gray-100 rounded animate-pulse ${className}`} />;
}

/* ═══════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const { user, role, signOut } = useAuth();

  const [stats, setStats] = useState<Stats>({ totalAssets: 0, operationalAssets: 0, outOfServiceAssets: 0, activeIssues: 0, resolvedIssues: 0, myAssignments: 0 });
  const [assetStatusData, setAssetStatusData] = useState<{ label: string; value: number; color: string }[]>([]);
  const [priorityData, setPriorityData] = useState<{ label: string; value: number; color: string }[]>([]);
  const [categoryData, setCategoryData] = useState<{ label: string; value: number; color: string }[]>([]);
  const [monthlyData, setMonthlyData] = useState<{ label: string; value: number }[]>([]);
  const [recentAssets, setRecentAssets] = useState<any[]>([]);
  const [recentIssues, setRecentIssues] = useState<any[]>([]);
  const [upcomingServices, setUpcomingServices] = useState<any[]>([]);

  const [statsLoading, setStatsLoading] = useState(true);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [recentsLoading, setRecentsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchStats = useCallback(async (userId: string) => {
    setStatsLoading(true);
    try {
      const [
        { count: total },
        { count: operational },
        { count: outOfService },
        { count: active },
        { count: resolved },
        { count: mine },
      ] = await Promise.all([
        supabase.from('assets').select('*', { count: 'exact', head: true }),
        supabase.from('assets').select('*', { count: 'exact', head: true }).eq('status', 'Operational'),
        supabase.from('assets').select('*', { count: 'exact', head: true }).eq('status', 'Out of Service'),
        supabase.from('issues').select('*', { count: 'exact', head: true }).not('status', 'in', '("Resolved","Closed")'),
        supabase.from('issues').select('*', { count: 'exact', head: true }).in('status', ['Resolved', 'Closed']),
        supabase.from('issues').select('*', { count: 'exact', head: true }).eq('assigned_to', userId).not('status', 'in', '("Resolved","Closed")'),
      ]);
      setStats({
        totalAssets: total ?? 0,
        operationalAssets: operational ?? 0,
        outOfServiceAssets: outOfService ?? 0,
        activeIssues: active ?? 0,
        resolvedIssues: resolved ?? 0,
        myAssignments: mine ?? 0,
      });
    } catch { /* silent */ }
    finally { setStatsLoading(false); }
  }, []);

  const fetchCharts = useCallback(async () => {
    setChartsLoading(true);
    try {
      // Asset by status
      const { data: assets } = await supabase.from('assets').select('status');
      const statusMap: Record<string, number> = {};
      (assets ?? []).forEach(a => { statusMap[a.status] = (statusMap[a.status] || 0) + 1; });
      const statusColors: Record<string, string> = {
        'Operational': '#10b981', 'Out of Service': '#ef4444',
        'In Maintenance': '#f59e0b', 'Under Maintenance': '#f59e0b', 'Retired': '#6b7280',
      };
      setAssetStatusData(Object.entries(statusMap).map(([k, v]) => ({ label: k, value: v, color: statusColors[k] ?? '#6366f1' })));

      // Issues by priority
      const { data: issues } = await supabase.from('issues').select('priority, category, created_at').not('status', 'in', '("Closed")');
      const priMap: Record<string, number> = {};
      const catMap: Record<string, number> = {};
      (issues ?? []).forEach(i => {
        priMap[i.priority] = (priMap[i.priority] || 0) + 1;
        catMap[i.category] = (catMap[i.category] || 0) + 1;
      });
      const priColors: Record<string, string> = { 'Critical': '#ef4444', 'High': '#f97316', 'Medium': '#eab308', 'Low': '#3b82f6' };
      const catColors = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b'];
      setPriorityData(['Critical', 'High', 'Medium', 'Low'].map(p => ({ label: p, value: priMap[p] ?? 0, color: priColors[p] })));
      setCategoryData(Object.entries(catMap).map(([k, v], i) => ({ label: k, value: v, color: catColors[i % catColors.length] })));

      // Monthly maintenance (last 6 months resolved)
      const months: { label: string; value: number }[] = [];
      const now = new Date();
      for (let m = 5; m >= 0; m--) {
        const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
        const start = d.toISOString();
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).toISOString();
        const label = d.toLocaleString('default', { month: 'short' });
        const { count } = await supabase.from('issues').select('*', { count: 'exact', head: true })
          .in('status', ['Resolved', 'Closed']).gte('created_at', start).lt('created_at', end);
        months.push({ label, value: count ?? 0 });
      }
      setMonthlyData(months);
    } catch { /* silent */ }
    finally { setChartsLoading(false); }
  }, []);

  const fetchRecents = useCallback(async () => {
    setRecentsLoading(true);
    try {
      // Recent assets — order by id (created_at may not exist on this table)
      const { data: ra } = await supabase
        .from('assets')
        .select('id, name, asset_code, status, location')
        .limit(5);

      // Recent issues — order by created_at (issues table has this column)
      const { data: ri } = await supabase
        .from('issues')
        .select('id, issue_number, title, priority, status, created_at')
        .order('created_at', { ascending: false })
        .limit(5);

      // Upcoming services — fetch all non-null next_service, sort client-side
      const { data: us } = await supabase
        .from('assets')
        .select('id, name, next_service_date, location')
        .not('next_service_date', 'is', null)
        .limit(20);

      setRecentAssets(mapAssetsFromDb(ra));
      setRecentIssues(ri ?? []);

      // Sort upcoming services client-side and take top 5
      const sorted = mapAssetsFromDb(us)
        .filter((a) => a.next_service)
        .sort((a, b) => new Date(a.next_service!).getTime() - new Date(b.next_service!).getTime())
        .slice(0, 5);
      setUpcomingServices(sorted);
    } catch { /* silent */ }
    finally { setRecentsLoading(false); }
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    fetchStats(user.id);
    fetchCharts();
    fetchRecents();
  }, [user?.id]); // Only re-run when the user ID actually changes, not on every auth refresh

  const handleRefresh = () => {
    if (!user?.id) return;
    setLastRefresh(new Date());
    fetchStats(user.id);
    fetchCharts();
    fetchRecents();
  };

  const PRIORITY_BADGE: Record<string, string> = {
    'Critical': 'bg-red-100 text-red-700',
    'High': 'bg-orange-100 text-orange-700',
    'Medium': 'bg-yellow-100 text-yellow-700',
    'Low': 'bg-blue-100 text-blue-700',
  };
  const STATUS_BADGE: Record<string, string> = {
    'Operational': 'bg-emerald-100 text-emerald-700',
    'Out of Service': 'bg-red-100 text-red-700',
    'In Maintenance': 'bg-amber-100 text-amber-700',
    'Under Maintenance': 'bg-amber-100 text-amber-700',
    'Retired': 'bg-gray-100 text-gray-600',
  };

  const daysUntil = (date: string) => {
    const diff = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
    return diff;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Welcome back, <span className="font-medium text-foreground">{user?.email}</span>
            {' '}·{' '}
            <span className="capitalize font-semibold text-primary">{role}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground hidden sm:block">
            Updated {lastRefresh.toLocaleTimeString()}
          </span>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-border hover:bg-muted/40 transition-colors text-muted-foreground"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <Button variant="outline" onClick={signOut}>Sign Out</Button>
        </div>
      </div>

      {/* ── Stat Cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Total Assets"         value={stats.totalAssets}         icon={<Package className="w-5 h-5"/>}      color="text-indigo-500"  loading={statsLoading} />
        <StatCard label="Operational"           value={stats.operationalAssets}   icon={<CheckCircle2 className="w-5 h-5"/>} color="text-emerald-500" loading={statsLoading} />
        <StatCard label="Out of Service"        value={stats.outOfServiceAssets}  icon={<XCircle className="w-5 h-5"/>}     color="text-red-500"     loading={statsLoading} sub="needs attention" />
        <StatCard label="Active Issues"         value={stats.activeIssues}        icon={<AlertTriangle className="w-5 h-5"/>} color="text-amber-500"  loading={statsLoading} />
        <StatCard label="Resolved Issues"       value={stats.resolvedIssues}      icon={<ClipboardList className="w-5 h-5"/>} color="text-teal-500"  loading={statsLoading} />
        <StatCard label="My Assignments"        value={stats.myAssignments}       icon={<Wrench className="w-5 h-5"/>}      color="text-violet-500"  loading={statsLoading} sub="active" />
      </div>

      {/* ── Charts Row ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">

        {/* Assets by Status */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Assets by Status</h3>
          </div>
          {chartsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <DonutChart slices={assetStatusData} />
          )}
        </div>

        {/* Issues by Priority */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Issues by Priority</h3>
          </div>
          {chartsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <BarChart bars={priorityData} />
          )}
        </div>

        {/* Issues by Category */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Issues by Category</h3>
          </div>
          {chartsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <DonutChart slices={categoryData} />
          )}
        </div>

        {/* Monthly Maintenance */}
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Monthly Resolved</h3>
          </div>
          {chartsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <>
              <LineChart points={monthlyData} color="#6366f1" />
              <div className="flex justify-between mt-1">
                {monthlyData.map((m, i) => (
                  <span key={i} className="text-[10px] text-muted-foreground">{m.label}</span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Bottom Row ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent Assets */}
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Package className="w-4 h-4 text-muted-foreground" /> Recent Assets
            </h3>
            <Link to="/assets" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {recentsLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : recentAssets.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No assets yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {recentAssets.map(a => (
                <Link key={a.id} to={`/assets/${a.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/30 transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{a.asset_name}</p>
                    <p className="text-xs text-muted-foreground">{a.asset_code} · {a.location}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-2 flex-shrink-0 ${STATUS_BADGE[a.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {a.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Issues */}
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-muted-foreground" /> Recent Issues
            </h3>
            <Link to="/issues" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {recentsLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : recentIssues.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No issues reported yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {recentIssues.map(issue => (
                <Link key={issue.id} to={`/issues/${issue.id}`} className="flex items-start justify-between px-5 py-3 hover:bg-muted/30 transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-mono text-muted-foreground">{issue.issue_number}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${PRIORITY_BADGE[issue.priority] ?? 'bg-gray-100 text-gray-600'}`}>
                        {issue.priority}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground truncate">{issue.title}</p>
                    <p className="text-xs text-muted-foreground">{issue.status}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Services */}
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" /> Upcoming Services
            </h3>
            <Link to="/assets" className="text-xs text-primary hover:underline flex items-center gap-1">
              All assets <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {recentsLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : upcomingServices.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No upcoming services scheduled.</div>
          ) : (
            <div className="divide-y divide-border">
              {upcomingServices.map(a => {
                const days = daysUntil(a.next_service);
                const urgency = days < 0 ? 'text-red-600 bg-red-50' : days <= 7 ? 'text-amber-600 bg-amber-50' : 'text-emerald-600 bg-emerald-50';
                return (
                  <Link key={a.id} to={`/assets/${a.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-muted/30 transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{a.asset_name}</p>
                      <p className="text-xs text-muted-foreground">{a.location}</p>
                    </div>
                    <div className={`text-xs font-semibold px-2 py-1 rounded-lg ml-2 flex-shrink-0 ${urgency}`}>
                      {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Today' : `${days}d`}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
