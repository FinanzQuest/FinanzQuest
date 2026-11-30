"use client"

import { Ban, Copy, KeyRound, RefreshCw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"
import { DataTableCard } from "@/components/data_table_card"
import { RowActions } from "@/components/row_actions"
import SimpleAlertDialog from "@/components/simple_alert_dialog"
import SimpleDialog from "@/components/simple_dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import {
	mintSpaceKeyAction,
	revokeSpaceKeyAction,
} from "@/lib/space_admin_actions"
import type { SpaceCreationKeyRow } from "@/lib/space_types"
import { formatDateString } from "@/lib/util"

type KeyStatus = "Offen" | "Eingelöst" | "Widerrufen" | "Abgelaufen"
const STATUSES: KeyStatus[] = ["Offen", "Eingelöst", "Widerrufen", "Abgelaufen"]

function keyStatus(k: SpaceCreationKeyRow): KeyStatus {
	if (k.redeemed_at) return "Eingelöst"
	if (k.revoked_at) return "Widerrufen"
	if (k.expires_at && new Date(k.expires_at).getTime() <= Date.now()) {
		return "Abgelaufen"
	}
	return "Offen"
}

const copyText = async (text: string) => {
	try {
		await navigator.clipboard.writeText(text)
		toast.success("Link kopiert")
	} catch {
		toast.error("Kopieren fehlgeschlagen")
	}
}

/** Default expiry for a reissued key: 30 days from now, end of day. */
function freshExpiry() {
	const d = new Date()
	d.setDate(d.getDate() + 30)
	d.setHours(23, 59, 59, 0)
	return d.toISOString()
}

