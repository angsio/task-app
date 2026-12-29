const AUTH = import.meta.env.VITE_AUTH_URL ?? 'http://localhost:5175'

// () -> never returns; the page leaves for the sign-in screen and comes back here.
export const toLogin = () => {
    window.location.href = `${AUTH}/login?next=${encodeURIComponent(window.location.href)}`
}

// () -> Promise<boolean>, checks if session is active (returns true on network failure)
export const stillSignedIn = async () => {
    try {
        const response = await fetch(`${AUTH}/auth/me`, { credentials: 'include' })
        return response.ok
    } catch {
        return true
    }
}
