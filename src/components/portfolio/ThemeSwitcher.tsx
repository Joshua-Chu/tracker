import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import {
	applyThemeToDocument,
	type PtrackerThemeMode,
	readStoredThemeMode,
	writeStoredThemeMode,
} from "./ptracker-theme.ts";

const modes: { id: PtrackerThemeMode; label: string; Icon: typeof Sun }[] = [
	{ id: "light", label: "Light", Icon: Sun },
	{ id: "dark", label: "Dark", Icon: Moon },
	{ id: "system", label: "System", Icon: Monitor },
];

export function ThemeSwitcher() {
	const [mode, setMode] = useState<PtrackerThemeMode>("light");

	useEffect(() => {
		setMode(readStoredThemeMode());
	}, []);

	useEffect(() => {
		if (mode !== "system") {
			return;
		}
		const mq = window.matchMedia("(prefers-color-scheme: dark)");
		const sync = () => applyThemeToDocument("system");
		sync();
		mq.addEventListener("change", sync);
		return () => mq.removeEventListener("change", sync);
	}, [mode]);

	const cycle = () => {
		const order: PtrackerThemeMode[] = ["light", "dark", "system"];
		const next = order[(order.indexOf(mode) + 1) % order.length];
		setMode(next);
		writeStoredThemeMode(next);
		applyThemeToDocument(next);
	};

	const current = modes.find((m) => m.id === mode) ?? modes[0];
	if (!current) {
		return null;
	}
	const Icon = current.Icon;

	return (
		<button
			type="button"
			className="theme-switcher"
			onClick={cycle}
			title={`Theme: ${current.label} (click to change)`}
			aria-label={`Theme ${current.label}, click to switch`}
		>
			<Icon size={16} strokeWidth={2} aria-hidden />
			<span className="theme-switcher-label">{current.label}</span>
		</button>
	);
}
