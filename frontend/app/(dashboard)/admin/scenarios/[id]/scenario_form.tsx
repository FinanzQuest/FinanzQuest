"use client"

import { Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useEffect, useState, useTransition } from "react"
import {
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from "recharts"
import { toast } from "sonner"
import AssetPickerDialog from "@/components/asset_picker_dialog"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { Asset } from "@/database/custom_types"
import { currencyFormatFixedLength } from "@/lib/cash_display_string"
import { useFormatters } from "@/lib/use_formatters"
import { createClient } from "@/utils/supabase/client"
import type {
	ScenarioAdminRow,
	ScenarioEventRow,
	ScenarioRuleRow,
} from "../../../scenarios/_lib/scenario_types"
import { enPayload, enText, type ScenarioAction } from "../_lib/admin_constants"
import {
	archiveScenario,
	deleteScenario,
	duplicateScenario,
	publishScenario,
	saveScenario,
	unarchiveScenario,
} from "../actions"
import { EnglishSection, type EventDraft, EventsEditor } from "./events_editor"
import { type RuleDraft, RulesEditor } from "./rules_editor"

export type FormAsset = Pick<Asset, "id" | "symbol" | "name" | "asset_type">

const pct = (f: number) => String(Number.parseFloat((f * 100).toPrecision(8)))
const frac = (p: string) => Number(p) / 100

function ruleFromRow(r: ScenarioRuleRow): RuleDraft {
	const isBand = r.kind === "exposure_band"
	return {
		id: r.id,
		kind: r.kind,
		from_date: r.from_date,
		to_date: r.to_date,
		min: r.min_value === null ? "" : pct(r.min_value),
		max: isBand && r.max_value !== null ? pct(r.max_value) : "",
		weight: String(r.weight),
		feedback_ok: r.feedback_ok,
		feedback_fail: r.feedback_fail,
		feedback_ok_en: enText(r.translations, "feedback_ok"),
		feedback_fail_en: enText(r.translations, "feedback_fail"),
	}
}

/** Price preview of the chosen range (api.asset_prices, readable for admins). */
function PricePreview({
	assetId,
	from,
	to,
}: {
	assetId: number | null
	from: string
	to: string
}) {
	const t = useTranslations("scenarios.admin.form")
	const { dayFormat } = useFormatters()
	const [prices, setPrices] = useState<{ tstamp: string; close: number }[]>([])
	const [state, setState] = useState<"idle" | "loading" | "error">("idle")

	useEffect(() => {
		if (!assetId || !from || !to || from >= to) {
			setPrices([])
			setState("idle")
			return
		}
		let stale = false
		setState("loading")
		createClient()
			.schema("api")
			.from("asset_prices")
			.select("tstamp, close")
			.eq("asset_id", assetId)
			.gte("tstamp", from)
			.lte("tstamp", to)
			.order("tstamp")
			.limit(5000)
			.then(({ data, error }) => {
				if (stale) return
				if (error) return setState("error")
				setPrices(
					(data ?? []).flatMap(p =>
						p.close === null ? [] : [{ tstamp: p.tstamp, close: p.close }]
					)
				)
				setState("idle")
			})
		return () => {
			stale = true
		}
	}, [assetId, from, to])

	if (state === "error")
		return <p className="text-sm text-muted-foreground">{t("pricesError")}</p>
	if (!assetId || prices.length === 0)
		return (
			<p className="text-sm text-muted-foreground">
				{state === "loading" ? t("pricesLoading") : t("pricesEmpty")}
			</p>
		)
	return (
		<div className="flex flex-col gap-1">
			<div className="h-56 w-full" role="img" aria-label={t("previewAria")}>
				<ResponsiveContainer width="100%" height="100%">
					<LineChart data={prices} margin={{ top: 8, right: 8, left: 0 }}>
						<CartesianGrid strokeDasharray="3 3" opacity={0.3} />
						<XAxis
							dataKey="tstamp"
							tick={{ fontSize: 11 }}
							minTickGap={40}
							tickFormatter={(t: string) => dayFormat.format(new Date(t))}
						/>
						<YAxis
							domain={["auto", "auto"]}
							width={56}
							tick={{ fontSize: 11 }}
							tickFormatter={(v: number) => currencyFormatFixedLength.format(v)}
						/>
						<Line
							dataKey="close"
							dot={false}
							stroke="var(--primary)"
							strokeWidth={2}
							isAnimationActive={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
			<p
				className={
					prices.length < 20
						? "text-sm text-destructive"
						: "text-sm text-muted-foreground"
				}
			>
				{prices.length < 20
					? t("tradingDaysShort", { count: prices.length })
					: t("tradingDays", { count: prices.length })}
			</p>
		</div>
	)
}

export function ScenarioForm({
	scenario,
	asset: initialAsset,
	rules: initialRules,
	events: initialEvents,
	runs = 0,
}: {
	scenario: ScenarioAdminRow | null
	asset: FormAsset | null
	rules: ScenarioRuleRow[]
	events: ScenarioEventRow[]
	/** runs that a delete would take with it */
	runs?: number
}) {
	const t = useTranslations("scenarios.admin")
	const tf = useTranslations("scenarios.admin.form")
	const router = useRouter()
	const [pending, startTransition] = useTransition()
	const status = scenario?.status ?? "draft"
	const locked = status !== "draft"

	const [title, setTitle] = useState(scenario?.title ?? "")
	const [summary, setSummary] = useState(scenario?.summary ?? "")
	const [description, setDescription] = useState(scenario?.description_md ?? "")
	const [titleEn, setTitleEn] = useState(
		enText(scenario?.translations, "title")
	)
	const [summaryEn, setSummaryEn] = useState(
		enText(scenario?.translations, "summary")
	)
	const [descriptionEn, setDescriptionEn] = useState(
		enText(scenario?.translations, "description_md")
	)
	const [asset, setAsset] = useState<FormAsset | null>(initialAsset)
	const [start, setStart] = useState(scenario?.start_date ?? "")
	const [end, setEnd] = useState(scenario?.end_date ?? "")
	const [secondsPerDay, setSecondsPerDay] = useState(
		String(scenario?.seconds_per_day ?? 1)
	)
	const [startCash, setStartCash] = useState(
		String(scenario?.virtual_start_cash ?? 10000)
	)
	const [startExposure, setStartExposure] = useState(
		pct(scenario?.start_exposure ?? 0)
	)
	const [minReturn, setMinReturn] = useState(pct(scenario?.min_return ?? 0))
	const [minBonus, setMinBonus] = useState(
		pct(scenario?.min_bonus_score ?? 0.8)
	)
	const [reward, setReward] = useState(
		String(scenario?.reward_virtual_cash ?? 0)
	)
	const [bonus, setBonus] = useState(String(scenario?.bonus_virtual_cash ?? 0))
	const [rules, setRules] = useState<RuleDraft[]>(initialRules.map(ruleFromRow))
	const [events, setEvents] = useState<EventDraft[]>(
		initialEvents.map(e => ({
			event_date: e.event_date,
			title: e.title,
			body: e.body,
			title_en: enText(e.translations, "title"),
			body_en: enText(e.translations, "body"),
			source_url: e.source_url ?? "",
			kind: e.kind,
		}))
	)

	const [confirming, setConfirming] = useState<ScenarioAction | null>(null)

	const run = (
		fn: () => Promise<{ error: string | null }>,
		success: string,
		after?: () => void
	) =>
		startTransition(async () => {
			const { error } = await fn()
			if (error) {
				toast.error(error)
				return
			}
			toast.success(success)
			after?.()
		})

	const save = (after?: (id: number) => void) => {
		if (!asset) return toast.error(t("toast.pickAsset"))
		if (!start || !end) return toast.error(t("toast.pickDates"))
		startTransition(async () => {
			const { res, error } = await saveScenario({
				id: scenario?.id ?? null,
				scenario: {
					title,
					summary,
					description_md: description,
					asset_id: asset.id,
					start_date: start,
					end_date: end,
					seconds_per_day: Number(secondsPerDay),
					virtual_start_cash: Number(startCash),
					start_exposure: frac(startExposure),
					min_return: frac(minReturn),
					min_bonus_score: frac(minBonus),
					reward_virtual_cash: Number(reward),
					bonus_virtual_cash: Number(bonus),
					translations: enPayload({
						title: titleEn,
						summary: summaryEn,
						description_md: descriptionEn,
					}),
				},
				rules: rules.map(r => ({
					id: r.id,
					kind: r.kind,
					from_date: r.from_date,
					to_date: r.to_date,
					min_value: r.kind === "no_sell" ? null : frac(r.min),
					max_value: r.kind === "exposure_band" ? frac(r.max) : null,
					weight: Number(r.weight),
					feedback_ok: r.feedback_ok,
					feedback_fail: r.feedback_fail,
					translations: enPayload({
						feedback_ok: r.feedback_ok_en,
						feedback_fail: r.feedback_fail_en,
					}),
				})),
				events: events.map(e => ({
					event_date: e.event_date,
					title: e.title,
					body: e.body,
					source_url: e.source_url || null,
					kind: e.kind,
					translations: enPayload({ title: e.title_en, body: e.body_en }),
				})),
			})
			if (error || !res) {
				toast.error(error)
				return
			}
			toast.success(t("toast.saved"))
			if (after) after(res.id)
			else if (!scenario) router.replace(`/admin/scenarios/${res.id}`)
			else router.refresh()
		})
	}

	const num = (
		label: string,
		value: string,
		set: (v: string) => void,
		opts: { disabled?: boolean; hint?: string; step?: string } = {}
	) => (
		<Field>
			<FieldLabel>{label}</FieldLabel>
			<Input
				type="number"
				step={opts.step ?? "any"}
				value={value}
				disabled={opts.disabled}
				onChange={e => set(e.target.value)}
			/>
			{opts.hint && <FieldDescription>{opts.hint}</FieldDescription>}
		</Field>
	)

	return (
		<form
			className="flex flex-col gap-6"
			onSubmit={e => {
				e.preventDefault()
				save()
			}}
		>
			<div className="flex flex-wrap items-center gap-2">
				<Badge variant={status === "published" ? "default" : "outline"}>
					{t(`status.${status}`)}
				</Badge>
				{locked && (
					<span className="text-sm text-muted-foreground">
						{tf("lockedNote")}
					</span>
				)}
			</div>

			<Card>
				<CardHeader>
					<CardTitle>{tf("textsTitle")}</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-3">
					<Field>
						<FieldLabel>{tf("fieldTitle")}</FieldLabel>
						<Input
							value={title}
							required
							onChange={e => setTitle(e.target.value)}
						/>
					</Field>
					<Field>
						<FieldLabel>{tf("fieldSummary")}</FieldLabel>
						<Input value={summary} onChange={e => setSummary(e.target.value)} />
					</Field>
					<Field>
						<FieldLabel>{tf("fieldDescription")}</FieldLabel>
						<Textarea
							className="min-h-40"
							value={description}
							onChange={e => setDescription(e.target.value)}
						/>
					</Field>
					<EnglishSection>
						<Field>
							<FieldLabel>{tf("fieldTitle")}</FieldLabel>
							<Input
								value={titleEn}
								onChange={e => setTitleEn(e.target.value)}
							/>
						</Field>
						<Field>
							<FieldLabel>{tf("fieldSummary")}</FieldLabel>
							<Input
								value={summaryEn}
								onChange={e => setSummaryEn(e.target.value)}
							/>
						</Field>
						<Field>
							<FieldLabel>{tf("fieldDescription")}</FieldLabel>
							<Textarea
								className="min-h-40"
								value={descriptionEn}
								onChange={e => setDescriptionEn(e.target.value)}
							/>
						</Field>
					</EnglishSection>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>{tf("periodTitle")}</CardTitle>
					<CardDescription>{tf("periodDesc")}</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<Field>
						<FieldLabel>{tf("security")}</FieldLabel>
						<AssetPickerDialog
							value={asset?.id}
							defaultValue={asset}
							disabled={locked}
							onValueChange={a => setAsset(a)}
						/>
					</Field>
					<div className="grid gap-3 sm:grid-cols-2">
						<Field>
							<FieldLabel>{tf("start")}</FieldLabel>
							<Input
								type="date"
								value={start}
								disabled={locked}
								onChange={e => setStart(e.target.value)}
							/>
						</Field>
						<Field>
							<FieldLabel>{tf("end")}</FieldLabel>
							<Input
								type="date"
								value={end}
								disabled={locked}
								onChange={e => setEnd(e.target.value)}
							/>
						</Field>
					</div>
					<PricePreview assetId={asset?.id ?? null} from={start} to={end} />
					<div className="grid gap-3 sm:grid-cols-3">
						{num(tf("secondsPerDay"), secondsPerDay, setSecondsPerDay, {
							disabled: locked,
							hint: tf("secondsHint"),
							step: "0.25",
						})}
						{num(tf("startCash"), startCash, setStartCash, {
							disabled: locked,
						})}
						{num(tf("startExposure"), startExposure, setStartExposure, {
							disabled: locked,
							hint: tf("zeroToHundred"),
						})}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>{tf("rewardsTitle")}</CardTitle>
					<CardDescription>{tf("rewardsDesc")}</CardDescription>
				</CardHeader>
				<CardContent className="grid gap-3 sm:grid-cols-2">
					{num(tf("minReturn"), minReturn, setMinReturn, {
						disabled: locked,
						hint: tf("minReturnHint"),
					})}
					{num(tf("reward"), reward, setReward)}
					{num(tf("minScore"), minBonus, setMinBonus, {
						disabled: locked,
						hint: tf("zeroToHundred"),
					})}
					{num(tf("bonus"), bonus, setBonus)}
				</CardContent>
			</Card>

			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold">{tf("rulesTitle")}</h2>
				<RulesEditor
					rules={rules}
					onChange={setRules}
					locked={locked}
					defaultFrom={start}
					defaultTo={end}
				/>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold">{tf("eventsTitle")}</h2>
				<EventsEditor
					events={events}
					onChange={setEvents}
					defaultDate={start}
				/>
			</section>

			<div className="flex flex-wrap gap-2">
				<Button type="submit" disabled={pending}>
					{tf("save")}
				</Button>
				{scenario && status === "draft" && (
					<Button
						type="button"
						variant="secondary"
						disabled={pending}
						onClick={() => {
							setConfirming("publish")
						}}
					>
						{tf("saveAndPublish")}
					</Button>
				)}
				{scenario && status !== "archived" && (
					<Button
						type="button"
						variant="outline"
						disabled={pending}
						onClick={() => {
							setConfirming("archive")
						}}
					>
						{tf("archive")}
					</Button>
				)}
				{scenario && status === "archived" && runs === 0 && (
					<Button
						type="button"
						variant="outline"
						disabled={pending}
						onClick={() => setConfirming("unarchive")}
					>
						{tf("restore")}
					</Button>
				)}
				{scenario && (
					<Button
						type="button"
						variant="outline"
						disabled={pending}
						onClick={() =>
							startTransition(async () => {
								const { res, error } = await duplicateScenario(scenario.id)
								if (error || !res) {
									toast.error(error)
									return
								}
								toast.success(t("toast.copied"))
								router.push(`/admin/scenarios/${res.id}`)
							})
						}
					>
						{tf("duplicate")}
					</Button>
				)}
				{scenario && (
					<Button
						type="button"
						variant="destructive"
						disabled={pending}
						onClick={() => setConfirming("delete")}
					>
						<Trash2 className="size-4" />
						{tf("delete")}
					</Button>
				)}
			</div>
			<SimpleAlertDialog
				open={confirming !== null}
				onOpenChange={open => {
					if (!open) setConfirming(null)
				}}
				cancel={tf("cancel")}
				destructive={confirming === "delete" || confirming === "archive"}
				confirm={t(`confirm.${confirming ?? "publish"}.confirm`)}
				title={t(`confirm.${confirming ?? "publish"}.title`)}
				description={
					confirming === "delete" && runs > 0
						? t("confirm.delete.descriptionRuns", { runs })
						: t(`confirm.${confirming ?? "publish"}.description`)
				}
				onConfirm={() => {
					if (!scenario) return
					if (confirming === "publish")
						save(id =>
							run(
								() => publishScenario(id),
								t("toast.published"),
								() => router.refresh()
							)
						)
					else if (confirming === "archive")
						run(
							() => archiveScenario(scenario.id),
							t("toast.archived"),
							() => router.refresh()
						)
					else if (confirming === "unarchive")
						run(
							() => unarchiveScenario(scenario.id),
							t("toast.unarchived"),
							() => router.refresh()
						)
					else if (confirming === "delete")
						run(
							() => deleteScenario(scenario.id),
							t("toast.deleted"),
							() => router.replace("/admin/scenarios")
						)
				}}
			/>
		</form>
	)
}
