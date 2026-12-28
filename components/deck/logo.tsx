// Six by eight dots a letter, with strokes two dots thick.
const LETTERS: Record<string, string[]> = {
	R: ["#####.", "######", "##..##", "##..##", "######", "#####.", "##.##.", "##..##"],
	I: ["##", "##", "##", "##", "##", "##", "##", "##"],
	N: ["##..##", "###.##", "###.##", "######", "######", "##.###", "##.###", "##..##"],
	T: ["######", "######", "..##..", "..##..", "..##..", "..##..", "..##..", "..##.."],
	H: ["##..##", "##..##", "##..##", "######", "######", "##..##", "##..##", "##..##"],
	L: ["##....", "##....", "##....", "##....", "##....", "##....", "######", "######"],
	O: [".####.", "######", "##..##", "##..##", "##..##", "##..##", "######", ".####."],
	A: [".####.", "######", "##..##", "##..##", "######", "######", "##..##", "##..##"],
	D: ["#####.", "######", "##..##", "##..##", "##..##", "##..##", "######", "#####."],
	E: ["######", "######", "##....", "#####.", "#####.", "##....", "######", "######"],
};

const PITCH = 2;
const ROWS = 8;

function layOut(word: string) {
	const dots: { x: number; y: number }[] = [];
	let left = 0;
	for (const letter of word) {
		const rows = LETTERS[letter];
		rows.forEach((row, y) => {
			[...row].forEach((dot, x) => {
				if (dot === "#") dots.push({ x: left + x, y });
			});
		});
		left += rows[0].length + 1;
	}
	return { dots, columns: left - 1 };
}

const { dots, columns } = layOut("RINTHLOADER");
const width = columns * PITCH;
const height = ROWS * PITCH;
// The foot of the last letter is the one lit in the accent color.
const accent = { x: columns - 1, y: ROWS - 1 };
const white = dots.filter((dot) => dot.x !== accent.x || dot.y !== accent.y);
const lit = new Set(dots.map(({ x, y }) => `${x},${y}`));
// Where four dots meet. Left black, these gaps would dull the strokes to grey.
const gaps = dots.filter(({ x, y }) =>
	[`${x + 1},${y}`, `${x},${y + 1}`, `${x + 1},${y + 1}`].every((dot) =>
		lit.has(dot),
	),
);

// A zero-length line with round caps is a dot.
const asRound = ({ x, y }: { x: number; y: number }) =>
	`M${(x + 0.5) * PITCH} ${(y + 0.5) * PITCH}h0`;
const asSquare = ({ x, y }: { x: number; y: number }) =>
	`M${x * PITCH} ${y * PITCH}h${PITCH}v${PITCH}h-${PITCH}z`;

/**
 * The name in the lettering of a hardware LED matrix. A dot is two pixels wide,
 * too few to be round on a standard screen, so those get solid pixels instead
 * of a grey blur.
 */
export function Logo() {
	return (
		<svg
			role="img"
			aria-label="Rinthloader"
			viewBox={`0 0 ${width} ${height}`}
			width={width}
			height={height}
			className="block"
		>
			<g
				shapeRendering="crispEdges"
				className="[@media(min-resolution:1.5dppx)]:hidden"
			>
				<path d={white.map(asSquare).join("")} fill="#f5f5f5" />
				<path d={asSquare(accent)} className="fill-accent" />
			</g>
			<g
				strokeWidth={PITCH}
				strokeLinecap="round"
				className="hidden [@media(min-resolution:1.5dppx)]:inline"
			>
				<path
					d={gaps.map(({ x, y }) => asRound({ x: x + 0.5, y: y + 0.5 })).join("")}
					stroke="#f5f5f5"
					opacity={0.55}
				/>
				<path d={white.map(asRound).join("")} stroke="#f5f5f5" />
				<path d={asRound(accent)} className="stroke-accent" />
			</g>
		</svg>
	);
}
