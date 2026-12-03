import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import type React from "react"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations("auth.privacy")
	return { title: t("metaTitle"), description: t("metaDescription") }
}

// Public page: listed in PUBLIC_PATHS (utils/supabase/proxy.ts), no login.
// Every processing described here is traceable to the code; see the comments.

function Section({
	title,
	children,
}: {
	title: string
	children: React.ReactNode
}) {
	return (
		<section className="flex flex-col gap-2">
			<h2 className="font-heading text-lg font-semibold text-foreground">
				{title}
			</h2>
			{children}
		</section>
	)
}

/** Marks a point the operator still has to decide; remove before publishing. */
function Open({ children }: { children: React.ReactNode }) {
	return (
		<mark className="rounded bg-destructive/15 px-1 text-destructive">
			{children}
		</mark>
	)
}

export default async function Page() {
	const t = await getTranslations("auth.privacy")
	const locale = await getLocale()

	const mail = (chunks: React.ReactNode) => (
		<a href="mailto:kontakt@finanzquest.app">{chunks}</a>
	)
	const rich = {
		b: (chunks: React.ReactNode) => (
			<strong className="text-foreground">{chunks}</strong>
		),
		code: (chunks: React.ReactNode) => <code>{chunks}</code>,
		mail,
		site: (chunks: React.ReactNode) => (
			<a href="https://www.lda.bayern.de">{chunks}</a>
		),
	}
	/** Open point for the operator, shown in the marker. */
	const open = (text: string) => <Open>{t("open", { text })}</Open>
	const basis = (text: string) => (
		<p>
			<span className="font-medium text-foreground">{t("basis")}</span> {text}
		</p>
	)

	return (
		<main className="w-full flex justify-center">
			<Card className="w-full max-w-3xl shadow-2xl">
				<CardHeader>
					<CardTitle className="text-2xl">{t("title")}</CardTitle>
					<CardDescription>{t("updated")}</CardDescription>
					{locale !== "de" && (
						<p className="text-sm italic text-muted-foreground">{t("note")}</p>
					)}
				</CardHeader>
				<CardContent className="flex flex-col gap-8 text-sm leading-relaxed text-muted-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1 [&_a]:underline [&_a]:text-foreground">
					<Section title={t("s1.title")}>
						<p>
							{t("s1.name")}
							<br />
							{t("s1.street")}
							<br />
							{t("s1.phone")}
							<br />
							{t.rich("s1.email", rich)}
						</p>
					</Section>

					<Section title={t("s2.title")}>
						<p>{t.rich("s2.p1", rich)}</p>
					</Section>

					<Section title={t("s3.title")}>
						<p>{t("s3.p1")}</p>
						<p>{t("s3.p2")}</p>
						{basis(t("s3.basis"))}
					</Section>

					<Section title={t("s4.title")}>
						<p>{t("s4.intro")}</p>
						<ul>
							<li>{t("s4.li1")}</li>
							<li>{t("s4.li2")}</li>
							<li>{t("s4.li3")}</li>
							<li>{t("s4.li4")}</li>
						</ul>
						<p>
							{t.rich("s4.p1", {
								...rich,
								open: chunks => open(String(chunks)),
							})}
						</p>
						<p>{t.rich("s4.p2", rich)}</p>
						<p>{t.rich("s4.p3", rich)}</p>
						{basis(t("s4.basis"))}
					</Section>

					<Section title={t("s5.title")}>
						<p>{t("s5.p1")}</p>
						<p>{open(t("s5.open"))}</p>
						{basis(t("s5.basis"))}
					</Section>

					<Section title={t("s6.title")}>
						<p>{t("s6.intro")}</p>
						<ul>
							<li>{t("s6.li1")}</li>
							<li>{t("s6.li2")}</li>
							<li>{t("s6.li3")}</li>
						</ul>
						<p>{t("s6.p1")}</p>
						{basis(t("s6.basis"))}
					</Section>

					<Section title={t("s7.title")}>
						<p>{t("s7.intro")}</p>
						<ul>
							<li>{t.rich("s7.li1", rich)}</li>
							<li>{t.rich("s7.li2", rich)}</li>
							<li>{t.rich("s7.li3", rich)}</li>
						</ul>
						{basis(t("s7.basis"))}
					</Section>

					<Section title={t("s8.title")}>
						<p>{t("s8.p1")}</p>
						<p>{t.rich("s8.p2", rich)}</p>
						<p>{t("s8.p3")}</p>
					</Section>

					<Section title={t("s9.title")}>
						<ul>
							<li>{t("s9.li1")}</li>
							<li>{t("s9.li2")}</li>
							<li>{t("s9.li3")}</li>
						</ul>
						<p>{t.rich("s9.p1", rich)}</p>
					</Section>

					<Section title={t("s10.title")}>
						<p>{t("s10.p1")}</p>
					</Section>

					<Section title={t("s11.title")}>
						<p>{t("s11.intro")}</p>
						<ul>
							<li>{t("s11.li1")}</li>
							<li>{t("s11.li2")}</li>
							<li>{t("s11.li3")}</li>
							<li>{t("s11.li4")}</li>
							<li>{t("s11.li5")}</li>
						</ul>
						<div className="rounded-lg border border-border bg-muted/40 p-4">
							<p className="font-semibold text-foreground">
								{t("s11.objectionTitle")}
							</p>
							<p>{t.rich("s11.objection", rich)}</p>
						</div>
						<p>{t.rich("s11.complaint", rich)}</p>
					</Section>
				</CardContent>
			</Card>
		</main>
	)
}
