export const toISODateOnly = (date: Date) => date.toISOString().slice(0, 10)
export const msPerDay = 1000 * 3600 * 24
export const getCurrentDate = () => new Date()

import { defaultLocale, type Locale } from "@/i18n/locales"

export function parseDate(dateString?: string | null): Date | null {
	if (!dateString) return null
	try {
		return new Date(dateString)
	} catch {
		return null
	}
}

export const getDateCertainDaysAgo = (days: number) => {
	const date = new Date()
	date.setUTCHours(0, 0, 0, 0)
	date.setUTCDate(date.getUTCDate() - days)
	return date
}

export const getDateOneWeekAgo = () => getDateCertainDaysAgo(7)

export const getTimeBetweenDates = (
	startDate?: Date | null,
	endDate?: Date | null
) => {
	if (!startDate || !endDate) return null

	const diffTime = Math.abs(endDate.getTime() - startDate.getTime())
	return Math.round(diffTime / msPerDay)
}

const asset_type_colors = new Map(
	Object.entries({
		bond: "var(--color-bond)",
		commodity: "var(--color-commodity)",
		crypto: "var(--color-crypto)",
		fund: "var(--color-fund)",
		stock: "var(--color-stock)",
	})
)

export function asset_type_color(asset_type: string): string | null {
	return asset_type_colors.get(asset_type) ?? null
}

// Intraday times are shown in German market time on server and client alike,
// so a server-rendered "Stand" matches the client-rendered chart.
const marketTimeZone = "Europe/Berlin"

const intlTags: Record<Locale, string> = { de: "de-DE", en: "en-GB" }

/**
 * How a chart's time axis labels its ticks: "date" (daily data), "time"
 * (one trading day), "weekdayTime" (a few days of intraday bars), "dateTime"
 * (weeks of intraday bars: date ticks, date + time in the tooltip).
 */
export type TimeAxis = "date" | "time" | "weekdayTime" | "dateTime"

function capitalize(text: string, tag: string) {
	return text.charAt(0).toLocaleUpperCase(tag) + text.slice(1)
}

