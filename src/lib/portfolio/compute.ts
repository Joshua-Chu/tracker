import { parseTradedAt } from "#/lib/portfolio/dates.ts";
import type {
	PortfolioState,
	StockComputed,
	StockEntry,
	TxType,
} from "./types.ts";

/** Initial capital plus all logged capital additions (full deposit base). */
export function totalDepositedCapital(state: PortfolioState): number {
	return (
		state.capital + state.capitalAdditions.reduce((sum, a) => sum + a.amount, 0)
	);
}

/**
 * Cash after trade settlement: each buy spends (notional + fees), each sell adds
 * (notional − fees). Equals pool deposits minus open cost basis plus cumulative
 * realized P&amp;L from closed lots (sell proceeds include returned principal and gains).
 */
export function cashAfterTradeFlows(state: PortfolioState): number {
	let cash = totalDepositedCapital(state);
	for (const tk of Object.keys(state.stocks)) {
		for (const t of state.stocks[tk].transactions) {
			if (t.type === "buy") {
				cash -= t.shares * t.price + t.fees;
			} else {
				cash += t.shares * t.price - t.fees;
			}
		}
	}
	return cash;
}

export type RealizedSellRow = {
	id: number;
	ticker: string;
	date: string;
	shares: number;
	price: number;
	fees: number;
	proceeds: number;
	costBasisRemoved: number;
	realized: number;
};

/** One row per sell, with allocated cost and realized P&amp;L (average-cost lot). */
export function listRealizedSellRows(state: PortfolioState): RealizedSellRow[] {
	const rows: RealizedSellRow[] = [];
	for (const tk of Object.keys(state.stocks)) {
		const entry = state.stocks[tk];
		let netShares = 0;
		let costBasis = 0;
		for (const t of entry.transactions) {
			if (t.type === "buy") {
				costBasis += t.shares * t.price + t.fees;
				netShares += t.shares;
			} else {
				const avg = netShares > 0 ? costBasis / netShares : 0;
				const costBasisRemoved = avg * t.shares;
				const realized = (t.price - avg) * t.shares - t.fees;
				const proceeds = t.shares * t.price - t.fees;
				costBasis -= costBasisRemoved;
				netShares -= t.shares;
				rows.push({
					id: t.id,
					ticker: tk,
					date: t.date,
					shares: t.shares,
					price: t.price,
					fees: t.fees,
					proceeds,
					costBasisRemoved,
					realized,
				});
			}
		}
	}
	rows.sort((a, b) => a.id - b.id);
	return rows;
}

/** Aggregate closed sells per ticker for report tables (avg prices, fees, % on cost). */
export type RealizedTickerSummary = {
	ticker: string;
	sells: number;
	sharesSold: number;
	avgBuy: number;
	avgSell: number;
	feesOnSells: number;
	costBasisRemoved: number;
	realized: number;
	pctReturnOnCost: number | null;
};

export function summarizeRealizedByTicker(
	state: PortfolioState,
): RealizedTickerSummary[] {
	const m = new Map<
		string,
		{
			sells: number;
			sharesSold: number;
			grossSellNotional: number;
			costBasisRemoved: number;
			feesOnSells: number;
			realized: number;
		}
	>();
	for (const r of listRealizedSellRows(state)) {
		const cur = m.get(r.ticker) ?? {
			sells: 0,
			sharesSold: 0,
			grossSellNotional: 0,
			costBasisRemoved: 0,
			feesOnSells: 0,
			realized: 0,
		};
		cur.sells += 1;
		cur.sharesSold += r.shares;
		cur.grossSellNotional += r.shares * r.price;
		cur.costBasisRemoved += r.costBasisRemoved;
		cur.feesOnSells += r.fees;
		cur.realized += r.realized;
		m.set(r.ticker, cur);
	}
	return [...m.entries()]
		.map(([ticker, v]) => {
			const avgBuy = v.sharesSold > 0 ? v.costBasisRemoved / v.sharesSold : 0;
			const avgSell = v.sharesSold > 0 ? v.grossSellNotional / v.sharesSold : 0;
			const pctReturnOnCost =
				v.costBasisRemoved > 0 ? (v.realized / v.costBasisRemoved) * 100 : null;
			return {
				ticker,
				sells: v.sells,
				sharesSold: v.sharesSold,
				avgBuy,
				avgSell,
				feesOnSells: v.feesOnSells,
				costBasisRemoved: v.costBasisRemoved,
				realized: v.realized,
				pctReturnOnCost,
			};
		})
		.sort((a, b) => Math.abs(b.realized) - Math.abs(a.realized));
}

