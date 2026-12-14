
import { useState } from 'react'
import {
  Plane,
  TrainFront,
  Hotel,
  MapPin,
  Utensils,
  Wallet,
  Plus,
  Search,
  Pencil,
  ExternalLink,
  CalendarDays,
  Clock,
  Copy,
  Check,
} from 'lucide-react'

import type {
  Trip,
  Reservation,
  TravelEvent,
} from '../types/travel'

import { eventCategories } from '../utils/eventCategories'

import {
  getBookingUrl,
  findBookingPlatform,
  safeBookingUrl,
} from '../utils/bookingPlatforms'

import ReservationModal from '../components/ReservationModal'
import './ReservationPage.css'

type ReservationData = Omit<Reservation, 'id'>

interface Props {
  trip: Trip
  reservations: Reservation[]
  events: TravelEvent[]
  onAdd: (data: ReservationData) => Reservation
  onUpdate: (
    id: string,
    data: Partial<ReservationData>
  ) => void
  onDelete: (id: string) => void
  onAddEvent: (
    data: Omit<TravelEvent, 'id'>
  ) => void
  onUpdateEvent: (
    id: string,
    data: Partial<Omit<TravelEvent, 'id'>>
  ) => void
  onDeleteEvent: (id: string) => void
}

const categoryIcons = {
  flight: Plane,
  train: TrainFront,
  hotel: Hotel,
  activity: MapPin,
  restaurant: Utensils,
  other: Wallet,
}

const statusLabels = {
  confirmed: '예약 확정',
  pending: '예약 예정',
  cancelled: '예약 취소',
}

function formatDate(date: string) {
  return date.replace('T', ' ').slice(0, 16)
}

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency,
    maximumFractionDigits:
      currency === 'KRW' ? 0 : 2,
  }).format(price)
}

function defaultEnd(start: string) {
  const date = new Date(`${start.slice(0, 16)}:00Z`)

  date.setUTCHours(date.getUTCHours() + 1)

  return date.toISOString().slice(0, 16)
}

