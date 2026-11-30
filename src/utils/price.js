// 가격 표시: 25400 → '25,400원'
// 서버가 가격을 비워서(null) 보내도 화면이 멈추지 않게 '가격 정보 없음'을 보여 준다
export function formatPrice(price) {
  return typeof price === 'number' ? `${price.toLocaleString('ko-KR')}원` : '가격 정보 없음'
}
