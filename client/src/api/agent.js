import { request } from './request'

// (messages, approved?) -> Promise<{ messages, pending, documents, removed }>
export const sendTurn = (messages, approved) => request('/agent', {
    method: 'POST',
    body: { messages, approved, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }
})
