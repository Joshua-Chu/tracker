/** Parse transaction timestamps: ISO-8601 or legacy en-PH style M/D/YYYY. */
export function parseTradedAt(raw: string): Date | null {
	const trimmed = raw.trim();
	const t = Date.parse(trimmed);
	if (!Number.isNaN(t)) {
		return new Date(t);
	}
	const m = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
	if (m) {
		const month = Number(m[1]) - 1;
		const day = Number(m[2]);
		const year = Number(m[3]);
		const d = new Date(year, month, day);
		return Number.isNaN(d.getTime()) ? null : d;
	}
	return null;
}

export function isDateInRange(d: Date, from: Date, to: Date): boolean {
	return d.getTime() >= from.getTime() && d.getTime() <= to.getTime();
}

export function startOfDay(d: Date): Date {
	const x = new Date(d);
	x.setHours(0, 0, 0, 0);
	return x;
}

export function endOfDay(d: Date): Date {
	const x = new Date(d);
	x.setHours(23, 59, 59, 999);
	return x;
}
