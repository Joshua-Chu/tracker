import { createFileRoute, redirect } from "@tanstack/react-router";

import { PortfolioShell } from "#/components/portfolio/PortfolioShell.tsx";
import { checkPortfolioSession } from "#/server/portfolio-auth.ts";
import { getPortfolio } from "#/server/portfolio.ts";

export const Route = createFileRoute("/portfolio")({
	beforeLoad: async ({ location }) => {
		const { ok } = await checkPortfolioSession();
		if (!ok) {
			const redirectTo = `${location.pathname}${location.searchStr}`;
			throw redirect({
				to: "/login",
				search: { redirect: redirectTo },
			});
		}
	},
	loader: () => getPortfolio(),
	component: PortfolioRoute,
});

function PortfolioRoute() {
	const state = Route.useLoaderData();
	return <PortfolioShell state={state} />;
}
