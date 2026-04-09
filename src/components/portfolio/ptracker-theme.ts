const STORAGE_KEY = "ptracker-theme";
export type PtrackerThemeMode = "light" | "dark" | "system";

export function getResolvedTheme(mode: PtrackerThemeMode): "light" | "dark" {
	if (mode === "system") {
		if (typeof window === "undefined") {
			return "light";
		}
		return window.matchMedia("(prefers-color-scheme: dark)").matches
			? "dark"
			: "light";
	}
	return mode;
}

export function readStoredThemeMode(): PtrackerThemeMode {
	try {
		const v = localStorage.getItem(STORAGE_KEY) as PtrackerThemeMode | null;
		if (v === "light" || v === "dark" || v === "system") {
			return v;
		}
	} catch {
		/* ignore */
	}
	return "light";
}

export function writeStoredThemeMode(mode: PtrackerThemeMode) {
	try {
		localStorage.setItem(STORAGE_KEY, mode);
	} catch {
		/* ignore */
	}
}

export function applyThemeToDocument(mode: PtrackerThemeMode) {
	const resolved = getResolvedTheme(mode);
	document.documentElement.setAttribute("data-ptracker-theme", resolved);
}

export function initPtrackerThemeFromStorage() {
	applyThemeToDocument(readStoredThemeMode());
}
