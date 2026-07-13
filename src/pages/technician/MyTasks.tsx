import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthProvider';
import { Link } from 'react-router-dom';
import {
  Loader2, ClipboardList, CheckCircle2,
  Clock, AlertTriangle, Wrench, Zap, MapPin, ChevronRight
} from 'lucide-react';
import { mapIssuesFromDb } from '../../lib/db-map';

type TabKey = 'active' | 'inprogress' | 'resolved';

const STATUS_COLORS: Record<string, string> = {
  'Assigned':              'bg-blue-100 text-blue-800 border-blue-200',
  'Inspection Started':    'bg-amber-100 text-amber-800 border-amber-200',
  'Maintenance In Progress': 'bg-violet-100 text-violet-800 border-violet-200',
  'Waiting for Parts':     'bg-orange-100 text-orange-800 border-orange-200',
  'Resolved':              'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Closed':                'bg-gray-100 text-gray-600 border-gray-200',
};

const PRIORITY_COLORS: Record<string, string> = {
  'Critical': 'bg-red-500 text-white',
  'High':     'bg-orange-500 text-white',
  'Medium':   'bg-yellow-500 text-white',
  'Low':      'bg-blue-500 text-white',
};

export default function MyTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('active');

  useEffect(() => {
    if (user) fetchMyTasks();
  }, [user]);

  async function fetchMyTasks() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('issues')
        .select('id, issue_number, title, priority, status, created_at, asset:assets(name, location)')
        .eq('assigned_to', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTasks(mapIssuesFromDb(data));
    } catch (err: any) {
      toast.error('Failed to load your tasks');
    } finally {
      setLoading(false);
    }
  }

  const active     = tasks.filter(t => ['Assigned'].includes(t.status));
  const inProgress = tasks.filter(t => ['Inspection Started', 'Maintenance In Progress', 'Waiting for Parts'].includes(t.status as string));
  const resolved   = tasks.filter(t => ['Resolved', 'Closed'].includes(t.status));

  const tabData: Record<TabKey, { label: string; count: number; tasks: any[]; icon: React.ReactNode; color: string }> = {
    active:     { label: 'New',        count: active.length,     tasks: active,     icon: <ClipboardList className="w-4 h-4" />,  color: 'text-blue-600' },
    inprogress: { label: 'In Progress', count: inProgress.length, tasks: inProgress, icon: <Wrench className="w-4 h-4" />,        color: 'text-violet-600' },
    resolved:   { label: 'Resolved',   count: resolved.length,   tasks: resolved,   icon: <CheckCircle2 className="w-4 h-4" />,   color: 'text-emerald-600' },
  };

  const currentTasks = tabData[activeTab].tasks;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Wrench className="w-6 h-6 text-indigo-600" />
              My Assignments
            </h1>
            <p className="text-sm text-gray-500 mt-1">Your active maintenance workload</p>
          </div>
          <button
            onClick={fetchMyTasks}
            className="text-sm px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors flex items-center gap-2"
          >
            <Zap className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-8 py-8">
        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {/* Stat: New */}
          <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
              <ClipboardList className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900">{active.length}</p>
              <p className="text-sm text-gray-500">New Tasks</p>
            </div>
          </div>
          {/* Stat: In Progress */}
          <div className="bg-white rounded-2xl border border-violet-100 p-5 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center">
              <Wrench className="w-6 h-6 text-violet-600" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900">{inProgress.length}</p>
              <p className="text-sm text-gray-500">In Progress</p>
            </div>
          </div>
          {/* Stat: Resolved */}
          <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900">{resolved.length}</p>
              <p className="text-sm text-gray-500">Resolved</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
          {(Object.entries(tabData) as [TabKey, typeof tabData[TabKey]][]).map(([key, val]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === key
                  ? 'bg-white shadow-sm text-gray-900'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <span className={activeTab === key ? val.color : ''}>{val.icon}</span>
              {val.label}
              {val.count > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  activeTab === key ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-200 text-gray-600'
                }`}>
                  {val.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Task List */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          </div>
        ) : currentTasks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">All clear!</h3>
            <p className="text-gray-400 text-sm">No tasks in this category right now.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {currentTasks.map(task => (
              <Link
                key={task.id}
                to={`/my-tasks/${task.id}`}
                className="block bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all duration-200 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    {/* Top row: issue number + priority + status */}
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="text-xs font-mono text-gray-400 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                        {task.issue_number}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${PRIORITY_COLORS[task.priority] || 'bg-gray-100 text-gray-600'}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-white/70"></span>
                        {task.priority}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_COLORS[task.status] || 'bg-gray-50 text-gray-500 border-gray-100'}`}>
                        {task.status}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-semibold text-gray-900 mb-1 truncate group-hover:text-indigo-700 transition-colors">
                      {task.title}
                    </h3>

                    {/* Meta */}
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <Wrench className="w-3 h-3" />
                        {task.assets?.asset_name || 'Unknown asset'}
                      </span>
                      {task.assets?.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {task.assets.location}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(task.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Arrow */}
                  <div className="ml-4 flex-shrink-0 w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center group-hover:bg-indigo-50 transition-colors">
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 transition-colors" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Critical warning if any critical tasks unhandled */}
        {active.some(t => t.priority === 'Critical') && (
          <div className="mt-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-sm text-red-700">
              <span className="font-semibold">Action required:</span> You have unhandled Critical priority tasks. Please address them immediately.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
