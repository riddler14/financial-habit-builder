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
  source: z.string().trim().max(100).optional(),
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

exports.profileSchema = z.object({
  financialProfile: z.object({
    monthlyBudget: z.number().finite().min(0),
    currency: z.string().trim().regex(/^[A-Z]{3}$/),
    riskTolerance: z.enum(['low', 'medium', 'high'])
  }),
  incomeSources: z.array(z.object({
    source: z.string().trim().min(1).max(100),
    amount: z.number().finite().positive(),
    frequency: z.enum(['weekly', 'bi-weekly', 'monthly'])
  })).max(50)
});

exports.wealthSnapshotSchema = z.object({
  totalSavings: z.number().finite().min(0),
  totalInvestments: z.number().finite().min(0),
  otherAssets: z.number().finite().min(0),
  totalLiabilities: z.number().finite().min(0)
});