import { cacheLife, cacheTag } from "next/cache"
import { useLocale, useTranslations } from "next-intl"
import { getTranslations } from "next-intl/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
	type AssetDetails as Details,
	fetchAssetDetails,
	type Performance,
} from "@/database/fetch_asset_details"
import type { Locale } from "@/i18n/locales"
import { getStockPagePath } from "@/lib/get_stock_path"
import { getFormatters } from "@/lib/util"
import { type Fact, FactGrid, toneOf } from "./facts"
import {
	countryName,
	DISTRIBUTION_KEYS,
	holdingName,
	knownKey,
	PROVIDER_KEYS,
	REPLICATION_KEYS,
	sectorName,
} from "./format"
import { type Share, ShareBars } from "./share_bars"
import { WorldMap } from "./world_map"

/**
 * Public and slow-changing (the updater refreshes it daily): cached per asset
 * for all users. Tagged like the prices, so a revalidation of the asset
 * refreshes both.
 */
async function getDetails(id: number) {
	"use cache"
	cacheLife("hours")
	cacheTag(`asset-${id}`)
	try {
		return { details: await fetchAssetDetails(id), error: null }
	} catch (e) {
		return { details: null, error: e instanceof Error ? e.message : String(e) }
	}
}

const SHOWN = 10

/** Facts, figures and charts below the price chart of the asset page. */
export async function AssetDetails({ id }: { id: number }) {
	const t = await getTranslations("asset.details")
	const { details, error } = await getDetails(id)
	if (error || !details) {
		return <p className="text-sm text-muted-foreground">{t("loadError")}</p>
	}
	return details.kind === "fund" ? (
		<FundDetails details={details} />
	) : (
		<StockDetails details={details} />
	)
}

type T = ReturnType<typeof useTranslations<"asset">>

function performanceFacts(p: Performance | null, t: T, locale: Locale): Fact[] {
	const { currencyFormat, fmtPercent, fmtSignedPercent } = getFormatters(locale)
	if (!p) return []
	return [
		{
			label: t("details.facts.cagr5y.label"),
			value: fmtSignedPercent(p.cagr_5y),
			tone: toneOf(p.cagr_5y),
			hint: t("details.facts.cagr5y.hint"),
		},
		{
			label: t("details.facts.cagr3y.label"),
			value: fmtSignedPercent(p.cagr_3y),
			tone: toneOf(p.cagr_3y),
			hint: t("details.facts.cagr3y.hint"),
		},
		{
			label: t("details.facts.return1y.label"),
			value: fmtSignedPercent(p.return_1y),
			tone: toneOf(p.return_1y),
			hint: t("details.facts.return1y.hint"),
		},
		{
			label: t("details.facts.volatility.label"),
			value: fmtPercent(p.volatility_1y),
			hint: t("details.facts.volatility.hint"),
		},
		{
			label: t("details.facts.maxDrawdown.label"),
			value: fmtPercent(p.max_drawdown_5y),
			tone: toneOf(p.max_drawdown_5y),
			hint: t("details.facts.maxDrawdown.hint"),
		},
		{
			label: t("details.facts.range52w.label"),
			value:
				p.low_52w != null && p.high_52w != null
					? `${currencyFormat.format(p.low_52w)} – ${currencyFormat.format(p.high_52w)}`
					: null,
			hint: t("details.facts.range52w.hint"),
		},
	]
}

function Section({
	title,
	children,
	footer,
}: {
	title: string
	children: React.ReactNode
	footer?: React.ReactNode
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-6">
				{children}
				{footer && <p className="text-xs text-muted-foreground">{footer}</p>}
			</CardContent>
		</Card>
	)
}

