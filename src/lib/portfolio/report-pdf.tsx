import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";

import {
	PortfolioReportDocument,
	type PortfolioReportDocumentProps,
} from "#/lib/portfolio/report-document.tsx";
import { registerPortfolioReportFonts } from "#/lib/portfolio/report-fonts.ts";

export async function renderPortfolioReportPdf(
	props: PortfolioReportDocumentProps,
): Promise<Buffer> {
	registerPortfolioReportFonts();
	const element = createElement(PortfolioReportDocument, props);
	return renderToBuffer(element);
}
