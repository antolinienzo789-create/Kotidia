import { useEffect, useState } from 'react'

const minute = (d: Date) => Math.floor(d.getTime() / 60000)

// Date courante, rafraîchie à chaque minute et au retour sur l'onglet (changement de jour à minuit)
export function useNow() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const refresh = () =>
      setNow((prev) => (minute(prev) === minute(new Date()) ? prev : new Date()))
    const timer = setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return now
}