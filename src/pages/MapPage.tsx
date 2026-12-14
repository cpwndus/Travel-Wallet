import { useState, useEffect, useMemo } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from 'react-leaflet'
import L from 'leaflet'
import {
  MapPin,
  House,
  Search,
  Route,
  CalendarDays,
  Check,
  X,
} from 'lucide-react'
import type { Trip, TravelEvent, Reservation } from '../types/travel'
import { eventCategories } from '../utils/eventCategories'
import { searchPlace } from '../utils/geocoding'
import type { PlaceResult } from '../utils/geocoding'
import 'leaflet/dist/leaflet.css'
import './MapPage.css'

interface Props {
  trip: Trip
  events: TravelEvent[]
  reservations: Reservation[]
  onUpdate: (
    id: string,
    data: Partial<Omit<TravelEvent, 'id'>>
  ) => void
}

type Coordinates = {
  latitude: number
  longitude: number
}

function hasCoordinates<T extends { latitude?: number; longitude?: number }>(
  event: T
): event is T & Coordinates {
  return (
    typeof event.latitude === 'number' &&
    typeof event.longitude === 'number' &&
    Number.isFinite(event.latitude) &&
    Number.isFinite(event.longitude) &&
    Math.abs(event.latitude) <= 90 &&
    Math.abs(event.longitude) <= 180
  )
}

function FitMap({
  positions,
}: {
  positions: [number, number][]
}) {
  const map = useMap()

  useEffect(() => {
    map.invalidateSize()

    if (positions.length === 0) return

    if (positions.length === 1) {
      map.setView(positions[0], 14)
      return
    }

    map.fitBounds(L.latLngBounds(positions), {
      padding: [40, 40],
      maxZoom: 15,
    })
  }, [map, positions])

  return null
}

function numberedIcon(
  number: number,
  color: string
) {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div style="background:${color}"
           class="numbered-marker">
        ${number}
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -19],
  })
}

