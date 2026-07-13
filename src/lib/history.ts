import { supabase } from './supabase';

/**
 * Log an event to the asset_history table.
 * Silent-fails so it never breaks the main action.
 */
export async function logHistory(
  assetId: string,
  eventType: string,
  description: string,
  performedBy?: string | null
) {
  try {
    await supabase.from('asset_history').insert([
      {
        asset_id: assetId,
        action: eventType,
        notes: description,
        actor_name: performedBy ?? 'System',
      },
    ]);
  } catch {
    // silent – history logging must never break the core flow
  }
}
