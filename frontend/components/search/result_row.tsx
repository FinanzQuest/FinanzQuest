import Link from "next/link"
import { getLocale, getTranslations } from "next-intl/server"
import { countryName, sectorName } from "@/components/asset_details/format"
import URLIcon from "@/components/icon"
import { Badge } from "@/components/ui/badge"
import type { SearchHit } from "@/database/find_assets"
import type { Locale } from "@/i18n/locales"
import { getStockPagePath } from "@/lib/get_stock_path"
import { getIconURL } from "@/lib/icon_url"
import { type Formatters, getFormatters } from "@/lib/util"
import { cn } from "@/lib/utils"
import { Sparkline } from "./sparkline"

function Change({
	value,
	label,
	fmtSignedPercent,
}: {
	value: number | null
	label: string
	fmtSignedPercent: Formatters["fmtSignedPercent"]
}) {
	const text = fmtSignedPercent(value)
	return (
		<div className="flex flex-col items-end">
			<span
				className={cn(
					"tabular-nums font-medium",
					value == null
						? "text-muted-foreground"
						: value >= 0
							? "text-win"
							: "text-loss"
				)}
			>
				{text ?? "–"}
			</span>
			<span className="text-xs text-muted-foreground">{label}</span>
		</div>
	)
}

/** The figure that matters most for the asset type. */
function keyFigure(
	hit: SearchHit,
	marketCapLabel: string,
	{ compactMoneyString, fmtPercentPrecise }: Formatters
): { label: string; value: string } | null {
	if (hit.asset_type === "fund") {
		const ter = fmtPercentPrecise(hit.ter)
		return ter ? { label: "TER", value: ter } : null
	}
	const cap = compactMoneyString(hit.market_cap, hit.currency)
	return cap ? { label: marketCapLabel, value: cap } : null
}

/** One search result: identity, context, sparkline (3 months), returns. */
export async function ResultRow({ hit }: { hit: SearchHit }) {
	const [t, tAsset, locale] = await Promise.all([
		getTranslations("trade.resultRow"),
		getTranslations("asset"),
		getLocale() as Promise<Locale>,
	])
	const formatters = getFormatters(locale)
	const { currencyFormat, fmtSignedPercent } = formatters
	const icon = getIconURL(hit.symbol, hit.asset_type, 64)
	const context = [
		hit.asset_type === "fund" ? hit.issuer : sectorName(hit.sector, tAsset),
		hit.asset_type === "fund"
			? hit.index_name
			: countryName(hit.country, locale, tAsset("countries.other")),
	].filter(Boolean)
	const figure = keyFigure(hit, t("marketCap"), formatters)
	return (
		<Link
			href={getStockPagePath(hit.id)}
			className="grid grid-cols-[auto_1fr_auto_auto] md:grid-cols-[auto_1fr_6rem_6rem_5rem_5rem_6rem] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted/50 focus-visible:bg-muted/50 outline-none transition-colors"
		>
			<URLIcon
				iconURL={icon}
				size={64}
				fallback={hit.symbol}
				className="size-10 rounded-lg bg-muted object-contain"
			/>
			<div className="flex flex-col min-w-0">
				<div className="flex flex-row items-center gap-2 min-w-0">
					<span className="font-semibold truncate">{hit.name}</span>
					<Badge variant="outline" className="shrink-0 hidden sm:inline-flex">
						{tAsset(`types.${hit.asset_type}`)}
					</Badge>
				</div>
				<span className="text-sm text-muted-foreground truncate">
					{hit.symbol}
					{context.length > 0 && ` · ${context.join(" · ")}`}
				</span>
			</div>
			<Sparkline
				values={hit.sparkline}
				label={t("priceHistory", {
					change: fmtSignedPercent(hit.return_3m) ?? t("unknown"),
				})}
				className="w-12 md:w-24 justify-self-end"
			/>
			<span className="text-right tabular-nums font-semibold">
				{hit.last_close != null ? currencyFormat.format(hit.last_close) : "–"}
			</span>
			<div className="hidden md:block">
				<Change
					value={hit.return_3m}
					label={t("months3")}
					fmtSignedPercent={fmtSignedPercent}
				/>
			</div>
			<div className="hidden md:block">
				<Change
					value={hit.return_1y}
					label={t("year1")}
					fmtSignedPercent={fmtSignedPercent}
				/>
			</div>
			<div className="hidden md:flex flex-col items-end">
				<span className="tabular-nums font-medium">{figure?.value ?? "–"}</span>
				<span className="text-xs text-muted-foreground">
					{figure?.label ?? ""}
				</span>
			</div>
		</Link>
	)
}
