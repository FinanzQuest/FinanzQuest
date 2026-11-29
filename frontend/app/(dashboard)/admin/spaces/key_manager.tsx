"use client"

import { Copy } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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

function keyStatus(k: SpaceCreationKeyRow) {
	if (k.redeemed_at) return "Eingelöst"
	if (k.revoked_at) return "Widerrufen"
	if (k.expires_at && new Date(k.expires_at).getTime() <= Date.now()) {
		return "Abgelaufen"
	}
	return "Offen"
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
	const [note, setNote] = useState("")
	const [expires, setExpires] = useState("")
	const [link, setLink] = useState<string | null>(null)
	const [pending, startTransition] = useTransition()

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
			setLink(res)
			setNote("")
			setExpires("")
		})

	const revoke = (id: string) =>
		startTransition(async () => {
			const { error } = await revokeSpaceKeyAction(id)
			if (error) toast.error(error.message)
			else toast.success("Schlüssel widerrufen")
		})

	const copy = async () => {
		if (!link) return
		try {
			await navigator.clipboard.writeText(link)
			toast.success("Link kopiert")
		} catch {
			toast.error("Kopieren fehlgeschlagen")
		}
	}

	return (
		<>
			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold">Einrichtungslink erstellen</h2>
				<form
					className="flex flex-col gap-3 sm:flex-row sm:items-end"
					onSubmit={e => {
						e.preventDefault()
						mint()
					}}
				>
					<div className="flex flex-col gap-1.5 grow">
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
				{link && (
					<Alert>
						<AlertTitle>Einrichtungslink</AlertTitle>
						<AlertDescription className="flex flex-col gap-2">
							<p>
								Dieser Link wird nur jetzt angezeigt und kann nicht erneut
								abgerufen werden. Wer ihn hat, kann einmalig einen Space
								anlegen.
							</p>
							<div className="flex gap-2">
								<Input readOnly value={link} aria-label="Einrichtungslink" />
								<Button type="button" variant="outline" onClick={copy}>
									<Copy /> Kopieren
								</Button>
							</div>
						</AlertDescription>
					</Alert>
				)}
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold">Schlüssel</h2>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Notiz</TableHead>
							<TableHead>Erstellt</TableHead>
							<TableHead>Gültig bis</TableHead>
							<TableHead>Status</TableHead>
							<TableHead>Eingelöst von</TableHead>
							<TableHead />
						</TableRow>
					</TableHeader>
					<TableBody>
						{keys.length === 0 && (
							<TableRow>
								<TableCell colSpan={6} className="text-muted-foreground">
									Noch keine Schlüssel erstellt.
								</TableCell>
							</TableRow>
						)}
						{keys.map(k => {
							const status = keyStatus(k)
							const who = k.redeemed_by
								? (userNames[k.redeemed_by] ?? "Unbekannt")
								: "Unbekannt"
							const target = k.space_id
								? ` → ${spaceNames[k.space_id] ?? "Space"}`
								: ""
							return (
								<TableRow key={k.key_id}>
									<TableCell>{k.note || "–"}</TableCell>
									<TableCell>{formatDateString(k.minted_at)}</TableCell>
									<TableCell>
										{k.expires_at ? formatDateString(k.expires_at) : "–"}
									</TableCell>
									<TableCell>{status}</TableCell>
									<TableCell>
										{k.redeemed_at
											? `${who} am ${formatDateString(k.redeemed_at)}${target}`
											: "–"}
									</TableCell>
									<TableCell className="text-right">
										{status === "Offen" && (
											<Button
												size="sm"
												variant="outline"
												disabled={pending}
												onClick={() => revoke(k.key_id)}
											>
												Widerrufen
											</Button>
										)}
									</TableCell>
								</TableRow>
							)
						})}
					</TableBody>
				</Table>
			</section>
		</>
	)
}
