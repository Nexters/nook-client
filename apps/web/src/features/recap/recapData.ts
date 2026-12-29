/** 장소 태그 코드 → 이름. 결산 API 는 코드만 줘서 서버 `PlaceTag` 의 이름을 옮겨 둔다. */
export const MOOD_LABEL = {
  AESTHETIC: '감성적인',
  COZY: '아늑한',
  QUIET: '조용한',
  CALM: '차분한',
  WARM: '따뜻한',
  NEAT: '정갈한',
  CLEAN: '깔끔한',
  SOPHISTICATED: '세련된',
  HIP: '힙한',
  VINTAGE: '빈티지한',
  RETRO: '레트로한',
  EXOTIC: '이국적인',
  LUXURIOUS: '고급스러운',
  CASUAL: '캐주얼한',
  ROMANTIC: '로맨틱한',
  LIVELY: '활기찬',
  COMFORTABLE: '편안한',
  DISTINCTIVE: '독특한',
  NATURAL: '자연스러운',
  DREAMY: '몽환적인',
  COMPACT: '아담한',
  SPACIOUS: '넓은',
  PLEASANT: '쾌적한',
  OPEN: '개방적인',
  PRIVATE: '프라이빗한',
  GOOD_LIGHTING: '채광 좋은',
  GOOD_VIEW: '뷰 좋은',
  FULL_WINDOW: '통창',
  WINDOW_SEAT: '창가',
  TERRACE: '테라스',
  ROOFTOP: '루프탑',
  OUTDOOR: '야외',
  GARDEN: '정원',
  HANOK: '한옥',
  OCEAN_VIEW: '오션뷰',
  RIVER_VIEW: '리버뷰',
  CITY_VIEW: '시티뷰',
  FOREST_VIEW: '숲뷰',
  INTERIOR: '인테리어',
  PHOTO_ZONE: '포토존',
  DATE: '데이트',
  GROUP: '모임',
  BLIND_DATE: '소개팅',
  SOLO: '혼자',
  SOLO_DINING: '혼밥',
  SOLO_CAFE: '혼카페',
  WORK: '작업',
  STUDY: '공부',
  GOOD_FOR_CONVERSATION: '대화하기 좋은',
  READING: '독서',
  ANNIVERSARY: '기념일',
  BIRTHDAY: '생일',
  FAMILY: '가족모임',
  COMPANY_DINNER: '회식',
  FRIEND_GATHERING: '친구모임',
  PET_FRIENDLY: '반려동물',
  WITH_KIDS: '아이와',
  OUTING: '나들이',
  TRAVEL: '여행',
  DRIVE: '드라이브',
  HIDDEN_GEM: '숨은명소',
  HOT_PLACE: '핫플',
  NEW_OPENING: '신상',
  LOCAL: '로컬',
  WAITING: '웨이팅',
  RESERVATION_REQUIRED: '예약필수',
  RESERVATION_AVAILABLE: '예약가능',
  GOOD_VALUE: '가성비',
  UNIQUE: '특별한',
  PHOTOGENIC: '사진찍기 좋은',
  REVISIT: '재방문',
  LONG_ESTABLISHED: '오래된',
  OLD_SCHOOL: '노포',
  FAMOUS: '유명한',
  FRIENDLY: '친절한',
  RELAXED: '여유로운',
  CROWDED: '북적이는',
  ACCESSIBLE: '접근성 좋은',
  PARKING: '주차가능',
  LATE_NIGHT: '심야',
  BRUNCH: '브런치',
  BAKERY: '베이커리',
  DESSERT: '디저트',
  COFFEE: '커피',
  CAKE: '케이크',
  WINE: '와인',
  COCKTAIL: '칵테일',
  WHISKEY: '위스키',
  TRADITIONAL_LIQUOR: '전통주',
  VEGAN: '비건',
  VEGETARIAN: '채식',
  FINE_DINING: '파인다이닝',
  COURSE_MEAL: '코스요리',
  OMAKASE: '오마카세',
  DINING_BAR: '다이닝바',
  PUB: '펍',
  TEA_ROOM: '티룸',
  GOOD_FOOD: '맛집',
  BAR: '술집',
  CAFE: '카페',
  GENEROUS: '푸짐한',
  FAST: '빠른',
} as const;

export type RecapMoodTag = keyof typeof MOOD_LABEL;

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
