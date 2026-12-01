// 신고 API
import { apiRequest } from './client.js'

// 핫딜 글 신고
// - content: 신고 사유 글 (서버가 사유를 글자 하나로 받음)
// 돌려주는 값: 새로 접수됐으면 true, 이미 신고한 글이면 false (중복 저장되지 않고 성공으로 옴)
export async function reportDealPost(dealPostId, content) {
  const data = await apiRequest('/api/v1/report-posts', { method: 'POST', json: { dealPostId, content } })
  return data?.valid !== false
}
