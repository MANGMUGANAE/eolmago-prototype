// 2-2 핫딜 상세 화면 (/hotdeal/:id)
// 1단계: 사진 영역 + 기본 정보 + 작성자
// 2단계: 본문 + 구매 링크 + 도움돼요/별로예요
// 3단계: 댓글 목록
// 4단계: 하단 고정 바 (구매하러 가기·담기 ↔ 댓글 입력칸, 피그마 2-2 · 2-4)
// 데이터는 핫딜 상세 API(api/dealPosts.js 의 getDealPost)에서 받아 온다
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import RankBadge from '../../components/common/RankBadge.jsx'
import Toast from '../../components/common/Toast.jsx'
import CommentItem from '../../components/common/CommentItem.jsx'
import MarketPriceSheet from '../../components/hotdeal/MarketPriceSheet.jsx'
import DeletePostSheet from '../../components/hotdeal/DeletePostSheet.jsx'
import MoreMenu from '../../components/hotdeal/MoreMenu.jsx'
import ReportSheet from '../../components/hotdeal/ReportSheet.jsx'
import chevronRight14Icon from '../../assets/icons/chevron-right-14.svg'
import { createComment, getDealPost, reactToDealPost } from '../../api/dealPosts.js'
import externalLinkIcon from '../../assets/icons/external-link.svg'
import sendIcon from '../../assets/icons/send.svg'
import cartLargeIcon from '../../assets/hotdeal/cart-large.svg'
import backIcon from '../../assets/icons/back.svg'
import shareIcon from '../../assets/icons/share.svg'
import moreIcon from '../../assets/icons/more.svg'
import eyeIcon from '../../assets/icons/eye-13.svg'
import avatarPlaceholder from '../../assets/profile/avatar-placeholder.svg'
import linkIcon from '../../assets/icons/link.svg'
import chevronRightIcon from '../../assets/icons/chevron-right-18.svg'
import thumbUpIcon from '../../assets/icons/thumb-up-18.svg'
import thumbDownIcon from '../../assets/icons/thumb-down-18.svg'
import { formatPrice } from '../../utils/price.js'
import { shareLink } from '../../utils/share.js'
import './HotdealDetailPage.css'

// 화면 아래에 잠깐 뜨는 안내 (신고는 피그마 2-2-2, 공유는 피그마에 없어서 임의로 정함)
const TOASTS = {
  reported: { type: 'success', message: '신고가 접수됐어요. 확인 후 조치할게요' },
  alreadyReported: { type: 'info', message: '이미 신고한 핫딜이에요' },
  copied: { type: 'success', message: '링크를 복사했어요' },
  shareFailed: { type: 'info', message: '링크를 복사하지 못했어요' },
}

// 25400 → "25,400"
const formatNumber = (value) => value.toLocaleString('ko-KR')

// "https://www.coupang.com/" → "www.coupang.com" (화면에 보여줄 때만)
const formatUrl = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

// 아이콘 모양만 쓰고 색은 CSS(currentColor)로 바꾸기 위한 스타일
// (작은 SVG는 빌드할 때 글자로 바뀌어 들어가서, 주소를 꼭 따옴표로 감싸야 함)
const maskStyle = (icon) => ({
  maskImage: `url("${icon}")`,
  WebkitMaskImage: `url("${icon}")`,
})

// 상품 사진: 옆으로 넘겨 보기 (사진이 없으면 피그마처럼 장바구니 아이콘)
function PhotoGallery({ imageUrls }) {
  const [index, setIndex] = useState(0) // 지금 보이는 사진 순서 (0부터)

  if (imageUrls.length === 0) {
    return <img className="hotdeal-detail__photo-placeholder" src={cartLargeIcon} alt="" />
  }

  // 넘긴 거리로 몇 번째 사진인지 계산
  const handleScroll = (event) => {
    const track = event.currentTarget
    setIndex(Math.round(track.scrollLeft / track.clientWidth))
  }

  return (
    <>
      <div className="hotdeal-detail__photo-track" onScroll={handleScroll}>
        {imageUrls.map((url, i) => (
          <img
            key={url}
            className="hotdeal-detail__photo-image"
            src={url}
            alt={`상품 사진 ${i + 1}`}
          />
        ))}
      </div>
      <span className="hotdeal-detail__photo-count text-caption-12-medium">
        {index + 1} / {imageUrls.length}
      </span>
    </>
  )
}

