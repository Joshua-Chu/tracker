export type TxType = "buy" | "sell";

export type PortfolioTx = {
	id: number;
	type: TxType;
	shares: number;
	price: number;
	fees: number;
	date: string;
};

export type StockEntry = {
	name: string;
	color: string;
	price: number;
	/** When the quoted price was last saved (manual quote). */
	priceUpdatedAt: string | null;
	transactions: PortfolioTx[];
};

export type CapitalAddition = {
	id: number;
	amount: number;
	note: string | null;
	createdAt: string;
};

export type PortfolioState = {
	capital: number;
	stocks: Record<string, StockEntry>;
	capitalAdditions: CapitalAddition[];
};

export type StockComputed = {
	netShares: number;
	costBasis: number;
	breakeven: number;
	realized: number;
	mktVal: number;
	unrealized: number;
	mktPrice: number;
};
