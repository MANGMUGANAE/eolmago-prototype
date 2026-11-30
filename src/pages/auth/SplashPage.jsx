// 1-1 스플래시 화면 (2초 뒤 이동)
// - 로그인되어 있으면 홈(자동 로그인), 아니면 로그인 화면
// - 2초를 보여 주는 동안 저장된 토큰이 유효한지 서버에 확인한다
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { canAutoLogin } from '../../api/auth.js'
import { getCategories } from '../../api/dealPosts.js'
import LogoMark from '../../components/common/LogoMark.jsx'
import './SplashPage.css'

const SPLASH_DURATION_MS = 2000

function SplashPage() {
  const navigate = useNavigate()

  useEffect(() => {
    let nextPath = canAutoLogin() ? '/home' : '/login'

    if (nextPath === '/home') {
      // 가벼운 API를 한 번 불러서 토큰 확인 (만료됐으면 apiRequest 가 자동으로 재발급)
      getCategories().catch((error) => {
        // 재발급도 안 되면 다시 로그인. 인터넷 끊김 같은 잠깐의 문제는 홈에서 "다시 시도"
        if (error.status === 401) nextPath = '/login'
      })
    }

    const timer = setTimeout(() => {
      // replace: 뒤로 가기를 눌러도 스플래시로 돌아오지 않게
      navigate(nextPath, { replace: true })
    }, SPLASH_DURATION_MS)

    // 2초가 지나기 전에 화면을 벗어나면 타이머 취소
    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div className="splash">
      <div className="splash__brand">
        <LogoMark />
        <h1 className="splash__wordmark">얼마고?</h1>
      </div>
      <p className="splash__tagline text-body-15-medium">사기 전에 한 번, 얼마고?</p>
    </div>
  )
}

export default SplashPage
