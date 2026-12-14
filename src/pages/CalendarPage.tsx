
import { useState, useRef } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import koLocale from '@fullcalendar/core/locales/ko'
import { Plus, CalendarDays } from 'lucide-react'
import EventModal from '../components/EventModal'
import { eventCategories } from '../utils/eventCategories'
import type { Trip, TravelEvent } from '../types/travel'
import './CalendarPage.css'

interface Props {
  trip: Trip
  events: TravelEvent[]
  onAdd: (data: Omit<TravelEvent, 'id'>) => void
  onUpdate: (
    id: string,
    data: Partial<Omit<TravelEvent, 'id'>>
  ) => void
  onDelete: (id: string) => void
}

function localDateTime(date: Date) {
  const pad = (n: number) =>
    String(n).padStart(2, '0')

  return (
    `${date.getFullYear()}-` +
    `${pad(date.getMonth() + 1)}-` +
    `${pad(date.getDate())}T` +
    `${pad(date.getHours())}:` +
    `${pad(date.getMinutes())}`
  )
}

export default function CalendarPage({
  trip,
  events,
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const calendarRef = useRef<FullCalendar>(null)

  const [modalOpen, setModalOpen] = useState(false)

  const [editingEvent, setEditingEvent] =
    useState<TravelEvent | undefined>()

  const [initialStart, setInitialStart] =
    useState(`${trip.startDate}T09:00`)

  const [initialEnd, setInitialEnd] =
    useState(`${trip.startDate}T10:00`)

  const tripEvents = events.filter(
    event => event.tripId === trip.id
  )

  const openCreate = (
    start: string,
    end: string
  ) => {
    setEditingEvent(undefined)
    setInitialStart(start)
    setInitialEnd(end)
    setModalOpen(true)
  }

  const openDefaultEvent = () => {
    const currentDate =
      calendarRef.current?.getApi().getDate()

    const date = currentDate
      ? localDateTime(currentDate).slice(0, 10)
      : trip.startDate

    const targetDate =
      date < trip.startDate || date > trip.endDate
        ? trip.startDate
        : date

    openCreate(
      `${targetDate}T09:00`,
      `${targetDate}T10:00`
    )
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingEvent(undefined)
  }

  const handleSave = (
    data: Omit<TravelEvent, 'id'>
  ) => {
    if (editingEvent) {
      onUpdate(editingEvent.id, data)
    } else {
      onAdd(data)
    }

    closeModal()
  }

  const handleDelete = () => {
    if (!editingEvent) return

    if (
      window.confirm(
        `"${editingEvent.title}" 일정을 삭제하시겠습니까?`
      )
    ) {
      onDelete(editingEvent.id)
      closeModal()
    }
  }

  const calendarEvents = tripEvents.map(event => {
    const category = eventCategories[event.category]

    return {
      id: event.id,
      title: event.locked
        ? `🔒 ${event.title}`
        : event.title,
      start: event.start,
      end: event.end,
      backgroundColor: category.background,
      borderColor: category.color,
      textColor: category.color,
      editable: !event.locked,
      startEditable: !event.locked,
      durationEditable: !event.locked,
      allDay: false,
    }
  })

  const mobile = window.innerWidth <= 700

  return (
    <section className="calendar-page">
      <div className="calendar-heading">
        <div>
          <h2>
            <CalendarDays size={23} />
            여행 시간표
          </h2>

          <p>
            {tripEvents.length}개의 일정이 등록되어 있습니다.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={openDefaultEvent}
        >
          <Plus size={18} />
          일정 추가
        </button>
      </div>

      <div className="calendar-legend">
        {Object.entries(eventCategories).map(
          ([key, category]) => (
            <div
              className="legend-item"
              key={key}
            >
              <span
                style={{
                  backgroundColor: category.color,
                }}
              />
              {category.label}
            </div>
          )
        )}
      </div>

      <div className="calendar-container">
        <FullCalendar
          ref={calendarRef}
          plugins={[
            dayGridPlugin,
            timeGridPlugin,
            interactionPlugin,
          ]}
          locale={koLocale}
          initialView={
            mobile ? 'timeGridDay' : 'timeGridWeek'
          }
          initialDate={trip.startDate}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          buttonText={{
            today: '오늘',
            month: '월간',
            week: '주간',
            day: '일간',
          }}
          firstDay={1}
          weekends={true}
          allDaySlot={false}
          selectable={true}
          selectMirror={true}
          editable={true}
          eventResizableFromStart={true}
          nowIndicator={true}
          dayMaxEvents={3}
          height="auto"
          slotMinTime="00:00:00"
          slotMaxTime="24:00:00"
          scrollTime="07:00:00"
          slotDuration="00:30:00"
          slotLabelInterval="01:00:00"
          slotLabelFormat={{
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }}
          eventTimeFormat={{
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }}
          events={calendarEvents}
          dayCellClassNames={info => {
            const date =
              localDateTime(info.date).slice(0, 10)

            return date >= trip.startDate &&
              date <= trip.endDate
              ? ['trip-day']
              : ['outside-trip-day']
          }}
          dateClick={info => {
            const start = new Date(info.date)

            if (info.allDay) {
              start.setHours(9, 0, 0, 0)
            }

            const end = new Date(
              start.getTime() + 60 * 60 * 1000
            )

            openCreate(
              localDateTime(start),
              localDateTime(end)
            )
          }}
          select={info => {
            const start = new Date(info.start)
            let end = new Date(info.end)

            if (info.allDay) {
              start.setHours(9, 0, 0, 0)

              end = new Date(
                start.getTime() + 60 * 60 * 1000
              )
            }

            openCreate(
              localDateTime(start),
              localDateTime(end)
            )
          }}
          eventClick={info => {
            const event = tripEvents.find(
              item => item.id === info.event.id
            )

            if (!event) return

            setEditingEvent(event)
            setInitialStart(event.start)
            setInitialEnd(event.end)
            setModalOpen(true)
          }}
          eventDrop={info => {
            const event = info.event

            if (
              !event.start ||
              !event.end ||
              tripEvents.find(
                item => item.id === event.id
              )?.locked
            ) {
              info.revert()
              return
            }

            onUpdate(event.id, {
              start: localDateTime(event.start),
              end: localDateTime(event.end),
            })
          }}
          eventResize={info => {
            const event = info.event

            if (
              !event.start ||
              !event.end ||
              tripEvents.find(
                item => item.id === event.id
              )?.locked
            ) {
              info.revert()
              return
            }

            onUpdate(event.id, {
              start: localDateTime(event.start),
              end: localDateTime(event.end),
            })
          }}
        />
      </div>

      <div className="calendar-guide">
        <span>
          빈 시간대를 클릭하거나 드래그하여 일정을 추가하세요.
        </span>
        <span>
          등록된 일정은 클릭하면 수정할 수 있습니다.
        </span>
      </div>

      {modalOpen && (
        <EventModal
          tripId={trip.id}
          event={editingEvent}
          initialStart={initialStart}
          initialEnd={initialEnd}
          onClose={closeModal}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </section>
  )
}
