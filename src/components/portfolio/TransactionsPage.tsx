import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { formatTxDate } from "#/lib/portfolio/format.ts";
import type { PortfolioState } from "#/lib/portfolio/types.ts";

type Props = {
	state: PortfolioState;
};

type FlatTx = {
	id: number;
	ticker: string;
	name: string;
	type: "buy" | "sell";
	shares: number;
	price: number;
	fees: number;
	date: string;
};

export function TransactionsPage({ state }: Props) {
	const [typeFilter, setTypeFilter] = useState<"all" | "buy" | "sell">("all");
	const [tickerFilter, setTickerFilter] = useState("");

	const rows = useMemo(() => {
		const tickers = Object.keys(state.stocks).sort();
		const flat: FlatTx[] = [];
		for (const tk of tickers) {
			const s = state.stocks[tk];
			for (const t of s.transactions) {
				flat.push({
					id: t.id,
					ticker: tk,
					name: s.name,
					type: t.type,
					shares: t.shares,
					price: t.price,
					fees: t.fees,
					date: t.date,
				});
			}
		}
		flat.sort((a, b) => b.id - a.id);
		return flat;
	}, [state.stocks]);

	const filtered = useMemo(() => {
		const q = tickerFilter.trim().toUpperCase();
		return rows.filter((r) => {
			if (typeFilter !== "all" && r.type !== typeFilter) {
				return false;
			}
			if (q && !r.ticker.toUpperCase().includes(q)) {
				return false;
			}
			return true;
		});
	}, [rows, typeFilter, tickerFilter]);

	return (
		<div className="page active">
			<div className="page-header">
				<h2>Transactions</h2>
				<p className="tabular">
					{filtered.length} of {rows.length} trades
				</p>
			</div>

			<div className="card">
				<div className="card-label">Filters</div>
				<div className="form-row" style={{ maxWidth: 560 }}>
					<div className="fg">
						<label htmlFor="tx-type">Type</label>
						<select
							id="tx-type"
							value={typeFilter}
							onChange={(e) =>
								setTypeFilter(e.target.value as "all" | "buy" | "sell")
							}
						>
							<option value="all">All</option>
							<option value="buy">Buy</option>
							<option value="sell">Sell</option>
						</select>
					</div>
					<div className="fg">
						<label htmlFor="tx-ticker">Ticker contains</label>
						<input
							id="tx-ticker"
							placeholder="e.g. ALI"
							value={tickerFilter}
							onChange={(e) => setTickerFilter(e.target.value)}
						/>
					</div>
				</div>
			</div>

			<div className="card">
				<div className="card-label">Log</div>
				{!filtered.length ? (
					<div className="empty">No transactions match.</div>
				) : (
					<div style={{ overflowX: "auto" }}>
						<table className="tbl">
							<thead>
								<tr>
									<th>Date</th>
									<th>Type</th>
									<th>Ticker</th>
									<th className="num tabular">Shares</th>
									<th className="num tabular">Price</th>
									<th className="num tabular">Fees</th>
									<th className="num tabular">Notional</th>
								</tr>
							</thead>
							<tbody>
								{filtered.map((r) => {
									const notional =
										r.type === "buy"
											? -(r.shares * r.price + r.fees)
											: r.shares * r.price - r.fees;
									return (
										<tr key={`${r.ticker}-${r.id}`}>
											<td className="tabular">{formatTxDate(r.date)}</td>
											<td>
												<span
													className={`badge badge-${r.type === "buy" ? "buy" : "sell"}`}
												>
													{r.type}
												</span>
											</td>
											<td>
												<Link
													to="/portfolio/stock/$ticker"
													params={{ ticker: r.ticker }}
													className="nav-link"
													style={{ fontWeight: 600 }}
												>
													{r.ticker}
												</Link>
												<div style={{ fontSize: 11, color: "var(--text3)" }}>
													{r.name}
												</div>
											</td>
											<td className="num tabular">{r.shares.toLocaleString("en-PH")}</td>
											<td className="num tabular">
												₱
												{r.price.toLocaleString("en-PH", {
													minimumFractionDigits: 2,
												})}
											</td>
											<td className="num tabular">
												₱
												{r.fees.toLocaleString("en-PH", {
													minimumFractionDigits: 2,
												})}
											</td>
											<td
												className={`num tabular ${notional >= 0 ? "up" : "down"}`}
											>
												{notional >= 0 ? "+" : "−"}₱
												{Math.abs(notional).toLocaleString("en-PH", {
													minimumFractionDigits: 2,
												})}
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</div>
	);
}
