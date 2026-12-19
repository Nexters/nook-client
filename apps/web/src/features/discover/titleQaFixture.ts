import { env } from '@/shared/config/env';

const postTitles: Record<number, string> = {
  1: '서울 을지로에서 혼자 커피 마시기 좋은 조용한 카페와 저녁에 들르기 좋은 독립서점 모음',
  2: '東京下町昭和喫茶店巡りと隅田川沿いの小さなギャラリー案内',
  3: '봄',
  4: '☕️ Montréal & São Paulo — Weekend Coffee and Bookshop Guide',
};

const placeTitles: Record<number, string> = {
  11: '서울시립 북서울미술관 어린이갤러리 아트라이브러리 별관',
  12: '東京国立近代美術館工芸館ミュージアムショップ',
  13: '뜰',
  1: 'Café de la Bibliothèque François-Mitterrand',
  2: 'BlueBottleCoffeeSeongsuRoasteryAndTastingRoom',
};

export const worstTitles =
  env.localPrototype && new URLSearchParams(window.location.search).get('titleData') === 'worst';

export function qaPostTitle(id: number, title: string) {
  return worstTitles ? (postTitles[id] ?? title) : title;
}

export function qaPlaceTitle(id: number, title: string) {
  return worstTitles ? (placeTitles[id] ?? title) : title;
}
