// 7-4 알림 설정 화면 (주소: /my/alerts, 마이의 "알림 설정")
// - 카테고리 알림: 칩을 누르면 켜고 끔
// - 키워드 알림: × 로 지우고, "+ 추가"를 누르면 그 자리에 입력칸이 나옴
// - 누를 때마다 서버에 저장하고, 서버에 저장된 값을 다시 받아서 보여 준다
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  disableCategoryAlert,
  enableCategoryAlert,
  getAlerts,
  addKeywordAlert,
  removeKeywordAlert,
} from '../../api/alerts.js'
import backIcon from '../../assets/icons/back.svg'
import plusIcon from '../../assets/icons/plus-14.svg'
import toggleOn from '../../assets/icons/toggle-on.svg'
import removeIcon from '../../assets/icons/x-13.svg'
import './AlertSettingsPage.css'

const MAX_KEYWORD_LENGTH = 30

const normalize = (keyword) => (keyword ?? '').trim().toLowerCase()

// 같은 키워드가 여러 번 등록돼 있어도 칩은 하나만 보여 줌
function uniqueKeywords(keywordAlerts) {
  const seen = new Set()
  return keywordAlerts.filter(({ keyword }) => {
    const key = normalize(keyword)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// "+ 추가" 버튼 ↔ 입력칸
// onAdd 는 저장에 성공하면 true 를 돌려준다 (실패하면 쓰던 글을 그대로 둠)
function KeywordAdder({ disabled, onAdd }) {
  const [isOpen, setIsOpen] = useState(false)
  const [text, setText] = useState('')

  const close = () => {
    setIsOpen(false)
    setText('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const keyword = text.trim()
    if (keyword && !disabled && (await onAdd(keyword))) close()
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        className="alert-settings__add text-label-14-medium"
        disabled={disabled}
        onClick={() => setIsOpen(true)}
      >
        <span className="alert-settings__add-icon">
          <img src={plusIcon} alt="" />
        </span>
        추가
      </button>
    )
  }

  return (
    <form className="alert-settings__form text-label-14-medium" onSubmit={handleSubmit}>
      <input
        autoFocus
        type="text"
        className="alert-settings__input"
        value={text}
        maxLength={MAX_KEYWORD_LENGTH}
        placeholder="키워드 입력"
        aria-label="추가할 키워드"
        enterKeyHint="done"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close()
        }}
        onBlur={() => {
          if (text.trim() === '') close() // 아무것도 안 쓰고 다른 곳을 누르면 닫힘
        }}
      />
      <button type="submit" className="alert-settings__submit" disabled={disabled || text.trim() === ''}>
        추가
      </button>
    </form>
  )
}

function AlertSettingsPage() {
  const navigate = useNavigate()
  // status: 'loading' | 'done' | 'error'
  const [state, setState] = useState({ status: 'loading', categories: [], keywords: [] })
  const [retryCount, setRetryCount] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const isSavingRef = useRef(false) // 아주 빠르게 두 번 눌러도 한 번만 저장
  const isMountedRef = useRef(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    let ignore = false
    getAlerts()
      .then((alerts) => {
        if (!ignore) setState({ status: 'done', ...alerts })
      })
      .catch((error) => {
        if (ignore) return
        if (error.status === 401) navigate('/login', { replace: true })
        else setState({ status: 'error', categories: [], keywords: [] })
      })
    return () => {
      ignore = true
    }
  }, [retryCount, navigate])

  // 저장하고 나서 서버 값을 다시 받아 화면에 반영. 성공하면 true
  const save = async (task) => {
    if (isSavingRef.current) return false
    isSavingRef.current = true
    setIsSaving(true)
    setSaveError('')
    try {
      await task()
      const alerts = await getAlerts()
      if (isMountedRef.current) setState({ status: 'done', ...alerts })
      return true
    } catch (error) {
      if (!isMountedRef.current) return false
      if (error.status === 401) navigate('/login', { replace: true })
      else setSaveError('저장을 확인하지 못했어요. 잠시 후 다시 시도해 주세요')
      return false
    } finally {
      isSavingRef.current = false
      setIsSaving(false)
    }
  }

  const toggleCategory = ({ categoryId, enabled }) =>
    save(() => (enabled ? disableCategoryAlert(categoryId) : enableCategoryAlert(categoryId)))

  // 앱 안에서 온 경우 이전 화면으로, 주소로 바로 들어온 경우 마이로
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/my', { replace: true })
  }

  const handleRetry = () => {
    setState({ status: 'loading', categories: [], keywords: [] })
    setRetryCount((count) => count + 1)
  }

  return (
    <div className="alert-settings">
      <header className="alert-settings__nav">
        <div className="alert-settings__nav-side">
          <button type="button" className="alert-settings__back" aria-label="뒤로 가기" onClick={goBack}>
            <img src={backIcon} alt="" />
          </button>
        </div>
        <h1 className="text-heading-17-bold">알림 설정</h1>
        <div className="alert-settings__nav-side" />
      </header>

      <div className="alert-settings__content">
        {/* TODO: 푸시 알림 켜기/끄기 API가 생기면 연결 (지금은 모양만 있고 눌리지 않음) */}
        <div className="alert-settings__push">
          <span className="text-body-16-medium">푸시 알림 받기</span>
          <button
            type="button"
            className="alert-settings__toggle"
            aria-label="푸시 알림 받기"
            disabled
            title="준비 중이에요"
          >
            <img src={toggleOn} alt="" />
          </button>
        </div>

        {state.status === 'loading' && (
          <p className="alert-settings__message text-body-15-regular" role="status">
            알림 설정을 불러오는 중이에요
          </p>
        )}

        {state.status === 'error' && (
          <div className="alert-settings__message text-body-15-regular" role="alert">
            <p>알림 설정을 불러오지 못했어요</p>
            <button type="button" className="alert-settings__retry text-label-14-medium" onClick={handleRetry}>
              다시 시도
            </button>
          </div>
        )}

        {state.status === 'done' && (
          <>
            <h2 className="alert-settings__heading text-body-15-bold">카테고리 알림</h2>
            <div className="alert-settings__card alert-settings__card--category">
              {state.categories.map((category) => (
                <button
                  key={category.categoryId}
                  type="button"
                  className={`alert-settings__category text-label-13-regular ${
                    category.enabled ? 'alert-settings__category--on' : ''
                  }`}
                  aria-pressed={category.enabled}
                  disabled={isSaving}
                  onClick={() => toggleCategory(category)}
                >
                  {category.enabled && <span aria-hidden="true">✓ </span>}
                  {category.categoryName}
                </button>
              ))}
            </div>

            <h2 className="alert-settings__heading text-body-15-bold">키워드 알림</h2>
            <div className="alert-settings__card">
              {uniqueKeywords(state.keywords).map(({ alertId, keyword }) => (
                <span key={alertId} className="alert-settings__keyword text-label-14-medium">
                  <span className="alert-settings__keyword-text">{keyword}</span>
                  <button
                    type="button"
                    className="alert-settings__remove"
                    aria-label={`${keyword} 키워드 알림 지우기`}
                    disabled={isSaving}
                    onClick={() => save(() => removeKeywordAlert(keyword))}
                  >
                    <img src={removeIcon} alt="" />
                  </button>
                </span>
              ))}
              <KeywordAdder disabled={isSaving} onAdd={(keyword) => save(() => addKeywordAlert(keyword))} />
            </div>

            {saveError && (
              <p className="alert-settings__save-error text-caption-12-medium" role="alert">
                {saveError}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default AlertSettingsPage
