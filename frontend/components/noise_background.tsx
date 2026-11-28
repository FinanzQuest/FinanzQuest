import { cn } from "@/lib/utils"

// film grain: fractal noise as an inline SVG, tiled (no binary asset)
const grain = `url("data:image/svg+xml,${encodeURIComponent(
	"<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -0.2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"
)}")`

// diagonal beam from the upper right fanning out to the lower left, fading to black
const beam = [
	"radial-gradient(ellipse 70% 55% at 100% 0%, color-mix(in oklab, var(--glow) 55%, transparent), transparent 70%)",
	"linear-gradient(225deg, color-mix(in oklab, var(--glow) 32%, transparent) 0%, color-mix(in oklab, var(--glow) 12%, transparent) 30%, transparent 62%)",
	"radial-gradient(ellipse 120% 60% at 85% 10%, color-mix(in oklab, var(--glow) 14%, transparent), transparent 75%)",
].join(", ")

/**
 * Static "noisy gradient" backdrop. Place inside a `relative` parent that does
 * not scroll itself; the content goes in a sibling with `relative`.
 */
export function NoiseBackground({
	className,
	dim = false,
}: {
	className?: string
	/** weaker beam for content-heavy pages */
	dim?: boolean
}) {
	return (
		<div
			aria-hidden
			className={cn(
				"pointer-events-none absolute inset-0 overflow-hidden bg-background",
				className
			)}
		>
			<div
				className={cn("absolute inset-0", dim && "opacity-60")}
				style={{ backgroundImage: beam }}
			/>
			<div
				className="absolute inset-0 opacity-[0.22] mix-blend-overlay"
				style={{ backgroundImage: grain, backgroundSize: "220px 220px" }}
			/>
		</div>
	)
}
