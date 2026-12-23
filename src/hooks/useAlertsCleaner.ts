import { useCallback } from "react"
import { AlertProps } from "../components/Alert/AlertComponent"

type ClearAlertsProps = {
    keysToRemove: Array<string>
    setAlertsList: (callback: (value: Record<string, AlertProps>) => Record<string, AlertProps>) => void
}

export const useAlertsCleaner = () => {
    const alertsCleaner = useCallback(({ keysToRemove, setAlertsList }: ClearAlertsProps) => {
        keysToRemove.forEach((key) => setTimeout(() => {
            setAlertsList(prev => ({ ...prev, ...(prev?.[key] && { [key]: { ...prev?.[key], isOpen: false } }) }))
        }, 5000))
    }, [])
    return { alertsCleaner }
}