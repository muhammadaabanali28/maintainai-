import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthProvider';
import { logHistory } from '../../lib/history';
import {
  ArrowLeft, Play, Save, CheckCircle2, Upload, FileText,
  Wrench, MapPin, AlertTriangle, DollarSign, Package, Camera, X, Loader2
} from 'lucide-react';
import { mapIssueFromDb } from '../../lib/db-map';

const STATUS_STEPS = ['Assigned', 'Inspection Started', 'Maintenance In Progress', 'Waiting for Parts', 'Resolved'];

const PRIORITY_STYLE: Record<string, string> = {
  'Critical': 'bg-red-100 text-red-700 border-red-200',
  'High':     'bg-orange-100 text-orange-700 border-orange-200',
  'Medium':   'bg-yellow-100 text-yellow-700 border-yellow-200',
  'Low':      'bg-blue-100 text-blue-700 border-blue-200',
};

export default function TaskExecution() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form state
  const [notes, setNotes] = useState('');
  const [parts, setParts] = useState('');
  const [cost, setCost] = useState<string>('0');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => { fetchTask(); }, [id]);

  async function fetchTask() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('issues')
        .select('*, asset:assets(name, asset_code, location)')
        .eq('id', id)
        .single();

      if (error) throw error;

      if (data.assigned_to !== user?.id) {
        toast.error('You are not authorized to view this task.');
        navigate('/my-tasks');
        return;
      }

      const mapped = mapIssueFromDb(data);
      setIssue(mapped);
      setNotes((mapped?.maintenance_notes as string) || '');
      setParts((mapped?.parts_used as string) || '');
      setCost(String(mapped?.maintenance_cost ?? 0));
    } catch {
      toast.error('Failed to load task.');
      navigate('/my-tasks');
    } finally {
      setLoading(false);
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const clearFile = () => {
    setFile(null);
    setPreviewUrl(null);
  };

  const parsedCost = parseFloat(cost) || 0;

  const validate = (isResolve = false): boolean => {
    if (parsedCost < 0) {
      toast.error('Maintenance cost cannot be negative.');
      return false;
    }
    if (isResolve && (!notes || notes.trim().length < 5)) {
      toast.error('Maintenance notes are required before resolving (min 5 characters).');
      return false;
    }
    return true;
  };

  const uploadEvidence = async (): Promise<string | null> => {
    if (!file) return issue?.resolution_evidence ?? null;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `evidence/res-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('issue-evidence').upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from('issue-evidence').getPublicUrl(path);
      return data.publicUrl;
    } catch {
      toast.error('Failed to upload evidence image.');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (newStatus?: string) => {
    const isResolve = newStatus === 'Resolved';
    if (!validate(isResolve)) return;

    try {
      setSaving(true);
      const evidenceUrl = await uploadEvidence();
      const targetStatus = newStatus || issue.status;

      const { error } = await supabase
        .from('issues')
        .update({
          status: targetStatus,
          maintenance_notes: notes,
          parts_used: parts,
          cost: parsedCost,
          evidence_url: evidenceUrl,
        })
        .eq('id', id);

      if (error) throw error;

      // Log to asset history if asset is linked
      if (issue.asset_id) {
        const eventMap: Record<string, string> = {
          'Inspection Started':    'Inspection Started',
          'Maintenance In Progress': 'Maintenance Started',
          'Resolved':              'Issue Resolved',
        };
        const histEvent = eventMap[targetStatus];
        if (histEvent) {
          const descMap: Record<string, string> = {
            'Inspection Started':    `Inspection started on issue "${issue.title}".`,
            'Maintenance Started':   `Maintenance began on issue "${issue.title}".`,
            'Issue Resolved':        `Issue "${issue.title}" resolved. Notes: ${notes.slice(0, 120)}${notes.length > 120 ? '…' : ''}`,
          };
          await logHistory(issue.asset_id, histEvent, descMap[histEvent] || `Status changed to ${targetStatus}.`, user?.id);
        }
      }

      toast.success(isResolve ? '✅ Issue resolved successfully!' : '💾 Progress saved.');
      if (isResolve) {
        navigate('/my-tasks');
      } else {
        fetchTask();
      }
    } catch {
      toast.error('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleStartInspection = () => handleSave('Inspection Started');
  const handleResolve = () => handleSave('Resolved');

  const currentStepIndex = STATUS_STEPS.indexOf(issue?.status);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!issue) {
    return <div className="p-8 text-center text-red-500">Task not found.</div>;
  }

  const isResolved = issue.status === 'Resolved' || issue.status === 'Closed';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/10">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-5 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <Link to="/my-tasks">
            <button className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors">
              <ArrowLeft className="w-4 h-4 text-gray-600" />
            </button>
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-gray-900 truncate">{issue.title}</h1>
              <span className="text-xs font-mono bg-gray-100 text-gray-500 px-2 py-0.5 rounded">{issue.issue_number}</span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${PRIORITY_STYLE[issue.priority] || 'bg-gray-100 text-gray-600'}`}>
                {issue.priority}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {issue.assets?.asset_name} · {issue.assets?.location}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-8 py-8">
        {/* Status Timeline */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-5">Workflow Status</h3>
          <div className="flex items-center gap-0">
            {STATUS_STEPS.map((step, i) => {
              const done = i < currentStepIndex;
              const active = i === currentStepIndex;
              const last = i === STATUS_STEPS.length - 1;
              return (
                <React.Fragment key={step}>
                  <div className="flex flex-col items-center gap-1.5">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                      done    ? 'bg-indigo-600 border-indigo-600 text-white' :
                      active  ? 'bg-white border-indigo-600 text-indigo-600 shadow-md shadow-indigo-100' :
                                'bg-gray-50 border-gray-200 text-gray-300'
                    }`}>
                      {done ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                    </div>
                    <p className={`text-xs text-center leading-tight max-w-[70px] ${
                      active ? 'font-semibold text-indigo-700' : done ? 'text-gray-500' : 'text-gray-300'
                    }`}>{step}</p>
                  </div>
                  {!last && (
                    <div className={`flex-1 h-0.5 mb-5 mx-1 ${i < currentStepIndex ? 'bg-indigo-500' : 'bg-gray-200'}`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left: Issue Context */}
          <div className="lg:col-span-2 space-y-6">
            {/* Original Report */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-500" /> Original Report
              </h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">{issue.description}</p>
              <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Asset</p>
                  <p className="text-sm font-medium text-gray-700">{issue.assets?.asset_name || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Location</p>
                  <p className="text-sm font-medium text-gray-700 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-gray-400" />
                    {issue.assets?.location || '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Initial Evidence */}
            {issue.evidence_image && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-indigo-500" /> Reported Evidence
                </h3>
                <img src={issue.evidence_image} alt="Reported evidence" className="rounded-xl w-full max-h-60 object-cover" />
              </div>
            )}

            {/* Resolution Evidence (if already uploaded) */}
            {issue.resolution_evidence && !previewUrl && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Previously Uploaded Evidence
                </h3>
                <img src={issue.resolution_evidence} alt="Resolution evidence" className="rounded-xl w-full max-h-60 object-cover" />
              </div>
            )}
          </div>

          {/* Right: Execution Form */}
          <div className="lg:col-span-3 space-y-6">

            {/* Maintenance Notes */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-semibold text-gray-800 mb-1 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-500" /> Maintenance Notes
                <span className="text-red-500 text-xs ml-1">* Required to resolve</span>
              </h3>
              <p className="text-xs text-gray-400 mb-4">Describe what was inspected and/or fixed in detail.</p>
              <textarea
                rows={5}
                disabled={isResolved}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300 resize-none transition disabled:opacity-60 disabled:cursor-not-allowed"
                placeholder="e.g. Inspected the pump motor. Found worn bearing on drive shaft. Replaced bearing and tested under load for 10 minutes. No abnormal noise detected..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="flex justify-between items-center mt-1.5">
                {notes.trim().length > 0 && notes.trim().length < 5 ? (
                  <p className="text-xs text-red-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Minimum 5 characters required
                  </p>
                ) : (
                  <span />
                )}
                <p className="text-xs text-gray-300 ml-auto">{notes.length} chars</p>
              </div>
            </div>

            {/* Parts Used */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-semibold text-gray-800 mb-1 flex items-center gap-2">
                <Package className="w-4 h-4 text-indigo-500" /> Parts Used
              </h3>
              <p className="text-xs text-gray-400 mb-4">List the parts or materials used during maintenance.</p>
              <input
                type="text"
                disabled={isResolved}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300 transition disabled:opacity-60 disabled:cursor-not-allowed"
                placeholder="e.g. 2x O-rings, 1x Bearing #6205, Filter cartridge"
                value={parts}
                onChange={(e) => setParts(e.target.value)}
              />
            </div>

            {/* Cost */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-semibold text-gray-800 mb-1 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-indigo-500" /> Maintenance Cost
              </h3>
              <p className="text-xs text-gray-400 mb-4">Total cost including parts, labour, and other expenses.</p>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={isResolved}
                  className={`w-full rounded-xl border pl-8 pr-4 py-3 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300 transition disabled:opacity-60 disabled:cursor-not-allowed ${
                    parsedCost < 0 ? 'border-red-300 bg-red-50' : 'border-gray-200'
                  }`}
                  value={cost}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCost(v);
                  }}
                  onBlur={() => {
                    if (parsedCost < 0) {
                      toast.error('Cost cannot be negative. Setting to 0.');
                      setCost('0');
                    }
                  }}
                />
              </div>
              {parsedCost < 0 && (
                <p className="text-xs text-red-400 mt-1.5 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Negative cost is not allowed.
                </p>
              )}
            </div>

            {/* Upload Evidence */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-semibold text-gray-800 mb-1 flex items-center gap-2">
                <Camera className="w-4 h-4 text-indigo-500" /> Upload Resolution Evidence
                <span className="text-gray-400 text-xs font-normal">(Optional)</span>
              </h3>
              <p className="text-xs text-gray-400 mb-4">Photo proof of the completed maintenance work.</p>

              {previewUrl ? (
                <div className="relative">
                  <img src={previewUrl} alt="Preview" className="rounded-xl w-full max-h-52 object-cover" />
                  <button
                    onClick={clearFile}
                    className="absolute top-2 right-2 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                  <p className="text-xs text-gray-400 mt-2 truncate">{file?.name}</p>
                </div>
              ) : (
                <label className={`flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-xl p-8 cursor-pointer transition-colors ${
                  isResolved ? 'border-gray-100 cursor-not-allowed' : 'border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30'
                }`}>
                  <Upload className={`w-8 h-8 ${isResolved ? 'text-gray-200' : 'text-gray-300'}`} />
                  <p className={`text-sm ${isResolved ? 'text-gray-300' : 'text-gray-500'}`}>
                    {isResolved ? 'Task is resolved' : 'Click to upload or drag & drop'}
                  </p>
                  {!isResolved && <p className="text-xs text-gray-400">JPG, PNG, WEBP up to 10MB</p>}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isResolved}
                    onChange={handleFileChange}
                  />
                </label>
              )}
            </div>

            {/* Action Buttons */}
            {!isResolved ? (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="font-semibold text-gray-800 mb-5 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-indigo-500" /> Actions
                </h3>
                <div className="flex flex-col sm:flex-row gap-3">
                  {issue.status === 'Assigned' && (
                    <button
                      onClick={handleStartInspection}
                      disabled={saving || uploading}
                      className="flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-sm shadow-blue-200"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      Start Inspection
                    </button>
                  )}

                  <button
                    onClick={() => handleSave()}
                    disabled={saving || uploading}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Draft
                  </button>

                  <button
                    onClick={handleResolve}
                    disabled={saving || uploading || !notes || notes.trim().length < 5}
                    title={!notes || notes.trim().length < 5 ? 'Maintenance notes required' : 'Resolve this issue'}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-emerald-200"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    Resolve Issue
                  </button>
                </div>

                {(!notes || notes.trim().length < 5) && (
                  <p className="text-xs text-amber-600 mt-3 flex items-center gap-1.5 bg-amber-50 px-3 py-2 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    Add maintenance notes (min 5 chars) to enable resolving this issue.
                  </p>
                )}
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="font-semibold text-emerald-800">Issue Resolved</p>
                  <p className="text-sm text-emerald-600 mt-0.5">This task has been marked as resolved. No further action needed.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
