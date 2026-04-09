import { config } from "dotenv";
import path from "node:path";

/** Skip in the browser: Vite may bundle this module with routes that import server helpers. */
if (typeof process !== "undefined" && typeof process.cwd === "function") {
	config({
		path: [
			path.resolve(process.cwd(), ".env.local"),
			path.resolve(process.cwd(), ".env"),
		],
	});
}
