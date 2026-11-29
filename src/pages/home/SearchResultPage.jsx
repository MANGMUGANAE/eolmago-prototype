// 2-6 검색 결과 화면 (주소: /search?q=검색어)
// - 홈 검색창에서 Enter 를 누르면 이 화면으로 온다
// - 위쪽 검색창에서 검색어를 바꿔 다시 검색할 수 있다 (주소의 q 만 바뀜)
// - 키워드 알림: '검색어' 로 새 핫딜이 올라오면 알림 받기 (알림 설정 API)
// - 목록은 홈과 같은 핫딜 카드, 제목 속 검색어는 초록 굵은 글씨
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import HotdealCard from '../../components/hotdeal/HotdealCard.jsx'
import { ExcludeEndedCheckbox, SortDropdown } from '../../components/hotdeal/DealListFilters.jsx'
import { useDealPostList } from '../../hooks/useDealPostList.js'
import { createKeywordAlert, deleteAlert, getAlerts } from '../../api/alerts.js'
import backIcon from '../../assets/icons/back.svg'
import searchIcon from '../../assets/icons/search.svg'
import clearIcon from '../../assets/icons/clear-outline-18.svg'
import bellIcon from '../../assets/icons/bell-15.svg'
import bellOnIcon from '../../assets/icons/bell-15-on.svg'
import './SearchResultPage.css'

// 31 → "31", 1350 → "1,350"
const formatNumber = (value) => value.toLocaleString('ko-KR')

// 내 키워드 알림 중 이 검색어와 같은 것들의 alertId (대소문자 무시)
// 서버가 중복 등록을 막지 않아서 여러 개일 수 있음
function findKeywordAlertIds(keywordAlerts, keyword) {
  const target = keyword.toLowerCase()
  return keywordAlerts
    .filter((alert) => alert.keyword?.trim().toLowerCase() === target)
    .map((alert) => alert.alertId)
}

