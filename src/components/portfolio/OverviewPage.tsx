import { Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import {
	type MouseEvent,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { buildPortfolioStateAsOf } from "#/lib/portfolio/as-of.ts";
import {
	aggregateOverview,
	annualizedFromTotalReturn,
	bestWorstOpenHolding,
	computeStock,
	computeTradeOverviewStats,
	countAllTransactions,
	countTxByType,
	daysSinceFirstActivity,
	earliestActivityDate,
	elapsedDaysSinceFirstActivity,
	latestPriceUpdate,
	listRealizedSellRows,
	type TradeOverviewStats,
} from "#/lib/portfolio/compute.ts";
import { f, fn, formatTxDate, fs, pct } from "#/lib/portfolio/format.ts";
import {
	aggregatePeriodMetrics,
	type PeriodPreset,
	resolvePeriodRange,
} from "#/lib/portfolio/period.ts";
import type { PortfolioState } from "#/lib/portfolio/types.ts";

type Props = {
	state: PortfolioState;
};

const PSEI_STORAGE_KEY = "ptracker-psei-ytd-pct";

function defaultMonthValue(): string {
	const n = new Date();
	const mm = String(n.getMonth() + 1).padStart(2, "0");
	return `${n.getFullYear()}-${mm}`;
}

const MONTH_OPTIONS = [
	{ value: "1", label: "January" },
	{ value: "2", label: "February" },
	{ value: "3", label: "March" },
	{ value: "4", label: "April" },
	{ value: "5", label: "May" },
	{ value: "6", label: "June" },
	{ value: "7", label: "July" },
	{ value: "8", label: "August" },
	{ value: "9", label: "September" },
	{ value: "10", label: "October" },
	{ value: "11", label: "November" },
	{ value: "12", label: "December" },
];

function ratePillClass(v: number, flatAbs = 2): string {
	if (v > flatAbs) return "pos";
	if (v < -flatAbs) return "neg";
	return "flat";
}

function returnOnDeployedLine(t: TradeOverviewStats): string {
	if (t.returnOnDeployedPct == null) return "Return on deployed: —";
	return `Return on deployed capital: ${pct(t.returnOnDeployedPct)}`;
}

function feeDragLine(t: TradeOverviewStats): string {
	if (t.feeDragPctOfGain == null) return "Fee drag: —";
	return `Fees as % of gross P&L: ${t.feeDragPctOfGain.toFixed(2)}%`;
}

function periodPresetLabel(preset: PeriodPreset): string {
	switch (preset) {
		case "all":
			return "All time";
		case "7d":
			return "Last 7 days";
		case "30d":
			return "Last 30 days";
		case "90d":
			return "Last 90 days";
		case "ytd":
			return "Year to date";
		case "custom":
			return "Custom range";
		case "cal_month":
			return "Calendar month";
		case "cal_month_only":
			return "Single month (this year)";
		case "cal_year":
			return "Calendar year";
		default:
			return "Selected period";
	}
}

export function OverviewPage({ state }: Props) {
	const navigate = useNavigate();
	const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("all");
	const [customFrom, setCustomFrom] = useState("");
	const [customTo, setCustomTo] = useState("");
	const [calMonth, setCalMonth] = useState(defaultMonthValue);
	const [monthOnly, setMonthOnly] = useState(() =>
		String(new Date().getMonth() + 1),
	);
	const [calYear, setCalYear] = useState(() =>
		String(new Date().getFullYear()),
	);
	const [pseiPctRaw, setPseiPctRaw] = useState("");
	const [reportDownloadBusy, setReportDownloadBusy] = useState(false);
	const [reportDownloadError, setReportDownloadError] = useState<string | null>(
		null,
	);

	useEffect(() => {
		try {
			setPseiPctRaw(localStorage.getItem(PSEI_STORAGE_KEY) ?? "");
		} catch {
			/* ignore */
		}
	}, []);

	const periodRange = useMemo(() => {
		if (periodPreset === "custom") {
			return resolvePeriodRange("custom", {
				from: customFrom,
				to: customTo,
			});
		}
		if (periodPreset === "cal_month") {
			return resolvePeriodRange("cal_month", { calMonth });
		}
		if (periodPreset === "cal_month_only") {
			const m = Number(monthOnly);
			return resolvePeriodRange("cal_month_only", { monthOnly: m });
		}
		if (periodPreset === "cal_year") {
			const y = Number(calYear);
			return resolvePeriodRange("cal_year", { calYear: y });
		}
		return resolvePeriodRange(periodPreset);
	}, [periodPreset, customFrom, customTo, calMonth, monthOnly, calYear]);

	const overviewState = useMemo(
		() =>
			periodRange ? buildPortfolioStateAsOf(state, periodRange.to) : state,
		[state, periodRange],
	);

	const tickers = useMemo(
		() => Object.keys(overviewState.stocks).sort(),
		[overviewState.stocks],
	);
	const agg = useMemo(() => aggregateOverview(overviewState), [overviewState]);
	const realizedSells = useMemo(
		() => listRealizedSellRows(overviewState),
		[overviewState],
	);
	const tradeStats = useMemo(
		() => computeTradeOverviewStats(overviewState, agg),
		[overviewState, agg],
	);
	const { best, worst } = useMemo(
		() => bestWorstOpenHolding(overviewState),
		[overviewState],
	);
	const txCounts = useMemo(() => countTxByType(overviewState), [overviewState]);
	const totalTrades = useMemo(
		() => countAllTransactions(overviewState),
		[overviewState],
	);
	const daysHeld = useMemo(
		() => daysSinceFirstActivity(overviewState),
		[overviewState],
	);
	const elapsedSinceFirst = useMemo(
		() => elapsedDaysSinceFirstActivity(overviewState),
		[overviewState],
	);
	const annualizedComputed =
		agg.totalDeposited > 0 &&
		elapsedSinceFirst != null &&
		elapsedSinceFirst >= 1
			? annualizedFromTotalReturn(agg.totalReturn, elapsedSinceFirst)
			: null;
	const annualizedCapped =
		annualizedComputed != null && Number.isFinite(annualizedComputed)
			? Math.min(annualizedComputed, 999)
			: null;
	const annualizedWasCapped =
		annualizedComputed != null &&
		annualizedCapped != null &&
		annualizedComputed > 999;
	const priceFreshAt = useMemo(
		() => latestPriceUpdate(overviewState),
		[overviewState],
	);
	const equity = agg.totalMkt + agg.cashSettlement;
	const absGain = equity - agg.totalDeposited;
	const mktVsCostPct =
		agg.totalCost > 0 ? (agg.totalMkt / agg.totalCost) * 100 - 100 : null;
	const cashPctOfPool =
		agg.totalDeposited > 0 ? (agg.cash / agg.totalDeposited) * 100 : null;
	const cashUndeployedOfCapital =
		agg.totalDeposited > 0 ? (agg.cash / agg.totalDeposited) * 100 : null;

	const periodMetrics = useMemo(
		() => aggregatePeriodMetrics(state, periodRange),
		[state, periodRange],
	);

	const showOnboarding = useMemo(() => {
		const fullAgg = aggregateOverview(state);
		return (
			Object.keys(state.stocks).length === 0 &&
			fullAgg.totalDeposited <= 0 &&
			countAllTransactions(state) === 0
		);
	}, [state]);

	const reportHref = useMemo(() => {
		if (typeof window === "undefined") {
			return "#";
		}
		const u = new URL("/api/portfolio-report", window.location.origin);
		u.searchParams.set("preset", periodPreset);
		if (periodPreset === "custom" && customFrom && customTo) {
			u.searchParams.set("from", customFrom);
			u.searchParams.set("to", customTo);
		}
		if (periodPreset === "cal_month" && calMonth) {
			u.searchParams.set("calMonth", calMonth);
		}
		if (periodPreset === "cal_month_only") {
			u.searchParams.set("monthOnly", monthOnly);
		}
		if (periodPreset === "cal_year" && calYear) {
			u.searchParams.set("calYear", calYear);
		}
		return u.pathname + u.search;
	}, [periodPreset, customFrom, customTo, calMonth, monthOnly, calYear]);

	const onReportDownloadClick = useCallback(
		async (e: MouseEvent<HTMLAnchorElement>) => {
			e.preventDefault();
			setReportDownloadError(null);
			setReportDownloadBusy(true);
			try {
				const res = await fetch(reportHref, { credentials: "include" });
				if (res.status === 401) {
					await navigate({
						to: "/login",
						search: { redirect: "/portfolio" },
					});
					return;
				}
				const ct = (res.headers.get("Content-Type") ?? "").toLowerCase();
				const data = await res.arrayBuffer();
				if (!res.ok) {
					const text = new TextDecoder().decode(data).trim();
					throw new Error(text || `Download failed (${res.status})`);
				}
				const bytes = new Uint8Array(data);
				const magicPdf =
					bytes.length >= 4 &&
					bytes[0] === 0x25 &&
					bytes[1] === 0x50 &&
					bytes[2] === 0x44 &&
					bytes[3] === 0x46; // %PDF
				if (!magicPdf && !ct.includes("application/pdf")) {
					throw new Error(
						"Server did not return a PDF. Refresh the page and try again.",
					);
				}
				const cd = res.headers.get("Content-Disposition");
				let filename = `portfolio-report-${new Date().toISOString().slice(0, 10)}.pdf`;
				const quoted = cd?.match(/filename="([^"]+)"/i);
				const plain = cd?.match(/filename=([^;\s]+)/i);
				const raw = quoted?.[1] ?? plain?.[1];
				if (raw) {
					filename = raw.replace(/^["']|["']$/g, "");
				}
				const blob = new Blob([data], { type: "application/pdf" });
				const objectUrl = URL.createObjectURL(blob);
				const a = document.createElement("a");
				a.href = objectUrl;
				a.download = filename;
				document.body.appendChild(a);
				a.click();
				a.remove();
				window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
			} catch (err) {
				setReportDownloadError(
					err instanceof Error ? err.message : "Could not download the report.",
				);
			} finally {
				setReportDownloadBusy(false);
			}
		},
		[reportHref, navigate],
	);

	const periodContextLine = useMemo(() => {
		const preset = periodPresetLabel(periodPreset);
		if (!periodRange) {
			return `Showing data for: ${preset} · trades and capital through today; quotes are the latest you saved.`;
		}
		const asOf = periodRange.to.toLocaleDateString("en-PH", {
			dateStyle: "long",
		});
		const a = periodRange.from.toLocaleDateString("en-PH", {
			dateStyle: "medium",
		});
		const b = periodRange.to.toLocaleDateString("en-PH", {
			dateStyle: "medium",
		});
		return `Showing data for: ${preset} (${a} – ${b}). Portfolio totals and holdings reflect trades on or before ${asOf}; market values still use your latest saved prices.`;
	}, [periodPreset, periodRange]);

	const pseiParsed = useMemo(() => {
		const t = pseiPctRaw.trim();
		if (!t) return null;
		const n = Number.parseFloat(t);
		return Number.isFinite(n) ? n : null;
	}, [pseiPctRaw]);

	const alphaVsPsei =
		pseiParsed != null && agg.totalDeposited > 0
			? agg.totalReturn - pseiParsed
			: null;

	return (
		<div className="page active">
			<div className="page-header">
				<div className="page-header-main">
					<h2>Overview</h2>
					<p
						className="tabular"
						style={{ fontSize: 12, color: "var(--text3)" }}
					>
						{priceFreshAt
							? `Prices last updated: ${priceFreshAt.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}`
							: tickers.length > 0
								? "Set a current price on each stock page — quotes are manual."
								: "Add a position to begin tracking quotes."}
					</p>
				</div>
				<div className="page-header-actions">
					<div className="page-header-benchmark fg">
						<label htmlFor="psei-compare-header">Benchmark (optional)</label>
						<input
							id="psei-compare-header"
							type="text"
							inputMode="decimal"
							placeholder="PSEi % YTD (e.g. 5.2)"
							value={pseiPctRaw}
							onChange={(e) => setPseiPctRaw(e.target.value)}
							onBlur={() => {
								try {
									localStorage.setItem(PSEI_STORAGE_KEY, pseiPctRaw.trim());
								} catch {
									/* ignore */
								}
							}}
						/>
					</div>
					<a
						className="btn btn-secondary-ghost nav-link"
						href={reportHref}
						rel="noopener noreferrer"
						style={{ flexShrink: 0 }}
						aria-busy={reportDownloadBusy}
						onClick={(e) => void onReportDownloadClick(e)}
					>
						{reportDownloadBusy ? "Preparing PDF…" : "Download PDF"}
					</a>
				</div>
			</div>
			{reportDownloadError ? (
				<p
					className="tabular"
					style={{
						fontSize: 12,
						color: "var(--danger, #b91c1c)",
						margin: "0 0 1rem",
					}}
				>
					{reportDownloadError}
				</p>
			) : null}

			<Link
				to="/portfolio/transactions"
				className="fab-log-trade nav-link"
				preload="intent"
			>
				<Plus size={18} aria-hidden />
				Log trade
			</Link>

			{showOnboarding ? (
				<div className="overview-onboard">
					<strong>Welcome.</strong> Start by setting your capital under{" "}
					<Link
						to="/portfolio/capital"
						className="nav-link"
						style={{ display: "inline", fontWeight: 600 }}
					>
						Capital
					</Link>
					, then add your first stock from the sidebar. Overview metrics and
					charts will populate as you log trades.
				</div>
			) : null}

			<div className="card">
				<div className="card-label">Time period</div>
				<div
					className="form-row"
					style={{
						alignItems: "flex-end",
						flexWrap: "wrap",
						gap: 12,
					}}
				>
					<div className="fg" style={{ minWidth: 160 }}>
						<label htmlFor="period-preset">Range</label>
						<select
							id="period-preset"
							value={periodPreset}
							onChange={(e) => setPeriodPreset(e.target.value as PeriodPreset)}
						>
							<option value="all">All time</option>
							<option value="7d">Last 7 days</option>
							<option value="30d">Last 30 days</option>
							<option value="90d">Last 90 days</option>
							<option value="ytd">Year to date</option>
							<option value="custom">Custom date range</option>
							<option value="cal_month">Calendar month</option>
							<option value="cal_month_only">Single month (this year)</option>
							<option value="cal_year">Calendar year</option>
						</select>
					</div>
					{periodPreset === "custom" ? (
						<>
							<div className="fg" style={{ minWidth: 140 }}>
								<label htmlFor="period-from">From</label>
								<input
									id="period-from"
									type="date"
									value={customFrom}
									onChange={(e) => setCustomFrom(e.target.value)}
								/>
							</div>
							<div className="fg" style={{ minWidth: 140 }}>
								<label htmlFor="period-to">To</label>
								<input
									id="period-to"
									type="date"
									value={customTo}
									onChange={(e) => setCustomTo(e.target.value)}
								/>
							</div>
						</>
					) : null}
					{periodPreset === "cal_month" ? (
						<div className="fg" style={{ minWidth: 160 }}>
							<label htmlFor="period-cal-month">Month</label>
							<input
								id="period-cal-month"
								type="month"
								value={calMonth}
								onChange={(e) => setCalMonth(e.target.value)}
							/>
						</div>
					) : null}
					{periodPreset === "cal_month_only" ? (
						<div className="fg" style={{ minWidth: 180 }}>
							<label htmlFor="period-month-only">Month</label>
							<select
								id="period-month-only"
								value={monthOnly}
								onChange={(e) => setMonthOnly(e.target.value)}
							>
								{MONTH_OPTIONS.map((o) => (
									<option key={o.value} value={o.value}>
										{o.label}
									</option>
								))}
							</select>
							<p
								style={{
									margin: "6px 0 0",
									fontSize: 11,
									color: "var(--text3)",
								}}
							>
								Uses {new Date().getFullYear()}. Pick “Calendar month” to choose
								another year.
							</p>
						</div>
					) : null}
					{periodPreset === "cal_year" ? (
						<div className="fg" style={{ minWidth: 120 }}>
							<label htmlFor="period-cal-year">Year</label>
							<input
								id="period-cal-year"
								type="number"
								min={1990}
								max={2100}
								step={1}
								value={calYear}
								onChange={(e) => setCalYear(e.target.value)}
							/>
						</div>
					) : null}
				</div>
				{periodRange ? (
					<p
						style={{
							marginTop: 12,
							fontSize: 12,
							color: "var(--text3)",
						}}
						className="tabular"
					>
						Showing activity from{" "}
						{periodRange.from.toLocaleDateString("en-PH", {
							dateStyle: "medium",
						})}{" "}
						to{" "}
						{periodRange.to.toLocaleDateString("en-PH", {
							dateStyle: "medium",
						})}
					</p>
				) : (
					<p
						style={{
							marginTop: 12,
							fontSize: 12,
							color: "var(--text3)",
						}}
					>
						Full history — all trades and capital through today. Pick a range
						above to see the portfolio as of the end of that range.
					</p>
				)}
			</div>

			{periodMetrics ? (
				<>
					<div className="card-label" style={{ marginBottom: 8, marginTop: 4 }}>
						Period performance
					</div>
					<div className="metric-grid metric-tier-2">
						<div className="metric-card accent-neutral">
							<div className="label">Realized (period)</div>
							<div
								className={`value tabular ${periodMetrics.realizedInPeriod >= 0 ? "up" : "down"}`}
							>
								{fs(periodMetrics.realizedInPeriod)}
							</div>
							<div className="sub">From sales in range</div>
						</div>
						<div className="metric-card accent-neutral">
							<div className="label">Buys / sells</div>
							<div className="value tabular">
								{periodMetrics.buyCount} / {periodMetrics.sellCount}
							</div>
							<div className="sub tabular">
								Buy {f(periodMetrics.buyNotional)} · Sell{" "}
								{f(periodMetrics.sellNotional)}
							</div>
						</div>
						<div className="metric-card accent-neutral">
							<div className="label">Capital added</div>
							<div className="value tabular">
								{f(periodMetrics.capitalAddedInPeriod)}
							</div>
							<div className="sub">Deposits logged in range</div>
						</div>
					</div>
				</>
			) : null}

			{agg.totalDeposited > 0 ? (
				<div
					className="metric-grid overview-top-row"
					style={{ marginBottom: 12 }}
				>
					<div className="metric-card metric-hero accent-gold">
						<div className="label">Total portfolio value</div>
						<div className="value tabular">{f(equity)}</div>
					</div>
					<div className="metric-card metric-total-return accent-neutral">
						<div className="label">Total return</div>
						<div
							className={`value tabular ${agg.totalReturn >= 0 ? "up" : "down"}`}
						>
							{pct(agg.totalReturn)}
						</div>
						<div className="sub tabular" style={{ marginTop: 6 }}>
							Net gain vs all deposits:{" "}
							<span className={absGain >= 0 ? "up" : "down"}>
								{fs(absGain)}
							</span>
							{" · "}pool {f(agg.totalDeposited)}
						</div>
						{elapsedSinceFirst != null && elapsedSinceFirst < 1 ? (
							<div className="sub tabular" style={{ marginTop: 4 }}>
								Annualized return: N/A (under 1 day since first trade)
								{earliestActivityDateString(overviewState) ? (
									<> · since {earliestActivityDateString(overviewState)}</>
								) : null}
							</div>
						) : annualizedCapped != null && daysHeld != null ? (
							<div className="sub tabular" style={{ marginTop: 4 }}>
								Est. {pct(annualizedCapped)} annualized
								{annualizedWasCapped ? " (capped at 999%)" : ""} · held{" "}
								{daysHeld} day
								{daysHeld === 1 ? "" : "s"}
								{earliestActivityDateString(overviewState) ? (
									<> · since {earliestActivityDateString(overviewState)}</>
								) : null}
							</div>
						) : null}
						{tradeStats.returnOnDeployedPct != null ? (
							<div className="sub tabular" style={{ marginTop: 4 }}>
								{returnOnDeployedLine(tradeStats)}
								{" · "}
								{feeDragLine(tradeStats)}
							</div>
						) : null}
						{pseiParsed != null ? (
							<div
								className="sub tabular"
								style={{ marginTop: 8, fontSize: 11, color: "var(--text2)" }}
							>
								PSEi (manual): {pct(pseiParsed)}
								{alphaVsPsei != null ? (
									<>
										{" · "}
										Alpha:{" "}
										<span className={alphaVsPsei >= 0 ? "up" : "down"}>
											{pct(alphaVsPsei)}
										</span>
									</>
								) : null}
							</div>
						) : null}
					</div>
				</div>
			) : null}

			{agg.totalDeposited > 0 ? (
				<>
					<div className="metric-grid metric-tier-2">
						<div className="metric-card accent-gold">
							<div className="label">Invested · cost basis</div>
							<div className="value tabular">{f(agg.totalCost)}</div>
							<div className="sub tabular">
								{((agg.totalCost / agg.totalDeposited) * 100).toFixed(1)}% of
								capital deployed
							</div>
						</div>
						<div className="metric-card accent-blue">
							<div className="label">Market value</div>
							<div className="value tabular">{f(agg.totalMkt)}</div>
							<div className="sub">
								From the last price saved on each stock (manual quotes).
							</div>
							{mktVsCostPct != null ? (
								<div
									className={`sub tabular ${mktVsCostPct >= 0 ? "up" : "down"}`}
								>
									{pct(mktVsCostPct)} vs cost
									<span
										className={`rate-pill ${ratePillClass(mktVsCostPct, 0.5)}`}
									>
										▲
									</span>
								</div>
							) : null}
						</div>
						<div className="metric-card accent-green">
							<div className="label">Unrealized P&amp;L</div>
							<div
								className={`value tabular ${agg.totalPnl >= 0 ? "up" : "down"}`}
							>
								{fs(agg.totalPnl)}
							</div>
							<div
								className={`sub tabular ${agg.totalPnl >= 0 ? "up" : "down"}`}
							>
								{pct(agg.pnlPct)} vs open cost
								<span className={`rate-pill ${ratePillClass(agg.pnlPct, 0.5)}`}>
									open
								</span>
							</div>
						</div>
					</div>

					<div className="metric-grid metric-tier-3">
						<div className="metric-card accent-neutral">
							<div className="label">Cash remaining</div>
							<div className={`value tabular ${agg.cash < 0 ? "down" : ""}`}>
								{f(agg.cash)}
							</div>
							<div className="sub tabular">
								{cashPctOfPool != null
									? `${cashPctOfPool.toFixed(1)}% of pool · ${cashUndeployedOfCapital?.toFixed(1)}% of capital undeployed`
									: "—"}
							</div>
						</div>
						<div className="metric-card accent-green">
							<div className="label">Realized gains</div>
							<div
								className={`value tabular ${agg.totalRealized >= 0 ? "up" : "down"}`}
							>
								{fs(agg.totalRealized)}
							</div>
							<div
								className={`sub tabular ${agg.totalRealized >= 0 ? "up" : "down"}`}
							>
								{tradeStats.realizedReturnOnCostPct != null
									? `${pct(tradeStats.realizedReturnOnCostPct)} on closed cost`
									: "—"}
								<span className="rate-pill flat">
									{tradeStats.closedSells} closes
								</span>
							</div>
						</div>
					</div>
				</>
			) : (
				<div className="metric-grid">
					<div className="metric-card accent-gold">
						<div className="label">Capital</div>
						<div className="value tabular">—</div>
						<div className="sub">
							Set initial capital under <strong>Capital</strong> to unlock
							returns and deployment rates.
						</div>
					</div>
				</div>
			)}

			<div className="period-chart-context tabular">{periodContextLine}</div>

			{totalTrades > 0 ? (
				<div className="card card-trade-stats">
					<div className="card-label">Trade statistics</div>
					<dl className="stats-grid">
						<div>
							<dt>Trades logged</dt>
							<dd className="tabular">
								{totalTrades}{" "}
								<span style={{ color: "var(--text3)", fontWeight: 400 }}>
									({txCounts.buys} buys · {txCounts.sells} sells)
								</span>
							</dd>
						</div>
						<div>
							<dt>Closed sells</dt>
							<dd className="tabular">{tradeStats.closedSells}</dd>
						</div>
						<div>
							<dt>Win rate</dt>
							<dd className="tabular">
								{tradeStats.winRatePct != null
									? `${tradeStats.winRatePct.toFixed(0)}%`
									: "—"}
							</dd>
						</div>
						<div>
							<dt>Total fees paid</dt>
							<dd className="tabular">{f(tradeStats.totalFees)}</dd>
						</div>
						<div>
							<dt>Fees vs gross P&amp;L</dt>
							<dd className="tabular">
								{tradeStats.feeDragPctOfGain != null
									? `${tradeStats.feeDragPctOfGain.toFixed(2)}%`
									: "—"}
							</dd>
						</div>
						<div>
							<dt>Open positions</dt>
							<dd className="tabular">{tradeStats.openPositions}</dd>
						</div>
						{best && worst && best.ticker === worst.ticker ? (
							<div>
								<dt>Performance</dt>
								<dd className="tabular">
									<Link
										to="/portfolio/stock/$ticker"
										params={{ ticker: best.ticker }}
										className="nav-link"
										style={{ display: "inline", fontWeight: 600 }}
									>
										{best.ticker}
									</Link>{" "}
									<span className={best.pct >= 0 ? "up" : "down"}>
										{pct(best.pct)}
									</span>
								</dd>
							</div>
						) : (
							<>
								{best ? (
									<div>
										<dt>Best (open)</dt>
										<dd className="tabular">
											<Link
												to="/portfolio/stock/$ticker"
												params={{ ticker: best.ticker }}
												className="nav-link"
												style={{ display: "inline", fontWeight: 600 }}
											>
												{best.ticker}
											</Link>{" "}
											<span className="up">{pct(best.pct)}</span>
										</dd>
									</div>
								) : null}
								{worst ? (
									<div>
										<dt>Worst (open)</dt>
										<dd className="tabular">
											<Link
												to="/portfolio/stock/$ticker"
												params={{ ticker: worst.ticker }}
												className="nav-link"
												style={{ display: "inline", fontWeight: 600 }}
											>
												{worst.ticker}
											</Link>{" "}
											<span className={worst.pct >= 0 ? "up" : "down"}>
												{pct(worst.pct)}
											</span>
										</dd>
									</div>
								) : null}
							</>
						)}
					</dl>
				</div>
			) : null}

			<div className="card">
				<div className="card-label">Holdings</div>
				{!tickers.length ? (
					<div className="empty">
						No positions yet. Use <strong>Add position</strong> in the sidebar
						or open a stock to log trades.
					</div>
				) : (
					<>
						<HoldingsTable tickers={tickers} state={overviewState} />
						<PositionWeightsRows
							tickers={tickers}
							state={overviewState}
							totalMkt={agg.totalMkt}
						/>
					</>
				)}
			</div>

			<div className="card">
				<div className="card-label">
					Closed sales (realized P&amp;L) — {fs(agg.totalRealized)} total
				</div>
				{realizedSells.length === 0 ? (
					<div className="empty">No sell trades yet.</div>
				) : (
					<div style={{ overflowX: "auto" }}>
						<table className="tbl">
							<thead>
								<tr>
									<th>Date</th>
									<th>Ticker</th>
									<th className="num tabular">Shares</th>
									<th className="num tabular">Price</th>
									<th className="num tabular">Fees</th>
									<th className="num tabular">Net proceeds</th>
									<th className="num tabular">Cost removed</th>
									<th className="num tabular">Realized</th>
									<th className="num tabular">% on cost</th>
								</tr>
							</thead>
							<tbody>
								{realizedSells.map((r) => (
									<tr key={r.id}>
										<td className="tabular">{formatTxDate(r.date)}</td>
										<td>
											<Link
												to="/portfolio/stock/$ticker"
												params={{ ticker: r.ticker }}
												className="nav-link"
												style={{ fontWeight: 600 }}
											>
												{r.ticker}
											</Link>
										</td>
										<td className="num tabular">{fn(r.shares)}</td>
										<td className="num tabular">{f(r.price)}</td>
										<td className="num tabular">{f(r.fees)}</td>
										<td className="num tabular">{f(r.proceeds)}</td>
										<td className="num tabular">{f(r.costBasisRemoved)}</td>
										<td
											className={`num tabular ${r.realized >= 0 ? "up" : "down"}`}
										>
											{fs(r.realized)}
										</td>
										<td
											className={
												r.costBasisRemoved > 0
													? `num tabular ${r.realized >= 0 ? "up" : "down"}`
													: "num tabular"
											}
										>
											{r.costBasisRemoved > 0
												? pct((r.realized / r.costBasisRemoved) * 100)
												: "—"}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			<div style={{ marginTop: "2rem", textAlign: "center" }}>
				<a
					className="btn btn-primary nav-link"
					href={reportHref}
					rel="noopener noreferrer"
					style={{ display: "inline-flex" }}
					aria-busy={reportDownloadBusy}
					onClick={(e) => void onReportDownloadClick(e)}
				>
					{reportDownloadBusy ? "Preparing PDF…" : "Download PDF report"}
				</a>
				<p
					className="tabular"
					style={{ fontSize: 11, color: "var(--text3)", marginTop: 8 }}
				>
					Full printable summary for the selected period
				</p>
			</div>
		</div>
	);
}

function earliestActivityDateString(state: PortfolioState): string | null {
	const d = earliestActivityDate(state);
	if (!d) return null;
	return d.toLocaleDateString("en-PH", { dateStyle: "medium" });
}

function PositionWeightsRows({
	tickers,
	state,
	totalMkt,
}: {
	tickers: string[];
	state: PortfolioState;
	totalMkt: number;
}) {
	if (totalMkt <= 0) return null;
	const items: { tk: string; mktVal: number; w: number; color: string }[] = [];
	for (const tk of tickers) {
		const c = computeStock(state.stocks[tk]);
		if (c.mktVal <= 0) continue;
		items.push({
			tk,
			mktVal: c.mktVal,
			w: (c.mktVal / totalMkt) * 100,
			color: state.stocks[tk].color,
		});
	}
	if (items.length === 0) return null;
	return (
		<div className="position-weights">
			<div className="card-label">Weights (market value)</div>
			<ul className="position-weights-list">
				{items.map(({ tk, mktVal, w, color }) => (
					<li key={tk} className="tabular">
						<span className="dot" style={{ background: color }} aria-hidden />
						<span style={{ color: "var(--text)" }}>{tk}</span>
						<span className="position-weights-sep"> · </span>
						<span>{f(mktVal)}</span>
						<span className="position-weights-sep"> · </span>
						<span>{w.toFixed(1)}%</span>
					</li>
				))}
			</ul>
		</div>
	);
}

function HoldingsTable({
	tickers,
	state,
}: {
	tickers: string[];
	state: PortfolioState;
}) {
	return (
		<div style={{ overflowX: "auto" }}>
			<table className="tbl">
				<thead>
					<tr>
						<th>Ticker</th>
						<th className="num tabular">Shares</th>
						<th className="num tabular">Avg cost</th>
						<th className="num tabular">Mkt</th>
						<th className="num tabular">Basis</th>
						<th className="num tabular">Value</th>
						<th className="num tabular">Unrealized</th>
						<th className="num tabular">% gain</th>
						<th className="num tabular">vs breakeven</th>
					</tr>
				</thead>
				<tbody>
					{tickers.map((tk) => {
						const s = state.stocks[tk];
						const c = computeStock(s);
						const upct =
							c.netShares > 0 && c.costBasis > 0
								? (c.unrealized / c.costBasis) * 100
								: 0;
						const diffSh =
							c.netShares > 0 && c.breakeven > 0 && c.mktPrice > 0
								? c.mktPrice - c.breakeven
								: null;
						const nearBe =
							c.breakeven > 0 &&
							c.mktPrice > 0 &&
							Math.abs((c.mktPrice - c.breakeven) / c.breakeven) <= 0.01;
						let beClass = "be-up";
						if (diffSh != null && diffSh < 0 && !nearBe) beClass = "be-down";
						else if (nearBe) beClass = "be-flat";

						let beLabel: string = "—";
						if (diffSh != null && c.netShares > 0) {
							const dir = diffSh > 0 ? "above" : diffSh < 0 ? "below" : "at";
							beLabel = `${f(Math.abs(diffSh))}/sh ${dir} BE`;
						}

						const pnlRow =
							c.netShares > 0 && c.costBasis > 0
								? c.unrealized >= 0
									? "holding-pnl-up"
									: "holding-pnl-down"
								: "";

						return (
							<tr key={tk} className={pnlRow}>
								<td>
									<Link
										to="/portfolio/stock/$ticker"
										params={{ ticker: tk }}
										className="nav-link"
										style={{ fontWeight: 600 }}
									>
										<span
											style={{
												display: "inline-block",
												width: 8,
												height: 8,
												borderRadius: "50%",
												background: s.color,
												marginRight: 8,
												verticalAlign: "middle",
											}}
											aria-hidden
										/>
										{tk}
									</Link>
								</td>
								<td className="num tabular">
									{c.netShares > 0 ? fn(c.netShares) : "—"}
								</td>
								<td className="num tabular">
									{c.breakeven > 0 ? f(c.breakeven) : "—"}
								</td>
								<td className="num tabular">
									{c.netShares > 0 && c.mktPrice > 0 ? f(c.mktPrice) : "—"}
								</td>
								<td className="num tabular">
									{c.netShares > 0 && c.costBasis > 0 ? f(c.costBasis) : "—"}
								</td>
								<td className="num tabular">
									{c.mktVal > 0 ? f(c.mktVal) : "—"}
								</td>
								<td
									className={`num tabular ${c.unrealized >= 0 ? "up" : "down"}`}
								>
									{c.netShares > 0 && c.costBasis > 0 ? fs(c.unrealized) : "—"}
								</td>
								<td className={`num tabular ${upct >= 0 ? "up" : "down"}`}>
									{c.netShares > 0 && c.costBasis > 0 ? pct(upct) : "—"}
								</td>
								<td className={`num tabular nowrap ${beClass}`}>{beLabel}</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}
