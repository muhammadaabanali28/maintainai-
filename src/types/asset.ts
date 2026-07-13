import * as z from 'zod';

export const assetSchema = z.object({
  id: z.string().uuid().optional(),
  asset_name: z.string().min(2, 'Asset Name is required'),
  asset_code: z.string().min(2, 'Asset Code is required'),
  category: z.string().min(1, 'Category is required'),
  location: z.string().min(1, 'Location is required'),
  condition: z.string().min(1, 'Condition is required'),
  status: z.string().min(1, 'Status is required'),
  assigned_to: z.string().nullable().optional(),
  purchase_date: z.string().nullable().optional(),
  installation_date: z.string().nullable().optional(),
  last_service: z.string().nullable().optional(),
  next_service: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type Asset = z.infer<typeof assetSchema>;
