// 핫딜 공유 검증 중 화면 (피그마 4-3-1 ~ 4-3-3)
// 사용 예) <ShareChecking step={0} problem={null} onRetry={…} onHome={…} />
// - step: 0 링크 확인, 1 광고글 여부 판단, 2 신뢰도 측정
// - problem: null(진행 중) | 'error'(인터넷 끊김·서버 오류) | 'rejected'(검증 탈락)
// - 검증에 떨어진 글은 보류 게시글로 넘어가고, 작성자는 수정하지 않는다 (팀 결정) → X 표시 후 홈으로
import circle from '../../assets/share/check-circle.svg'
import track from '../../assets/share/spinner-track.svg'
import progress1 from '../../assets/share/spinner-progress-1.svg'
import progress2 from '../../assets/share/spinner-progress-2.svg'
import progress3 from '../../assets/share/spinner-progress-3.svg'
import stepDone from '../../assets/share/step-done.svg'
import stepActive from '../../assets/share/step-active.svg'
import stepTodo from '../../assets/share/step-todo.svg'
import stepFailed from '../../assets/share/step-failed.svg'
import './ShareChecking.css'

const STEPS = [
  {
    title: '링크를 확인 중이에요!',
    description: '올려주신 구매 링크가 맞는지 살펴보고 있어요',
    label: '링크 확인',
    progress: progress1,
  },
  {
    title: '광고글 여부를 판단 중이에요!',
    description: 'AI가 게시글 내용을 살펴보는 중이에요',
    label: '광고글 여부 판단',
    progress: progress2,
  },
  {
    title: '내 활동을 살펴보는 중이에요!',
    description: '곧 핫딜 피드에 올라가요',
    label: '신뢰도 측정',
    progress: progress3,
  },
]

function StepItem({ label, status }) {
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
        {label} 실패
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

// 검증에 떨어졌을 때 위쪽 문구 (피그마에 없어서 임의로 정함)
const REJECTED = {
  title: '핫딜이 보류됐어요',
  description: '보류 게시글로 넘어가서 피드에는 보이지 않아요',
}

function getStatus(index, step, isRejected) {
  if (index < step) return 'done'
  if (index > step) return 'todo'
  return isRejected ? 'failed' : 'active'
}

function Problem({ problem, onRetry, onHome }) {
  const isError = problem === 'error'
  return (
    <div className="share-checking__problem" role="alert">
      {isError && <p className="text-label-13-regular">확인하는 중에 문제가 생겼어요</p>}
      <button
        type="button"
        className="share-checking__button text-label-14-medium"
        onClick={isError ? onRetry : onHome}
      >
        {isError ? '다시 시도' : '홈으로 가기'}
      </button>
    </div>
  )
}

function ShareChecking({ step, problem, onRetry, onHome }) {
  const current = STEPS[step]
  const isRejected = problem === 'rejected'
  const { title, description } = isRejected ? REJECTED : current

  return (
    <div className="share-checking">
      <div className="share-checking__illustration" aria-hidden="true">
        <img src={circle} alt="" />
        <img className="share-checking__track" src={track} alt="" />
        {isRejected ? (
          <img className="share-checking__x" src={stepFailed} alt="" />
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
          <StepItem key={item.label} label={item.label} status={getStatus(index, step, isRejected)} />
        ))}
      </ul>

      {problem ? (
        <Problem problem={problem} onRetry={onRetry} onHome={onHome} />
      ) : (
        <p className="share-checking__notice text-label-13-regular">
          보통 몇 초면 끝나요. 화면을 닫지 말고 기다려 주세요
        </p>
      )}
    </div>
  )
}

export default ShareChecking
