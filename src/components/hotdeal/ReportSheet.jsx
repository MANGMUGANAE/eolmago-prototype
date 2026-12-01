// 신고 바텀시트 (피그마 3-2 사유 선택 · 3-3 기타 직접 작성)
// 사용 예) {isOpen && <ReportSheet dealId={3} onReported={…} onClose={…} />}
// - 성공하면 onReported(isNew) 를 부른다. isNew: 새로 접수됐으면 true, 이미 신고한 글이면 false
//   (시트 닫기·안내는 부르는 쪽에서)
// - "기타"를 고르면 직접 적는 칸이 나오고, 적어야 신고하기 버튼이 켜짐
// - 어두운 배경을 누르거나 Esc 를 누르면 닫힘. onClose 는 useCallback 으로 감싸서 넘길 것
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { reportDealPost } from '../../api/reports.js'
import './ReportSheet.css'

const OTHER = 'other'
const MAX_DETAIL_LENGTH = 200

// id 는 화면에서만 쓰는 이름. 서버에는 label 문장을 보낸다 (기타는 직접 쓴 글)
const REASONS = [
  { id: 'ad', label: '광고·홍보성 글이에요' },
  { id: 'wrong-info', label: '가격이나 정보가 사실과 달라요' },
  { id: 'ended', label: '이미 종료된 핫딜이에요' },
  { id: 'abuse', label: '욕설이나 비방이 있어요' },
  { id: OTHER, label: '기타' },
]

function ReportSheet({ dealId, onReported, onClose }) {
  const navigate = useNavigate()
  const [reason, setReason] = useState(REASONS[0].id) // 피그마처럼 첫 번째가 골라진 채로 시작
  const [detail, setDetail] = useState('')
  const [notice, setNotice] = useState('')
  const [isSending, setIsSending] = useState(false)
  const isSendingRef = useRef(false) // 아주 빠르게 두 번 눌러도 한 번만 보냄
  const isMountedRef = useRef(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // 열려 있는 동안: Esc 로 닫기, 뒤 화면이 스크롤되지 않게 막기
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSendingRef.current) onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const isOther = reason === OTHER
  const canSubmit = !isOther || detail.trim() !== ''

  // 보내는 중에는 닫지 않음 (실패 안내를 못 보고 지나치지 않게)
  const handleDimClick = () => {
    if (!isSending) onClose()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSubmit || isSendingRef.current) return

    const content = isOther ? detail.trim() : REASONS.find((item) => item.id === reason).label
    isSendingRef.current = true
    setIsSending(true)
    setNotice('')
    try {
      const isNew = await reportDealPost(dealId, content)
      if (isMountedRef.current) onReported(isNew)
    } catch (error) {
      if (!isMountedRef.current) return
      if (error.status === 401) navigate('/login', { replace: true })
      else if (error.status === 404) setNotice('신고할 글을 찾을 수 없어요')
      else setNotice('신고를 접수하지 못했어요. 잠시 후 다시 시도해 주세요')
    } finally {
      isSendingRef.current = false
      setIsSending(false)
    }
  }

  return (
    <>
      <button type="button" className="report-sheet__dim" aria-label="신고 닫기" onClick={handleDimClick} />

      <form
        className="report-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-sheet-title"
        onSubmit={handleSubmit}
      >
        <span className="report-sheet__handle" aria-hidden="true" />
        <h2 id="report-sheet-title" className="report-sheet__title text-heading-20-bold">
          이 게시글을 신고할까요?
        </h2>
        <p className="report-sheet__description text-body-14-paragraph">
          신고는 익명으로 접수되고, 운영자가 확인한 뒤 조치해요.
        </p>

        <div className="report-sheet__options" role="radiogroup" aria-label="신고 사유">
          {REASONS.map(({ id, label }) => (
            <label
              key={id}
              className={`report-sheet__option ${reason === id ? 'text-heading-16-bold' : 'text-body-16-regular'}`}
            >
              <input
                type="radio"
                className="report-sheet__radio"
                name="report-reason"
                value={id}
                checked={reason === id}
                disabled={isSending}
                onChange={() => {
                  setReason(id)
                  setNotice('')
                }}
              />
              {label}
            </label>
          ))}
        </div>

        {/* 3-3 기타 직접 작성 (다른 사유로 바꿨다 돌아와도 적은 글은 남아 있음) */}
        {isOther && (
          <div className="report-sheet__detail">
            <textarea
              className="report-sheet__detail-input text-body-15-regular"
              value={detail}
              maxLength={MAX_DETAIL_LENGTH}
              disabled={isSending}
              placeholder="신고 사유를 직접 적어주세요"
              aria-label="신고 사유 직접 작성"
              onChange={(event) => {
                setDetail(event.target.value)
                setNotice('')
              }}
            />
            <p className="report-sheet__detail-count text-caption-12-regular">
              {detail.length} / {MAX_DETAIL_LENGTH}
            </p>
          </div>
        )}

        {notice && (
          <p className="report-sheet__notice text-caption-12-medium" role="alert">
            {notice}
          </p>
        )}

        <button type="submit" className="report-sheet__submit text-heading-16-bold" disabled={!canSubmit || isSending}>
          {isSending ? '접수 중…' : '신고하기'}
        </button>
      </form>
    </>
  )
}

export default ReportSheet
