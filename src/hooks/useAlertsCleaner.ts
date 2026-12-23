import { useCallback, useEffect, useRef } from "react"
import { AlertProps } from "../components/Alert/AlertComponent"

type ClearAlertsProps = {
    keysToRemove: Array<string>
    setAlertsList: (callback: (value: Record<string, AlertProps>) => Record<string, AlertProps>) => void
}

export const useAlertsCleaner = () => {
    const timers = useRef(new Map<string, number>())

    useEffect(() => {
        const pending = timers.current
        return () => {
            pending.forEach(timer => window.clearTimeout(timer))
            pending.clear()
        }
    }, [])

    const alertsCleaner = useCallback(({ keysToRemove, setAlertsList }: ClearAlertsProps) => {
        keysToRemove.forEach((key) => {
            window.clearTimeout(timers.current.get(key))
            const timer = window.setTimeout(() => {
                timers.current.delete(key)
                setAlertsList(prev => ({ ...prev, ...(prev?.[key] && { [key]: { ...prev?.[key], isOpen: false } }) }))
            }, 5000)
            timers.current.set(key, timer)
        })
    }, [])
    return { alertsCleaner }
}