function FundDetails({
	details: { fund, holdings, countries, performance, provider },
}: {
	details: Extract<Details, { kind: "fund" }>
}) {
	const t = useTranslations("asset")
	const locale = useLocale() as Locale
	const { compactMoneyString, fmtDate, fmtInteger, fmtPercentPrecise } =
		getFormatters(locale)
	const other = t("countries.other")
	const distribution = fund.distribution
		? knownKey(DISTRIBUTION_KEYS, fund.distribution)
		: null
	const replication = fund.replication
		? knownKey(REPLICATION_KEYS, fund.replication)
		: null
	const facts: Fact[] = [
		{
			label: t("details.facts.ter.label"),
			value: fmtPercentPrecise(fund.ter),
			hint: t("details.facts.ter.hint"),
		},
		{
			label: t("details.facts.fundSize.label"),
			value: compactMoneyString(fund.fund_size, fund.currency),
			hint: t("details.facts.fundSize.hint"),
		},
		{ label: t("details.facts.issuer.label"), value: fund.issuer },
		{
			label: t("details.facts.holdingsCount.label"),
			value: fmtInteger(fund.holdings_count),
			hint: t("details.facts.holdingsCount.hint"),
		},
		{
			label: t("details.facts.index.label"),
			value: fund.index_name,
			hint: t("details.facts.index.hint"),
		},
		{
			label: t("details.facts.distribution.label"),
			value: distribution
				? t(`details.distribution.${distribution}`)
				: fund.distribution,
			hint:
				fund.distribution === "distributing"
					? t("details.facts.distributionHintDistributing.hint")
					: t("details.facts.distributionHintAccumulating.hint"),
		},
		{
			label: t("details.facts.replication.label"),
			value: replication
				? t(`details.replication.${replication}`)
				: fund.replication,
			hint: t("details.facts.replication.hint"),
		},
		{
			label: t("details.facts.inception.label"),
			value: fmtDate(fund.inception),
		},
		{
			label: t("details.facts.domicile.label"),
			value: countryName(fund.domicile, locale, other),
			hint: t("details.facts.domicile.hint"),
		},
		{ label: t("details.facts.isin.label"), value: fund.isin },
	]

	// view columns are typed nullable; name and weight are NOT NULL in the table
	const topHoldings: Share[] = holdings.slice(0, SHOWN).flatMap(h =>
		h.name == null || h.weight == null
			? []
			: [
					{
						key: String(h.position),
						label: holdingName(h.name),
						detail: sectorName(h.sector, t),
						weight: h.weight,
						// the stock's own page, when it is in the database
						href: h.asset_id != null ? getStockPagePath(h.asset_id) : null,
					},
				]
	)
	const named = countries.filter(c => c.country !== "ZZ")
	const shownCountries = named.slice(0, SHOWN)
	const rest = countries
		.filter(c => !shownCountries.includes(c))
		.reduce((sum, c) => sum + c.weight, 0)
	const countryShares: Share[] = [
		...shownCountries.map(c => ({
			key: c.country,
			label: countryName(c.country, locale, other) ?? c.country,
			weight: c.weight,
		})),
		...(rest > 0.0005
			? [{ key: "rest", label: other, weight: rest, muted: true }]
			: []),
	]

	const providerKey = provider ? knownKey(PROVIDER_KEYS, provider) : null
	const source = [
		provider
			? t("details.source.provider", {
					name: providerKey ? t(`details.providers.${providerKey}`) : provider,
				})
			: null,
		fund.details_as_of
			? t("details.source.asOf", {
					date: fmtDate(fund.details_as_of) ?? "",
				})
			: null,
		t("details.source.returnsNote"),
	]
		.filter(Boolean)
		.join(" · ")

	return (
		<div className="fq-country-scope flex flex-col gap-6">
			<Section title={t("details.sections.aboutEtf")} footer={source}>
				<FactGrid facts={facts} />
				<FactGrid facts={performanceFacts(performance, t, locale)} />
			</Section>
			{(topHoldings.length > 0 || countryShares.length > 0) && (
				<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
					{topHoldings.length > 0 && (
						<Section title={t("details.sections.topHoldings")}>
							<ShareBars
								label={t("details.shareLabels.holdings")}
								shares={topHoldings}
							/>
						</Section>
					)}
					{countryShares.length > 0 && (
						<Section title={t("details.sections.countries")}>
							<ShareBars
								label={t("details.shareLabels.countries")}
								shares={countryShares}
								linkCountries
							/>
						</Section>
					)}
				</div>
			)}
			{named.length > 1 && (
				<Section title={t("details.sections.worldMap")}>
					<WorldMap weights={countries} />
				</Section>
			)}
		</div>
	)
}

