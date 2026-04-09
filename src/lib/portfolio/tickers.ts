export const STOCK_COLORS = [
	"#c9a84c",
	"#60a5fa",
	"#4ade80",
	"#f87171",
	"#a78bfa",
	"#fb923c",
	"#34d399",
	"#f472b6",
	"#38bdf8",
	"#facc15",
] as const;

export type TickerOption = { value: string; label: string; group: string };

export const TICKER_OPTIONS: TickerOption[] = [
	{
		group: "Property",
		value: "SMPH",
		label: "SMPH – SM Prime Holdings",
	},
	{ group: "Property", value: "ALI", label: "ALI – Ayala Land" },
	{ group: "Property", value: "MEG", label: "MEG – Megaworld Corp" },
	{ group: "Property", value: "RLC", label: "RLC – Robinsons Land" },
	{ group: "Property", value: "VREIT", label: "VREIT – VISTA REIT" },
	{ group: "Property", value: "CREIT", label: "CREIT – Citicore REIT" },
	{ group: "Property", value: "DDMP", label: "DDMP – DDMP REIT" },
	{ group: "Banking", value: "BDO", label: "BDO – BDO Unibank" },
	{
		group: "Banking",
		value: "BPI",
		label: "BPI – Bank of the Phil. Islands",
	},
	{ group: "Banking", value: "MBT", label: "MBT – Metrobank" },
	{ group: "Banking", value: "PNB", label: "PNB – Philippine National Bank" },
	{ group: "Banking", value: "SECB", label: "SECB – Security Bank" },
	{ group: "Conglomerates", value: "SM", label: "SM – SM Investments" },
	{ group: "Conglomerates", value: "AC", label: "AC – Ayala Corporation" },
	{ group: "Conglomerates", value: "AGI", label: "AGI – Alliance Global" },
	{ group: "Conglomerates", value: "JFC", label: "JFC – Jollibee Foods" },
	{
		group: "Conglomerates",
		value: "URC",
		label: "URC – Universal Robina",
	},
	{ group: "Telco & Utilities", value: "TEL", label: "TEL – PLDT" },
	{ group: "Telco & Utilities", value: "GLO", label: "GLO – Globe Telecom" },
	{
		group: "Telco & Utilities",
		value: "MER",
		label: "MER – Manila Electric",
	},
	{ group: "Telco & Utilities", value: "AP", label: "AP – Aboitiz Power" },
	{ group: "Mining & Oil", value: "PX", label: "PX – Philex Mining" },
	{
		group: "Mining & Oil",
		value: "AT",
		label: "AT – Atlas Consolidated",
	},
	{
		group: "Mining & Oil",
		value: "OV",
		label: "OV – OceanaGold Philippines",
	},
];

export function tickerLabel(ticker: string): string {
	const found = TICKER_OPTIONS.find((o) => o.value === ticker);
	if (!found) {
		return ticker;
	}
	const parts = found.label.split("–");
	return parts[1]?.trim() ?? ticker;
}
