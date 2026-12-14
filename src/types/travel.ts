export interface Trip {
  id: string
  title: string
  destination: string
  startDate: string
  endDate: string
  emoji: string
  color: string
  createdAt: string
}

export interface TravelEvent {
  id: string
  tripId: string
  title: string
  start: string
  end: string
  category:
    | 'flight'
    | 'train'
    | 'hotel'
    | 'activity'
    | 'restaurant'
    | 'other'
  location?: string
  latitude?: number
  longitude?: number
  reservationId?: string
  locked: boolean
  notes?: string
}

export interface Reservation {
  id: string
  tripId: string
  title: string
  category: TravelEvent['category']
  platform: string
  confirmationNumber?: string
  startDate: string
  endDate?: string
  price?: number
  currency?: string
  cancellationDeadline?: string
  bookingUrl?: string
  voucherUrl?: string
  status: 'confirmed' | 'pending' | 'cancelled'
  notes?: string

  // 예약 장소 및 지도 좌표
  location?: string
  latitude?: number
  longitude?: number
}