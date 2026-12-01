// 신고 API
import { apiRequest } from './client.js'

// 핫딜 글 신고
// - content: 신고 사유 글 (서버가 사유를 글자 하나로 받음)
// 이미 신고한 글을 다시 신고해도 중복 저장되지 않고 성공으로 온다
export function reportDealPost(dealPostId, content) {
  return apiRequest('/api/v1/report-posts', { method: 'POST', json: { dealPostId, content } })
}
