
import { useState } from 'react'
import { X, Wallet, Trash2, ExternalLink } from 'lucide-react'
import type { Reservation, Trip } from '../types/travel'
import { eventCategories } from '../utils/eventCategories'
import {
  bookingPlatforms,
  findBookingPlatform,
  getBookingUrl,
  safeBookingUrl,
} from '../utils/bookingPlatforms'
import './EventModal.css'

type ReservationData = Omit<Reservation, 'id'>

interface Props {
  trip: Trip
  reservation?: Reservation
  syncCalendarInitially?: boolean
  onClose: () => void
  onSave: (
    data: ReservationData,
    syncCalendar: boolean
  ) => void
  onDelete?: () => void
}

const currencies = [
  'KRW', 'EUR', 'USD', 'CHF',
  'GBP', 'JPY', 'DKK', 'SEK',
  'NOK', 'CAD', 'AUD', 'TWD',
]

export default function ReservationModal({
  trip,
  reservation,
  syncCalendarInitially = true,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [title, setTitle] =
    useState(reservation?.title ?? '')

  const [category, setCategory] =
    useState<Reservation['category']>(
      reservation?.category ?? 'flight'
    )

  const [platform, setPlatform] =
    useState(reservation?.platform ?? 'Trip.com')

  const [confirmationNumber, setConfirmationNumber] =
    useState(reservation?.confirmationNumber ?? '')

  const [startDate, setStartDate] = useState(
    reservation?.startDate ?? `${trip.startDate}T09:00`
  )

  const [endDate, setEndDate] =
    useState(reservation?.endDate ?? '')

  const [price, setPrice] = useState(
    reservation?.price?.toString() ?? ''
  )

  const [currency, setCurrency] =
    useState(reservation?.currency ?? 'KRW')

  const [cancellationDeadline, setCancellationDeadline] =
    useState(reservation?.cancellationDeadline ?? '')

  const [bookingUrl, setBookingUrl] = useState(
    reservation?.bookingUrl ??
      getBookingUrl(reservation?.platform ?? 'Trip.com')
  )

  const [status, setStatus] =
    useState<Reservation['status']>(
      reservation?.status ?? 'confirmed'
    )

  const [notes, setNotes] =
    useState(reservation?.notes ?? '')

  const [syncCalendar, setSyncCalendar] =
    useState(syncCalendarInitially)

  const selectedPlatform = findBookingPlatform(platform)

  const url = safeBookingUrl(bookingUrl)

  const changePlatform = (value: string) => {
    const oldDefault = getBookingUrl(platform)

    if (
      !bookingUrl.trim() ||
      bookingUrl === oldDefault
    ) {
      setBookingUrl(getBookingUrl(value))
    }

    setPlatform(value)
  }

  const valid =
    title.trim() &&
    platform.trim() &&
    startDate &&
    (!endDate || endDate > startDate) &&
    (!bookingUrl.trim() || url) &&
    (
      price === '' ||
      (
        Number.isFinite(Number(price)) &&
        Number(price) >= 0
      )
    )

  return (
    <div className="modal-overlay" onClick={onClose}>
      <section
        className="event-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reservation-modal-title"
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="reservation-modal-title">
            {reservation ? '예약 수정' : '새로운 예약'}
          </h2>

          <button
            className="modal-close"
            onClick={onClose}
            aria-label="닫기"
          >
            <X size={22} />
          </button>
        </div>

        <form
          className="event-form"
          onSubmit={e => {
            e.preventDefault()

            if (!valid) return

            onSave({
              tripId: trip.id,
              title: title.trim(),
              category,
              platform: platform.trim(),
              confirmationNumber:
                confirmationNumber.trim() || undefined,
              startDate,
              endDate: endDate || undefined,
              price:
                price === '' ? undefined : Number(price),
              currency,
              cancellationDeadline:
                cancellationDeadline || undefined,
              bookingUrl: url,
              voucherUrl: reservation?.voucherUrl,
              status,
              notes: notes.trim(),
            }, syncCalendar)
          }}
        >
          <label>
            예약 이름
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="비엔나 → 암스테르담"
              required
            />
          </label>

          <label>
            예약 종류
            <select
              value={category}
              onChange={e =>
                setCategory(
                  e.target.value as Reservation['category']
                )
              }
            >
              {Object.entries(eventCategories).map(
                ([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                )
              )}
            </select>
          </label>

          <label>
            예약 플랫폼

            <input
              list="booking-platforms"
              value={platform}
              onChange={e =>
                changePlatform(e.target.value)
              }
              placeholder="예약 플랫폼 선택 또는 직접 입력"
              required
            />

            <datalist id="booking-platforms">
              {bookingPlatforms.map(item => (
                <option
                  key={item.name}
                  value={item.name}
                />
              ))}
            </datalist>
          </label>

          <label>
            예약번호 (선택)
            <input
              value={confirmationNumber}
              onChange={e =>
                setConfirmationNumber(e.target.value)
              }
              placeholder="Booking reference"
              autoComplete="off"
            />
          </label>

          <p className="event-lock-help">
            예약번호는 예약 조회를 위해 선택적으로 저장합니다.
            여권번호, 비밀번호, 카드번호는 입력하지 마세요.
          </p>

          <label>
            예약 조회 링크

            <input
              type="url"
              value={bookingUrl}
              onChange={e =>
                setBookingUrl(e.target.value)
              }
              placeholder="https://..."
            />
          </label>

          {selectedPlatform?.url && (
            <button
              type="button"
              className="platform-reset-button"
              onClick={() =>
                setBookingUrl(selectedPlatform.url)
              }
            >
              공식 사이트 주소 사용
            </button>
          )}

          {bookingUrl && !url && (
            <p className="booking-url-error">
              올바른 HTTPS 주소를 입력해 주세요.
            </p>
          )}

          {url && (
            <a
              className="booking-preview-link"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={15} />
              예약 사이트 확인하기
            </a>
          )}

          {selectedPlatform?.guide && (
            <p className="event-lock-help">
              {selectedPlatform.guide}
            </p>
          )}

          <label>
            이용 시작 시간 / 체크인
            <input
              type="datetime-local"
              value={startDate}
              onChange={e =>
                setStartDate(e.target.value)
              }
              required
            />
          </label>

          <label>
            이용 종료 시간 / 체크아웃
            <input
              type="datetime-local"
              value={endDate}
              min={startDate}
              onChange={e =>
                setEndDate(e.target.value)
              }
            />
          </label>

          <div className="date-grid">
            <label>
              결제 금액

              <input
                type="number"
                min="0"
                step="any"
                value={price}
                onChange={e =>
                  setPrice(e.target.value)
                }
                placeholder="0"
              />
            </label>

            <label>
              통화

              <select
                value={currency}
                onChange={e =>
                  setCurrency(e.target.value)
                }
              >
                {currencies.map(item => (
                  <option key={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            예약 상태

            <select
              value={status}
              onChange={e =>
                setStatus(
                  e.target.value as Reservation['status']
                )
              }
            >
              <option value="confirmed">
                예약 확정
              </option>

              <option value="pending">
                예약 예정
              </option>

              <option value="cancelled">
                예약 취소
              </option>
            </select>
          </label>

          <label>
            무료 취소 마감일

            <input
              type="datetime-local"
              value={cancellationDeadline}
              onChange={e =>
                setCancellationDeadline(e.target.value)
              }
            />
          </label>

          <label>
            메모

            <textarea
              value={notes}
              onChange={e =>
                setNotes(e.target.value)
              }
              placeholder="수하물, 체크인 정보, 취소 규정 등"
              rows={3}
            />
          </label>

          <label className="event-lock">
            <input
              type="checkbox"
              checked={syncCalendar}
              onChange={e =>
                setSyncCalendar(e.target.checked)
              }
            />

            캘린더 일정과 연동
          </label>

          <p className="event-lock-help">
            종료 시간이 없으면 1시간 일정으로 등록됩니다.
            확정된 예약은 일정 시간이 잠깁니다.
          </p>

          <div className="event-modal-actions">
            {reservation && onDelete && (
              <button
                type="button"
                className="delete-event-button"
                onClick={onDelete}
              >
                <Trash2 size={17} />
                삭제
              </button>
            )}

            <button
              type="submit"
              className="save-trip-button"
              disabled={!valid}
            >
              <Wallet size={18} />

              {reservation
                ? '변경사항 저장'
                : '예약 추가'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
