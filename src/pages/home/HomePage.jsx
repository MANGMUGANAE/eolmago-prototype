// 2-1 홈 화면
import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import HotdealCard from '../../components/hotdeal/HotdealCard.jsx'
import BottomTabBar from '../../components/common/BottomTabBar.jsx'
import { ExcludeEndedCheckbox, SortDropdown } from '../../components/hotdeal/DealListFilters.jsx'
import { getCategories } from '../../api/dealPosts.js'
import { hasUnreadNotifications } from '../../api/notifications.js'
import { useDealPostList } from '../../hooks/useDealPostList.js'
import bellIcon from '../../assets/icons/bell.svg'
import notificationDot from '../../assets/home/notification-dot.svg'
import searchIcon from '../../assets/icons/search.svg'
import flameIcon from '../../assets/icons/flame.svg'
import chevronRightIcon from '../../assets/icons/chevron-right.svg'
import adPlaceholder from '../../assets/home/ad-placeholder.svg'
import './HomePage.css'

const ALL = '전체'
const POPULAR = '인기'
const AD_INTERVAL = 5 // 핫딜 5개마다 광고 1개
// 스크롤한 만큼 요소를 같이 밀어 올리고(아래로 스크롤), 다시 내려오게(위로 스크롤) 한다.
// 사용: const ref = useHideOnScroll() → <div ref={ref}>
// 스크롤은 1초에 수십 번 일어나서, React 상태(useState) 대신 요소의 위치(transform)를 직접 바꾼다.
function useHideOnScroll() {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    let lastScrollY = window.scrollY
    let offset = 0 // 지금 위로 밀려 올라간 거리 (0 = 다 보임, 요소 높이 = 다 숨음)

    const handleScroll = () => {
      const currentScrollY = Math.max(window.scrollY, 0) // 맨 위에서 튕기는 경우(음수) 방지
      const diff = currentScrollY - lastScrollY // 아래로 스크롤하면 +, 위로 스크롤하면 -
      lastScrollY = currentScrollY

      // 스크롤한 만큼 더하고, 0 ~ 요소 높이 사이로 자름
      offset = Math.min(Math.max(offset + diff, 0), element.offsetHeight)
      element.style.transform = `translateY(-${offset}px)`
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    // 화면을 벗어나면 스크롤 감지를 멈춤
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return ref
}

// ===== 목록 조건 =====

// 선택한 칩·종료 제외·정렬 → 핫딜 목록 API 조건
// selectedCategory: ALL | POPULAR | 카테고리 번호
function toDealQuery(selectedCategory, excludeEnded, sortOption) {
  return {
    categoryId: typeof selectedCategory === 'number' ? selectedCategory : undefined,
    // TODO: "인기" 기준이 서버의 핫딜 필터(hotDeal)와 같은지 백엔드 확인 필요
    hotDeal: selectedCategory === POPULAR,
    excludeEnded,
    sortType: sortOption,
  }
}

function CategoryChip({ label, isPopular = false, isSelected, onSelect }) {
  const className = [
    'home__chip',
    isPopular && 'home__chip--popular',
    isSelected && 'home__chip--selected',
    'text-label-14-medium',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button type="button" className={className} aria-pressed={isSelected} onClick={onSelect}>
      {isPopular && <img src={flameIcon} alt="" />}
      {label}
    </button>
  )
}

function AdSlot() {
  // TODO: 광고 데이터가 생기면 실제 광고로 교체 (지금은 피그마 예시 그대로)
  return (
    <div className="home__ad">
      <div className="home__ad-image">
        <img src={adPlaceholder} alt="" />
      </div>
      <div className="home__ad-body">
        <div className="home__ad-source text-caption-12-regular">
          <span className="home__ad-label text-caption-11-bold">광고</span>
          싱싱마켓
        </div>
        <p className="home__ad-title text-body-15-medium">첫 장보기 최대 50% 할인</p>
        <p className="home__ad-description text-label-13-regular">신규 가입하면 무료배송 쿠폰까지</p>
        <span className="home__ad-link text-label-13-bold">
          자세히 보기
          <img src={chevronRightIcon} alt="" />
        </span>
      </div>
    </div>
  )
}

function HomePage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([]) // [{ categoryId, categoryName }]
  const [selectedCategory, setSelectedCategory] = useState(ALL)
  const [excludeEnded, setExcludeEnded] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [sortOption, setSortOption] = useState('latest')
  const toolbarRef = useHideOnScroll()

  // 핫딜 목록 (조건이 바뀌면 첫 페이지부터 다시, 맨 아래로 스크롤하면 다음 페이지)
  const { deals, isLoading, error, hasNext, isLoadingMore, moreRef, retry } =
    useDealPostList(toDealQuery(selectedCategory, excludeEnded, sortOption))

  // 알림 종의 빨간 점: 안 읽은 알림이 있을 때만 (실패하면 점 없이)
  const [hasUnread, setHasUnread] = useState(false)
  useEffect(() => {
    let ignore = false
    hasUnreadNotifications()
      .then((result) => {
        if (!ignore) setHasUnread(result)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

  // 카테고리 칩: 화면에 처음 들어올 때 한 번 불러옴 (실패하면 전체·인기 칩만 보임)
  useEffect(() => {
    let ignore = false
    getCategories()
      .then((result) => {
        if (!ignore) setCategories(result)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

  const handleSearch = (event) => {
    event.preventDefault() // 폼 기본 동작(페이지 새로고침) 막기
    const keyword = searchKeyword.trim()
    if (!keyword) return
    navigate(`/search?q=${encodeURIComponent(keyword)}`)
  }

  // 이미 홈이라 주소는 그대로고, 맨 위로 부드럽게 올라감
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

  return (
    <div className="home">
      {/* 로고·알림 줄: 항상 화면 맨 위에 고정 */}
      <header className="home__header">
        <h1>
          <Link to="/home" className="home__wordmark" onClick={scrollToTop}>
            얼마고<span className="home__wordmark-point">?</span>
          </Link>
        </h1>
        {/* 누르면 2-7 알림 화면 */}
        <Link to="/notifications" className="home__bell" aria-label={hasUnread ? '알림, 새 알림 있음' : '알림'}>
          <img className="home__bell-icon" src={bellIcon} alt="" />
          {hasUnread && <img className="home__bell-dot" src={notificationDot} alt="" />}
        </Link>
      </header>

      {/* 검색창·카테고리·필터: 스크롤한 만큼 같이 밀려 올라가고 내려옴 */}
      <div className="home__toolbar" ref={toolbarRef}>
        {/* 검색창: label 로 감싸서 돋보기를 눌러도 입력칸에 커서가 들어감 */}
        <form className="home__search-wrap" role="search" onSubmit={handleSearch}>
          <label className="home__search">
            <img src={searchIcon} alt="" />
            <input
              type="search"
              className="home__search-input text-body-15-regular"
              placeholder="사기 전에 한 번, 검색해 보세요"
              aria-label="핫딜 검색"
              enterKeyHint="search"
              value={searchKeyword}
              onChange={(event) => setSearchKeyword(event.target.value)}
            />
          </label>
        </form>

        <nav className="home__categories" aria-label="카테고리">
          <CategoryChip
            label={ALL}
            isSelected={selectedCategory === ALL}
            onSelect={() => setSelectedCategory(ALL)}
          />
          <CategoryChip
            label={POPULAR}
            isPopular
            isSelected={selectedCategory === POPULAR}
            onSelect={() => setSelectedCategory(POPULAR)}
          />
          {categories.map((category) => (
            <CategoryChip
              key={category.categoryId}
              label={category.categoryName}
              isSelected={selectedCategory === category.categoryId}
              onSelect={() => setSelectedCategory(category.categoryId)}
            />
          ))}
        </nav>

        <div className="home__filter">
          <ExcludeEndedCheckbox checked={excludeEnded} onChange={setExcludeEnded} />
          <SortDropdown value={sortOption} onChange={setSortOption} />
        </div>
      </div>

      <ul className="home__deals">
        {deals.map((deal, index) => {
          const showAd = (index + 1) % AD_INTERVAL === 0
          const isLast = index === deals.length - 1
          return (
            <Fragment key={deal.id}>
              <li>
                <HotdealCard deal={deal} />
              </li>
              {showAd ? (
                <li>
                  <AdSlot />
                </li>
              ) : (
                !isLast && <li className="home__divider" aria-hidden="true" />
              )}
            </Fragment>
          )
        })}
      </ul>

      {isLoading && (
        <p className="home__empty text-body-15-regular" role="status">
          핫딜을 불러오는 중이에요
        </p>
      )}

      {!isLoading && error && (
        <div className="home__empty home__error text-body-15-regular" role="alert">
          <p>핫딜을 불러오지 못했어요</p>
          <button type="button" className="home__retry text-label-14-medium" onClick={retry}>
            다시 시도
          </button>
        </div>
      )}

      {!isLoading && !error && deals.length === 0 && (
        <p className="home__empty text-body-15-regular">조건에 맞는 핫딜이 없어요</p>
      )}

      {/* 다음 페이지가 있을 때만: 이 표시가 화면에 보이면 더 불러옴 */}
      {hasNext && (
        <div ref={moreRef} className="home__more text-label-13-medium" aria-hidden="true">
          {isLoadingMore ? '더 불러오는 중…' : ''}
        </div>
      )}

      <BottomTabBar />
    </div>
  )
}

export default HomePage
