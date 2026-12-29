import { rateLimit, MINUTE } from 'express-rate-limit'

const byUser = (req) => req.user.id

const shared = {
    keyGenerator: byUser,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
}

export const agentLimiter = rateLimit({
    ...shared,
    windowMs: 15 * MINUTE,
    limit: 30,
    message: { error: 'The assistant is resting. Try again in a few minutes.' },
})

export const writeLimiter = rateLimit({
    ...shared,
    windowMs: 15 * MINUTE,
    limit: 200,
    skip: (req) => req.method === 'GET',
    message: { error: 'Too many changes at once. Give it a moment.' },
})
