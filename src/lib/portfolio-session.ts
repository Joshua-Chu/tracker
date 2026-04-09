import "#/bootstrap-env.ts";
import { createHmac, timingSafeEqual } from "node:crypto";

import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

const COOKIE = "ptracker_session";

function getSigningSecret(): string {
	return (
		process.env.PORTFOLIO_AUTH_SECRET ||
		process.env.PORTFOLIO_AUTH_PASSWORD ||
		"ptracker-dev-insecure"
	);
}

export function isPortfolioAuthConfigured(): boolean {
	return Boolean(process.env.PORTFOLIO_AUTH_PASSWORD?.trim().length);
}

export function signPortfolioSessionToken(): string {
	const secret = getSigningSecret();
	const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
	const payload = Buffer.from(JSON.stringify({ exp }), "utf8").toString("base64url");
	const sig = createHmac("sha256", secret).update(payload).digest("hex");
	return `${payload}.${sig}`;
}

export function verifyPortfolioSessionToken(token: string | undefined): boolean {
	if (!isPortfolioAuthConfigured()) {
		return true;
	}
	if (!token) {
		return false;
	}
	const secret = getSigningSecret();
	const i = token.lastIndexOf(".");
	if (i <= 0) {
		return false;
	}
	const payload = token.slice(0, i);
	const sig = token.slice(i + 1);
	const expected = createHmac("sha256", secret).update(payload).digest("hex");
	let sigBuf: Buffer;
	let expBuf: Buffer;
	try {
		sigBuf = Buffer.from(sig, "hex");
		expBuf = Buffer.from(expected, "hex");
	} catch {
		return false;
	}
	if (sigBuf.length !== expBuf.length) {
		return false;
	}
	try {
		if (!timingSafeEqual(sigBuf, expBuf)) {
			return false;
		}
	} catch {
		return false;
	}
	try {
		const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
			exp: number;
		};
		return typeof exp === "number" && exp > Date.now();
	} catch {
		return false;
	}
}

export function setPortfolioSessionCookie(): void {
	setCookie(COOKIE, signPortfolioSessionToken(), {
		httpOnly: true,
		path: "/",
		maxAge: 60 * 60 * 24 * 30,
		sameSite: "lax",
		secure: process.env.NODE_ENV === "production",
	});
}

export function clearPortfolioSessionCookie(): void {
	deleteCookie(COOKIE, { path: "/" });
}

export function readPortfolioSessionToken(): string | undefined {
	return getCookie(COOKIE);
}

export function expectedPortfolioUsername(): string {
	return (process.env.PORTFOLIO_AUTH_USER || "nekowa").trim();
}

export function expectedPortfolioPassword(): string {
	return process.env.PORTFOLIO_AUTH_PASSWORD?.trim() ?? "";
}
