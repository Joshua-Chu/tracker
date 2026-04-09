import {
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	Legend,
	Pie,
	PieChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";

import { f } from "#/lib/portfolio/format.ts";

export type HoldingChartRow = {
	ticker: string;
	costBasis: number;
	mktVal: number;
	color: string;
};

type Props = {
	rows: HoldingChartRow[];
	totalCostBasis: number;
};

export function PortfolioCharts({ rows, totalCostBasis }: Props) {
	const pieEligible = rows.filter((r) => r.costBasis > 0 && totalCostBasis > 0);
	const pieData = pieEligible.map((r) => ({
		name: r.ticker,
		pct: Math.round((r.costBasis / totalCostBasis) * 1000) / 10,
		costBasis: r.costBasis,
		mktVal: r.mktVal,
		fill: r.color,
	}));

	const barData = rows
		.filter((r) => r.mktVal > 0 || r.costBasis > 0)
		.map((r) => ({
			name: r.ticker,
			mkt: r.mktVal,
			cost: r.costBasis,
			fill: r.color,
		}))
		.sort((a, b) => Math.max(b.mkt, b.cost) - Math.max(a.mkt, a.cost));

	const maxBar = Math.max(...barData.flatMap((d) => [d.mkt, d.cost]), 1);
	const barDomainMax = maxBar * 1.02;

	if (pieData.length === 0 && barData.length === 0) {
		return null;
	}

	const tipStyle = {
		background: "var(--surface)",
		border: "0.5px solid var(--border2)",
		borderRadius: "var(--radius-sm)",
		fontSize: 12,
		color: "var(--text)",
	};

	const showDonut = pieData.length >= 2;

	return (
		<div className="chart-layout">
			<div className="chart-main-col">
				{barData.length > 0 ? (
					<div className="card chart-card">
						<div className="chart-section-label">Market value by holding</div>
						<p className="chart-section-sub">
							Bars: market value vs. cost basis (lighter)
						</p>
						<div style={{ width: "100%", height: 280 }}>
							<ResponsiveContainer>
								<BarChart
									data={barData}
									layout="vertical"
									margin={{ left: 8, right: 20, top: 8, bottom: 8 }}
								>
									<CartesianGrid
										strokeDasharray="3 3"
										stroke="var(--chart-grid)"
										horizontal={false}
									/>
									<XAxis
										type="number"
										domain={[0, barDomainMax]}
										tick={{ fill: "var(--chart-label)", fontSize: 10 }}
										tickFormatter={(v) => f(Number(v), 0)}
									/>
									<YAxis
										type="category"
										dataKey="name"
										width={48}
										tick={{ fill: "var(--chart-label)", fontSize: 11 }}
									/>
									<Tooltip
										contentStyle={tipStyle}
										formatter={(v, name) => [
											f(Number(v)),
											name === "cost" ? "Cost basis" : "Market value",
										]}
									/>
									<Legend
										wrapperStyle={{ fontSize: 11, paddingTop: 4 }}
										formatter={(value) =>
											value === "cost" ? "Cost basis" : "Market value"
										}
									/>
									<Bar
										dataKey="cost"
										name="cost"
										fill="var(--chart-label)"
										fillOpacity={0.35}
										radius={[0, 2, 2, 0]}
									/>
									<Bar dataKey="mkt" name="mkt" radius={[0, 4, 4, 0]}>
										{barData.map((e) => (
											<Cell key={e.name} fill={e.fill} />
										))}
									</Bar>
								</BarChart>
							</ResponsiveContainer>
						</div>
					</div>
				) : null}
			</div>

			<div className="chart-sidebar-col">
				{showDonut && pieData.length > 0 ? (
					<div className="card chart-card chart-donut-card">
						<div className="chart-section-label">Allocation by cost basis</div>
						<div className="chart-donut-wrap">
							<ResponsiveContainer width="100%" height={200}>
								<PieChart margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
									<Pie
										data={pieData}
										dataKey="pct"
										nameKey="name"
										cx="50%"
										cy="46%"
										innerRadius={44}
										outerRadius={68}
										paddingAngle={2}
									>
										{pieData.map((entry) => (
											<Cell key={entry.name} fill={entry.fill} stroke="none" />
										))}
									</Pie>
									<Tooltip
										contentStyle={tipStyle}
										formatter={(value, _name, item) => {
											const row = item?.payload as (typeof pieData)[0];
											return [
												`${Number(value).toFixed(1)}% · cost ${f(row?.costBasis ?? 0)} · mkt ${f(row?.mktVal ?? 0)}`,
												"Allocation",
											];
										}}
									/>
									<Legend
										verticalAlign="bottom"
										align="center"
										layout="horizontal"
										wrapperStyle={{
											fontSize: 11,
											paddingTop: 0,
											marginTop: -4,
										}}
										formatter={(_value, entry) => {
											const p = entry.payload as (typeof pieData)[0];
											if (!p?.name) return null;
											return (
												<span style={{ color: "var(--text2)", fontSize: 11 }}>
													{p.name} · {f(p.mktVal)} · {Number(p.pct).toFixed(1)}%
												</span>
											);
										}}
									/>
								</PieChart>
							</ResponsiveContainer>
							<div className="chart-donut-center tabular" aria-hidden>
								<div className="chart-donut-center-val">
									{f(totalCostBasis)}
								</div>
								<div className="chart-donut-center-lbl">Invested</div>
							</div>
						</div>
						<p className="chart-donut-foot tabular">
							Percent of invested capital
						</p>
					</div>
				) : pieEligible.length === 1 ? (
					<div className="card chart-card chart-donut-card chart-placeholder-card">
						<div className="chart-section-label">Allocation by cost basis</div>
						<div className="chart-placeholder-inner">
							<p>
								<strong>{pieEligible[0].ticker}</strong>
								<span style={{ color: "var(--text2)" }}>
									{" "}
									· {f(pieEligible[0].mktVal)} · 100.0%
								</span>{" "}
								is 100% of your invested capital right now.
							</p>
							<p className="chart-placeholder-hint">
								Add more stocks to see an allocation breakdown.
							</p>
						</div>
					</div>
				) : barData.length > 0 ? (
					<div className="card chart-card chart-donut-card chart-placeholder-card">
						<div className="chart-section-label">Allocation</div>
						<div className="chart-placeholder-inner">
							<p>No cost basis yet — add buy trades to see allocation.</p>
						</div>
					</div>
				) : null}
			</div>
		</div>
	);
}
