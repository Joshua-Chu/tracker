import { z } from "zod";

export const transactionFormSchema = z.object({
	type: z.enum(["buy", "sell"]),
	shares: z
		.string()
		.min(1, "Enter shares")
		.refine((s) => {
			const n = Number.parseFloat(s);
			return !Number.isNaN(n) && n > 0;
		}, "Shares must be greater than zero"),
	price: z
		.string()
		.min(1, "Enter price per share")
		.refine((s) => {
			const n = Number.parseFloat(s);
			return !Number.isNaN(n) && n > 0;
		}, "Price must be greater than zero"),
	fees: z
		.string()
		.transform((s) => (s.trim() === "" ? "0" : s))
		.refine((s) => {
			const n = Number.parseFloat(s);
			return !Number.isNaN(n) && n >= 0;
		}, "Fees must be zero or positive"),
});

export type TransactionFormInput = z.infer<typeof transactionFormSchema>;
