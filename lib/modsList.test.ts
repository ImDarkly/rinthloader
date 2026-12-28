import { describe, expect, it } from "vitest";
import { parseModsList } from "./modsList";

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
		["- https://modrinth.com/mod/fabric-api", "https://modrinth.com/mod/fabric-api"],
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
		"modrinth.com/mod/fabric-api",
		"https://modrinth.com/mod/fabric-api",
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
