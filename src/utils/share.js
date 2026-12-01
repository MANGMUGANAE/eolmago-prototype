// 공유하기
// - 휴대폰·태블릿(터치 기기): 기기의 공유 창(카카오톡·문자 등)을 연다
// - PC 이거나 공유 창을 열 수 없으면: 주소를 복사한다
// 돌려주는 값: 'shared'(공유함) | 'canceled'(공유 창을 그냥 닫음) | 'copied'(주소 복사) | 'failed'
export async function shareLink({ title, text, url }) {
  if (canOpenShareSheet()) {
    try {
      await navigator.share({ title, text, url })
      return 'shared'
    } catch (error) {
      if (error.name === 'AbortError') return 'canceled'
      // 그 밖의 실패는 아래에서 주소를 복사해 봄
    }
  }

  try {
    // 보안 연결(https·localhost)이 아니면 clipboard 가 없어서 오류가 남
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}

// PC 크롬에도 공유 창이 있지만 쓰기 불편해서, 손가락으로 쓰는 기기에서만 연다
function canOpenShareSheet() {
  return Boolean(navigator.share) && window.matchMedia('(pointer: coarse)').matches
}
