"use client";

import {
	useEffect,
	useId,
	useRef,
	useState,
	type CSSProperties,
	type KeyboardEvent,
	type PointerEvent,
	type Ref,
} from "react";
import { cn } from "@/lib/utils";

/** Fifteen clicks to a full turn. */
const DETENT = 24;
/** Vertical travel per click, for dragging up and down. */
const PIXELS_PER_DETENT = 14;
const DRAG_THRESHOLD = 6;
/** One click of a mouse wheel is far more than this, one trackpad event less. */
const WHEEL_PER_DETENT = 30;
const WHEEL_INTERVAL_MS = 30;
const PAGE = 5;

type Point = { x: number; y: number };
type Drag = {
	/** The finger or mouse doing the turning; others are ignored. */
	pointerId: number;
	last: Point;
	/** Direction the drag set off in, to tell a straight pull from a turn. */
	heading: number | null;
	isCircular: boolean;
	/** Clicks the drag is worth read as a turn, whichever way it is being read. */
	turned: number;
	/** Travel so far and the part of it already turned into steps, in clicks. */
	travel: number;
	spent: number;
};

const degrees = (dx: number, dy: number) => (Math.atan2(dy, dx) * 180) / Math.PI;
/** The shorter way round between two angles, from -180 to 180. */
const between = (from: number, to: number) => ((to - from + 540) % 360) - 180;

/**
 * An endless push encoder: turn it to step, press it to open the full list.
 * Clockwise, up and right all mean newer.
 */
