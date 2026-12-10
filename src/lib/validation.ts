import { z } from "zod";

export const taskSchema = z.object({
  title: z.string().trim().min(1).max(160),
  notes: z.string().trim().max(2000).optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  estimatedMinutes: z.number().int().min(5).max(600).default(30),
  dueAt: z.string().datetime().optional().nullable(),
});

export const subjectSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional().nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#087F68"),
});

export const goalSchema = z.object({
  title: z.string().trim().min(1).max(160),
  period: z.enum(["daily", "weekly", "monthly"]).default("weekly"),
  targetValue: z.number().int().min(1).max(10000).default(5),
  currentValue: z.number().int().min(0).max(10000).default(0),
  unit: z.string().trim().min(1).max(40).default("tasks"),
  targetDate: z.string().datetime().optional().nullable(),
});

export const eventSchema = z.object({
  title: z.string().trim().min(1).max(160),
  subjectId: z.string().uuid().optional().nullable(),
  taskId: z.string().uuid().optional().nullable(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  eventType: z.enum(["study", "break", "exam", "other"]).default("study"),
}).refine((value) => new Date(value.endsAt) > new Date(value.startsAt), { message: "End time must be after start time." });