function createFormatters(locale: Locale) {
	const tag = intlTags[locale]

	const numberFormat = Intl.NumberFormat(tag, {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	})

	const dateFormat = Intl.DateTimeFormat(tag, {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	})

	/** Day without time, e.g. "24.11.2026". */
	const dayFormat = Intl.DateTimeFormat(tag, {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	})

	/** Signed percentage from a ratio (0.05 -> "+5,0 %"). */
	const signedPercentFormat = Intl.NumberFormat(tag, {
		style: "percent",
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
		signDisplay: "exceptZero",
	})

	/** Signed currency amount, e.g. "+12,30 €". */
	const signedCurrencyFormat = Intl.NumberFormat(tag, {
		style: "currency",
		currency: "EUR",
		signDisplay: "exceptZero",
	})

	/** Share count, up to 4 decimals (fractional shares), e.g. "0,2571". */
	const sharesFormat = Intl.NumberFormat(tag, {
		minimumFractionDigits: 0,
		maximumFractionDigits: 4,
	})

	/** Unsigned percentage from a ratio (0.256 -> "25,6 %"). */
	const percentFormat = Intl.NumberFormat(tag, {
		style: "percent",
		minimumFractionDigits: 0,
		maximumFractionDigits: 1,
	})

	/** Whole euros when possible: "1.234 €" / "€1,234". */
	const currencyFormat = Intl.NumberFormat(tag, {
		style: "currency",
		minimumFractionDigits: 0,
		currency: "EUR",
		currencyDisplay: "symbol",
	})

	/** Always two decimals: "1.234,00 €". */
	const currencyFormatFixedLength = Intl.NumberFormat(tag, {
		style: "currency",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
		currency: "EUR",
		currencyDisplay: "symbol",
	})

	const compactOptions = {
		notation: "compact",
		maximumFractionDigits: 1,
	} as const
	const compactNumberFormat = Intl.NumberFormat(tag, compactOptions)

	/**
	 * 1.37e11, "USD" -> "137 Mrd. $" (de) / "$137B" (en); without (or with an
	 * unknown) currency only the number. null for missing values.
	 */
	function compactMoneyString(
		amount: number | null | undefined,
		currency?: string | null
	): string | null {
		if (amount == null || !Number.isFinite(amount)) return null
		const code = currency?.trim()
		if (code) {
			try {
				return Intl.NumberFormat(tag, {
					...compactOptions,
					style: "currency",
					currency: code,
				}).format(amount)
			} catch {
				// not an ISO currency code: number only
			}
		}
		return compactNumberFormat.format(amount)
	}

	const percentOneFormat = Intl.NumberFormat(tag, {
		style: "percent",
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
	})
	const percentPreciseFormat = Intl.NumberFormat(tag, {
		style: "percent",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})
	const decimalFormat = Intl.NumberFormat(tag, { maximumFractionDigits: 1 })
	const decimal2Format = Intl.NumberFormat(tag, {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})
	const integerFormat = Intl.NumberFormat(tag, { maximumFractionDigits: 0 })
	const longDateFormat = Intl.DateTimeFormat(tag, {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	})

	const finite = (v: number | null | undefined): v is number =>
		v != null && Number.isFinite(v)

	/** 0.071 -> "7,1 %"; null for missing values. */
	const fmtPercent = (v: number | null | undefined) =>
		finite(v) ? percentOneFormat.format(v) : null
	/** TER: 0.0007 -> "0,07 %" */
	const fmtPercentPrecise = (v: number | null | undefined) =>
		finite(v) ? percentPreciseFormat.format(v) : null
	/** 0.071 -> "+7,1 %" */
	const fmtSignedPercent = (v: number | null | undefined) =>
		finite(v) ? signedPercentFormat.format(v) : null
	const fmtDecimal = (v: number | null | undefined) =>
		finite(v) ? decimalFormat.format(v) : null
	const fmtDecimal2 = (v: number | null | undefined) =>
		finite(v) ? decimal2Format.format(v) : null
	const fmtInteger = (v: number | null | undefined) =>
		finite(v) ? integerFormat.format(v) : null

	const fixedFormats = new Map<string, Intl.NumberFormat>()
	/**
	 * Exactly `digits` fraction digits: (1.5, 2) -> "1,50"; "percent" takes a
	 * ratio: (0.071, 1, "percent") -> "7,1 %".
	 */
	function fmtFixed(
		v: number,
		digits: number,
		style: "decimal" | "percent" = "decimal"
	): string {
		const key = `${style}:${digits}`
		let format = fixedFormats.get(key)
		if (!format) {
			format = Intl.NumberFormat(tag, {
				style,
				minimumFractionDigits: digits,
				maximumFractionDigits: digits,
			})
			fixedFormats.set(key, format)
		}
		return format.format(v)
	}

	/** "2009-09-25" -> "25. September 2009" */
	function fmtDate(iso: string | null | undefined) {
		if (!iso) return null
		const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`)
		return Number.isNaN(d.getTime()) ? null : longDateFormat.format(d)
	}

	const monthYearFormat = Intl.DateTimeFormat(tag, {
		month: "short",
		year: "2-digit",
		timeZone: marketTimeZone,
	})

	const compactDayMonthFormat = Intl.DateTimeFormat(tag, {
		day: "2-digit",
		month: "2-digit",
		timeZone: marketTimeZone,
	})

	const timeFormat = Intl.DateTimeFormat(tag, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: marketTimeZone,
	})

	const weekdayTimeFormat = Intl.DateTimeFormat(tag, {
		weekday: "short",
		hour: "2-digit",
		minute: "2-digit",
		timeZone: marketTimeZone,
	})

	const marketDateFormat = Intl.DateTimeFormat(tag, {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		timeZone: marketTimeZone,
	})

	// Weekday names follow the viewer's local day (Date#getDay), as before.
	const weekdayLong = Intl.DateTimeFormat(tag, { weekday: "long" })
	const weekdayShort = Intl.DateTimeFormat(tag, { weekday: "short" })
	const relativeFormat = new Intl.RelativeTimeFormat(tag, { numeric: "auto" })

	const decimalSeparator = locale === "de" ? "," : "."
	const groupSeparator = locale === "de" ? "." : ","

	const formatDate = (date: Date) => dateFormat.format(date)

	const formatDateString = (dateString: string) =>
		formatDate(new Date(dateString))

	const toAbsoluteTimeString = (date: Date, timeZone?: string) =>
		date.toLocaleDateString(tag, { timeZone })

	/** "heute" / "gestern" / weekday / "vor 9 Tagen" (localized by Intl). */
	function relativeDateString(
		date: Date,
		absolute: "necessary" | "never" = "necessary"
	): string {
		const diff = getTimeBetweenDates(new Date(), date) as number

		if (diff <= 1) return relativeFormat.format(0, "day")
		if (diff === 2) return relativeFormat.format(-1, "day")
		if (diff < 7) return weekdayLong.format(date)

		if (absolute === "necessary" && diff > 30) {
			return date.toLocaleDateString(tag)
		}

		return relativeFormat.format(-(diff - 1), "day")
	}

	/**
	 * Capitalized "Heute" / "Gestern" / "Vor 9 Tagen" for `date` relative to
	 * `reference` (e.g. a scenario's date) instead of now, by calendar day (UTC).
	 */
	function relativeDayLabel(date: Date, reference: Date): string {
		const day = (d: Date) =>
			Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
		const days = Math.round((day(date) - day(reference)) / msPerDay)
		return capitalize(relativeFormat.format(days, "day"), tag)
	}

	/**
	 * Short chart-axis label: "Heute", "Gestern", the weekday within a week,
	 * "20.11." within about a year, "Nov. 25" before that. With
	 * absolute = "never", older dates stay "20.11." as well.
	 */
	function relativeDateStringCompact(
		date: Date,
		absolute: "necessary" | "never" = "necessary"
	): string {
		const diff = getTimeBetweenDates(new Date(), date) as number

		if (diff <= 1) return capitalize(relativeFormat.format(0, "day"), tag)
		if (diff === 2) return capitalize(relativeFormat.format(-1, "day"), tag)
		if (diff < 7) return weekdayShort.format(date).replace(/\.$/, "")

		if (absolute === "necessary" && diff > 330) {
			return monthYearFormat.format(date)
		}

		return compactDayMonthFormat.format(date)
	}

	/** "HH:MM" in market time. */
	const toTimeString = (date: Date) => timeFormat.format(date)

	/** "Mo., HH:MM" in market time — for multi-day intraday axes. */
	const toWeekdayTimeString = (date: Date) => weekdayTimeFormat.format(date)

	/** "DD.MM.YYYY, HH:MM" in market time. */
	const toDateTimeString = (date: Date) =>
		`${marketDateFormat.format(date)}, ${timeFormat.format(date)}`

	/**
	 * Display string for the time a price is valid as of: "HH:MM" if it is from
	 * today, otherwise the date. A daily close is valid as of midnight UTC after
	 * its day (see api.daily_price_as_of), so that case shows the close's day.
	 */
	function quoteTimeString(date: Date): string {
		const isDailyClose =
			date.getUTCHours() === 0 &&
			date.getUTCMinutes() === 0 &&
			date.getUTCSeconds() === 0 &&
			date.getUTCMilliseconds() === 0
		if (isDailyClose) {
			return toAbsoluteTimeString(new Date(date.getTime() - msPerDay), "UTC")
		}
		if (marketDateFormat.format(date) === marketDateFormat.format(new Date())) {
			return toTimeString(date)
		}
		return toDateTimeString(date)
	}

	function timeAxisTick(timestamp: string, axis: TimeAxis = "date") {
		const date = new Date(timestamp)
		if (axis === "time") return toTimeString(date)
		if (axis === "weekdayTime") return toWeekdayTimeString(date)
		if (axis === "dateTime") return compactDayMonthFormat.format(date)
		return relativeDateStringCompact(date)
	}

	function timeAxisLabel(timestamp: string, axis: TimeAxis = "date") {
		const date = new Date(timestamp)
		return axis === "date" ? toAbsoluteTimeString(date) : toDateTimeString(date)
	}

	/**
	 * Parses a user-typed decimal ("1.234,56", "1234,5", "0.25" in de) to a
	 * number. NaN for empty or invalid input.
	 */
	function parseDecimalInput(text: string): number {
		const t = text.trim().replace(/\s/g, "")
		if (!/^[\d.,]+$/.test(t)) return Number.NaN
		const dec = decimalSeparator
		const grp = groupSeparator
		if (t.includes(dec)) {
			if (t.indexOf(dec) !== t.lastIndexOf(dec)) return Number.NaN
			return Number(t.split(grp).join("").replace(dec, "."))
		}
		// "1.000" / "1.234.567" are thousands separators (de)
		const grouped = new RegExp(`^\\d{1,3}(\\${grp}\\d{3})+$`)
		if (grouped.test(t)) return Number(t.split(grp).join(""))
		return Number(t)
	}

	/** Number for an input field: locale decimal separator, no grouping, trimmed zeros. */
	function formatDecimalInput(value: number, maxDigits: number): string {
		if (!Number.isFinite(value)) return ""
		return value.toLocaleString(tag, {
			useGrouping: false,
			maximumFractionDigits: maxDigits,
		})
	}

	return {
		locale,
		numberFormat,
		dateFormat,
		dayFormat,
		signedPercentFormat,
		signedCurrencyFormat,
		sharesFormat,
		percentFormat,
		currencyFormat,
		currencyFormatFixedLength,
		compactMoneyString,
		fmtPercent,
		fmtPercentPrecise,
		fmtSignedPercent,
		fmtDecimal,
		fmtDecimal2,
		fmtInteger,
		fmtFixed,
		fmtDate,
		relativeDayLabel,
		formatDate,
		formatDateString,
		toAbsoluteTimeString,
		relativeDateString,
		relativeDateStringCompact,
		toTimeString,
		toWeekdayTimeString,
		toDateTimeString,
		quoteTimeString,
		timeAxisTick,
		timeAxisLabel,
		parseDecimalInput,
		formatDecimalInput,
	}
}

export type Formatters = ReturnType<typeof createFormatters>

const formattersByLocale = new Map<Locale, Formatters>()

/** Display formatters for a locale (EUR, Europe/Berlin), cached per locale. */
export function getFormatters(locale: Locale): Formatters {
	let formatters = formattersByLocale.get(locale)
	if (!formatters) {
		formatters = createFormatters(locale)
		formattersByLocale.set(locale, formatters)
	}
	return formatters
}

// --- Deprecated German-bound aliases; use getFormatters / useFormatters ---

const de = getFormatters(defaultLocale)

/** @deprecated use getFormatters */
export const numberFormat = de.numberFormat
/** @deprecated use getFormatters */
export const dateFormat = de.dateFormat
/** @deprecated use getFormatters */
export const dayFormat = de.dayFormat
/** @deprecated use getFormatters */
export const signedPercentFormat = de.signedPercentFormat
/** @deprecated use getFormatters */
export const signedCurrencyFormat = de.signedCurrencyFormat
/** @deprecated use getFormatters */
export const sharesFormat = de.sharesFormat
/** @deprecated use getFormatters */
export const percentFormat = de.percentFormat
/** @deprecated use getFormatters */
export const currencyFormat = de.currencyFormat
/** @deprecated use getFormatters */
export const formatDate = de.formatDate
/** @deprecated use getFormatters */
export const formatDateString = de.formatDateString
/** @deprecated use getFormatters */
export const toAbsoluteTimeString = de.toAbsoluteTimeString
/** @deprecated use getFormatters */
export const relativeDateString = de.relativeDateString
/** @deprecated use getFormatters */
export const relativeDateStringCompact = de.relativeDateStringCompact
/** @deprecated use getFormatters */
export const toTimeString = de.toTimeString
/** @deprecated use getFormatters */
export const toWeekdayTimeString = de.toWeekdayTimeString
/** @deprecated use getFormatters */
export const toDateTimeString = de.toDateTimeString
/** @deprecated use getFormatters */
export const quoteTimeString = de.quoteTimeString
/** @deprecated use getFormatters */
export const timeAxisTick = de.timeAxisTick
/** @deprecated use getFormatters */
export const timeAxisLabel = de.timeAxisLabel
/** @deprecated use getFormatters */
export const parseDecimalInput = de.parseDecimalInput
/** @deprecated use getFormatters */
export const formatDecimalInput = de.formatDecimalInput

/** Start (00:00 UTC) of the trading day `days` weekdays back, today = 1. */
export function startOfTradingDaysAgo(days: number, now = new Date()): Date {
	const date = new Date(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
	)
	let remaining = days
	for (;;) {
		const weekday = date.getUTCDay()
		if (weekday !== 0 && weekday !== 6 && --remaining <= 0) return date
		date.setUTCDate(date.getUTCDate() - 1)
	}
}

/** Rounds down to `digits` decimals, tolerating float noise (0.29 * 100 = 28.999...). */
export const floorTo = (value: number, digits: number) => {
	const f = 10 ** digits
	return Math.floor(value * f + 1e-9) / f
}

/** Rounds up to `digits` decimals, tolerating float noise. */
export const ceilTo = (value: number, digits: number) => {
	const f = 10 ** digits
	return Math.ceil(value * f - 1e-9) / f
}

/** Abbreviated plain number (1.2k, 3M); not locale-aware. "-" for 0/missing. */
export function to_display_string(
	amount: number | null,
	absolute?: boolean,
	dec_places = 3,
	abbreviate = true
): string {
	if (
		amount === 0 ||
		amount === null ||
		amount === undefined ||
		Number.isNaN(amount)
	) {
		return "-"
	}

	if (!abbreviate) {
		return (absolute ? Math.abs(amount) : amount).toFixed(dec_places)
	}

	const sign = absolute ? 1 : Math.sign(amount)
	const money_amount: number = Math.abs(amount)

	if (money_amount < 1) {
		return (money_amount * sign).toFixed(dec_places)
	}

	const abbreviations: Map<number, string> = new Map([
		[1, ""],
		[1000, "k"],
		[1000 * 1000, "M"],
		[1000 * 1000 * 1000, "B"],
	])

	let display_string = ""
	let biggest_divisor = 0
	let biggest_short = ""

	const pre_round_fac = 10 ** dec_places

	for (const [divisor, short] of abbreviations) {
		if (biggest_divisor < divisor && money_amount >= divisor) {
			biggest_divisor = divisor
			biggest_short = short
		}
	}

	display_string = `${
		(Math.round((money_amount / biggest_divisor) * pre_round_fac) /
			pre_round_fac) *
		sign
	}${biggest_short}`

	return display_string
}
