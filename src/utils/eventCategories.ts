
import type { TravelEvent } from '../types/travel'

export const eventCategories: Record<
  TravelEvent['category'],
  {
    label: string
    color: string
    background: string
  }
> = {
  flight: {
    label: '항공권',
    color: '#5478c9',
    background: '#dce7fb',
  },

  train: {
    label: '기차 및 교통',
    color: '#468fa5',
    background: '#dceef5',
  },

  hotel: {
    label: '숙소',
    color: '#9382bd',
    background: '#eee7fa',
  },

  activity: {
    label: '관광 및 액티비티',
    color: '#569b78',
    background: '#dceee3',
  },

  restaurant: {
    label: '식사 및 카페',
    color: '#c18e45',
    background: '#f8e7ce',
  },

  other: {
    label: '기타',
    color: '#64748b',
    background: '#e8edf4',
  },
}
