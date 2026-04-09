import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";

import { buildPortfolioStateAsOf } from "#/lib/portfolio/as-of.ts";
import {
	aggregateOverview,
	annualizedFromTotalReturn,
	buildStockLedgerRows,
	computeStock,
	earliestActivityDate,
	listRealizedSellRows,
	summarizeRealizedByTicker,
	sumTransactionFees,
} from "#/lib/portfolio/compute.ts";
import {
	endOfDay,
	isDateInRange,
	parseTradedAt,
} from "#/lib/portfolio/dates.ts";
import {
	fn,
	formatTxDatePdf,
	fPdf,
	fsPdf,
	pctPdfArrow,
} from "#/lib/portfolio/format.ts";
import type { PeriodMetrics, PeriodRange } from "#/lib/portfolio/period.ts";
import type { CapitalAddition, PortfolioState } from "#/lib/portfolio/types.ts";

const colors = {
	bg: "#ffffff",
	muted: "#64748b",
	text: "#0f172a",
	subtext: "#334155",
	border: "#cbd5e1",
	accent: "#b45309",
	accentSoft: "#fef3c7",
	tableHead: "#fffbeb",
	positive: "#15803d",
	negative: "#b91c1c",
	warn: "#a16207",
};

const styles = StyleSheet.create({
	page: {
		padding: 36,
		paddingBottom: 52,
		fontSize: 10,
		fontFamily: "NotoSans",
		color: colors.text,
		backgroundColor: colors.bg,
	},
	headerStrip: {
		height: 3,
		backgroundColor: colors.accent,
		marginBottom: 16,
		marginHorizontal: -36,
		marginTop: -36,
	},
	brandRow: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-start",
		marginBottom: 6,
	},
	portfolioTitle: {
		fontSize: 15,
		fontFamily: "NotoSerif",
		fontWeight: 700,
		color: colors.accent,
	},
	reportMeta: {
		fontSize: 8,
		fontFamily: "NotoSans",
		color: colors.muted,
		textAlign: "right",
		lineHeight: 1.4,
	},
	docSubtitle: {
		fontSize: 10,
		fontFamily: "NotoSans",
		fontWeight: 700,
		color: colors.subtext,
		marginBottom: 10,
	},
	sectionRule: {
		height: 1,
		backgroundColor: colors.border,
		marginVertical: 14,
	},
	card: {
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: "#fffcf5",
		padding: 14,
		marginBottom: 0,
	},
	sectionHeading: {
		fontSize: 10,
		fontFamily: "NotoSerif",
		fontWeight: 700,
		color: colors.accent,
		marginBottom: 10,
		textTransform: "uppercase",
		letterSpacing: 0.6,
	},
	cardTitle: {
		fontSize: 10,
		fontFamily: "NotoSans",
		fontWeight: 700,
		color: colors.text,
		marginBottom: 10,
		borderBottomWidth: 1,
		borderBottomColor: colors.accentSoft,
		paddingBottom: 6,
	},
	metricGrid: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 14,
	},
	/** ~two columns in landscape so four KPIs don’t orphan one cell. */
	metricCell: {
		width: "47%",
	},
	metricLabel: {
		fontSize: 9,
		fontFamily: "NotoSans",
		color: colors.subtext,
		marginBottom: 5,
		lineHeight: 1.35,
	},
	metricValue: {
		fontSize: 14,
		fontFamily: "NotoSans",
		fontWeight: 700,
		color: colors.text,
	},
	cashExplain: {
		marginTop: 12,
		paddingTop: 10,
		borderTopWidth: 1,
		borderTopColor: colors.border,
		gap: 5,
	},
	cashLine: {
		fontSize: 9,
		fontFamily: "NotoSans",
		color: colors.subtext,
		lineHeight: 1.45,
	},
	cashLineBold: {
		fontSize: 9,
		fontFamily: "NotoSans",
		fontWeight: 700,
		color: colors.text,
		lineHeight: 1.45,
	},
	realizedPos: {
		color: colors.positive,
		fontFamily: "NotoSans",
		fontWeight: 700,
	},
	note: {
		fontSize: 8,
		fontFamily: "NotoSans",
		color: colors.muted,
		marginTop: 10,
		lineHeight: 1.45,
	},
	alertNote: {
		fontSize: 8,
		color: colors.warn,
		marginTop: 8,
		lineHeight: 1.45,
		fontFamily: "NotoSans",
		fontWeight: 700,
	},
	pnlRow: {
		flexDirection: "row",
		justifyContent: "space-between",
		paddingVertical: 6,
		borderBottomWidth: 1,
		borderBottomColor: "#f1e9d8",
	},
	pnlLabel: {
		fontSize: 10,
		fontFamily: "NotoSans",
		color: colors.subtext,
		flex: 1,
		paddingRight: 12,
	},
	pnlValue: {
		fontSize: 12,
		fontFamily: "NotoSans",
		fontWeight: 700,
		textAlign: "right",
		minWidth: 150,
	},
	pnlTotalRow: {
		flexDirection: "row",
		justifyContent: "space-between",
		paddingTop: 8,
		marginTop: 4,
		borderTopWidth: 1,
		borderTopColor: colors.text,
	},
	pnlFoot: {
		fontSize: 8,
		fontFamily: "NotoSans",
		color: colors.muted,
		marginTop: 8,
		lineHeight: 1.45,
	},
	row: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		paddingVertical: 7,
		borderBottomWidth: 1,
		borderBottomColor: "#ece8e0",
	},
	rowLast: {
		borderBottomWidth: 0,
	},
	label: {
		fontSize: 9,
		fontFamily: "NotoSans",
		color: colors.subtext,
		flex: 1,
		paddingRight: 12,
	},
	value: {
		fontSize: 10,
		fontFamily: "NotoSans",
		fontWeight: 700,
		color: colors.text,
	},
	tableWrap: {
		marginTop: 6,
		borderWidth: 1,
		borderColor: colors.border,
	},
	tableHeader: {
		flexDirection: "row",
		backgroundColor: colors.tableHead,
		paddingVertical: 10,
		paddingHorizontal: 10,
		borderBottomWidth: 1,
		borderBottomColor: colors.border,
	},
	tableRow: {
		flexDirection: "row",
		paddingVertical: 9,
		paddingHorizontal: 10,
		borderBottomWidth: 1,
		borderBottomColor: "#f6f0e6",
	},
	th: {
		fontSize: 8,
		fontFamily: "NotoSans",
		fontWeight: 700,
		color: colors.subtext,
		lineHeight: 1.25,
	},
	td: { fontSize: 9, fontFamily: "NotoSans", color: colors.text },
	tdMuted: { fontSize: 9, fontFamily: "NotoSans", color: colors.muted },
	thTdRight: { textAlign: "right" },
	footerFixed: {
		position: "absolute",
		bottom: 22,
		left: 36,
		right: 36,
		paddingTop: 6,
		borderTopWidth: 1,
		borderTopColor: colors.border,
	},
	footerText: {
		fontSize: 8,
		fontFamily: "NotoSans",
		color: "#64748b",
		lineHeight: 1.35,
		textAlign: "center",
	},
	disclosureBlock: {
		marginTop: 4,
	},
	disclosureLine: {
		fontSize: 8,
		fontFamily: "NotoSans",
		color: colors.subtext,
		marginBottom: 4,
		lineHeight: 1.4,
	},
	mergedDivider: {
		height: 1,
		backgroundColor: colors.border,
		marginVertical: 10,
	},
	subHeading: {
		fontSize: 9,
		fontFamily: "NotoSans",
		fontWeight: 700,
		color: colors.text,
		marginTop: 8,
		marginBottom: 6,
	},
});

