import { useEffect, useCallback } from 'react'

import { useCollection } from '../hooks'
import { getThemes, getItems } from '../api'
import { onChangeElsewhere } from '../sync'
import { ScheduleDataContext } from './ScheduleDataContext'

// Provides shared themes and items caches and refreshes on cross-tab changes or focus.
export const ScheduleDataProvider = ({ children }) => {
    const themes = useCollection(getThemes)
    const items = useCollection(getItems)

    const { refetch: refetchThemes } = themes
    const { refetch: refetchItems } = items

    const refresh = useCallback(() => {
        refetchThemes()
        refetchItems()
    }, [refetchThemes, refetchItems])

    useEffect(() => {
        const onVisible = () => {
            if (document.visibilityState === 'visible') refresh()
        }

        const stopListening = onChangeElsewhere(refresh)
        document.addEventListener('visibilitychange', onVisible)
        window.addEventListener('focus', onVisible)

        return () => {
            stopListening()
            document.removeEventListener('visibilitychange', onVisible)
            window.removeEventListener('focus', onVisible)
        }
    }, [refresh])

    return (
        <ScheduleDataContext.Provider value={{ themes, items }}>
            {children}
        </ScheduleDataContext.Provider>
    )
}