/** One ledger row per transaction with gross/notional, cash net of fees, and sell P&amp;L. */
export type StockLedgerRow = {
	id: number;
	type: TxType;
	date: string;
	shares: number;
	price: number;
	fees: number;
	/** shares × price (before fees) */
	grossNotional: number;
	/** Cash flow: buys negative (incl. fees), sells positive (proceeds after fees) */
	netCash: number;
	sellRealized: number | null;
};

export function buildStockLedgerRows(
	entry: StockEntry | undefined,
): StockLedgerRow[] {
	if (!entry?.transactions.length) {
		return [];
	}
	const rows: StockLedgerRow[] = [];
	let netShares = 0;
	let costBasis = 0;
	for (const t of entry.transactions) {
		const shares = Number(t.shares);
		const price = Number(t.price);
		const fees = Number(t.fees);
		const grossNotional = shares * price;
		if (t.type === "buy") {
			const netCash = -(grossNotional + fees);
			costBasis += grossNotional + fees;
			netShares += shares;
			rows.push({
				id: t.id,
				type: t.type,
				date: t.date,
				shares,
				price,
				fees,
				grossNotional,
				netCash,
				sellRealized: null,
			});
		} else {
			const avg = netShares > 0 ? costBasis / netShares : 0;
			const sellRealized = (price - avg) * shares - fees;
			const netCash = grossNotional - fees;
			costBasis -= avg * shares;
			netShares -= shares;
			rows.push({
				id: t.id,
				type: t.type,
				date: t.date,
				shares,
				price,
				fees,
				grossNotional,
				netCash,
				sellRealized,
			});
		}
	}
	return rows;
}

export function computeStock(entry: StockEntry | undefined): StockComputed {
	if (!entry) {
		return {
			netShares: 0,
			costBasis: 0,
			breakeven: 0,
			realized: 0,
			mktVal: 0,
			unrealized: 0,
			mktPrice: 0,
		};
	}
	const txs = entry.transactions;
	let netShares = 0;
	let costBasis = 0;
	let realized = 0;
	for (const t of txs) {
		if (t.type === "buy") {
			costBasis += t.shares * t.price + t.fees;
			netShares += t.shares;
		} else {
			const avg = netShares > 0 ? costBasis / netShares : 0;
			realized += (t.price - avg) * t.shares - t.fees;
			costBasis -= avg * t.shares;
			netShares -= t.shares;
		}
	}
	if (netShares < 0) {
		netShares = 0;
	}
	if (costBasis < 0) {
		costBasis = 0;
	}
	const breakeven = netShares > 0 ? costBasis / netShares : 0;
	const mktPrice = entry.price || 0;
	const mktVal = netShares * mktPrice;
	const unrealized = mktVal - costBasis;
	return {
		netShares,
		costBasis,
		breakeven,
		realized,
		mktVal,
		unrealized,
		mktPrice,
	};
}

export function aggregateOverview(state: PortfolioState) {
	const tickers = Object.keys(state.stocks);
	let totalCost = 0;
	let totalMkt = 0;
	let totalRealized = 0;
	for (const tk of tickers) {
		const c = computeStock(state.stocks[tk]);
		totalCost += c.costBasis;
		totalMkt += c.mktVal;
		totalRealized += c.realized;
	}
	const totalPnl = totalMkt - totalCost;
	const pnlPct = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;
	const totalDeposited = totalDepositedCapital(state);
	/** Brokerage-style cash including proceeds from past sales (gains + principal). */
	const cashSettlement = cashAfterTradeFlows(state);
	/** Deposits not tied up in open positions at cost (excludes realized P&amp;L left in cash). */
	const cash = totalDeposited - totalCost;
	const totalReturn =
		totalDeposited > 0
			? ((totalMkt + cashSettlement - totalDeposited) / totalDeposited) * 100
			: 0;
	return {
		tickers,
		totalCost,
		totalMkt,
		totalRealized,
		totalPnl,
		pnlPct,
		cash,
		cashSettlement,
		totalDeposited,
		totalReturn,
	};
}

/** Sum of all trade fees (buys and sells). */
export function sumTransactionFees(state: PortfolioState): number {
	let s = 0;
	for (const tk of Object.keys(state.stocks)) {
		for (const t of state.stocks[tk].transactions) {
			s += t.fees;
		}
	}
	return s;
}

export function countAllTransactions(state: PortfolioState): number {
	return Object.values(state.stocks).reduce(
		(n, e) => n + e.transactions.length,
		0,
	);
}

export function countTxByType(state: PortfolioState): {
	buys: number;
	sells: number;
} {
	let buys = 0;
	let sells = 0;
	for (const e of Object.values(state.stocks)) {
		for (const t of e.transactions) {
			if (t.type === "buy") buys++;
			else sells++;
		}
	}
	return { buys, sells };
}

