// 핫딜 공유 검증 중 화면 (피그마 4-3-1 ~ 4-3-3)과 검증 탈락 화면 (4-3-1-F ~ 4-3-3-F)
// 사용 예) <ShareChecking step={0} problem={null} onRetry={…} onHome={…} />
// - step: 0 링크 확인, 1 광고글 여부 판단, 2 신뢰도 측정
// - problem: null(진행 중) | 'error'(인터넷 끊김·서버 오류) | 'rejected'(검증 탈락)
// - 검증에 떨어진 글은 보류 게시글로 넘어가고, 작성자는 수정하지 않는다 (팀 결정) → 확인을 누르면 홈으로
import circle from '../../assets/share/check-circle.svg'
import track from '../../assets/share/spinner-track.svg'
import progress1 from '../../assets/share/spinner-progress-1.svg'
import progress2 from '../../assets/share/spinner-progress-2.svg'
import progress3 from '../../assets/share/spinner-progress-3.svg'
import holdRing from '../../assets/share/hold-ring.svg'
import holdClose from '../../assets/share/hold-close.svg'
import stepDone from '../../assets/share/step-done.svg'
import stepActive from '../../assets/share/step-active.svg'
import stepTodo from '../../assets/share/step-todo.svg'
import stepFailed from '../../assets/share/step-failed.svg'
import './ShareChecking.css'

// rejected: 그 검증에 떨어졌을 때의 설명과 단계 글자
const STEPS = [
  {
    title: '링크를 확인 중이에요!',
    description: '올려주신 구매 링크가 맞는지 살펴보고 있어요',
    label: '링크 확인',
    progress: progress1,
    rejected: { description: '광고성 링크로 의심되어 검토가 필요해요', label: '광고성 링크로 의심돼요' },
  },
  {
    title: '광고글 여부를 판단 중이에요!',
    description: 'AI가 게시글 내용을 살펴보는 중이에요',
    label: '광고글 여부 판단',
    progress: progress2,
    rejected: { description: '광고성 글로 의심되어 검토가 필요해요', label: '광고글로 의심돼요' },
  },
  {
    title: '내 활동을 살펴보는 중이에요!',
    description: '곧 핫딜 피드에 올라가요',
    label: '신뢰도 측정',
    progress: progress3,
    rejected: { description: '게시 전에 한 번 더 꼼꼼히 확인할게요', label: '추가 확인이 필요해요' },
  },
]

function StepItem({ label, rejectedLabel, status }) {
  if (status === 'done') {
    return (
      <li className="share-checking__step share-checking__step--done text-body-15-regular">
        <img src={stepDone} alt="" />
        완료!
      </li>
    )
  }
  if (status === 'active') {
    return (
      <li className="share-checking__step share-checking__step--active text-body-15-bold">
        <img src={stepActive} alt="" />
        {label} 중
      </li>
    )
  }
  if (status === 'failed') {
    return (
      <li className="share-checking__step share-checking__step--failed text-body-15-bold">
        <img src={stepFailed} alt="" />
        {rejectedLabel}
      </li>
    )
  }
  return (
    <li className="share-checking__step text-body-15-regular">
      <img src={stepTodo} alt="" />
      {label}
    </li>
  )
}

function getStatus(index, step, isRejected) {
  if (index < step) return 'done'
  if (index > step) return 'todo'
  return isRejected ? 'failed' : 'active'
}

// 인터넷 끊김·서버 오류 (피그마에 없어서 임의로 정함)
function ErrorNotice({ onRetry }) {
  return (
    <div className="share-checking__problem" role="alert">
      <p className="text-label-13-regular">확인하는 중에 문제가 생겼어요</p>
      <button type="button" className="share-checking__button text-label-14-medium" onClick={onRetry}>
        다시 시도
      </button>
    </div>
  )
}

function ShareChecking({ step, problem, onRetry, onHome }) {
  const current = STEPS[step]
  const isRejected = problem === 'rejected'
  const title = isRejected ? '게시글이 보류됐어요' : current.title
  const description = isRejected ? current.rejected.description : current.description

  return (
    <div className={`share-checking ${isRejected ? 'share-checking--rejected' : ''}`}>
      <div className="share-checking__illustration" aria-hidden="true">
        <img src={circle} alt="" />
        <img className="share-checking__track" src={track} alt="" />
        {isRejected ? (
          <>
            <img className="share-checking__hold-ring" src={holdRing} alt="" />
            <img className="share-checking__hold-close" src={holdClose} alt="" />
          </>
        ) : (
          <>
            <img
              className={`share-checking__progress share-checking__progress--${step + 1}`}
              src={current.progress}
              alt=""
            />
            <span className="share-checking__ai text-title-21-bold">AI</span>
          </>
        )}
      </div>

      <div className="share-checking__copy" role="status">
        <h1 className="share-checking__title text-title-26-bold">{title}</h1>
        <p className="share-checking__description text-body-16-regular">{description}</p>
      </div>

      <ul className="share-checking__steps">
        {STEPS.map((item, index) => (
          <StepItem
            key={item.label}
            label={item.label}
            rejectedLabel={item.rejected.label}
            status={getStatus(index, step, isRejected)}
          />
        ))}
      </ul>

      {problem === 'error' ? (
        <ErrorNotice onRetry={onRetry} />
      ) : (
        <p className="share-checking__notice text-label-13-regular">
          {isRejected
            ? '평균 30분 이내에 검토 후 게시돼요'
            : '보통 몇 초면 끝나요. 화면을 닫지 말고 기다려 주세요'}
        </p>
      )}

      {isRejected && (
        <button type="button" className="share-checking__confirm text-heading-16-bold" onClick={onHome}>
          확인
        </button>
      )}
    </div>
  )
}

export default ShareChecking
