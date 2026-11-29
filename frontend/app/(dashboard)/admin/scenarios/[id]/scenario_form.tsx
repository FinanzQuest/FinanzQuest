"use client"

import { Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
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
import { dayFormat } from "@/lib/util"
import { createClient } from "@/utils/supabase/client"
import type {
	ScenarioAdminRow,
	ScenarioEventRow,
	ScenarioRuleRow,
} from "../../../scenarios/_lib/scenario_types"
import {
	SCENARIO_CONFIRM,
	type ScenarioAction,
	STATUS_LABEL,
} from "../_lib/admin_constants"
import {
	archiveScenario,
	deleteScenario,
	duplicateScenario,
	publishScenario,
	saveScenario,
	unarchiveScenario,
} from "../actions"
import { type EventDraft, EventsEditor } from "./events_editor"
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
		return (
			<p className="text-sm text-muted-foreground">
				Die Kurse konnten nicht geladen werden.
			</p>
		)
	if (!assetId || prices.length === 0)
		return (
			<p className="text-sm text-muted-foreground">
				{state === "loading"
					? "Lade Kurse …"
					: "Wähle Wertpapier und Zeitraum für die Kursvorschau."}
			</p>
		)
	return (
		<div className="flex flex-col gap-1">
			<div
				className="h-56 w-full"
				role="img"
				aria-label="Kursvorschau des gewählten Zeitraums"
			>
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
				{prices.length} Handelstage
				{prices.length < 20
					? " (zum Veröffentlichen sind mindestens 20 nötig)"
					: ""}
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
	const router = useRouter()
	const [pending, startTransition] = useTransition()
	const status = scenario?.status ?? "draft"
	const locked = status !== "draft"

	const [title, setTitle] = useState(scenario?.title ?? "")
	const [summary, setSummary] = useState(scenario?.summary ?? "")
	const [description, setDescription] = useState(scenario?.description_md ?? "")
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
		if (!asset) return toast.error("Bitte wähle ein Wertpapier.")
		if (!start || !end) return toast.error("Bitte gib Start- und Enddatum an.")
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
				})),
				events: events.map(e => ({
					event_date: e.event_date,
					title: e.title,
					body: e.body,
					source_url: e.source_url || null,
					kind: e.kind,
				})),
			})
			if (error || !res) {
				toast.error(error)
				return
			}
			toast.success("Gespeichert.")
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
					{STATUS_LABEL[status]}
				</Badge>
				{locked && (
					<span className="text-sm text-muted-foreground">
						Nach der Veröffentlichung sind nur Texte, Belohnungen und
						Regel-Feedback änderbar.
					</span>
				)}
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Texte</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-3">
					<Field>
						<FieldLabel>Titel</FieldLabel>
						<Input
							value={title}
							required
							onChange={e => setTitle(e.target.value)}
						/>
					</Field>
					<Field>
						<FieldLabel>Kurzbeschreibung</FieldLabel>
						<Input value={summary} onChange={e => setSummary(e.target.value)} />
					</Field>
					<Field>
						<FieldLabel>Beschreibung (Markdown)</FieldLabel>
						<Textarea
							className="min-h-40"
							value={description}
							onChange={e => setDescription(e.target.value)}
						/>
					</Field>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Zeitraum und Spielregeln</CardTitle>
					<CardDescription>
						Die Kurse werden beim Veröffentlichen aus den Tageskursen
						übernommen.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<Field>
						<FieldLabel>Wertpapier</FieldLabel>
						<AssetPickerDialog
							value={asset?.id}
							defaultValue={asset}
							disabled={locked}
							onValueChange={a => setAsset(a)}
						/>
					</Field>
					<div className="grid gap-3 sm:grid-cols-2">
						<Field>
							<FieldLabel>Start</FieldLabel>
							<Input
								type="date"
								value={start}
								disabled={locked}
								onChange={e => setStart(e.target.value)}
							/>
						</Field>
						<Field>
							<FieldLabel>Ende</FieldLabel>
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
						{num("Sekunden pro Tag", secondsPerDay, setSecondsPerDay, {
							disabled: locked,
							hint: "mindestens 0,25",
							step: "0.25",
						})}
						{num("Startkapital (virtuell)", startCash, setStartCash, {
							disabled: locked,
						})}
						{num(
							"Start-Investitionsquote (%)",
							startExposure,
							setStartExposure,
							{
								disabled: locked,
								hint: "0 bis 100",
							}
						)}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Belohnungen</CardTitle>
					<CardDescription>
						Virtuelles Geld, einmalig pro Schüler und Szenario.
					</CardDescription>
				</CardHeader>
				<CardContent className="grid gap-3 sm:grid-cols-2">
					{num("Mindestrendite (%)", minReturn, setMinReturn, {
						disabled: locked,
						hint: "ab dieser Rendite gibt es die Belohnung, z. B. -15",
					})}
					{num("Belohnung (virtuell)", reward, setReward)}
					{num("Mindest-Strategiescore (%)", minBonus, setMinBonus, {
						disabled: locked,
						hint: "0 bis 100",
					})}
					{num("Bonus (virtuell)", bonus, setBonus)}
				</CardContent>
			</Card>

			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold">Strategie-Regeln</h2>
				<RulesEditor
					rules={rules}
					onChange={setRules}
					locked={locked}
					defaultFrom={start}
					defaultTo={end}
				/>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold">Ereignisse</h2>
				<EventsEditor
					events={events}
					onChange={setEvents}
					defaultDate={start}
				/>
			</section>

			<div className="flex flex-wrap gap-2">
				<Button type="submit" disabled={pending}>
					Speichern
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
						Speichern und veröffentlichen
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
						Archivieren
					</Button>
				)}
				{scenario && status === "archived" && runs === 0 && (
					<Button
						type="button"
						variant="outline"
						disabled={pending}
						onClick={() => setConfirming("unarchive")}
					>
						Wiederherstellen als Entwurf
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
								toast.success("Kopie als Entwurf angelegt.")
								router.push(`/admin/scenarios/${res.id}`)
							})
						}
					>
						Duplizieren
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
						Löschen
					</Button>
				)}
			</div>
			<SimpleAlertDialog
				open={confirming !== null}
				onOpenChange={open => {
					if (!open) setConfirming(null)
				}}
				cancel="Abbrechen"
				destructive={confirming === "delete" || confirming === "archive"}
				confirm={SCENARIO_CONFIRM[confirming ?? "publish"].confirm}
				title={SCENARIO_CONFIRM[confirming ?? "publish"].title}
				description={SCENARIO_CONFIRM[confirming ?? "publish"].description(
					runs
				)}
				onConfirm={() => {
					if (!scenario) return
					if (confirming === "publish")
						save(id =>
							run(
								() => publishScenario(id),
								"Veröffentlicht.",
								() => router.refresh()
							)
						)
					else if (confirming === "archive")
						run(
							() => archiveScenario(scenario.id),
							"Archiviert.",
							() => router.refresh()
						)
					else if (confirming === "unarchive")
						run(
							() => unarchiveScenario(scenario.id),
							"Als Entwurf wiederhergestellt.",
							() => router.refresh()
						)
					else if (confirming === "delete")
						run(
							() => deleteScenario(scenario.id),
							"Gelöscht.",
							() => router.replace("/admin/scenarios")
						)
				}}
			/>
		</form>
	)
}
