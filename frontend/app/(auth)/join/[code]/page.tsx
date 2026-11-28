import Link from "next/link"
import { Suspense } from "react"
import { buttonVariants } from "@/components/ui/button"
import {
	Card,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import { getServerClient, getUser } from "@/lib/auth"
import type { MySpaceRow, SpaceInviteInfoRow } from "@/lib/space_types"
import { cn } from "@/lib/utils"
import { JoinButton } from "./join_button"

type Rpc<T> = PromiseLike<{ data: T | null; error: unknown }>

function Notice({
	title,
	children,
	footer,
}: {
	title: string
	children?: React.ReactNode
	footer?: React.ReactNode
}) {
	return (
		<Card className="w-full max-w-md shadow-2xl">
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				{children && <CardDescription>{children}</CardDescription>}
			</CardHeader>
			{footer && (
				<CardFooter className="flex flex-col gap-2">{footer}</CardFooter>
			)}
		</Card>
	)
}

function HomeLink() {
	return (
		<Link
			href="/"
			className={cn(buttonVariants({ variant: "outline" }), "w-full")}
		>
			Zur Startseite
		</Link>
	)
}

async function Content({ code }: { code: string }) {
	const client = await getServerClient()
	const { data, error } = await (
		client as unknown as {
			rpc(
				fn: "space_invite_info",
				a: { p_code: string }
			): Rpc<SpaceInviteInfoRow[]>
		}
	).rpc("space_invite_info", { p_code: code })
	const info = data?.[0]

	if (error) {
		return (
			<Notice title="Einladung nicht verfügbar">
				Die Einladung konnte gerade nicht geladen werden. Bitte versuche es
				später erneut.
			</Notice>
		)
	}
	if (!info) {
		return (
			<Notice title="Einladungslink ungültig" footer={<HomeLink />}>
				Dieser Link gehört zu keinem Space. Prüfe, ob du ihn vollständig kopiert
				hast.
			</Notice>
		)
	}
	if (info.is_archived) {
		return (
			<Notice title={`„${info.name}“ ist archiviert`} footer={<HomeLink />}>
				Diesem Space kann man nicht mehr beitreten.
			</Notice>
		)
	}
	if (!info.is_enabled) {
		return (
			<Notice title="Einladung pausiert" footer={<HomeLink />}>
				Die Einladung zu „{info.name}“ ist gerade deaktiviert. Frag deine
				Lehrkraft nach einem neuen Link.
			</Notice>
		)
	}

	const domains = info.allowed_email_domains ?? []
	const domainList = domains.map(d => `@${d}`).join(", ")
	const next = encodeURIComponent(`/join/${code}`)
	const { user } = await getUser()

	let body: React.ReactNode
	let footer: React.ReactNode

	if (!user) {
		body = "Melde dich an oder erstelle einen Account, um beizutreten."
		footer = (
			<>
				<Link
					href={`/login?next=${next}`}
					className={cn(buttonVariants(), "w-full")}
				>
					Anmelden
				</Link>
				<Link
					href={`/signup?next=${next}`}
					className={cn(buttonVariants({ variant: "outline" }), "w-full")}
				>
					Account erstellen
				</Link>
			</>
		)
	} else if (user.is_anonymous) {
		body =
			"Gäste können keinem Space beitreten. Erstelle zuerst einen Account; dein Depot bleibt dabei erhalten."
		footer = (
			<Link
				href={`/signup?next=${next}`}
				className={cn(buttonVariants(), "w-full")}
			>
				Account erstellen
			</Link>
		)
	} else if (!user.email_confirmed_at) {
		body =
			"Bitte bestätige zuerst deine E-Mail-Adresse (Link in deiner Postbox) und öffne diese Seite danach erneut."
		footer = <HomeLink />
	} else {
		const space = await (
			client.schema("users") as unknown as {
				rpc(fn: "my_space"): Rpc<MySpaceRow[]>
			}
		).rpc("my_space")
		const current = space.data?.[0]
		const domain = user.email?.split("@").pop()?.toLowerCase()
		if (domains.length > 0 && !(domain && domains.includes(domain))) {
			body = `Deine E-Mail-Adresse (${user.email}) ist für diesen Space nicht zugelassen. Zugelassen: ${domainList}.`
			footer = <HomeLink />
		} else if (current && !current.is_public && current.name === info.name) {
			body = "Du bist bereits Mitglied dieses Spaces."
			footer = <HomeLink />
		} else {
			body =
				"Alle deine Depots wechseln mit dem Beitritt in diesen Space. Du kannst ihn später in den Einstellungen wieder verlassen."
			footer = <JoinButton code={code} name={info.name} />
		}
	}

	return (
		<Notice title={`Einladung zu „${info.name}“`} footer={footer}>
			{body}
			{domains.length > 0 && !user && (
				<span className="mt-2 block">
					Nur für E-Mail-Adressen von {domainList}.
				</span>
			)}
		</Notice>
	)
}

export default async function Page({
	params,
}: {
	params: Promise<{ code: string }>
}) {
	const { code } = await params
	return (
		<main className="w-full flex justify-center">
			<Suspense fallback={null}>
				<Content code={decodeURIComponent(code)} />
			</Suspense>
		</main>
	)
}
