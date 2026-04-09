import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import {
	expectedPortfolioPassword,
	expectedPortfolioUsername,
	isPortfolioAuthConfigured,
	setPortfolioSessionCookie,
} from "#/lib/portfolio-session.ts";

const bodySchema = z.object({
	username: z.string().min(1),
	password: z.string().min(1),
});

export const Route = createFileRoute("/api/portfolio-login")({
	server: {
		handlers: {
			POST: async ({ request }) => {
				let json: unknown;
				try {
					json = await request.json();
				} catch {
					return Response.json({ error: "Invalid JSON." }, { status: 400 });
				}
				const parsed = bodySchema.safeParse(json);
				if (!parsed.success) {
					return Response.json({ error: "Invalid request." }, { status: 400 });
				}
				const { username, password } = parsed.data;
				if (!isPortfolioAuthConfigured()) {
					return Response.json({ ok: true as const });
				}
				const user = expectedPortfolioUsername();
				const envPass = expectedPortfolioPassword();
				if (
					username.trim().toLowerCase() !== user.toLowerCase() ||
					password !== envPass
				) {
					return Response.json(
						{ error: "Invalid username or password." },
						{ status: 401 },
					);
				}
				setPortfolioSessionCookie();
				return Response.json({ ok: true as const });
			},
		},
	},
});
