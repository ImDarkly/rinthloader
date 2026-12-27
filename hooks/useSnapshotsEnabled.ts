import { SnapshotsState } from "@/lib/types";
import { useEffect, useRef, useState } from "react";

export default function useSnapshotsEnabled(): SnapshotsState {
	const [isSnapshotsEnabled, setIsSnapshotsEnabled] = useState(false);
	const isFirstWrite = useRef(true);

	useEffect(() => {
		const stored = localStorage.getItem("isSnapshotsEnabled");
		if (stored) {
			// Hydrate the persisted preference after mount to avoid a server/client mismatch.
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setIsSnapshotsEnabled(JSON.parse(stored));
		}
	}, []);

	useEffect(() => {
		// Skip the initial write so hydration cannot overwrite the stored value.
		if (isFirstWrite.current) {
			isFirstWrite.current = false;
			return;
		}
		localStorage.setItem(
			"isSnapshotsEnabled",
			JSON.stringify(isSnapshotsEnabled),
		);
	}, [isSnapshotsEnabled]);

	return [isSnapshotsEnabled, setIsSnapshotsEnabled];
}