// '검색어' 키워드 알림 카드 (피그마 "Keyword Alert")
// 알림을 켠 모양은 피그마에 없어서 임의로 정함: 초록 테두리·글자 + "알림 받는 중"
function KeywordAlertCard({ keyword }) {
  const navigate = useNavigate()
  // 이 검색어로 등록된 알림 번호들. null = 아직 확인 중
  const [alertIds, setAlertIds] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  // 이미 이 검색어로 알림을 켜 두었는지 확인
  useEffect(() => {
    let ignore = false
    getAlerts()
      .then((result) => {
        if (!ignore) setAlertIds(findKeywordAlertIds(result.keywords, keyword))
      })
      .catch(() => {
        // 확인을 못 하면 꺼진 상태로 보여 줌
        if (!ignore) setAlertIds([])
      })
    return () => {
      ignore = true
    }
  }, [keyword])

  const isOn = alertIds !== null && alertIds.length > 0

  const handleToggle = async () => {
    if (alertIds === null || isSaving) return
    setIsSaving(true)
    try {
      if (isOn) {
        await Promise.all(alertIds.map((alertId) => deleteAlert(alertId)))
        setAlertIds([])
      } else {
        await createKeywordAlert(keyword)
        // 등록 응답에 alertId 가 없어서 다시 불러와 번호를 얻음 (끌 때 필요)
        const result = await getAlerts()
        setAlertIds(findKeywordAlertIds(result.keywords, keyword))
      }
    } catch (error) {
      if (error.status === 401) navigate('/login', { replace: true })
      // 그 밖의 실패는 버튼 상태를 그대로 둠
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="search__alert" aria-label="키워드 알림">
      <div className="search__alert-card">
        <div className="search__alert-text">
          <p className="search__alert-title text-body-15-bold">
            <span className="search__alert-keyword">&apos;{keyword}&apos;</span> 키워드 알림
          </p>
          <p className="search__alert-description text-caption-12-regular">
            새 핫딜이 올라오면 바로 알려드려요
          </p>
        </div>
        <button
          type="button"
          className={`search__alert-toggle text-label-13-medium${isOn ? ' search__alert-toggle--on' : ''}`}
          aria-pressed={isOn}
          disabled={alertIds === null || isSaving}
          onClick={handleToggle}
        >
          <img src={isOn ? bellOnIcon : bellIcon} alt="" />
          {isOn ? '알림 받는 중' : '알림 받기'}
        </button>
      </div>
    </section>
  )
}

// 검색어 하나에 대한 화면. 검색어가 바뀌면 key 로 새로 만들어서 입력칸·필터·스크롤이 처음 상태가 됨
function SearchResultView({ keyword }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [inputValue, setInputValue] = useState(keyword)
  const [excludeEnded, setExcludeEnded] = useState(false)
  const [sortType, setSortType] = useState('latest')

  const { deals, total, isLoading, error, hasNext, isLoadingMore, moreRef, retry } =
    useDealPostList({ keyword, excludeEnded, sortType }, { enabled: Boolean(keyword) })

  // 새 검색어로 바뀌면 맨 위부터 보여 줌
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // 앱 안에서 온 경우 이전 화면으로, 주소로 바로 들어온 경우 홈으로
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/home')
  }

  const handleSubmit = (event) => {
    event.preventDefault() // 폼 기본 동작(페이지 새로고침) 막기
    const nextKeyword = inputValue.trim()
    if (!nextKeyword) return
    inputRef.current.blur() // 휴대폰 키보드 닫기
    if (nextKeyword !== keyword) {
      // 검색어만 바꾸고, 뒤로 가기는 홈으로 바로 가도록 기록을 쌓지 않음
      navigate(`/search?q=${encodeURIComponent(nextKeyword)}`, { replace: true })
    }
  }

  const handleClear = () => {
    setInputValue('')
    inputRef.current.focus()
  }

  return (
    <div className="search">
      {/* 뒤로 가기 + 검색창: 항상 화면 맨 위에 고정 */}
      <header className="search__header">
        <button type="button" className="search__back" aria-label="뒤로 가기" onClick={goBack}>
          <img src={backIcon} alt="" />
        </button>
        <form className="search__field" role="search" onSubmit={handleSubmit}>
          {/* label 로 감싸서 돋보기를 눌러도 입력칸에 커서가 들어감 */}
          <label className="search__label">
            <img src={searchIcon} alt="" />
            <input
              ref={inputRef}
              type="search"
              className="search__input text-body-15-medium"
              placeholder="사기 전에 한 번, 검색해 보세요"
              aria-label="핫딜 검색"
              enterKeyHint="search"
              autoFocus={!keyword}
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
            />
          </label>
          {inputValue && (
            <button type="button" className="search__clear" aria-label="검색어 지우기" onClick={handleClear}>
              <img src={clearIcon} alt="" />
            </button>
          )}
        </form>
      </header>

      {!keyword ? (
        <p className="search__message text-body-15-regular">찾고 싶은 상품을 검색해 보세요</p>
      ) : (
        <>
          <KeywordAlertCard keyword={keyword} />
          <div className="search__section-divider" aria-hidden="true" />

          <div className="search__filter">
            <h2 className="search__count text-body-15-bold">
              핫딜
              {!isLoading && !error && (
                <span className="search__count-number">{formatNumber(total)}</span>
              )}
            </h2>
            <div className="search__filter-actions">
              <ExcludeEndedCheckbox checked={excludeEnded} onChange={setExcludeEnded} />
              <SortDropdown value={sortType} onChange={setSortType} />
            </div>
          </div>

          <ul className="search__deals">
            {deals.map((deal, index) => (
              <li key={deal.id}>
                <HotdealCard deal={deal} highlight={keyword} />
                {index < deals.length - 1 && <div className="search__divider" aria-hidden="true" />}
              </li>
            ))}
          </ul>

          {isLoading && (
            <p className="search__message text-body-15-regular" role="status">
              검색하는 중이에요
            </p>
          )}

          {!isLoading && error && (
            <div className="search__message search__message--error text-body-15-regular" role="alert">
              <p>검색 결과를 불러오지 못했어요</p>
              <button type="button" className="search__retry text-label-14-medium" onClick={retry}>
                다시 시도
              </button>
            </div>
          )}

          {!isLoading && !error && deals.length === 0 && (
            <p className="search__message text-body-15-regular">&apos;{keyword}&apos;에 맞는 핫딜이 없어요</p>
          )}

          {/* 다음 페이지가 있을 때만: 이 표시가 화면에 보이면 더 불러옴 */}
          {hasNext && (
            <div ref={moreRef} className="search__more text-label-13-medium" aria-hidden="true">
              {isLoadingMore ? '더 불러오는 중…' : ''}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function SearchResultPage() {
  const [searchParams] = useSearchParams()
  const keyword = (searchParams.get('q') ?? '').trim()
  return <SearchResultView key={keyword} keyword={keyword} />
}

export default SearchResultPage
