import { createFileRoute } from "@tanstack/react-router";

import { clearPortfolioSessionCookie } from "#/lib/portfolio-session.ts";

export const Route = createFileRoute("/api/portfolio-logout")({
	server: {
		handlers: {
			POST: async () => {
				clearPortfolioSessionCookie();
				return Response.json({ ok: true as const });
			},
		},
	},
});
