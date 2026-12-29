// (call: toolCall) -> string, short summary of a completed tool call
const describeCall = (call) => {
    const args = Object.entries(JSON.parse(call.function.arguments || '{}'))
        .filter(([, value]) => typeof value !== 'object')
        .map(([field, value]) => `${field}: ${value}`)

    return args.length ? `Used ${call.function.name} (${args.join(', ')})` : `Used ${call.function.name}`
}

// (messages) -> { key, kind: 'user' | 'agent' | 'tool', text }[]
export const toBubbles = (messages) => {
    const answered = new Set(messages.map(message => message.tool_call_id).filter(Boolean))
    const bubbles = []

    messages.forEach((message, index) => {
        if (message.role === 'user') {
            bubbles.push({ key: `${index}`, kind: 'user', text: message.content })
            return
        }

        if (message.role !== 'assistant') return

        if (message.content) bubbles.push({ key: `${index}-text`, kind: 'agent', text: message.content })

        message.tool_calls
            ?.filter(call => answered.has(call.id))
            .forEach((call, order) => bubbles.push({ key: `${index}-${order}`, kind: 'tool', text: describeCall(call) }))
    })

    return bubbles
}
