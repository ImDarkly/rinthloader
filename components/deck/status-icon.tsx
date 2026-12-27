import type { ModStatus } from "@/hooks/useModChecks";
import { cn } from "@/lib/utils";

export type RowStatus = ModStatus | "checking" | "idle" | "unreadable";

const COLORS: Record<RowStatus, string> = {
	ready: "text-accent",
	"no-build": "text-warn",
	"not-found": "text-bad",
	offline: "text-ink-mute",
	unreadable: "text-ink-mute",
	checking: "text-ink-mute",
	idle: "text-ink-mute",
};

// Each status has its own shape, so none of them rely on color alone.
function Shape({ status }: { status: RowStatus }) {
	switch (status) {
		case "ready":
			return (
				<>
					<circle cx="8" cy="8" r="7.5" fill="currentColor" />
					<path
						d="m5 8.3 2.1 2.1L11.2 6"
						stroke="var(--status-cut, var(--color-accent-ink))"
						strokeWidth="1.9"
					/>
				</>
			);
		case "no-build":
			return (
				<>
					<circle cx="8" cy="8" r="6.6" stroke="currentColor" strokeWidth="1.8" />
					<path d="M8 4.4a3.6 3.6 0 0 1 0 7.2Z" fill="currentColor" />
				</>
			);
		case "not-found":
		case "unreadable":
			return (
				<>
					<circle cx="8" cy="8" r="6.6" stroke="currentColor" strokeWidth="1.8" />
					<path
						d="m5.9 5.9 4.2 4.2m0-4.2-4.2 4.2"
						stroke="currentColor"
						strokeWidth="1.8"
					/>
				</>
			);
		case "offline":
			return (
				<>
					<circle cx="8" cy="8" r="6.6" stroke="currentColor" strokeWidth="1.8" />
					<path d="M5 8h6" stroke="currentColor" strokeWidth="1.8" />
				</>
			);
		default:
			return (
				<circle
					cx="8"
					cy="8"
					r="6.4"
					stroke="currentColor"
					strokeWidth="1.8"
					strokeDasharray="2 2.47"
				/>
			);
	}
}

export function StatusIcon({
	status,
	mono = false,
}: {
	status: RowStatus;
	/** Drawn in the current color, for the single-color display. */
	mono?: boolean;
}) {
	return (
		<svg
			viewBox="0 0 16 16"
			fill="none"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			className={cn(
				"size-4 shrink-0",
				mono ? "[--status-cut:#000]" : COLORS[status],
				status === "checking" && "animate-spin [animation-duration:2.4s]",
			)}
		>
			<Shape status={status} />
		</svg>
	);
}