export function Knob({
	ref,
	label,
	valueText,
	position,
	count,
	onTurn,
	onPress,
}: {
	ref?: Ref<HTMLDivElement>;
	label: string;
	valueText: string;
	/** Steps from the oldest value. */
	position: number;
	count: number;
	/** Moves by some steps; returns false when already at the end. */
	onTurn: (steps: number) => boolean;
	onPress: (isTouch: boolean) => void;
}) {
	const [angle, setAngle] = useState(0);
	const [nudge, setNudge] = useState(0);
	const [isHeld, setIsHeld] = useState(false);
	const drag = useRef<Drag | null>(null);
	const hasDragged = useRef(false);
	const pointerType = useRef("mouse");
	const knob = useRef<HTMLDivElement | null>(null);
	const hintId = useId();
	const isDisabled = count === 0;

	const turn = (steps: number) => {
		if (isDisabled || !steps) return;
		if (onTurn(steps)) setAngle((current) => current + (steps * DETENT) % 360);
		// At either end the knob gives a little and springs back.
		else setNudge(Math.sign(steps) * 7);
	};

	useEffect(() => {
		if (!nudge) return;
		const timer = setTimeout(() => {
			setNudge(0);
		}, 80);
		return () => {
			clearTimeout(timer);
		};
	}, [nudge]);

	const latestTurn = useRef(turn);
	useEffect(() => {
		latestTurn.current = turn;
	});

	// React listens for wheel passively, which would let the page scroll along.
	useEffect(() => {
		const element = knob.current;
		if (!element) return;
		let travel = 0;
		let lastStep = 0;
		const onWheel = (event: WheelEvent) => {
			if (event.ctrlKey || !event.deltaY) return;
			event.preventDefault();
			const pixels = event.deltaMode ? event.deltaY * 33 : event.deltaY;
			if (Math.sign(pixels) !== Math.sign(travel)) travel = 0;
			travel += pixels;
			if (
				Math.abs(travel) < WHEEL_PER_DETENT ||
				event.timeStamp - lastStep < WHEEL_INTERVAL_MS
			) {
				return;
			}
			latestTurn.current(-Math.sign(travel));
			travel = 0;
			lastStep = event.timeStamp;
		};
		element.addEventListener("wheel", onWheel, { passive: false });
		return () => {
			element.removeEventListener("wheel", onWheel);
		};
	}, []);

	const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
		pointerType.current = event.pointerType;
		if (isDisabled || event.button !== 0 || !event.isPrimary) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		drag.current = {
			pointerId: event.pointerId,
			last: { x: event.clientX, y: event.clientY },
			heading: null,
			isCircular: false,
			turned: 0,
			travel: 0,
			spent: 0,
		};
		hasDragged.current = false;
		setIsHeld(true);
	};

	const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const state = drag.current;
		if (state?.pointerId !== event.pointerId) return;
		const point = { x: event.clientX, y: event.clientY };
		const dx = point.x - state.last.x;
		const dy = point.y - state.last.y;
		// Work in short strides, so jitter can't pass for a change of direction.
		if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
		hasDragged.current = true;

		const box = event.currentTarget.getBoundingClientRect();
		const from = {
			x: state.last.x - (box.left + box.width / 2),
			y: state.last.y - (box.top + box.height / 2),
		};
		const to = { x: from.x + dx, y: from.y + dy };
		const radius = Math.hypot(from.x, from.y) / (box.width / 2);
		const heading = degrees(dx, dy);
		const bend = state.heading === null ? 0 : Math.abs(between(state.heading, heading));

		// Setting off sideways along the rim, or curving around it, is a turn.
		// A straight pull up or down stays linear, and so does reversing it.
		const isSideways = state.heading === null && Math.abs(dx) > Math.abs(dy);
		const isCurving = bend > 35 && bend < 120 && Math.abs(state.turned) > 2;
		if (radius > 0.4 && radius < 1.8 && (isSideways || isCurving)) {
			state.isCircular = true;
		}
		state.turned += between(degrees(from.x, from.y), degrees(to.x, to.y)) / DETENT;
		state.heading ??= heading;
		state.last = point;

		// Once it reads as a turn, the whole sweep counts, not just what follows.
		state.travel = state.isCircular
			? state.turned
			: state.travel - dy / PIXELS_PER_DETENT;
		const steps = Math.trunc(state.travel - state.spent);
		state.spent += steps;
		turn(steps);
	};

	const release = (event: PointerEvent<HTMLDivElement>) => {
		if (drag.current?.pointerId !== event.pointerId) return;
		drag.current = null;
		setIsHeld(false);
	};

	const onKeyDown = (event: KeyboardEvent) => {
		const steps: Record<string, number> = {
			ArrowUp: 1,
			ArrowRight: 1,
			ArrowDown: -1,
			ArrowLeft: -1,
			PageUp: PAGE,
			PageDown: -PAGE,
			End: count,
			Home: -count,
		};
		if (event.key in steps) {
			event.preventDefault();
			turn(steps[event.key]);
		} else if (event.key === "Enter" || event.key === " ") {
			event.preventDefault();
			if (!isDisabled) onPress(false);
		}
	};

	return (
		<div
			ref={(element) => {
				knob.current = element;
				if (typeof ref === "function") ref(element);
				else if (ref) ref.current = element;
			}}
			role="slider"
			tabIndex={isDisabled ? -1 : 0}
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={Math.max(count - 1, 0)}
			aria-valuenow={Math.max(position, 0)}
			aria-valuetext={valueText}
			aria-disabled={isDisabled}
			aria-describedby={hintId}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={release}
			onPointerCancel={release}
			onLostPointerCapture={release}
			onClick={() => {
				if (isDisabled || hasDragged.current) return;
				onPress(pointerType.current === "touch");
			}}
			onKeyDown={onKeyDown}
			data-held={isHeld ? "" : undefined}
			style={{ "--turn": `${angle + nudge}deg` } as CSSProperties}
			className={cn(
				"knob relative aspect-square h-[83px] shrink-0 deck:h-[var(--key-h)]",
				isDisabled ? "cursor-default" : "cursor-grab active:cursor-grabbing",
			)}
		>
			<span id={hintId} className="sr-only">
				Press Enter for the full list
			</span>
			<span aria-hidden="true" className="knob-grip absolute inset-0" />
			<span aria-hidden="true" className="knob-face absolute inset-[9%]" />
			<span aria-hidden="true" className="knob-turn absolute inset-0">
				<span
					className={cn(
						"absolute top-[13%] left-1/2 h-[23%] w-1 -translate-x-1/2 rounded-full deck:w-[5px]",
						isDisabled ? "bg-edge" : "bg-white",
					)}
				/>
			</span>
		</div>
	);
}
