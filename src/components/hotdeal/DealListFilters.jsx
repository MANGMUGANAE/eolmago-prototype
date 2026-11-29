// 핫딜 목록 위의 "종료 제외" 체크박스와 정렬 드롭다운 (홈·검색 결과 화면 공용)
// 사용 예)
//   <ExcludeEndedCheckbox checked={excludeEnded} onChange={setExcludeEnded} />
//   <SortDropdown value={sortType} onChange={setSortType} />
// 정렬 값은 서버 sortType 그대로: 'latest' · 'price' · 'grade'
import { useEffect, useRef, useState } from 'react'
import chevronDownIcon from '../../assets/icons/chevron-down.svg'
import './DealListFilters.css'

const SORT_OPTIONS = [
  { value: 'latest', label: '최신순' },
  { value: 'price', label: '가격순' }, // 싼 것부터
  { value: 'grade', label: '등급순' }, // 높은 등급부터
]

// 종료 제외 체크박스 (진짜 체크박스는 숨기고 피그마 모양 상자를 그림)
export function ExcludeEndedCheckbox({ checked, onChange }) {
  return (
    <label className="deal-filter__exclude-ended text-label-13-medium">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="deal-filter__checkbox" aria-hidden="true" />
      종료 제외
    </label>
  )
}

// 정렬 버튼 + 드롭다운 메뉴 (피그마 2-1-3 "Dropdown/정렬")
export function SortDropdown({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const wrapRef = useRef(null)
  const selected = SORT_OPTIONS.find((option) => option.value === value)

  // 메뉴가 열려 있을 때만: 바깥을 누르거나 Esc 를 누르면 닫기
  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event) => {
      if (!wrapRef.current.contains(event.target)) setIsOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleSelect = (optionValue) => {
    onChange(optionValue)
    setIsOpen(false)
  }

  return (
    <div className="deal-filter__sort-wrap" ref={wrapRef}>
      <button
        type="button"
        className="deal-filter__sort text-label-13-medium"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {selected.label}
        <span className="deal-filter__sort-icon">
          <img src={chevronDownIcon} alt="" />
        </span>
      </button>

      {isOpen && (
        <ul className="deal-filter__sort-menu" role="listbox" aria-label="정렬">
          {SORT_OPTIONS.map((option) => {
            const isSelected = option.value === value
            return (
              <li key={option.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={
                    isSelected
                      ? 'deal-filter__sort-option deal-filter__sort-option--selected text-label-14-bold'
                      : 'deal-filter__sort-option text-label-14-medium'
                  }
                  onClick={() => handleSelect(option.value)}
                >
                  {option.label}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
