import type { ArchiveColor } from '@/shared/ui/color-chip';
import { qaPostTitle } from './titleQaFixture';
/**
 * Discover 로컬 프로토타입 샘플(NOOK-411 · NOOK-417). 서버 API 가 아직 없어 화면 확인용
 * 데이터만 둔다. 장소는 로컬 프로토타입의 샘플 장소 ID 를 그대로 가리켜서, 장소를 누르면
 * 지도의 같은 장소 상세로 이어진다.
 */

export interface DiscoverPost {
  id: number;
  title: string;
  authorHandle: string;
  image: string;
  caption: string;
  /** 로컬 프로토타입 샘플 장소 ID(`local-prototype-data`). 최초 AI 추출 장소 목록 자리. */
  placeIds: number[];
  /** 공개 아카이브에 이 게시물의 장소를 저장한 고유 사용자 수(인기 점수). */
  savedCount: number;
}

export interface DiscoverArchive {
  id: string;
  title: string;
  /** 카드 메타 첫 칸 — 공식 아카이브는 계정, 큐레이션은 업종 카테고리. */
  owner: string;
  official?: boolean;
  covers: [string, string, string];
  postIds: number[];
}

export interface DiscoverFeedItem {
  id: number;
  actor: string;
  archiveId: number;
  archiveName: string;
  archiveColor: ArchiveColor;
  time: string;
  postId: number;
}

const img = (name: string) => `/discover/${name}`;
const CAPTION =
  '초록뷰가 아름다운 카페 공간 아직 4월 말인데도 여름이 벌써 코앞에 있는 것 같아요. 더운 건 힘들지만, 녹색 빛 가득한 풍경을 떠올리면 왜인지 좋았던 것 같기도...👀 우선 더위는 잠시 뒤로 하고, 푸르게 물든 자연 속에서 힐링부터 즐겨요!\n\n#숲뷰 #카페추천 #서울근교카페 #숲속카페';

export const DISCOVER_POSTS: DiscoverPost[] = [
  {
    id: 1,
    title: '서울 을지로 카페',
    image: 'thumb_eulji.jpg',
    placeIds: [11, 12, 13],
    savedCount: 6,
  },
  {
    id: 2,
    title: '지금 가기 좋은 초록뷰 카페',
    image: 'thumb_green.jpg',
    placeIds: [1, 2, 3],
    savedCount: 14,
  },
  {
    id: 3,
    title: '힙한 것 같으면서도 차분한 공간',
    image: 'thumb_seongbuk.jpg',
    placeIds: [21, 22, 23, 24, 25, 26, 27],
    savedCount: 9,
  },
  {
    id: 4,
    title: '조용하고 고즈넉한 공간에서 힐링할 수 있는 곳',
    image: 'thumb_healing.jpg',
    placeIds: [4],
    savedCount: 3,
  },
  {
    id: 5,
    title: '성수동 근처 정갈한 일식',
    image: 'post_cafe_hopper.jpg',
    placeIds: [14, 15],
    savedCount: 6,
  },
  { id: 6, title: '녹사평역 카페', image: 'thumb_noksapyeong.jpg', placeIds: [16], savedCount: 2 },
  {
    id: 7,
    title: '창가 자리가 예쁜 브런치',
    image: 'thumb_place_tall.jpg',
    placeIds: [17, 18],
    savedCount: 5,
  },
  {
    id: 8,
    title: '주말 산책 코스',
    image: 'thumb_place.jpg',
    placeIds: [28, 29, 30],
    savedCount: 8,
  },
].map((post) => ({
  ...post,
  title: qaPostTitle(post.id, post.title),
  authorHandle: '@abcde',
  image: img(post.image),
  caption: CAPTION,
}));

/** 추천 상단: NOOK 공식 아카이브 1개 고정 + 자동 큐레이션 최대 4개. */
export const DISCOVER_ARCHIVES: DiscoverArchive[] = [
  {
    id: 'official',
    title: 'nook.archiving',
    owner: 'nook',
    official: true,
    covers: [img('thumb_collage.jpg'), img('thumb_green.jpg'), img('thumb_seongbuk.jpg')],
    postIds: [1, 2, 3, 4, 5, 6, 7, 8],
  },
  {
    id: 'vintage-cafe',
    title: '빈티지한',
    owner: '카페',
    covers: [img('thumb_seongbuk.jpg'), img('thumb_healing.jpg'), img('thumb_eulji.jpg')],
    postIds: [3, 4, 1, 6],
  },
  {
    id: 'green-cafe',
    title: '초록뷰',
    owner: '카페',
    covers: [img('thumb_green.jpg'), img('thumb_place.jpg'), img('thumb_noksapyeong.jpg')],
    postIds: [2, 8, 6, 7],
  },
  {
    id: 'quiet-restaurant',
    title: '정갈한',
    owner: '식당',
    covers: [img('post_cafe_hopper.jpg'), img('thumb_place_tall.jpg'), img('thumb_eulji.jpg')],
    postIds: [5, 7, 1],
  },
  {
    id: 'walk',
    title: '산책하기 좋은',
    owner: '공원',
    covers: [img('thumb_place.jpg'), img('thumb_green.jpg'), img('thumb_healing.jpg')],
    postIds: [8, 2, 4],
  },
];

/** 내 피드 — 내 아카이브 + 추가한 남의 아카이브의 새 게시물, 추가된 시점 최신순(NOOK-417 · Figma 1154:28935). */
export const DISCOVER_FEED: DiscoverFeedItem[] = [
  {
    id: 1,
    actor: 'ehoidi',
    archiveId: 1,
    archiveName: '카페',
    archiveColor: 'yellow',
    time: '1시간 전',
    postId: 2,
  },
  {
    id: 2,
    actor: 'ehoidi',
    archiveId: 1,
    archiveName: '카페',
    archiveColor: 'yellow',
    time: '1시간 전',
    postId: 5,
  },
  {
    id: 3,
    actor: 'purr',
    archiveId: 2,
    archiveName: '식당',
    archiveColor: 'red',
    time: '3시간 전',
    postId: 3,
  },
  {
    id: 4,
    actor: 'moon',
    archiveId: 3,
    archiveName: '산책',
    archiveColor: 'green',
    time: '어제',
    postId: 8,
  },
];

/** 게시물을 저장한 사람(프로토타입 샘플) — 저장 수만큼 앞에서부터 쓴다. */
const SAVER_NAMES = [
  'ehoidi',
  'purr',
  'moon',
  'jiwoo',
  'nook.lover',
  'cafe_hopper',
  'seoul.walk',
  'mingi',
  'hanna',
  'oat.latte',
  'yuna',
  'daily.nook',
  'sumin',
  'beige',
];
export function discoverSavers(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    nickname: SAVER_NAMES[index % SAVER_NAMES.length] as string,
  }));
}

export function findDiscoverPost(id: number) {
  return DISCOVER_POSTS.find((post) => post.id === id);
}

export function findDiscoverArchive(id: string) {
  return DISCOVER_ARCHIVES.find((archive) => archive.id === id);
}

/** 20개씩 추가 로딩(NOOK-411). 샘플이 적어 같은 게시물을 섞어 이어 붙인다 — 키는 순번으로 구분한다. */
export function recommendPage(page: number, seed: number) {
  const order = [...DISCOVER_POSTS].sort(
    (a, b) => ((a.id * 7919 + seed + page) % 13) - ((b.id * 7919 + seed + page) % 13),
  );
  return Array.from({ length: 20 }, (_, index) => ({
    key: `${page}-${index}`,
    post: order[index % order.length] as DiscoverPost,
  }));
}
