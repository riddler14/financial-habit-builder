const { z } = require('zod');

exports.registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 
    'Password must contain uppercase, lowercase, and number')
});

exports.loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

exports.transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.number().positive(),
  category: z.enum(['food', 'transport', 'rent', 'utilities', 'entertainment', 'healthcare', 'salary', 'freelance', 'investment', 'other']),
  description: z.string().max(200).optional(),
  date: z.coerce.date()
});
exports.transactionUpdateSchema = exports.transactionSchema.partial();
exports.habitSchema = z.object({
  name: z.string().min(1).max(100),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  targetAmount: z.number().min(0).optional(),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional()
});

exports.savingsGoalSchema = z.object({
  name: z.string().min(1).max(100),
  targetAmount: z.number().positive(),
  deadline: z.coerce.date().optional(),
  category: z.enum(['emergency', 'vacation', 'education', 'home', 'retirement', 'other']).optional()
});