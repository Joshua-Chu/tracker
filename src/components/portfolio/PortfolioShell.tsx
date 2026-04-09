import {
	Link,
	Outlet,
	useNavigate,
	useRouter,
	useRouterState,
} from "@tanstack/react-router";
import {
	LayoutDashboard,
	ListOrdered,
	LogOut,
	Plus,
	WalletCards,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { AddStockModal } from "#/components/portfolio/AddStockModal.tsx";
import { initPtrackerThemeFromStorage } from "#/components/portfolio/ptracker-theme.ts";
import { ThemeSwitcher } from "#/components/portfolio/ThemeSwitcher.tsx";
import { computeStock } from "#/lib/portfolio/compute.ts";
import type { PortfolioState } from "#/lib/portfolio/types.ts";

import "#/styles/portfolio.css";

type Props = {
	state: PortfolioState;
};

export function PortfolioShell({ state }: Props) {
	const router = useRouter();
	const navigate = useNavigate();
	const path = useRouterState({ select: (s) => s.location.pathname });
	const [addOpen, setAddOpen] = useState(false);

	useEffect(() => {
		initPtrackerThemeFromStorage();
	}, []);

	const tickers = Object.keys(state.stocks).sort();
	const overviewActive = path === "/portfolio" || path === "/portfolio/";
	const capitalActive = path === "/portfolio/capital";
	const transactionsActive = path === "/portfolio/transactions";

	const signOut = async () => {
		await fetch("/api/portfolio-logout", {
			method: "POST",
			credentials: "include",
		});
		await router.invalidate();
		await navigate({ href: "/login" });
	};

	const onAddedPosition = async (ticker: string) => {
		await router.invalidate();
		await navigate({
			to: "/portfolio/stock/$ticker",
			params: { ticker },
		});
	};

	return (
		<div className="ptracker">
			<a href="#main-content" className="skip-to-main">
				Skip to content
			</a>
			<div className="app">
				<aside className="sidebar" aria-label="Portfolio navigation">
					<div className="logo">
						Personal Tracker
						<span>PSE positions · private</span>
					</div>

					<div className="nav-section">Views</div>
					<NavLink
						to="/portfolio"
						active={overviewActive}
						icon={<LayoutDashboard size={16} aria-hidden />}
					>
						Overview
					</NavLink>
					<NavLink
						to="/portfolio/capital"
						active={capitalActive}
						icon={<WalletCards size={16} aria-hidden />}
					>
						Capital
					</NavLink>
					<NavLink
						to="/portfolio/transactions"
						active={transactionsActive}
						icon={<ListOrdered size={16} aria-hidden />}
					>
						Transactions
					</NavLink>

					<div className="nav-section">Positions</div>
					<div>
						{tickers.map((t) => {
							const s = state.stocks[t];
							const c = computeStock(s);
							let pnl: ReactNode = null;
							if (c.costBasis > 0) {
								const pnlPct2 = (c.unrealized / c.costBasis) * 100;
								pnl = (
									<span className={`stock-pnl ${pnlPct2 >= 0 ? "up" : "down"}`}>
										{(pnlPct2 >= 0 ? "+" : "") + pnlPct2.toFixed(1)}%
									</span>
								);
							}
							const active = path === `/portfolio/stock/${t}`;
							return (
								<Link
									key={t}
									to="/portfolio/stock/$ticker"
									params={{ ticker: t }}
									preload="intent"
									className={`nav-btn nav-link${active ? " active" : ""}`}
								>
									<span
										className="dot"
										style={{ background: s.color }}
										aria-hidden
									/>
									{t}
									{pnl}
								</Link>
							);
						})}
					</div>

					<div className="sidebar-footer">
						<button
							type="button"
							className="add-stock-btn"
							onClick={() => setAddOpen(true)}
						>
							<Plus size={16} strokeWidth={2} aria-hidden />
							Add position
						</button>

						<button type="button" className="add-stock-btn" onClick={signOut}>
							<LogOut size={16} strokeWidth={2} aria-hidden />
							Sign out
						</button>

						<ThemeSwitcher />
					</div>
				</aside>

				<main id="main-content" className="main" tabIndex={-1}>
					<Outlet />
				</main>
			</div>

			<AddStockModal
				open={addOpen}
				onClose={() => setAddOpen(false)}
				state={state}
				onAdded={onAddedPosition}
			/>
		</div>
	);
}

function NavLink({
	to,
	active,
	children,
	icon,
}: {
	to: "/portfolio" | "/portfolio/capital" | "/portfolio/transactions";
	active: boolean;
	children: ReactNode;
	icon: ReactNode;
}) {
	return (
		<Link
			to={to}
			preload="intent"
			className={`nav-btn nav-link${active ? " active" : ""}`}
		>
			{icon}
			{children}
		</Link>
	);
}
