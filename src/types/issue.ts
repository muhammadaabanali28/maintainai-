import * as z from 'zod';

export const issueSchema = z.object({
  id: z.string().uuid().optional(),
  issue_number: z.string().optional(),
  asset_id: z.string().min(1, 'Please select an asset'),
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']),
  category: z.enum(['Mechanical', 'Electrical', 'Software', 'General', 'Safety']),
  reporter_name: z.string().min(2, 'Reporter name is required'),
  reporter_email: z.string().email('Valid email is required').optional().or(z.literal('')),
  phone: z.string().optional(),
  evidence_image: z.string().optional(),
  status: z.string().default('Reported'),
  assigned_to: z.string().uuid().optional().nullable(),
  maintenance_notes: z.string().optional().nullable(),
  parts_used: z.string().optional().nullable(),
  maintenance_cost: z.number().min(0, 'Cost cannot be negative').optional().nullable(),
  resolution_evidence: z.string().optional().nullable(),
  created_at: z.string().optional(),
});

export type Issue = z.infer<typeof issueSchema>;
