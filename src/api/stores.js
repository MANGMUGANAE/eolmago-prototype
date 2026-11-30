// 판매처 API
import { apiRequest } from './client.js'

// 상품 링크로 판매처 찾기
// 돌려주는 값: { id, name }. 등록되지 않은 판매처나 단축 주소라서 찾지 못하면 null
export async function findStoreByLink(purchaseLink) {
  try {
    const data = await apiRequest('/api/v1/stores/search', {
      method: 'POST',
      json: { purchaseLink },
    })
    return data ? { id: data.storeId, name: data.storeName } : null
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
}
