
export interface PlaceResult {
  place_id: number
  display_name: string
  lat: string
  lon: string
}

const CACHE_KEY = 'travel-wallet-geocoding'

let lastRequest = 0
let searching = false

const SEARCH_URL =
  'https://nominatim.openstreetmap.org/search'

function loadCache(): Record<string, PlaceResult[]> {
  try {
    return JSON.parse(
      localStorage.getItem(CACHE_KEY) || '{}'
    )
  } catch {
    return {}
  }
}

export async function searchPlace(
  query: string
): Promise<PlaceResult[]> {
  const keyword = query.trim()

  if (!keyword) return []

  const key = keyword.toLowerCase()
  const cache = loadCache()

  if (Object.hasOwn(cache, key)) {
    return cache[key]
  }

  if (searching) {
    throw new Error('이미 검색 중입니다.')
  }

  searching = true

  try {
    const delay = Math.max(
      0,
      1100 - (Date.now() - lastRequest)
    )

    if (delay > 0) {
      await new Promise(resolve =>
        setTimeout(resolve, delay)
      )
    }

    lastRequest = Date.now()

    const params = new URLSearchParams({
      q: keyword,
      format: 'jsonv2',
      limit: '5',
      'accept-language': 'ko,en',
    })

    const response = await fetch(
      `${SEARCH_URL}?${params.toString()}`,
      {
        referrerPolicy: 'strict-origin-when-cross-origin',
      }
    )

    if (!response.ok) {
      throw new Error(
        `장소 검색 실패 (${response.status})`
      )
    }

    const results: PlaceResult[] =
      await response.json()

    cache[key] = results

    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify(cache)
      )
    } catch {
      // 캐시 저장 실패 시에도 검색 결과는 반환
    }

    return results
  } finally {
    searching = false
  }
}