export type PortfolioReportDocumentProps = {
	state: PortfolioState;
	periodLabel: string;
	generatedAt: string;
	reportId: string;
	periodMetrics: PeriodMetrics | null;
	periodRange: PeriodRange | null;
};

type PdfSnapshot = {
	pricedMarketValue: number;
	pricedUnrealized: number;
	openPositionsWithoutQuote: number;
	canTrustReturnPct: boolean;
	totalReturnPct: number;
};

function buildPdfSnapshot(
	state: PortfolioState,
	agg: ReturnType<typeof aggregateOverview>,
): PdfSnapshot {
	const tickers = Object.keys(state.stocks);
	let pricedMarketValue = 0;
	let pricedUnrealized = 0;
	let openPositionsWithoutQuote = 0;

	for (const tk of tickers) {
		const c = computeStock(state.stocks[tk]);
		if (c.netShares <= 0) {
			continue;
		}
		if (c.mktPrice > 0) {
			pricedMarketValue += c.mktVal;
			pricedUnrealized += c.unrealized;
		} else {
			openPositionsWithoutQuote += 1;
		}
	}

	const canTrustReturnPct =
		state.capital > 0 && openPositionsWithoutQuote === 0;
	const totalReturnPct = agg.totalReturn;

	return {
		pricedMarketValue,
		pricedUnrealized,
		openPositionsWithoutQuote,
		canTrustReturnPct,
		totalReturnPct,
	};
}

