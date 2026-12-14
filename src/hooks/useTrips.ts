
import { useState, useEffect } from 'react'
import type { Trip } from '../types/travel'

const STORAGE_KEY = 'travel-wallet-trips'

function loadTrips(): Trip[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

export function useTrips() {
  const [trips, setTrips] = useState<Trip[]>(loadTrips)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trips))
  }, [trips])

  const addTrip = (
    data: Omit<Trip, 'id' | 'createdAt'>
  ) => {
    const newTrip: Trip = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }

    setTrips(prev => [...prev, newTrip])
    return newTrip
  }

  const updateTrip = (
    id: string,
    data: Partial<Omit<Trip, 'id' | 'createdAt'>>
  ) => {
    setTrips(prev =>
      prev.map(trip =>
        trip.id === id ? { ...trip, ...data } : trip
      )
    )
  }

  const deleteTrip = (id: string) => {
    setTrips(prev =>
      prev.filter(trip => trip.id !== id)
    )
  }

  return {
    trips,
    addTrip,
    updateTrip,
    deleteTrip,
  }
}
