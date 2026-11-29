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
