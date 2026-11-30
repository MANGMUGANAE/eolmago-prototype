// 화면을 그리다 오류가 났을 때 흰 화면 대신 안내를 보여 주는 안전장치
// 사용 예) <ErrorBoundary resetKey={pathname}> … </ErrorBoundary>
// - resetKey 가 바뀌면(다른 화면으로 이동하면) 오류 안내를 지우고 새 화면을 보여 준다
// - 그리는 도중의 오류만 잡는다. 버튼을 눌렀을 때·서버 요청의 오류는 각 화면에서 처리
// - 오류를 잡는 기능은 React 에서 class 부품으로만 만들 수 있어서 이 파일만 class 를 쓴다
import { Component } from 'react'
import './ErrorBoundary.css'

class ErrorBoundary extends Component {
  state = { hasError: false }

  // 안쪽 화면에서 오류가 나면 React 가 불러 줌 → 안내 화면으로 바뀜
  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="error-boundary" role="alert">
        <p className="error-boundary__title text-heading-17-bold">화면에 문제가 생겼어요</p>
        <p className="text-body-15-regular">잠시 후 다시 시도해 주세요</p>
        <div className="error-boundary__actions text-label-14-medium">
          {/* 화면을 통째로 새로 불러옴 */}
          <button type="button" className="error-boundary__button" onClick={() => window.location.reload()}>
            다시 시도
          </button>
          <a href="/home" className="error-boundary__button">
            홈으로 가기
          </a>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
