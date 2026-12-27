"use client";

import { Switch } from "@base-ui/react";

export function ToggleKey({
	label,
	note,
	title,
	checked,
	onChange,
}: {
	label: string;
	note?: string;
	title?: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}) {
	return (
		<Switch.Root
			checked={checked}
			onCheckedChange={onChange}
			title={title}
			className="key group flex min-h-0 flex-1 items-center gap-1.5 px-2 font-mono text-[12px] tracking-tight xs:gap-[7px] xs:px-2.5 xs:text-[13px] deck:gap-2.5 deck:px-3 deck:text-[14px]"
		>
			<span
				aria-hidden="true"
				className="size-[9px] shrink-0 rounded-full bg-[#0d0e0f] shadow-[0_0_0_1px_#54575c] group-data-checked:bg-accent group-data-checked:shadow-[0_0_0_1px_#0b7a39,0_0_7px_#1bd96a99]"
			/>
			{label}
			{note && <span className="ml-auto hidden pl-0.5 text-ink-soft xs:inline">{note}</span>}
		</Switch.Root>
	);
}
