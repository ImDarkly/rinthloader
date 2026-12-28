import { useCallback, useEffect, useRef, useState } from "react";

const NOTICE_MS = 2600;

/** A short message that clears itself. A new one replaces the old one. */
export function useNotice() {
	const [notice, setNotice] = useState<string | null>(null);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

	useEffect(
		() => () => {
			clearTimeout(timer.current);
		},
		[],
	);

	const notify = useCallback((message: string) => {
		clearTimeout(timer.current);
		setNotice(message);
		timer.current = setTimeout(() => {
			setNotice(null);
		}, NOTICE_MS);
	}, []);

	return [notice, notify] as const;
}
