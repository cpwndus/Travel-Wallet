
export interface BookingPlatform {
  name: string
  url: string
  guide: string
}

export const bookingPlatforms: BookingPlatform[] = [
  {
    name: 'Trip.com',
    url: 'https://kr.trip.com/',
    guide: '로그인 후 예약 내역을 확인하세요.',
  },
  {
    name: '마이리얼트립',
    url: 'https://www.myrealtrip.com/',
    guide: '로그인 후 내 여행에서 예약을 확인하세요.',
  },
  {
    name: 'Klook',
    url: 'https://www.klook.com/ko/',
    guide: '로그인 후 예약 내역을 확인하세요.',
  },
  {
    name: 'Booking.com',
    url: 'https://www.booking.com/',
    guide: '로그인 후 예약 내역을 확인하세요.',
  },
  {
    name: 'Agoda',
    url: 'https://www.agoda.com/',
    guide: '로그인 후 예약 관리 메뉴를 이용하세요.',
  },
  {
    name: 'Airbnb',
    url: 'https://www.airbnb.co.kr/',
    guide: '여행 메뉴에서 예약을 확인하세요.',
  },
  {
    name: '대한항공',
    url: 'https://www.koreanair.com/',
    guide: '예약 조회 메뉴를 이용하세요.',
  },
  {
    name: 'United Airlines',
    url: 'https://www.united.com/',
    guide: 'My Trips에서 예약을 확인하세요.',
  },
  {
    name: 'Air Premia',
    url: 'https://www.airpremia.com/',
    guide: '예약 조회 메뉴를 이용하세요.',
  },
  {
    name: 'Delta',
    url: 'https://www.delta.com/',
    guide: 'My Trips에서 예약을 확인하세요.',
  },
  {
    name: 'Finnair',
    url: 'https://www.finnair.com/',
    guide: 'Manage Booking을 이용하세요.',
  },
  {
    name: 'KLM',
    url: 'https://www.klm.com/',
    guide: 'My Trip에서 예약을 확인하세요.',
  },
  {
    name: 'Ryanair',
    url: 'https://www.ryanair.com/',
    guide: '예약 관리 메뉴를 이용하세요.',
  },
  {
    name: 'easyJet',
    url: 'https://www.easyjet.com/',
    guide: 'Manage Bookings를 이용하세요.',
  },
  {
    name: 'Eurowings',
    url: 'https://www.eurowings.com/',
    guide: '예약 관리 메뉴를 이용하세요.',
  },
  {
    name: 'DB',
    url: 'https://www.bahn.de/',
    guide: '예약 내역에서 승차권을 확인하세요.',
  },
  {
    name: 'ÖBB',
    url: 'https://www.oebb.at/',
    guide: '예약 내역을 확인하세요.',
  },
  {
    name: 'Eurail',
    url: 'https://www.eurail.com/',
    guide: '계정 또는 Rail Planner에서 확인하세요.',
  },
  {
    name: 'SBB',
    url: 'https://www.sbb.ch/',
    guide: '예약 내역을 확인하세요.',
  },
  {
    name: 'NS',
    url: 'https://www.ns.nl/',
    guide: '계정에서 예약을 확인하세요.',
  },
  {
    name: 'FlixBus',
    url: 'https://www.flixbus.com/',
    guide: 'Manage My Booking을 이용하세요.',
  },
  {
    name: '기타',
    url: '',
    guide: '예약 사이트 주소를 직접 입력하세요.',
  },
]

const aliases: Record<string, string> = {
  '트립닷컴': 'Trip.com',
  '클룩': 'Klook',
  '부킹닷컴': 'Booking.com',
  '아고다': 'Agoda',
  '에어비앤비': 'Airbnb',
  '유나이티드': 'United Airlines',
  '에어프레미아': 'Air Premia',
  '델타': 'Delta',
  '핀에어': 'Finnair',
  '유레일': 'Eurail',
}

export function findBookingPlatform(name: string) {
  const normalized = name.trim()
  const target = aliases[normalized] ?? normalized

  return bookingPlatforms.find(
    platform =>
      platform.name.toLowerCase() === target.toLowerCase()
  )
}

export function getBookingUrl(name: string): string {
  return findBookingPlatform(name)?.url ?? ''
}

export function safeBookingUrl(url?: string) {
  if (!url) return undefined

  try {
    const parsed = new URL(url)

    if (parsed.protocol !== 'https:') {
      return undefined
    }

    if (parsed.username || parsed.password) {
      return undefined
    }

    return parsed.href
  } catch {
    return undefined
  }
}
