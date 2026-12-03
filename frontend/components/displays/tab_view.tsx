"use client"
import { ArrowDownAZ, Euro, Layers3, SortAsc, SortDesc } from "lucide-react"
import { useTranslations } from "next-intl"
import type React from "react"
import { useMemo, useState } from "react"
import type { AssetType, PositionSummary } from "@/database/custom_types"
import { SearchBarPopOut } from "../search_bar"
import { Button } from "../ui/button"
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "../ui/empty"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "../ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs"
import PositionList from "./position_list"

interface returnT {
	interval: 1 | 5 | 30
	order: SortMode
	descending: boolean
}
function ToolBar(props: {
	value: returnT
	onValueChange?: (value: returnT) => void
}) {
	const t = useTranslations("nav.tabView.sort")
	// const intervals = {
	// 	1: "1d",
	// 	5: "1w",
	// 	30: "1m",
	// }
	const orders = [
		{
			type: "profit",
			display: t("performance"),
			icon: <Euro />,
		},
		{
			type: "alphabetical",
			display: t("name"),
			icon: <ArrowDownAZ />,
		},
	]

	return (
		<>
			<SortSelector
				orders={orders}
				onValueChange={(value, descending) => {
					props.onValueChange?.({
						order: value as SortMode,
						descending,
						interval: props.value.interval,
					})
				}}
				value={props.value.order}
				descending={props.value.descending}
			/>
			{
				// <Separator orientation="vertical" className="h-[1lh] self-center" />
				// <IntervalSelector
				// 	intervals={intervals}
				// 	value={props.value.interval}
				// 	onValueChange={value => {
				// 		interval = value
				// 		if (props.onValueChange) {
				// 			props.onValueChange({
				// 				order: order as SortMode,
				// 				descending,
				// 				interval,
				// 			})
				// 		}
				// 	}
				// }
				// />
			}
		</>
	)
}
type SortMode = "profit" | "alphabetical"

function sortProcessedPositions(
	positions: PositionSummary[],
	mode: SortMode,
	descending: boolean
) {
	const sort_funcs: Record<
		SortMode,
		(a: PositionSummary, b: PositionSummary) => number
	> = {
		profit: (a, b) => {
			const profitDiff = (a.total_profit ?? 0) - (b.total_profit ?? 0)
			return descending ? -profitDiff : profitDiff
		},
		alphabetical: (a, b) =>
			(descending ? -1 : 1) * (a.symbol ?? "").localeCompare(b.symbol ?? ""),
	}

	// copy: sorting in place would mutate the positions prop
	return [...positions].sort(sort_funcs[mode] ?? sort_funcs.profit)
}

type AssetTypeWithOther = AssetType | "other"

function sortByType(positions: PositionSummary[]) {
	const sortedStocks: Partial<Record<AssetTypeWithOther, PositionSummary[]>> =
		{}
	const counts: Map<AssetTypeWithOther, number> = new Map()

	for (const position of positions) {
		const asset_type = position.asset_type ?? "other"
		if (!sortedStocks[asset_type]) {
			sortedStocks[asset_type] = []
		}
		;(sortedStocks[asset_type] as PositionSummary[]).push(position)
		counts.set(asset_type, (counts.get(asset_type) ?? 0) + 1)
	}

	return { sortedStocks, counts }
}

