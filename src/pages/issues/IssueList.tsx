import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, Plus, Search, Eye } from 'lucide-react';
import { mapIssuesFromDb } from '../../lib/db-map';

export default function IssueList() {
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Pagination
  const [page, setPage] = useState(0);
  const pageSize = 10;

  useEffect(() => {
    fetchIssues();
  }, [page, search]);

  async function fetchIssues() {
    try {
      setLoading(true);
      
      let query = supabase
        .from('issues')
        .select(`
          id,
          issue_number,
          title,
          priority,
          category,
          status,
          created_at,
          asset:assets ( name, asset_code )
        `)
        .order('created_at', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);

      if (search) {
        query = query.or(`title.ilike.%${search}%,issue_number.ilike.%${search}%`);
      }

      const { data, error } = await query;

      if (error) throw error;
      setIssues(mapIssuesFromDb(data));
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load issues: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'High': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Low': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Reported': return 'bg-slate-100 text-slate-800';
      case 'Assigned': return 'bg-indigo-100 text-indigo-800';
      case 'Inspection Started': return 'bg-blue-100 text-blue-800';
      case 'Maintenance In Progress': return 'bg-amber-100 text-amber-800';
      case 'Waiting For Parts': return 'bg-orange-100 text-orange-800';
      case 'Resolved': return 'bg-emerald-100 text-emerald-800';
      case 'Closed': return 'bg-zinc-100 text-zinc-500';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Issue Tracking</h1>
          <p className="text-muted-foreground mt-1">Manage and assign maintenance issues</p>
        </div>
        <div className="flex gap-4">
          <Link to="/dashboard">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
          <Link to="/issues/new">
            <Button><Plus className="w-4 h-4 mr-2" /> Report Issue</Button>
          </Link>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm">
        <div className="p-4 border-b border-border flex justify-between items-center bg-muted/20">
          <div className="relative w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by title or ID..." 
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="pl-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium">Issue ID</th>
                <th className="px-6 py-4 font-medium">Title</th>
                <th className="px-6 py-4 font-medium">Asset</th>
                <th className="px-6 py-4 font-medium">Priority</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && issues.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
                  </td>
                </tr>
              ) : issues.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground">
                    No issues found.
                  </td>
                </tr>
              ) : (
                issues.map((issue) => (
                  <tr key={issue.id} className="border-b border-border hover:bg-muted/20 transition-colors">
                    <td className="px-6 py-4 font-mono text-muted-foreground">{issue.issue_number}</td>
                    <td className="px-6 py-4 font-medium text-foreground truncate max-w-[200px]" title={issue.title}>
                      {issue.title}
                    </td>
                    <td className="px-6 py-4 truncate max-w-[150px]">
                      {issue.assets?.asset_name || 'Unknown'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getPriorityColor(issue.priority)}`}>
                        {issue.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(issue.status)}`}>
                        {issue.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {new Date(issue.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Link to={`/issues/${issue.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="w-4 h-4 mr-2" /> View
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        <div className="p-4 border-t border-border flex justify-between items-center bg-muted/20">
          <p className="text-sm text-muted-foreground">
            Showing page {page + 1}
          </p>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0 || loading}
            >
              Previous
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setPage(p => p + 1)}
              disabled={issues.length < pageSize || loading}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
