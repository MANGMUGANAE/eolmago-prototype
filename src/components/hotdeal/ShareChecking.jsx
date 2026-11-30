// 핫딜 공유 검증 중 화면 (피그마 4-3-1 ~ 4-3-3)
// 사용 예) <ShareChecking step={0} problem={null} onRetry={…} onHome={…} />
// - step: 0 링크 확인, 1 광고글 여부 판단, 2 신뢰도 측정
// - problem: null(진행 중) | 'error'(인터넷 끊김·서버 오류) | 'rejected'(검증 탈락)
import circle from '../../assets/share/check-circle.svg'
import track from '../../assets/share/spinner-track.svg'
import progress1 from '../../assets/share/spinner-progress-1.svg'
import progress2 from '../../assets/share/spinner-progress-2.svg'
import progress3 from '../../assets/share/spinner-progress-3.svg'
import stepDone from '../../assets/share/step-done.svg'
import stepActive from '../../assets/share/step-active.svg'
import stepTodo from '../../assets/share/step-todo.svg'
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
  return (
    <li className="share-checking__step text-body-15-regular">
      <img src={stepTodo} alt="" />
      {label}
    </li>
  )
}

function getStatus(index, step) {
  if (index < step) return 'done'
  return index === step ? 'active' : 'todo'
}

// TODO: 검증에 떨어졌을 때 화면은 팀에서 정하는 중 (지금은 한 줄 안내와 홈 버튼만 있는 임시 모양)
function Problem({ problem, onRetry, onHome }) {
  const isError = problem === 'error'
  return (
    <div className="share-checking__problem" role="alert">
      <p className="text-label-13-regular">
        {isError ? '확인하는 중에 문제가 생겼어요' : '핫딜이 등록되지 않았어요'}
      </p>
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

  return (
    <div className="share-checking">
      <div className="share-checking__illustration" aria-hidden="true">
        <img src={circle} alt="" />
        <img className="share-checking__track" src={track} alt="" />
        <img
          className={`share-checking__progress share-checking__progress--${step + 1}`}
          src={current.progress}
          alt=""
        />
        <span className="share-checking__ai text-title-21-bold">AI</span>
      </div>

      <div className="share-checking__copy" role="status">
        <h1 className="share-checking__title text-title-26-bold">{current.title}</h1>
        <p className="share-checking__description text-body-16-regular">{current.description}</p>
      </div>

      <ul className="share-checking__steps">
        {STEPS.map((item, index) => (
          <StepItem key={item.label} label={item.label} status={getStatus(index, step)} />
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
