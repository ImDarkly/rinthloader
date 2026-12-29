"use client";

import { cn } from "@/lib/utils";

export function DownloadKey({
	label,
	enabled,
	onPress,
}: {
	label: string;
	enabled: boolean;
	onPress: () => void;
}) {
	return (
		<button
			type="button"
			disabled={!enabled}
			onClick={onPress}
			className={cn(
				"key h-[60px] sm:h-[83px] text-[22px] font-semibold tracking-tight tabular-nums deck:h-[var(--key-h)]",
				enabled ? "key-go" : "key-dead",
			)}
		>
			{label}
		</button>
	);
}
