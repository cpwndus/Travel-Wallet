import { useState } from 'react'
import {
  X,
  CalendarPlus,
  Trash2,
  Lock,
  Search,
  MapPin,
  CheckCircle2,
  House,
} from 'lucide-react'
import type { TravelEvent, Reservation } from '../types/travel'
import { eventCategories } from '../utils/eventCategories'
import { searchPlace } from '../utils/geocoding'
import type { PlaceResult } from '../utils/geocoding'
import './EventModal.css'

interface Props {
  tripId: string
  event?: TravelEvent
  reservations: Reservation[]
  initialStart: string
  initialEnd: string
  onClose: () => void
  onSave: (data: Omit<TravelEvent, 'id'>) => void
  onDelete?: () => void
}

export default function EventModal({
  tripId,
  event,
  reservations,
  initialStart,
  initialEnd,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [title, setTitle] = useState(event?.title ?? '')

  const [start, setStart] = useState(
    event?.start.slice(0, 16) ?? initialStart.slice(0, 16)
  )

  const [end, setEnd] = useState(
    event?.end.slice(0, 16) ?? initialEnd.slice(0, 16)
  )

  const [category, setCategory] = useState<
    TravelEvent['category']
  >(event?.category ?? 'activity')

  const [location, setLocation] = useState(
    event?.location ?? ''
  )

  const [latitude, setLatitude] = useState<number | undefined>(
    event?.latitude
  )

  const [longitude, setLongitude] = useState<number | undefined>(
    event?.longitude
  )

  const [notes, setNotes] = useState(event?.notes ?? '')
  const [locked, setLocked] = useState(event?.locked ?? false)

  // 장소 검색 상태
  const [results, setResults] = useState<PlaceResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [searchError, setSearchError] = useState('')

  const hasLocation =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180

  const valid =
    title.trim() &&
    start &&
    end &&
    start < end

  // 장소 검색
  const handlePlaceSearch = async () => {
    const query = location.trim() || title.trim()

    if (!query || loading) return

    setLoading(true)
    setResults([])
    setSearched(false)
    setSearchError('')

    try {
      const places = await searchPlace(query)
      setResults(places)
      setSearched(true)
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : '장소 검색에 실패했습니다.'
      )
    } finally {
      setLoading(false)
    }
  }

  // 검색 결과 선택
  const selectPlace = (place: PlaceResult) => {
    const lat = Number(place.lat)
    const lon = Number(place.lon)

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    ) {
      setSearchError('유효하지 않은 좌표입니다.')
      return
    }

    setLocation(place.display_name)
    setLatitude(lat)
    setLongitude(lon)
    setResults([])
    setSearched(false)
    setSearchError('')
  }

  // 장소 직접 수정 시 기존 좌표 초기화
  const changeLocation = (value: string) => {
    setLocation(value)
    setLatitude(undefined)
    setLongitude(undefined)
    setResults([])
    setSearched(false)
    setSearchError('')
  }

  const selectedDate = start.slice(0, 10)
  const availableHotels = reservations.filter(hotel =>
    hotel.tripId === tripId &&
    hotel.category === 'hotel' &&
    hotel.status === 'confirmed' &&
    hotel.startDate.slice(0, 10) <= selectedDate &&
    (hotel.endDate || hotel.startDate).slice(0, 10) >= selectedDate
  )

  const selectHotel = (hotel: Reservation) => {
    setTitle('숙소 돌아가기')
    setCategory('hotel')
    setLocation(hotel.location || hotel.title)
    setLatitude(hotel.latitude)
    setLongitude(hotel.longitude)
    setResults([])
    setSearched(false)
    setSearchError('')
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <section
        className="event-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="event-modal-title">
            {event ? '일정 수정' : '새로운 일정'}
          </h2>

          <button
            type="button"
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

            if (!valid || loading) return

            onSave({
              tripId,
              title: title.trim(),
              start,
              end,
              category,
              location: location.trim(),
              notes: notes.trim(),
              locked,
              reservationId: event?.reservationId,
              latitude: hasLocation ? latitude : undefined,
              longitude: hasLocation ? longitude : undefined,
            })
          }}
        >
          <label>
            일정 이름
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="융프라우요흐 방문"
              required
            />
          </label>

          <label>
            일정 종류

            <select
              value={category}
              onChange={e =>
                setCategory(
                  e.target.value as TravelEvent['category']
                )
              }
            >
              {Object.entries(eventCategories).map(
                ([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                )
              )}
            </select>
          </label>

          <label>
            시작 시간

            <input
              type="datetime-local"
              value={start}
              disabled={locked}
              onChange={e => setStart(e.target.value)}
              required
            />
          </label>

          <label>
            종료 시간

            <input
              type="datetime-local"
              value={end}
              disabled={locked}
              min={start}
              onChange={e => setEnd(e.target.value)}
              required
            />
          </label>

          {/* 장소 검색 영역 */}
          <div className="event-location-section">
            <label htmlFor="event-location-input">
              장소
            </label>

            {availableHotels.length > 0 && (
              <div className="event-hotel-options">
                <p>예약된 숙소 바로 선택</p>
                {availableHotels.map(hotel => (
                  <button
                    key={hotel.id}
                    type="button"
                    className="event-hotel-option"
                    disabled={loading}
                    onClick={() => selectHotel(hotel)}
                  >
                    <House size={19} />
                    <div>
                      <strong>숙소 돌아가기</strong>
                      <span>{hotel.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="event-location-search">
              <input
                id="event-location-input"
                value={location}
                disabled={loading}
                onChange={e =>
                  changeLocation(e.target.value)
                }
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void handlePlaceSearch()
                  }
                }}
                placeholder="장소 이름, 도시, 국가"
              />

              <button
                type="button"
                className="event-search-button"
                disabled={
                  loading ||
                  !(location.trim() || title.trim())
                }
                onClick={() => void handlePlaceSearch()}
              >
                <Search size={17} />
                검색
              </button>
            </div>

            {hasLocation && (
              <div className="event-location-success">
                <CheckCircle2 size={16} />

                <div>
                  <strong>지도 위치 등록 완료</strong>
                  <p>
                    일정을 저장하면 지도에 표시됩니다.
                  </p>
                </div>

                <button
                  type="button"
                  className="event-location-clear"
                  disabled={loading}
                  onClick={() => changeLocation('')}
                  aria-label="등록한 장소 삭제"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {!hasLocation && !loading && (
              <p className="event-location-help">
                장소를 검색하고 선택하면 지도에도
                자동으로 등록됩니다.
              </p>
            )}

            {loading && (
              <p className="event-location-help">
                장소를 검색하고 있습니다...
              </p>
            )}

            {searchError && (
              <p className="event-location-error">
                {searchError}
              </p>
            )}

            {searched && results.length === 0 && (
              <p className="event-location-help">
                검색 결과가 없습니다.
                영문 장소명과 국가명을 입력해 보세요.
              </p>
            )}

            {results.length > 0 && (
              <div className="event-place-results">
                {results.map(place => (
                  <button
                    key={place.place_id}
                    type="button"
                    className="event-place-result"
                    onClick={() => selectPlace(place)}
                  >
                    <MapPin size={19} />
                    <span>{place.display_name}</span>
                  </button>
                ))}
              </div>
            )}

            <p className="event-location-attribution">
              장소 검색 데이터:{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
              >
                OpenStreetMap
              </a>
            </p>
          </div>

          <label>
            메모

            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="예약 정보, 준비물, 참고사항"
              rows={3}
            />
          </label>

          <label className="event-lock">
            <input
              type="checkbox"
              checked={locked}
              onChange={e => setLocked(e.target.checked)}
            />

            <Lock size={16} />
            일정 시간 잠금
          </label>

          <p className="event-lock-help">
            항공권이나 예약이 확정된 일정은 시간을
            잠가 실수로 변경하는 것을 방지할 수 있습니다.
          </p>

          <div className="event-modal-actions">
            {event && onDelete && (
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
              disabled={!valid || loading}
            >
              <CalendarPlus size={18} />
              {event ? '변경사항 저장' : '일정 추가'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
