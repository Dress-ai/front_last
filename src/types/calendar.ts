export interface CalendarEvent {
  id: string
  date: string // YYYY-MM-DD format
  event_type: string
  outfitId?: string | null
  createdAt: Date
}

export interface CalendarDay {
  day: number
  isCurrentMonth: boolean
  isToday: boolean
  date: Date
}
