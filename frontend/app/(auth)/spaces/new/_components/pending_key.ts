// The setup key survives the login/signup detour in sessionStorage. Every
// access is guarded: storage can throw (private windows, blocked site data).

const KEY = "fq_space_setup_key"
const RESUMED = "fq_space_setup_resumed"

export function readPendingKey(): string | null {
	try {
		return sessionStorage.getItem(KEY)
	} catch {
		return null
	}
}

export function storePendingKey(token: string) {
	try {
		sessionStorage.setItem(KEY, token)
	} catch {}
}

export function clearPendingKey() {
	try {
		sessionStorage.removeItem(KEY)
		sessionStorage.removeItem(RESUMED)
	} catch {}
}

/** True once per tab session, so abandoning the wizard is not a trap. */
export function takeResumeTicket(): boolean {
	try {
		if (!sessionStorage.getItem(KEY) || sessionStorage.getItem(RESUMED)) {
			return false
		}
		sessionStorage.setItem(RESUMED, "1")
		return true
	} catch {
		return false
	}
}
