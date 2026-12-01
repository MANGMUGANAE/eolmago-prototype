// 화면 아래에 잠깐 떴다 사라지는 안내 (피그마 2-2-2 "Toast")
// 사용 예) {isOpen && <Toast message="신고가 접수됐어요" onClose={…} />}
// - type: 'success'(초록 체크, 기본값) | 'info'(회색 느낌표)
// - 3초 뒤에 onClose 를 부른다. onClose 는 useCallback 으로 감싸서 넘길 것
import { useEffect } from 'react'
import checkIcon from '../../assets/icons/toast-check-20.svg'
import infoIcon from '../../assets/icons/toast-info-20.svg'
import './Toast.css'

const DURATION_MS = 3000
const ICONS = { success: checkIcon, info: infoIcon }

function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, DURATION_MS)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <p className="toast text-label-14-medium" role="status">
      <img src={ICONS[type]} alt="" />
      {message}
    </p>
  )
}

export default Toast