// 도움돼요 / 별로예요 (서버 규칙, 2026-11-28 팀 결정)
// - 처음 상태는 상세 응답의 '내가 누른 반응'(myReaction)으로 시작 (계정별로 유지)
// - 같은 버튼을 다시 누르면 취소, 다른 버튼을 누르면 그쪽으로 바뀜
// - 누를 때마다 서버에 저장하고, 서버가 돌려준 숫자·상태로 화면을 바꿈
// - 마우스를 올리면 눌렀을 때 색을 미리 보여줌 (마우스 있는 기기만, CSS)
function ReactionButtons({ dealId, likeCount, dislikeCount, myReaction }) {
  const navigate = useNavigate()
  const [reaction, setReaction] = useState({ myReaction, likeCount, dislikeCount })
  const [isSaving, setIsSaving] = useState(false)

  const handleReact = async (type) => {
    setIsSaving(true)
    try {
      setReaction(await reactToDealPost(dealId, type))
    } catch (error) {
      if (error.status === 401) navigate('/login', { replace: true })
      // 그 밖의 실패는 화면을 그대로 둠 (다시 누르면 됨)
    } finally {
      setIsSaving(false)
    }
  }

  const buttons = [
    { type: 'LIKE', className: 'like', label: '도움돼요', count: reaction.likeCount, icon: thumbUpIcon },
    { type: 'DISLIKE', className: 'dislike', label: '별로예요', count: reaction.dislikeCount, icon: thumbDownIcon },
  ]

  return (
    <div className="hotdeal-detail__reactions">
      {buttons.map((button) => {
        const isSelected = reaction.myReaction === button.type
        return (
          <button
            key={button.type}
            type="button"
            className={`hotdeal-detail__reaction hotdeal-detail__reaction--${button.className} ${
              isSelected ? 'hotdeal-detail__reaction--selected' : ''
            } text-label-14-medium`}
            disabled={isSaving}
            aria-pressed={isSelected}
            onClick={() => handleReact(button.type)}
          >
            <span className="hotdeal-detail__reaction-icon">
              <span style={maskStyle(button.icon)} />
            </span>
            {button.label} {formatNumber(button.count)}
          </button>
        )
      })}
    </div>
  )
}

// 하단 바 (피그마 2-2): 구매하러 가기 + 담기
function BuyBar({ purchaseUrl }) {
  return (
    <div className="hotdeal-detail__buy-bar">
      {purchaseUrl ? (
        <a
          className="hotdeal-detail__buy text-heading-16-bold"
          href={purchaseUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className="hotdeal-detail__buy-icon">
            <img src={externalLinkIcon} alt="" />
          </span>
          구매하러 가기
        </a>
      ) : (
        <button type="button" className="hotdeal-detail__buy text-heading-16-bold" disabled>
          구매 링크가 없어요
        </button>
      )}
      {/* TODO: 바구니 API가 생기면 담기 연결 (계정별 저장이라 서버가 필요) */}
      <button type="button" className="hotdeal-detail__save text-heading-16-bold">
        담기
      </button>
    </div>
  )
}

// 댓글 보내기 버튼 (초록 동그라미 + 종이비행기)
function SendButton({ disabled, onClick, type = 'button' }) {
  return (
    <button
      type={type}
      className="hotdeal-detail__comment-send"
      aria-label="댓글 보내기"
      disabled={disabled}
      // 누르는 순간 입력칸에서 커서가 빠지면(blur) 입력칸이 닫혀 버려서, 커서를 그대로 둠
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <span className="hotdeal-detail__comment-send-icon">
        <img src={sendIcon} alt="" />
      </span>
    </button>
  )
}

// "댓글 N" 아래 입력칸 모양 버튼 (피그마 2-4 Inline Comment Field, 유튜브 방식)
// 누르면 하단 입력칸이 열림. 쓰다 만 글이 있으면 그 글과 보내기 버튼을 보여 줌
function InlineCommentField({ draft, onOpen, onSend, isPosting }) {
  const hasDraft = draft.trim() !== ''

  return (
    <div className="hotdeal-detail__inline-comment">
      <button
        type="button"
        className={`hotdeal-detail__inline-comment-open text-body-15-regular ${
          hasDraft ? 'hotdeal-detail__inline-comment-open--draft' : ''
        }`}
        onClick={onOpen}
      >
        {hasDraft ? draft : '댓글을 남겨보세요'}
      </button>
      {hasDraft && <SendButton disabled={isPosting} onClick={onSend} />}
    </div>
  )
}

// 하단 댓글 입력칸 (피그마 2-4 Comment Input)
// 휴대폰에서 키보드가 바로 뜨려면 '누른 순간'에 입력칸에 커서를 넣어야 해서,
// 입력칸은 항상 만들어 두고 닫혀 있을 때는 보이지 않게만 숨긴다
function CommentComposer({ inputRef, isOpen, value, onChange, onFocusChange, onSubmit, isPosting, error }) {
  const canSend = value.trim() !== '' && !isPosting

  return (
    <form
      className={`hotdeal-detail__comment-form ${isOpen ? '' : 'hotdeal-detail__comment-form--hidden'}`}
      aria-hidden={!isOpen}
      onSubmit={onSubmit}
    >
      {error && (
        <p className="hotdeal-detail__comment-error text-caption-12-medium" role="alert">
          {error}
        </p>
      )}
      <div className="hotdeal-detail__comment-field">
        <input
          ref={inputRef}
          className="hotdeal-detail__comment-input text-body-15-regular"
          type="text"
          value={value}
          placeholder="댓글을 남겨보세요"
          aria-label="댓글 입력"
          enterKeyHint="send"
          tabIndex={isOpen ? 0 : -1}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => onFocusChange(true)}
          onBlur={() => onFocusChange(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') event.currentTarget.blur() // Esc 로 닫기
          }}
        />
        <SendButton type="submit" disabled={!canSend} />
      </div>
    </form>
  )
}

