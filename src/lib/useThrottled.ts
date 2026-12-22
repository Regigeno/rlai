import { useEffect, useRef, useState } from 'react'

/** Follows `value`, but changes at most once per `intervalMs`. The final value always arrives. */
export function useThrottled<T>(value: T, intervalMs: number): T {
  const [shown, setShown] = useState(value)
  const lastChange = useRef(0)

  useEffect(() => {
    const wait = Math.max(0, lastChange.current + intervalMs - performance.now())
    const timer = setTimeout(() => {
      lastChange.current = performance.now()
      setShown(value)
    }, wait)
    return () => clearTimeout(timer)
  }, [value, intervalMs])

  return shown
}
