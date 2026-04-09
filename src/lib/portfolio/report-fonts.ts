import { Font } from "@react-pdf/renderer";

const NOTO_SANS_REG =
	"https://raw.githubusercontent.com/notofonts/noto-fonts/main/hinted/ttf/NotoSans/NotoSans-Regular.ttf";
const NOTO_SANS_BOLD =
	"https://raw.githubusercontent.com/notofonts/noto-fonts/main/hinted/ttf/NotoSans/NotoSans-Bold.ttf";
const NOTO_SERIF_BOLD =
	"https://raw.githubusercontent.com/notofonts/noto-fonts/main/hinted/ttf/NotoSerif/NotoSerif-Bold.ttf";

let registered = false;

/** Load Unicode-capable fonts once before rendering the portfolio PDF. */
export function registerPortfolioReportFonts(): void {
	if (registered) {
		return;
	}
	registered = true;
	Font.register({
		family: "NotoSans",
		fonts: [
			{ src: NOTO_SANS_REG, fontStyle: "normal", fontWeight: 400 },
			{ src: NOTO_SANS_BOLD, fontStyle: "normal", fontWeight: 700 },
		],
	});
	Font.register({
		family: "NotoSerif",
		fonts: [{ src: NOTO_SERIF_BOLD, fontStyle: "normal", fontWeight: 700 }],
	});
}
