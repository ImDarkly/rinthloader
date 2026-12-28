"use client";

import { useRef } from "react";
import { RiCloseLine } from "@remixicon/react";
import { cn } from "@/lib/utils";
import { StatusIcon, type RowStatus } from "./status-icon";

export type ModRow = {
	id: string;
	name: string;
	/** The Modrinth slug, when it says more than the name does. */
	slug: string | null;
	status: RowStatus;
};

const LABELS: Record<RowStatus, string> = {
	ready: "Ready",
	"no-build": "No build",
	"not-found": "Not found",
	offline: "Offline",
	unreadable: "Unreadable",
	checking: "Checking",
	idle: "",
};

const PROBLEMS: Partial<Record<RowStatus, string>> = {
	"no-build": "text-warn",
	"not-found": "text-bad",
	offline: "text-ink-soft",
	unreadable: "text-ink-soft",
};

export function ModList({
	rows,
	onRemove,
	onEmptied,
}: {
	rows: ModRow[];
	onRemove: (row: ModRow) => void;
	/** Called when the last row goes, so focus has somewhere to land. */
	onEmptied: () => void;
}) {
	const list = useRef<HTMLUListElement>(null);

	const remove = (row: ModRow, index: number) => {
		onRemove(row);
		// Keep focus in the list, so several mods can be removed from the keyboard.
		requestAnimationFrame(() => {
			const buttons = list.current?.querySelectorAll("button");
			if (buttons?.length) {
				buttons[Math.min(index, buttons.length - 1)].focus({
					preventScroll: true,
				});
			} else {
				onEmptied();
			}
		});
	};

	return (
		<ul ref={list} aria-label="Mods" className="mx-auto max-w-[1320px] px-1 py-1.5 deck:px-3.5">
			{rows.map((row, index) => {
				const problem = PROBLEMS[row.status];
				return (
					<li
						key={row.id}
						className="flex h-11 animate-row items-center gap-3 rounded-[7px] pl-3 deck:gap-3.5 deck:pl-3.5 pointer-fine:hover:bg-row"
					>
						<StatusIcon status={row.status} />
						<span
							className={cn(
								"min-w-0 truncate font-medium",
								problem ? "text-ink-soft" : "text-ink",
							)}
						>
							{row.name}
						</span>
						<span className="hidden min-w-0 flex-1 truncate font-mono text-sm text-ink-mute sm:block">
							{row.slug}
						</span>
						<span className="relative ml-auto shrink-0 text-sm">
							<span className={problem ?? "sr-only"}>{LABELS[row.status]}</span>
						</span>
						<button
							type="button"
							aria-label={`Remove ${row.name}`}
							onClick={() => {
								remove(row, index);
							}}
							className="grid size-11 shrink-0 place-items-center rounded-[7px] text-ink-mute -outline-offset-4 hover:text-ink"
						>
							<RiCloseLine className="size-[18px]" />
						</button>
					</li>
				);
			})}
		</ul>
	);
}
