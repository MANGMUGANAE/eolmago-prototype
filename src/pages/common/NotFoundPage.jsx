// 없는 주소 안내 화면 (App.jsx 에 등록되지 않은 모든 주소, 피그마에 없어서 임의로 정함)
// 아직 화면이 없는 짠돌이들·바구니 탭을 눌러도 여기로 온다
import { Link } from 'react-router'
import BottomTabBar from '../../components/common/BottomTabBar.jsx'
import { canAutoLogin } from '../../api/auth.js'
import './NotFoundPage.css'

function NotFoundPage() {
  // 로그인하지 않았거나 가입을 끝내지 않은 사람에게는 탭 바를 보여 주지 않음
  const isLoggedIn = canAutoLogin()

  return (
    <div className="not-found">
      <h1 className="not-found__title text-heading-17-bold">페이지를 찾을 수 없어요</h1>
      <p className="text-body-15-regular">주소가 바뀌었거나 없는 페이지예요</p>
      {/* replace: 뒤로 가기를 눌러도 없는 주소로 돌아오지 않게 */}
      <Link
        to={isLoggedIn ? '/home' : '/login'}
        replace
        className="not-found__button text-label-14-medium"
      >
        {isLoggedIn ? '홈으로 가기' : '로그인하러 가기'}
      </Link>

      {isLoggedIn && <BottomTabBar />}
    </div>
  )
}

export default NotFoundPage
