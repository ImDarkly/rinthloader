"use client";

import { Fragment, type ComponentProps } from "react";
import { Combobox } from "@base-ui/react";
import {
	RiArrowLeftSLine,
	RiArrowRightSLine,
	RiCheckLine,
	RiSearchLine,
} from "@remixicon/react";
import { cn } from "@/lib/utils";
import { StatusIcon, type RowStatus } from "./status-icon";

/** Doto is monospaced at 0.62em; its full stop reads as a plus, so dots are drawn. */
function Readout({ text }: { text: string }) {
	const parts = text.split(".");
	const dots = parts.length - 1;
	const ems = (text.length - dots) * 0.62 + dots * 0.3;

	return (
		<span
			className="flex items-baseline font-oled leading-none font-black whitespace-nowrap"
			style={{ fontSize: `min(var(--readout), ${100 / ems}cqw)` }}
		>
			{parts.map((part, i) => (
				<Fragment key={i}>
					{i > 0 && (
						<span className="mx-[0.075em] size-[0.15em] shrink-0 bg-current" />
					)}
					{part}
				</Fragment>
			))}
		</span>
	);
}

const MAX_BARS = 24;
const HEIGHTS = new Map<RowStatus, number>([
	["ready", 1],
	["no-build", 0.5],
	["not-found", 0.18],
	["offline", 0.18],
]);

/** One bar per mod; long lists share bars. Mods still being checked move. */
function Bars({ statuses, busy }: { statuses: RowStatus[]; busy: boolean }) {
	// An empty list leaves the meter at rest instead of blank.
	const count = busy || !statuses.length ? 12 : Math.min(statuses.length, MAX_BARS);
	const bars = Array.from({ length: count }, (_, i) => {
		if (busy) return null;
		if (!statuses.length) return 0.12;
		const from = Math.floor((i * statuses.length) / count);
		const to = Math.floor(((i + 1) * statuses.length) / count);
		const group = statuses.slice(from, to);
		if (group.includes("checking")) return null;
		return (
			group.reduce((sum, status) => sum + (HEIGHTS.get(status) ?? 0.08), 0) /
			group.length
		);
	});

	return (
		<span aria-hidden="true" className="flex h-4 items-end gap-[2px]">
			{bars.map((height, i) => (
				<span
					key={i}
					className={cn(
						"h-full w-[3px] origin-bottom bg-white transition-transform duration-200 ease-key",
						height === null && "animate-scan motion-reduce:opacity-50",
					)}
					style={
						height === null
							? { animationDelay: `${(i * 137) % 900 - 900}ms`, transform: "scaleY(.4)" }
							: { transform: `scaleY(${height})` }
					}
				/>
			))}
		</span>
	);
}

function Count({ status, count }: { status: RowStatus; count: number }) {
	if (!count) return null;
	return (
		<span className="flex items-center gap-1.5 [&_svg]:size-3.5">
			<StatusIcon status={status} mono />
			{count}
		</span>
	);
}

export type DisplayProps = {
	version: string | null;
	versions: string[];
	versionsFailed: boolean;
	onVersionChange: (version: string) => void;
	onRetryVersions: () => void;
	statuses: RowStatus[];
	notice: string | null;
	isReading: boolean;
	/** Jars held over the window; 0 when the browser doesn't say how many. */
	dragCount: number | null;
	/** The versions either side, shown while the knob is turning. */
	neighbors: { older?: string; newer?: string } | null;
	isOpen: boolean;
	onOpenChange: NonNullable<
		ComponentProps<typeof Combobox.Root>["onOpenChange"]
	>;
	pickerFocus: Pick<
		ComponentProps<typeof Combobox.Popup>,
		"initialFocus" | "finalFocus"
	>;
};