function StockDetails({
	details: { details: d, performance },
}: {
	details: Extract<Details, { kind: "stock" }>
}) {
	const t = useTranslations("asset")
	const locale = useLocale() as Locale
	const {
		compactMoneyString,
		fmtDate,
		fmtDecimal,
		fmtDecimal2,
		fmtInteger,
		fmtPercent,
		fmtSignedPercent,
	} = getFormatters(locale)
	const profile: Fact[] = d
		? [
				{
					label: t("details.facts.sector.label"),
					value: sectorName(d.sector, t),
				},
				{ label: t("details.facts.industry.label"), value: d.industry },
				{
					label: t("details.facts.country.label"),
					value: countryName(d.country, locale, t("countries.other")),
				},
				{
					label: t("details.facts.employees.label"),
					value: fmtInteger(d.employees),
				},
				{
					label: t("details.facts.website.label"),
					value: d.website ? (
						<a
							href={d.website}
							target="_blank"
							rel="noopener noreferrer"
							className="underline underline-offset-2 text-base font-medium"
						>
							{d.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
						</a>
					) : null,
				},
			]
		: []
	const figures: Fact[] = d
		? [
				{
					label: t("details.facts.marketCap.label"),
					value: compactMoneyString(d.market_cap, d.currency),
					hint: t("details.facts.marketCap.hint"),
				},
				{
					label: t("details.facts.pe.label"),
					value: fmtDecimal(d.pe_ratio),
					hint: t("details.facts.pe.hint"),
				},
				{
					label: t("details.facts.pb.label"),
					value: fmtDecimal(d.price_to_book),
					hint: t("details.facts.pb.hint"),
				},
				{
					label: t("details.facts.dividendYield.label"),
					value: fmtPercent(d.dividend_yield),
					hint: t("details.facts.dividendYield.hint"),
				},
				{
					label: t("details.facts.payoutRatio.label"),
					value: fmtPercent(d.payout_ratio),
					hint: t("details.facts.payoutRatio.hint"),
				},
				{
					label: t("details.facts.revenue.label"),
					value: compactMoneyString(d.revenue, d.revenue_currency),
					hint: t("details.facts.revenue.hint"),
				},
				{
					label: t("details.facts.profitMargin.label"),
					value: fmtPercent(d.profit_margin),
					tone: toneOf(d.profit_margin),
					hint: t("details.facts.profitMargin.hint"),
				},
				{
					label: t("details.facts.revenueGrowth.label"),
					value: fmtSignedPercent(d.revenue_growth),
					tone: toneOf(d.revenue_growth),
					hint: t("details.facts.revenueGrowth.hint"),
				},
				{
					label: t("details.facts.beta.label"),
					value: fmtDecimal2(d.beta),
					hint: t("details.facts.beta.hint"),
				},
			]
		: []
	const perf = performanceFacts(performance, t, locale)
	if (profile.length === 0 && perf.length === 0) return null

	const source = [
		d ? t("details.source.company") : null,
		d?.updated_at
			? t("details.source.asOf", { date: fmtDate(d.updated_at) ?? "" })
			: null,
		t("details.source.returnsNote"),
	]
		.filter(Boolean)
		.join(" · ")

	return (
		<Section title={t("details.sections.aboutCompany")} footer={source}>
			<FactGrid facts={profile} />
			<FactGrid facts={figures} />
			<FactGrid facts={perf} />
		</Section>
	)
}

export function AssetDetailsSkeleton() {
	return (
		<div className="flex flex-col gap-6">
			<Skeleton className="h-72 w-full" />
			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				<Skeleton className="h-96 w-full" />
				<Skeleton className="h-96 w-full" />
			</div>
		</div>
	)
}
