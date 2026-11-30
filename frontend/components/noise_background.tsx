import { cn } from "@/lib/utils"

// film grain: fractal noise as an inline SVG, tiled (no binary asset)
const grain = `url("data:image/svg+xml,${encodeURIComponent(
	"<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -0.2'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>"
)}")`

// every stop is an offset (in deg) from the beam direction --beam;
// negative = below the beam, positive = above
const at = (offset: number) => `${180 + offset}deg`

const core = "color-mix(in oklab, white 40%, var(--glow))"
const dimGlow = "color-mix(in oklab, var(--glow) 45%, transparent)"
const blueEdge = "oklch(0.42 0.1 235 / 0.35)"

// --beam: direction of the main beam (0deg = up, clockwise); --ray-x/--ray-y: where the rays start
const rays = `conic-gradient(from calc(var(--beam) - 180deg) at var(--ray-x) var(--ray-y) in oklab,
	transparent 0deg ${at(-42)},
	${blueEdge} ${at(-36)},
	${dimGlow} ${at(-28)},
	${dimGlow} ${at(-20)},
	transparent ${at(-14)} ${at(-12)},
	var(--glow) ${at(-7)},
	${core} ${at(0)},
	var(--glow) ${at(7)},
	${blueEdge} ${at(14)},
	transparent ${at(20)} 360deg)`

// fades the rays out along their length
const fade =
	"radial-gradient(ellipse 110% 130% at 100% 0%, #000 25%, rgb(0 0 0 / 0.6) 60%, transparent 95%)"

export function NoiseBackground({
	className,
	dim = false,
}: {
	className?: string
	/** weaker glow for content-heavy pages */
	dim?: boolean
}) {
	return (
		<div
			aria-hidden
			className={cn(
				"pointer-events-none absolute inset-0 isolate overflow-hidden bg-black",
				// landscape: flat beam from the top right; portrait: steeper, so it runs down the screen
				"[--beam:240deg] [--ray-x:108%] [--ray-y:-12%]",
				"portrait:[--beam:212deg] portrait:[--ray-x:115%] portrait:[--ray-y:-6%]",
				className
			)}
		>
			<div
				className={cn(
					"absolute -inset-[10%] blur-[24px] sm:blur-[40px]",
					dim && "opacity-50"
				)}
				style={{
					backgroundImage: rays,
					maskImage: fade,
					WebkitMaskImage: fade,
				}}
			/>
			<div
				className="absolute inset-0 opacity-[0.35] mix-blend-overlay"
				style={{ backgroundImage: grain, backgroundSize: "220px 220px" }}
			/>
		</div>
	)
}
