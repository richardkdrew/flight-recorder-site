// The script of /live/paid-for/ (ADR 0005), loaded by src/components/LiveSpending.astro and bundled by Astro onto the
// site's own origin: it fills the "Measured from the ledger" list from GET /api/live/spending, through textContent.
import { spendingLines } from "./spending-lines";

async function fill(): Promise<void> {
  const list = document.getElementById("fr-live-spending");
  if (!(list instanceof HTMLUListElement)) return;
  let figures: unknown = null;
  try {
    const response = await fetch("/api/live/spending", { headers: { accept: "application/json" } });
    figures = response.ok ? await response.json() : null;
  } catch {
    figures = null;
  }
  list.replaceChildren(
    ...spendingLines(figures).map((line) => {
      const item = document.createElement("li");
      item.textContent = line;
      return item;
    }),
  );
}

void fill();