export function earliestActivityDate(state: PortfolioState): Date | null {
	let min: Date | null = null;
	for (const e of Object.values(state.stocks)) {
		for (const t of e.transactions) {
			const d = parseTradedAt(t.date);
			if (!d) continue;
			if (!min || d.getTime() < min.getTime()) min = d;
		}
	}
	return min;
}

export function daysSinceFirstActivity(state: PortfolioState): number | null {
	const first = earliestActivityDate(state);
	if (!first) return null;
	const days = Math.floor((Date.now() - first.getTime()) / 86400000);
	return Math.max(1, days);
}

/** Fractional calendar days since first trade (for CAGR; avoids same-day blowups). */
export function elapsedDaysSinceFirstActivity(
	state: PortfolioState,
): number | null {
	const first = earliestActivityDate(state);
	if (!first) return null;
	return (Date.now() - first.getTime()) / 86_400_000;
}

/** CAGR-style annualized % from total return over `days` (365-day basis). */
export function annualizedFromTotalReturn(
	totalReturnPct: number,
	days: number,
): number | null {
	if (days < 1e-9 || !Number.isFinite(totalReturnPct) || !Number.isFinite(days))
		return null;
	const r = totalReturnPct / 100;
	if (r <= -1) return null;
	const exp = 365 / days;
	if (exp > 3650) return null;
	const ann = (1 + r) ** exp - 1;
	const pctAnn = ann * 100;
	if (!Number.isFinite(pctAnn)) return null;
	return pctAnn;
}

export type TradeOverviewStats = {
	closedSells: number;
	winningSells: number;
	winRatePct: number | null;
	totalFees: number;
	sumCostBasisRemoved: number;
	realizedReturnOnCostPct: number | null;
	feeDragPctOfGain: number | null;
	returnOnDeployedPct: number | null;
	openPositions: number;
	grossCombinedPnl: number;
};

export function computeTradeOverviewStats(
	state: PortfolioState,
	agg: ReturnType<typeof aggregateOverview>,
): TradeOverviewStats {
	const sells = listRealizedSellRows(state);
	const closedSells = sells.length;
	const winningSells = sells.filter((r) => r.realized > 0).length;
	const winRatePct =
		closedSells > 0 ? (winningSells / closedSells) * 100 : null;
	const totalFees = sumTransactionFees(state);
	const sumCost = sells.reduce((s, r) => s + r.costBasisRemoved, 0);
	const sumRealized = sells.reduce((s, r) => s + r.realized, 0);
	const realizedReturnOnCostPct =
		sumCost > 0 ? (sumRealized / sumCost) * 100 : null;
	const grossCombinedPnl = agg.totalRealized + agg.totalPnl;
	const feeDragPctOfGain =
		grossCombinedPnl > 0 ? (totalFees / grossCombinedPnl) * 100 : null;
	const returnOnDeployedPct =
		agg.totalCost > 0 ? (grossCombinedPnl / agg.totalCost) * 100 : null;
	let openPositions = 0;
	for (const tk of Object.keys(state.stocks)) {
		const c = computeStock(state.stocks[tk]);
		if (c.netShares > 0) openPositions++;
	}
	return {
		closedSells,
		winningSells,
		winRatePct,
		totalFees,
		sumCostBasisRemoved: sumCost,
		realizedReturnOnCostPct,
		feeDragPctOfGain,
		returnOnDeployedPct,
		openPositions,
		grossCombinedPnl,
	};
}

export function bestWorstOpenHolding(state: PortfolioState): {
	best: { ticker: string; pct: number } | null;
	worst: { ticker: string; pct: number } | null;
} {
	let best: { ticker: string; pct: number } | null = null;
	let worst: { ticker: string; pct: number } | null = null;
	for (const tk of Object.keys(state.stocks)) {
		const c = computeStock(state.stocks[tk]);
		if (c.netShares <= 0 || c.costBasis <= 0) continue;
		const p = (c.unrealized / c.costBasis) * 100;
		if (!best || p > best.pct) best = { ticker: tk, pct: p };
		if (!worst || p < worst.pct) worst = { ticker: tk, pct: p };
	}
	return { best, worst };
}

/** Latest manual quote save across all tickers (for “stale prices” notice). */
export function latestPriceUpdate(state: PortfolioState): Date | null {
	let max: Date | null = null;
	for (const e of Object.values(state.stocks)) {
		if (!e.priceUpdatedAt) continue;
		const d = new Date(e.priceUpdatedAt);
		if (Number.isNaN(d.getTime())) continue;
		if (!max || d.getTime() > max.getTime()) max = d;
	}
	return max;
}
