"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
	RiArrowGoBackLine,
	RiDeleteBinLine,
	RiFileAddLine,
	RiLinkM,
} from "@remixicon/react";
import { useAppDispatch, useAppSelector, useAppStore } from "@/hooks/store";
import { useImportModFiles } from "@/hooks/useImportModFiles";
import useIncludeDependencies from "@/hooks/useIncludeDependencies";
import { useModChecks } from "@/hooks/useModChecks";
import { useModrinthLoaders } from "@/hooks/useModrinthLoaders";
import { useModrinthVersions } from "@/hooks/useModrinthVersions";
import { useNotice } from "@/hooks/useNotice";
import usePersistedModList from "@/hooks/usePersistedModList";
import { useRememberedTarget } from "@/hooks/useRememberedTarget";
import { useCopyShareLink, useOpenShareLink } from "@/hooks/useShareLink";
import useSnapshotsEnabled from "@/hooks/useSnapshotsEnabled";
import getFilesFromEvent from "@/lib/getFilesFromEvent";
import { MAX_MODS_PER_DOWNLOAD, parseModsList } from "@/lib/modsList";
import { setGameVersion } from "@/lib/slices/gameVersionSlice";
import { setModLoader } from "@/lib/slices/modLoaderSlice";
import {
	removeModNameFromList,
	setModNamesList,
	setModTitles,
	toDisplayNames,
	toModNames,
} from "@/lib/slices/modNamesListSlice";
import { parseModNames } from "@/lib/terminal/logic";
import { cn } from "@/lib/utils";
import { Display } from "./display";
import { DownloadKey } from "./download-key";
import { Knob } from "./knob";
import { LoaderKeys, loaderLabel, LOADERS } from "./loader-keys";
import { Logo } from "./logo";
import { ModEntry } from "./mod-entry";
import { ModList, type ModRow } from "./mod-list";
import type { RowStatus } from "./status-icon";
import { ToggleKey } from "./toggle-key";

const countMods = (count: number) => `${count} ${count === 1 ? "mod" : "mods"}`;

const iconButton =
	"grid size-11 shrink-0 place-items-center rounded-[7px] text-ink-soft -outline-offset-4 hover:text-ink disabled:text-edge";

