import { Link, Navigate, useNavigate, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { buildStockLedgerRows, computeStock } from "#/lib/portfolio/compute.ts";
import { f, fn, formatTxDate, fs, pct } from "#/lib/portfolio/format.ts";
import { transactionFormSchema } from "#/lib/portfolio/schemas.ts";
import type { PortfolioState } from "#/lib/portfolio/types.ts";
import {
	addTransaction,
	removeStock,
	removeTransaction,
	updateStockPrice,
} from "#/server/portfolio.ts";

type Props = {
	ticker: string;
	state: PortfolioState;
};

export function StockDetailPage({ ticker, state }: Props) {
	const router = useRouter();
	const navigate = useNavigate();
	const s = state.stocks[ticker];
	const c = useMemo(() => computeStock(s), [s]);
	const ledgerRows = useMemo(() => buildStockLedgerRows(s), [s]);

	const [priceErr, setPriceErr] = useState<string | null>(null);
	const [txErrors, setTxErrors] = useState<Record<string, string>>({});
	const [txBanner, setTxBanner] = useState<string | null>(null);
	const [txBusy, setTxBusy] = useState(false);

	if (!s) {
		return <Navigate to="/portfolio" />;
	}

	const refresh = () => router.invalidate();

	const savePrice = async (raw: string) => {
		setPriceErr(null);
		const price = Number.parseFloat(raw);
		if (raw.trim() !== "" && (Number.isNaN(price) || price < 0)) {
			setPriceErr("Enter a valid non-negative price.");
			return;
		}
		try {
			await updateStockPrice({
				data: { ticker, price: Number.isNaN(price) ? 0 : price },
			});
			await refresh();
		} catch (e) {
			setPriceErr(e instanceof Error ? e.message : "Update failed.");
		}
	};

	const delStock = async () => {
		if (
			!confirm(
				`Remove ${ticker} from your tracker? All transactions will be deleted.`,
			)
		) {
			return;
		}
		try {
			await removeStock({ data: { ticker } });
			await refresh();
			await navigate({ to: "/portfolio" });
		} catch (e) {
			setTxBanner(e instanceof Error ? e.message : "Could not remove.");
		}
	};

	const delTx = async (id: number) => {
		try {
			await removeTransaction({ data: { transactionId: id } });
			await refresh();
		} catch (e) {
			setTxBanner(e instanceof Error ? e.message : "Could not remove.");
		}
	};

	const pnlPct = c.costBasis > 0 ? (c.unrealized / c.costBasis) * 100 : 0;

	return (
		<div className="page active">
			<div className="page-header">
				<p style={{ marginBottom: 8 }}>
					<Link to="/portfolio" className="nav-link" style={{ fontSize: 12 }}>
						← Overview
					</Link>
				</p>
				<h2>
					{ticker} — {s.name}
				</h2>
				<p style={{ color: "var(--text3)" }} className="tabular">
					{c.netShares > 0
						? `${fn(c.netShares)} shares · breakeven ${f(c.breakeven)}`
						: "No open position"}
				</p>
			</div>

			{txBanner ? <div className="form-banner-error">{txBanner}</div> : null}

			<div
				style={{
					display: "flex",
					gap: 10,
					alignItems: "flex-start",
					marginBottom: "1.5rem",
					flexWrap: "wrap",
				}}
			>
				<div className="fg" style={{ flex: "0 0 200px" }}>
					<label
						htmlFor={`price-${ticker}`}
						style={{
							fontSize: 10,
							color: "var(--text3)",
							textTransform: "uppercase",
							letterSpacing: "0.08em",
						}}
					>
						Current price (₱)
					</label>
					<input
						id={`price-${ticker}`}
						type="number"
						placeholder="21.00"
						step={0.01}
						min={0}
						className="tabular"
						key={`${ticker}-${s.price}`}
						defaultValue={s.price || ""}
						onBlur={(e) => savePrice(e.target.value)}
						aria-invalid={Boolean(priceErr)}
						aria-describedby={priceErr ? `price-err-${ticker}` : undefined}
					/>
					{priceErr ? (
						<div id={`price-err-${ticker}`} className="field-error">
							{priceErr}
						</div>
					) : null}
				</div>
				<button type="button" className="btn-remove-stock" onClick={delStock}>
					Remove position
				</button>
			</div>

			<div className="metric-grid">
				<div className="metric-card">
					<div className="label">Shares</div>
					<div className="value tabular">
						{c.netShares > 0 ? fn(c.netShares) : "—"}
					</div>
				</div>
				<div className="metric-card">
					<div className="label">Cost basis</div>
					<div className="value tabular">
						{c.costBasis > 0 ? f(c.costBasis) : "—"}
					</div>
					<div className="sub">Invested</div>
				</div>
				<div className="metric-card">
					<div className="label">Breakeven</div>
					<div className="value tabular">
						{c.breakeven > 0 ? f(c.breakeven) : "—"}
					</div>
					<div className="sub">Per share</div>
				</div>
				<div className="metric-card">
					<div className="label">Market value</div>
					<div className="value tabular">
						{c.mktVal > 0 ? f(c.mktVal) : "—"}
					</div>
				</div>
				<div className="metric-card">
					<div className="label">Unrealized P&amp;L</div>
					<div className={`value tabular ${c.unrealized >= 0 ? "up" : "down"}`}>
						{c.costBasis > 0 ? fs(c.unrealized) : "—"}
					</div>
					<div className={`sub tabular ${c.unrealized >= 0 ? "up" : "down"}`}>
						{c.costBasis > 0 ? pct(pnlPct) : ""}
					</div>
				</div>
				<div className="metric-card">
					<div className="label">Realized</div>
					<div className={`value tabular ${c.realized >= 0 ? "up" : "down"}`}>
						{c.realized !== 0 ? fs(c.realized) : "₱0"}
					</div>
					<div className="sub">Closed</div>
				</div>
			</div>

			<div className="card">
				<div className="card-label">Add transaction</div>
				<form
					className="form-row"
					onSubmit={async (e) => {
						e.preventDefault();
						const form = e.currentTarget;
						setTxErrors({});
						setTxBanner(null);
						const fd = new FormData(form);
						const raw = {
							type: fd.get("type") as "buy" | "sell",
							shares: String(fd.get("shares") ?? ""),
							price: String(fd.get("price") ?? ""),
							fees: String(fd.get("fees") ?? "0"),
						};
						const parsed = transactionFormSchema.safeParse(raw);
						if (!parsed.success) {
							const flat: Record<string, string> = {};
							for (const iss of parsed.error.issues) {
								const k = iss.path[0];
								if (typeof k === "string" && !flat[k]) {
									flat[k] = iss.message;
								}
							}
							setTxErrors(flat);
							return;
						}
						const fees = Number.parseFloat(parsed.data.fees || "0") || 0;
						const shares = Number.parseFloat(parsed.data.shares);
						const price = Number.parseFloat(parsed.data.price);
						setTxBusy(true);
						try {
							await addTransaction({
								data: {
									ticker,
									type: parsed.data.type,
									shares,
									price,
									fees,
								},
							});
							await refresh();
							form.reset();
							const feesEl = form.elements.namedItem(
								"fees",
							) as HTMLInputElement | null;
							if (feesEl) {
								feesEl.value = "0";
							}
						} catch (err) {
							setTxBanner(
								err instanceof Error
									? err.message
									: "Could not add transaction.",
							);
						} finally {
							setTxBusy(false);
						}
					}}
				>
					<div className="fg">
						<label htmlFor={`tx-type-${ticker}`}>Type</label>
						<select id={`tx-type-${ticker}`} name="type" defaultValue="buy">
							<option value="buy">Buy</option>
							<option value="sell">Sell</option>
						</select>
					</div>
					<div className="fg">
						<label htmlFor={`tx-shares-${ticker}`}>Shares</label>
						<input
							id={`tx-shares-${ticker}`}
							name="shares"
							type="text"
							inputMode="decimal"
							className="tabular"
							placeholder="1000"
							aria-invalid={Boolean(txErrors.shares)}
							aria-describedby={
								txErrors.shares ? `err-shares-${ticker}` : undefined
							}
						/>
						{txErrors.shares ? (
							<div id={`err-shares-${ticker}`} className="field-error">
								{txErrors.shares}
							</div>
						) : null}
					</div>
					<div className="fg">
						<label htmlFor={`tx-price-${ticker}`}>Price / share (₱)</label>
						<input
							id={`tx-price-${ticker}`}
							name="price"
							type="text"
							inputMode="decimal"
							className="tabular"
							placeholder="21.00"
							aria-invalid={Boolean(txErrors.price)}
							aria-describedby={
								txErrors.price ? `err-price-${ticker}` : undefined
							}
						/>
						{txErrors.price ? (
							<div id={`err-price-${ticker}`} className="field-error">
								{txErrors.price}
							</div>
						) : null}
					</div>
					<div className="fg">
						<label htmlFor={`tx-fees-${ticker}`}>Fees (₱)</label>
						<input
							id={`tx-fees-${ticker}`}
							name="fees"
							type="text"
							inputMode="decimal"
							className="tabular"
							placeholder="0"
							defaultValue="0"
							aria-invalid={Boolean(txErrors.fees)}
							aria-describedby={
								txErrors.fees ? `err-fees-${ticker}` : undefined
							}
						/>
						{txErrors.fees ? (
							<div id={`err-fees-${ticker}`} className="field-error">
								{txErrors.fees}
							</div>
						) : null}
					</div>
					<div className="fg" style={{ justifyContent: "flex-end" }}>
						<label htmlFor={`tx-add-${ticker}`} className="sr-only">
							Add
						</label>
						<button
							id={`tx-add-${ticker}`}
							type="submit"
							className="btn btn-primary"
							disabled={txBusy}
						>
							{txBusy ? "Adding…" : "Add"}
						</button>
					</div>
				</form>
			</div>

			<div className="card">
				<div className="card-label">Ledger</div>
				{!s.transactions.length ? (
					<div className="empty">No transactions yet.</div>
				) : (
					<div style={{ overflowX: "auto" }}>
						<table className="tbl">
							<colgroup>
								<col />
								<col />
								<col />
								<col />
								<col />
								<col />
								<col />
								<col />
								<col className="ledger-actions" />
							</colgroup>
							<thead>
								<tr>
									<th>Date</th>
									<th>Type</th>
									<th className="num tabular">Shares</th>
									<th className="num tabular">Price</th>
									<th className="num tabular">Fees</th>
									<th className="num tabular">Gross</th>
									<th className="num tabular">Net</th>
									<th className="num tabular">Sell P&amp;L</th>
									<th className="num tabular">
										<span className="sr-only">Remove</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{ledgerRows.map((row) => (
									<tr key={row.id}>
										<td className="tabular nowrap">{formatTxDate(row.date)}</td>
										<td className="nowrap">
											<span className={`badge badge-${row.type}`}>
												{row.type}
											</span>
										</td>
										<td className="num tabular nowrap">{fn(row.shares)}</td>
										<td className="num tabular nowrap">{f(row.price)}</td>
										<td className="num tabular nowrap">{f(row.fees)}</td>
										<td
											className={`num tabular nowrap ${row.type === "buy" ? "up" : "down"}`}
										>
											{f(row.grossNotional)}
										</td>
										<td
											className={`num tabular nowrap ${row.netCash >= 0 ? "up" : "down"}`}
										>
											{fs(row.netCash)}
										</td>
										<td
											className={`num tabular nowrap ${
												row.sellRealized === null
													? ""
													: row.sellRealized >= 0
														? "up"
														: "down"
											}`}
										>
											{row.sellRealized === null ? "—" : fs(row.sellRealized)}
										</td>
										<td className="num tabular nowrap">
											<button
												type="button"
												className="btn-danger"
												onClick={() => delTx(row.id)}
												aria-label="Remove transaction"
											>
												×
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			<div className="card">
				<div className="card-label">Targets — breakeven through +10%</div>
				{c.netShares <= 0 || c.breakeven <= 0 ? (
					<div className="empty">Record buys to see price targets.</div>
				) : (
					<div style={{ overflowX: "auto" }}>
						<table className="ptbl">
							<thead>
								<tr>
									<th>Target</th>
									<th className="tabular">Price</th>
									<th className="tabular">Gain/sh</th>
									<th className="tabular">Total Δ</th>
									<th className="tabular">Value</th>
								</tr>
							</thead>
							<tbody>
								<tr className="r-breakeven">
									<td>Breakeven</td>
									<td>{f(c.breakeven)}</td>
									<td>₱0.00</td>
									<td>₱0.00</td>
									<td>{f(c.breakeven * c.netShares)}</td>
								</tr>
								{Array.from({ length: 10 }, (_, i) => i + 1).map((p) => {
									const tp = c.breakeven * (1 + p / 100);
									const gps = tp - c.breakeven;
									return (
										<tr key={p} className="r-target">
											<td>+{p}%</td>
											<td>{f(tp)}</td>
											<td>{f(gps)}</td>
											<td>{f(gps * c.netShares)}</td>
											<td>{f(tp * c.netShares)}</td>
										</tr>
									);
								})}
								{c.mktPrice > 0 ? (
									<tr className="r-current">
										<td>
											Current ({(() => {
												const cpct =
													c.breakeven > 0
														? ((c.mktPrice - c.breakeven) / c.breakeven) * 100
														: 0;
												const cgps = c.mktPrice - c.breakeven;
												return `${cgps >= 0 ? "+" : ""}${cpct.toFixed(2)}%`;
											})()})
										</td>
										<td>{f(c.mktPrice)}</td>
										<td>{fs(c.mktPrice - c.breakeven)}</td>
										<td>{fs((c.mktPrice - c.breakeven) * c.netShares)}</td>
										<td>{f(c.mktPrice * c.netShares)}</td>
									</tr>
								) : null}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</div>
	);
}
