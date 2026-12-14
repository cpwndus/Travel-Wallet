
import { useState } from 'react'
import { X, Plane } from 'lucide-react'
import type { Trip } from '../types/travel'
import './TripModal.css'

type TripData = Omit<Trip, 'id' | 'createdAt'>

interface Props {
  trip?: Trip
  onClose: () => void
  onSave: (data: TripData) => void
}

const colors = [
  '#5478c9',
  '#547e83',
  '#d98b9d',
  '#d6ab60',
  '#9382bd',
  '#64748b',
]

const emojis = [
  '✈️', '🌍', '🇰🇷', '🇺🇸', '🇨🇭',
  '🇦🇹', '🇫🇷', '🇩🇰', '🇳🇱', '🇩🇪',
  '🇮🇹', '🇪🇸', '🇬🇧', '🇯🇵', '🇵🇹',
  '🇧🇪', '🇳🇴', '🇸🇪', '🏝️', '🏔️',
]

export default function TripModal({
  trip,
  onClose,
  onSave,
}: Props) {
  const [title, setTitle] = useState(trip?.title ?? '')
  const [destination, setDestination] = useState(
    trip?.destination ?? ''
  )
  const [startDate, setStartDate] = useState(
    trip?.startDate ?? ''
  )
  const [endDate, setEndDate] = useState(
    trip?.endDate ?? ''
  )
  const [emoji, setEmoji] = useState(trip?.emoji ?? '✈️')
  const [color, setColor] = useState(
    trip?.color ?? colors[0]
  )

  const valid =
    title.trim() &&
    destination.trim() &&
    startDate &&
    endDate &&
    startDate <= endDate

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >
      <section
        className="trip-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-modal-title"
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="trip-modal-title">
            {trip ? '여행 수정' : '새로운 여행'}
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

        <div
          className="trip-preview"
          style={{ backgroundColor: color }}
        >
          <span className="preview-emoji">{emoji}</span>
          <h2>{title || '새로운 여행'}</h2>
          <p>{destination || '어디로 떠나시나요?'}</p>
        </div>

        <form
          className="trip-form"
          onSubmit={e => {
            e.preventDefault()

            if (!valid) return

            onSave({
              title: title.trim(),
              destination: destination.trim(),
              startDate,
              endDate,
              emoji,
              color,
            })
          }}
        >
          <label>
            여행 이름
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="스위스 & 오스트리아"
              required
            />
          </label>

          <label>
            여행 지역
            <input
              value={destination}
              onChange={e => setDestination(e.target.value)}
              placeholder="인터라켄, 인스브루크, 비엔나"
              required
            />
          </label>

          <div className="date-grid">
            <label>
              출발일
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                required
              />
            </label>

            <label>
              도착일
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={e => setEndDate(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="form-section">
            <span>대표 이모지</span>

            <div className="emoji-grid">
              {emojis.map(item => (
                <button
                  type="button"
                  key={item}
                  className={`emoji-option ${
                    emoji === item ? 'selected' : ''
                  }`}
                  onClick={() => setEmoji(item)}
                  aria-pressed={emoji === item}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="form-section">
            <span>테마 색상</span>

            <div className="color-options">
              {colors.map(item => (
                <button
                  type="button"
                  key={item}
                  className={`color-option ${
                    color === item ? 'selected' : ''
                  }`}
                  style={{ backgroundColor: item }}
                  onClick={() => setColor(item)}
                  aria-label={`색상 ${item}`}
                  aria-pressed={color === item}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="save-trip-button"
            disabled={!valid}
          >
            <Plane size={18} />
            {trip ? '변경사항 저장' : '여행 만들기'}
          </button>
        </form>
      </section>
    </div>
  )
}
