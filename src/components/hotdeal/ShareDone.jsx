// 핫딜 공유 완료 화면 (피그마 4-4)
// 사용 예) <ShareDone onViewPost={…} onHome={…} />
import RankBadge from '../common/RankBadge.jsx'
import coinIllustration from '../../assets/share/coin-illustration.svg'
import chevronIcon from '../../assets/share/chevron-right-16.svg'
import trophyIcon from '../../assets/share/trophy.svg'
import coinIcon from '../../assets/icons/coin-16.svg'
import './ShareDone.css'

// ⚠️ 아래 값은 피그마에 적힌 예시 숫자로, 실제 내 정보가 아니다
// TODO: 짠돌주화·업적 API가 나오면 서버 값으로 교체
const EXAMPLE = {
  earnedCoins: 10,
  rank: 'BEGINNER',
  nextRank: 'INTERMEDIATE',
  nextRankName: '짠돌중수',
  coins: 120,
  coinsForNextRank: 300,
  achievement: { title: '첫 핫딜 공유하기', coins: 10 },
}

function ShareDone({ onViewPost, onHome }) {
  const { earnedCoins, rank, nextRank, nextRankName, coins, coinsForNextRank, achievement } = EXAMPLE

  return (
    <div className="share-done">
      <img className="share-done__illustration" src={coinIllustration} alt="" />
      <h1 className="share-done__title text-title-26-bold">공유 완료!</h1>
      <p className="share-done__coins text-body-16-regular">
        <strong>짠돌주화 {earnedCoins}개</strong>를 받았어요
      </p>

      <section className="share-done__rank" aria-label="다음 등급까지">
        <div className="share-done__rank-row">
          <span className="share-done__rank-badges">
            <RankBadge rank={rank} />
            <span className="share-done__chevron">
              <img src={chevronIcon} alt="" />
            </span>
            <RankBadge rank={nextRank} />
          </span>
          <span className="text-label-13-bold">
            {coins} / {coinsForNextRank}
          </span>
        </div>
        <div className="share-done__bar">
          <div className="share-done__bar-fill" style={{ width: `${(coins / coinsForNextRank) * 100}%` }} />
        </div>
        <p className="text-label-13-regular">
          짠돌주화 {coinsForNextRank - coins}개만 더 모으면 {nextRankName}로 승급할 수 있어요
        </p>
      </section>

      <section className="share-done__achievement" aria-label="업적">
        <span className="share-done__trophy">
          <img src={trophyIcon} alt="" />
        </span>
        <div className="share-done__achievement-text">
          <p className="share-done__achievement-label text-caption-12-bold">업적 달성!</p>
          <p className="share-done__achievement-title text-label-14-medium">{achievement.title}</p>
        </div>
        <span className="share-done__reward text-label-14-bold">
          <img src={coinIcon} alt="" />+{achievement.coins}
        </span>
      </section>

      <div className="share-done__bottom">
        <button type="button" className="share-done__view text-heading-16-bold" onClick={onViewPost}>
          내 글 보기
        </button>
        <button type="button" className="share-done__home text-body-15-medium" onClick={onHome}>
          홈으로 가기
        </button>
      </div>
    </div>
  )
}

export default ShareDone
