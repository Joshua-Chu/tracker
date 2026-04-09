import { useState } from "react";

import { TICKER_OPTIONS } from "#/lib/portfolio/tickers.ts";
import type { PortfolioState } from "#/lib/portfolio/types.ts";
import { addStock } from "#/server/portfolio.ts";

const GROUPS = [
	"Property",
	"Banking",
	"Conglomerates",
	"Telco & Utilities",
	"Mining & Oil",
] as const;

type Props = {
	open: boolean;
	onClose: () => void;
	state: PortfolioState;
	onAdded: (ticker: string) => Promise<void>;
};

export function AddStockModal({ open, onClose, state, onAdded }: Props) {
	const [listTicker, setListTicker] = useState("");
	const [customTicker, setCustomTicker] = useState("");
	const [price, setPrice] = useState("");
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [busy, setBusy] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);

	const reset = () => {
		setListTicker("");
		setCustomTicker("");
		setPrice("");
		setErrors({});
		setFormError(null);
	};

	const close = () => {
		reset();
		onClose();
	};

	const submit = async () => {
		setErrors({});
		setFormError(null);
		const next: Record<string, string> = {};

		const resolvedTicker =
			listTicker === "CUSTOM"
				? customTicker.toUpperCase().trim()
				: listTicker.toUpperCase();

		if (!listTicker) {
			next.listTicker = "Select a ticker from the list.";
		} else if (listTicker === "CUSTOM" && !customTicker.trim()) {
			next.customTicker = "Enter a ticker symbol (e.g. ICT).";
		} else if (customTicker.length > 16) {
			next.customTicker = "Ticker is too long.";
		}

		const priceN = Number.parseFloat(price);
		if (!price.trim()) {
			next.price = "Enter the current market price per share.";
		} else if (Number.isNaN(priceN) || priceN < 0) {
			next.price = "Price must be a valid non-negative number.";
		}

		if (Object.keys(next).length > 0) {
			setErrors(next);
			return;
		}

		if (!resolvedTicker) {
			setFormError("Could not determine ticker.");
			return;
		}

		if (state.stocks[resolvedTicker]) {
			setFormError(`${resolvedTicker} is already in your portfolio.`);
			return;
		}

		const opt = TICKER_OPTIONS.find((o) => o.value === listTicker);
		const name =
			listTicker === "CUSTOM"
				? resolvedTicker
				: opt?.label.includes("–")
					? (opt.label.split("–")[1]?.trim() ?? resolvedTicker)
					: resolvedTicker;

		setBusy(true);
		try {
			await addStock({
				data: { ticker: resolvedTicker, name, price: priceN },
			});
			await onAdded(resolvedTicker);
			close();
		} catch (e) {
			setFormError(e instanceof Error ? e.message : "Could not add stock.");
		} finally {
			setBusy(false);
		}
	};

	if (!open) {
		return null;
	}

	return (
		<>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: modal backdrop */}
			<div
				className="modal-bg open"
				onClick={(e) => {
					if (e.target === e.currentTarget) {
						close();
					}
				}}
				role="presentation"
			>
				<div className="modal">
					<h3>Add position</h3>
					{formError ? (
						<div className="form-banner-error">{formError}</div>
					) : null}
					<div className="form-grid">
						<div className="fg">
							<label htmlFor="new-ticker">PSE ticker</label>
							<select
								id="new-ticker"
								value={listTicker}
								onChange={(e) => {
									setListTicker(e.target.value);
									setErrors((o) => ({ ...o, listTicker: "" }));
								}}
								aria-invalid={Boolean(errors.listTicker)}
								aria-describedby={
									errors.listTicker ? "err-new-ticker" : undefined
								}
							>
								<option value="">— Select —</option>
								{GROUPS.map((g) => (
									<optgroup key={g} label={g}>
										{TICKER_OPTIONS.filter((o) => o.group === g).map((o) => (
											<option key={o.value} value={o.value}>
												{o.label}
											</option>
										))}
									</optgroup>
								))}
								<optgroup label="Other">
									<option value="CUSTOM">Custom ticker…</option>
								</optgroup>
							</select>
							{errors.listTicker ? (
								<div id="err-new-ticker" className="field-error">
									{errors.listTicker}
								</div>
							) : null}
						</div>
						{listTicker === "CUSTOM" ? (
							<div className="fg">
								<label htmlFor="custom-ticker">Custom symbol</label>
								<input
									id="custom-ticker"
									type="text"
									placeholder="e.g. ICT"
									maxLength={16}
									className="tabular"
									style={{ textTransform: "uppercase" }}
									value={customTicker}
									onChange={(e) => {
										setCustomTicker(e.target.value);
										setErrors((o) => ({ ...o, customTicker: "" }));
									}}
									aria-invalid={Boolean(errors.customTicker)}
									aria-describedby={
										errors.customTicker ? "err-custom-ticker" : undefined
									}
								/>
								{errors.customTicker ? (
									<div id="err-custom-ticker" className="field-error">
										{errors.customTicker}
									</div>
								) : null}
							</div>
						) : null}
						<div className="fg">
							<label htmlFor="new-price">Current price (₱)</label>
							<input
								id="new-price"
								type="number"
								placeholder="e.g. 21.00"
								step={0.01}
								min={0}
								className="tabular"
								value={price}
								onChange={(e) => {
									setPrice(e.target.value);
									setErrors((o) => ({ ...o, price: "" }));
								}}
								aria-invalid={Boolean(errors.price)}
								aria-describedby={errors.price ? "err-new-price" : undefined}
							/>
							{errors.price ? (
								<div id="err-new-price" className="field-error">
									{errors.price}
								</div>
							) : null}
						</div>
					</div>
					<div className="modal-footer">
						<button
							type="button"
							className="btn"
							onClick={close}
							disabled={busy}
						>
							Cancel
						</button>
						<button
							type="button"
							className="btn btn-primary"
							onClick={submit}
							disabled={busy}
						>
							{busy ? "Adding…" : "Add to portfolio"}
						</button>
					</div>
				</div>
			</div>
		</>
	);
}
