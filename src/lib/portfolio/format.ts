import { parseTradedAt } from "#/lib/portfolio/dates.ts";

export function formatTxDate(raw: string): string {
	const d = parseTradedAt(raw);
	if (!d) {
		return raw;
	}
	return d.toLocaleString("en-PH", {
		dateStyle: "medium",
		timeStyle: "short",
	});
}

/** Compact 24h timestamp for PDF tables (avoids awkward line breaks). */
export function formatTxDatePdf(raw: string): string {
	const d = parseTradedAt(raw);
	if (!d) {
		return raw;
	}
	const dd = String(d.getDate()).padStart(2, "0");
	const mon = [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec",
	][d.getMonth()];
	const y = d.getFullYear();
	const hh = String(d.getHours()).padStart(2, "0");
	const mm = String(d.getMinutes()).padStart(2, "0");
	return `${dd} ${mon} ${y} ${hh}:${mm}`;
}

export function f(n: number, d = 2) {
	return `₱${Math.abs(n).toLocaleString("en-PH", {
		minimumFractionDigits: d,
		maximumFractionDigits: d,
	})}`;
}

export function fs(n: number, d = 2) {
	const sign = n >= 0 ? "+₱" : "-₱";
	return `${sign}${Math.abs(n).toLocaleString("en-PH", {
		minimumFractionDigits: d,
		maximumFractionDigits: d,
	})}`;
}

export function fn(n: number, d = 0) {
	return n.toLocaleString("en-PH", {
		minimumFractionDigits: d,
		maximumFractionDigits: d,
	});
}

export function pct(n: number) {
	const sign = n >= 0 ? "+" : "";
	return `${sign}${n.toFixed(2)}%`;
}

/** PDF / monospace-friendly rate with optional win/loss arrow. */
export function pctPdfArrow(n: number) {
	const arrow = n > 0.0005 ? "\u25B2 " : n < -0.0005 ? "\u25BC " : "";
	return `${arrow}${pct(n)}`;
}

/** Money strings for PDFs (register NotoSans in report for ₱ glyph). */
export function fPdf(n: number, d = 2) {
	return `₱${Math.abs(n).toLocaleString("en-PH", {
		minimumFractionDigits: d,
		maximumFractionDigits: d,
	})}`;
}

export function fsPdf(n: number, d = 2) {
	const sign = n >= 0 ? "+₱" : "-₱";
	return `${sign}${Math.abs(n).toLocaleString("en-PH", {
		minimumFractionDigits: d,
		maximumFractionDigits: d,
	})}`;
}
