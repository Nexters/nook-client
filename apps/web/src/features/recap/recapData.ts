/**
 * 개인 연말 결산(나의 nook 2026) 데이터.
 *
 * 로그인한 사용자 한 명의 저장 기록으로 계산한 값이다. 아직 결산 API 가 없어서 `MOCK_RECAP` 예시 값으로
 * 화면을 그린다. 대부분은 내 저장 목록(장소·게시물·저장 시각·태그·주소)만 있으면 계산할 수 있고,
 * 누크 전체 순위(`nookTopPosts`, `nookTopPlace`)만 서버 집계가 필요하다.
 * 사용자 수 같은 누크 내부 숫자는 화면에 넣지 않는다.
 */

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

export interface MyRecap {
  year: number;
  nickname: string;
  totals: { places: number; posts: number; archives: number };
  firstSave: RecapPlace & { savedOn: string; moods: RecapMoodTag[] };
  /** [월 라벨, 저장한 장소 수] — 저장을 시작한 달부터 */
  months: [string, number][];
  /** [구, 저장한 장소 수] — 많은 순 상위 5개 */
  hoods: [string, number][];
  /** 가장 많이 담은 구에서 저장한 장소 */
  hoodPlaces: RecapPlace[];
  /** 가장 많이 담은 구의 장소가 들어 있는 내 게시물 썸네일 (최근 순 최대 5개) */
  hoodPostImages: string[];
  /** 마지막 장에 흘려 보내는 장소 사진들. 서버에 있는 장소 사진에서 받는다 (서버). */
  placePhotos: string[];
  /** [무드 태그, 장소 수] — 많은 순 상위 10개 */
  moods: [RecapMoodTag, number][];
  savedPosts: RecapPost[];
  /** 0~23시 저장 수 */
  hours: number[];
  busiestDay: { date: string; places: number };
  /** 올해 누크에서 가장 많이 저장된 게시물, 많은 순 상위 3개 (서버 집계). 저장 수는 화면에 넣지 않는다. */
  nookTopPosts: RecapNookPost[];
  /** 올해 가장 많은 게시물에 등장한 장소 (서버 집계) */
  nookTopPlace: RecapPlace & { postCount: number };
}

export interface RecapNookPost {
  title: string;
  /** 게시물에 담긴 장소 중 대표 동네 (예: "성동구 성수동") */
  area: string;
  imageUrl: string;
}

const CDN = 'https://d189zvfh4l5cs3.cloudfront.net/post-media/sha256/';
const PSTATIC = 'https://search.pstatic.net/common/?src=';

