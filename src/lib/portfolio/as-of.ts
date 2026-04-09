import { parseTradedAt } from "#/lib/portfolio/dates.ts";
import type { PortfolioState } from "#/lib/portfolio/types.ts";

/**
 * Initial capital plus all recorded capital additions on or before `asOfEndInclusive`.
 */
export function totalCapitalThroughDate(
	initial: number,
	additions: PortfolioState["capitalAdditions"],
	asOfEndInclusive: Date,
): number {
	let total = initial;
	for (const a of additions) {
		const d = new Date(a.createdAt);
		if (Number.isNaN(d.getTime()) || d.getTime() > asOfEndInclusive.getTime()) {
			continue;
		}
		total += a.amount;
	}
	return total;
}

/**
 * Portfolio as it stood on or before `asOfEndInclusive`: trades filtered by date,
 * and only capital additions on or before that date kept. `capital` stays the
 * configured initial capital so {@link totalDepositedCapital} remains
 * `capital + sum(additions)` without double-counting.
 */
export function buildPortfolioStateAsOf(
	state: PortfolioState,
	asOfEndInclusive: Date,
): PortfolioState {
	const stocks: PortfolioState["stocks"] = {};
	for (const tk of Object.keys(state.stocks)) {
		const e = state.stocks[tk];
		stocks[tk] = {
			...e,
			transactions: e.transactions.filter((t) => {
				const td = parseTradedAt(t.date);
				if (!td) {
					return false;
				}
				return td.getTime() <= asOfEndInclusive.getTime();
			}),
		};
	}
	const capitalAdditions = state.capitalAdditions.filter((a) => {
		const d = new Date(a.createdAt);
		return (
			!Number.isNaN(d.getTime()) && d.getTime() <= asOfEndInclusive.getTime()
		);
	});
	return {
		capital: state.capital,
		stocks,
		capitalAdditions,
	};
}
