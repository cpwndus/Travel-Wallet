
import { useEffect, useRef, useState } from 'react'

import type {
  Trip,
  TravelEvent,
  Reservation,
} from '../types/travel'

import {
  tripToRow,
  rowToTrip,
  eventToRow,
  rowToEvent,
  reservationToRow,
  rowToReservation,
  readRows,
  insertRow,
  updateRow,
  deleteRow,
} from '../lib/travelDatabase'

interface TravelData {
  trips: Trip[]
  events: TravelEvent[]
  reservations: Reservation[]
}

const emptyData: TravelData = {
  trips: [],
  events: [],
  reservations: [],
}

export function useTravelData(userId: string) {
  const [data, setData] =
    useState<TravelData>(emptyData)

  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(0)
  const [error, setError] = useState('')

  const current = useRef<TravelData>(emptyData)
  const queue = useRef<Promise<void>>(
    Promise.resolve()
  )

  const failed = useRef(false)
  const pendingRef = useRef(0)

  const apply = (
    updater: (old: TravelData) => TravelData
  ) => {
    current.current = updater(current.current)
    setData(current.current)
  }

  useEffect(() => {
    let active = true

    Promise.all([
      readRows('trips', userId),
      readRows('events', userId),
      readRows('reservations', userId),
    ])
      .then(([trips, events, reservations]) => {
        if (!active) return

        const result = {
          trips: trips.map(rowToTrip),
          events: events.map(rowToEvent),
          reservations:
            reservations.map(rowToReservation),
        }

        current.current = result
        setData(result)
      })
      .catch(err => {
        if (!active) return

        console.error(err)
        failed.current = true
        setError('여행 데이터를 불러오지 못했습니다.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [userId])

  const enqueue = (
    operation: () => Promise<void>
  ) => {
    pendingRef.current += 1
    setPending(pendingRef.current)

    queue.current = queue.current
      .then(async () => {
        if (failed.current) return

        await operation()
      })
      .catch(err => {
        console.error(err)
        failed.current = true

        setError(
          '데이터 저장에 실패했습니다. ' +
          '새로고침 후 저장된 정보를 확인해 주세요.'
        )
      })
      .finally(() => {
        pendingRef.current -= 1
        setPending(pendingRef.current)
      })
  }

  // =========================
  // 여행 관리
  // =========================

  const addTrip = (
    input: Omit<Trip, 'id' | 'createdAt'>
  ): Trip => {
    const trip: Trip = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }

    apply(old => ({
      ...old,
      trips: [...old.trips, trip],
    }))

    enqueue(() =>
      insertRow('trips', tripToRow(trip, userId))
    )

    return trip
  }

  const updateTrip = (
    id: string,
    input: Partial<Omit<Trip, 'id' | 'createdAt'>>
  ) => {
    const existing = current.current.trips.find(
      trip => trip.id === id
    )

    if (!existing) return

    const updated = { ...existing, ...input }

    apply(old => ({
      ...old,
      trips: old.trips.map(trip =>
        trip.id === id ? updated : trip
      ),
    }))

    enqueue(() =>
      updateRow(
        'trips',
        id,
        userId,
        tripToRow(updated, userId)
      )
    )
  }

  const deleteTrip = (id: string) => {
    apply(old => ({
      trips: old.trips.filter(
        trip => trip.id !== id
      ),
      events: old.events.filter(
        event => event.tripId !== id
      ),
      reservations: old.reservations.filter(
        reservation => reservation.tripId !== id
      ),
    }))

    enqueue(() =>
      deleteRow('trips', id, userId)
    )
  }

  // =========================
  // 일정 관리
  // =========================

  const addEvent = (
    input: Omit<TravelEvent, 'id'>
  ): TravelEvent => {
    const event: TravelEvent = {
      ...input,
      id: crypto.randomUUID(),
    }

    apply(old => ({
      ...old,
      events: [...old.events, event],
    }))

    enqueue(() =>
      insertRow(
        'events',
        eventToRow(event, userId)
      )
    )

    return event
  }

  const updateEvent = (
    id: string,
    input: Partial<Omit<TravelEvent, 'id'>>
  ) => {
    const existing = current.current.events.find(
      event => event.id === id
    )

    if (!existing) return

    const updated = { ...existing, ...input }

    apply(old => ({
      ...old,
      events: old.events.map(event =>
        event.id === id ? updated : event
      ),
    }))

    enqueue(() =>
      updateRow(
        'events',
        id,
        userId,
        eventToRow(updated, userId)
      )
    )
  }

  const deleteEvent = (id: string) => {
    apply(old => ({
      ...old,
      events: old.events.filter(
        event => event.id !== id
      ),
    }))

    enqueue(() =>
      deleteRow('events', id, userId)
    )
  }

  // =========================
  // 예약 관리
  // =========================

  const addReservation = (
    input: Omit<Reservation, 'id'>
  ): Reservation => {
    const reservation: Reservation = {
      ...input,
      id: crypto.randomUUID(),
    }

    apply(old => ({
      ...old,
      reservations: [
        ...old.reservations,
        reservation,
      ],
    }))

    enqueue(() =>
      insertRow(
        'reservations',
        reservationToRow(reservation, userId)
      )
    )

    return reservation
  }

  const updateReservation = (
    id: string,
    input: Partial<Omit<Reservation, 'id'>>
  ) => {
    const existing =
      current.current.reservations.find(
        reservation => reservation.id === id
      )

    if (!existing) return

    const updated = { ...existing, ...input }

    apply(old => ({
      ...old,
      reservations: old.reservations.map(
        reservation =>
          reservation.id === id
            ? updated
            : reservation
      ),
    }))

    enqueue(() =>
      updateRow(
        'reservations',
        id,
        userId,
        reservationToRow(updated, userId)
      )
    )
  }

  const deleteReservation = (id: string) => {
    apply(old => ({
      ...old,
      reservations: old.reservations.filter(
        reservation => reservation.id !== id
      ),
      events: old.events.filter(
        event => event.reservationId !== id
      ),
    }))

    enqueue(() =>
      deleteRow('reservations', id, userId)
    )
  }

  return {
    ...data,
    loading,
    saving: pending > 0,
    error,
    addTrip,
    updateTrip,
    deleteTrip,
    addEvent,
    updateEvent,
    deleteEvent,
    addReservation,
    updateReservation,
    deleteReservation,
  }
}
