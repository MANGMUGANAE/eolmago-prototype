// 4-1 핫딜 공유 화면 (주소: /hotdeal/share, 글쓰기 메뉴의 "핫딜 공유")
// - 링크를 넣으면 서버가 판매처를 찾아 "✓ 쿠팡"처럼 보여 준다
// - 링크·상품명·가격·카테고리를 채우면 "공유하기"를 누를 수 있다 (사진·내용은 선택)
// - 공유하기 → 업로드 → 검증 3가지(4-3) → 서버가 등록됐다고 하면 완료(4-4)
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import CategorySheet from '../../components/hotdeal/CategorySheet.jsx'
import ShareChecking from '../../components/hotdeal/ShareChecking.jsx'
import ShareDone from '../../components/hotdeal/ShareDone.jsx'
import { uploadDealPost, verifyDealPost } from '../../api/dealPosts.js'
import { findStoreByLink } from '../../api/stores.js'
import closeIcon from '../../assets/icons/close-x.svg'
import cameraIcon from '../../assets/icons/camera-22.svg'
import linkIcon from '../../assets/icons/link-18.svg'
import chevronIcon from '../../assets/icons/chevron-down-18.svg'
import coinIcon from '../../assets/icons/coin-16.svg'
import './HotdealSharePage.css'

// 서버 제한: 사진 10장, 한 장에 10MB
const MAX_PHOTOS = 10
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const MAX_PRICE_DIGITS = 9 // 서버가 받을 수 있는 숫자(약 21억)를 넘지 않게
const STORE_SEARCH_DELAY_MS = 400 // 입력을 멈추고 이만큼 지나면 판매처를 찾음

// 검증 순서 (피그마 4-3)
const VERIFICATIONS = ['link', 'advertisement', 'reliability']

function isWebLink(text) {
  try {
    return ['http:', 'https:'].includes(new URL(text).protocol)
  } catch {
    return false
  }
}

// "25,400원" → "25400" 처럼 숫자만 남기고 맨 앞의 0은 뺌
const toDigits = (text) => text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_PRICE_DIGITS)