const hotelIcon = L.divIcon({
  className: 'custom-map-marker',
  html: `<div class="hotel-map-marker"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-8h6v8"/></svg></div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20],
})

export default function MapPage({
  trip,
  events,
  reservations,
  onUpdate,
}: Props) {
  const [selectedDate, setSelectedDate] =
    useState('all')

  const [searchingEvent, setSearchingEvent] =
    useState<TravelEvent | null>(null)

  const [query, setQuery] = useState('')

  const [results, setResults] =
    useState<PlaceResult[]>([])

  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState('')

  const hotels = useMemo(
    () => reservations.filter(item =>
      item.tripId === trip.id &&
      item.category === 'hotel' &&
      item.status === 'confirmed'
    ),
    [reservations, trip.id]
  )

  const visibleHotels = useMemo(
    () => hotels.filter(item => {
      const first = item.startDate.slice(0, 10)
      const last = (item.endDate || item.startDate).slice(0, 10)
      return selectedDate === 'all' ||
        (first <= selectedDate && selectedDate <= last)
    }),
    [hotels, selectedDate]
  )

  const mappedHotels = useMemo(
    () => visibleHotels.filter(hasCoordinates),
    [visibleHotels]
  )

  const tripEvents = useMemo(
    () =>
      events
        .filter(event => event.tripId === trip.id && !(
          event.reservationId && reservations.some(item =>
            item.id === event.reservationId && item.tripId === trip.id && item.category === 'hotel'
          )
        ))
        .sort((a, b) =>
          a.start.localeCompare(b.start)
        ),
    [events, trip.id, reservations]
  )

  const dates = useMemo(() => {
    const days = new Set(tripEvents.map(event => event.start.slice(0, 10)))
    for (const hotel of hotels) {
      const first = hotel.startDate.slice(0, 10)
      const last = (hotel.endDate || hotel.startDate).slice(0, 10)
      const date = new Date(`${first}T00:00:00Z`)
      const end = new Date(`${last}T00:00:00Z`)
      while (Number.isFinite(date.getTime()) && date <= end) {
        days.add(date.toISOString().slice(0, 10))
        date.setUTCDate(date.getUTCDate() + 1)
      }
    }
    return [...days].sort()
  }, [tripEvents, hotels])

  useEffect(() => {
    if (selectedDate !== 'all' && !dates.includes(selectedDate)) {
      setSelectedDate('all')
    }
  }, [dates, selectedDate])

  const visibleEvents = useMemo(
    () =>
      tripEvents.filter(event =>
        selectedDate === 'all'
          ? true
          : event.start.startsWith(selectedDate)
      ),
    [tripEvents, selectedDate]
  )

  const mappedEvents = useMemo(
    () => visibleEvents.filter(hasCoordinates),
    [visibleEvents]
  )

  const positions = useMemo<[number, number][]>(
    () =>
      [...mappedEvents, ...mappedHotels].map(item => [
        item.latitude,
        item.longitude,
      ]),
    [mappedEvents, mappedHotels]
  )

  const routeSegments = useMemo(() => {
    const segments: [number, number][][] = []
    let current: [number, number][] = []

    for (const event of visibleEvents) {
      if (hasCoordinates(event)) {
        current.push([
          event.latitude,
          event.longitude,
        ])
      } else {
        if (current.length > 1) {
          segments.push(current)
        }
        current = []
      }
    }

    if (current.length > 1) {
      segments.push(current)
    }

    return segments
  }, [visibleEvents])

  const openSearch = (event: TravelEvent) => {
    setSearchingEvent(event)
    setQuery(event.location || event.title)
    setResults([])
    setSearched(false)
    setError('')
  }

  const handleSearch = async () => {
    if (!query.trim() || loading) return

    setLoading(true)
    setError('')
    setResults([])
    setSearched(false)

    try {
      const places = await searchPlace(query)
      setResults(places)
      setSearched(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '장소를 검색하지 못했습니다.'
      )
    } finally {
      setLoading(false)
    }
  }

  const selectPlace = (place: PlaceResult) => {
    if (!searchingEvent) return

    const latitude = Number(place.lat)
    const longitude = Number(place.lon)

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      setError('유효하지 않은 좌표입니다.')
      return
    }

    onUpdate(searchingEvent.id, {
      location: place.display_name,
      latitude,
      longitude,
    })

    setSearchingEvent(null)
    setResults([])
  }

  return (
    <section className="map-page">
      <div className="map-heading">
        <div>
          <h2>
            <Route size={23} />
            여행 동선
          </h2>
          <p>
            일정 장소 {mappedEvents.length}개 · 숙소 {mappedHotels.length}개
          </p>
        </div>
      </div>

      <div className="map-date-filter">
        <button
          className={
            selectedDate === 'all' ? 'active' : ''
          }
          onClick={() => setSelectedDate('all')}
        >
          전체 일정
        </button>

        {dates.map(date => (
          <button
            key={date}
            className={
              selectedDate === date ? 'active' : ''
            }
            onClick={() => setSelectedDate(date)}
          >
            {Number(date.slice(5, 7))}월{' '}
            {Number(date.slice(8, 10))}일
          </button>
        ))}
      </div>

      <div className="map-layout">
        <div className="map-panel">
          <MapContainer
            center={[48.2, 10.5]}
            zoom={4}
            className="travel-map"
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <FitMap positions={positions} />

            {routeSegments.map((segment, index) => (
              <Polyline
                key={index}
                positions={segment}
                pathOptions={{
                  color: trip.color,
                  weight: 3,
                  opacity: 0.85,
                  dashArray: '8 7',
                }}
              />
            ))}

            {mappedHotels.map(hotel => (
              <Marker
                key={`hotel-${hotel.id}`}
                position={[hotel.latitude, hotel.longitude]}
                icon={hotelIcon}
                zIndexOffset={1000}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>숙소 · {hotel.title}</strong>
                    <p>{hotel.startDate.replace('T', ' ').slice(0, 16)}
                      {hotel.endDate && ` ~ ${hotel.endDate.replace('T', ' ').slice(0, 16)}`}</p>
                    <p>{hotel.location}</p>
                  </div>
                </Popup>
              </Marker>
            ))}

            {mappedEvents.map(event => (
              <Marker
                key={event.id}
                position={[
                  event.latitude,
                  event.longitude,
                ]}
                icon={numberedIcon(
                  visibleEvents.findIndex(
                    item => item.id === event.id
                  ) + 1,
                  eventCategories[event.category].color
                )}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>{event.title}</strong>

                    <p>
                      {event.start.slice(0, 10)}
                      <br />
                      {event.start.slice(11, 16)}
                      {' – '}
                      {event.end.slice(11, 16)}
                    </p>

                    <p>{event.location}</p>

                    {event.notes && (
                      <p>{event.notes}</p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          <div className="map-caption">
            점선은 방문 순서를 표시하며,
            실제 교통 경로와 다를 수 있습니다.
          </div>
        </div>

        <aside className="route-panel">
          {visibleHotels.length > 0 && (
            <div className="map-hotel-list">
              <h3><House size={17} /> 예약 숙소</h3>
              {visibleHotels.map(hotel => (
                <div className="map-hotel-card" key={hotel.id}>
                  <strong>{hotel.title}</strong>
                  <p>{hotel.startDate.slice(0, 10)} ~ {hotel.endDate?.slice(0, 10) || '종료일 미등록'}</p>
                  <p>{hotel.location || '주소 미등록'}</p>
                  {!hasCoordinates(hotel) && <small>예약 내역에서 장소를 검색해 주세요.</small>}
                </div>
              ))}
            </div>
          )}
          <div className="route-heading">
            <h3>
              <CalendarDays size={18} />
              방문 일정
            </h3>

            <span>
              {visibleEvents.length}개 일정
            </span>
          </div>

          {visibleEvents.length === 0 && (
            <div className="route-empty">
              <MapPin size={32} />
              <p>등록된 일정이 없습니다.</p>
              <small>
                캘린더에서 먼저 일정을 추가해 주세요.
              </small>
            </div>
          )}

          <div className="route-list">
            {visibleEvents.map((event, index) => (
              <article
                key={event.id}
                className="route-item"
              >
                <div
                  className="route-number"
                  style={{
                    backgroundColor:
                      eventCategories[event.category]
                        .color,
                  }}
                >
                  {index + 1}
                </div>

                <div className="route-info">
                  <span className="route-time">
                    {event.start.slice(0, 10)}
                    {' · '}
                    {event.start.slice(11, 16)}
                  </span>

                  <strong>{event.title}</strong>

                  <p>
                    {event.location ||
                      '장소가 등록되지 않았습니다.'}
                  </p>

                  <button
                    className={`location-button ${
                      hasCoordinates(event)
                        ? 'located'
                        : ''
                    }`}
                    onClick={() => openSearch(event)}
                  >
                    {hasCoordinates(event) ? (
                      <>
                        <Check size={13} />
                        위치 등록됨 · 수정
                      </>
                    ) : (
                      <>
                        <Search size={13} />
                        지도에 장소 등록
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </aside>
      </div>

      {searchingEvent && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!loading) setSearchingEvent(null)
          }}
        >
          <section
            className="place-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="place-modal-title"
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2 id="place-modal-title">
                장소 검색
              </h2>

              <button
                className="modal-close"
                disabled={loading}
                aria-label="닫기"
                onClick={() =>
                  setSearchingEvent(null)
                }
              >
                <X size={22} />
              </button>
            </div>

            <p className="search-event-title">
              {searchingEvent.title}
            </p>

            <form
              className="place-search"
              onSubmit={e => {
                e.preventDefault()
                void handleSearch()
              }}
            >
              <input
                value={query}
                disabled={loading}
                onChange={e => {
                  setQuery(e.target.value)
                  setResults([])
                  setSearched(false)
                }}
                placeholder="장소 이름, 도시, 국가"
                aria-label="검색할 장소"
              />

              <button
                type="submit"
                className="primary-button"
                disabled={loading || !query.trim()}
              >
                <Search size={18} />
                검색
              </button>
            </form>

            {loading && (
              <p className="search-message">
                장소를 검색하고 있습니다...
              </p>
            )}

            {error && (
              <p className="search-error">{error}</p>
            )}

            {searched && results.length === 0 && (
              <p className="search-message">
                검색 결과가 없습니다.
                영문 장소명과 국가명을 입력해 보세요.
              </p>
            )}

            <div className="place-results">
              {results.map(place => (
                <button
                  key={place.place_id}
                  className="place-result"
                  onClick={() => selectPlace(place)}
                >
                  <MapPin size={20} />

                  <span>{place.display_name}</span>
                </button>
              ))}
            </div>

            <p className="search-attribution">
              검색 데이터:{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
              >
                OpenStreetMap contributors
              </a>
            </p>
          </section>
        </div>
      )}
    </section>
  )
}
