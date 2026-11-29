// 핫딜 목록을 한 페이지(20개)씩 불러오는 훅 (홈·검색 결과 화면 공용)
// 사용 예)
//   const dealList = useDealPostList({ keyword: '사과', excludeEnded, sortType })
//   dealList.deals        → 지금까지 불러온 핫딜 (HotdealCard 에 넘길 모양)
//   dealList.total        → 조건에 맞는 전체 개수 (서버 totalElements)
//   dealList.isLoading    → 첫 페이지 불러오는 중 (조건이 바뀐 직후 포함)
//   dealList.error        → 첫 페이지 실패 (dealList.retry() 로 다시 시도)
//   dealList.hasNext      → 다음 페이지가 있음
//   <div ref={dealList.moreRef} /> → 이 표시가 화면에 보이면 다음 페이지를 불러와 뒤에 붙임
// - query 가 바뀌면 첫 페이지부터 다시 불러온다 (getDealPosts 의 조건과 같은 모양)
// - enabled 가 false 면 아무것도 불러오지 않는다 (예: 검색어가 비어 있을 때)
// - 로그인이 풀렸으면(401) 로그인 화면으로 보낸다
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { getDealPosts } from '../api/dealPosts.js'

const EMPTY_LIST = { key: null, deals: [], page: 0, hasNext: false, total: 0, error: null }

export function useDealPostList(query, { enabled = true } = {}) {
  const navigate = useNavigate()
  // 조건 객체를 글자로 바꿔서 "어떤 조건으로 불러온 목록인지" 비교하는 데 씀
  const queryKey = JSON.stringify(query)

  // key: 이 목록을 불러온 조건. 조건(queryKey)이 바뀌었는데 key 가 예전 값이면 "불러오는 중"
  const [list, setList] = useState(EMPTY_LIST)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [retryCount, setRetryCount] = useState(0) // retry() 하면 1 증가 → 다시 불러옴
  const moreRef = useRef(null)

  const isLoading = enabled && list.key !== queryKey
  const isReady = enabled && !isLoading

  // 조건이 바뀌면 첫 페이지부터 다시 불러옴
  // ignore: 응답이 오기 전에 조건이 또 바뀌면 늦게 온 예전 응답은 버린다
  useEffect(() => {
    if (!enabled) return
    let ignore = false

    getDealPosts({ ...JSON.parse(queryKey), page: 0 })
      .then((result) => {
        if (ignore) return
        setList({
          key: queryKey,
          deals: result.deals,
          page: result.page,
          hasNext: result.hasNext,
          total: result.total,
          error: null,
        })
      })
      .catch((error) => {
        if (ignore) return
        if (error.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setList({ ...EMPTY_LIST, key: queryKey, error })
      })

    return () => {
      ignore = true
    }
  }, [queryKey, enabled, retryCount, navigate])

  // 다음 페이지 불러와서 뒤에 이어 붙이기
  const loadMore = async () => {
    if (!isReady || isLoadingMore || !list.hasNext) return
    const key = list.key
    setIsLoadingMore(true)
    try {
      const result = await getDealPosts({ ...JSON.parse(key), page: list.page + 1 })
      // 그사이 조건이 바뀌었으면 버림
      setList((prev) =>
        prev.key === key
          ? { ...prev, deals: [...prev.deals, ...result.deals], page: result.page, hasNext: result.hasNext }
          : prev,
      )
    } catch (error) {
      // 다음 페이지 실패는 조용히 넘어감 (스크롤하면 다시 시도)
      if (error.status === 401) navigate('/login', { replace: true })
    } finally {
      setIsLoadingMore(false)
    }
  }

  // 목록 맨 아래 표시가 화면에 보이면 다음 페이지 불러오기
  const onReachEnd = useEffectEvent(() => {
    loadMore()
  })

  useEffect(() => {
    const element = moreRef.current
    if (!element) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) onReachEnd()
      },
      { rootMargin: '200px' }, // 맨 아래 200px 전부터 미리 불러옴
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [list.key, list.hasNext])

  const retry = () => {
    setList((prev) => ({ ...prev, key: null }))
    setRetryCount((count) => count + 1)
  }

  return {
    deals: isReady ? list.deals : [],
    total: isReady ? list.total : 0,
    hasNext: isReady && list.hasNext,
    error: isReady ? list.error : null,
    isLoading,
    isLoadingMore,
    moreRef,
    retry,
  }
}