// 링크로 판매처 찾기. 찾는 중이거나 못 찾으면 null
function useStore(link) {
  const navigate = useNavigate()
  // link: 어떤 링크로 찾은 결과인지 → 지금 링크와 다르면 쓰지 않음
  const [result, setResult] = useState({ link: '', store: null })

  useEffect(() => {
    if (!isWebLink(link)) return
    let ignore = false
    const timer = setTimeout(() => {
      findStoreByLink(link)
        .then((store) => {
          if (!ignore) setResult({ link, store })
        })
        .catch((error) => {
          // 판매처는 없어도 글을 올릴 수 있어서 다른 실패는 넘어감
          if (!ignore && error.status === 401) navigate('/login', { replace: true })
        })
    }, STORE_SEARCH_DELAY_MS)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [link, navigate])

  return result.link === link ? result.store : null
}

// 사진 고르기·미리보기·빼기. photos: [{ id(미리보기 주소), file }]
function usePhotos() {
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState('')
  const urlsRef = useRef(new Set())

  // 화면을 벗어나면 미리보기 주소를 모두 정리 (메모리 낭비 방지)
  useEffect(() => {
    const urls = urlsRef.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  const add = (files) => {
    const images = files.filter((file) => file.type.startsWith('image/'))
    const fitting = images.filter((file) => file.size <= MAX_PHOTO_BYTES)
    const added = fitting.slice(0, MAX_PHOTOS - photos.length).map((file) => {
      const url = URL.createObjectURL(file)
      urlsRef.current.add(url)
      return { id: url, file }
    })

    setPhotos([...photos, ...added])
    if (images.length < files.length) setError('사진 파일만 올릴 수 있어요')
    else if (fitting.length < images.length) setError('사진은 한 장에 10MB까지 올릴 수 있어요')
    else if (added.length < fitting.length) setError(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요`)
    else setError('')
  }

  const remove = (id) => {
    URL.revokeObjectURL(id)
    urlsRef.current.delete(id)
    setPhotos(photos.filter((photo) => photo.id !== id))
    setError('')
  }

  return { photos, error, add, remove }
}

// 업로드와 검증
// phase: 'form'(작성 중) | 'checking'(업로드·검증 중) | 'done'(등록됨)
// step: 지금 하는 검증 순서(0~2), dealId: 올린 글 번호, problem: ShareChecking 참고
const INITIAL_SHARE = { phase: 'form', step: 0, dealId: null, problem: null, uploadError: '' }

function useShare() {
  const navigate = useNavigate()
  const [share, setShare] = useState(INITIAL_SHARE)
  const isRunningRef = useRef(false) // 두 번 눌러도 한 번만 실행
  const isMountedRef = useRef(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // 로그인이 풀렸으면 로그인 화면으로 보내고 true
  const goLoginIfNeeded = (error) => {
    if (error.status !== 401) return false
    if (isMountedRef.current) navigate('/login', { replace: true })
    return true
  }

  // startStep 부터 차례로 검증 (다시 시도할 때는 멈춘 곳부터, 글을 또 올리지 않음)
  const verify = async (dealId, startStep) => {
    let isActive = false
    for (let step = startStep; step < VERIFICATIONS.length; step += 1) {
      setShare({ ...INITIAL_SHARE, phase: 'checking', dealId, step })
      try {
        const result = await verifyDealPost(dealId, VERIFICATIONS[step])
        if (!result.passed) {
          setShare({ ...INITIAL_SHARE, phase: 'checking', dealId, step, problem: 'rejected' })
          return
        }
        isActive = result.isActive
      } catch (error) {
        if (goLoginIfNeeded(error)) return
        setShare({ ...INITIAL_SHARE, phase: 'checking', dealId, step, problem: 'error' })
        return
      }
    }
    // 모두 통과했어도 서버가 등록됐다고 할 때만 완료
    const step = VERIFICATIONS.length - 1
    setShare(
      isActive
        ? { ...INITIAL_SHARE, phase: 'done', dealId }
        : { ...INITIAL_SHARE, phase: 'checking', dealId, step, problem: 'error' },
    )
  }

  const run = async (task) => {
    if (isRunningRef.current) return
    isRunningRef.current = true
    try {
      await task()
    } finally {
      isRunningRef.current = false
    }
  }

  const start = (post) =>
    run(async () => {
      setShare({ ...INITIAL_SHARE, phase: 'checking' })
      let dealId
      try {
        dealId = await uploadDealPost(post)
      } catch (error) {
        if (goLoginIfNeeded(error)) return
        // 쓰던 내용 그대로 작성 화면으로 돌아감
        const uploadError =
          error.status === 413
            ? '사진 용량이 너무 커요. 사진을 줄여 주세요'
            : '핫딜을 올리지 못했어요. 잠시 후 다시 시도해 주세요'
        setShare({ ...INITIAL_SHARE, uploadError })
        return
      }
      await verify(dealId, 0)
    })

  const retry = () => run(() => verify(share.dealId, share.step))

  return { ...share, start, retry }
}

function HotdealSharePage() {
  const navigate = useNavigate()
  const { photos, error: photoError, add: addPhotos, remove: removePhoto } = usePhotos()
  const [link, setLink] = useState('')
  const [productName, setProductName] = useState('')
  const [price, setPrice] = useState('') // 숫자만 ('25400')
  const [category, setCategory] = useState(null) // { categoryId, categoryName }
  const [content, setContent] = useState('')
  const [isCategoryOpen, setIsCategoryOpen] = useState(false)
  const { phase, step, dealId, problem, uploadError, start, retry } = useShare()
  const closeCategory = useCallback(() => setIsCategoryOpen(false), [])

  const trimmedLink = link.trim()
  const isLinkValid = isWebLink(trimmedLink)
  const store = useStore(trimmedLink)
  const canShare = isLinkValid && productName.trim() !== '' && price !== '' && category !== null

  // 앱 안에서 온 경우 이전 화면으로, 주소로 바로 들어온 경우 홈으로
  const handleClose = () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/home')
  }

  const handlePhotoChange = (event) => {
    addPhotos([...event.target.files])
    event.target.value = '' // 뺀 사진을 다시 고를 수 있게
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!canShare) return
    start({
      purchaseLink: trimmedLink,
      productName: productName.trim(),
      productPrice: Number(price),
      categoryId: category.categoryId,
      storeId: store?.id ?? null,
      content: content.trim(),
      photoFiles: photos.map((photo) => photo.file),
    })
  }

  // 화면이 바뀌면 맨 위부터 보이게
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [phase])

  // replace: 뒤로 가기를 눌러도 다 쓴 작성 화면으로 돌아오지 않게
  const goHome = () => navigate('/home', { replace: true })

  if (phase === 'checking') {
    return <ShareChecking step={step} problem={problem} onRetry={retry} onHome={goHome} />
  }

  if (phase === 'done') {
    return (
      <ShareDone onViewPost={() => navigate(`/hotdeal/${dealId}`, { replace: true })} onHome={goHome} />
    )
  }

  return (
    <div className="share">
      <header className="share__nav">
        <div className="share__nav-side">
          <button type="button" className="share__close" aria-label="닫기" onClick={handleClose}>
            <img src={closeIcon} alt="" />
          </button>
        </div>
        <h1 className="share__title text-heading-17-bold">핫딜 공유</h1>
        <div className="share__nav-side" />
      </header>

      <form className="share__form" onSubmit={handleSubmit}>
        <div className="share__content">
          {/* ===== 사진 (옆으로 스크롤) ===== */}
          <div className="share__photos">
            <label className={`share__photo-add ${photos.length >= MAX_PHOTOS ? 'share__photo-add--full' : ''}`}>
              <span className="share__camera">
                <img src={cameraIcon} alt="" />
              </span>
              <span className="text-caption-12-medium">
                {photos.length}/{MAX_PHOTOS}
              </span>
              <input
                type="file"
                className="share__photo-input"
                accept="image/*"
                multiple
                aria-label="사진 추가"
                disabled={photos.length >= MAX_PHOTOS}
                onChange={handlePhotoChange}
              />
            </label>
            {photos.map((photo, index) => (
              <div key={photo.id} className="share__photo">
                <img src={photo.id} alt={`고른 사진 ${index + 1}`} />
                <button
                  type="button"
                  className="share__photo-remove"
                  aria-label={`사진 ${index + 1} 빼기`}
                  onClick={() => removePhoto(photo.id)}
                >
                  <img src={closeIcon} alt="" />
                </button>
              </div>
            ))}
          </div>
          {photoError && (
            <p className="share__error text-caption-12-medium" role="alert">
              {photoError}
            </p>
          )}

          {/* ===== 입력 줄 ===== */}
          <label className="share__row">
            <span className="share__icon">
              <img src={linkIcon} alt="" />
            </span>
            <input
              type="text"
              inputMode="url"
              autoCapitalize="none"
              className="share__input text-body-16-medium"
              placeholder="구매 링크를 붙여넣어 주세요"
              aria-label="구매 링크"
              value={link}
              onChange={(event) => setLink(event.target.value)}
            />
            {store && <span className="share__store text-caption-12-bold">✓ {store.name}</span>}
          </label>
          {trimmedLink !== '' && !isLinkValid && (
            <p className="share__error text-caption-12-medium" role="alert">
              https://로 시작하는 링크를 넣어 주세요
            </p>
          )}

          <label className="share__row">
            <input
              type="text"
              className="share__input text-body-16-medium"
              placeholder="상품명"
              aria-label="상품명"
              value={productName}
              onChange={(event) => setProductName(event.target.value)}
            />
          </label>

          <label className="share__row">
            <input
              type="text"
              inputMode="numeric"
              className="share__input text-body-16-medium"
              placeholder="가격"
              aria-label="가격"
              value={price && Number(price).toLocaleString('ko-KR')}
              onChange={(event) => setPrice(toDigits(event.target.value))}
            />
            <span className="share__unit text-body-16-medium">원</span>
          </label>

          <button
            type="button"
            className={`share__row share__category text-body-16-medium ${category ? '' : 'share__category--empty'}`}
            aria-haspopup="dialog"
            onClick={() => setIsCategoryOpen(true)}
          >
            {category ? category.categoryName : '카테고리'}
            <span className="share__icon share__icon--chevron">
              <img src={chevronIcon} alt="" />
            </span>
          </button>

          <textarea
            className="share__textarea text-body-16-regular"
            placeholder="어떻게 싸게 샀는지 자유롭게 적어주세요"
            aria-label="내용"
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </div>

        {/* ===== 하단 바 ===== */}
        <div className="share__bottom">
          {uploadError && (
            <p className="share__upload-error text-caption-12-medium" role="alert">
              {uploadError}
            </p>
          )}
          <p className="share__reward text-label-13-medium">
            <img src={coinIcon} alt="" />
            <span>
              공유하면 <strong>짠돌주화 10개</strong>를 받아요
            </span>
          </p>
          <button type="submit" className="share__submit text-heading-16-bold" disabled={!canShare}>
            공유하기
          </button>
        </div>
      </form>

      {isCategoryOpen && (
        <CategorySheet
          selectedId={category?.categoryId}
          onSelect={(selected) => {
            setCategory(selected)
            closeCategory()
          }}
          onClose={closeCategory}
        />
      )}
    </div>
  )
}

export default HotdealSharePage
