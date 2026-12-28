"use client";

import { Menu, Radio, RadioGroup } from "@base-ui/react";
import { RiCheckLine, RiMoreFill, RiRefreshLine } from "@remixicon/react";
import { cn } from "@/lib/utils";

export const LOADERS = new Map([
	["fabric", "Fabric"],
	["forge", "Forge"],
	["neoforge", "NeoForge"],
	["quilt", "Quilt"],
]);

export const loaderLabel = (name: string) =>
	LOADERS.get(name) ?? name.charAt(0).toUpperCase() + name.slice(1);

const keyLayout =
	"key data-checked:key-lit data-lit:key-lit group flex h-14 flex-auto flex-col justify-between px-1.5 py-2.5 font-mono text-[12px] tracking-tight short:h-12 deck:h-[var(--key-h)] short:deck:h-[var(--key-h)] deck:p-3.5 deck:text-[15px]";

// A fifth, named key needs room, so the others give up some of theirs.
const roomy = "xs:px-2.5 xs:text-[14px]";
const snug = "xs:px-2 xs:text-[13px]";

function Indicator() {
	return (
		<span
			aria-hidden="true"
			className="h-[5px] w-5 rounded-full bg-black/60 group-data-checked:bg-accent group-data-checked:shadow-[inset_0_0_0_0.5px_#0b7a39] group-data-lit:bg-accent"
		/>
	);
}

export function LoaderKeys({
	value,
	others,
	othersFailed,
	onRetryOthers,
	onChange,
}: {
	value: string;
	/** Loaders Modrinth knows beyond the four with their own key. */
	others: string[];
	othersFailed: boolean;
	onRetryOthers: () => void;
	onChange: (loader: string) => void;
}) {
	const other = LOADERS.has(value) ? null : value;
	const menuItems = other && !others.includes(other) ? [other, ...others] : others;

	return (
		<div className="flex gap-[7px] deck:gap-[9px]">
			<RadioGroup
				aria-label="Mod loader"
				value={value}
				onValueChange={(loader) => {
					onChange(loader as string);
				}}
				className="flex flex-auto shrink-0 gap-[7px] deck:gap-[9px]"
			>
				{[...LOADERS].map(([name, label]) => (
					<Radio.Root key={name} value={name} className={cn(keyLayout, other ? snug : roomy)}>
						<Indicator />
						{label}
					</Radio.Root>
				))}
			</RadioGroup>

			{(menuItems.length > 0 || othersFailed) && (
				<Menu.Root>
					<Menu.Trigger
						aria-label={
							other
								? `Mod loader: ${loaderLabel(other)}. Other loaders`
								: "Other loaders"
						}
						data-lit={other ? "" : undefined}
						className={
							other
								? cn(keyLayout, snug, "min-w-0")
								: "key grid h-14 w-9 shrink-0 place-items-center short:h-12 deck:h-[var(--key-h)] deck:w-11 short:deck:h-[var(--key-h)]"
						}
					>
						{other ? (
							<>
								<Indicator />
								<span className="max-w-full truncate">{loaderLabel(other)}</span>
							</>
						) : (
							<RiMoreFill className="size-[18px] text-ink-soft" />
						)}
					</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner side="top" align="end" sideOffset={12} className="z-20">
							<Menu.Popup className="max-h-[min(var(--available-height),22rem)] min-w-44 origin-bottom overflow-y-auto rounded-[9px] bg-deck p-1.5 font-mono text-[14px] shadow-[0_0_0_1px_#3d3f43,0_16px_40px_#000c] outline-none transition duration-100 data-ending-style:translate-y-1 data-ending-style:opacity-0 data-starting-style:translate-y-1 data-starting-style:opacity-0">
								<Menu.RadioGroup value={value} onValueChange={onChange}>
									{menuItems.map((name) => (
										<Menu.RadioItem
											key={name}
											value={name}
											closeOnClick
											className="flex h-11 cursor-pointer items-center justify-between gap-6 rounded-[6px] px-3 outline-none data-highlighted:bg-keycap data-highlighted:text-keycap-ink pointer-fine:h-9"
										>
											{loaderLabel(name)}
											<Menu.RadioItemIndicator>
												<RiCheckLine className="size-4" />
											</Menu.RadioItemIndicator>
										</Menu.RadioItem>
									))}
								</Menu.RadioGroup>
								{othersFailed && (
									<Menu.Item
										aria-label="Couldn't load other loaders. Retry"
										onClick={onRetryOthers}
										className="flex h-11 cursor-pointer items-center justify-between gap-6 rounded-[6px] px-3 outline-none data-highlighted:bg-keycap data-highlighted:text-keycap-ink pointer-fine:h-9"
									>
										Retry
										<RiRefreshLine className="size-4" />
									</Menu.Item>
								)}
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			)}
		</div>
	);
}
