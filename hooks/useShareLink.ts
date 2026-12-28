import { useEffect, useState } from "react";
import { useAppDispatch, useAppStore } from "@/hooks/store";
import { readSavedModList } from "@/hooks/usePersistedModList";
import { buildShareLink, readShareLink } from "@/lib/shareLink";
import { setModLoader } from "@/lib/slices/modLoaderSlice";
import { setModNamesList } from "@/lib/slices/modNamesListSlice";

export type SharedList = ReturnType<typeof readShareLink>;

function isSameList(a: string[], b: string[]) {
	const sortedB = [...b].sort();
	return (
		a.length === b.length &&
		[...a].sort().every((name, i) => name === sortedB[i])
	);
}

/**
 * Loads the list a shared link carries. A saved list that differs is never
 * overwritten silently: it comes back as `offer` until accepted or declined.
 */
export function useOpenShareLink(onLoad: (count: number) => void) {
	const dispatch = useAppDispatch();
	const [offer, setOffer] = useState<SharedList | null>(null);

	const load = ({ modNames, modLoader }: SharedList) => {
		dispatch(setModNamesList(modNames));
		if (modLoader) dispatch(setModLoader(modLoader));
		onLoad(modNames.length);
	};

	useEffect(() => {
		const shared = readShareLink(window.location.search);
		if (!shared.modNames.length) return;
		window.history.replaceState(null, "", window.location.pathname);

		const saved = readSavedModList();
		const differs =
			saved.modNames.length > 0 &&
			(!isSameList(saved.modNames, shared.modNames) ||
				(shared.modLoader !== null && shared.modLoader !== saved.modLoader));

		// Wait a tick so the saved list has been restored before it is replaced.
		setTimeout(() => {
			if (differs) setOffer(shared);
			else load(shared);
		}, 0);
		// Only the link the page was opened with counts.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return {
		offer,
		accept: () => {
			if (offer) load(offer);
			setOffer(null);
		},
		decline: () => {
			setOffer(null);
		},
	};
}

export function useCopyShareLink() {
	const store = useAppStore();

	return async () => {
		const { modNamesList, modLoader } = store.getState();
		try {
			await navigator.clipboard.writeText(
				buildShareLink(modNamesList.modNames, modLoader.value),
			);
			return true;
		} catch {
			return false;
		}
	};
}
