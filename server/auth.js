import { ApiError } from './errors.js'

const AUTH_URL = process.env.AUTH_URL ?? 'http://localhost:5002'
const APP = 'tasks'

// Express middleware: verifies session cookie via auth-server and attaches req.user.
export const requireUser = async (req, res, next) => {
    const response = await fetch(`${AUTH_URL}/auth/me`, {
        headers: { cookie: req.headers.cookie ?? '' },
    }).catch(() => null)

    if (!response) throw new ApiError(503, 'Sign-in is unavailable right now.')
    if (!response.ok) throw new ApiError(401, 'Sign in to continue.')

    const { user } = await response.json()

    if (user.apps.length && !user.apps.includes(APP)) {
        throw new ApiError(403, 'This account does not have access to Tasks.')
    }

    req.user = user
    next()
}