function additionsInRange(
	additions: CapitalAddition[],
	range: PeriodRange | null,
): CapitalAddition[] {
	if (!range) {
		return [...additions].sort(
			(a, b) =>
				new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
		);
	}
	const { from, to } = range;
	const filtered = additions.filter((a) => {
		const d = new Date(a.createdAt);
		return !Number.isNaN(d.getTime()) && isDateInRange(d, from, to);
	});
	return filtered.sort(
		(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
	);
}

type FlatLedger = ReturnType<typeof buildStockLedgerRows>[number] & {
	ticker: string;
};

function flattenLedgerSorted(state: PortfolioState): FlatLedger[] {
	const rows: FlatLedger[] = [];
	for (const tk of Object.keys(state.stocks).sort()) {
		for (const r of buildStockLedgerRows(state.stocks[tk])) {
			rows.push({ ...r, ticker: tk });
		}
	}
	rows.sort((a, b) => {
		const da = parseTradedAt(a.date)?.getTime() ?? 0;
		const db = parseTradedAt(b.date)?.getTime() ?? 0;
		if (da !== db) {
			return da - db;
		}
		return a.id - b.id;
	});
	return rows;
}

function holdingRowDisplay(c: ReturnType<typeof computeStock>): {
	mktPx: string;
	mktVal: string;
	unrealized: string;
	pctGain: string;
	pctGainStyle: { fontFamily: string; color: string };
	vsBreakeven: string;
	unrealizedStyle: { fontFamily: string; color: string };
} {
	const hasOpen = c.netShares > 0;
	const hasQuote = c.mktPrice > 0;

	if (!hasOpen || c.costBasis <= 0) {
		return {
			mktPx: "—",
			mktVal: "—",
			unrealized: "—",
			pctGain: "—",
			pctGainStyle: { fontFamily: "NotoSans", color: colors.muted },
			vsBreakeven: "—",
			unrealizedStyle: { fontFamily: "NotoSans", color: colors.muted },
		};
	}

	if (!hasQuote) {
		return {
			mktPx: "No quote",
			mktVal: "—",
			unrealized: "N/A",
			pctGain: "—",
			pctGainStyle: { fontFamily: "NotoSans", color: colors.warn },
			vsBreakeven: "—",
			unrealizedStyle: { fontFamily: "NotoSans", color: colors.warn },
		};
	}

	const upct = c.costBasis > 0 ? (c.unrealized / c.costBasis) * 100 : 0;
	const diffSh =
		c.breakeven > 0 && c.mktPrice > 0 ? c.mktPrice - c.breakeven : null;
	const nearBe =
		c.breakeven > 0 &&
		Math.abs((c.mktPrice - c.breakeven) / c.breakeven) <= 0.01;
	let vsBe = "—";
	if (diffSh != null) {
		const dir = diffSh > 0 ? "above" : diffSh < 0 ? "below" : "at";
		vsBe = nearBe ? "At BE" : `${fPdf(Math.abs(diffSh))}/sh ${dir} BE`;
	}

	return {
		mktPx: fPdf(c.mktPrice),
		mktVal: fPdf(c.mktVal),
		unrealized: fsPdf(c.unrealized),
		pctGain: pctPdfArrow(upct),
		pctGainStyle: {
			fontFamily: "NotoSans",
			fontWeight: 700,
			color: c.unrealized >= 0 ? colors.positive : colors.negative,
		},
		vsBreakeven: vsBe,
		unrealizedStyle: {
			fontFamily: "NotoSans",
			fontWeight: 700,
			color: c.unrealized >= 0 ? colors.positive : colors.negative,
		},
	};
}

export function PortfolioReportDocument({
	state,
	periodLabel,
	generatedAt,
	reportId,
	periodMetrics,
	periodRange,
}: PortfolioReportDocumentProps) {
	const asOfEnd = periodRange ? periodRange.to : endOfDay(new Date());
	const basisState = buildPortfolioStateAsOf(state, asOfEnd);

	const agg = aggregateOverview(basisState);
	const pdfSnap = buildPdfSnapshot(basisState, agg);
	const isAllTime = periodMetrics === null;

	const asOfLabel = asOfEnd.toLocaleDateString("en-PH", {
		dateStyle: "long",
	});

	const tickers = Object.keys(basisState.stocks).sort();
	const holdingRows = tickers
		.map((tk) => {
			const s = basisState.stocks[tk];
			const c = computeStock(s);
			return { tk, c, disp: holdingRowDisplay(c) };
		})
		.filter(({ c }) => c.netShares > 0);

	const flatTx = flattenLedgerSorted(basisState);
	const realizedDetail = summarizeRealizedByTicker(basisState);
	const closedSummaryByTicker = new Map(
		realizedDetail.map((r) => [r.ticker, r]),
	);
	const sellRows = listRealizedSellRows(basisState);
	const sellsCount = sellRows.length;

	const firstTrade = earliestActivityDate(basisState);
	const periodCoveredLabel =
		firstTrade != null
			? `${firstTrade.toLocaleDateString("en-PH", { dateStyle: "long" })} to ${asOfLabel}`
			: `Through ${asOfLabel} (no trades dated)`;

	const feesTotal = sumTransactionFees(basisState);

	const scopedAdditions = additionsInRange(state.capitalAdditions, periodRange);
	const showCapitalSection = scopedAdditions.length > 0;

	const missingQuoteNote =
		pdfSnap.openPositionsWithoutQuote > 0
			? pdfSnap.openPositionsWithoutQuote === 1
				? "One open position has no market price. Market value and unrealized P&L below only include holdings with a price."
				: `${pdfSnap.openPositionsWithoutQuote} open positions have no market price.`
			: null;

	const marketValueStr =
		pdfSnap.openPositionsWithoutQuote > 0 && pdfSnap.pricedMarketValue === 0
			? "—"
			: fPdf(pdfSnap.pricedMarketValue);

	const unrealizedStr =
		pdfSnap.openPositionsWithoutQuote > 0 && pdfSnap.pricedMarketValue === 0
			? "—"
			: fsPdf(pdfSnap.pricedUnrealized);

	const unrealizedTotalStyle =
		pdfSnap.openPositionsWithoutQuote > 0 && pdfSnap.pricedMarketValue === 0
			? {}
			: {
					color:
						pdfSnap.pricedUnrealized >= 0 ? colors.positive : colors.negative,
				};

	const totalPnL = agg.totalRealized + pdfSnap.pricedUnrealized;
	const totalPnLStyle = {
		color: totalPnL >= 0 ? colors.positive : colors.negative,
	};

	const equity = agg.totalMkt + agg.cashSettlement;

	const firstActivity = earliestActivityDate(basisState);
	const returnDays =
		firstActivity != null
			? Math.max(
					1,
					Math.ceil((asOfEnd.getTime() - firstActivity.getTime()) / 86_400_000),
				)
			: 1;
	const periodSpanLabel =
		firstActivity != null
			? `${firstActivity.toLocaleDateString("en-PH", { dateStyle: "long" })} – ${asOfLabel}`
			: asOfLabel;

	let returnFootnote1: string | null = null;
	if (agg.totalDeposited > 0 && pdfSnap.canTrustReturnPct) {
		const ann =
			returnDays >= 30
				? annualizedFromTotalReturn(pdfSnap.totalReturnPct, returnDays)
				: null;
		const annSentence =
			returnDays < 30
				? "Annualized return is not shown for holding periods under 30 days."
				: ann != null
					? `Approx. annualized return (365-day basis): ${pctPdfArrow(ann)}.`
					: "";
		returnFootnote1 = `[1] ${pctPdfArrow(pdfSnap.totalReturnPct)} is total return over ${returnDays} calendar day${returnDays === 1 ? "" : "s"} (${periodSpanLabel}). ${annSentence}`;
	}

	const manualPriceList = holdingRows
		.filter(({ c }) => c.netShares > 0 && c.mktPrice > 0)
		.map(({ tk, c }) => `${tk} · ${fPdf(c.mktPrice)}`);
	const priceFootnote2 =
		manualPriceList.length > 0
			? `[2] Unrealized P&amp;L uses manually entered market price${manualPriceList.length > 1 ? "s" : ""} (not live quotes): ${manualPriceList.join("; ")} as of ${asOfLabel}.`
			: null;

	return (
		<Document>
			<Page size="A4" orientation="landscape" style={styles.page} wrap>
				<View style={styles.footerFixed} fixed>
					<Text
						style={styles.footerText}
						render={({ pageNumber, totalPages }) =>
							`Page ${pageNumber} of ${totalPages} · PSE Portfolio Tracker · ${reportId} · Report date ${asOfLabel}`
						}
					/>
				</View>
				<View style={styles.headerStrip} fixed />
				<View style={styles.brandRow}>
					<View>
						<Text style={styles.portfolioTitle}>Investment portfolio</Text>
						<Text style={styles.docSubtitle}>PSE Tracker report</Text>
					</View>
					<View style={styles.reportMeta}>
						<Text>Report date: {asOfLabel}</Text>
						<Text>Generated: {generatedAt}</Text>
						<Text>Ref: {reportId}</Text>
						<Text>Period: {periodLabel}</Text>
					</View>
				</View>

				<Text style={styles.sectionHeading}>Portfolio snapshot</Text>
				<View style={styles.card}>
					{missingQuoteNote ? (
						<Text style={styles.alertNote}>{missingQuoteNote}</Text>
					) : null}
					<View style={styles.metricGrid}>
						<Metric
							label={
								isAllTime
									? "Capital base (through report date)"
									: "Capital base (through period end)"
							}
							value={agg.totalDeposited > 0 ? fPdf(agg.totalDeposited) : "—"}
						/>
						<Metric label="Market value (marked)" value={marketValueStr} />
						<Metric
							label="Cost basis (open positions)"
							value={fPdf(agg.totalCost)}
						/>
						<Metric
							label="Total equity (cash + holdings @ market)"
							value={fPdf(equity)}
						/>
					</View>
					<View style={styles.cashExplain}>
						<Text style={styles.cashLine}>
							Raw cash (deposits minus open cost): {fPdf(agg.totalDeposited)} −{" "}
							{fPdf(agg.totalCost)} = {fPdf(agg.cash)}
						</Text>
						<Text style={styles.cashLine}>
							Realized gains returned to pool:{" "}
							<Text style={styles.realizedPos}>{fsPdf(agg.totalRealized)}</Text>
						</Text>
						<Text style={styles.cashLineBold}>
							Cash + realized gains (effective liquidity):{" "}
							{fPdf(agg.cashSettlement)}
						</Text>
					</View>
					{!isAllTime ? (
						<Text style={styles.note}>
							Snapshot uses trades on or before the period end. Capital base
							includes initial capital and additions dated on or before that
							date. The capital list below is filtered to the selected range.
						</Text>
					) : (
						<Text style={styles.note}>
							Capital base is initial capital plus recorded additions through
							the report date. Holdings reflect all trades through that date.
						</Text>
					)}
				</View>

				<View style={styles.sectionRule} />

				<Text style={styles.sectionHeading}>P&amp;L summary</Text>
				<View style={styles.card}>
					<View style={styles.pnlRow}>
						<Text style={styles.pnlLabel}>Realized gains (closed)</Text>
						<Text
							style={[
								styles.pnlValue,
								{
									color:
										agg.totalRealized >= 0 ? colors.positive : colors.negative,
								},
							]}
						>
							{fsPdf(agg.totalRealized)}
						</Text>
					</View>
					<View style={styles.pnlRow}>
						<Text style={styles.pnlLabel}>Unrealized P&amp;L (open)</Text>
						<Text style={[styles.pnlValue, unrealizedTotalStyle]}>
							{unrealizedStr}
						</Text>
					</View>
					<View style={styles.pnlTotalRow}>
						<Text style={[styles.pnlLabel, { fontWeight: 700 }]}>
							Total P&amp;L
						</Text>
						<Text style={[styles.pnlValue, totalPnLStyle]}>
							{fsPdf(totalPnL)}
						</Text>
					</View>
					{priceFootnote2 ? (
						<Text style={[styles.pnlFoot, { marginTop: 4 }]}>
							{priceFootnote2}
						</Text>
					) : null}
					<View
						style={[styles.pnlRow, { borderBottomWidth: 0, paddingTop: 4 }]}
					>
						<Text style={styles.pnlLabel}>
							Total return vs capital base (see [1] below)
						</Text>
						<Text
							style={[
								styles.pnlValue,
								agg.totalDeposited <= 0 || !pdfSnap.canTrustReturnPct
									? {}
									: {
											color:
												pdfSnap.totalReturnPct >= 0
													? colors.positive
													: colors.negative,
										},
							]}
						>
							{agg.totalDeposited <= 0
								? "—"
								: pdfSnap.canTrustReturnPct
									? `${pctPdfArrow(pdfSnap.totalReturnPct)} [1]`
									: "—"}
						</Text>
					</View>
					{agg.totalDeposited > 0 &&
					pdfSnap.canTrustReturnPct &&
					sellsCount > 0 ? (
						<Text style={styles.pnlFoot}>
							Includes {fPdf(agg.totalRealized)} realized from {sellsCount}{" "}
							closed sell{sellsCount === 1 ? "" : "s"}.
						</Text>
					) : null}
					{!pdfSnap.canTrustReturnPct && agg.totalDeposited > 0 ? (
						<Text style={styles.note}>
							Total return is hidden until every open position has a market
							price.
						</Text>
					) : null}
				</View>

				<View style={styles.sectionRule} />

				<Text style={styles.sectionHeading}>Holdings</Text>
				<View style={styles.card} minPresenceAhead={72}>
					<Text style={styles.cardTitle}>Open positions as of {asOfLabel}</Text>
					<Text style={[styles.note, { marginTop: 0, marginBottom: 6 }]}>
						Currency: Philippine peso (₱). Cost basis: average cost. &quot;Gain
						/ trade %&quot; is realized return on cost for fully closed sells in
						this ticker (— if none).
					</Text>
					<View style={styles.tableWrap}>
						<View style={styles.tableHeader}>
							<Text style={[styles.th, { width: "8%" }]}>Ticker</Text>
							<Text style={[styles.th, { width: "7%", textAlign: "right" }]}>
								Shrs
							</Text>
							<Text style={[styles.th, { width: "10%", textAlign: "right" }]}>
								Avg cost
							</Text>
							<Text style={[styles.th, { width: "8%", textAlign: "right" }]}>
								Mkt
							</Text>
							<Text style={[styles.th, { width: "10%", textAlign: "right" }]}>
								Basis
							</Text>
							<Text style={[styles.th, { width: "10%", textAlign: "right" }]}>
								Value
							</Text>
							<Text style={[styles.th, { width: "11%", textAlign: "right" }]}>
								Unreal
							</Text>
							<Text style={[styles.th, { width: "8%", textAlign: "right" }]}>
								% gain
							</Text>
							<Text style={[styles.th, { width: "17%", textAlign: "right" }]}>
								vs BE
							</Text>
							<Text style={[styles.th, { width: "11%", textAlign: "right" }]}>
								Gn/trd%
							</Text>
						</View>
						{holdingRows.length === 0 ? (
							<View style={{ padding: 10 }}>
								<Text style={styles.note}>No open positions on this date.</Text>
							</View>
						) : null}
						{holdingRows.map(({ tk, c, disp }) => {
							const closed = closedSummaryByTicker.get(tk);
							const gainTrade =
								closed?.pctReturnOnCost != null
									? pctPdfArrow(closed.pctReturnOnCost)
									: "—";
							return (
								<View key={tk} style={styles.tableRow} wrap={false}>
									<Text
										style={[
											styles.td,
											{ width: "8%", fontFamily: "NotoSans", fontWeight: 700 },
										]}
									>
										{tk}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "7%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{c.netShares > 0 ? fn(c.netShares, 4) : "—"}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "10%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{c.breakeven > 0 ? fPdf(c.breakeven) : "—"}
									</Text>
									<Text
										style={[
											disp.mktPx === "No quote" ? styles.tdMuted : styles.td,
											{
												width: "8%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{disp.mktPx}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "10%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{c.costBasis > 0 ? fPdf(c.costBasis) : "—"}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "10%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{disp.mktVal}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "11%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
											disp.unrealizedStyle,
										]}
									>
										{disp.unrealized}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "8%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
											disp.pctGainStyle,
										]}
									>
										{disp.pctGain}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "17%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{disp.vsBreakeven}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "11%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{gainTrade}
									</Text>
								</View>
							);
						})}
					</View>
				</View>

				<View style={styles.sectionRule} />

				<Text style={styles.sectionHeading}>Realized gains by ticker</Text>
				<View style={styles.card}>
					{realizedDetail.length === 0 ? (
						<Text style={styles.note}>
							No closed sells in this portfolio history.
						</Text>
					) : (
						<View style={styles.tableWrap}>
							<View style={styles.tableHeader}>
								<Text style={[styles.th, { width: "10%" }]}>Ticker</Text>
								<Text style={[styles.th, { width: "7%", textAlign: "right" }]}>
									Sells
								</Text>
								<Text style={[styles.th, { width: "11%", textAlign: "right" }]}>
									Avg buy
								</Text>
								<Text style={[styles.th, { width: "11%", textAlign: "right" }]}>
									Avg sell
								</Text>
								<Text style={[styles.th, { width: "10%", textAlign: "right" }]}>
									Fees
								</Text>
								<Text style={[styles.th, { width: "13%", textAlign: "right" }]}>
									Cost out
								</Text>
								<Text style={[styles.th, { width: "13%", textAlign: "right" }]}>
									Realized
								</Text>
								<Text style={[styles.th, { width: "15%", textAlign: "right" }]}>
									% ret
								</Text>
							</View>
							{realizedDetail.map((row) => (
								<View key={row.ticker} style={styles.tableRow} wrap={false}>
									<Text
										style={[
											styles.td,
											{ width: "10%", fontFamily: "NotoSans", fontWeight: 700 },
										]}
									>
										{row.ticker}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "7%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{String(row.sells)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "11%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{fPdf(row.avgBuy)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "11%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{fPdf(row.avgSell)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "10%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{fPdf(row.feesOnSells)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "13%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{fPdf(row.costBasisRemoved)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "13%",
												textAlign: "right",
												fontFamily: "NotoSans",
												color:
													row.realized >= 0 ? colors.positive : colors.negative,
											},
										]}
									>
										{fsPdf(row.realized)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "15%",
												textAlign: "right",
												fontFamily: "NotoSans",
												color:
													(row.pctReturnOnCost ?? 0) >= 0
														? colors.positive
														: colors.negative,
											},
										]}
									>
										{row.pctReturnOnCost != null
											? pctPdfArrow(row.pctReturnOnCost)
											: "—"}
									</Text>
								</View>
							))}
						</View>
					)}
				</View>

				<View style={styles.sectionRule} />

				<Text style={styles.sectionHeading}>Transaction history</Text>
				<View style={styles.card}>
					{flatTx.length === 0 ? (
						<Text style={styles.note}>
							No trades recorded through {asOfLabel}.
						</Text>
					) : (
						<View style={styles.tableWrap}>
							<View style={styles.tableHeader}>
								<Text style={[styles.th, { width: "16%" }]}>Date (24h)</Text>
								<Text style={[styles.th, { width: "7%" }]}>Type</Text>
								<Text style={[styles.th, { width: "8%" }]}>Ticker</Text>
								<Text style={[styles.th, { width: "9%", textAlign: "right" }]}>
									Shares
								</Text>
								<Text style={[styles.th, { width: "10%", textAlign: "right" }]}>
									Price
								</Text>
								<Text style={[styles.th, { width: "9%", textAlign: "right" }]}>
									Fees
								</Text>
								<Text style={[styles.th, { width: "21%", textAlign: "right" }]}>
									Cash flow
								</Text>
								<Text style={[styles.th, { width: "20%", textAlign: "right" }]}>
									Realized
								</Text>
							</View>
							{flatTx.map((t) => (
								<View
									key={`${t.ticker}-${t.id}`}
									style={styles.tableRow}
									wrap={false}
								>
									<Text
										style={[
											styles.td,
											{ width: "16%", fontFamily: "NotoSans", fontSize: 8 },
										]}
									>
										{formatTxDatePdf(t.date)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "7%",
												fontFamily: "NotoSans",
												fontWeight: 700,
												textTransform: "capitalize",
											},
										]}
									>
										{t.type}
									</Text>
									<Text
										style={[
											styles.td,
											{ width: "8%", fontFamily: "NotoSans", fontWeight: 700 },
										]}
									>
										{t.ticker}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "9%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{fn(t.shares, 4)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "10%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{fPdf(t.price)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "9%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{fPdf(t.fees)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "21%",
												textAlign: "right",
												fontFamily: "NotoSans",
											},
										]}
									>
										{fsPdf(t.netCash)}
									</Text>
									<Text
										style={[
											styles.td,
											{
												width: "20%",
												textAlign: "right",
												fontFamily: "NotoSans",
												color:
													t.sellRealized == null
														? colors.muted
														: t.sellRealized >= 0
															? colors.positive
															: colors.negative,
											},
										]}
									>
										{t.sellRealized == null ? "—" : fsPdf(t.sellRealized)}
									</Text>
								</View>
							))}
						</View>
					)}
				</View>

				<View style={styles.sectionRule} />

				<Text style={styles.sectionHeading}>
					Notes, disclosures &amp; certification
				</Text>
				<View style={styles.card}>
					<View style={styles.disclosureBlock}>
						<Text style={styles.disclosureLine}>
							<Text style={{ fontFamily: "NotoSans", fontWeight: 700 }}>
								Cost basis method:{" "}
							</Text>
							Average cost per share; sell allocations reduce the open lot using
							the running average.
						</Text>
						<Text style={styles.disclosureLine}>
							<Text style={{ fontFamily: "NotoSans", fontWeight: 700 }}>
								Period covered:{" "}
							</Text>
							All trades from {periodCoveredLabel}.
						</Text>
						<Text style={styles.disclosureLine}>
							<Text style={{ fontFamily: "NotoSans", fontWeight: 700 }}>
								Total broker fees (all trades):{" "}
							</Text>
							<Text style={{ fontFamily: "NotoSans" }}>{fPdf(feesTotal)}</Text>
						</Text>
						{returnFootnote1 ? (
							<Text style={[styles.disclosureLine, { marginTop: 6 }]}>
								{returnFootnote1}
							</Text>
						) : null}
					</View>

					{periodMetrics ? (
						<>
							<View style={styles.mergedDivider} />
							<Text style={styles.subHeading}>
								Period activity (selected range)
							</Text>
							<View style={styles.row}>
								<Text style={styles.label}>Realized P&amp;L (in range)</Text>
								<Text
									style={[
										styles.value,
										{
											textAlign: "right",
											color:
												periodMetrics.realizedInPeriod >= 0
													? colors.positive
													: colors.negative,
										},
									]}
								>
									{fsPdf(periodMetrics.realizedInPeriod)}
								</Text>
							</View>
							<View style={styles.row}>
								<Text style={styles.label}>Buy notional</Text>
								<Text style={[styles.value, { textAlign: "right" }]}>
									{fPdf(periodMetrics.buyNotional)}
								</Text>
							</View>
							<View style={styles.row}>
								<Text style={styles.label}>Sell notional</Text>
								<Text style={[styles.value, { textAlign: "right" }]}>
									{fPdf(periodMetrics.sellNotional)}
								</Text>
							</View>
							<View
								style={
									periodMetrics.capitalAddedInPeriod > 0
										? styles.row
										: [styles.row, styles.rowLast]
								}
							>
								<Text style={styles.label}>Trades (buys / sells)</Text>
								<Text style={[styles.value, { textAlign: "right" }]}>
									{periodMetrics.buyCount} / {periodMetrics.sellCount}
								</Text>
							</View>
							{periodMetrics.capitalAddedInPeriod > 0 ? (
								<View style={[styles.row, styles.rowLast]}>
									<Text style={styles.label}>Capital added (in period)</Text>
									<Text style={[styles.value, { textAlign: "right" }]}>
										{fPdf(periodMetrics.capitalAddedInPeriod)}
									</Text>
								</View>
							) : null}
						</>
					) : null}

					{showCapitalSection ? (
						<>
							<View style={styles.mergedDivider} />
							<Text style={styles.subHeading}>
								{periodRange
									? "Capital added (selected period)"
									: "Capital additions (all recorded)"}
							</Text>
							{scopedAdditions.map((a) => (
								<View key={a.id} style={styles.row}>
									<Text style={styles.label}>
										{formatTxDatePdf(a.createdAt)}
										{a.note ? ` · ${a.note}` : ""}
									</Text>
									<Text style={[styles.value, { textAlign: "right" }]}>
										{fPdf(a.amount)}
									</Text>
								</View>
							))}
						</>
					) : null}

					<View style={styles.mergedDivider} />
					<Text style={[styles.disclosureLine, { marginBottom: 0 }]}>
						This report was generated automatically by PSE Portfolio Tracker for
						personal record-keeping purposes only. It is not audited and does
						not constitute financial advice. Each page footer identifies the
						report reference and date.
					</Text>
				</View>
			</Page>
		</Document>
	);
}

function Metric({
	label,
	value,
	highlight,
}: {
	label: string;
	value: string;
	highlight?: boolean;
}): ReactNode {
	const tone =
		highlight === true
			? { color: colors.positive }
			: highlight === false
				? { color: colors.negative }
				: {};
	return (
		<View style={styles.metricCell}>
			<Text style={styles.metricLabel}>{label}</Text>
			<Text style={[styles.metricValue, tone]}>{value}</Text>
		</View>
	);
}
