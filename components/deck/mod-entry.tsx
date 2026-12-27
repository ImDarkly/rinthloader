"use client";

import { useState, type ClipboardEvent, type FormEvent, type Ref } from "react";
import { RiAddLine } from "@remixicon/react";

const splitNames = (text: string) => text.split(/[\n\r,]+/);

export function ModEntry({
	ref,
	onAdd,
}: {
	ref: Ref<HTMLInputElement>;
	onAdd: (names: string[]) => void;
}) {
	const [text, setText] = useState("");

	const submit = (event: FormEvent) => {
		event.preventDefault();
		if (!text.trim()) return;
		onAdd(splitNames(text));
		setText("");
	};

	// A single-line field would join pasted lines, so a pasted list goes straight in.
	const paste = (event: ClipboardEvent<HTMLInputElement>) => {
		const pasted = event.clipboardData.getData("text");
		if (!/[\n\r]/.test(pasted.trim())) return;
		event.preventDefault();
		onAdd(splitNames(pasted));
	};

	return (
		<form onSubmit={submit} className="flex h-full min-w-0 flex-1 items-center">
			<input
				ref={ref}
				value={text}
				onChange={(event) => setText(event.target.value)}
				onPaste={paste}
				placeholder="Type or paste mods"
				aria-label="Add mods"
				autoComplete="off"
				autoCapitalize="none"
				autoCorrect="off"
				spellCheck={false}
				enterKeyHint="done"
				className="h-full min-w-0 flex-1 bg-transparent text-base text-ink caret-accent outline-none placeholder:text-ink-mute"
			/>
			{text.trim() && (
				<button
					type="submit"
					aria-label="Add"
					className="grid size-11 shrink-0 place-items-center rounded-[7px] text-ink -outline-offset-4"
				>
					<RiAddLine className="size-5" />
				</button>
			)}
		</form>
	);
}
