import { useEffect } from 'react'

import { stillSignedIn, toLogin } from '../session'

// Redirects to login on tab focus if the session ended elsewhere.
export const useSessionWatch = () => {
    useEffect(() => {
        const check = async () => {
            if (document.visibilityState !== 'visible') return
            if (!await stillSignedIn()) toLogin()
        }

        document.addEventListener('visibilitychange', check)
        window.addEventListener('focus', check)

        return () => {
            document.removeEventListener('visibilitychange', check)
            window.removeEventListener('focus', check)
        }
    }, [])
}
