import { useAppStore } from "@/hooks/store";
import { setModLoader } from "@/lib/slices/modLoaderSlice";
import { setModNamesList, setModTitles } from "@/lib/slices/modNamesListSlice";

export type ImportResult = {
	added: number;
	// File names of jars that carry no readable mod name.
	unreadable: string[];
	// Set when the loader was switched to match the jars.
	switchedLoader: string | null;
};

export function useImportModFiles() {
	const store = useAppStore();

	return async (files: File[]): Promise<ImportResult> => {
		const { detectModFiles, getMostCommonModLoader } = await import(
			"@/lib/mod-detector"
		);
		const detected = await detectModFiles(files);

		// Read the store after detection, so edits made meanwhile are kept.
		const { modNamesList, modLoader } = store.getState();
		const listed = new Set(
			modNamesList.modNames.map((name) => name.toLowerCase()),
		);
		const names: string[] = [];
		// Names come from the jars, so they are never used as object keys directly.
		const titles = new Map<string, string>();
		const unreadable: string[] = [];
		for (const { modName, title, fileName } of detected) {
			if (!modName) {
				unreadable.push(fileName);
				continue;
			}
			if (listed.has(modName.toLowerCase())) continue;
			listed.add(modName.toLowerCase());
			names.push(modName);
			if (title) titles.set(modName, title);
		}

		store.dispatch(setModNamesList([...modNamesList.modNames, ...names]));
		store.dispatch(
			setModTitles({ ...modNamesList.titles, ...Object.fromEntries(titles) }),
		);

		const detectedLoader = getMostCommonModLoader(detected);
		// Quilt runs Fabric mods, so Fabric jars don't mean the loader is wrong.
		const isCompatible =
			detectedLoader === modLoader.value ||
			(detectedLoader === "fabric" && modLoader.value === "quilt");
		// A list that already has mods keeps the loader it was built for.
		const shouldSwitch =
			detectedLoader !== null &&
			!isCompatible &&
			modNamesList.modNames.length === 0;
		if (shouldSwitch) store.dispatch(setModLoader(detectedLoader));

		return {
			added: names.length,
			unreadable,
			switchedLoader: shouldSwitch ? detectedLoader : null,
		};
	};
}
