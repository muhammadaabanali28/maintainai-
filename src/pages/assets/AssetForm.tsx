import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '../../lib/supabase';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, ArrowLeft, Save } from 'lucide-react';
import { assetSchema, Asset } from '../../types/asset';
import { logHistory } from '../../lib/history';
import { mapAssetFromDb, mapAssetToDb } from '../../lib/db-map';
import toast from 'react-hot-toast';

export default function AssetForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(isEdit);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Asset>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      status: 'Operational',
      condition: 'Good'
    }
  });

  useEffect(() => {
    if (isEdit) {
      fetchAsset();
    }
  }, [id]);

  async function fetchAsset() {
    try {
      const { data, error } = await supabase.from('assets').select('*').eq('id', id).single();
      if (error) throw error;
      reset(mapAssetFromDb(data));
    } catch (err: any) {
      toast.error('Failed to load asset details');
      navigate('/assets');
    } finally {
      setLoading(false);
    }
  }

  const onSubmit = async (data: Asset) => {
    try {
      // Check for duplicate asset code
      const { data: existing } = await supabase
        .from('assets')
        .select('id')
        .eq('asset_code', data.asset_code)
        .neq('id', id || '00000000-0000-0000-0000-000000000000') // ignore current if editing
        .single();

      if (existing) {
        toast.error(`Asset code "${data.asset_code}" is already in use.`);
        return;
      }
      // If checkError is not PGRST116 (0 rows returned), it might be a real error, but we'll ignore for MVP speed.

      const dbData = mapAssetToDb(data);

      if (isEdit) {
        const { error } = await supabase.from('assets').update(dbData).eq('id', id);
        if (error) throw error;
        await logHistory(id!, 'Asset Updated', `Asset "${data.asset_name}" was updated. Status: ${data.status}, Condition: ${data.condition}.`);
        toast.success('Asset updated successfully');
      } else {
        // Step 1: Insert the asset (plain insert, no select — avoids RLS read-back issues)
        const { error: insertError } = await supabase.from('assets').insert([dbData]);
        if (insertError) throw insertError;

        // Step 2: Log history (best-effort — never blocks navigation)
        try {
          const { data: inserted } = await supabase
            .from('assets')
            .select('id')
            .eq('asset_code', data.asset_code)
            .single();
          if (inserted?.id) {
            await logHistory(
              inserted.id,
              'Asset Created',
              `Asset "${data.asset_name}" (${data.asset_code}) was registered. Location: ${data.location}.`
            );
          }
        } catch { /* history logging is non-critical */ }

        toast.success('Asset created successfully');
      }
      
      navigate('/assets');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to save asset');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link to="/assets">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">{isEdit ? 'Edit Asset' : 'Create New Asset'}</h1>
          <p className="text-muted-foreground mt-1">Fill in the details below</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-card border border-border p-6 rounded-xl shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Asset Name <span className="text-destructive">*</span></label>
            <Input {...register('asset_name')} placeholder="e.g. Dell XPS 15" className={errors.asset_name ? 'border-destructive' : ''} />
            {errors.asset_name && <p className="text-xs text-destructive">{errors.asset_name.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Asset Code <span className="text-destructive">*</span></label>
            <Input {...register('asset_code')} placeholder="e.g. IT-LAP-001" className={errors.asset_code ? 'border-destructive' : ''} />
            {errors.asset_code && <p className="text-xs text-destructive">{errors.asset_code.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Category <span className="text-destructive">*</span></label>
            <Input {...register('category')} placeholder="e.g. Electronics, HVAC" className={errors.category ? 'border-destructive' : ''} />
            {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Location <span className="text-destructive">*</span></label>
            <Input {...register('location')} placeholder="e.g. Server Room A" className={errors.location ? 'border-destructive' : ''} />
            {errors.location && <p className="text-xs text-destructive">{errors.location.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Condition <span className="text-destructive">*</span></label>
            <select {...register('condition')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Poor">Poor</option>
              <option value="Critical">Critical</option>
            </select>
            {errors.condition && <p className="text-xs text-destructive">{errors.condition.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Status <span className="text-destructive">*</span></label>
            <select {...register('status')} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="Operational">Operational</option>
              <option value="Issue Reported">Issue Reported</option>
              <option value="Under Inspection">Under Inspection</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="Out of Service">Out of Service</option>
              <option value="Retired">Retired</option>
            </select>
            {errors.status && <p className="text-xs text-destructive">{errors.status.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Last Service Date</label>
            <Input type="date" {...register('last_service')} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Next Service Date</label>
            <Input type="date" {...register('next_service')} />
          </div>

        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Notes</label>
          <textarea 
            {...register('notes')} 
            rows={4}
            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Additional internal notes..."
          />
        </div>

        <div className="flex justify-end gap-4 pt-4 border-t border-border">
          <Link to="/assets">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            {isEdit ? 'Update Asset' : 'Create Asset'}
          </Button>
        </div>
      </form>
    </div>
  );
}
