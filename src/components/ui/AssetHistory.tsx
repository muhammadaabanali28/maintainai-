import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  Loader2, PlusCircle, Edit2, AlertTriangle, UserCheck,
  Search, Wrench, CheckCircle2, XCircle, Clock, History
} from 'lucide-react';

interface HistoryRecord {
  id: string;
  asset_id: string;
  event_type: string;
  description: string;
  performed_by: string | null;
  created_at: string;
  profiles?: { full_name: string | null; email: string | null } | null;
}

const EVENT_CONFIG: Record<string, { icon: React.ReactNode; color: string; dot: string }> = {
  'Asset Created':          { icon: <PlusCircle className="w-4 h-4" />,    color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  'Asset Updated':          { icon: <Edit2 className="w-4 h-4" />,          color: 'bg-blue-100 text-blue-700',      dot: 'bg-blue-500' },
  'Issue Reported':         { icon: <AlertTriangle className="w-4 h-4" />,  color: 'bg-amber-100 text-amber-700',    dot: 'bg-amber-500' },
  'Technician Assigned':    { icon: <UserCheck className="w-4 h-4" />,      color: 'bg-violet-100 text-violet-700',  dot: 'bg-violet-500' },
  'Inspection Started':     { icon: <Search className="w-4 h-4" />,         color: 'bg-sky-100 text-sky-700',        dot: 'bg-sky-500' },
  'Maintenance Started':    { icon: <Wrench className="w-4 h-4" />,         color: 'bg-orange-100 text-orange-700',  dot: 'bg-orange-500' },
  'Maintenance In Progress':{ icon: <Wrench className="w-4 h-4" />,         color: 'bg-orange-100 text-orange-700',  dot: 'bg-orange-500' },
  'Issue Resolved':         { icon: <CheckCircle2 className="w-4 h-4" />,   color: 'bg-teal-100 text-teal-700',     dot: 'bg-teal-500' },
  'Issue Closed':           { icon: <XCircle className="w-4 h-4" />,        color: 'bg-gray-100 text-gray-600',     dot: 'bg-gray-400' },
};

function getConfig(eventType: string) {
  return EVENT_CONFIG[eventType] ?? {
    icon: <Clock className="w-4 h-4" />,
    color: 'bg-gray-100 text-gray-600',
    dot: 'bg-gray-400',
  };
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

interface Props {
  assetId: string;
}

export default function AssetHistory({ assetId }: Props) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!assetId) return;
    setLoading(true);
    supabase
      .from('asset_history')
      .select('*, profiles(full_name, email)')
      .eq('asset_id', assetId)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error) setRecords(data ?? []);
        setLoading(false);
      });
  }, [assetId]);

  return (
    <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-6 py-4 border-b border-border">
        <History className="w-5 h-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold text-foreground">Asset History</h3>
        {!loading && (
          <span className="ml-auto text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            {records.length} event{records.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-10">
            <History className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No history recorded yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Events will appear here as actions are taken.</p>
          </div>
        ) : (
          <ol className="relative space-y-0">
            {records.map((rec, idx) => {
              const cfg = getConfig(rec.event_type);
              const isLast = idx === records.length - 1;
              return (
                <li key={rec.id} className="relative flex gap-4 pb-6 last:pb-0">
                  {/* Vertical line */}
                  {!isLast && (
                    <div className="absolute left-[15px] top-8 bottom-0 w-px bg-border" />
                  )}

                  {/* Dot */}
                  <div className={`relative z-10 mt-1 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${cfg.color}`}>
                    {cfg.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pt-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{rec.event_type}</p>
                        <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{rec.description}</p>
                        {rec.profiles && (
                          <p className="text-xs text-muted-foreground mt-1">
                            by <span className="font-medium text-foreground">
                              {rec.profiles.full_name || rec.profiles.email || 'Unknown'}
                            </span>
                          </p>
                        )}
                      </div>
                      <time className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0 mt-0.5" title={new Date(rec.created_at).toLocaleString()}>
                        {timeAgo(rec.created_at)}
                      </time>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
