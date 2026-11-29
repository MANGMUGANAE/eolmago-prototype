// 알림 API (2-7 알림 화면, 홈 알림 종의 빨간 점)
import { apiRequest } from './client.js'

// 내 알림 전체 (최근 것부터, 읽은 것·안 읽은 것 모두)
// 돌려주는 값: [{
//   id, type: 'COMMENT'|'ZZAN_PICK'|'KEYWORD'|'CATEGORY', content: '서버가 만든 문장',
//   isRead, dealPostId(핫딜 글 알림이면 글 번호, 아니면 null), commentId, pushedAt(서버 시간 글자)
// }]
// 알림이 없으면 빈 배열
export async function getNotifications() {
  const data = await apiRequest('/api/v1/notifications')
  return (data ?? []).map(toNotification)
}

// 안 읽은 알림이 하나라도 있는지 (홈 알림 종의 빨간 점)
export async function hasUnreadNotifications() {
  const notifications = await getNotifications()
  return notifications.some((notification) => !notification.isRead)
}

function toNotification(notification) {
  return {
    id: notification.notificationId,
    type: notification.notificationType,
    content: notification.content ?? '',
    // 명세 예시는 read, 필드 설명은 readYn 이라 둘 다 받음 (백엔드 확인 필요)
    isRead: Boolean(notification.read ?? notification.readYn),
    dealPostId: notification.dealPostId ?? null,
    commentId: notification.commentId ?? null,
    pushedAt: notification.pushedAt,
  }
}
