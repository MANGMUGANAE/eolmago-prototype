// 카테고리 고르기 바텀시트 (피그마에 없어서 시세확인 바텀시트 모양에 맞춤)
// 사용 예) {isOpen && <CategorySheet selectedId={2} onSelect={…} onClose={…} />}
// - onSelect 에는 고른 카테고리 { categoryId, categoryName } 를 넘겨 준다
// - 어두운 배경을 누르거나 Esc 를 누르면 닫힘. onClose 는 useCallback 으로 감싸서 넘길 것
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getCategories } from '../../api/dealPosts.js'
import checkIcon from '../../assets/icons/check.svg'
import './CategorySheet.css'

function CategorySheet({ selectedId, onSelect, onClose }) {
  const navigate = useNavigate()
  // status: 'loading' | 'done' | 'error'
  const [state, setState] = useState({ status: 'loading', categories: [] })
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let ignore = false
    getCategories()
      .then((categories) => {
        if (!ignore) setState({ status: 'done', categories })
      })
      .catch((error) => {
        if (ignore) return
        if (error.status === 401) navigate('/login', { replace: true })
        else setState({ status: 'error', categories: [] })
      })
    return () => {
      ignore = true
    }
  }, [retryCount, navigate])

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
    setState({ status: 'loading', categories: [] })
    setRetryCount((count) => count + 1)
  }

  return (
    <>
      <button type="button" className="category-sheet__dim" aria-label="카테고리 닫기" onClick={onClose} />

      <section className="category-sheet" role="dialog" aria-modal="true" aria-label="카테고리">
        <span className="category-sheet__handle" aria-hidden="true" />
        <h2 className="category-sheet__title text-heading-17-bold">카테고리</h2>

        {state.status === 'loading' && (
          <p className="category-sheet__message text-body-15-regular" role="status">
            카테고리를 불러오는 중이에요
          </p>
        )}

        {state.status === 'error' && (
          <div className="category-sheet__message" role="alert">
            <p className="text-body-15-regular">카테고리를 불러오지 못했어요</p>
            <button type="button" className="category-sheet__retry text-label-14-medium" onClick={handleRetry}>
              다시 시도
            </button>
          </div>
        )}

        <ul className="category-sheet__list">
          {state.categories.map((category) => {
            const isSelected = category.categoryId === selectedId
            return (
              <li key={category.categoryId}>
                <button
                  type="button"
                  className={`category-sheet__item ${
                    isSelected ? 'category-sheet__item--selected text-body-15-bold' : 'text-body-15-medium'
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(category)}
                >
                  {category.categoryName}
                  {isSelected && <img src={checkIcon} alt="" />}
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

export default CategorySheet
