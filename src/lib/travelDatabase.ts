
import { supabase } from './supabase'

import type {
  Trip,
  TravelEvent,
  Reservation,
} from '../types/travel'

export type TableName =
  | 'trips'
  | 'events'
  | 'reservations'

type Row = Record<string, unknown>

export function tripToRow(
  trip: Trip,
  userId: string
): Row {
  return {
    id: trip.id,
    user_id: userId,
    title: trip.title,
    destination: trip.destination,
    start_date: trip.startDate,
    end_date: trip.endDate,
    emoji: trip.emoji,
    color: trip.color,
    created_at: trip.createdAt,
  }
}

export function rowToTrip(row: Row): Trip {
  return {
    id: String(row.id),
    title: String(row.title),
    destination: String(row.destination),
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    emoji: String(row.emoji),
    color: String(row.color),
    createdAt: String(row.created_at),
  }
}

export function eventToRow(
  event: TravelEvent,
  userId: string
): Row {
  return {
    id: event.id,
    user_id: userId,
    trip_id: event.tripId,
    reservation_id: event.reservationId ?? null,
    title: event.title,
    start_time: event.start,
    end_time: event.end,
    category: event.category,
    location: event.location ?? null,
    latitude: event.latitude ?? null,
    longitude: event.longitude ?? null,
    locked: event.locked,
    notes: event.notes ?? null,
  }
}

export function rowToEvent(row: Row): TravelEvent {
  return {
    id: String(row.id),
    tripId: String(row.trip_id),
    title: String(row.title),
    start: String(row.start_time),
    end: String(row.end_time),
    category: row.category as TravelEvent['category'],
    reservationId: row.reservation_id == null
      ? undefined
      : String(row.reservation_id),
    location: row.location == null
      ? undefined
      : String(row.location),
    latitude: row.latitude == null
      ? undefined
      : Number(row.latitude),
    longitude: row.longitude == null
      ? undefined
      : Number(row.longitude),
    locked: Boolean(row.locked),
    notes: row.notes == null
      ? undefined
      : String(row.notes),
  }
}

export function reservationToRow(
  reservation: Reservation,
  userId: string
): Row {
  return {
    id: reservation.id,
    user_id: userId,
    trip_id: reservation.tripId,
    title: reservation.title,
    category: reservation.category,
    platform: reservation.platform,
    confirmation_number:
      reservation.confirmationNumber ?? null,
    start_date: reservation.startDate,
    end_date: reservation.endDate ?? null,
    price: reservation.price ?? null,
    currency: reservation.currency ?? 'KRW',
    cancellation_deadline:
      reservation.cancellationDeadline ?? null,
    booking_url: reservation.bookingUrl ?? null,
    voucher_url: reservation.voucherUrl ?? null,
    status: reservation.status,
    notes: reservation.notes ?? null,

    // 예약 장소 및 좌표 저장
    location: reservation.location ?? null,
    latitude: reservation.latitude ?? null,
    longitude: reservation.longitude ?? null,
  }
}

export function rowToReservation(
  row: Row
): Reservation {
  const optionalString = (value: unknown) =>
    value == null ? undefined : String(value)

  return {
    id: String(row.id),
    tripId: String(row.trip_id),
    title: String(row.title),
    category:
      row.category as Reservation['category'],
    platform: String(row.platform),
    confirmationNumber:
      optionalString(row.confirmation_number),
    startDate: String(row.start_date),
    endDate: optionalString(row.end_date),
    price: row.price == null
      ? undefined
      : Number(row.price),
    currency: optionalString(row.currency),
    cancellationDeadline:
      optionalString(row.cancellation_deadline),
    bookingUrl: optionalString(row.booking_url),
    voucherUrl: optionalString(row.voucher_url),
    status: row.status as Reservation['status'],
    notes: optionalString(row.notes),

    // 예약 장소 및 좌표 불러오기
    location: optionalString(row.location),
    latitude: row.latitude == null
      ? undefined
      : Number(row.latitude),
    longitude: row.longitude == null
      ? undefined
      : Number(row.longitude),
  }
}

export async function readRows(
  table: TableName,
  userId: string
): Promise<Row[]> {
  const rows: Row[] = []
  const pageSize = 500

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order('id')
      .range(from, from + pageSize - 1)

    if (error) throw error

    rows.push(...(data ?? []))

    if (!data || data.length < pageSize) break
  }

  return rows
}

export async function insertRow(
  table: TableName,
  row: Row
) {
  const { error } = await supabase
    .from(table)
    .insert(row)
    .select('id')
    .single()

  if (error) throw error
}

export async function updateRow(
  table: TableName,
  id: string,
  userId: string,
  row: Row
) {
  const { error } = await supabase
    .from(table)
    .update(row)
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .single()

  if (error) throw error
}

export async function deleteRow(
  table: TableName,
  id: string,
  userId: string
) {
  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', id)
    .eq('user_id', userId)

  if (error) throw error
}
