/** 장소 무드 태그. 서버 enum 값을 그대로 쓴다. */
export type RecapMoodTag =
  | 'AESTHETIC'
  | 'COZY'
  | 'QUIET'
  | 'CALM'
  | 'VINTAGE'
  | 'DATE'
  | 'SOLO'
  | 'DESSERT'
  | 'CAKE'
  | 'GOOD_FOOD'
  | 'CAFE';

export const MOOD_LABEL: Record<RecapMoodTag, string> = {
  AESTHETIC: '감성적인',
  COZY: '아늑한',
  QUIET: '조용한',
  CALM: '차분한',
  VINTAGE: '빈티지한',
  DATE: '데이트',
  SOLO: '혼자',
  DESSERT: '디저트',
  CAKE: '케이크',
  GOOD_FOOD: '맛집',
  CAFE: '카페',
};

export interface RecapPlace {
  name: string;
  /** 구 + 도로명까지만 (예: "마포구 월드컵로") */
  area: string;
  imageUrl: string;
}

export interface RecapPost {
  title: string;
  /** 내가 저장한 날 (예: "11월 3일") */
  savedOn: string;
  imageUrl: string;
}

export interface RecapNookPost {
  title: string;
  /** 게시물에 담긴 장소 중 대표 동네 (예: "성동구 성수동") */
  area: string;
  imageUrl: string;
}

/**
 * 개인 연말 결산 데이터. 값이 비었거나 없는 항목은 그 장을 건너뛴다(`recapSlides`).
 * 사용자 수·게시물 저장 순위의 저장 수 같은 누크 내부 숫자는 화면에 내지 않으므로 여기에도 두지 않는다.
 */
export interface MyRecap {
  year: number;
  totals: { places: number; posts: number; archives: number };
  firstSave: (RecapPlace & { savedOn: string; moods: RecapMoodTag[] }) | null;
  /** [월 라벨, 저장한 장소 수] — 저장을 시작한 달부터 */
  months: [string, number][];
  /** [구, 저장한 장소 수] — 많은 순 상위 5개 */
  hoods: [string, number][];
  /** 가장 많이 담은 구에서 저장한 장소 */
  hoodPlaces: RecapPlace[];
  /** 가장 많이 담은 구의 장소가 들어 있는 내 게시물 썸네일 (최근 순 최대 5개) */
  hoodPostImages: string[];
  /** 마지막 장에 흘려 보내는 장소 사진 */
  placePhotos: string[];
  /** [무드 태그, 장소 수] — 많은 순 상위 10개 */
  moods: [RecapMoodTag, number][];
  savedPosts: RecapPost[];
  /** 0~23시 저장 수 (KST) */
  hours: number[];
  busiestDay: { date: string; places: number } | null;
  /** 올해 누크에서 가장 많이 저장된 게시물, 많은 순 상위 3개 */
  nookTopPosts: RecapNookPost[];
  /** 올해 가장 많은 게시물에 등장한 장소. `postCount` 는 등장한 게시물 수로, 화면에 보여준다(NOOK-483). */
  nookTopPlace: (RecapPlace & { postCount: number }) | null;
}

/** 결산 장에 나오는 사진 — 흐린 배경과 배너 사진이 함께 쓴다. */
export function recapPhotos(recap: MyRecap): string[] {
  const photos = [
    recap.firstSave?.imageUrl,
    ...recap.hoodPlaces.map((place) => place.imageUrl),
    ...recap.savedPosts.map((post) => post.imageUrl),
    recap.nookTopPlace?.imageUrl,
    ...recap.hoodPostImages,
  ].filter((src): src is string => Boolean(src));
  return [...new Set(photos)];
}

/** 0~23시를 "오전 9시", "밤 10시"처럼 읽는다. */
export function hourLabel(hour: number): string {
  if (hour === 0) return '자정';
  if (hour < 12) return `오전 ${hour}시`;
  if (hour === 12) return '낮 12시';
  if (hour < 18) return `오후 ${hour - 12}시`;
  return `${hour < 21 ? '저녁' : '밤'} ${hour - 12}시`;
}

/** 마지막 글자의 받침에 맞는 조사를 고른다. 예: `josa('카페', '과', '와')` → "와" */
export function josa(word: string, withFinal: string, withoutFinal: string): string {
  const offset = word.charCodeAt(word.length - 1) - 0xac00;
  const hasFinal = offset >= 0 && offset < 11172 && offset % 28 !== 0;
  return hasFinal ? withFinal : withoutFinal;
}