export function KeyManager({
	keys,
	spaceNames,
	userNames,
}: {
	keys: SpaceCreationKeyRow[]
	spaceNames: Record<string, string>
	userNames: Record<string, string>
}) {
	const router = useRouter()
	const [query, setQuery] = useState("")
	const [status, setStatus] = useState<KeyStatus | "all">("all")
	const [mintOpen, setMintOpen] = useState(false)
	const [note, setNote] = useState("")
	const [expires, setExpires] = useState("")
	/** links are only known right after minting; never stored server-side */
	const [links, setLinks] = useState<Record<string, string>>({})
	const [link, setLink] = useState<string | null>(null)
	const [confirm, setConfirm] = useState<{
		action: "revoke" | "reissue"
		key: SpaceCreationKeyRow
	} | null>(null)
	const [pending, startTransition] = useTransition()

	const rows = useMemo(() => {
		const q = query.trim().toLowerCase()
		return keys.filter(
			k =>
				(status === "all" || keyStatus(k) === status) &&
				(!q || (k.note ?? "").toLowerCase().includes(q))
		)
	}, [keys, query, status])

	const closeMint = (o: boolean) => {
		setMintOpen(o)
		if (!o) setLink(null)
	}

	/** link looks like ".../spaces/new#key=<token>"; remember it per key id */
	const remember = (res: string) => {
		const token = res.split("#key=")[1]
		try {
			const kid = JSON.parse(
				atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
			)?.kid
			if (typeof kid === "string") setLinks(l => ({ ...l, [kid]: res }))
		} catch {
			// token format unknown: copy just won't be offered for this key
		}
	}

	const mint = () =>
		startTransition(async () => {
			const { res, error } = await mintSpaceKeyAction({
				note,
				expiresAt: expires
					? new Date(`${expires}T23:59:59`).toISOString()
					: null,
			})
			if (error) {
				toast.error(error.message)
				return
			}
			remember(res)
			setLink(res)
			setNote("")
			setExpires("")
			router.refresh()
		})

	const revoke = (k: SpaceCreationKeyRow) =>
		startTransition(async () => {
			const { error } = await revokeSpaceKeyAction(k.key_id)
			if (error) {
				toast.error(error.message)
				return
			}
			toast.success("Schlüssel widerrufen")
			router.refresh()
		})

	const reissue = (k: SpaceCreationKeyRow) =>
		startTransition(async () => {
			const { res, error } = await mintSpaceKeyAction({
				note: k.note ?? "",
				expiresAt: freshExpiry(),
			})
			if (error) {
				toast.error(error.message)
				return
			}
			remember(res)
			setLink(res)
			setMintOpen(true)
			const revoked = await revokeSpaceKeyAction(k.key_id)
			if (revoked.error) {
				toast.error(
					`Der neue Link ist gültig, aber der alte ist noch aktiv: ${revoked.error.message}`
				)
			} else {
				toast.success("Neuer Schlüssel ausgestellt")
			}
			router.refresh()
		})

	return (
		<DataTableCard
			title="Schlüssel"
			description="Einrichtungslinks, mit denen einmalig ein Space angelegt werden kann. Das Protokoll bleibt dauerhaft erhalten."
			action={
				<Button onClick={() => setMintOpen(true)}>
					<KeyRound /> Link erstellen
				</Button>
			}
			search={{
				value: query,
				onChange: setQuery,
				placeholder: "Notiz suchen",
				label: "Schlüssel suchen",
			}}
			toolbar={
				<NativeSelect
					aria-label="Status filtern"
					value={status}
					onChange={e => setStatus(e.target.value as KeyStatus | "all")}
				>
					<NativeSelectOption value="all">Alle Status</NativeSelectOption>
					{STATUSES.map(s => (
						<NativeSelectOption key={s} value={s}>
							{s}
						</NativeSelectOption>
					))}
				</NativeSelect>
			}
			isEmpty={rows.length === 0}
			empty={
				keys.length === 0
					? "Noch keine Schlüssel erstellt."
					: "Keine Schlüssel gefunden."
			}
			overlays={
				<>
					<SimpleAlertDialog
						open={confirm !== null}
						onOpenChange={o => !o && setConfirm(null)}
						title={
							confirm?.action === "reissue"
								? "Schlüssel neu ausstellen?"
								: "Schlüssel widerrufen?"
						}
						description={
							confirm?.action === "reissue"
								? "Der Schlüssel wird widerrufen und ein neuer mit derselben Notiz und neuem Ablaufdatum (30 Tage) erstellt."
								: "Der Link kann danach nicht mehr verwendet werden."
						}
						cancel="Abbrechen"
						destructive={confirm?.action !== "reissue"}
						confirm={
							confirm?.action === "reissue" ? "Neu ausstellen" : "Widerrufen"
						}
						onConfirm={() => {
							if (!confirm) return
							if (confirm.action === "reissue") reissue(confirm.key)
							else revoke(confirm.key)
						}}
					/>

					<SimpleDialog
						open={mintOpen}
						onOpenChange={closeMint}
						title="Einrichtungslink erstellen"
						description="Wer den Link hat, kann einmalig einen Space anlegen."
					>
						{link ? (
							<Alert>
								<AlertTitle>Einrichtungslink</AlertTitle>
								<AlertDescription className="flex flex-col gap-2">
									<p>
										Dieser Link wird nur jetzt angezeigt und kann nach dem
										Neuladen der Seite nicht erneut abgerufen werden.
									</p>
									<div className="flex gap-2">
										<Input
											readOnly
											value={link}
											aria-label="Einrichtungslink"
										/>
										<Button
											type="button"
											variant="outline"
											onClick={() => copyText(link)}
										>
											<Copy /> Kopieren
										</Button>
									</div>
								</AlertDescription>
							</Alert>
						) : (
							<form
								className="flex flex-col gap-3"
								onSubmit={e => {
									e.preventDefault()
									mint()
								}}
							>
								<div className="flex flex-col gap-1.5">
									<Label htmlFor="key-note">Notiz</Label>
									<Input
										id="key-note"
										value={note}
										maxLength={200}
										placeholder="z. B. Klasse 10b, Frau Beispiel"
										onChange={e => setNote(e.target.value)}
									/>
								</div>
								<div className="flex flex-col gap-1.5">
									<Label htmlFor="key-exp">Gültig bis (optional)</Label>
									<Input
										id="key-exp"
										type="date"
										value={expires}
										onChange={e => setExpires(e.target.value)}
									/>
								</div>
								<Button type="submit" disabled={pending}>
									Link erstellen
								</Button>
							</form>
						)}
					</SimpleDialog>
				</>
			}
		>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Notiz</TableHead>
						<TableHead>Erstellt</TableHead>
						<TableHead>Gültig bis</TableHead>
						<TableHead>Status</TableHead>
						<TableHead>Eingelöst von</TableHead>
						<TableHead className="w-10" />
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map(k => {
						const st = keyStatus(k)
						const who = k.redeemed_by
							? (userNames[k.redeemed_by] ?? "Unbekannt")
							: "Unbekannt"
						const target = k.space_id
							? ` → ${spaceNames[k.space_id] ?? "Space"}`
							: ""
						const saved = links[k.key_id]
						return (
							<TableRow key={k.key_id}>
								<TableCell>{k.note || "–"}</TableCell>
								<TableCell className="whitespace-nowrap">
									{formatDateString(k.minted_at)}
								</TableCell>
								<TableCell className="whitespace-nowrap">
									{k.expires_at ? formatDateString(k.expires_at) : "–"}
								</TableCell>
								<TableCell>
									<Badge variant={st === "Offen" ? "default" : "outline"}>
										{st}
									</Badge>
								</TableCell>
								<TableCell>
									{k.redeemed_at
										? `${who} am ${formatDateString(k.redeemed_at)}${target}`
										: "–"}
								</TableCell>
								<TableCell>
									<RowActions
										items={[
											{
												label: "Kopieren",
												icon: Copy,
												hidden: st !== "Offen" || !saved,
												onSelect: () => copyText(saved),
											},
											{
												label: "Widerrufen",
												icon: Ban,
												hidden: st !== "Offen",
												onSelect: () =>
													setConfirm({ action: "revoke", key: k }),
											},
											{
												label: "Neu ausstellen",
												icon: RefreshCw,
												hidden: st === "Eingelöst",
												onSelect: () =>
													setConfirm({ action: "reissue", key: k }),
											},
										]}
									/>
								</TableCell>
							</TableRow>
						)
					})}
				</TableBody>
			</Table>
		</DataTableCard>
	)
}
