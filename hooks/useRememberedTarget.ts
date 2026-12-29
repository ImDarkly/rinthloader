import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/hooks/store";
import { setGameVersion } from "@/lib/slices/gameVersionSlice";
import {
	parseRememberedTarget,
	resolveRestoredVersion,
} from "@/lib/terminal/logic";
import type { Version } from "@/lib/types";

const STORAGE_KEY = "rinthloader:target";

function readRemembered() {
	try {
		return parseRememberedTarget(localStorage.getItem(STORAGE_KEY));
	} catch {
		// Storage unavailable; fall back to the latest release.
		return {};
	}
}

/**
 * Restores the last Minecraft version once the version list has loaded, then
 * remembers every change. usePersistedModList restores the loader, so doing it
 * here too would undo a loader that came from a shared link.
 */
export function useRememberedTarget(versions: Version[], snapshots: boolean) {
	const dispatch = useAppDispatch();
	const gameVersion = useAppSelector((state) => state.gameVersion.value);
	const modLoader = useAppSelector((state) => state.modLoader.value);
	const [restored, setRestored] = useState(false);

	useEffect(() => {
		if (restored || versions.length === 0) return;

		const available = versions
			.filter(
				(v) =>
					v.version_type === "release" ||
					(snapshots && v.version_type === "snapshot"),
			)
			.map((v) => v.version);
		const latestRelease =
			versions.find((v) => v.version_type === "release")?.version ?? null;

		const version = resolveRestoredVersion(
			gameVersion,
			readRemembered().version,
			available,
			latestRelease,
		);
		if (version && version !== gameVersion) dispatch(setGameVersion(version));

		// Gate writes until the saved value has been read.
		// eslint-disable-next-line react-hooks/set-state-in-effect
		setRestored(true);
	}, [restored, versions, snapshots, gameVersion, dispatch]);

	useEffect(() => {
		if (!restored || !gameVersion || !modLoader) return;
		try {
			localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({ version: gameVersion, loader: modLoader }),
			);
		} catch {
			// Storage unavailable; ignore.
		}
	}, [restored, gameVersion, modLoader]);
}
