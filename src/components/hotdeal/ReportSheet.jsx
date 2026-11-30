// 신고 바텀시트 (피그마 3-2 사유 선택 · 3-3 기타 직접 작성)
// 사용 예) {isOpen && <ReportSheet onClose={…} />}
// - "기타"를 고르면 직접 적는 칸이 나오고, 적어야 신고하기 버튼이 켜짐
// - 어두운 배경을 누르거나 Esc 를 누르면 닫힘. onClose 는 useCallback 으로 감싸서 넘길 것
import { useEffect, useState } from 'react'
import './ReportSheet.css'

const OTHER = 'other'
const MAX_DETAIL_LENGTH = 200

// id 는 화면에서만 쓰는 이름. 신고 API가 나오면 서버 값으로 바꿀 것
const REASONS = [
  { id: 'ad', label: '광고·홍보성 글이에요' },
  { id: 'wrong-info', label: '가격이나 정보가 사실과 달라요' },
  { id: 'ended', label: '이미 종료된 핫딜이에요' },
  { id: 'abuse', label: '욕설이나 비방이 있어요' },
  { id: OTHER, label: '기타' },
]

function ReportSheet({ onClose }) {
  const [reason, setReason] = useState(REASONS[0].id) // 피그마처럼 첫 번째가 골라진 채로 시작
  const [detail, setDetail] = useState('')
  const [notice, setNotice] = useState('')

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

  const isOther = reason === OTHER
  const canSubmit = !isOther || detail.trim() !== ''

  // TODO: 신고 API가 생기면 reason·detail 을 보내고, 성공하면 닫은 뒤 2-2-2 신고 접수 토스트 보여 주기
  // 지금은 접수된 것처럼 보이지 않도록 시트를 닫지 않고 알려 줌
  const handleSubmit = (event) => {
    event.preventDefault()
    setNotice('아직 신고를 접수할 수 없어요')
  }

  return (
    <>
      <button type="button" className="report-sheet__dim" aria-label="신고 닫기" onClick={onClose} />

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

        <button type="submit" className="report-sheet__submit text-heading-16-bold" disabled={!canSubmit}>
          신고하기
        </button>
      </form>
    </>
  )
}

export default ReportSheet
