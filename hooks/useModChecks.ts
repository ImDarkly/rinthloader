import { useEffect, useMemo, useRef, useState } from "react";
import { useAppSelector, useAppStore } from "@/hooks/store";
import { getProjects } from "@/lib/api";
import { validateModSlugs, type DependencyProject } from "@/lib/modValidation";
import { MAX_MODS_PER_DOWNLOAD } from "@/lib/modsList";
import { setModTitles } from "@/lib/slices/modNamesListSlice";

export type ModStatus = "ready" | "no-build" | "not-found" | "offline";

/** Mods checked together, with the dependencies the zip adds for them. */
type Group = {
	target: string;
	mods: string[];
	/** Modrinth's IDs for those mods. */
	projectIds: string[];
	dependencies: DependencyProject[];
};
type Checked = { statuses: Map<string, ModStatus>; groups: Group[] };

// Small enough that rows settle a few at a time, large enough to stay well
// inside Modrinth's request limit.
const BATCH_SIZE = 10;
// Long enough to turn the version knob without a request per click.
const DEBOUNCE_MS = 280;
const SLUG = /^[\w.+-]{3,64}$/;

const statusKey = (target: string, mod: string) => `${target}|${mod}`;

// A group still counts only while every mod in it is on the list.
const currentGroups = (groups: Group[], target: string, listed: Set<string>) =>
	groups.filter(
		(group) =>
			group.target === target && group.mods.every((mod) => listed.has(mod)),
	);

function findUnchecked(
	checked: Checked,
	mods: string[],
	target: string,
	includeDependencies: boolean,
) {
	const covered = new Set(
		currentGroups(checked.groups, target, new Set(mods)).flatMap(
			(group) => group.mods,
		),
	);
	return mods.filter((mod) => {
		const status = checked.statuses.get(statusKey(target, mod));
		if (!status || status === "offline") return true;
		return includeDependencies && status === "ready" && !covered.has(mod);
	});
}

/**
 * Checks the list against Modrinth as it changes. Results are kept per loader
 * and version, so only mods that haven't been seen for a target cost requests.
 */
export function useModChecks(includeDependencies: boolean) {
	const store = useAppStore();
	const mods = useAppSelector((state) => state.modNamesList.modNames);
	const modLoader = useAppSelector((state) => state.modLoader.value);
	const gameVersion = useAppSelector((state) => state.gameVersion.value);
	const [checked, setChecked] = useState<Checked>({
		statuses: new Map(),
		groups: [],
	});
	const latest = useRef(checked);
	// Slugs Modrinth has no title for, so they are only asked about once.
	const untitled = useRef(new Set<string>());
	const [attempt, setAttempt] = useState(0);

	const canCheck = Boolean(gameVersion) && mods.length <= MAX_MODS_PER_DOWNLOAD;
	const target = `${modLoader}|${gameVersion}`;

	useEffect(() => {
		if (!canCheck || !gameVersion || !mods.length) return;
		let stopped = false;

		const save = (update: (checked: Checked) => Checked) => {
			latest.current = update(latest.current);
			setChecked(latest.current);
		};

		// Typed slugs get their real names; the list works without them.
		const loadTitles = async (slugs: string[]) => {
			const known = new Set(Object.keys(store.getState().modNamesList.titles));
			const wanted = slugs.filter((slug) => 
					SLUG.test(slug) &&
					!known.has(slug) &&
					!untitled.current.has(slug),
			);
			for (let i = 0; i < wanted.length; i += 100) {
				const chunk = wanted.slice(i, i + 100);
				try {
					const bySlug = new Map(
						(await getProjects(chunk)).map((project) => [
							project.slug.toLowerCase(),
							project.title,
						]),
					);
					const found = Object.fromEntries(
						chunk.flatMap((slug) => {
							const title = bySlug.get(slug.toLowerCase());
							return title ? [[slug, title]] : [];
						}),
					);
					for (const slug of chunk) {
						if (!bySlug.has(slug.toLowerCase())) untitled.current.add(slug);
					}
					const current = store.getState().modNamesList.titles;
					store.dispatch(setModTitles({ ...found, ...current }));
				} catch {
					return;
				}
			}
		};

		const check = async () => {
			const queue = findUnchecked(
				latest.current,
				mods,
				target,
				includeDependencies,
			);
			// A mod added back has a kept result but has lost its title.
			void loadTitles(mods);

			for (let i = 0; i < queue.length; i += BATCH_SIZE) {
				const batch = queue.slice(i, i + BATCH_SIZE);
				const result = await validateModSlugs(batch, undefined, {
					gameVersion,
					modLoader,
					includeDependencies,
				});
				// A newer check has taken over; a late answer must not overwrite it.
				if (stopped) return;
				save(({ statuses, groups }) => {
					const next = new Map(statuses);
					const mark = (names: string[], status: ModStatus) => {
						for (const name of names) next.set(statusKey(target, name), status);
					};
					mark(result.valid, "ready");
					mark(result.unavailable, "no-build");
					mark(result.invalid, "not-found");
					mark(result.errors, "offline");

					const isCovered = includeDependencies && !result.errors.length;
					return {
						statuses: next,
						groups: isCovered
							? [
									...groups,
									{
										target,
										mods: result.valid,
										projectIds: result.validIds,
										dependencies: result.dependencyProjects,
									},
								]
							: groups,
					};
				});
			}
		};
		const timer = setTimeout(() => {
			void check();
		}, DEBOUNCE_MS);

		return () => {
			stopped = true;
			clearTimeout(timer);
		};
	}, [
		store,
		canCheck,
		mods,
		modLoader,
		gameVersion,
		target,
		includeDependencies,
		attempt,
	]);

	const statuses = useMemo(
		() => mods.map((mod) => checked.statuses.get(statusKey(target, mod))),
		[mods, checked, target],
	);

	const dependencies = useMemo(() => {
		if (!includeDependencies) return [];
		const groups = currentGroups(checked.groups, target, new Set(mods));
		// By ID, because different projects can share a title.
		const added = new Map(
			groups
				.flatMap((group) => group.dependencies)
				.map(({ id, title }) => [id, title]),
		);
		for (const id of groups.flatMap((group) => group.projectIds)) {
			added.delete(id);
		}
		return [...added.values()];
	}, [includeDependencies, mods, checked, target]);

	return {
		statuses,
		dependencies,
		isChecking: canCheck && statuses.includes(undefined),
		retry: () => {
			const kept = [...latest.current.statuses].filter(
				([, status]) => status !== "offline",
			);
			latest.current = {
				...latest.current,
				statuses: new Map(kept),
			};
			setChecked(latest.current);
			setAttempt((n) => n + 1);
		},
	};
}
