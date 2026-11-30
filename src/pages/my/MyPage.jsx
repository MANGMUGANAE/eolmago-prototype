// 7-1 마이 화면 (주소: /my, 탭 바의 "마이")
import { Link, Navigate, useNavigate } from 'react-router'
import BottomTabBar from '../../components/common/BottomTabBar.jsx'
import RankBadge from '../../components/common/RankBadge.jsx'
import { clearTokens, getAccessToken } from '../../api/auth.js'
import avatarPlaceholder from '../../assets/profile/avatar-placeholder-56.svg'
import coinIcon from '../../assets/icons/coin-36.svg'
import chevron16Icon from '../../assets/icons/chevron-right-16-gray500.svg'
import chevron18Icon from '../../assets/icons/chevron-right-18.svg'
import chevron20Icon from '../../assets/icons/chevron-right-20.svg'
import feedbackIcon from '../../assets/icons/feedback-22.svg'
import './MyPage.css'

// ⚠️ 피그마 예시 값. 누구에게나 똑같이 나온다
// TODO: 내 정보·짠돌주화·업적 API가 생기면 서버 값으로 교체
const EXAMPLE = {
  nickname: '짠돌이자취러',
  rank: 'BEGINNER',
  coins: 120,
  rewardCount: 1,
  promotion: '2/3',
}

// to 가 없는 메뉴는 아직 화면이 없어서 눌러도 이동하지 않는다
// TODO: 7-4 알림 설정 화면을 만들면 to 를 추가
const MENU_GROUPS = [
  { title: '내가 쓴 글', items: [{ label: '내가 쓴 핫딜' }, { label: '내 질문 · 답변' }] },
  { title: '알림', items: [{ label: '알림 설정' }] },
  { title: '고객센터', items: [{ label: '1:1 문의하기' }, { label: '내 문의 내역' }, { label: '공지사항' }] },
]

// 화살표: 아이콘마다 정해진 크기(16·18·20px) 자리의 가운데에 그림
function Chevron({ icon, size }) {
  return (
    <span className="my__chevron" style={{ width: size, height: size }}>
      <img src={icon} alt="" />
    </span>
  )
}

function MenuRow({ label, to }) {
  const className = 'my__row text-body-15-regular'
  const content = (
    <>
      {label}
      <Chevron icon={chevron18Icon} size={18} />
    </>
  )

  return to ? (
    <Link to={to} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" className={className}>
      {content}
    </button>
  )
}

function MyPage() {
  const navigate = useNavigate()

  // 이 기기에 저장된 토큰을 지우고 로그인 화면으로
  // TODO: 로그아웃 API가 생기면 서버의 리프레시 토큰도 함께 없애기
  const handleLogout = () => {
    clearTokens()
    navigate('/login', { replace: true })
  }

  // 로그인하지 않고 주소로 바로 들어온 경우
  if (!getAccessToken()) return <Navigate to="/login" replace />

  return (
    <div className="my">
      <h1 className="my__title text-title-28-bold">마이</h1>

      {/* ===== 프로필 · 짠돌주화 · 업적 ===== */}
      <button type="button" className="my__card my__profile">
        <img className="my__avatar" src={avatarPlaceholder} alt="" />
        <span className="my__name-row">
          <span className="my__name text-heading-18-bold">{EXAMPLE.nickname}</span>
          <RankBadge rank={EXAMPLE.rank} />
        </span>
        <Chevron icon={chevron20Icon} size={20} />
      </button>

      <div className="my__card my__wallet">
        <img src={coinIcon} alt="" />
        <p className="my__wallet-text">
          <span className="my__wallet-label text-caption-12-regular">보유 짠돌주화</span>
          <span className="text-heading-18-bold">{EXAMPLE.coins.toLocaleString('ko-KR')}개</span>
        </p>
      </div>

      <button type="button" className="my__card my__achievements">
        <span className="text-heading-16-bold">업적</span>
        <span className="my__badge my__badge--reward text-caption-11-medium">
          받을 보상 {EXAMPLE.rewardCount}
        </span>
        <span className="my__badge my__badge--promotion text-caption-11-medium">
          승급 진행 중 {EXAMPLE.promotion}
        </span>
        <span className="my__see-all text-label-13-medium">
          전체보기
          <Chevron icon={chevron16Icon} size={16} />
        </span>
      </button>

      {/* ===== 메뉴 ===== */}
      {MENU_GROUPS.map((group) => (
        <section key={group.title}>
          <h2 className="my__group-title text-body-16-medium">{group.title}</h2>
          <div className="my__card my__menu">
            {group.items.map((item) => (
              <MenuRow key={item.label} {...item} />
            ))}
          </div>
        </section>
      ))}

      {/* ===== 피드백 · 로그아웃 ===== */}
      <button type="button" className="my__card my__feedback">
        <span className="my__feedback-icon">
          <img src={feedbackIcon} alt="" />
        </span>
        <span className="my__feedback-text">
          <span className="text-body-15-bold">얼마고를 같이 만들어 주세요</span>
          <span className="my__feedback-description text-caption-12-regular">
            의견을 남기면 짠돌주화 30개를 드려요
          </span>
        </span>
        <Chevron icon={chevron18Icon} size={18} />
      </button>

      <button type="button" className="my__card my__logout text-body-15-medium" onClick={handleLogout}>
        로그아웃
      </button>

      <BottomTabBar />
    </div>
  )
}

export default MyPage
