import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { TransactionsPage } from "#/components/portfolio/TransactionsPage.tsx";

const parent = getRouteApi("/portfolio");

export const Route = createFileRoute("/portfolio/transactions")({
	component: TransactionsRoute,
});

function TransactionsRoute() {
	const state = parent.useLoaderData();
	return <TransactionsPage state={state} />;
}