// 불러오는 중·찾을 수 없음·실패 때 보여 주는 가운데 안내
function DetailMessage({ message, actionLabel, onAction }) {
  return (
    <div className="hotdeal-detail__not-found" role="status">
      <p className="text-body-15-regular">{message}</p>
      {actionLabel && (
        <button type="button" className="text-label-14-bold" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}

function HotdealDetailPage() {
  const navigate = useNavigate()
  // 주소 /hotdeal/3 의 "3" 을 꺼냄 (App.jsx 에서 path="/hotdeal/:id" 로 등록)
  const { id } = useParams()

  // id: 어떤 핫딜을 불러온 결과인지 → 주소의 id 와 다르면 "불러오는 중"
  const [result, setResult] = useState({ id: null, deal: null, error: null })
  const [retryCount, setRetryCount] = useState(0)
  const isLoading = result.id !== id
  const hasDeal = Boolean(result.deal)

  // 사진이 위로 지나가면 뒤로 가기·공유·더보기 줄에 흰 배경 (피그마 2-4)
  const photoRef = useRef(null)
  const [isPhotoHidden, setIsPhotoHidden] = useState(false)

  // 댓글 입력 (피그마 2-4, 유튜브 방식)
  // - 하단은 평소 구매 바. "댓글 N" 아래 입력칸 모양 버튼을 누르면 하단이 댓글 입력칸으로 바뀜
  // - 입력칸에서 커서가 빠지면(키보드 닫힘) 다시 구매 바. 쓰다 만 글은 위쪽 버튼에 남음
  const composerInputRef = useRef(null)
  const [commentText, setCommentText] = useState('')
  const [isComposerOpen, setIsComposerOpen] = useState(false)
  const [isPosting, setIsPosting] = useState(false)
  const [commentError, setCommentError] = useState('')

  // 시세확인 바텀시트 (피그마 2-2-3)
  const [isPriceSheetOpen, setIsPriceSheetOpen] = useState(false)
  // useCallback: 시트 안에서 닫기 함수를 기준으로 Esc 감지를 다시 걸지 않게 같은 함수를 유지
  const closePriceSheet = useCallback(() => setIsPriceSheetOpen(false), [])

  // 더보기 메뉴 (피그마 3-1)
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false)
  const closeMoreMenu = useCallback(() => setIsMoreMenuOpen(false), [])

  // 내 글 삭제 확인 시트
  const [isDeleteSheetOpen, setIsDeleteSheetOpen] = useState(false)
  const closeDeleteSheet = useCallback(() => setIsDeleteSheetOpen(false), [])
  const openDeleteSheet = () => {
    closeMoreMenu()
    setIsDeleteSheetOpen(true)
  }
  // 지운 글에 남아 있지 않게 이전 화면으로 (주소로 바로 들어왔으면 홈으로)
  const handleDeleted = () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/home', { replace: true })
  }

  // 신고 바텀시트 (피그마 3-2 · 3-3)
  const [isReportSheetOpen, setIsReportSheetOpen] = useState(false)
  const closeReportSheet = useCallback(() => setIsReportSheetOpen(false), [])
  // 안내 토스트. key: 이어서 또 띄우면 숫자가 바뀌어 새로 뜸, name: TOASTS 의 이름
  const [toast, setToast] = useState(null) // { key, name } 또는 null(안 보임)
  const closeToast = useCallback(() => setToast(null), [])
  const showToast = (name) => setToast((prev) => ({ key: (prev?.key ?? 0) + 1, name }))

  const handleReported = (isNew) => {
    closeReportSheet()
    showToast(isNew ? 'reported' : 'alreadyReported')
  }

  // 공유하기: 휴대폰이면 공유 창, PC면 주소 복사
  const isSharingRef = useRef(false) // 공유 창이 열려 있는 동안 또 누르는 것 막기
  const handleShare = async () => {
    if (isSharingRef.current) return
    isSharingRef.current = true
    const { id: dealId, title, price } = result.deal
    const outcome = await shareLink({
      title,
      text: `${title} · ${formatPrice(price)}`,
      // 주소 뒤에 붙은 다른 값은 빼고 글 주소만 공유
      url: `${window.location.origin}/hotdeal/${dealId}`,
    })
    isSharingRef.current = false
    if (outcome === 'copied') showToast('copied')
    if (outcome === 'failed') showToast('shareFailed')
  }

  const openReportSheet = () => {
    closeMoreMenu()
    setIsReportSheetOpen(true)
  }

  // 상세 화면에 들어오면 맨 위부터 보이게
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  // 핫딜 상세 불러오기 (늦게 온 예전 응답은 ignore 로 버림)
  useEffect(() => {
    let ignore = false
    getDealPost(id)
      .then((deal) => {
        if (!ignore) setResult({ id, deal, error: null })
      })
      .catch((error) => {
        if (ignore) return
        if (error.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setResult({ id, deal: null, error })
      })
    return () => {
      ignore = true
    }
  }, [id, retryCount, navigate])

  // 스크롤할 때마다 사진이 위쪽 줄 아래로 다 지나갔는지 확인 (상세 내용이 화면에 나온 뒤에 시작)
  useEffect(() => {
    if (!hasDeal) return

    const NAV_HEIGHT = 48 // 위쪽 고정 줄 높이
    const handleScroll = () => {
      setIsPhotoHidden(photoRef.current.getBoundingClientRect().bottom <= NAV_HEIGHT)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll)
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [hasDeal])

  // "댓글을 남겨보세요"를 누르면: 누른 순간 바로 하단 입력칸에 커서를 넣음 → 키보드가 뜨고 입력칸이 열림
  const openComposer = () => {
    composerInputRef.current.focus()
  }

  // 댓글 등록 → 성공하면 입력칸을 비우고 닫은 뒤 댓글 목록을 다시 불러옴
  const handleSubmitComment = async (event) => {
    event?.preventDefault() // 폼 기본 동작(페이지 새로고침) 막기
    const content = commentText.trim()
    if (!content || isPosting) return

    setIsPosting(true)
    setCommentError('')
    try {
      await createComment(result.deal.id, { content })
    } catch (error) {
      if (error.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      setCommentError('댓글을 등록하지 못했어요. 잠시 후 다시 시도해 주세요')
      setIsPosting(false)
      return
    }

    setCommentText('')
    composerInputRef.current?.blur() // 키보드 닫기 → 하단은 다시 구매 바
    try {
      const updated = await getDealPost(result.deal.id)
      setResult({ id, deal: updated, error: null })
    } catch {
      // 등록은 됐으니 목록 새로고침 실패는 넘어감 (다시 들어오면 보임)
    }
    setIsPosting(false)
  }

  const goBack = () => navigate(-1) // 브라우저 뒤로 가기와 같음
  const goHome = () => navigate('/home')

  const handleRetry = () => {
    setResult({ id: null, deal: null, error: null })
    setRetryCount((count) => count + 1)
  }

  if (isLoading) {
    return <DetailMessage message="핫딜을 불러오는 중이에요" />
  }

  if (result.error) {
    // 없는 글·삭제된 글은 404
    return result.error.status === 404 ? (
      <DetailMessage message="핫딜을 찾을 수 없어요" actionLabel="홈으로 가기" onAction={goHome} />
    ) : (
      <DetailMessage message="핫딜을 불러오지 못했어요" actionLabel="다시 시도" onAction={handleRetry} />
    )
  }

  const { deal } = result

  return (
    <div className="hotdeal-detail">
      {/* ===== 사진 영역 ===== */}
      <section
        ref={photoRef}
        className={`hotdeal-detail__photo ${
          deal.imageUrls.length > 0 ? 'hotdeal-detail__photo--has-images' : ''
        }`}
      >
        <PhotoGallery key={deal.id} imageUrls={deal.imageUrls} />

        {/* 화면 맨 위에 고정. 사진이 지나가면 흰 배경 (피그마 2-4) */}
        <nav className={`hotdeal-detail__nav ${isPhotoHidden ? 'hotdeal-detail__nav--solid' : ''}`}>
          <button type="button" className="hotdeal-detail__back" aria-label="뒤로 가기" onClick={goBack}>
            <img src={backIcon} alt="" />
          </button>
          <div className="hotdeal-detail__nav-actions">
            <button
              type="button"
              className="hotdeal-detail__nav-button"
              aria-label="공유하기"
              onClick={handleShare}
            >
              <img src={shareIcon} alt="" />
            </button>
            <button
              type="button"
              className="hotdeal-detail__nav-button"
              aria-label="더보기"
              aria-expanded={isMoreMenuOpen}
              onClick={() => setIsMoreMenuOpen(true)}
            >
              <img src={moreIcon} alt="" />
            </button>
          </div>
        </nav>
      </section>

      <section className="hotdeal-detail__body">
        {/* ===== 기본 정보 ===== */}
        {deal.mall && <p className="hotdeal-detail__mall text-label-13-regular">{deal.mall}</p>}
        <h1 className="hotdeal-detail__title text-title-21-bold">{deal.title}</h1>
        <div className="hotdeal-detail__price-row">
          <p className="hotdeal-detail__price text-title-26-bold">{formatPrice(deal.price)}</p>
          {/* 다른 쇼핑몰 가격 비교 (피그마 2-2 "Button/시세확인") */}
          <button
            type="button"
            className="hotdeal-detail__price-check"
            aria-haspopup="dialog"
            onClick={() => setIsPriceSheetOpen(true)}
          >
            시세확인
            <img src={chevronRight14Icon} alt="" />
          </button>
        </div>

        {/* ===== 작성자 ===== */}
        {/* TODO: 8-2 상대방 프로필 화면을 만들면 연결 */}
        <button type="button" className="hotdeal-detail__author">
          <img
            className={`hotdeal-detail__avatar ${deal.authorImageUrl ? 'hotdeal-detail__avatar--photo' : ''}`}
            src={deal.authorImageUrl ?? avatarPlaceholder}
            alt=""
          />
          <span className="hotdeal-detail__author-info">
            <span className="hotdeal-detail__author-name-row">
              <span className="text-body-15-bold">{deal.authorName}</span>
              <RankBadge rank={deal.authorRank} size="S" />
            </span>
            <span className="hotdeal-detail__author-meta text-caption-12-regular">
              {deal.timeAgo} ·
              <span className="hotdeal-detail__eye">
                <img src={eyeIcon} alt="조회수" />
              </span>
              {formatNumber(deal.viewCount)}
            </span>
          </span>
        </button>

        {/* ===== 본문 ===== */}
        <p className="hotdeal-detail__content text-body-15-paragraph">{deal.content}</p>

        {/* ===== 구매 링크 (새 탭으로 열림) ===== */}
        {deal.purchaseUrl && (
          <a
            className="hotdeal-detail__purchase-link"
            href={deal.purchaseUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="hotdeal-detail__link-icon">
              <img src={linkIcon} alt="" />
            </span>
            <span className="hotdeal-detail__link-text">
              <span className="hotdeal-detail__link-label text-caption-12-regular">구매 링크</span>
              <span className="hotdeal-detail__link-url text-label-14-medium">
                {formatUrl(deal.purchaseUrl)}
              </span>
            </span>
            <span className="hotdeal-detail__link-chevron">
              <img src={chevronRightIcon} alt="" />
            </span>
          </a>
        )}

        {/* ===== 도움돼요 / 별로예요 ===== */}
        {/* key: 다른 핫딜로 넘어가면 누른 상태를 새로 시작 */}
        <ReactionButtons
          key={deal.id}
          dealId={deal.id}
          likeCount={deal.likeCount}
          dislikeCount={deal.dislikeCount}
          myReaction={deal.myReaction}
        />

        {/* ===== 댓글 ===== */}
        {/* TODO: 대댓글 달기·내 댓글 삭제 (피그마·서버 값 확인 후) */}
        <section className="hotdeal-detail__comments" aria-label="댓글">
          <h2 className="hotdeal-detail__comments-title text-heading-17-bold">
            댓글
            <span className="hotdeal-detail__comments-count">{formatNumber(deal.commentCount)}</span>
          </h2>

          {/* 누르면 하단 댓글 입력칸이 열림 (피그마 2-4) */}
          <InlineCommentField
            draft={commentText}
            onOpen={openComposer}
            onSend={handleSubmitComment}
            isPosting={isPosting}
          />
          {/* 입력칸이 닫힌 상태에서 위 보내기 버튼으로 보냈다가 실패했을 때 */}
          {commentError && !isComposerOpen && (
            <p className="hotdeal-detail__comment-error text-caption-12-medium" role="alert">
              {commentError}
            </p>
          )}

          {deal.comments.length > 0 ? (
            <ul className="hotdeal-detail__comment-list">
              {deal.comments.map((comment) => (
                <li key={comment.id}>
                  <CommentItem comment={comment} />
                  {/* 대댓글: 댓글 아래에 들여 써서 보여 줌 (피그마에 없어서 임의로 정함) */}
                  {comment.replies.length > 0 && (
                    <ul className="hotdeal-detail__replies">
                      {comment.replies.map((reply) => (
                        <li key={reply.id}>
                          <CommentItem comment={reply} />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="hotdeal-detail__comments-empty text-body-14-paragraph">
              아직 댓글이 없어요
            </p>
          )}
        </section>
      </section>

      {/* ===== 하단 고정 바: 평소엔 구매 바, 댓글 입력 중엔 댓글 입력칸 ===== */}
      <div className="hotdeal-detail__bottom">
        {!isComposerOpen && <BuyBar purchaseUrl={deal.purchaseUrl} />}
        <CommentComposer
          inputRef={composerInputRef}
          isOpen={isComposerOpen}
          value={commentText}
          onChange={(text) => {
            setCommentText(text)
            setCommentError('')
          }}
          onFocusChange={setIsComposerOpen}
          onSubmit={handleSubmitComment}
          isPosting={isPosting}
          error={commentError}
        />
      </div>

      {/* ===== 더보기 메뉴 ===== */}
      {isMoreMenuOpen && (
        <MoreMenu
          isMine={deal.isMine}
          onReport={openReportSheet}
          onDelete={openDeleteSheet}
          onClose={closeMoreMenu}
        />
      )}

      {/* ===== 내 글 삭제 확인 ===== */}
      {isDeleteSheetOpen && (
        <DeletePostSheet
          dealId={deal.id}
          title={deal.title}
          price={deal.price}
          imageUrl={deal.imageUrls[0]}
          onDeleted={handleDeleted}
          onClose={closeDeleteSheet}
        />
      )}

      {/* ===== 신고 바텀시트 ===== */}
      {isReportSheetOpen && (
        <ReportSheet dealId={deal.id} onReported={handleReported} onClose={closeReportSheet} />
      )}

      {toast && <Toast key={toast.key} {...TOASTS[toast.name]} onClose={closeToast} />}

      {/* ===== 시세확인 바텀시트 (열 때마다 새로 불러옴) ===== */}
      {isPriceSheetOpen && (
        <MarketPriceSheet
          dealId={deal.id}
          productName={deal.title}
          productPrice={deal.price}
          onClose={closePriceSheet}
        />
      )}
    </div>
  )
}

export default HotdealDetailPage
