import {
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";

import { f, fs } from "#/lib/portfolio/format.ts";

type Props = {
	deposited: number;
	realized: number;
	unrealized: number;
	totalEquity: number;
};

/**
 * Floating waterfall: deposited → +realized → +unrealized, with a total-value bar.
 * Uses stacked bars with a transparent lower segment so each step sits at the right base.
 */
export function PnlWaterfallChart({
	deposited,
	realized,
	unrealized,
	totalEquity,
}: Props) {
	if (deposited <= 0) {
		return null;
	}

	const bridge = [
		{
			name: "Capital",
			base: 0,
			val: deposited,
			kind: "total" as const,
		},
		{
			name: "+ Realized",
			base: deposited,
			val: realized,
			kind: realized >= 0 ? ("gain" as const) : ("loss" as const),
		},
		{
			name: "+ Unrealized",
			base: deposited + realized,
			val: unrealized,
			kind: unrealized >= 0 ? ("gain" as const) : ("loss" as const),
		},
	];

	const sumBridge = deposited + realized + unrealized;
	const drift = Math.abs(sumBridge - totalEquity);
	const adjustedEquity = drift > 0.05 ? sumBridge : totalEquity;

	const tipStyle = {
		background: "var(--surface)",
		border: "0.5px solid var(--border2)",
		borderRadius: "var(--radius-sm)",
		fontSize: 12,
		color: "var(--text)",
	};

	const gainFill = "var(--green)";
	const lossFill = "var(--red)";
	const capFill = "var(--blue)";
	const totalFill = "var(--accent)";

	return (
		<div className="card chart-card chart-waterfall">
			<div className="chart-section-label">P&amp;L bridge</div>
			<p className="chart-section-sub">
				Capital deposited → realized → unrealized → total value
			</p>
			<div style={{ width: "100%", height: 260 }}>
				<ResponsiveContainer>
					<BarChart
						data={bridge}
						margin={{ left: 4, right: 8, top: 12, bottom: 8 }}
						barCategoryGap="22%"
					>
						<CartesianGrid
							strokeDasharray="3 3"
							stroke="var(--chart-grid)"
							vertical={false}
						/>
						<XAxis
							dataKey="name"
							tick={{ fill: "var(--chart-label)", fontSize: 10 }}
							interval={0}
							angle={-12}
							textAnchor="end"
							height={48}
						/>
						<YAxis
							tick={{ fill: "var(--chart-label)", fontSize: 10 }}
							tickFormatter={(v) => f(Number(v), 0)}
							width={56}
						/>
						<Tooltip
							contentStyle={tipStyle}
							formatter={(_v, _n, item) => {
								const row = item?.payload as (typeof bridge)[0];
								const top = row.base + row.val;
								return [`${f(row.base)} → ${f(top)}`, row.name];
							}}
						/>
						<Bar dataKey="base" stackId="wf" fill="transparent" stroke="none" />
						<Bar dataKey="val" stackId="wf" radius={[4, 4, 0, 0]}>
							{bridge.map((e) => (
								<Cell
									key={e.name}
									fill={
										e.kind === "total"
											? capFill
											: e.kind === "gain"
												? gainFill
												: lossFill
									}
								/>
							))}
						</Bar>
					</BarChart>
				</ResponsiveContainer>
			</div>
			<div style={{ width: "100%", height: 72, marginTop: 8 }}>
				<ResponsiveContainer>
					<BarChart
						data={[{ name: "Total value", v: adjustedEquity }]}
						layout="vertical"
						margin={{ left: 8, right: 8, top: 4, bottom: 4 }}
					>
						<XAxis
							type="number"
							domain={[0, Math.max(adjustedEquity * 1.02, 1)]}
							tick={{ fill: "var(--chart-label)", fontSize: 10 }}
							tickFormatter={(v) => f(Number(v), 0)}
						/>
						<YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 11 }} />
						<Bar dataKey="v" fill={totalFill} radius={[0, 4, 4, 0]} />
						<Tooltip
							contentStyle={tipStyle}
							formatter={(v) => [f(Number(v)), "Portfolio value"]}
						/>
					</BarChart>
				</ResponsiveContainer>
			</div>
			<p className="tabular chart-foot">
				Combined P&amp;L {fs(realized + unrealized)} · Ending value {f(totalEquity)}
				{drift > 0.05 ? (
					<>
						{" "}
						<span style={{ color: "var(--text3)" }}>
							(bridge sums to {f(sumBridge)} — cash timing may differ slightly.)
						</span>
					</>
				) : null}
			</p>
		</div>
	);
}
