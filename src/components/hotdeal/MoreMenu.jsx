// 3-1 더보기 메뉴 (핫딜 상세의 ⋯ 버튼을 누르면 열림)
// 사용 예) {isOpen && <MoreMenu isMine={false} onReport={…} onDelete={…} onClose={…} />}
// - isMine: 내 글이면 "게시글 삭제하기", 남의 글이면 "게시글 신고하기"
// - 어두운 배경·Esc·⋯ 를 누르면 닫힘. onClose 는 useCallback 으로 감싸서 넘길 것
import { useEffect } from 'react'
import flagIcon from '../../assets/icons/flag-20.svg'
import moreIcon from '../../assets/icons/more.svg'
import trashIcon from '../../assets/icons/trash-20.svg'
import './MoreMenu.css'

function MoreMenu({ isMine = false, onReport, onDelete, onClose }) {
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

  const item = isMine
    ? { icon: trashIcon, label: '게시글 삭제하기', onClick: onDelete }
    : { icon: flagIcon, label: '게시글 신고하기', onClick: onReport }

  return (
    <>
      <button type="button" className="more-menu__dim" aria-label="메뉴 닫기" onClick={onClose} />

      <div className="more-menu">
        {/* 상세 화면의 ⋯ 버튼 바로 위에 겹쳐지는 흰 동그라미 */}
        <button
          type="button"
          className="more-menu__pressed"
          aria-label="더보기 닫기"
          aria-expanded="true"
          onClick={onClose}
        >
          <img src={moreIcon} alt="" />
        </button>

        <div className="more-menu__card">
          <button type="button" className="more-menu__item text-body-15-medium" onClick={item.onClick}>
            <span className={`more-menu__icon ${isMine ? '' : 'more-menu__icon--report'}`}>
              <img src={item.icon} alt="" />
            </span>
            {item.label}
          </button>
        </div>
      </div>
    </>
  )
}

export default MoreMenu