export function Display({
	version,
	versions,
	versionsFailed,
	onVersionChange,
	onRetryVersions,
	statuses,
	notice,
	isReading,
	dragCount,
	neighbors,
	isOpen,
	onOpenChange,
	pickerFocus,
}: DisplayProps) {
	const total = statuses.length;
	const settled = statuses.filter((s) => s !== "checking" && s !== "idle").length;
	const isChecking = statuses.includes("checking");
	const countOf = (status: RowStatus) =>
		statuses.filter((s) => s === status).length;

	const frame =
		"oled flex h-[88px] min-w-0 flex-1 flex-col justify-between p-3 text-left [--readout:46px] deck:h-[calc(var(--key-h)+5px)] deck:px-4 deck:py-3.5 deck:[--readout:58px] short:[--readout:40px]";

	if (dragCount !== null) {
		return (
			<div className={frame}>
				<span className="@container w-full">
					<Readout text={dragCount ? `+${dragCount} drop` : "+ drop"} />
				</span>
				<span className="self-end">
					<Bars statuses={[]} busy />
				</span>
			</div>
		);
	}

	const foot = (
		<span className="flex h-4 items-center justify-between gap-3 overflow-hidden font-mono text-[14px] leading-none">
			{neighbors ? (
				<>
					<span className="flex min-w-0 items-center gap-1.5 text-white/65">
						{neighbors.older && <RiArrowLeftSLine className="-ml-1 size-4 shrink-0" />}
						<span className="truncate">{neighbors.older}</span>
					</span>
					<span className="flex min-w-0 items-center gap-1.5 text-white/65">
						<span className="truncate">{neighbors.newer}</span>
						{neighbors.newer && <RiArrowRightSLine className="-mr-1 size-4 shrink-0" />}
					</span>
				</>
			) : notice ? (
				<span className="truncate">{notice}</span>
			) : isReading ? (
				<span>Reading</span>
			) : versionsFailed ? (
				<span>Retry</span>
			) : isChecking ? (
				<span>
					{settled}/{total}
				</span>
			) : (
				<span className="flex gap-3">
					<Count status="ready" count={countOf("ready")} />
					<Count status="no-build" count={countOf("no-build")} />
					<Count status="not-found" count={countOf("not-found")} />
					<Count status="offline" count={countOf("offline")} />
				</span>
			)}
			{!notice && !neighbors && <Bars statuses={statuses} busy={isReading} />}
		</span>
	);

	if (versionsFailed) {
		return (
			<button
				type="button"
				onClick={onRetryVersions}
				aria-label="Couldn't load Minecraft versions. Retry"
				className={frame}
			>
				<span className="@container w-full">
					<Readout text="offline" />
				</span>
				{foot}
			</button>
		);
	}

	return (
		<Combobox.Root
			items={versions}
			value={version}
			open={isOpen}
			onOpenChange={onOpenChange}
			onValueChange={(next) => {
				if (next) onVersionChange(next);
			}}
			autoHighlight
		>
			<Combobox.Trigger
				aria-label={version ? `Minecraft version ${version}` : "Minecraft version"}
				disabled={!versions.length}
				className={frame}
			>
				<span className="@container w-full">
					<Readout text={version ?? "-"} />
				</span>
				{foot}
			</Combobox.Trigger>
			<Combobox.Portal>
				<Combobox.Positioner
					side="top"
					align="start"
					sideOffset={10}
					collisionPadding={12}
					className="z-20"
				>
					<Combobox.Popup
						aria-label="Minecraft version"
						{...pickerFocus}
						className="oled flex max-h-[min(var(--available-height),24rem)] w-[max(var(--anchor-width),15rem)] origin-bottom flex-col overflow-hidden font-mono text-[15px] shadow-[0_0_0_1px_#4a4d52,0_16px_40px_#000c] outline-none transition duration-100 data-ending-style:translate-y-1 data-ending-style:opacity-0 data-starting-style:translate-y-1 data-starting-style:opacity-0"
					>
						<label className="flex h-11 shrink-0 items-center gap-2.5 border-b border-line px-3.5">
							<RiSearchLine className="size-4 shrink-0 text-ink-mute" />
							<Combobox.Input
								aria-label="Search versions"
								inputMode="search"
								className="h-full min-w-0 flex-1 bg-transparent text-base text-white caret-white outline-none"
							/>
						</label>
						<Combobox.Empty className="px-3.5 text-ink-mute not-empty:py-3.5">
							No match
						</Combobox.Empty>
						<Combobox.List className="overflow-y-auto overscroll-contain p-1.5 empty:p-0">
							{(item: string) => (
								<Combobox.Item
									key={item}
									value={item}
									className="flex h-11 cursor-pointer items-center justify-between rounded-[5px] px-2.5 outline-none data-highlighted:bg-white data-highlighted:text-black pointer-fine:h-9"
								>
									{item}
									<Combobox.ItemIndicator>
										<RiCheckLine className="size-4" />
									</Combobox.ItemIndicator>
								</Combobox.Item>
							)}
						</Combobox.List>
					</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		</Combobox.Root>
	);
}
