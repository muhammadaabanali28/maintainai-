import { Asset } from '../types/asset';
import { Issue } from '../types/issue';

type DbRow = Record<string, unknown>;

function nestedAsset(asset: DbRow | null | undefined) {
  if (!asset) return null;
  return {
    asset_name: (asset.name ?? asset.asset_name) as string,
    asset_code: asset.asset_code as string,
    location: asset.location as string,
    category: asset.category as string | undefined,
    condition: asset.condition as string | undefined,
  };
}

export function mapAssetFromDb(row: DbRow | null): Asset | null {
  if (!row) return null;
  return {
    id: row.id as string | undefined,
    asset_name: (row.name ?? row.asset_name) as string,
    asset_code: row.asset_code as string,
    category: row.category as string,
    location: row.location as string,
    condition: row.condition as string,
    status: row.status as string,
    assigned_to: (row.assigned_technician_id ?? row.assigned_to) as string | null | undefined,
    last_service: (row.last_service_date ?? row.last_service) as string | null | undefined,
    next_service: (row.next_service_date ?? row.next_service) as string | null | undefined,
    notes: (row.description ?? row.notes) as string | null | undefined,
    created_at: row.created_at as string | undefined,
    updated_at: row.updated_at as string | undefined,
  };
}

export function mapAssetsFromDb(rows: DbRow[] | null): Asset[] {
  return (rows ?? []).map((row) => mapAssetFromDb(row)!);
}

export function mapAssetToDb(asset: Partial<Asset>): DbRow {
  const db: DbRow = {};
  if (asset.asset_name !== undefined) db.name = asset.asset_name;
  if (asset.asset_code !== undefined) db.asset_code = asset.asset_code;
  if (asset.category !== undefined) db.category = asset.category;
  if (asset.location !== undefined) db.location = asset.location;
  if (asset.condition !== undefined) db.condition = asset.condition;
  if (asset.status !== undefined) db.status = asset.status;
  if (asset.notes !== undefined) db.description = asset.notes || null;
  if (asset.last_service !== undefined) db.last_service_date = asset.last_service || null;
  if (asset.next_service !== undefined) db.next_service_date = asset.next_service || null;
  return db;
}

export function mapIssueFromDb(row: DbRow | null): Record<string, unknown> | null {
  if (!row) return null;
  const asset = nestedAsset((row.asset ?? row.assets) as DbRow | null);
  return {
    ...row,
    evidence_image: row.evidence_url ?? row.evidence_image,
    maintenance_cost: row.cost ?? row.maintenance_cost ?? 0,
    phone: row.reporter_contact ?? row.phone,
    resolution_evidence: row.resolution_evidence ?? row.evidence_url,
    assets: asset,
    asset,
  };
}

export function mapIssuesFromDb(rows: DbRow[] | null): Record<string, unknown>[] {
  return (rows ?? []).map((row) => mapIssueFromDb(row)!);
}

export function mapIssueToDb(issue: Partial<Issue>): DbRow {
  const db: DbRow = {};
  if (issue.asset_id !== undefined) db.asset_id = issue.asset_id;
  if (issue.title !== undefined) db.title = issue.title;
  if (issue.description !== undefined) db.description = issue.description;
  if (issue.priority !== undefined) db.priority = issue.priority;
  if (issue.category !== undefined) db.category = issue.category;
  if (issue.reporter_name !== undefined) db.reporter_name = issue.reporter_name;
  if (issue.phone !== undefined) db.reporter_contact = issue.phone || null;
  if (issue.status !== undefined) db.status = issue.status;
  if (issue.assigned_to !== undefined) db.assigned_to = issue.assigned_to;
  if (issue.maintenance_notes !== undefined) db.maintenance_notes = issue.maintenance_notes;
  if (issue.parts_used !== undefined) db.parts_used = issue.parts_used;
  if (issue.maintenance_cost !== undefined) db.cost = issue.maintenance_cost;
  if (issue.evidence_image !== undefined) db.evidence_url = issue.evidence_image || null;
  if (issue.issue_number !== undefined) db.issue_number = issue.issue_number;
  return db;
}

export function mapHistoryFromDb(row: DbRow) {
  return {
    id: row.id as string,
    asset_id: row.asset_id as string,
    event_type: (row.action ?? row.event_type) as string,
    description: (row.notes ?? row.description) as string,
    performed_by: (row.actor_name ?? row.performed_by) as string | null,
    created_at: row.created_at as string,
  };
}

export const ASSET_SELECT = 'id, asset_code, name, category, location, condition, status, description, last_service_date, next_service_date, created_at, updated_at';
export const ASSET_JOIN_SELECT = 'name, asset_code, location, category, condition';
export const ISSUE_SELECT = 'id, issue_number, asset_id, title, description, category, priority, status, reporter_name, reporter_contact, assigned_to, maintenance_notes, parts_used, cost, evidence_url, created_at, updated_at';
