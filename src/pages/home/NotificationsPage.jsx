// 2-7 알림 화면 (주소: /notifications, 홈 알림 종을 누르면 옴)
// - 받은 알림을 최근 것부터 "오늘 / 이번 주 / 이전 알림"으로 묶어서 보여 준다
// - 안 읽은 알림은 연한 초록 배경
// - 핫딜 글 알림(키워드·카테고리·댓글)은 누르면 그 핫딜 상세로 이동
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { getNotifications } from '../../api/notifications.js'
import { formatTimeAgo, parseServerTime } from '../../utils/time.js'
import backIcon from '../../assets/icons/back.svg'
import './NotificationsPage.css'

// 서버 알림 종류 → 위쪽 작은 글씨 (피그마 2-7)
const TYPE_LABELS = {
  COMMENT: '새 댓글',
  ZZAN_PICK: '짠픽 선정',
  KEYWORD: '키워드 알림',
  CATEGORY: '카테고리 알림',
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

// 알림을 보낸 시각 → 묶음 이름
// 오늘 0시 이후면 '오늘', 7일 안이면 '이번 주', 그보다 오래되면 '이전 알림'
function getSectionLabel(pushedAt, now) {
  const date = parseServerTime(pushedAt)
  if (!date) return '이전 알림'
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (date >= startOfToday) return '오늘'
  if (now - date < WEEK_MS) return '이번 주'
  return '이전 알림'
}

// 최근 것부터 온 알림을 묶음별로 나누기: [{ label: '오늘', items: [...] }, …]
function groupBySection(notifications, now) {
  const sections = []
  for (const notification of notifications) {
    const label = getSectionLabel(notification.pushedAt, now)
    const last = sections[sections.length - 1]
    if (last && last.label === label) last.items.push(notification)
    else sections.push({ label, items: [notification] })
  }
  return sections
}

function NotificationItem({ notification }) {
  const className = `notifications__item${notification.isRead ? '' : ' notifications__item--unread'}`
  const body = (
    <>
      <p className="notifications__type text-caption-12-medium">
        {TYPE_LABELS[notification.type] ?? '알림'}
      </p>
      <p className="notifications__content text-body-15-medium">{notification.content}</p>
      <p className="notifications__time text-caption-12-regular">{formatTimeAgo(notification.pushedAt)}</p>
    </>
  )

  // 핫딜 글과 연결된 알림만 누를 수 있음
  // TODO: 댓글 알림은 commentId 로 그 댓글 위치까지 내려 주기
  if (notification.dealPostId) {
    return (
      <Link to={`/hotdeal/${notification.dealPostId}`} className={className}>
        {body}
      </Link>
    )
  }
  return <div className={className}>{body}</div>
}

function NotificationsPage() {
  const navigate = useNavigate()
  // status: 'loading' | 'done' | 'error'
  const [state, setState] = useState({ status: 'loading', notifications: [] })
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let ignore = false
    getNotifications()
      .then((notifications) => {
        if (!ignore) setState({ status: 'done', notifications })
      })
      .catch((error) => {
        if (ignore) return
        if (error.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setState({ status: 'error', notifications: [] })
      })
    return () => {
      ignore = true
    }
  }, [retryCount, navigate])

  // 앱 안에서 온 경우 이전 화면으로, 주소로 바로 들어온 경우 홈으로
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/home')
  }

  const handleRetry = () => {
    setState({ status: 'loading', notifications: [] })
    setRetryCount((count) => count + 1)
  }

  const sections = groupBySection(state.notifications, new Date())

  return (
    <div className="notifications">
      <header className="notifications__nav">
        <div className="notifications__nav-side">
          <button type="button" className="notifications__back" aria-label="뒤로 가기" onClick={goBack}>
            <img src={backIcon} alt="" />
          </button>
        </div>
        <h1 className="notifications__title text-heading-17-bold">알림</h1>
        <div className="notifications__nav-side notifications__nav-side--end">
          {/* TODO: 읽음 처리 API 가 생기면 연결 (지금은 서버에 읽음 처리 API 가 없음) */}
          <button
            type="button"
            className="notifications__read-all text-label-14-medium"
            disabled
            title="준비 중이에요"
          >
            모두 읽음
          </button>
        </div>
      </header>

      {state.status === 'loading' && (
        <p className="notifications__message text-body-15-regular" role="status">
          알림을 불러오는 중이에요
        </p>
      )}

      {state.status === 'error' && (
        <div className="notifications__message notifications__message--error text-body-15-regular" role="alert">
          <p>알림을 불러오지 못했어요</p>
          <button type="button" className="notifications__retry text-label-14-medium" onClick={handleRetry}>
            다시 시도
          </button>
        </div>
      )}

      {state.status === 'done' && sections.length === 0 && (
        <p className="notifications__message text-body-15-regular">아직 받은 알림이 없어요</p>
      )}

      {sections.map((section) => (
        <section key={section.label} aria-label={section.label}>
          <h2 className="notifications__section text-label-13-bold">{section.label}</h2>
          <ul className="notifications__list">
            {section.items.map((notification) => (
              <li key={notification.id}>
                <NotificationItem notification={notification} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export default NotificationsPage
