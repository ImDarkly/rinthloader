import { Version } from "@/lib/types";
import { useCallback, useEffect, useState } from "react";

export function useModrinthVersions() {
	const [versions, setVersions] = useState<Version[]>([]);
	const [error, setError] = useState<Error | null>(null);
	const [isLoading, setIsLoading] = useState<boolean>(true);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		// Only the latest request may report back.
		let active = true;
		void fetch("https://api.modrinth.com/v2/tag/game_version")
			.then((response) => {
				if (!response.ok) throw new Error(`API error: ${response.status}`);
				return response.json();
			})
			.then((data: Version[]) => {
				if (active) setVersions(data);
			})
			.catch((error: Error) => {
				if (active) setError(error);
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});
		return () => {
			active = false;
		};
	}, [attempt]);

	const retry = useCallback(() => {
		setError(null);
		setIsLoading(true);
		setAttempt((n) => n + 1);
	}, []);

	return { versions, error, isLoading, retry };
}
