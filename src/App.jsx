// 주소(URL)별로 어떤 화면을 보여줄지 정하는 곳
import { Routes, Route, useLocation } from 'react-router'
import ErrorBoundary from './components/common/ErrorBoundary.jsx'
import SplashPage from './pages/auth/SplashPage.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import OAuthCallbackPage from './pages/auth/OAuthCallbackPage.jsx'
import ProfileSetupPage from './pages/auth/ProfileSetupPage.jsx'
import OnboardingPage from './pages/auth/OnboardingPage.jsx'
import HomePage from './pages/home/HomePage.jsx'
import HotdealSharePage from './pages/hotdeal/HotdealSharePage.jsx'
import HotdealDetailPage from './pages/hotdeal/HotdealDetailPage.jsx'
import SearchResultPage from './pages/home/SearchResultPage.jsx'
import NotificationsPage from './pages/home/NotificationsPage.jsx'
import AlertSettingsPage from './pages/my/AlertSettingsPage.jsx'
import MyPage from './pages/my/MyPage.jsx'
import NotFoundPage from './pages/common/NotFoundPage.jsx'

function App() {
  const { pathname } = useLocation()

  return (
    // 어느 화면에서 오류가 나도 흰 화면 대신 안내를 보여 줌
    <ErrorBoundary resetKey={pathname}>
      <Routes>
        <Route path="/" element={<SplashPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
        <Route path="/profile-setup" element={<ProfileSetupPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/home" element={<HomePage />} />
        {/* 검색 결과: /search?q=검색어 */}
        <Route path="/search" element={<SearchResultPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/hotdeal/share" element={<HotdealSharePage />} />
        {/* :id 자리에 핫딜 번호가 들어감 (예: /hotdeal/3) */}
        <Route path="/hotdeal/:id" element={<HotdealDetailPage />} />
        <Route path="/my" element={<MyPage />} />
        <Route path="/my/alerts" element={<AlertSettingsPage />} />
        {/* 위에 없는 모든 주소 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ErrorBoundary>
  )
}

export default App
