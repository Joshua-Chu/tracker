import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { StockDetailPage } from "#/components/portfolio/StockDetailPage.tsx";

const parent = getRouteApi("/portfolio");

export const Route = createFileRoute("/portfolio/stock/$ticker")({
	component: StockRoute,
});

function StockRoute() {
	const { ticker } = Route.useParams();
	const state = parent.useLoaderData();
	return <StockDetailPage ticker={ticker.toUpperCase()} state={state} />;
}
