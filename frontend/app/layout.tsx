import { Geist_Mono as FontMono, Inter, Space_Grotesk } from "next/font/google"

import "./globals.css"
import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getLocale } from "next-intl/server"
import type React from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

const spaceGroteskHeading = Space_Grotesk({
	subsets: ["latin"],
	variable: "--font-heading",
})

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = FontMono({
	subsets: ["latin"],
	variable: "--font-mono",
})

export const metadata: Metadata = {
	icons: {
		icon: { url: "/logo_favicon.svg", type: "image/svg+xml" },
	},
}

// The locale (NEXT_LOCALE cookie / Accept-Language) drives <html lang>, so the
// root reads request data and may block; pages below still stream their
// Suspense boundaries and loading.tsx skeletons.
export const instant = false

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode
}) {
	const locale = await getLocale()
	return (
		<html
			lang={locale}
			className={cn(
				fontMono.variable,
				"font-sans",
				inter.variable,
				spaceGroteskHeading.variable
			)}
			suppressHydrationWarning
		>
			<head>
				<meta
					name="viewport"
					content="width=device-width, initial-scale=1.0, viewport-fit=cover"
				/>
			</head>
			<body className="h-full max-h-screen overflow-hidden dark">
				{/*<ThemeProvider
					attribute="class"
					defaultTheme="system"
					enableSystem
					disableTransitionOnChange
				>*/}
				<NextIntlClientProvider>
					<TooltipProvider>{children}</TooltipProvider>
				</NextIntlClientProvider>
				{/*</ThemeProvider>*/}
			</body>
		</html>
	)
}
