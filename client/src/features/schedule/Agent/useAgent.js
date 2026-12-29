import { useState } from 'react'

import { sendTurn } from '../../../api'
import { useMutation } from '../../../hooks'
import { useItems, useThemes } from '../../../data'

const isItem = (doc) => Boolean(doc.itemType)

// () -> { messages, pending, busy, ask, approve, decline }, syncs agent mutations into local caches
export const useAgent = () => {
    const [messages, setMessages] = useState([])
    const [pending, setPending] = useState([])

    const { mutate: sendTurnMutation, loading: busy } = useMutation(sendTurn)
    const { upsert: upsertItem, remove: removeItem } = useItems()
    const { upsert: upsertTheme, remove: removeTheme } = useThemes()

    const take = (turn) => {
        setMessages(turn.messages)
        setPending(turn.pending)

        upsertItem(...turn.documents.filter(isItem))
        upsertTheme(...turn.documents.filter(doc => !isItem(doc)))
        removeItem(...turn.removed.filter(isItem))
        removeTheme(...turn.removed.filter(doc => !isItem(doc)))
    }

    const ask = async (text) => {
        const asked = [...messages, { role: 'user', content: text }]
        setMessages(asked)
        setPending([])

        const turn = await sendTurnMutation(asked)
        if (turn) take(turn)
    }

    const answer = async (approved) => {
        const turn = await sendTurnMutation(messages, approved)
        if (turn) take(turn)
    }

    return {
        messages,
        pending,
        busy,
        ask,
        approve: () => answer(true),
        decline: () => answer(false),
    }
}
