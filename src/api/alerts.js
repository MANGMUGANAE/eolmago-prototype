// 알림 설정 API (키워드 알림 · 카테고리 알림)
import { apiRequest } from './client.js'

// 내 알림 설정
// 돌려주는 값: {
//   categories: [{ alertId, categoryId, categoryName, enabled }],  ← 전체 카테고리, 켠 것만 alertId 있음
//   keywords: [{ alertId, keyword }],                              ← 등록한 키워드만
// }
export async function getAlerts() {
  const data = await apiRequest('/api/v1/alerts')
  return {
    categories: data?.categories ?? [],
    keywords: data?.keywords ?? [],
  }
}

// 키워드 알림 등록 (응답에 alertId 가 없어서, 필요하면 getAlerts 로 다시 확인)
// 서버가 같은 키워드 중복 등록을 막지 않으므로, 부르기 전에 이미 있는지 확인할 것
export function createKeywordAlert(keyword) {
  return apiRequest('/api/v1/alerts', { method: 'POST', json: { keyword } })
}

// 알림 설정 삭제 (키워드·카테고리 공통)
export function deleteAlert(alertId) {
  return apiRequest(`/api/v1/alerts/${alertId}`, { method: 'DELETE' })
}

// ===== 7-4 알림 설정 화면용 =====
// 서버가 중복 등록을 막지 않으므로, 켤 때는 이미 있는지 먼저 확인하고 끌 때는 모두 지운다

// 이미 지워진 알림(404)은 성공으로 봄
async function deleteAlertIfExists(alertId) {
  try {
    await deleteAlert(alertId)
  } catch (error) {
    if (error.status !== 404) throw error
  }
}

const isSameKeyword = (a, b) => (a ?? '').trim().toLowerCase() === b.trim().toLowerCase()

export async function enableCategoryAlert(categoryId) {
  const { categories } = await getAlerts()
  if (categories.some((item) => item.categoryId === categoryId && item.enabled)) return
  await apiRequest('/api/v1/alerts', { method: 'POST', json: { categoryId } })
}

// 중복 등록된 카테고리는 조회에 하나씩만 나올 수 있어서, 꺼질 때까지 지우고 다시 확인
const MAX_DELETE_ROUNDS = 10

export async function disableCategoryAlert(categoryId) {
  for (let round = 0; round < MAX_DELETE_ROUNDS; round += 1) {
    const { categories } = await getAlerts()
    const targets = categories.filter((item) => item.categoryId === categoryId && item.enabled)
    if (targets.length === 0) return
    await Promise.all(targets.map((item) => deleteAlertIfExists(item.alertId)))
  }
}

export async function addKeywordAlert(keyword) {
  const { keywords } = await getAlerts()
  if (keywords.some((item) => isSameKeyword(item.keyword, keyword))) return
  await createKeywordAlert(keyword)
}

export async function removeKeywordAlert(keyword) {
  const { keywords } = await getAlerts()
  const targets = keywords.filter((item) => isSameKeyword(item.keyword, keyword))
  await Promise.all(targets.map((item) => deleteAlertIfExists(item.alertId)))
}
