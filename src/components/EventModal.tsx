
import { useState } from 'react'
import { X, CalendarPlus, Trash2, Lock } from 'lucide-react'
import type { TravelEvent } from '../types/travel'
import { eventCategories } from '../utils/eventCategories'
import './EventModal.css'

interface Props {
  tripId: string
  event?: TravelEvent
  initialStart: string
  initialEnd: string
  onClose: () => void
  onSave: (data: Omit<TravelEvent, 'id'>) => void
  onDelete?: () => void
}

export default function EventModal({
  tripId,
  event,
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

  const [notes, setNotes] = useState(
    event?.notes ?? ''
  )

  const [locked, setLocked] = useState(
    event?.locked ?? false
  )

  const valid =
    title.trim() &&
    start &&
    end &&
    start < end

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
              tripId,
              title: title.trim(),
              start,
              end,
              category,
              location: location.trim(),
              notes: notes.trim(),
              locked,
              reservationId: event?.reservationId,
              latitude:
                location.trim() === event?.location
                  ? event?.latitude
                  : undefined,
              longitude:
                location.trim() === event?.location
                  ? event?.longitude
                  : undefined,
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

          <label>
            장소

            <input
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Jungfraujoch, Switzerland"
            />
          </label>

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
              disabled={!valid}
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
