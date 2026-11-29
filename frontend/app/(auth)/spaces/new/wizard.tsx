"use client"

import Link from "next/link"
import { useCallback, useEffect, useState, useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { asset_type_display } from "@/lib/util"
import { AssetListSlide } from "./_components/asset_list_slide"
import { AssetTypesSlide } from "./_components/asset_types_slide"
import { DomainsSlide } from "./_components/domains_slide"
import { NameSlide } from "./_components/name_slide"
import {
	clearPendingKey,
	readPendingKey,
	storePendingKey,
} from "./_components/pending_key"
import { EMPTY_DRAFT, type SpaceSettingsDraft } from "./_components/types"
import { createSpace, getSetupState, type SetupState } from "./actions"

const NEXT = "/spaces/new"
const TITLES = [
	"Account",
	"Name",
	"E-Mail-Domains",
	"Anlageklassen",
	"Wertpapierliste",
	"Zusammenfassung",
	"Fertig",
]
const LAST_INPUT = 5

export function Wizard() {
	const [token, setToken] = useState<string | null>(null)
	const [loaded, setLoaded] = useState(false)
	const [state, setState] = useState<SetupState | null>(null)
	const [step, setStep] = useState(0)
	const [draft, setDraft] = useState<SpaceSettingsDraft>(EMPTY_DRAFT)
	const [created, setCreated] = useState<{
		inviteCode: string
		spaceId: number
	} | null>(null)
	const [pending, startTransition] = useTransition()

	const refresh = useCallback((t: string) => {
		getSetupState(t).then(setState)
	}, [])

	useEffect(() => {
		// fragment -> sessionStorage -> out of the URL (history, referrers)
		const match = /(?:^|[#&])key=([^&]+)/.exec(window.location.hash)
		if (match) {
			storePendingKey(decodeURIComponent(match[1]))
			history.replaceState(
				null,
				"",
				window.location.pathname + window.location.search
			)
		}
		const t = readPendingKey()
		setToken(t)
		setLoaded(true)
		if (t) refresh(t)
	}, [refresh])

	function patch(p: Partial<SpaceSettingsDraft>) {
		setDraft(d => ({ ...d, ...p }))
	}

	const accountOk =
		state?.keyOk === true && state.loggedIn && !state.guest && state.confirmed
	const nameOk = draft.name.trim().length >= 1
	const typesOk = draft.assetTypes.length >= 1
	const canNext =
		(step === 0 && accountOk) ||
		(step === 1 && nameOk) ||
		(step === 3 && typesOk) ||
		step === 2 ||
		step === 4

	function submit() {
		if (!token) return
		startTransition(async () => {
			const { res, error } = await createSpace({
				token,
				name: draft.name,
				domains: draft.domains,
				assetTypes: draft.assetTypes,
				listMode: draft.listMode,
				assetIds: draft.assets.map(a => a.id),
			})
			if (error) {
				toast.error(error.message)
				return
			}
			clearPendingKey()
			setToken(null)
			setCreated(res)
			setStep(6)
		})
	}

	if (!loaded) return null

	if (step === 6 && created) {
		const link = `${window.location.origin}/join/${created.inviteCode}`
		return (
			<Shell step={6}>
				<CardContent className="flex flex-col gap-3">
					<p className="text-sm text-muted-foreground">
						Teile diesen Link mit deinen Schülerinnen und Schülern.
					</p>
					<code className="rounded-md bg-muted p-2 text-sm break-all">
						{link}
					</code>
					<Button
						variant="outline"
						onClick={() => {
							navigator.clipboard
								.writeText(link)
								.then(() => toast.success("Link kopiert"))
								.catch(() => toast.error("Kopieren nicht möglich"))
						}}
					>
						Link kopieren
					</Button>
				</CardContent>
				<CardFooter>
					<Button
						className="w-full"
						render={<Link href={`/space/${created.spaceId}`} />}
					>
						Zum Space-Dashboard
					</Button>
				</CardFooter>
			</Shell>
		)
	}

	if (!token || (state && !state.keyOk)) {
		return (
			<Shell step={0}>
				<CardContent className="flex flex-col gap-2">
					<p className="font-medium text-destructive">
						{!token
							? "Kein Schlüssel gefunden."
							: `Schlüssel ungültig/abgelaufen. ${state?.keyError ?? ""}`}
					</p>
					<p className="text-sm text-muted-foreground">
						Öffne den Einrichtungslink, den du erhalten hast, erneut oder
						fordere einen neuen Schlüssel an.
					</p>
				</CardContent>
			</Shell>
		)
	}

	return (
		<Shell step={step}>
			<CardContent className="flex flex-col gap-4">
				{step === 0 ? (
					<AccountSlide state={state} onRecheck={() => refresh(token)} />
				) : null}
				{step === 1 ? (
					<NameSlide value={draft.name} onChange={name => patch({ name })} />
				) : null}
				{step === 2 ? (
					<DomainsSlide
						value={draft.domains}
						onChange={domains => patch({ domains })}
					/>
				) : null}
				{step === 3 ? (
					<AssetTypesSlide
						value={draft.assetTypes}
						onChange={assetTypes => patch({ assetTypes })}
					/>
				) : null}
				{step === 4 ? (
					<AssetListSlide
						mode={draft.listMode}
						assets={draft.assets}
						onModeChange={listMode => patch({ listMode })}
						onAssetsChange={assets => patch({ assets })}
					/>
				) : null}
				{step === 5 ? <Review draft={draft} /> : null}
			</CardContent>
			<CardFooter className="flex justify-between gap-2">
				<Button
					variant="outline"
					disabled={step === 0 || pending}
					onClick={() => setStep(s => s - 1)}
				>
					Zurück
				</Button>
				{step < LAST_INPUT ? (
					<Button disabled={!canNext} onClick={() => setStep(s => s + 1)}>
						Weiter
					</Button>
				) : (
					<Button disabled={pending || !accountOk} onClick={submit}>
						{pending ? "Wird erstellt …" : "Space erstellen"}
					</Button>
				)}
			</CardFooter>
		</Shell>
	)
}

function Shell({
	step,
	children,
}: {
	step: number
	children: React.ReactNode
}) {
	return (
		<Card className="w-full max-w-lg shadow-2xl">
			<CardHeader>
				<Progress value={(step / (TITLES.length - 1)) * 100} />
				<CardTitle>
					{step + 1}/{TITLES.length} · {TITLES[step]}
				</CardTitle>
				<CardDescription>Neuen Space einrichten</CardDescription>
			</CardHeader>
			{children}
		</Card>
	)
}

function AccountSlide({
	state,
	onRecheck,
}: {
	state: SetupState | null
	onRecheck: () => void
}) {
	if (!state) return <p className="text-sm text-muted-foreground">Lädt …</p>
	if (!state.loggedIn) {
		return (
			<>
				<p className="text-sm text-muted-foreground">
					Zum Erstellen eines Spaces brauchst du einen Account. Dein Schlüssel
					bleibt in diesem Tab gespeichert.
				</p>
				<Button render={<Link href={`/login?next=${NEXT}`} />}>Anmelden</Button>
				<Button
					variant="outline"
					render={<Link href={`/signup?next=${NEXT}`} />}
				>
					Registrieren
				</Button>
			</>
		)
	}
	if (state.guest) {
		return (
			<>
				<p className="text-sm text-muted-foreground">
					Du bist als Gast angemeldet. Registriere dich, um einen Space zu
					erstellen. Dein Fortschritt bleibt erhalten.
				</p>
				<Button render={<Link href={`/signup?next=${NEXT}`} />}>
					Account erstellen
				</Button>
			</>
		)
	}
	if (!state.confirmed) {
		return (
			<>
				<p className="text-sm text-muted-foreground">
					Bitte bestätige zuerst deine E-Mail-Adresse
					{state.email ? ` (${state.email})` : ""}. Öffne danach diese Seite
					erneut oder prüfe den Status.
				</p>
				<Button variant="outline" onClick={onRecheck}>
					Erneut prüfen
				</Button>
			</>
		)
	}
	return (
		<p className="text-sm">
			Angemeldet als <span className="font-medium">{state.email}</span>.
		</p>
	)
}

function Review({ draft }: { draft: SpaceSettingsDraft }) {
	const rows: [string, string][] = [
		["Name", draft.name.trim()],
		[
			"E-Mail-Domains",
			draft.domains.length ? draft.domains.join(", ") : "alle erlaubt",
		],
		[
			"Anlageklassen",
			draft.assetTypes.map(t => asset_type_display(t) ?? t).join(", "),
		],
		[
			draft.listMode === "allowlist" ? "Erlaubnisliste" : "Sperrliste",
			draft.assets.length ? draft.assets.map(a => a.symbol).join(", ") : "leer",
		],
	]
	return (
		<dl className="flex flex-col gap-3 text-sm">
			{rows.map(([k, v]) => (
				<div key={k}>
					<dt className="text-muted-foreground">{k}</dt>
					<dd className="font-medium break-words">{v}</dd>
				</div>
			))}
		</dl>
	)
}
