import { createServerFn } from "@tanstack/react-start";

import {
	isPortfolioAuthConfigured,
	readPortfolioSessionToken,
	verifyPortfolioSessionToken,
} from "#/lib/portfolio-session.ts";

export const checkPortfolioSession = createServerFn({ method: "GET" }).handler(
	async () => {
		const ok =
			!isPortfolioAuthConfigured() ||
			verifyPortfolioSessionToken(readPortfolioSessionToken());
		return { ok } as const;
	},
);
