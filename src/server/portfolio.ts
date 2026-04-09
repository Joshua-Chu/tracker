import { createServerFn } from "@tanstack/react-start";
import { asc, count, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "#/db/client.ts";
import {
	capitalAdditions,
	portfolioSettings,
	stocks,
	transactions,
} from "#/db/schema.ts";
import { STOCK_COLORS } from "#/lib/portfolio/tickers.ts";
import type { PortfolioState } from "#/lib/portfolio/types.ts";

async function ensureSettings() {
	const db = getDb();
	const existing = await db
		.select()
		.from(portfolioSettings)
		.where(eq(portfolioSettings.id, 1))
		.limit(1);
	if (existing.length === 0) {
		await db.insert(portfolioSettings).values({ id: 1, initialCapital: 0 });
	}
}

export async function loadPortfolioState(): Promise<PortfolioState> {
	const db = getDb();
	await ensureSettings();
	const [settings] = await db
		.select()
		.from(portfolioSettings)
		.where(eq(portfolioSettings.id, 1));
	const stockRows = await db.select().from(stocks).orderBy(asc(stocks.id));
	const txRows = await db.select().from(transactions);
	const additionRows = await db
		.select()
		.from(capitalAdditions)
		.orderBy(desc(capitalAdditions.id));

	const stocksMap: PortfolioState["stocks"] = {};
	const stockIdToTicker = new Map<number, string>();
	for (const s of stockRows) {
		stockIdToTicker.set(s.id, s.ticker);
		const pu = s.priceUpdatedAt;
		const priceUpdatedAt =
			pu == null
				? null
				: pu instanceof Date
					? pu.toISOString()
					: new Date((pu as number) * 1000).toISOString();
		stocksMap[s.ticker] = {
			name: s.name,
			color: s.color,
			price: s.currentPrice,
			priceUpdatedAt,
			transactions: [],
		};
	}
	for (const t of txRows) {
		const ticker = stockIdToTicker.get(t.stockId);
		if (!ticker) {
			continue;
		}
		stocksMap[ticker].transactions.push({
			id: t.id,
			type: t.type,
			shares: t.shares,
			price: t.price,
			fees: t.fees,
			date: t.tradedAt,
		});
	}
	for (const tk of Object.keys(stocksMap)) {
		stocksMap[tk].transactions.sort((a, b) => a.id - b.id);
	}
	const additions: PortfolioState["capitalAdditions"] = additionRows.map(
		(r) => {
			const rawCa = r.createdAt;
			const created =
				rawCa instanceof Date
					? rawCa
					: typeof rawCa === "number"
						? new Date(rawCa * 1000)
						: new Date();
			return {
				id: r.id,
				amount: r.amount,
				note: r.note ?? null,
				createdAt: created.toISOString(),
			};
		},
	);

	return {
		capital: settings?.initialCapital ?? 0,
		stocks: stocksMap,
		capitalAdditions: additions,
	};
}

export const getPortfolio = createServerFn({ method: "GET" }).handler(
	async () => {
		return loadPortfolioState();
	},
);

const setCapitalSchema = z.object({
	amount: z.number().nonnegative(),
});

export const setCapital = createServerFn({ method: "POST" })
	.inputValidator((d) => setCapitalSchema.parse(d))
	.handler(async ({ data }) => {
		const db = getDb();
		await ensureSettings();
		await db
			.update(portfolioSettings)
			.set({ initialCapital: data.amount })
			.where(eq(portfolioSettings.id, 1));
		return loadPortfolioState();
	});

const addCapitalSchema = z.object({
	amount: z.number().positive(),
	note: z.string().max(500).optional(),
});

export const addCapital = createServerFn({ method: "POST" })
	.inputValidator((d) => addCapitalSchema.parse(d))
	.handler(async ({ data }) => {
		const db = getDb();
		await ensureSettings();
		await db.insert(capitalAdditions).values({
			amount: data.amount,
			note: data.note?.trim() ? data.note.trim() : null,
		});
		return loadPortfolioState();
	});

const removeCapitalAdditionSchema = z.object({
	additionId: z.number().int().positive(),
});

export const removeCapitalAddition = createServerFn({ method: "POST" })
	.inputValidator((d) => removeCapitalAdditionSchema.parse(d))
	.handler(async ({ data }) => {
		const db = getDb();
		await ensureSettings();
		const [row] = await db
			.select()
			.from(capitalAdditions)
			.where(eq(capitalAdditions.id, data.additionId))
			.limit(1);
		if (!row) {
			throw new Error("That capital addition is no longer there.");
		}
		const [settings] = await db
			.select()
			.from(portfolioSettings)
			.where(eq(portfolioSettings.id, 1))
			.limit(1);
		const initial = settings?.initialCapital ?? 0;
		const [sumRow] = await db
			.select({
				s: sql<number>`coalesce(sum(${capitalAdditions.amount}), 0)`.mapWith(
					Number,
				),
			})
			.from(capitalAdditions);
		const additionsTotal = sumRow?.s ?? 0;
		const nextPool = initial + additionsTotal - row.amount;
		if (nextPool < 0) {
			throw new Error(
				"Removing this deposit would make total capital negative. Adjust initial capital first if your numbers are out of sync.",
			);
		}
		await db
			.delete(capitalAdditions)
			.where(eq(capitalAdditions.id, data.additionId));
		return loadPortfolioState();
	});

const addStockSchema = z.object({
	ticker: z.string().min(1).max(16),
	name: z.string().min(1).max(200),
	price: z.number().nonnegative(),
});

export const addStock = createServerFn({ method: "POST" })
	.inputValidator((d) => addStockSchema.parse(d))
	.handler(async ({ data }) => {
		const db = getDb();
		await ensureSettings();
		const ticker = data.ticker.toUpperCase();
		const dup = await db
			.select({ id: stocks.id })
			.from(stocks)
			.where(eq(stocks.ticker, ticker))
			.limit(1);
		if (dup.length > 0) {
			throw new Error(`Ticker ${ticker} is already in your tracker.`);
		}
		const [{ n }] = await db.select({ n: count() }).from(stocks);
		const color = STOCK_COLORS[n % STOCK_COLORS.length];
		await db.insert(stocks).values({
			ticker,
			name: data.name,
			color,
			currentPrice: data.price,
			priceUpdatedAt: new Date(),
		});
		return loadPortfolioState();
	});

const tickerSchema = z.object({
	ticker: z.string().min(1).max(16),
});

export const removeStock = createServerFn({ method: "POST" })
	.inputValidator((d) => tickerSchema.parse(d))
	.handler(async ({ data }) => {
		const db = getDb();
		const ticker = data.ticker.toUpperCase();
		await db.delete(stocks).where(eq(stocks.ticker, ticker));
		return loadPortfolioState();
	});

const updatePriceSchema = z.object({
	ticker: z.string().min(1).max(16),
	price: z.number().nonnegative(),
});

export const updateStockPrice = createServerFn({ method: "POST" })
	.inputValidator((d) => updatePriceSchema.parse(d))
	.handler(async ({ data }) => {
		const db = getDb();
		const ticker = data.ticker.toUpperCase();
		await db
			.update(stocks)
			.set({ currentPrice: data.price, priceUpdatedAt: new Date() })
			.where(eq(stocks.ticker, ticker));
		return loadPortfolioState();
	});

const addTxSchema = z.object({
	ticker: z.string().min(1).max(16),
	type: z.enum(["buy", "sell"]),
	shares: z.number().positive(),
	price: z.number().positive(),
	fees: z.number().nonnegative(),
});

export const addTransaction = createServerFn({ method: "POST" })
	.inputValidator((d) => addTxSchema.parse(d))
	.handler(async ({ data }) => {
		const db = getDb();
		const ticker = data.ticker.toUpperCase();
		const [row] = await db
			.select({ id: stocks.id })
			.from(stocks)
			.where(eq(stocks.ticker, ticker))
			.limit(1);
		if (!row) {
			throw new Error(`Unknown ticker: ${ticker}`);
		}
		const tradedAt = new Date().toISOString();
		await db.insert(transactions).values({
			stockId: row.id,
			type: data.type,
			shares: data.shares,
			price: data.price,
			fees: data.fees,
			tradedAt,
		});
		return loadPortfolioState();
	});

const removeTxSchema = z.object({
	transactionId: z.number().int().positive(),
});

export const removeTransaction = createServerFn({ method: "POST" })
	.inputValidator((d) => removeTxSchema.parse(d))
	.handler(async ({ data }) => {
		const db = getDb();
		await db
			.delete(transactions)
			.where(eq(transactions.id, data.transactionId));
		return loadPortfolioState();
	});