export default function PositionTabView({
	positions_raw,
}: {
	positions_raw: PositionSummary[]
}) {
	const t = useTranslations("nav.tabView")
	const tAsset = useTranslations("asset")
	const [modes, setModes] = useState<returnT>({
		descending: true,
		interval: 1,
		order: "profit",
	})

	const positions = useMemo(
		() => sortProcessedPositions(positions_raw, modes.order, modes.descending),
		[positions_raw, modes.order, modes.descending]
	)
	const displays: Map<AssetType | "other", string> = new Map([
		["stock", tAsset("typeGroups.stock")],
		["fund", tAsset("typeGroups.fund")],
		["bond", tAsset("typeGroups.bond")],
		["crypto", tAsset("typeGroups.crypto")],
		["commodity", tAsset("typeGroups.commodity")],
		["other", tAsset("typeGroups.other")],
	])

	const { sortedStocks, counts } = useMemo(
		() => sortByType(positions),
		[positions]
	)

	const types = Object.keys(sortedStocks)

	return (
		<Tabs defaultValue="all" className="rounded">
			<div className="flex flex-row flex-wrap items-center gap-3 w-full">
				<div className="border rounded-full p-1.5 bg-muted/50 max-w-full overflow-x-auto">
					<TabsList className="p-0 bg-transparent">
						<TabsTrigger className="h-full" value="all">
							{t("all", { count: Object.values(sortedStocks).flat().length })}
						</TabsTrigger>
						{types.map(asset_type => {
							const count = counts.get(asset_type as AssetTypeWithOther) ?? 0
							const name =
								displays.get(asset_type as AssetTypeWithOther) ?? asset_type
							return (
								<TabsTrigger
									className="h-full"
									key={asset_type}
									value={asset_type}
								>
									{t("tab", { name, count })}
								</TabsTrigger>
							)
						})}
					</TabsList>
				</div>
				<div className="grow" />

				<div className="border rounded-full p-1.5 bg-muted/50">
					<ToolBar value={modes} onValueChange={setModes} />
				</div>
			</div>
			<TabsContent value="all">
				<PositionList positions={Object.values(sortedStocks).flat()} />
			</TabsContent>
			{Object.entries(sortedStocks).map(([stockType, positions]) => {
				return (
					<TabsContent key={stockType} value={stockType}>
						<PositionList positions={positions} />
					</TabsContent>
				)
			})}
		</Tabs>
	)
}

export function PositionsEmpty() {
	const t = useTranslations("nav.tabView.empty")
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<Layers3 />
				</EmptyMedia>
				<EmptyTitle>{t("title")}</EmptyTitle>
				<EmptyDescription>
					{t("description")}
				</EmptyDescription>
			</EmptyHeader>
			<EmptyContent>
				<SearchBarPopOut
					triggerRender={props => (
						<Button {...props}>{t("cta")}</Button>
					)}
					doRedirect
				/>
			</EmptyContent>
		</Empty>
	)
}

function SortSelector(props: {
	orders: {
		type: string
		display: string
		icon: React.ReactNode
	}[]
	onValueChange?: (value: string, descending: boolean) => void
	value?: string
	descending?: boolean
}) {
	const t = useTranslations("nav.tabView.sort")
	// controlled: always report the current props plus the one changed value
	const descending = props.descending ?? false
	return (
		<div className="flex flex-row gap-1 items-center">
			<Select
				items={Object.fromEntries(props.orders.map(o => [o.type, o.display]))}
				onValueChange={value => {
					if (value === null) return
					props.onValueChange?.(value, descending)
				}}
				value={props.value}
			>
				<SelectTrigger
					className="w-fit bg-background h-8 rounded-full"
					aria-label={t("sortBy")}
				>
					<SelectValue placeholder={t("placeholder")} />
				</SelectTrigger>
				<SelectContent sideOffset={10}>
					{props.orders.map(order => (
						<SelectItem value={order.type} key={order.type}>
							<div className="flex flex-row gap-3 items-center">
								<span className="size-[1.1lh] *:size-full stroke-muted-foreground">
									{order.icon}
								</span>
								<span>{order.display}</span>
							</div>
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<Button
				variant="ghost"
				size="icon-sm"
				className="rounded-full"
				onClick={() => props.onValueChange?.(props.value ?? "", !descending)}
				aria-label={
					descending ? t("descendingAria") : t("ascendingAria")
				}
				title={descending ? t("descending") : t("ascending")}
			>
				{descending ? <SortDesc /> : <SortAsc />}
			</Button>
		</div>
	)
}

// function IntervalSelector<T extends Record<number, string>>(props: {
// 	intervals: T
// 	default?: keyof T
// 	value?: keyof T
// 	onValueChange?: (days: keyof T, display: string) => void
// }) {
// 	const items: React.ReactNode[] = []

// 	for (const [days, display] of Object.entries(props.intervals)) {
// 		items.push(
// 			<ToggleGroupItem
// 				className="h-full px-3"
// 				key={days}
// 				value={days.toString()}
// 			>
// 				{display}
// 			</ToggleGroupItem>
// 		)
// 	}
// 	return (
// 		<ToggleGroup
// 			value={props.value?.toString()}
// 			type="single"
// 			defaultValue="1d"
// 			className=""
// 			onValueChange={k => {
// 				const key = Number.parseInt(k, 10)
// 				const value = props.intervals[key]
// 				if (props.onValueChange) {
// 					props.onValueChange(key, value)
// 				}
// 			}}
// 		>
// 			{items}
// 		</ToggleGroup>
// 	)
// }
