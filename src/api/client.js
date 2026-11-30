// 백엔드 API를 부를 때 공통으로 쓰는 함수 모음
//
// 모든 API는 apiRequest() 를 거쳐서 부른다. 이 함수가 대신 해 주는 일:
// 1) 서버 주소(API_BASE_URL)를 앞에 붙인다
// 2) 로그인 토큰을 Authorization 헤더에 붙인다
// 3) 토큰이 만료돼서 401이 오면 리프레시 토큰으로 새 토큰을 받고 한 번 더 시도한다
// 4) 서버 응답 { localDateTime, responseCode, statusCode, message, data } 에서 data 만 꺼내 준다
// 5) 실패하면 ApiError 를 던진다 (화면에서 try/catch 로 받아 안내 문구를 띄운다)
import {
  API_BASE_URL,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from './auth.js'

// 서버가 실패를 알려 줄 때 쓰는 에러
// status: HTTP 상태 (401, 404 …), code: 서버의 statusCode (예: 'NICKNAME_REQUIRED')
export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message ?? `요청에 실패했어요 (${status})`)
    this.name = 'ApiError'
    this.status = status
    this.code = body?.statusCode ?? null
  }
}

// 서버가 주는 이미지 주소는 '/files/...' 처럼 앞부분이 없어서 서버 주소를 붙여 준다
export function toImageUrl(path) {
  if (!path) return null
  if (/^https?:\/\//.test(path)) return path
  return `${API_BASE_URL}${path}`
}

// ===== 토큰 재발급 =====
// 리프레시 토큰은 한 번 쓰면 못 쓰게 되므로, 재발급은 동시에 한 번만 해야 한다
// - 같은 탭: 진행 중인 재발급(refreshPromise)을 같이 기다린다
// - 다른 탭: 브라우저 자물쇠(navigator.locks)로 한 탭씩 차례로 한다
const REFRESH_LOCK = 'eolmago.refresh'
const REFRESH_TIMEOUT_MS = 15000 // 응답이 안 오는 탭 때문에 다른 탭이 계속 기다리지 않게
const OTHER_TAB_WAIT_MS = 1000

let refreshPromise = null

// usedToken: 방금 401을 받은 요청이 쓴 액세스 토큰
function refreshTokens(usedToken) {
  // 그사이 새 토큰이 저장됐으면 재발급하지 않고 그 토큰으로 다시 시도
  if (hasNewAccessToken(usedToken)) return Promise.resolve(true)

  if (!refreshPromise) {
    const refresh = () => (hasNewAccessToken(usedToken) ? true : requestNewTokens())
    // 자물쇠가 없는 환경(http 주소로 휴대폰에서 열었을 때 등)에서는 바로 재발급
    const result = navigator.locks ? navigator.locks.request(REFRESH_LOCK, refresh) : refresh()
    refreshPromise = Promise.resolve(result).finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

function hasNewAccessToken(usedToken) {
  const current = getAccessToken()
  return Boolean(current) && current !== usedToken
}

// 리프레시 토큰이 거절됐을 때: 다른 탭이 먼저 써서일 수 있으니 새 토큰이 저장되는지 잠깐 기다려 본다
async function waitForOtherTab(sentRefreshToken) {
  const deadline = Date.now() + (navigator.locks ? 0 : OTHER_TAB_WAIT_MS)
  for (;;) {
    const current = getRefreshToken()
    if (current !== sentRefreshToken) return Boolean(current)
    if (Date.now() >= deadline) return false
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
}

// - 성공: true
// - 리프레시 토큰을 더 이상 쓸 수 없음(없음·401·403): false → 다시 로그인해야 함
// - 인터넷 끊김·서버 오류처럼 잠깐의 문제: ApiError 를 던짐 → 토큰은 지우지 않음 (나중에 다시 시도하면 됨)
async function requestNewTokens() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  let response
  try {
    // 이 API만 액세스 토큰이 아니라 리프레시 토큰을 보낸다
    response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${refreshToken}` },
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    })
  } catch {
    // 서버에 닿지 못함 (status 0 = 응답 자체를 받지 못했다는 뜻)
    throw new ApiError(0, null)
  }

  if (response.status === 401 || response.status === 403) return waitForOtherTab(refreshToken)

  const body = await response.json().catch(() => null)
  // 서버 오류이거나, 성공이라면서 새 토큰이 없는 이상한 응답
  if (!response.ok || !body?.data?.accessToken) {
    throw new ApiError(response.status, body)
  }

  // 다시 받으면 두 토큰 모두 새 값으로 바뀌므로 둘 다 저장한다
  saveTokens(body.data)
  return true
}

// ===== API 요청 =====
// path: '/api/v1/...' 처럼 서버 주소 뒤에 붙는 부분
// options.method: 'GET'(기본) · 'POST' · 'DELETE'
// options.query: 주소 뒤에 ?key=value 로 붙일 값 (값이 없는 항목은 빼고 보냄)
// options.json: JSON 으로 보낼 내용
// options.formData: 파일과 함께 보낼 내용 (FormData)
export async function apiRequest(path, { method = 'GET', query, json, formData } = {}) {
  const url = new URL(`${API_BASE_URL}${path}`)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value)
      }
    }
  }

  let accessToken = null // 마지막 요청에 쓴 토큰
  const send = () => {
    const headers = {}
    accessToken = getAccessToken()
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`

    let body
    if (json !== undefined) {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(json)
    } else if (formData) {
      // FormData 는 Content-Type 을 직접 쓰지 않는다 (브라우저가 알아서 붙임)
      body = formData
    }

    return fetch(url, { method, headers, body })
  }

  let response = await send()

  // 토큰이 만료됐으면 새로 받아서 한 번만 다시 시도
  if (response.status === 401 && (await refreshTokens(accessToken))) {
    response = await send()
  }

  // 응답 본문이 없거나 JSON 이 아닐 수도 있어서 실패해도 null 로 둔다
  const body = await response.json().catch(() => null)

  if (!response.ok) {
    // 재발급까지 실패한 401이면 저장된 토큰은 더 이상 쓸 수 없다
    // (그사이 다른 탭이 새로 받은 토큰은 지우지 않음)
    if (response.status === 401 && getAccessToken() === accessToken) clearTokens()
    throw new ApiError(response.status, body)
  }

  return body?.data ?? null
}
