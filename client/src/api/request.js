import { toLogin } from '../session'

const BASE = import.meta.env.VITE_API_URL ?? '/api'

// (path, { method, body? }) -> Promise<any>, redirects to login on 401
export const request = async (path, { method, body } = {}) => {
    if (!method) throw new Error(`request(${path}) needs an explicit method`)

    const res = await fetch(BASE + path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    })

    if (res.status === 401) {
        toLogin()
        return new Promise(() => {})
    }

    if (!res.ok) {
        const { error } = await res.json()
        throw new Error(error)
    }

    return res.json()
}