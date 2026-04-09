import { createFileRoute } from "@tanstack/react-router";
import { getCookie } from "@tanstack/react-start/server";
import {
	aggregatePeriodMetrics,
	type PeriodPreset,
	resolvePeriodRange,
} from "#/lib/portfolio/period.ts";
import { renderPortfolioReportPdf } from "#/lib/portfolio/report-pdf.tsx";
import {
	isPortfolioAuthConfigured,
	verifyPortfolioSessionToken,
} from "#/lib/portfolio-session.ts";
import { loadPortfolioState } from "#/server/portfolio.ts";

function periodLabel(
	preset: PeriodPreset,
	range: ReturnType<typeof resolvePeriodRange>,
): string {
	if (preset === "all" || !range) {
		return "All time";
	}
	const a = range.from.toLocaleDateString("en-PH", { dateStyle: "medium" });
	const b = range.to.toLocaleDateString("en-PH", { dateStyle: "medium" });
	if (preset === "custom") {
		return `${a} — ${b}`;
	}
	if (preset === "cal_month") {
		return range.from.toLocaleDateString("en-PH", {
			month: "long",
			year: "numeric",
		});
	}
	if (preset === "cal_month_only") {
		const y = range.from.getFullYear();
		const monthLong = range.from.toLocaleDateString("en-PH", { month: "long" });
		return `${monthLong} ${y}`;
	}
	if (preset === "cal_year") {
		return `Year ${range.from.getFullYear()}`;
	}
	const names: Record<string, string> = {
		"7d": "Last 7 days",
		"30d": "Last 30 days",
		"90d": "Last 90 days",
		ytd: "Year to date",
	};
	return `${names[preset] ?? "Period"} (${a} — ${b})`;
}

export const Route = createFileRoute("/api/portfolio-report")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				if (isPortfolioAuthConfigured()) {
					const token = getCookie("ptracker_session");
					if (!verifyPortfolioSessionToken(token)) {
						return new Response("Unauthorized", { status: 401 });
					}
				}
				try {
					const url = new URL(request.url);
					const raw = (url.searchParams.get("preset") || "all") as PeriodPreset;
					const preset: PeriodPreset = [
						"all",
						"7d",
						"30d",
						"90d",
						"ytd",
						"custom",
						"cal_month",
						"cal_month_only",
						"cal_year",
					].includes(raw)
						? raw
						: "all";
					const from = url.searchParams.get("from") ?? undefined;
					const to = url.searchParams.get("to") ?? undefined;
					const calMonth = url.searchParams.get("calMonth") ?? undefined;
					const monthOnlyRaw = url.searchParams.get("monthOnly");
					const monthOnly =
						monthOnlyRaw !== null && monthOnlyRaw !== ""
							? Number(monthOnlyRaw)
							: undefined;
					const anchorYearRaw = url.searchParams.get("anchorYear");
					const anchorYear =
						anchorYearRaw !== null && anchorYearRaw !== ""
							? Number(anchorYearRaw)
							: undefined;
					const calYearRaw = url.searchParams.get("calYear");
					const calYear =
						calYearRaw !== null && calYearRaw !== ""
							? Number(calYearRaw)
							: undefined;

					const resolveInput =
						preset === "custom" && from && to
							? { from, to }
							: preset === "cal_month" && calMonth
								? { calMonth }
								: preset === "cal_month_only" &&
										monthOnly !== undefined &&
										!Number.isNaN(monthOnly)
									? {
											monthOnly,
											...(anchorYear !== undefined && !Number.isNaN(anchorYear)
												? { anchorYear }
												: {}),
										}
									: preset === "cal_year" &&
											calYear !== undefined &&
											!Number.isNaN(calYear)
										? { calYear }
										: undefined;

					const range = resolvePeriodRange(preset, resolveInput);
					const state = await loadPortfolioState();
					const metrics = aggregatePeriodMetrics(state, range);
					const label = periodLabel(preset, range);
					const generatedAt = new Date().toLocaleString("en-PH", {
						dateStyle: "medium",
						timeStyle: "short",
					});
					const reportId = `PTR-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomUUID().slice(0, 8)}`;
					const buf = await renderPortfolioReportPdf({
						state,
						periodLabel: label,
						generatedAt,
						reportId,
						periodMetrics: metrics,
						periodRange: range,
					});
					const safeDay = new Date().toISOString().slice(0, 10);
					const body = new Uint8Array(buf.length);
					body.set(buf);
					return new Response(body, {
						headers: {
							"Content-Type": "application/pdf",
							"Content-Disposition": `attachment; filename="portfolio-report-${safeDay}.pdf"`,
						},
					});
				} catch (err) {
					const message =
						err instanceof Error ? err.message : "Failed to generate PDF.";
					console.error("[portfolio-report]", err);
					return new Response(message, {
						status: 500,
						headers: { "Content-Type": "text/plain;charset=UTF-8" },
					});
				}
			},
		},
	},
});
