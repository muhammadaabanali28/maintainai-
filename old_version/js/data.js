import { supabase } from './supabase-client.js';
import { generateIssueNumber } from './ui.js';

// ============================================================
// ASSET CRUD
// ============================================================

export async function getAssets(filters = {}) {
  let query = supabase.from('assets').select(`*, assigned_technician:profiles(full_name)`).order('created_at', { ascending: false });
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.category) query = query.eq('category', filters.category);
  if (filters.search) query = query.or(`name.ilike.%${filters.search}%,asset_code.ilike.%${filters.search}%,location.ilike.%${filters.search}%`);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function getAssetByCode(code) {
  const { data, error } = await supabase
    .from('assets')
    .select(`*, assigned_technician:profiles(full_name)`)
    .eq('asset_code', code)
    .single();
  if (error) throw error;
  return data;
}

export async function getAssetById(id) {
  const { data, error } = await supabase
    .from('assets')
    .select(`*, assigned_technician:profiles(full_name)`)
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function createAsset(assetData) {
  const { data, error } = await supabase.from('assets').insert([assetData]).select().single();
  if (error) throw error;
  // Log history
  await addHistory(data.id, null, assetData.created_by_name || 'Admin', 'Asset Registered', `Asset "${data.name}" was registered in the system.`);
  return data;
}

export async function updateAsset(id, updates) {
  const { data, error } = await supabase.from('assets').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

// ============================================================
// ISSUES CRUD
// ============================================================

export async function getIssues(filters = {}) {
  let query = supabase
    .from('issues')
    .select(`*, asset:assets(name, asset_code, location), assigned_user:profiles(full_name)`)
    .order('created_at', { ascending: false });
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.priority) query = query.eq('priority', filters.priority);
  if (filters.asset_id) query = query.eq('asset_id', filters.asset_id);
  if (filters.assigned_to) query = query.eq('assigned_to', filters.assigned_to);
  if (filters.search) query = query.or(`title.ilike.%${filters.search}%,issue_number.ilike.%${filters.search}%`);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function getIssueById(id) {
  const { data, error } = await supabase
    .from('issues')
    .select(`*, asset:assets(name, asset_code, location, category, model, condition), assigned_user:profiles(full_name)`)
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function createIssue(issueData) {
  const issue_number = generateIssueNumber();
  const payload = { ...issueData, issue_number };
  const { data, error } = await supabase.from('issues').insert([payload]).select().single();
  if (error) throw error;

  // Update asset status
  await supabase.from('assets').update({ status: 'Issue Reported' }).eq('id', issueData.asset_id);

  // Log history
  await addHistory(issueData.asset_id, data.id, issueData.reporter_name || 'Public User', 'Issue Reported', `Issue #${issue_number}: ${issueData.title}`);
  return data;
}

export async function updateIssue(id, updates, actorName, assetId) {
  const { data, error } = await supabase.from('issues').update(updates).eq('id', id).select().single();
  if (error) throw error;

  // Sync asset status based on issue status
  const assetStatusMap = {
    'Assigned': 'Issue Reported',
    'Inspection Started': 'Under Inspection',
    'Maintenance In Progress': 'Under Maintenance',
    'Waiting for Parts': 'Under Maintenance',
    'Resolved': 'Operational',
    'Closed': 'Operational',
    'Reopened': 'Issue Reported',
  };
  if (updates.status && assetStatusMap[updates.status] && assetId) {
    await supabase.from('assets').update({ status: assetStatusMap[updates.status] }).eq('id', assetId);
  }

  // Log history
  if (updates.status && assetId) {
    await addHistory(assetId, id, actorName, `Status → ${updates.status}`, updates.maintenance_notes || '');
  }
  return data;
}

export async function assignIssue(issueId, technicianId, technicianName, assetId) {
  const { data, error } = await supabase
    .from('issues')
    .update({ assigned_to: technicianId, status: 'Assigned' })
    .eq('id', issueId)
    .select()
    .single();
  if (error) throw error;
  await addHistory(assetId, issueId, 'Admin', 'Issue Assigned', `Assigned to ${technicianName}`);
  return data;
}

// ============================================================
// TECHNICIANS LIST
// ============================================================

export async function getTechnicians() {
  const { data, error } = await supabase.from('profiles').select('id, full_name').eq('role', 'technician');
  if (error) throw error;
  return data || [];
}

// ============================================================
// ASSET HISTORY
// ============================================================

export async function getAssetHistory(assetId) {
  const { data, error } = await supabase
    .from('asset_history')
    .select('*')
    .eq('asset_id', assetId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function addHistory(assetId, issueId, actorName, action, notes = '') {
  await supabase.from('asset_history').insert([{ asset_id: assetId, issue_id: issueId, actor_name: actorName, action, notes }]);
}

// ============================================================
// DASHBOARD STATS
// ============================================================

export async function getDashboardStats() {
  const [assets, issues] = await Promise.all([
    supabase.from('assets').select('status'),
    supabase.from('issues').select('status, priority, created_at'),
  ]);

  const assetData = assets.data || [];
  const issueData = issues.data || [];

  const today = new Date().toDateString();
  return {
    totalAssets: assetData.length,
    operational: assetData.filter(a => a.status === 'Operational').length,
    outOfService: assetData.filter(a => a.status === 'Out of Service').length,
    openIssues: issueData.filter(i => !['Resolved','Closed'].includes(i.status)).length,
    criticalIssues: issueData.filter(i => i.priority === 'Critical' && !['Resolved','Closed'].includes(i.status)).length,
    resolvedToday: issueData.filter(i => i.status === 'Resolved' && new Date(i.created_at).toDateString() === today).length,
  };
}

// ============================================================
// STORAGE — Evidence Upload
// ============================================================

export async function uploadEvidence(file, issueId) {
  const ext = file.name.split('.').pop();
  const path = `evidence/${issueId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('evidence').upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from('evidence').getPublicUrl(path);
  return data.publicUrl;
}
