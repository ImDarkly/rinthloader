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

// A Modrinth page link, bare or as a Markdown link. Only page types that can hold
// mods: a modpack or shader link should be reported as not found, not downloaded.
const modrinthLink =
	/^(?:\[.*\]\()?<?(?:https?:\/\/)?(?:www\.)?modrinth\.com\/(?:mod|plugin|datapack|project)\/([^\s/?#)>]+)(?:[/?#]\S*?)?>?(?:\s+(?:"[^"]*"|'[^']*'))?\)?$/i;

/**
 * Mod names from typed or pasted text, one per line. List markers are removed
 * and Modrinth links become the slug they point to. Lines that match one of the
 * known names are kept whole, so a title like "• Example" isn't cut short.
 */
export function parseModsList(modsList: string, knownNames: string[] = []) {
	const known = new Set(knownNames);
	return modsList
		.split(/\r\n|\r|\n/)
		.map((line) => {
			const text = line.trim();
			if (known.has(text)) return text;
			const name = text.replace(leadingMarkers, "");
			return modrinthLink.exec(name)?.[1] ?? name;
		})
		.filter(Boolean);
}