export default function ReservationPage({
  trip,
  reservations,
  events,
  onAdd,
  onUpdate,
  onDelete,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
}: Props) {
  const [filter, setFilter] = useState<
    'all' | Reservation['category']
  >('all')

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const [copiedId, setCopiedId] =
    useState<string | null>(null)

  const [editingReservation, setEditingReservation] =
    useState<Reservation | undefined>()

  const tripReservations = reservations
    .filter(item => item.tripId === trip.id)
    .sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    )

  const visibleReservations = tripReservations.filter(
    item =>
      (filter === 'all' || item.category === filter) &&
      `${item.title} ${item.platform} ${
        item.confirmationNumber ?? ''
      } ${item.location ?? ''}`
        .toLowerCase()
        .includes(search.toLowerCase())
  )

  const totalConfirmed = tripReservations.filter(
    item => item.status === 'confirmed'
  ).length

  const totalPending = tripReservations.filter(
    item => item.status === 'pending'
  ).length

  const totals: Record<string, number> = {}

  tripReservations.forEach(item => {
    if (
      item.status === 'confirmed' &&
      item.price !== undefined
    ) {
      const currency = item.currency || 'KRW'

      totals[currency] =
        (totals[currency] || 0) + item.price
    }
  })

  const closeModal = () => {
    setModalOpen(false)
    setEditingReservation(undefined)
  }

  const openCreate = () => {
    setEditingReservation(undefined)
    setModalOpen(true)
  }

  const copyReservationNumber = async (
    item: Reservation
  ) => {
    if (!item.confirmationNumber) return

    try {
      await navigator.clipboard.writeText(
        item.confirmationNumber
      )

      setCopiedId(item.id)

      window.setTimeout(() => {
        setCopiedId(current =>
          current === item.id ? null : current
        )
      }, 2000)
    } catch {
      window.prompt(
        '예약번호를 직접 복사해 주세요.',
        item.confirmationNumber
      )
    }
  }

  const handleSave = (
    data: ReservationData,
    syncCalendar: boolean
  ) => {
    let reservationId: string

    if (editingReservation) {
      reservationId = editingReservation.id

      onUpdate(reservationId, data)
    } else {
      reservationId = onAdd(data).id
    }

    const linkedEvent = events.find(
      event =>
        event.tripId === trip.id &&
        event.reservationId === reservationId
    )

    if (data.category === 'hotel' || !syncCalendar || data.status === 'cancelled') {
      events
        .filter(event => event.tripId === trip.id && event.reservationId === reservationId)
        .forEach(event => onDeleteEvent(event.id))

      closeModal()
      return
    }

    const eventData: Omit<TravelEvent, 'id'> = {
      tripId: trip.id,
      title: data.title,
      category: data.category,
      start: data.startDate,
      end: data.endDate || defaultEnd(data.startDate),
      locked: data.status === 'confirmed',
      reservationId,
      location: data.location,
      latitude: data.latitude,
      longitude: data.longitude,
    }

    if (linkedEvent) {
      onUpdateEvent(linkedEvent.id, eventData)
    } else {
      onAddEvent(eventData)
    }

    closeModal()
  }

  const handleDelete = () => {
    if (!editingReservation) return

    if (
      !window.confirm(
        '예약과 연결된 일정을 삭제하시겠습니까?'
      )
    ) return

    events
      .filter(event =>
        event.reservationId === editingReservation.id &&
        event.tripId === trip.id
      )
      .forEach(event =>
        onDeleteEvent(event.id)
      )

    onDelete(editingReservation.id)

    closeModal()
  }

  return (
    <section className="booking-page">
      <div className="section-heading">
        <h2>예약 내역</h2>

        <button
          className="primary-button"
          onClick={openCreate}
        >
          <Plus size={18} />
          예약 추가
        </button>
      </div>

      <div className="booking-summary">
        <div>
          <span>전체 예약</span>
          <strong>{tripReservations.length}건</strong>
        </div>

        <div>
          <span>예약 확정</span>
          <strong>{totalConfirmed}건</strong>
        </div>

        <div>
          <span>예약 예정</span>
          <strong>{totalPending}건</strong>
        </div>
      </div>

      <div className="booking-total">
        <span>확정 예약 금액</span>

        <div>
          {Object.keys(totals).length === 0
            ? '등록된 금액 없음'
            : Object.entries(totals).map(
                ([currency, price]) => (
                  <strong key={currency}>
                    {formatPrice(price, currency)}
                  </strong>
                )
              )}
        </div>
      </div>

      <div className="booking-search">
        <Search size={20} />

        <input
          value={search}
          onChange={e =>
            setSearch(e.target.value)
          }
          placeholder="예약 이름, 플랫폼, 예약번호, 주소 검색"
          aria-label="예약 검색"
        />
      </div>

      <div className="booking-filters">
        <button
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          전체
        </button>

        {Object.entries(eventCategories).map(
          ([key, item]) => (
            <button
              key={key}
              className={filter === key ? 'active' : ''}
              onClick={() =>
                setFilter(key as Reservation['category'])
              }
            >
              {item.label}
            </button>
          )
        )}
      </div>

      {visibleReservations.length === 0 && (
        <div className="empty-trips">
          <Wallet size={38} />

          <h2>표시할 예약이 없습니다.</h2>

          <p>
            새 예약을 추가하거나 검색 조건을 변경하세요.
          </p>
        </div>
      )}

      <div className="booking-grid">
        {visibleReservations.map(item => {
          const Icon = categoryIcons[item.category]

          const category =
            eventCategories[item.category]

          const platform =
            findBookingPlatform(item.platform)

          const url =
            safeBookingUrl(item.bookingUrl) ??
            safeBookingUrl(getBookingUrl(item.platform))

          const copied = copiedId === item.id

          return (
            <article
              className="booking-card"
              key={item.id}
            >
              <div className="booking-card-header">
                <div
                  className="booking-icon"
                  style={{
                    background: category.background,
                    color: category.color,
                  }}
                >
                  <Icon size={24} />
                </div>

                <div className="booking-card-title">
                  <span>{item.platform}</span>
                  <h3>{item.title}</h3>
                </div>

                <button
                  className="booking-edit"
                  aria-label="예약 수정"
                  onClick={() => {
                    setEditingReservation(item)
                    setModalOpen(true)
                  }}
                >
                  <Pencil size={17} />
                </button>
              </div>

              <div className="booking-meta">
                <span
                  className={`booking-status ${item.status}`}
                >
                  {statusLabels[item.status]}
                </span>

                <span>{category.label}</span>
              </div>

              <div className="booking-detail">
                <CalendarDays size={16} />

                <div>
                  {formatDate(item.startDate)}

                  {item.endDate && (
                    <p>
                      ~ {formatDate(item.endDate)}
                    </p>
                  )}
                </div>
              </div>

              {item.location && (
                <div className="booking-detail">
                  <MapPin size={16} />
                  <div style={{ overflowWrap: 'anywhere', minWidth: 0 }}>
                    {item.location}
                  </div>
                </div>
              )}

              {item.confirmationNumber && (
                <div className="booking-reference">
                  <span>예약번호</span>

                  <div className="booking-reference-row">
                    <strong>
                      {item.confirmationNumber}
                    </strong>

                    <button
                      className={`booking-copy ${
                        copied ? 'copied' : ''
                      }`}
                      onClick={() =>
                        void copyReservationNumber(item)
                      }
                      aria-label="예약번호 복사"
                    >
                      {copied ? (
                        <>
                          <Check size={15} />
                          복사 완료
                        </>
                      ) : (
                        <>
                          <Copy size={15} />
                          복사
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {item.cancellationDeadline && (
                <div className="booking-deadline">
                  <Clock size={15} />

                  무료 취소: {
                    formatDate(item.cancellationDeadline)
                  }
                </div>
              )}

              {item.notes && (
                <p className="booking-notes">
                  {item.notes}
                </p>
              )}

              <div className="booking-footer">
                <strong>
                  {item.price !== undefined
                    ? formatPrice(
                        item.price,
                        item.currency || 'KRW'
                      )
                    : '금액 미등록'}
                </strong>
              </div>

              {url ? (
                <div className="booking-open-section">
                  <a
                    className="booking-open-button"
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.platform} 예약 사이트 열기
                    <ExternalLink size={16} />
                  </a>

                  {platform?.guide && (
                    <p>{platform.guide}</p>
                  )}
                </div>
              ) : (
                <button
                  className="booking-add-link"
                  onClick={() => {
                    setEditingReservation(item)
                    setModalOpen(true)
                  }}
                >
                  <Plus size={16} />
                  예약 사이트 링크 등록
                </button>
              )}
            </article>
          )
        })}
      </div>

      {modalOpen && (
        <ReservationModal
          trip={trip}
          reservation={editingReservation}
          syncCalendarInitially={
            editingReservation
              ? events.some(event =>
                  event.tripId === trip.id &&
                  event.reservationId ===
                    editingReservation.id
                )
              : true
          }
          onClose={closeModal}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </section>
  )
}
