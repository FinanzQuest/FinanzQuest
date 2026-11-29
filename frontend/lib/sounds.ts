export type SoundName =
	| "buy"
	| "sell"
	| "lesson_complete"
	| "lesson_correct"
	| "lesson_wrong"
	| "reward"

const KEY = "sounds_enabled"
const cache = new Map<SoundName, HTMLAudioElement>()

/** Sounds are on unless the user switched them off (stored per browser). */
export function isSoundEnabled(): boolean {
	try {
		return localStorage.getItem(KEY) !== "0"
	} catch {
		return true
	}
}

export function setSoundEnabled(enabled: boolean) {
	try {
		localStorage.setItem(KEY, enabled ? "1" : "0")
	} catch {}
}

export function playSound(name: SoundName) {
	if (typeof window === "undefined" || !isSoundEnabled()) return
	try {
		let audio = cache.get(name)
		if (!audio) {
			audio = new Audio(`/sounds/${name}.ogg`)
			cache.set(name, audio)
		}
		audio.currentTime = 0
		audio.play().catch(() => {})
	} catch {}
}
