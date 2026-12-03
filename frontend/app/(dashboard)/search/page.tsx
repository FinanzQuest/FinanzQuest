import { cacheLife, cacheTag } from "next/cache"
import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { PageShell } from "@/components/page_shell"
import { ResultRow } from "@/components/search/result_row"
import { Button } from "@/components/ui/button"
import { fetchFacets, findAssets } from "@/database/find_assets"
import {
	PAGE_SIZE,
	parseSearchParams,
	type SearchFilter,
	toQueryString,
} from "@/lib/search_params"
import { createPublicClient } from "@/utils/supabase/public"
import { SearchFilters } from "./filters"
import { ResultsSkeleton } from "./loading"

export async function generateMetadata() {
	const t = await getTranslations("trade.search")
	return { title: t("metaTitle") }
}

/** Filter options change when the updater adds data: cached for hours. */
async function getFacets() {
	"use cache"
	cacheLife("hours")
	cacheTag("asset-facets")
	return fetchFacets(createPublicClient())
}

/** Public results, shared by everyone searching the same thing. */
async function getResults(query: string) {
	"use cache"
	cacheLife("minutes")
	cacheTag("asset-search")
	const filter = parseSearchParams(
		Object.fromEntries(new URLSearchParams(query))
	)
	return findAssets(
		createPublicClient(),
		filter,
		PAGE_SIZE,
		(filter.page - 1) * PAGE_SIZE
	)
}

export default async function Page(props: {
	searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
	const filter = parseSearchParams(await props.searchParams)
	const t = await getTranslations("trade.search")
	const { facets } = await getFacets()
	const query = toQueryString(filter)
	return (
		<PageShell className="gap-6">
			<h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
			<SearchFilters filter={filter} facets={facets} />
			<Suspense key={query} fallback={<ResultsSkeleton />}>
				<Results filter={filter} query={query} />
			</Suspense>
		</PageShell>
	)
}

async function Results({
	filter,
	query,
}: {
	filter: SearchFilter
	query: string
}) {
	const t = await getTranslations("trade.search")
	const { hits, total, error } = await getResults(query)
	if (error) {
		return (
			<p className="text-sm text-muted-foreground">
				{t("unavailable", { error })}
			</p>
		)
	}
	if (hits.length === 0) {
		return (
			<p className="text-sm text-muted-foreground py-10 text-center">
				{t("empty")}
			</p>
		)
	}
	const from = (filter.page - 1) * PAGE_SIZE + 1
	const to = from + hits.length - 1
	const pageHref = (page: number) => {
		const qs = toQueryString({ ...filter, page })
		return qs ? `/search?${qs}` : "/search"
	}
	return (
		<section className="flex flex-col gap-3" aria-label={t("resultsLabel")}>
			<p className="text-sm text-muted-foreground tabular-nums">
				{t("range", { from, to, total })}
			</p>
			<ul className="flex flex-col rounded-2xl border divide-y divide-border/60 overflow-hidden">
				{hits.map(hit => (
					<li key={hit.id}>
						<ResultRow hit={hit} />
					</li>
				))}
			</ul>
			{total > PAGE_SIZE && (
				<nav
					className="flex flex-row justify-between items-center"
					aria-label={t("pagination")}
				>
					<Button
						variant="outline"
						size="sm"
						disabled={filter.page <= 1}
						nativeButton={filter.page <= 1}
						render={
							filter.page > 1 ? (
								<Link href={pageHref(filter.page - 1)} />
							) : undefined
						}
					>
						{t("previous")}
					</Button>
					<span className="text-sm text-muted-foreground tabular-nums">
						{t("page", {
							page: filter.page,
							pages: Math.ceil(total / PAGE_SIZE),
						})}
					</span>
					<Button
						variant="outline"
						size="sm"
						disabled={to >= total}
						nativeButton={to >= total}
						render={
							to < total ? <Link href={pageHref(filter.page + 1)} /> : undefined
						}
					>
						{t("next")}
					</Button>
				</nav>
			)}
		</section>
	)
}
