import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { aggregateOverview } from "#/lib/portfolio/compute.ts";
import { f, formatTxDate, fs } from "#/lib/portfolio/format.ts";
import type { CapitalAddition, PortfolioState } from "#/lib/portfolio/types.ts";
import {
	addCapital,
	removeCapitalAddition,
	setCapital,
} from "#/server/portfolio.ts";

type Props = {
	state: PortfolioState;
};

export function CapitalPage({ state }: Props) {
	const router = useRouter();
	const agg = aggregateOverview(state);
	const additionsSum = state.capitalAdditions.reduce((s, a) => s + a.amount, 0);
	const [amount, setAmount] = useState(() => String(state.capital ?? ""));
	const [error, setError] = useState<string | null>(null);
	const [savedHint, setSavedHint] = useState(false);
	const [busy, setBusy] = useState(false);
	const [addAmount, setAddAmount] = useState("");
	const [addNote, setAddNote] = useState("");
	const [addError, setAddError] = useState<string | null>(null);
	const [addBusy, setAddBusy] = useState(false);
	const [addHint, setAddHint] = useState(false);
	const [removingId, setRemovingId] = useState<number | null>(null);
	const [listError, setListError] = useState<string | null>(null);

	useEffect(() => {
		setAmount(String(state.capital ?? ""));
	}, [state.capital]);

	const saveAdd = async () => {
		setAddError(null);
		setAddHint(false);
		const trimmed = addAmount.trim();
		if (!trimmed) {
			setAddError("Enter an amount to add.");
			return;
		}
		const n = Number.parseFloat(trimmed.replace(/,/g, ""));
		if (Number.isNaN(n) || n <= 0) {
			setAddError("Use a positive number.");
			return;
		}
		setAddBusy(true);
		try {
			await addCapital({
				data: { amount: n, note: addNote.trim() || undefined },
			});
			await router.invalidate();
			setAddAmount("");
			setAddNote("");
			setAddHint(true);
			setTimeout(() => setAddHint(false), 2500);
		} catch (e) {
			setAddError(e instanceof Error ? e.message : "Could not add capital.");
		} finally {
			setAddBusy(false);
		}
	};

	const removeAddition = async (row: CapitalAddition) => {
		const label = `${f(row.amount)} on ${formatTxDate(row.createdAt)}`;
		if (
			!confirm(
				`Remove this capital addition (${label})?\n\n` +
					"Your total pool will decrease by that amount.\n\n" +
					"If this was a mistake, you can add the same deposit again with “Add to pool.”",
			)
		) {
			return;
		}
		setListError(null);
		setRemovingId(row.id);
		try {
			await removeCapitalAddition({ data: { additionId: row.id } });
			await router.invalidate();
		} catch (e) {
			setListError(
				e instanceof Error ? e.message : "Could not remove that entry.",
			);
		} finally {
			setRemovingId(null);
		}
	};

	const save = async () => {
		setError(null);
		setSavedHint(false);
		const trimmed = amount.trim();
		if (!trimmed) {
			setError("Enter your starting capital amount.");
			return;
		}
		const n = Number.parseFloat(trimmed.replace(/,/g, ""));
		if (Number.isNaN(n) || n < 0) {
			setError("Use a valid non-negative number.");
			return;
		}
		setBusy(true);
		try {
			await setCapital({ data: { amount: n } });
			await router.invalidate();
			setSavedHint(true);
			setTimeout(() => setSavedHint(false), 2500);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Could not save.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="page active">
			<div className="page-header">
				<h2>Capital</h2>
				<p>Define your starting cash and monitor deployment.</p>
			</div>

			<div className="card">
				<div className="card-label">Initial capital</div>
				{error ? <div className="form-banner-error">{error}</div> : null}
				{savedHint ? (
					<div
						style={{
							fontSize: 12,
							color: "var(--green-text)",
							marginBottom: 10,
						}}
					>
						Saved successfully.
					</div>
				) : null}
				<div className="form-row" style={{ maxWidth: 420 }}>
					<div className="fg">
						<label htmlFor="capital-input">Amount (₱)</label>
						<input
							id="capital-input"
							type="text"
							inputMode="decimal"
							className="tabular"
							placeholder="e.g. 500000"
							value={amount}
							onChange={(e) => {
								setAmount(e.target.value);
								setError(null);
							}}
							onKeyDown={(e) => {
								if (e.key === "Enter") {
									e.preventDefault();
									save();
								}
							}}
							aria-invalid={Boolean(error)}
						/>
					</div>
					<div className="fg" style={{ justifyContent: "flex-end" }}>
						<label className="sr-only" htmlFor="capital-save">
							Save capital
						</label>
						<button
							id="capital-save"
							type="button"
							className="btn btn-primary"
							onClick={save}
							disabled={busy}
						>
							{busy ? "Saving…" : "Save"}
						</button>
					</div>
				</div>
				<p
					style={{
						marginTop: 12,
						fontSize: 12,
						color: "var(--text3)",
					}}
				>
					This is your starting balance only. Trades and the{" "}
					<strong>Add capital</strong> history both increase or decrease cash;
					your full pool is <strong>initial + all logged deposits</strong> (see
					summary below).
				</p>
			</div>

			<div className="card">
				<div className="card-label">Add capital</div>
				<p
					style={{
						fontSize: 12,
						color: "var(--text3)",
						marginBottom: 12,
					}}
				>
					Use this for <strong>new</strong> money after setup (e.g. a monthly
					top-up). Do not duplicate the same amount you already saved as{" "}
					<strong>initial capital</strong>—each row here <em>adds</em> to that
					figure.
				</p>
				{addError ? <div className="form-banner-error">{addError}</div> : null}
				{addHint ? (
					<div
						style={{
							fontSize: 12,
							color: "var(--green-text)",
							marginBottom: 10,
						}}
					>
						Capital added.
					</div>
				) : null}
				<div className="form-row" style={{ maxWidth: 560 }}>
					<div className="fg">
						<label htmlFor="add-capital-amt">Amount (₱)</label>
						<input
							id="add-capital-amt"
							type="text"
							inputMode="decimal"
							className="tabular"
							placeholder="e.g. 100000"
							value={addAmount}
							onChange={(e) => {
								setAddAmount(e.target.value);
								setAddError(null);
							}}
							onKeyDown={(e) => {
								if (e.key === "Enter") {
									e.preventDefault();
									saveAdd();
								}
							}}
						/>
					</div>
					<div className="fg">
						<label htmlFor="add-capital-note">Note (optional)</label>
						<input
							id="add-capital-note"
							type="text"
							placeholder="e.g. Q2 top-up"
							value={addNote}
							onChange={(e) => setAddNote(e.target.value)}
							maxLength={500}
						/>
					</div>
					<div className="fg" style={{ justifyContent: "flex-end" }}>
						<label className="sr-only" htmlFor="add-capital-btn">
							Add to pool
						</label>
						<button
							id="add-capital-btn"
							type="button"
							className="btn btn-primary"
							onClick={saveAdd}
							disabled={addBusy}
							style={{ marginTop: 18 }}
						>
							{addBusy ? "Adding…" : "Add to pool"}
						</button>
					</div>
				</div>
			</div>

			<div className="card">
				<div className="card-label">Capital additions</div>
				<p
					style={{
						fontSize: 12,
						color: "var(--text3)",
						marginBottom: 12,
					}}
				>
					Removing a row lowers your total pool by that deposit. You will be
					asked to confirm; if it was accidental, add the same amount again
					above.
				</p>
				{listError ? (
					<div className="form-banner-error" style={{ marginBottom: 12 }}>
						{listError}
					</div>
				) : null}
				{!state.capitalAdditions.length ? (
					<div className="empty">No additions yet. Use the form above.</div>
				) : (
					<div style={{ overflowX: "auto" }}>
						<table className="tbl">
							<thead>
								<tr>
									<th>Date</th>
									<th>Note</th>
									<th className="num tabular">Amount</th>
									<th>
										<span className="sr-only">Remove</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{[...state.capitalAdditions]
									.slice()
									.sort(
										(a, b) =>
											new Date(b.createdAt).getTime() -
											new Date(a.createdAt).getTime(),
									)
									.map((row) => (
										<tr key={row.id}>
											<td className="tabular">{formatTxDate(row.createdAt)}</td>
											<td style={{ color: "var(--text2)" }}>
												{row.note || "—"}
											</td>
											<td className="num tabular" style={{ fontWeight: 600 }}>
												{f(row.amount)}
											</td>
											<td className="num" style={{ width: 1 }}>
												<button
													type="button"
													className="btn-danger"
													disabled={removingId !== null}
													aria-label={`Remove capital addition ${f(row.amount)} from ${formatTxDate(row.createdAt)}`}
													onClick={() => removeAddition(row)}
												>
													{removingId === row.id ? "…" : "Remove"}
												</button>
											</td>
										</tr>
									))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			<div className="metric-grid">
				<div className="metric-card">
					<div className="label">Total deposited (pool)</div>
					<div className="value tabular">
						{agg.totalDeposited > 0 ? f(agg.totalDeposited) : "—"}
					</div>
					<div className="sub tabular">
						{agg.totalDeposited > 0
							? `${f(state.capital)} initial${additionsSum > 0 ? ` · ${f(additionsSum)} in ${state.capitalAdditions.length} deposit(s)` : ""}`
							: "Set initial capital above"}
					</div>
				</div>
				<div className="metric-card">
					<div className="label">Initial capital only</div>
					<div className="value tabular">
						{state.capital > 0 ? f(state.capital) : "—"}
					</div>
					<div className="sub">Excludes the table above</div>
				</div>
				<div className="metric-card">
					<div className="label">Cost basis</div>
					<div className="value tabular">{f(agg.totalCost)}</div>
					<div className="sub">Open positions</div>
				</div>
				<div className="metric-card">
					<div className="label">Cash remaining</div>
					<div
						className={`value tabular ${agg.totalDeposited > 0 && agg.cash < 0 ? "down" : ""}`}
					>
						{agg.totalDeposited > 0 ? f(agg.cash) : "—"}
					</div>
					<div className="sub tabular">
						{agg.totalDeposited > 0
							? `${((agg.cash / agg.totalDeposited) * 100).toFixed(1)}% of pool · undeployed at cost`
							: "—"}
					</div>
				</div>
				<div className="metric-card">
					<div className="label">Realized</div>
					<div
						className={`value tabular ${agg.totalRealized >= 0 ? "up" : "down"}`}
					>
						{fs(agg.totalRealized)}
					</div>
					<div className="sub">Closed trades</div>
				</div>
			</div>
		</div>
	);
}
