export const MAX_MODS_PER_DOWNLOAD = 300;

// List markers that docs apps and Markdown put in front of a pasted item.
// Markers made of ordinary characters need whitespace after them, so names like
// "fabric-api", "3D Skin Layers" and "[ETF] Entity Texture Features" survive.
const listMarkers = [
	/[•◦▪▫●○■□‣⁃∙·☐☑☒]\s*/, // bullet and checkbox glyphs
	/[-*+–—](?:\s+|$)/, // "- "
	/\d{1,3}(?:[.)]|\s+[-–—])(?:\s+|$)/, // "1. ", "2) ", "10 - "
	/\[[ xX]?\](?:\s+|$)/, // "[ ] ", "[x] "
];
// Repeats, because markers stack: "1. [ ] Sodium".
const leadingMarkers = new RegExp(
	`^(?:${listMarkers.map((marker) => marker.source).join("|")})+`,
);

/** Mod names from typed or pasted text, one per line, without list markers. */
export function parseModsList(modsList: string) {
	return modsList
		.split(/\r\n|\r|\n/)
		.map((line) => line.trim().replace(leadingMarkers, ""))
		.filter(Boolean);
}
