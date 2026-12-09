import { z } from 'zod';

export const EMPLOYEES = [
  'Priya Sharma',
  'Alex Rivera',
  'Maya Chen',
  'Jordan Lee',
  'Rahul Nair',
];

export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Task title must be at least 2 characters'),
  description: z.string().trim().optional().default(''),
  assignedEmployee: z.string().trim().optional().default(''),
  priority: z.enum(['Low', 'Medium', 'High']).optional().default('Medium'),
  dueDate: z
    .string()
    .optional()
    .default('')
    .refine((val) => !val || !Number.isNaN(Date.parse(val)), {
      message: 'Please enter a valid due date',
    }),
  status: z.enum(['Pending', 'In Progress', 'Completed']).optional().default('Pending'),
});
