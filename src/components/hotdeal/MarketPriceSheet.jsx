// 시세확인 바텀시트 (피그마 2-2-3 "Bottom Sheet/시세확인")
// 사용 예) {isOpen && <MarketPriceSheet dealId={3} productName="신라면…" productPrice={25400} onClose={…} />}
// - 화면에 나타나면 시세 API(getMarketPrices)를 부른다 (서버가 실시간 검색해서 2~3초 걸림)
// - 맨 위 초록 상자: 이 핫딜의 상품명·가격 (비교 기준, 불러오기 전에도 바로 보임)
// - 쇼핑몰별로 찾은 상품·가격, "OO에서 더보기" 는 그 쇼핑몰 검색 페이지를 새 탭으로 연다
// - 어두운 배경을 누르거나 Esc 를 누르면 닫힘
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getMarketPrices } from '../../api/dealPosts.js'
import chevronIcon from '../../assets/icons/chevron-right-14.svg'
import './MarketPriceSheet.css'

// 25400 → "25,400"
const formatNumber = (value) => value.toLocaleString('ko-KR')

function MarketPriceSheet({ dealId, productName, productPrice, onClose }) {
  const navigate = useNavigate()
  // status: 'loading'(불러오는 중) | 'done'(받음) | 'error'(실패)
  const [state, setState] = useState({ status: 'loading', malls: [] })
  const [retryCount, setRetryCount] = useState(0)

  // 시세 불러오기 (닫은 뒤 늦게 온 응답은 ignore 로 버림)
  useEffect(() => {
    let ignore = false
    getMarketPrices(dealId)
      .then((result) => {
        if (!ignore) setState({ status: 'done', malls: result.malls })
      })
      .catch((error) => {
        if (ignore) return
        if (error.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setState({ status: 'error', malls: [] })
      })
    return () => {
      ignore = true
    }
  }, [dealId, retryCount, navigate])

  // 열려 있는 동안: Esc 로 닫기, 뒤 화면이 스크롤되지 않게 막기
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const handleRetry = () => {
    setState({ status: 'loading', malls: [] })
    setRetryCount((count) => count + 1)
  }

  return (
    <>
      {/* 어두운 배경: 누르면 닫힘 */}
      <button type="button" className="price-sheet__dim" aria-label="시세확인 닫기" onClick={onClose} />

      <section className="price-sheet" role="dialog" aria-modal="true" aria-label="시세확인">
        <span className="price-sheet__handle" aria-hidden="true" />

        {/* 이 핫딜 (비교 기준) */}
        <div className="price-sheet__current">
          <p className="price-sheet__current-name text-label-14-bold">{productName}</p>
          <p className="price-sheet__current-price text-heading-17-bold">
            {formatNumber(productPrice)}원
          </p>
        </div>

        {state.status === 'loading' && (
          <p className="price-sheet__message text-body-15-regular" role="status">
            다른 쇼핑몰 가격을 찾고 있어요
          </p>
        )}

        {state.status === 'error' && (
          <div className="price-sheet__message price-sheet__message--error" role="alert">
            <p className="text-body-15-regular">시세를 불러오지 못했어요</p>
            <button type="button" className="price-sheet__retry text-label-14-medium" onClick={handleRetry}>
              다시 시도
            </button>
          </div>
        )}

        {state.status === 'done' && state.malls.length === 0 && (
          <p className="price-sheet__message text-body-15-regular">비교할 상품을 찾지 못했어요</p>
        )}

        {state.status === 'done' && state.malls.length > 0 && (
          <ul className="price-sheet__malls">
            {state.malls.map((mall) => (
              <li key={mall.name} className="price-sheet__mall">
                <div className="price-sheet__mall-header">
                  <h3 className="price-sheet__mall-name text-body-15-bold">{mall.name}</h3>
                  <a
                    className="price-sheet__more text-label-13-regular"
                    href={mall.searchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {mall.name}에서 더보기
                    <img src={chevronIcon} alt="" />
                  </a>
                </div>
                {/* 결과가 없는 쇼핑몰은 '더보기'만 (서버 명세) */}
                {mall.products.map((product, index) => (
                  <div key={`${product.name}-${index}`} className="price-sheet__result">
                    <p className="price-sheet__result-name">{product.name}</p>
                    <p className="price-sheet__result-price text-body-15-bold">
                      {formatNumber(product.price)}원
                    </p>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

export default MarketPriceSheet
