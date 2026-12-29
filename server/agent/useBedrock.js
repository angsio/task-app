import { ApiError } from '../errors.js'

const TOKEN = process.env.AWS_MODELS_TOKEN
const CHAT_URL = process.env.CHAT_URL
const EMBED_URL = process.env.EMBED_URL

const REASONING_EFFORT = 'medium'

const LOST_REPLY = 'I lost my train of thought there. Ask me again and I will pick it up.'

// (content: string) -> string, removes complete or truncated <reasoning> tags
const stripReasoning = (content) => {
    let text = (content ?? '').replace(/<reasoning>[\s\S]*?<\/reasoning>/g, '')

    const close = text.lastIndexOf('</reasoning>')
    if (close !== -1) text = text.slice(close + '</reasoning>'.length)

    const open = text.indexOf('<reasoning>')
    if (open !== -1) text = text.slice(0, open)

    return text.trim()
}

// (subject: string, status?: number) -> ApiError(502)
const unreachable = (subject, status) => {
    const failed = new ApiError(502, `${subject} is unreachable.`)
    if (status !== undefined) failed.upstreamStatus = status

    return failed
}

// (subject: string, cause?: Error) -> ApiError(502)
const unusable = (subject, cause) => {
    const failed = new ApiError(502, `${subject} returned an unusable response.`)
    failed.upstreamStatus = 'malformed'
    if (cause) failed.cause = cause

    return failed
}

// (url: string, body: object, subject: string) -> Promise<object>
const post = async (url, body, subject) => {
    let response

    try {
        response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${TOKEN}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        })
    } catch (error) {
        const failed = unreachable(subject)
        failed.cause = error

        throw failed
    }

    if (!response.ok) throw unreachable(subject, response.status)

    try {
        return await response.json()
    } catch (error) {
        throw unusable(subject, error)
    }
}

// (messages, tools) -> Promise<{ message, usage, model, finish }>
export const chat = async (messages, tools) => {
    const data = await post(CHAT_URL, { messages, tools, reasoning_effort: REASONING_EFFORT }, 'The agent')
    const choice = data.choices?.[0]

    if (!choice?.message) throw unusable('The agent')

    const content = stripReasoning(choice.message.content)
    const tooling = Boolean(choice.message.tool_calls?.length)

    return {
        message: { ...choice.message, content: content || (tooling ? '' : LOST_REPLY) },
        usage: data.usage,
        model: data.model ?? null,
        finish: choice.finish_reason ?? null,
    }
}

// (text: string) -> Promise<number[]>, returns embedding vector
export const embed = async (text) => {
    const data = await post(EMBED_URL, { inputText: text }, 'The embedding model')

    if (!Array.isArray(data.embedding)) throw unusable('The embedding model')

    return data.embedding
}