/** 예시 값. 결산 API 가 생기면 이 자리를 쿼리 결과로 바꾼다. */
export const MOCK_RECAP: MyRecap = {
  year: 2026,
  nickname: '하루',
  totals: { places: 128, posts: 46, archives: 6 },
  firstSave: {
    name: '파우세',
    area: '종로구 필운대로',
    savedOn: '8월 21일',
    moods: ['CALM', 'QUIET'],
    imageUrl: `${PSTATIC}https%3A%2F%2Fldb-phinf.pstatic.net%2F20260722_203%2F1784690006186ksWf8_JPEG%2FIMG_2602.jpg`,
  },
  months: [
    ['8월', 9],
    ['9월', 14],
    ['10월', 31],
    ['11월', 48],
    ['12월', 26],
  ],
  hoods: [
    ['마포구', 34],
    ['종로구', 27],
    ['용산구', 15],
    ['성동구', 11],
    ['중구', 9],
  ],
  hoodPlaces: [
    {
      name: '플로어 망원',
      area: '마포구 월드컵로',
      imageUrl: `${CDN}6d/6d651b5f92c0c7d83519c474441cabdd2ab95fc4574439d5528de70ec09f8e0a.jpg`,
    },
    {
      name: '하우스키루',
      area: '마포구 성미산로',
      imageUrl: `${PSTATIC}https%3A%2F%2Fldb-phinf.pstatic.net%2F20250822_10%2F1755831041480iqPh5_JPEG%2FIMG_1794.jpeg`,
    },
    {
      name: '라이스캐비넷',
      area: '마포구 큰우물로',
      imageUrl: `${CDN}9f/9f290ee4a97a93454adab62cb9450eafa38f97b08f57a40700e6770dc0dc389a.jpg`,
    },
  ],
  // 목업: 서버 장소 사진 대신 이 결산의 장소 사진과 앱에 들어 있는 장소 사진을 섞어 쓴다.
  get placePhotos() {
    return [
      this.firstSave.imageUrl,
      '/discover/place_iso.jpg',
      ...this.hoodPlaces.map((p) => p.imageUrl),
      '/discover/thumb_seongbuk.jpg',
      '/discover/place_permanent.jpg',
      this.nookTopPlace.imageUrl,
      '/discover/thumb_noksapyeong.jpg',
      '/discover/thumb_place.jpg',
      '/whats-new/pangyo-cafe.jpg',
      '/discover/thumb_eulji.jpg',
      '/discover/thumb_green.jpg',
      '/prototype/hours/place.jpg',
      '/discover/thumb_healing.jpg',
      '/discover/thumb_place_tall.jpg',
    ].filter((src, i, all) => all.indexOf(src) === i);
  },
  hoodPostImages: [
    `${CDN}06/06f523d4be815d4a35d2ebaaf3f87efe5aadb9839c65bfd2e1b8d6bf4e9f2d3d.jpg`,
    `${CDN}6d/6d651b5f92c0c7d83519c474441cabdd2ab95fc4574439d5528de70ec09f8e0a.jpg`,
    `${CDN}56/569232aa48e926a07d25f00e026963621aaeefc0dbe0860ce0879a06bcc9f515.jpg`,
    `${CDN}73/73512aa3842c4424a6ae5dc0a25c2b7d89f9f954842289e214c7510877d450db.jpg`,
    `${CDN}0c/0ce49f35a6674b8858e91b015dc06f5ccfeac38a885137e24a839db5b156de1c.jpg`,
  ],
  moods: [
    ['CAFE', 41],
    ['DESSERT', 22],
    ['QUIET', 19],
    ['GOOD_FOOD', 17],
    ['COZY', 12],
    ['AESTHETIC', 9],
    ['VINTAGE', 6],
    ['DATE', 5],
    ['SOLO', 4],
    ['CAKE', 3],
  ],
  savedPosts: [
    {
      title: '누크가 저장하고 다녀온 곳을 소개합니다',
      savedOn: '11월 3일',
      imageUrl: `${CDN}06/06f523d4be815d4a35d2ebaaf3f87efe5aadb9839c65bfd2e1b8d6bf4e9f2d3d.jpg`,
    },
    {
      title: '숨은 보석을 발견한 것 같은 정원뷰 레스토랑',
      savedOn: '10월 18일',
      imageUrl: `${CDN}56/569232aa48e926a07d25f00e026963621aaeefc0dbe0860ce0879a06bcc9f515.jpg`,
    },
    {
      title: '정동길 산책 코스의 한식 여정',
      savedOn: '9월 27일',
      imageUrl: `${CDN}0c/0ce49f35a6674b8858e91b015dc06f5ccfeac38a885137e24a839db5b156de1c.jpg`,
    },
    {
      title: '수락휴 숲속 휴식',
      savedOn: '11월 22일',
      imageUrl: `${CDN}73/73512aa3842c4424a6ae5dc0a25c2b7d89f9f954842289e214c7510877d450db.jpg`,
    },
  ],
  hours: [6, 3, 1, 0, 0, 0, 0, 1, 2, 3, 4, 5, 7, 6, 4, 3, 4, 6, 8, 10, 12, 15, 19, 11],
  busiestDay: { date: '11월 16일', places: 12 },
  nookTopPosts: [
    {
      title: '숨은 보석을 발견한 것 같은 정원뷰 레스토랑',
      area: '종로구 부암동',
      imageUrl: `${CDN}56/569232aa48e926a07d25f00e026963621aaeefc0dbe0860ce0879a06bcc9f515.jpg`,
    },
    {
      title: '정동길 산책 코스의 한식 여정',
      area: '중구 정동',
      imageUrl: `${CDN}0c/0ce49f35a6674b8858e91b015dc06f5ccfeac38a885137e24a839db5b156de1c.jpg`,
    },
    {
      title: '수락휴 숲속 휴식',
      area: '노원구 상계동',
      imageUrl: `${CDN}73/73512aa3842c4424a6ae5dc0a25c2b7d89f9f954842289e214c7510877d450db.jpg`,
    },
  ],
  nookTopPlace: {
    name: '하우스키루',
    area: '마포구 성미산로',
    postCount: 37,
    imageUrl: `${PSTATIC}https%3A%2F%2Fldb-phinf.pstatic.net%2F20250822_10%2F1755831041480iqPh5_JPEG%2FIMG_1794.jpeg`,
  },
};

/** 0~23시를 "오전 9시", "밤 10시"처럼 읽는다. */
export function hourLabel(hour: number): string {
  if (hour === 0) return '자정';
  if (hour < 12) return `오전 ${hour}시`;
  if (hour === 12) return '낮 12시';
  return `${hour < 18 ? '오후' : '밤'} ${hour - 12}시`;
}
