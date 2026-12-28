import { describe, expect, it } from "vitest";
import { parseModsList } from "./modsList";
import { toDisplayNames, toModNames } from "./slices/modNamesListSlice";

describe("parseModsList list markers", () => {
	it.each([
		// Bullets
		["- Fabric API", "Fabric API"],
		["* Mod Menu", "Mod Menu"],
		["+ Lithium", "Lithium"],
		["• Sodium", "Sodium"],
		["•Sodium", "Sodium"],
		["●\tSodium", "Sodium"],
		["◦ Iris", "Iris"],
		["▪ MaLiLib", "MaLiLib"],
		["– Litematica", "Litematica"],
		["— Axiom", "Axiom"],
		// Numbers
		["1. Sodium", "Sodium"],
		["2) Iris", "Iris"],
		["10 - Tweakeroo", "Tweakeroo"],
		// Checkboxes
		["- [ ] MiniHUD", "MiniHUD"],
		["- [x] ClientSort", "ClientSort"],
		["* [X] ClientSort", "ClientSort"],
		["[ ] ItemSwapper", "ItemSwapper"],
		["[] ItemSwapper", "ItemSwapper"],
		["1. [ ] MiniHUD", "MiniHUD"],
		["☐ MiniHUD", "MiniHUD"],
		["☑ MiniHUD", "MiniHUD"],
		// Whitespace around markers, including non-breaking spaces
		["\t  -\tFabric API \t", "Fabric API"],
		["-\u00a0Fabric API\u00a0", "Fabric API"],
		// Markers in front of names that look like markers themselves
		["- fabric-api", "fabric-api"],
		["1. 3D Skin Layers", "3D Skin Layers"],
		["- [ETF] Entity Texture Features", "[ETF] Entity Texture Features"],
	])("%j → %j", (line, name) => {
		expect(parseModsList(line)).toEqual([name]);
	});

	it.each(["-", "- ", "•", "1.", "2) ", "- [ ]", "[x]"])(
		"drops the empty item %j",
		(line) => expect(parseModsList(line)).toEqual([]),
	);
});

describe("parseModsList names", () => {
	it.each([
		"fabric-api",
		"xaeros-world-map",
		"Zoomify - Zoom Mod",
		"Xaero's World Map",
		"Xaero’s World Map",
		"3D Skin Layers",
		"3dskinlayers",
		"1.21 Tweaks",
		"2048 - The Mod",
		"[ETF] Entity Texture Features",
		"[Let's Do] Vinery",
		"-slug",
		"x",
	])("leaves %j alone", (name) => expect(parseModsList(name)).toEqual([name]));
});

describe("parseModsList Modrinth links", () => {
	it.each([
		"modrinth.com/mod/fabric-api",
		"https://modrinth.com/mod/fabric-api",
		"http://www.modrinth.com/mod/fabric-api/",
		"HTTPS://Modrinth.com/mod/fabric-api",
		"https://modrinth.com/project/fabric-api",
		"https://modrinth.com/plugin/fabric-api",
		"https://modrinth.com/datapack/fabric-api",
		"https://modrinth.com/mod/fabric-api/version/0.100.0+1.21",
		"https://modrinth.com/mod/fabric-api/versions?l=fabric#top",
		"https://modrinth.com/mod/fabric-api?utm_source=x",
		"- https://modrinth.com/mod/fabric-api",
		"1. [ ] <https://modrinth.com/mod/fabric-api>",
		"- [Fabric API](https://modrinth.com/mod/fabric-api)",
		"[[ETF] Fabric API](https://modrinth.com/mod/fabric-api/versions)",
		"[Fabric API](<https://modrinth.com/mod/fabric-api>)",
		'- [Fabric API](https://modrinth.com/mod/fabric-api "Fabric API (mod)")',
		"[Fabric API](<https://modrinth.com/mod/fabric-api/versions> 'Fabric API')",
	])("%j → fabric-api", (line) =>
		expect(parseModsList(line)).toEqual(["fabric-api"]),
	);

	it.each([
		"https://modrinth.com/modpack/fabulously-optimized",
		"https://modrinth.com/shader/complementary-reimagined",
		"https://modrinth.com/mods",
		"https://modrinth.com/mod/",
		"https://notmodrinth.com/mod/fabric-api",
		"https://example.com/modrinth.com/mod/fabric-api",
		"https://www.curseforge.com/minecraft/mc-mods/fabric-api",
	])("leaves %j alone", (line) => expect(parseModsList(line)).toEqual([line]));
});

describe("parseModsList lines", () => {
	it("splits mixed CRLF, CR and LF newlines and drops blank lines", () => {
		expect(
			parseModsList("\r\n- Fabric API\r\n\r\n\t\r\n  - Mod Menu  \n\n\n1. Sodium\rIris\r\n- \n- \n"),
		).toEqual(["Fabric API", "Mod Menu", "Sodium", "Iris"]);
	});

	it("gives the same names when its output is parsed again on the server", () => {
		const once = parseModsList("- - Sodium\n1. 2. Iris\n- [ ] - MiniHUD");
		expect(once).toEqual(["Sodium", "Iris", "MiniHUD"]);
		expect(parseModsList(once.join("\n"))).toEqual(once);
	});
});

describe("parseModsList known names", () => {
	it("keeps a displayed title that starts like a list marker", () => {
		const titles = { "example-slug": "• Example", "ten-slug": "10 - Example" };
		const text = "• Example\r\n 10 - Example \n• Sodium";
		const known = toDisplayNames(Object.keys(titles), titles);
		expect(toModNames(parseModsList(text, known), titles)).toEqual([
			"example-slug",
			"ten-slug",
			"Sodium",
		]);
	});
});
