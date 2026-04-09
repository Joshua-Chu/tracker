import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { CapitalPage } from "#/components/portfolio/CapitalPage.tsx";

const parent = getRouteApi("/portfolio");

export const Route = createFileRoute("/portfolio/capital")({
	component: CapitalRoute,
});

function CapitalRoute() {
	const state = parent.useLoaderData();
	return <CapitalPage state={state} />;
}
