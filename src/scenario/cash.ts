import { z } from "zod";

export const cashSchema = z.strictObject({
  eligible: z.int().min(0).max(1e9),
  uptake: z.number().min(0).max(100),
  amount: z.number().min(0).max(1e6),
  months: z.int().min(1).max(12),
  frequency: z.int().min(1).max(4),
  overhead: z.number().min(0).max(100),
  fixed: z.number().min(0).max(1e12),
});
const budgetSchema = z.number().min(0).max(1e14);
export function cash(input: unknown, budget: number) {
  const { eligible, uptake, amount, months, frequency, overhead, fixed } =
    cashSchema.parse(input);
  budgetSchema.parse(budget);
  const participants = (eligible * uptake) / 100,
    payments = participants * months * frequency,
    direct = payments * amount,
    admin = fixed + (direct * overhead) / 100,
    cost = direct + admin;
  const ceiling =
    payments > 0 && fixed <= budget
      ? (budget - fixed) / (payments * (1 + overhead / 100))
      : null;
  return {
    participants,
    direct,
    admin,
    cost,
    remaining: budget - cost,
    ceiling: Number.isFinite(ceiling) ? ceiling : null,
  };
}
export const pilot = {
  eligible: 12000,
  uptake: 75,
  amount: 120,
  months: 10,
  frequency: 1,
  overhead: 5,
  fixed: 60000,
};
