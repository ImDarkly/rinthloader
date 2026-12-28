import { ModLoader } from "@/lib/types";
import { useCallback, useEffect, useState } from "react";

/** `onError` must keep its identity between renders. */
export function useModrinthLoaders(onError: () => void) {
	const [modLoaders, setModLoaders] = useState<ModLoader[]>([]);
	const [hasFailed, setHasFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		// Only the latest request may report back.
		let active = true;
		void fetch("https://api.modrinth.com/v2/tag/loader")
			.then((response) => {
				if (!response.ok) throw new Error(`API error: ${response.status}`);
				return response.json();
			})
			.then((data: ModLoader[]) => {
				if (!active) return;
				setModLoaders(
					data.filter((loader) =>
						loader.supported_project_types.includes("mod"),
					),
				);
			})
			.catch(() => {
				if (!active) return;
				setHasFailed(true);
				onError();
			});
		return () => {
			active = false;
		};
	}, [attempt, onError]);

	const retry = useCallback(() => {
		setHasFailed(false);
		setAttempt((n) => n + 1);
	}, []);

	return { modLoaders, hasFailed, retry };
}