export function Rinthloader() {
	const dispatch = useAppDispatch();
	const store = useAppStore();
	const modNames = useAppSelector((state) => state.modNamesList.modNames);
	const titles = useAppSelector((state) => state.modNamesList.titles);
	const modLoader = useAppSelector((state) => state.modLoader.value);
	const gameVersion = useAppSelector((state) => state.gameVersion.value);

	const [notice, notify] = useNotice();
	const [snapshots, setSnapshots] = useSnapshotsEnabled();
	const [includeDependencies, setIncludeDependencies] =
		useIncludeDependencies();
	const { versions, error: versionsError, retry: retryVersions } =
		useModrinthVersions();
	const {
		modLoaders,
		hasFailed: loadersFailed,
		retry: retryLoaders,
	} = useModrinthLoaders(
		useCallback(() => {
			notify("Loaders offline");
		}, [notify]),
	);

	usePersistedModList();
	useRememberedTarget(versions, snapshots);
	const shared = useOpenShareLink((count) =>
		notify(`Loaded ${countMods(count)}`),
	);
	const copyShareLink = useCopyShareLink();
	const importModFiles = useImportModFiles();
	const checks = useModChecks(includeDependencies);

	const input = useRef<HTMLInputElement>(null);
	const [reading, setReading] = useState(0);
	const [unreadable, setUnreadable] = useState<string[]>([]);
	const [cleared, setCleared] = useState<{
		modNames: string[];
		titles: Record<string, string>;
		unreadable: string[];
	} | null>(null);
	const [hasJustDownloaded, setHasJustDownloaded] = useState(false);
	const [dragCount, setDragCount] = useState(0);

	const knob = useRef<HTMLDivElement>(null);
	const [isPickerOpen, setIsPickerOpen] = useState(false);
	// How the picker was last opened from the knob; null when from the display.
	const knobPress = useRef<{ isTouch: boolean } | null>(null);
	const pickerClosedAt = useRef(0);
	// Counts recent knob movement; back to 0 once it has rested.
	const [turns, setTurns] = useState(0);
	useEffect(() => {
		if (!turns) return;
		const timer = setTimeout(() => {
			setTurns(0);
		}, 700);
		return () => {
			clearTimeout(timer);
		};
	}, [turns]);

	const addMods = (text: string) => {
		const knownTitles = toDisplayNames(Object.keys(titles), titles);
		// Commas separate mods too, except inside a known title or a Markdown link.
		const lines = text
			.split(/[\r\n]+/)
			.flatMap((line) => {
				// Without its list marker, so "- Known, Title" is still one mod.
				const [name = ""] = parseModsList(line, knownTitles);
				return knownTitles.includes(name) || line.includes("](")
					? [line]
					: line.split(",");
			});
		const parsed = toModNames(
			parseModNames(lines.join("\n"), knownTitles),
			titles,
		);
		const listed = new Set(modNames.map((name) => name.toLowerCase()));
		const added = parsed.filter((name) => {
			const key = name.toLowerCase();
			if (listed.has(key)) return false;
			listed.add(key);
			return true;
		});
		if (added.length) dispatch(setModNamesList([...modNames, ...added]));
		else if (parsed.length) notify("Already listed");
	};

	const importJars = async (files: File[]) => {
		if (!files.length) return;
		setReading((count) => count + 1);
		try {
			const result = await importModFiles(files);
			setUnreadable((names) => [...new Set([...names, ...result.unreadable])]);
			if (result.switchedLoader) {
				notify(`Set to ${loaderLabel(result.switchedLoader)}`);
			} else if (result.added) {
				notify(`Added ${countMods(result.added)}`);
			} else if (!result.unreadable.length) {
				notify("Already listed");
			}
		} catch {
			notify("Couldn't read jars");
		} finally {
			setReading((count) => count - 1);
		}
	};

	const dropzone = useDropzone({
		noClick: true,
		noKeyboard: true,
		accept: { "application/java-archive": [".jar"] },
		getFilesFromEvent,
		onDragEnter: (event) => {
			const items = Array.from(event.dataTransfer?.items ?? []);
			setDragCount(items.filter((item) => item.kind === "file").length);
		},
		onDrop: (files, rejections) => {
			void importJars(files);
			if (!files.length && rejections.length) notify(".jar files only");
		},
	});

	const clear = () => {
		setCleared({ modNames, titles, unreadable });
		setUnreadable([]);
		dispatch(setModNamesList([]));
	};
	const restore = () => {
		if (!cleared) return;
		dispatch(setModNamesList(cleared.modNames));
		dispatch(setModTitles(cleared.titles));
		setUnreadable(cleared.unreadable);
		setCleared(null);
	};

	const toggleSnapshots = (next: boolean) => {
		setSnapshots(next);
		// Hiding snapshots must not leave a hidden snapshot selected.
		const current = versions.find((v) => v.version === gameVersion);
		if (next || current?.version_type !== "snapshot") return;
		const latest = versions.find((v) => v.version_type === "release");
		if (latest) dispatch(setGameVersion(latest.version));
	};

	const statuses: RowStatus[] = checks.statuses.map(
		(status) => status ?? (checks.isChecking ? "checking" : "idle"),
	);
	const ready = modNames.filter((_, i) => statuses.at(i) === "ready");
	const isOffline = statuses.includes("offline");
	const isTooLong = modNames.length > MAX_MODS_PER_DOWNLOAD;

	const download = () => {
		if (isOffline) {
			checks.retry();
			return;
		}
		if (!gameVersion) return;
		const params = new URLSearchParams({
			modsList: ready.join("\n"),
			gameVersion,
			modLoader,
			includeDependencies: String(includeDependencies),
		});
		window.location.assign(`/api/download-mods?${params.toString()}`);
		notify("Zip started");
		// The zip takes a moment to begin; a second press would start another.
		setHasJustDownloaded(true);
		setTimeout(() => {
			setHasJustDownloaded(false);
		}, 2500);
	};

	const isSettled = !checks.isChecking && reading === 0;
	const downloadLabel = isTooLong
		? `Max ${MAX_MODS_PER_DOWNLOAD}`
		: isOffline && isSettled
			? "Retry"
			: ready.length
				? `Download ${ready.length}`
				: "Download";

	const countOf = (status: RowStatus) =>
		statuses.filter((s) => s === status).length;
	// Read out once a check has finished, not row by row.
	const summary = isSettled
		? [
				[countOf("ready"), "ready"] as const,
				[countOf("no-build"), "no build"] as const,
				[countOf("not-found"), "not found"] as const,
				[countOf("offline"), "offline"] as const,
			]
				.filter(([count]) => count > 0)
				.map(([count, label]) => `${count} ${label}`)
				.join(", ")
		: "";

	const knownTitles = new Map(Object.entries(titles));
	const rows: ModRow[] = [
		...unreadable.map((name) => ({
			id: `jar:${name}`,
			name,
			slug: null,
			status: "unreadable" as const,
		})),
		...modNames.map((name, i) => {
			const title = knownTitles.get(name) ?? name;
			return {
				id: name,
				name: title,
				slug: title === name ? null : name,
				status: statuses.at(i) ?? "idle",
			};
		}),
	];

	const versionNames = versions
		.filter(
			(v) =>
				v.version_type === "release" ||
				(snapshots && v.version_type === "snapshot"),
		)
		.map((v) => v.version);

	const versionIndex = gameVersion ? versionNames.indexOf(gameVersion) : -1;
	// Turning steps from the store's version, not the rendered one, so a fast
	// spin never loses a click between renders. The list runs newest first.
	const turnVersion = (steps: number) => {
		const current = store.getState().gameVersion.value;
		const from = current ? versionNames.indexOf(current) : 0;
		const last = versionNames.length - 1;
		const to = Math.min(Math.max(from - steps, 0), last);
		setTurns((count) => count + 1);
		const next = versionNames.at(to);
		if (to === from || !next) return false;
		dispatch(setGameVersion(next));
		return true;
	};

	const { dependencies } = checks;

	return (
		<div
			{...dropzone.getRootProps({ role: undefined, tabIndex: undefined })}
			className="isolate flex h-dvh flex-col overflow-hidden bg-panel max-sm:short:h-auto max-sm:short:min-h-dvh"
		>
			<input {...dropzone.getInputProps({ "aria-label": "Import .jar files" })} />

			<header className="shrink-0 border-b border-line">
				<div className="mx-auto grid max-w-[1320px] grid-cols-[1fr_auto] items-center sm:flex sm:h-[60px] sm:gap-4 sm:pr-1.5 sm:pl-4 deck:pr-3.5 deck:pl-7">
					<h1 className="pl-4 sm:border-r sm:border-edge sm:py-1 sm:pr-4 sm:pl-0">
						<Logo />
					</h1>
					<div className="flex h-[52px] items-center pr-1.5 sm:order-3 sm:h-full sm:pr-0">
						{cleared && !rows.length ? (
							<button
								type="button"
								aria-label="Restore cleared list"
								title="Restore"
								onClick={restore}
								className={iconButton}
							>
								<RiArrowGoBackLine className="size-[18px]" />
							</button>
						) : (
							<button
								type="button"
								aria-label="Clear list"
								title="Clear"
								disabled={!rows.length}
								onClick={clear}
								className={iconButton}
							>
								<RiDeleteBinLine className="size-[18px]" />
							</button>
						)}
						<button
							type="button"
							aria-label="Copy link to this list"
							title="Copy link"
							disabled={!modNames.length}
							onClick={() => {
								void copyShareLink().then((copied) => {
									notify(copied ? "Link copied" : "Copy failed");
								});
							}}
							className={iconButton}
						>
							<RiLinkM className="size-[19px]" />
						</button>
					</div>
					<div className="col-span-2 flex h-[54px] min-w-0 items-center gap-2 border-t border-line pr-3 pl-4 focus-within:bg-row sm:h-full sm:flex-1 sm:border-0 sm:px-0 sm:focus-within:bg-transparent">
						<ModEntry ref={input} onAdd={addMods} />
						<button
							type="button"
							aria-label="Import .jar files"
							onClick={dropzone.open}
							className="flex h-10 shrink-0 items-center gap-2 rounded-[7px] bg-[#23252a] px-3.5 text-[15px] font-medium shadow-[inset_0_1px_0_#3e4046,0_0_0_1px_#37393a] hover:bg-[#2b2d33]"
						>
							<RiFileAddLine className="size-4" />
							.jar
						</button>
					</div>
				</div>
			</header>

			{shared.offer && (
				<div
					role="group"
					aria-label="Shared list"
					className="shrink-0 animate-row border-b border-line bg-row"
				>
					<div className="mx-auto flex max-w-[1320px] items-center gap-2 py-1.5 pr-3 pl-4 deck:pr-7 deck:pl-7">
						<p className="mr-auto">
							{shared.offer.modNames.length} shared{" "}
							{shared.offer.modNames.length === 1 ? "mod" : "mods"}
						</p>
						<button
							type="button"
							onClick={shared.decline}
							className="h-10 rounded-[7px] px-3 font-medium text-ink-soft hover:text-ink"
						>
							Keep mine
						</button>
						<button
							type="button"
							onClick={shared.accept}
							className="h-10 rounded-[7px] bg-keycap px-3.5 font-medium text-keycap-ink hover:bg-white"
						>
							Replace
						</button>
					</div>
				</div>
			)}

			<main
				className={cn(
					"relative min-h-0 flex-1 max-sm:short:min-h-40",
					"after:pointer-events-none after:absolute after:inset-2 after:rounded-[10px] after:opacity-0 after:shadow-[inset_0_0_0_2px_var(--color-accent)] after:transition-opacity after:duration-100",
					dropzone.isDragActive && "bg-[#0b140f] after:opacity-100",
				)}
			>
				{rows.length ? (
					<div className="h-full overflow-y-auto overscroll-contain">
						<ModList
							rows={rows}
							onRemove={(row) => {
								if (row.status === "unreadable") {
									setUnreadable((names) =>
										names.filter((name) => name !== row.name),
									);
								} else {
									dispatch(removeModNameFromList(row.id));
								}
							}}
							onEmptied={() => input.current?.focus()}
						/>
					</div>
				) : (
					<div
						// The whole empty panel leads to the input, handy on a phone.
						onClick={() => input.current?.focus()}
						className="grid h-full cursor-text place-items-center text-[17px] text-ink-mute"
					>
						<p className="pointer-coarse:hidden">Drop .jar files here</p>
						<p className="pointer-fine:hidden">Paste mods or tap .jar</p>
					</div>
				)}
			</main>

			<section
				aria-label="Download setup"
				className="shrink-0 border-t border-edge bg-deck shadow-[0_-1px_0_#000]"
			>
				<div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-x-3 gap-y-3 px-3.5 pt-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] [--key-h:119px] sm:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)_minmax(0,1fr)] short:pt-2.5 short:pb-3.5 short:[--key-h:84px] deck:grid-cols-[minmax(343px,390px)_1fr_168px_minmax(170px,250px)] deck:gap-5 deck:px-7 deck:pt-5 deck:pb-7 short:deck:pt-3.5 short:deck:pb-5">
					<div className="col-span-2 flex gap-3 sm:col-span-1 deck:gap-3.5">
						<Display
							version={gameVersion}
							versions={versionNames}
							versionsFailed={versionsError !== null}
							onVersionChange={(version) => dispatch(setGameVersion(version))}
							onRetryVersions={retryVersions}
							statuses={statuses}
							notice={notice}
							isReading={reading > 0}
							dragCount={dropzone.isDragActive ? dragCount : null}
							neighbors={
								turns
									? {
											older: versionNames[versionIndex + 1],
											newer: versionNames[versionIndex - 1],
										}
									: null
							}
							isOpen={isPickerOpen}
							onOpenChange={(open, { reason }) => {
								if (open) knobPress.current = null;
								else if (reason === "outside-press")
									pickerClosedAt.current = performance.now();
								setIsPickerOpen(open);
							}}
							pickerFocus={{
								// On touch, opening the list shouldn't also raise the keyboard.
								initialFocus: (openType) =>
									!(knobPress.current?.isTouch ?? openType === "touch"),
								finalFocus: () => (knobPress.current ? knob.current : true),
							}}
						/>
						<Knob
							ref={knob}
							label="Minecraft version"
							valueText={gameVersion ?? "None"}
							position={versionNames.length - 1 - versionIndex}
							count={versionNames.length}
							onTurn={turnVersion}
							onPress={(isTouch) => {
								// Wait out this click, or it would count as one outside the list.
								setTimeout(() => {
									// Pressing the knob again just closed the list; leave it closed.
									if (performance.now() - pickerClosedAt.current < 400) return;
									knobPress.current = { isTouch };
									setTurns(0);
									setIsPickerOpen(true);
								}, 0);
							}}
						/>
					</div>
					<div className="col-span-2 flex h-[39px] gap-3 sm:col-span-1 sm:h-[83px] sm:flex-col sm:gap-2.5 deck:order-1 deck:h-[var(--key-h)] deck:gap-[11px]">
						<ToggleKey
							label="Snapshots"
							checked={snapshots}
							onChange={toggleSnapshots}
						/>
						<ToggleKey
							label="Dependencies"
							note={dependencies.length ? `+${dependencies.length}` : undefined}
							title={dependencies.join(", ") || undefined}
							checked={includeDependencies}
							onChange={setIncludeDependencies}
						/>
					</div>
					<div className="col-span-2 sm:order-3 sm:col-span-3 deck:order-none deck:col-span-1">
						<LoaderKeys
							value={modLoader}
							others={modLoaders
								.map((loader) => loader.name)
								.filter((name) => !LOADERS.has(name))}
							othersFailed={loadersFailed}
							onRetryOthers={retryLoaders}
							onChange={(loader) => dispatch(setModLoader(loader))}
						/>
					</div>
					<div className="col-span-2 grid sm:col-span-1 deck:order-2">
						<DownloadKey
							label={downloadLabel}
							enabled={
								isSettled &&
								!isTooLong &&
								!hasJustDownloaded &&
								(isOffline || ready.length > 0)
							}
							onPress={download}
						/>
					</div>
				</div>
			</section>

			<p aria-live="polite" className="sr-only">
				{notice}
			</p>
			<p aria-live="polite" className="sr-only">
				{summary}
			</p>
		</div>
	);
}
