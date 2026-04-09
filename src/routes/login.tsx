import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { initPtrackerThemeFromStorage } from "#/components/portfolio/ptracker-theme.ts";

import "#/styles/portfolio.css";

const searchSchema = z.object({
	redirect: z.string().optional(),
});

export const Route = createFileRoute("/login")({
	validateSearch: (raw) => searchSchema.parse(raw),
	component: LoginRoute,
});

function LoginRoute() {
	const router = useRouter();
	const navigate = useNavigate();
	const { redirect: redirectPath } = Route.useSearch();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		initPtrackerThemeFromStorage();
	}, []);

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setBusy(true);
		try {
			const res = await fetch("/api/portfolio-login", {
				method: "POST",
				credentials: "include",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ username, password }),
			});
			const data = (await res.json().catch(() => ({}))) as {
				error?: string;
			};
			if (!res.ok) {
				throw new Error(data.error || "Sign-in failed.");
			}
			await router.invalidate();
			const target =
				redirectPath?.startsWith("/") && !redirectPath.startsWith("//")
					? redirectPath
					: "/portfolio";
			await navigate({ href: target });
		} catch (err) {
			setError(err instanceof Error ? err.message : "Sign-in failed.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<div
			className="ptracker"
			style={{
				minHeight: "100vh",
				display: "grid",
				placeItems: "center",
				padding: 24,
			}}
		>
			<div className="card" style={{ width: "100%", maxWidth: 400 }}>
				<div className="card-label">Sign in</div>
				<p style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16 }}>
					Personal portfolio tracker
				</p>
				{error ? <div className="form-banner-error">{error}</div> : null}
				<form className="form-grid" onSubmit={submit}>
					<div className="fg">
						<label htmlFor="login-user">Username</label>
						<input
							id="login-user"
							autoComplete="username"
							value={username}
							onChange={(e) => setUsername(e.target.value)}
						/>
					</div>
					<div className="fg">
						<label htmlFor="login-pass">Password</label>
						<input
							id="login-pass"
							type="password"
							autoComplete="current-password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
						/>
					</div>
					<button type="submit" className="btn btn-primary" disabled={busy}>
						{busy ? "Signing in…" : "Sign in"}
					</button>
				</form>
			</div>
		</div>
	);
}
