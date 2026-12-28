import { z } from 'zod';

export const DeptSchema = z.enum(['CS', 'Stitching', 'Assembly', 'Stockfitting', 'Autocut']);

export const RecordInputSchema = z.object({
  id: z.string().min(1),
  dp: DeptSchema,
  d: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  l: z.string().min(1),
  m: z.string().default(''),
  p: z.string().default(''),
  o: z.string().default(''),
  s: z.string().min(1),
  e: z.string().min(1),
  md: z.string().default(''),
  n: z.string().default(''),
  g: z.string().default(''),
  model: z.string().optional().default(''),
  shiftId: z.string().optional().default(''),
  andonCall: z.string().optional().default(''),
  andonArrive: z.string().optional().default(''),
  andonRepair: z.string().optional().default(''),
  user: z.string().optional().default(''),
  at: z.string().optional(), // baseUpdatedAt for optimistic locking
});

export const UpsertPayloadSchema = z.object({
  records: z.array(RecordInputSchema).min(1),
  user: z.string().optional().default(''),
});

export const IdsPayloadSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  user: z.string().optional().default(''),
  action: z.enum(['delete', 'restore']).optional().default('delete'),
});

export const ReplaceDeptSchema = z.object({
  dp: DeptSchema,
  records: z.array(RecordInputSchema),
  user: z.string().optional().default(''),
});

export const ConfigPatchSchema = z.object({
  set: z.record(z.string(), z.unknown()).optional().default({}),
  del: z.array(z.string()).optional().default([]),
  user: z.string().optional().default(''),
});
