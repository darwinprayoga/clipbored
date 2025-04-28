"use client"

import { useState, useEffect } from "react"

/**
 * A custom hook that persists state in localStorage
 * @param key The localStorage key to use
 * @param initialValue The initial value to use if no value is found in localStorage
 * @returns A stateful value and a function to update it, just like useState
 */
export function usePersistedState<T>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void] {
  // Initialize state with value from localStorage or initialValue
  const [state, setState] = useState<T>(() => {
    if (typeof window === "undefined") {
      return initialValue
    }

    try {
      const item = localStorage.getItem(key)
      // Parse stored json or return initialValue if none
      return item ? (JSON.parse(item) as T) : initialValue
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error)
      return initialValue
    }
  })

  // Update localStorage when state changes
  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch (error) {
      console.error(`Error writing to localStorage key "${key}":`, error)
    }
  }, [key, state])

  return [state, setState]
}
