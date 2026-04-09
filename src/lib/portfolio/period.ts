import {
	endOfDay,
	isDateInRange,
	parseTradedAt,
	startOfDay,
} from "#/lib/portfolio/dates.ts";
import type { PortfolioState } from "#/lib/portfolio/types.ts";

export type PeriodPreset =
	| "all"
	| "7d"
	| "30d"
	| "90d"
	| "ytd"
	| "custom"
	| "cal_month"
	| "cal_month_only"
	| "cal_year";

export type PeriodRange = { from: Date; to: Date };

/** Optional bounds for custom and calendar-based presets (see `resolvePeriodRange`). */
export type PeriodResolveInput = {
	from?: string;
	to?: string;
	/** `YYYY-MM` from `<input type="month">` */
	calMonth?: string;
	/** 1–12 for `cal_month_only` (uses `anchorYear`, default current local year). */
	monthOnly?: number;
	anchorYear?: number;
	/** 4-digit year for `cal_year`. */
	calYear?: number;
};

function calendarMonthRange(
	year: number,
	monthIndex1: number,
): PeriodRange | null {
	if (
		!Number.isInteger(year) ||
		!Number.isInteger(monthIndex1) ||
		monthIndex1 < 1 ||
		monthIndex1 > 12
	) {
		return null;
	}
	const m0 = monthIndex1 - 1;
	const from = startOfDay(new Date(year, m0, 1));
	const to = endOfDay(new Date(year, m0 + 1, 0));
	return { from, to };
}

export function resolvePeriodRange(
	preset: PeriodPreset,
	input?: PeriodResolveInput,
): PeriodRange | null {
	if (preset === "all") {
		return null;
	}
	if (preset === "custom") {
		if (!input?.from || !input?.to) {
			return null;
		}
		return {
			from: startOfDay(new Date(input.from)),
			to: endOfDay(new Date(input.to)),
		};
	}
	if (preset === "cal_month") {
		const raw = input?.calMonth?.trim();
		if (!raw || !/^\d{4}-\d{2}$/.test(raw)) {
			return null;
		}
		const [ys, ms] = raw.split("-");
		const year = Number(ys);
		const monthIndex1 = Number(ms);
		return calendarMonthRange(year, monthIndex1);
	}
	if (preset === "cal_month_only") {
		const y = input?.anchorYear ?? new Date().getFullYear();
		const m = input?.monthOnly;
		if (m === undefined || !Number.isInteger(m) || m < 1 || m > 12) {
			return null;
		}
		return calendarMonthRange(y, m);
	}
	if (preset === "cal_year") {
		const y = input?.calYear;
		if (y === undefined || !Number.isInteger(y) || y < 1 || y > 9999) {
			return null;
		}
		return {
			from: startOfDay(new Date(y, 0, 1)),
			to: endOfDay(new Date(y, 11, 31)),
		};
	}
	const to = endOfDay(new Date());
	let from: Date;
	if (preset === "ytd") {
		from = startOfDay(new Date(new Date().getFullYear(), 0, 1));
	} else {
		const days =
			preset === "7d" ? 7 : preset === "30d" ? 30 : preset === "90d" ? 90 : 30;
		from = startOfDay(
			new Date(to.getTime() - (days - 1) * 24 * 60 * 60 * 1000),
		);
	}
	return { from, to };
}

export type PeriodMetrics = {
	realizedInPeriod: number;
	buyNotional: number;
	sellNotional: number;
	buyCount: number;
	sellCount: number;
	capitalAddedInPeriod: number;
};

export function aggregatePeriodMetrics(
	state: PortfolioState,
	range: PeriodRange | null,
): PeriodMetrics | null {
	if (!range) {
		return null;
	}
	const { from, to } = range;
	let realizedInPeriod = 0;
	let buyNotional = 0;
	let sellNotional = 0;
	let buyCount = 0;
	let sellCount = 0;

	for (const tk of Object.keys(state.stocks)) {
		const entry = state.stocks[tk];
		const txs = [...entry.transactions].sort((a, b) => a.id - b.id);
		let netShares = 0;
		let costBasis = 0;
		for (const t of txs) {
			const td = parseTradedAt(t.date);
			const inRange = td ? isDateInRange(td, from, to) : false;
			if (t.type === "buy") {
				if (inRange) {
					buyNotional += t.shares * t.price + t.fees;
					buyCount += 1;
				}
				costBasis += t.shares * t.price + t.fees;
				netShares += t.shares;
			} else {
				const avg = netShares > 0 ? costBasis / netShares : 0;
				const r = (t.price - avg) * t.shares - t.fees;
				if (inRange) {
					realizedInPeriod += r;
					sellNotional += t.shares * t.price - t.fees;
					sellCount += 1;
				}
				costBasis -= avg * t.shares;
				netShares -= t.shares;
			}
		}
	}

	let capitalAddedInPeriod = 0;
	for (const a of state.capitalAdditions) {
		const d =
			a.createdAt instanceof Date
				? a.createdAt
				: new Date(a.createdAt as string | number);
		if (!Number.isNaN(d.getTime()) && isDateInRange(d, from, to)) {
			capitalAddedInPeriod += a.amount;
		}
	}

	return {
		realizedInPeriod,
		buyNotional,
		sellNotional,
		buyCount,
		sellCount,
		capitalAddedInPeriod,
	};
}
