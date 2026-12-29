import { useState } from 'react'
import { useNotifications } from '../notifications'
import { announceChange } from '../sync'

// (asyncFn) -> { mutate, loading }, runs write and surfaces errors via notifications
export const useMutation = (asyncFn) => {
    const [loading, setLoading] = useState(false)
    const { notify } = useNotifications()

    const mutate = async (...args) => {
        setLoading(true)

        try {
            const result = await asyncFn(...args)
            announceChange()
            return result
        }
        catch (err) {
            notify(err.message)
            return null
        }
        finally {
            setLoading(false)
        }
    }

    return { mutate, loading }
}