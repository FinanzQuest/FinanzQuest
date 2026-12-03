"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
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
const STEP_KEYS = [
	"account",
	"name",
	"domains",
	"assetTypes",
	"assetList",
	"summary",
	"done",
] as const
const LAST_INPUT = 5

export function Wizard() {
	const t = useTranslations("auth.spaces.wizard")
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

	const refresh = useCallback((key: string) => {
		getSetupState(key).then(setState)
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
		const stored = readPendingKey()
		setToken(stored)
		setLoaded(true)
		if (stored) refresh(stored)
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
					<p className="text-sm text-muted-foreground">{t("shareLink")}</p>
					<code className="rounded-md bg-muted p-2 text-sm break-all">
						{link}
					</code>
					<Button
						variant="outline"
						onClick={() => {
							navigator.clipboard
								.writeText(link)
								.then(() => toast.success(t("linkCopied")))
								.catch(() => toast.error(t("copyFailed")))
						}}
					>
						{t("copyLink")}
					</Button>
				</CardContent>
				<CardFooter>
					<Button
						className="w-full"
						render={<Link href={`/space/${created.spaceId}`} />}
					>
						{t("toDashboard")}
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
							? t("noKey")
							: t("keyInvalid", { detail: state?.keyError ?? "" })}
					</p>
					<p className="text-sm text-muted-foreground">{t("keyHint")}</p>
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
					{t("back")}
				</Button>
				{step < LAST_INPUT ? (
					<Button disabled={!canNext} onClick={() => setStep(s => s + 1)}>
						{t("next")}
					</Button>
				) : (
					<Button disabled={pending || !accountOk} onClick={submit}>
						{pending ? t("creating") : t("create")}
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
	const t = useTranslations("auth.spaces.wizard")
	return (
		<Card className="w-full max-w-lg shadow-2xl">
			<CardHeader>
				<Progress value={(step / (STEP_KEYS.length - 1)) * 100} />
				<CardTitle>
					{step + 1}/{STEP_KEYS.length} · {t(`steps.${STEP_KEYS[step]}`)}
				</CardTitle>
				<CardDescription>{t("subtitle")}</CardDescription>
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
	const t = useTranslations("auth.spaces.wizard")
	if (!state) {
		return <p className="text-sm text-muted-foreground">{t("loading")}</p>
	}
	if (!state.loggedIn) {
		return (
			<>
				<p className="text-sm text-muted-foreground">{t("needAccount")}</p>
				<Button render={<Link href={`/login?next=${NEXT}`} />}>
					{t("login")}
				</Button>
				<Button
					variant="outline"
					render={<Link href={`/signup?next=${NEXT}`} />}
				>
					{t("signup")}
				</Button>
			</>
		)
	}
	if (state.guest) {
		return (
			<>
				<p className="text-sm text-muted-foreground">{t("guestBody")}</p>
				<Button render={<Link href={`/signup?next=${NEXT}`} />}>
					{t("createAccount")}
				</Button>
			</>
		)
	}
	if (!state.confirmed) {
		return (
			<>
				<p className="text-sm text-muted-foreground">
					{state.email
						? t("confirmBodyWithEmail", { email: state.email })
						: t("confirmBody")}
				</p>
				<Button variant="outline" onClick={onRecheck}>
					{t("recheck")}
				</Button>
			</>
		)
	}
	return (
		<p className="text-sm">
			{t.rich("signedInAs", {
				email: state.email ?? "",
				b: chunks => <span className="font-medium">{chunks}</span>,
			})}
		</p>
	)
}

function Review({ draft }: { draft: SpaceSettingsDraft }) {
	const t = useTranslations("auth.spaces.wizard.review")
	const tt = useTranslations("auth.spaces.assetTypes")
	const rows: [string, string][] = [
		[t("name"), draft.name.trim()],
		[
			t("domains"),
			draft.domains.length ? draft.domains.join(", ") : t("domainsAll"),
		],
		[t("assetTypes"), draft.assetTypes.map(type => tt(type)).join(", ")],
		[
			draft.listMode === "allowlist" ? t("allowlist") : t("blocklist"),
			draft.assets.length
				? draft.assets.map(a => a.symbol).join(", ")
				: t("listEmpty"),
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
