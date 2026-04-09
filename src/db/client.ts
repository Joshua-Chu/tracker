import { createClient } from "@libsql/client";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/libsql";
import path from "node:path";

import * as schema from "./schema.ts";

if (typeof process !== "undefined" && typeof process.cwd === "function") {
	config({
		path: [
			path.resolve(process.cwd(), ".env.local"),
			path.resolve(process.cwd(), ".env"),
		],
	});
}

type Db = ReturnType<typeof drizzle<typeof schema>>;

let db: Db | null = null;

export function getDb(): Db {
	if (db) {
		return db;
	}
	const url = process.env.DATABASE_URL;
	if (!url) {
		throw new Error("DATABASE_URL is not set");
	}
	const authToken = process.env.TURSO_AUTH_TOKEN;
	const client = createClient({
		url,
		authToken: authToken || undefined,
	});
	db = drizzle(client, { schema });
	return db;
}
