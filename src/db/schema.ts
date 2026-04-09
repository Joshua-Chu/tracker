import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const portfolioSettings = sqliteTable("portfolio_settings", {
	id: integer("id").primaryKey(),
	initialCapital: real("initial_capital").notNull().default(0),
});

export const capitalAdditions = sqliteTable("capital_additions", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	amount: real("amount").notNull(),
	note: text("note"),
	createdAt: integer("created_at", { mode: "timestamp" }).default(
		sql`(unixepoch())`,
	),
});

export const stocks = sqliteTable("stocks", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	ticker: text("ticker").notNull().unique(),
	name: text("name").notNull(),
	color: text("color").notNull(),
	currentPrice: real("current_price").notNull().default(0),
	priceUpdatedAt: integer("price_updated_at", { mode: "timestamp" }),
	createdAt: integer("created_at", { mode: "timestamp" }).default(
		sql`(unixepoch())`,
	),
});

export const transactions = sqliteTable("transactions", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	stockId: integer("stock_id")
		.notNull()
		.references(() => stocks.id, { onDelete: "cascade" }),
	type: text("type", { enum: ["buy", "sell"] }).notNull(),
	shares: real("shares").notNull(),
	price: real("price").notNull(),
	fees: real("fees").notNull().default(0),
	tradedAt: text("traded_at").notNull(),
});
