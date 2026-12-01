// 내 글 삭제 확인 바텀시트 (피그마에 없어서 관리자용 10-4 삭제 확인 모양을 사용)
// 사용 예) {isOpen && <DeletePostSheet dealId={3} title="…" price={25400} imageUrl={…} onDeleted={…} onClose={…} />}
// - 삭제는 되돌릴 수 없어서, 여기서 "삭제"를 눌러야만 서버에 요청한다
// - 취소·어두운 배경·Esc 로 닫힘. onClose 는 useCallback 으로 감싸서 넘길 것
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { deleteDealPost } from '../../api/dealPosts.js'
import cartIcon from '../../assets/hotdeal/cart-20.svg'
import { formatPrice } from '../../utils/price.js'
import './DeletePostSheet.css'

function DeletePostSheet({ dealId, title, price, imageUrl, onDeleted, onClose }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const isDeletingRef = useRef(false) // 아주 빠르게 두 번 눌러도 한 번만 보냄
  const isMountedRef = useRef(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // 열려 있는 동안: Esc 로 닫기(지우는 중 제외), 뒤 화면이 스크롤되지 않게 막기
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isDeletingRef.current) onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const handleDelete = async () => {
    if (isDeletingRef.current) return
    isDeletingRef.current = true
    setIsDeleting(true)
    setError('')
    try {
      await deleteDealPost(dealId)
      if (isMountedRef.current) onDeleted()
    } catch (deleteError) {
      if (!isMountedRef.current) return
      if (deleteError.status === 401) navigate('/login', { replace: true })
      else if (deleteError.status === 403) setError('내가 올린 글만 삭제할 수 있어요')
      else setError('글을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요')
    } finally {
      isDeletingRef.current = false
      setIsDeleting(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="delete-sheet__dim"
        aria-label="삭제 취소"
        disabled={isDeleting}
        onClick={onClose}
      />

      <section className="delete-sheet" role="dialog" aria-modal="true" aria-labelledby="delete-sheet-title">
        <span className="delete-sheet__handle" aria-hidden="true" />
        <h2 id="delete-sheet-title" className="delete-sheet__title text-heading-20-bold">
          이 핫딜을 삭제할까요?
        </h2>
        <p className="delete-sheet__description text-body-14-paragraph">삭제한 글은 되돌릴 수 없어요.</p>

        <div className="delete-sheet__preview">
          <div className="delete-sheet__thumbnail">
            {imageUrl ? (
              <img className="delete-sheet__photo" src={imageUrl} alt="" />
            ) : (
              <img src={cartIcon} alt="" />
            )}
          </div>
          <div className="delete-sheet__info">
            <p className="delete-sheet__name text-label-14-medium">{title}</p>
            <p className="delete-sheet__price text-label-13-regular">{formatPrice(price)}</p>
          </div>
        </div>

        {error && (
          <p className="delete-sheet__error text-caption-12-medium" role="alert">
            {error}
          </p>
        )}

        <div className="delete-sheet__buttons text-heading-16-bold">
          <button
            type="button"
            className="delete-sheet__button delete-sheet__button--cancel"
            disabled={isDeleting}
            onClick={onClose}
          >
            취소
          </button>
          <button
            type="button"
            className="delete-sheet__button delete-sheet__button--delete"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? '삭제 중…' : '삭제'}
          </button>
        </div>
      </section>
    </>
  )
}

export default DeletePostSheet
