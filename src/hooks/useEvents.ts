
import { useState, useEffect } from 'react'
import type { TravelEvent } from '../types/travel'

const STORAGE_KEY = 'travel-wallet-events'

function loadEvents(): TravelEvent[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

export function useEvents() {
  const [events, setEvents] =
    useState<TravelEvent[]>(loadEvents)

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(events)
    )
  }, [events])

  const addEvent = (
    data: Omit<TravelEvent, 'id'>
  ) => {
    const newEvent: TravelEvent = {
      ...data,
      id: crypto.randomUUID(),
    }

    setEvents(prev => [...prev, newEvent])

    return newEvent
  }

  const updateEvent = (
    id: string,
    data: Partial<Omit<TravelEvent, 'id'>>
  ) => {
    setEvents(prev =>
      prev.map(event =>
        event.id === id
          ? { ...event, ...data }
          : event
      )
    )
  }

  const deleteEvent = (id: string) => {
    setEvents(prev =>
      prev.filter(event => event.id !== id)
    )
  }

  const deleteTripEvents = (tripId: string) => {
    setEvents(prev =>
      prev.filter(event => event.tripId !== tripId)
    )
  }

  return {
    events,
    addEvent,
    updateEvent,
    deleteEvent,
    deleteTripEvents,
  }
}
