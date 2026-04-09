import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { OverviewPage } from "#/components/portfolio/OverviewPage.tsx";

const parent = getRouteApi("/portfolio");

export const Route = createFileRoute("/portfolio/")({
	component: PortfolioIndex,
});

function PortfolioIndex() {
	const state = parent.useLoaderData();
	return <OverviewPage state={state} />;
}
