
import { useState, useEffect } from 'react'
import type { Reservation } from '../types/travel'

const STORAGE_KEY = 'travel-wallet-reservations'

function loadReservations(): Reservation[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

export function useReservations() {
  const [reservations, setReservations] =
    useState<Reservation[]>(loadReservations)

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(reservations)
    )
  }, [reservations])

  const addReservation = (
    data: Omit<Reservation, 'id'>
  ) => {
    const reservation: Reservation = {
      ...data,
      id: crypto.randomUUID(),
    }

    setReservations(prev => [...prev, reservation])

    return reservation
  }

  const updateReservation = (
    id: string,
    data: Partial<Omit<Reservation, 'id'>>
  ) => {
    setReservations(prev =>
      prev.map(item =>
        item.id === id ? { ...item, ...data } : item
      )
    )
  }

  const deleteReservation = (id: string) => {
    setReservations(prev =>
      prev.filter(item => item.id !== id)
    )
  }

  const deleteTripReservations = (tripId: string) => {
    setReservations(prev =>
      prev.filter(item => item.tripId !== tripId)
    )
  }

  return {
    reservations,
    addReservation,
    updateReservation,
    deleteReservation,
    deleteTripReservations,
  }
}
