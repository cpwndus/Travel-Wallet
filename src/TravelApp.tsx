
import { useState } from 'react'

import {
  Map,
  CalendarDays,
  Wallet,
  Plane,
  Plus,
  Menu,
  X,
  Compass,
  ChevronRight,
  MapPin,
  Pencil,
  Trash2,
  CalendarRange,
  LogOut,
  Cloud,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'

import TripModal from './components/TripModal'
import CalendarPage from './pages/CalendarPage'
import MapPage from './pages/MapPage'
import ReservationPage from './pages/ReservationPage'

import { useTravelData } from './hooks/useTravelData'
import type { Trip } from './types/travel'

import './App.css'
import './Auth.css'

type Page =
  | 'home'
  | 'map'
  | 'calendar'
  | 'reservations'

interface Props {
  userId: string
  email?: string
  onLogout: () => Promise<void>
}

const navigation = [
  { id: 'home', label: '내 여행', icon: Compass },
  { id: 'map', label: '지도', icon: Map },
  {
    id: 'calendar',
    label: '캘린더',
    icon: CalendarDays,
  },
  {
    id: 'reservations',
    label: '예약 내역',
    icon: Wallet,
  },
] as const

export default function TravelApp({
  userId,
  email,
  onLogout,
}: Props) {
  const [page, setPage] = useState<Page>('home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [editingTrip, setEditingTrip] =
    useState<Trip | undefined>()

  const [selectedTripId, setSelectedTripId] =
    useState('')

  const {
    trips,
    events,
    reservations,
    loading,
    saving,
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
  } = useTravelData(userId)

  const selectedTrip =
    trips.find(trip =>
      trip.id === selectedTripId
    ) ?? trips[0]

  const sortedTrips = [...trips].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  )

  const navigate = (target: Page) => {
    setPage(target)
    setMenuOpen(false)
  }

  const openCreateModal = () => {
    setEditingTrip(undefined)
    setModalOpen(true)
  }

  const openEditModal = (trip: Trip) => {
    setEditingTrip(trip)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingTrip(undefined)
  }

  const handleSave = (
    data: Omit<Trip, 'id' | 'createdAt'>
  ) => {
    if (editingTrip) {
      updateTrip(editingTrip.id, data)
    } else {
      const trip = addTrip(data)
      setSelectedTripId(trip.id)
    }

    closeModal()
  }

  const handleDelete = (trip: Trip) => {
    if (!window.confirm(
      `"${trip.title}" 여행을 삭제하시겠습니까?\n` +
      '연결된 일정과 예약도 함께 삭제됩니다.'
    )) return

    deleteTrip(trip.id)

    if (selectedTripId === trip.id) {
      setSelectedTripId('')
    }
  }

  const openTrip = (
    trip: Trip,
    target: Page
  ) => {
    setSelectedTripId(trip.id)
    navigate(target)
  }

  const handleLogout = async () => {
    if (saving || loggingOut) return

    setLoggingOut(true)

    try {
      await onLogout()
    } catch {
      window.alert('로그아웃에 실패했습니다.')
    } finally {
      setLoggingOut(false)
    }
  }

  if (loading) {
    return (
      <div className="auth-screen">
        <LoaderCircle
          className="auth-spinner"
          size={36}
        />

        <p>여행 데이터를 불러오는 중...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <AlertCircle
            size={35}
            color="#c94f4f"
          />

          <h2>데이터 연결 오류</h2>
          <p>{error}</p>

          <button
            className="auth-google-button"
            onClick={() =>
              window.location.reload()
            }
            disabled={saving}
          >
            <RefreshCw size={17} />
            다시 불러오기
          </button>

          <button
            className="auth-google-button"
            onClick={handleLogout}
            disabled={saving || loggingOut}
          >
            <LogOut size={17} />
            로그아웃
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <aside
        className={`sidebar ${
          menuOpen ? 'open' : ''
        }`}
      >
        <div className="brand">
          <div className="brand-icon">
            <img src="/mat-logo.png" alt="MAT" />
          </div>

          <div>
            <h2>MAT</h2>
            <span>Unfold your journey.</span>
          </div>
        </div>

        <div className="nav-label">
          WORKSPACE
        </div>

        <nav className="navigation">
          {navigation.map(
            ({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`nav-button ${
                  page === id ? 'active' : ''
                }`}
                onClick={() => navigate(id)}
              >
                <Icon size={20} />
                <span>{label}</span>
              </button>
            )
          )}
        </nav>

        <div className="sidebar-trips">
          <div className="sidebar-trip-heading">
            <span>MY TRIPS</span>

            <button
              onClick={openCreateModal}
              aria-label="여행 추가"
            >
              <Plus size={17} />
            </button>
          </div>

          {sortedTrips.map(trip => (
            <button
              key={trip.id}
              className={`sidebar-trip ${
                selectedTrip?.id === trip.id
                  ? 'selected'
                  : ''
              }`}
              onClick={() =>
                openTrip(trip, 'calendar')
              }
            >
              <span>{trip.emoji}</span>
              <span>{trip.title}</span>
            </button>
          ))}

          {trips.length === 0 && (
            <p className="sidebar-empty">
              새로운 여행을 추가해 보세요.
            </p>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="profile-avatar">
            {email?.charAt(0).toUpperCase() ?? 'U'}
          </div>

          <div className="account-details">
            <strong>My Workspace</strong>
            <small>{email}</small>
          </div>

          <button
            className="account-logout"
            onClick={handleLogout}
            disabled={saving || loggingOut}
            title="로그아웃"
            aria-label="로그아웃"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="menu-toggle"
            onClick={() =>
              setMenuOpen(!menuOpen)
            }
            aria-label="메뉴"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>

          <h3>
            {navigation.find(
              item => item.id === page
            )?.label}
          </h3>

          <div className="cloud-status">
            {saving ? (
              <>
                <LoaderCircle
                  size={16}
                  className="auth-spinner"
                />
                <span>저장 중</span>
              </>
            ) : (
              <>
                <Cloud size={18} />
                <span>클라우드 저장됨</span>
              </>
            )}
          </div>

          <button
            className="mobile-logout"
            onClick={handleLogout}
            disabled={saving || loggingOut}
            aria-label="로그아웃"
          >
            <LogOut size={19} />
          </button>
        </header>

        <div className="content">
          {page === 'home' && (
            <>
              <div className="welcome">
                <span className="eyebrow">
                  YOUR NEXT ADVENTURE
                </span>

                <h1>어디로 떠나볼까요?</h1>

                <p>
                  모든 여행의 순간을
                  한곳에서 관리하세요.
                </p>
              </div>

              <div className="section-heading">
                <h2>내 여행 ({trips.length})</h2>

                <button
                  className="primary-button"
                  onClick={openCreateModal}
                >
                  <Plus size={18} />
                  여행 추가
                </button>
              </div>

              {trips.length === 0 ? (
                <div className="empty-trips">
                  <div className="empty-icon">
                    <Plane size={34} />
                  </div>

                  <h2>
                    첫 번째 여행을 만들어 보세요!
                  </h2>

                  <p>
                    여행을 추가하고 일정과 예약을
                    한곳에서 관리하세요.
                  </p>

                  <button
                    className="primary-button"
                    onClick={openCreateModal}
                  >
                    <Plus size={18} />
                    새로운 여행
                  </button>
                </div>
              ) : (
                <div className="trip-grid">
                  {sortedTrips.map(trip => (
                    <article
                      className="trip-card"
                      key={trip.id}
                    >
                      <div
                        className="trip-cover"
                        style={{
                          background:
                            `linear-gradient(135deg,
                            ${trip.color},
                            ${trip.color}bb)`,
                        }}
                      >
                        <span className="trip-tag">
                          MY TRIP
                        </span>

                        <div className="trip-actions">
                          <button
                            onClick={() =>
                              openEditModal(trip)
                            }
                            aria-label="여행 수정"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() =>
                              handleDelete(trip)
                            }
                            aria-label="여행 삭제"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <span className="trip-emoji">
                          {trip.emoji}
                        </span>

                        <h2>{trip.title}</h2>
                      </div>

                      <div className="trip-info">
                        <div className="trip-meta">
                          <MapPin size={15} />
                          <span>{trip.destination}</span>
                        </div>

                        <div className="trip-meta">
                          <CalendarRange size={15} />

                          <span>
                            {trip.startDate}
                            {' ~ '}
                            {trip.endDate}
                          </span>
                        </div>

                        <div className="trip-shortcuts">
                          <button
                            onClick={() =>
                              openTrip(trip, 'map')
                            }
                          >
                            <Map size={17} />
                            지도
                          </button>

                          <button
                            onClick={() =>
                              openTrip(trip, 'calendar')
                            }
                          >
                            <CalendarDays size={17} />
                            일정
                          </button>

                          <button
                            onClick={() =>
                              openTrip(
                                trip,
                                'reservations'
                              )
                            }
                          >
                            <Wallet size={17} />
                            예약
                          </button>
                        </div>

                        <button
                          className="trip-link"
                          onClick={() =>
                            openTrip(trip, 'calendar')
                          }
                        >
                          여행 관리
                          <ChevronRight size={17} />
                        </button>
                      </div>
                    </article>
                  ))}

                  <button
                    className="add-trip-card"
                    onClick={openCreateModal}
                  >
                    <Plus size={32} />
                    <strong>새로운 여행</strong>
                    <span>
                      다음 여행을 계획해 보세요.
                    </span>
                  </button>
                </div>
              )}

              <div className="section-heading">
                <h2>빠른 메뉴</h2>
              </div>

              <div className="quick-grid">
                <button
                  onClick={() => navigate('map')}
                >
                  <MapPin size={24} />
                  <strong>여행 동선</strong>
                  <span>지도에서 경로 확인</span>
                </button>

                <button
                  onClick={() =>
                    navigate('calendar')
                  }
                >
                  <CalendarDays size={24} />
                  <strong>여행 시간표</strong>
                  <span>날짜별 일정 관리</span>
                </button>

                <button
                  onClick={() =>
                    navigate('reservations')
                  }
                >
                  <Wallet size={24} />
                  <strong>예약 관리</strong>
                  <span>모든 예약을 한곳에</span>
                </button>
              </div>
            </>
          )}

          {page !== 'home' && (
            <>
              {selectedTrip ? (
                <div className="trip-context">
                  <div>
                    <span className="eyebrow">
                      CURRENT TRIP
                    </span>

                    <h2>
                      {selectedTrip.emoji}{' '}
                      {selectedTrip.title}
                    </h2>

                    <p>
                      {selectedTrip.startDate}
                      {' ~ '}
                      {selectedTrip.endDate}
                    </p>
                  </div>

                  <select
                    className="trip-select"
                    value={selectedTrip.id}
                    onChange={e =>
                      setSelectedTripId(
                        e.target.value
                      )
                    }
                  >
                    {sortedTrips.map(trip => (
                      <option
                        key={trip.id}
                        value={trip.id}
                      >
                        {trip.emoji} {trip.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="empty-trips">
                  <Plane size={40} />

                  <h2>
                    먼저 여행을 추가해 주세요.
                  </h2>

                  <button
                    className="primary-button"
                    onClick={openCreateModal}
                  >
                    <Plus size={18} />
                    여행 추가
                  </button>
                </div>
              )}

              {selectedTrip && page === 'map' && (
                <MapPage
                  key={selectedTrip.id}
                  trip={selectedTrip}
                  events={events}
                  reservations={reservations}
                  onUpdate={updateEvent}
                />
              )}

              {selectedTrip &&
                page === 'calendar' && (
                <CalendarPage
                  key={selectedTrip.id}
                  trip={selectedTrip}
                  events={events}
                  reservations={reservations}
                  onAdd={addEvent}
                  onUpdate={updateEvent}
                  onDelete={deleteEvent}
                />
              )}

              {selectedTrip &&
                page === 'reservations' && (
                <ReservationPage
                  key={selectedTrip.id}
                  trip={selectedTrip}
                  reservations={reservations}
                  events={events}
                  onAdd={addReservation}
                  onUpdate={updateReservation}
                  onDelete={deleteReservation}
                  onAddEvent={addEvent}
                  onUpdateEvent={updateEvent}
                  onDeleteEvent={deleteEvent}
                />
              )}
            </>
          )}
        </div>
      </main>

      <nav className="mobile-nav">
        {navigation.map(
          ({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={
                page === id ? 'active' : ''
              }
              onClick={() => navigate(id)}
            >
              <Icon size={22} />
              <span>{label}</span>
            </button>
          )
        )}
      </nav>

      {modalOpen && (
        <TripModal
          trip={editingTrip}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}
    </div>
  )
}
