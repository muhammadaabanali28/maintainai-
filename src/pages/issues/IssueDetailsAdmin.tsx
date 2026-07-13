import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { logHistory } from '../../lib/history';
import { ArrowLeft, UserPlus, Clock, Save, FileText, Image as ImageIcon } from 'lucide-react';
import { mapIssueFromDb } from '../../lib/db-map';

export default function IssueDetailsAdmin() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [issue, setIssue] = useState<any>(null);
  const [technicians, setTechnicians] = useState<any[]>([]);
  
  // Edit States
  const [status, setStatus] = useState('');
  const [assignedTo, setAssignedTo] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  async function fetchData() {
    try {
      // 1. Fetch Issue Details with Asset info
      const { data: issueData, error: issueError } = await supabase
        .from('issues')
        .select('*, asset:assets(name, asset_code, location)')
        .eq('id', id)
        .single();
        
      if (issueError) throw issueError;
      
      setIssue(mapIssueFromDb(issueData));
      setStatus(issueData.status);
      setAssignedTo(issueData.assigned_to);

      // 2. Fetch Technicians from profiles
      const { data: techData, error: techError } = await supabase
        .from('profiles')
        .select('id, full_name, email, role')
        .in('role', ['technician', 'admin'])
        .order('full_name');
        
      if (techError) {
        console.error("Failed to load profiles:", techError);
        // Fallback gracefully if profiles table doesn't exist or RLS blocks
      } else {
        setTechnicians(techData || []);
      }
      
    } catch (err) {
      toast.error('Failed to load issue details');
      navigate('/issues');
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('issues')
        .update({
          status: status,
          assigned_to: assignedTo === '' ? null : assignedTo,
        })
        .eq('id', id);

      if (error) throw error;

      // Log assignment change
      if (assignedTo !== issue.assigned_to && issue.asset_id) {
        const tech = technicians.find(t => t.id === assignedTo);
        const name = tech ? (tech.full_name || tech.email) : 'a technician';
        await logHistory(
          issue.asset_id,
          'Technician Assigned',
          `Issue "${issue.title}" assigned to ${name}.`
        );
      }

      // Log status change
      if (status !== issue.status && issue.asset_id) {
        const eventMap: Record<string, string> = {
          'Resolved': 'Issue Resolved',
          'Closed':   'Issue Closed',
          'Inspection Started': 'Inspection Started',
          'Maintenance In Progress': 'Maintenance Started',
        };
        const eventType = eventMap[status] || 'Asset Updated';
        await logHistory(
          issue.asset_id,
          eventType,
          `Issue "${issue.title}" status changed to "${status}".`
        );
      }

      toast.success('Issue updated successfully');
      fetchData();
    } catch (err) {
      toast.error('Failed to save updates');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading issue...</div>;
  }

  if (!issue) {
    return <div className="p-8 text-center text-destructive">Issue not found.</div>;
  }

  const workflowStatuses = [
    'Reported',
    'Assigned',
    'Inspection Started',
    'Maintenance In Progress',
    'Waiting for Parts',
    'Resolved',
    'Closed'
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-4">
          <Link to="/issues">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-foreground">{issue.title}</h1>
              <span className="bg-muted text-muted-foreground px-2 py-1 rounded text-sm font-mono">{issue.issue_number}</span>
            </div>
            <p className="text-muted-foreground mt-1">Reported by {issue.reporter_name} on {new Date(issue.created_at).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Details */}
        <div className="col-span-2 space-y-6">
          <div className="bg-card border border-border p-6 rounded-xl shadow-sm">
            <h3 className="text-lg font-semibold border-b border-border pb-4 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" /> Issue Details
            </h3>
            
            <div className="grid grid-cols-2 gap-y-6 mb-6">
              <div>
                <p className="text-sm text-muted-foreground">Asset</p>
                <p className="font-medium mt-1">{issue.assets?.asset_name || 'N/A'} ({issue.assets?.asset_code || 'N/A'})</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Location</p>
                <p className="font-medium mt-1">{issue.assets?.location || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Category</p>
                <p className="font-medium mt-1">{issue.category}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Priority</p>
                <p className="font-medium mt-1 text-destructive">{issue.priority}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Reporter Contact</p>
                <p className="font-medium mt-1">{issue.phone || issue.reporter_email || 'Not provided'}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-muted-foreground mb-2">Description / AI Diagnostics</p>
              <div className="bg-muted/20 p-4 rounded-lg border border-border text-sm whitespace-pre-wrap">
                {issue.description}
              </div>
            </div>
          </div>

          {issue.evidence_image && (
            <div className="bg-card border border-border p-6 rounded-xl shadow-sm">
              <h3 className="text-lg font-semibold border-b border-border pb-4 mb-4 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-primary" /> Evidence Image
              </h3>
              <img src={issue.evidence_image} alt="Issue Evidence" className="rounded-lg max-h-96 object-contain" />
            </div>
          )}
        </div>

        {/* Right Column: Management Actions */}
        <div className="space-y-6">
          <div className="bg-card border border-border p-6 rounded-xl shadow-sm">
            <h3 className="text-lg font-semibold border-b border-border pb-4 mb-6">Management</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium flex items-center gap-2 mb-2">
                  <UserPlus className="w-4 h-4 text-muted-foreground" /> Assign Technician
                </label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={assignedTo || ''}
                  onChange={(e) => setAssignedTo(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>{t.full_name} ({t.role})</option>
                  ))}
                </select>
                {technicians.length === 0 && (
                  <p className="text-xs text-muted-foreground mt-1">No technicians found in profiles.</p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-muted-foreground" /> Current Status
                </label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {workflowStatuses.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="pt-4">
                <Button 
                  className="w-full" 
                  onClick={handleSave} 
                  disabled={saving || (status === issue.status && assignedTo === issue.assigned_to)}
                >
                  {saving ? 'Saving...' : <><Save className="w-4 h-4 mr-2" /> Save Changes</>}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
