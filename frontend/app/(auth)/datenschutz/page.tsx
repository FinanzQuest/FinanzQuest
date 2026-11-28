import type { Metadata } from "next"
import type React from "react"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
	title: "Datenschutzerklärung – FinanzQuest",
	description: "Datenschutzerklärung der FinanzQuest-App",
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
			[OFFEN: {children}]
		</mark>
	)
}

function Basis({ children }: { children: React.ReactNode }) {
	return (
		<p>
			<span className="font-medium text-foreground">Rechtsgrundlage:</span>{" "}
			{children}
		</p>
	)
}

export default function Page() {
	return (
		<main className="w-full flex justify-center">
			<Card className="w-full max-w-3xl shadow-2xl">
				<CardHeader>
					<CardTitle className="text-2xl">Datenschutzerklärung</CardTitle>
					<CardDescription>Stand: 28. November 2026</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-8 text-sm leading-relaxed text-muted-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1 [&_a]:underline [&_a]:text-foreground">
					<Section title="1. Verantwortlicher">
						<p>
							Johannes Till Schmidt
							<br />
							Lerchenfeldstraße 21, 80538 München
							<br />
							Telefon: +49 177 6858496
							<br />
							E-Mail:{" "}
							<a href="mailto:kontakt@finanzquest.app">
								kontakt@finanzquest.app
							</a>
						</p>
					</Section>

					<Section title="2. Überblick">
						<p>
							FinanzQuest ist eine Lern-App, mit der Schülerinnen und Schüler
							langfristiges Investieren üben. Gehandelt wird ausschließlich mit{" "}
							<strong className="text-foreground">Spielgeld</strong>; es finden
							keine echten Zahlungen, Käufe oder Wertpapiergeschäfte statt. Wir
							verarbeiten nur die Daten, die für den Betrieb der App nötig sind.
							Wir setzen keine Analyse-, Tracking- oder Werbedienste ein und
							verkaufen keine Daten.
						</p>
					</Section>

					<Section title="3. Hosting und Server-Logs">
						<p>
							Die App läuft auf einem eigenen Server der Hetzner Online GmbH,
							Industriestr. 25, 91710 Gunzenhausen, in Deutschland. Mit Hetzner
							besteht ein Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO.
							Datenbank, Anmeldedienst und Webserver betreiben wir selbst auf
							diesem Server.
						</p>
						<p>
							Beim Aufruf der App verarbeitet der Server technisch notwendig
							Ihre IP-Adresse, Datum und Uhrzeit, die aufgerufene Adresse, den
							HTTP-Status und die Browserkennung (User-Agent). Diese Daten
							können in Server-Logs gespeichert werden. Logs werden nach 14
							Tagen gelöscht. Beim Anlegen eines Gastzugangs wird die IP-Adresse
							zusätzlich zur Begrenzung missbräuchlicher Anmeldungen verwendet
							(Rate-Limit).
						</p>
						<Basis>
							Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem
							sicheren, stabilen Betrieb und an der Abwehr von Missbrauch).
						</Basis>
					</Section>

					<Section title="4. Benutzerkonto und Registrierung">
						<p>Bei der Registrierung verarbeiten wir:</p>
						<ul>
							<li>Ihren Namen (so, wie Sie ihn eingeben),</li>
							<li>Ihre E-Mail-Adresse,</li>
							<li>
								Ihr Passwort, das nur als kryptografischer Hash gespeichert
								wird,
							</li>
							<li>
								Zeitpunkte der Registrierung, der Bestätigung und der letzten
								Anmeldung sowie Sitzungsdaten des Anmeldedienstes.
							</li>
						</ul>
						<p>
							Zur Bestätigung Ihrer E-Mail-Adresse senden wir Ihnen eine E-Mail
							mit einem Bestätigungslink. Für den Versand nutzen wir den Dienst
							Brevo (Sendinblue SAS, 106 boulevard Haussmann, 75008 Paris,
							Frankreich) als Auftragsverarbeiter. Dabei werden Ihre
							E-Mail-Adresse und der Inhalt der E-Mail an Brevo übermittelt.
							Über Brevo versenden wir außerdem den Hinweis vor der Löschung
							inaktiver Konten (Abschnitt 9).{" "}
							<Open>Auftragsverarbeitungsvertrag mit Brevo bestätigen</Open>
						</p>
						<p>
							<strong className="text-foreground">Gastzugang:</strong> Sie
							können die App ohne Registrierung als Gast ausprobieren. Dann
							legen wir ein anonymes Konto ohne Namen und E-Mail-Adresse mit
							einem Depot an. Ein Gastkonto können Sie später durch Angabe einer
							E-Mail-Adresse in ein reguläres Konto umwandeln.
						</p>
						<p>
							<strong className="text-foreground">
								Sichtbarkeit für andere:
							</strong>{" "}
							Ihr Name, der Name Ihres Depots und dessen Wertentwicklung
							erscheinen in der Bestenliste und sind für andere Nutzerinnen und
							Nutzer sichtbar. Gastdepots erscheinen nicht in der Bestenliste.
							Verwenden Sie bei Bedarf einen Spitznamen oder nur Ihren Vornamen.
						</p>
						<Basis>
							Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der App gemäß den
							Nutzungsbedingungen); für den Versand der Bestätigungs-E-Mail
							ebenfalls Art. 6 Abs. 1 lit. b DSGVO.
						</Basis>
					</Section>

					<Section title="5. Nutzung im Unterricht">
						<p>
							FinanzQuest wird im Wirtschaftsunterricht eingesetzt. Lehrkräfte
							können in der App eine Lehrkraft-Rolle erhalten. Mit dieser Rolle
							sehen sie eine Übersicht der Nutzerinnen und Nutzer mit Name,
							E-Mail-Adresse, Registrierungsdatum, Anzahl der Depots, Positionen
							und Transaktionen sowie den Lernfortschritt (Punkte, Lernserien,
							abgeschlossene Lektionen). Sie können Depots einsehen, Budgets
							anpassen und Spielgeld-Prämien vergeben. Administratoren können
							darüber hinaus Konten anlegen, bearbeiten, sperren und löschen.
							Eine Aufteilung in Klassen gibt es derzeit nicht.
						</p>
						<p>
							<Open>
								Rollenverteilung mit den Schulen: Verarbeitet der Betreiber die
								Daten im Auftrag der jeweiligen Schule (Art. 28 DSGVO, dann ist
								die Schule Verantwortliche und Rechtsgrundlage Art. 6 Abs. 1
								lit. e DSGVO i. V. m. dem Schulrecht), oder ist der Betreiber
								selbst verantwortlich?
							</Open>
						</p>
						<Basis>
							Art. 6 Abs. 1 lit. b DSGVO (Durchführung der Lernplattform); Art.
							6 Abs. 1 lit. f DSGVO (berechtigtes Interesse der Lehrkräfte, den
							Lernfortschritt im Unterricht zu begleiten).
						</Basis>
					</Section>

					<Section title="6. Lernfortschritt und Spielgeld-Simulation">
						<p>Damit die App funktioniert, speichern wir zu Ihrem Konto:</p>
						<ul>
							<li>
								Lernfortschritt: Versuche je Lektion mit Start- und
								Abschlusszeit, Ergebnis und bestanden/nicht bestanden, beste
								Punktzahl, Erfahrungspunkte (XP) und Lernserien,
							</li>
							<li>
								Spielgeld-Depots: Depotname, Mitglieder, Spielgeld-Budget,
								gehaltene Positionen, Transaktionen (Wertpapier, Menge, Preis,
								Zeitpunkt), Sparpläne und die tägliche Wertentwicklung,
							</li>
							<li>Spielgeld-Prämien für abgeschlossene Lektionen.</li>
						</ul>
						<p>
							Die angezeigten Kurse stammen aus öffentlich verfügbaren
							Marktdaten, die unser Server unabhängig von Ihnen abruft. Dabei
							werden keine Nutzerdaten an Datenanbieter übermittelt.
						</p>
						<Basis>Art. 6 Abs. 1 lit. b DSGVO.</Basis>
					</Section>

					<Section title="7. Cookies und lokale Speicherung">
						<p>
							Wir verwenden ausschließlich technisch notwendige Cookies, keine
							Tracking- oder Werbe-Cookies:
						</p>
						<ul>
							<li>
								<code>sb-…-auth-token</code>: hält Sie angemeldet
								(Sitzungs-Token des Anmeldedienstes); wird beim Abmelden
								gelöscht.
							</li>
							<li>
								<code>activeDepotId</code>: merkt sich, welches Ihrer Depots
								gerade ausgewählt ist; läuft nach 24 Stunden ab.
							</li>
							<li>
								<code>sidebar_state</code>: merkt sich, ob die Seitenleiste ein-
								oder ausgeklappt ist; läuft nach 7 Tagen ab.
							</li>
						</ul>
						<Basis>
							§ 25 Abs. 2 Nr. 2 TDDDG (unbedingt erforderlich für den von Ihnen
							gewünschten Dienst); die anschließende Verarbeitung auf Art. 6
							Abs. 1 lit. b DSGVO. Eine Einwilligung ist dafür nicht
							erforderlich.
						</Basis>
					</Section>

					<Section title="8. Externe Dienste">
						<p>
							Schriftarten werden von unserem eigenen Server ausgeliefert; es
							wird keine Verbindung zu Google oder anderen Schriftanbietern
							aufgebaut.
						</p>
						<p>
							<strong className="text-foreground">Firmenlogos:</strong> Logos
							von Wertpapieren bezieht unser Server vom Dienst Parqet
							(assets.parqet.com) und liefert sie selbst an Ihren Browser aus.
							Ihr Browser baut keine Verbindung zu Parqet auf; es werden keine
							Daten über Sie an Parqet übermittelt.
						</p>
						<p>Den E-Mail-Versanddienst Brevo beschreibt Abschnitt 4.</p>
					</Section>

					<Section title="9. Speicherdauer und Löschung des Kontos">
						<ul>
							<li>
								Reguläre Konten speichern wir, solange sie bestehen. Inaktive
								Konten, in die sich zwei Jahre lang niemand angemeldet hat,
								löschen wir mit ihren Daten. Etwa 30 Tage vorher erhalten Sie
								eine Hinweis-E-Mail; eine Anmeldung genügt, um das Konto zu
								behalten. Konten mit nie bestätigter E-Mail-Adresse löschen wir
								nach zwei Jahren ohne Hinweis.
							</li>
							<li>
								Gastkonten werden nach 30 Tagen ohne Aktivität automatisch mit
								ihren Depots gelöscht.
							</li>
							<li>
								Wird ein Konto gelöscht, werden Lernfortschritt, Statistiken und
								Rollen automatisch mitgelöscht, ebenso Depots, deren einziges
								Mitglied Sie sind. Aus gemeinsamen Depots werden Sie entfernt;
								Ihre Transaktionen darin bleiben ohne Bezug zu Ihrer Person
								erhalten.
							</li>
						</ul>
						<p>
							Sie können Ihr Konto jederzeit selbst unter „Einstellungen“
							löschen und dort auch einzelne Depots löschen. Alternativ können
							Sie die Löschung per E-Mail an{" "}
							<a href="mailto:kontakt@finanzquest.app">
								kontakt@finanzquest.app
							</a>{" "}
							verlangen.
						</p>
					</Section>

					<Section title="10. Minderjährige">
						<p>
							Die App richtet sich an Schülerinnen und Schüler, die häufig
							minderjährig sind. Wir erheben deshalb nur die Daten, die für die
							Nutzung nötig sind, verzichten auf Werbung, Tracking und
							Profilbildung zu kommerziellen Zwecken und speichern keine echten
							Zahlungsdaten. Wir empfehlen, nur den Vornamen oder einen
							Spitznamen anzugeben. Kinder unter 16 Jahren sollten die App nur
							mit Zustimmung der Eltern oder im Rahmen des Unterrichts nutzen.
							Erziehungsberechtigte können die Rechte ihrer Kinder nach
							Abschnitt 11 wahrnehmen.
						</p>
					</Section>

					<Section title="11. Ihre Rechte">
						<p>Sie haben gegenüber uns das Recht auf:</p>
						<ul>
							<li>Auskunft über Ihre Daten (Art. 15 DSGVO),</li>
							<li>Berichtigung (Art. 16 DSGVO),</li>
							<li>Löschung (Art. 17 DSGVO),</li>
							<li>Einschränkung der Verarbeitung (Art. 18 DSGVO),</li>
							<li>Datenübertragbarkeit (Art. 20 DSGVO).</li>
						</ul>
						<div className="rounded-lg border border-border bg-muted/40 p-4">
							<p className="font-semibold text-foreground">
								Widerspruchsrecht nach Art. 21 DSGVO
							</p>
							<p>
								Soweit wir Ihre Daten auf Grundlage von Art. 6 Abs. 1 lit. f
								DSGVO (berechtigtes Interesse) verarbeiten, können Sie aus
								Gründen, die sich aus Ihrer besonderen Situation ergeben,
								jederzeit Widerspruch gegen diese Verarbeitung einlegen. Wir
								verarbeiten die Daten dann nicht mehr, es sei denn, wir können
								zwingende schutzwürdige Gründe nachweisen, die Ihre Interessen
								überwiegen, oder die Verarbeitung dient der Geltendmachung,
								Ausübung oder Verteidigung von Rechtsansprüchen. Ein formloser
								Hinweis an{" "}
								<a href="mailto:kontakt@finanzquest.app">
									kontakt@finanzquest.app
								</a>{" "}
								genügt.
							</p>
						</div>
						<p>
							<strong className="text-foreground">Beschwerderecht:</strong> Sie
							können sich bei einer Datenschutz-Aufsichtsbehörde beschweren
							(Art. 77 DSGVO). Für uns zuständig ist das Bayerische Landesamt
							für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach,{" "}
							<a href="https://www.lda.bayern.de">www.lda.bayern.de</a>.
						</p>
					</Section>
				</CardContent>
			</Card>
		</main>
	)
}
