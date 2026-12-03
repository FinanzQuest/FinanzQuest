import Link from "next/link"
import { connection } from "next/server"
import { getTranslations } from "next-intl/server"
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
import { cn } from "@/lib/utils"
import { JoinButton } from "./join_button"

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

async function HomeLink() {
	const t = await getTranslations("auth.join")
	return (
		<Link
			href="/"
			className={cn(buttonVariants({ variant: "outline" }), "w-full")}
		>
			{t("home")}
		</Link>
	)
}

async function Content({ params }: { params: Promise<{ code: string }> }) {
	await connection()
	const t = await getTranslations("auth.join")
	const code = decodeURIComponent((await params).code)
	const client = await getServerClient()
	const [{ data, error }, { user }] = await Promise.all([
		client.schema("api").rpc("space_invite_info", { p_code: code }),
		getUser(),
	])
	const info = data?.[0]

	if (error) {
		return <Notice title={t("unavailableTitle")}>{t("unavailableBody")}</Notice>
	}
	if (!info) {
		return (
			<Notice title={t("invalidTitle")} footer={<HomeLink />}>
				{t("invalidBody")}
			</Notice>
		)
	}
	if (info.is_archived) {
		return (
			<Notice
				title={t("archivedTitle", { name: info.name })}
				footer={<HomeLink />}
			>
				{t("archivedBody")}
			</Notice>
		)
	}
	if (!info.is_enabled) {
		return (
			<Notice title={t("pausedTitle")} footer={<HomeLink />}>
				{t("pausedBody", { name: info.name })}
			</Notice>
		)
	}

	const domains = info.allowed_email_domains ?? []
	const domainList = domains.map(d => `@${d}`).join(", ")
	const next = encodeURIComponent(`/join/${code}`)

	let body: React.ReactNode
	let footer: React.ReactNode

	if (!user) {
		body = t("signedOutBody")
		footer = (
			<>
				<Link
					href={`/login?next=${next}`}
					className={cn(buttonVariants(), "w-full")}
				>
					{t("login")}
				</Link>
				<Link
					href={`/signup?next=${next}`}
					className={cn(buttonVariants({ variant: "outline" }), "w-full")}
				>
					{t("createAccount")}
				</Link>
			</>
		)
	} else if (user.is_anonymous) {
		body = t("guestBody")
		footer = (
			<Link
				href={`/signup?next=${next}`}
				className={cn(buttonVariants(), "w-full")}
			>
				{t("createAccount")}
			</Link>
		)
	} else if (!user.email_confirmed_at) {
		body = t("unconfirmedBody")
		footer = <HomeLink />
	} else {
		const space = await client.schema("users").rpc("my_space")
		const current = space.data?.[0]
		const domain = user.email?.split("@").pop()?.toLowerCase()
		if (domains.length > 0 && !(domain && domains.includes(domain))) {
			body = t("domainNotAllowed", {
				email: user.email ?? "",
				domains: domainList,
			})
			footer = <HomeLink />
		} else if (current && !current.is_public && current.id === info.space_id) {
			body = t("alreadyMember")
			footer = <HomeLink />
		} else {
			body = t("joinBody")
			footer = <JoinButton code={code} name={info.name} />
		}
	}

	return (
		<Notice title={t("inviteTitle", { name: info.name })} footer={footer}>
			{body}
			{domains.length > 0 && !user && (
				<span className="mt-2 block">
					{t("domainsOnly", { domains: domainList })}
				</span>
			)}
		</Notice>
	)
}

export default function Page({
	params,
}: {
	params: Promise<{ code: string }>
}) {
	return (
		<main className="w-full flex justify-center">
			<Suspense fallback={null}>
				<Content params={params} />
			</Suspense>
		</main>
	)
}
