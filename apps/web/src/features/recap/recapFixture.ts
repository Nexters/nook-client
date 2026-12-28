import type { MyRecap } from './recapData';

const CDN = 'https://d189zvfh4l5cs3.cloudfront.net/post-media/sha256/';
const PSTATIC = 'https://search.pstatic.net/common/?src=';

/** 결산 API(NOOK-477 · NOOK-495)가 나오기 전까지 개발 환경에서 쓰는 예시 값. */
export const MOCK_RECAP: MyRecap = {
  year: 2026,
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
  placePhotos: [
    '/whats-new/view-1.jpg',
    `${CDN}6d/6d651b5f92c0c7d83519c474441cabdd2ab95fc4574439d5528de70ec09f8e0a.jpg`,
    '/whats-new/pangyo-cafe.jpg',
    `${CDN}9f/9f290ee4a97a93454adab62cb9450eafa38f97b08f57a40700e6770dc0dc389a.jpg`,
    `${CDN}56/569232aa48e926a07d25f00e026963621aaeefc0dbe0860ce0879a06bcc9f515.jpg`,
    '/whats-new/view-3.jpg',
    `${CDN}73/73512aa3842c4424a6ae5dc0a25c2b7d89f9f954842289e214c7510877d450db.jpg`,
    `${CDN}0c/0ce49f35a6674b8858e91b015dc06f5ccfeac38a885137e24a839db5b156de1c.jpg`,
  ],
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
    postCount: 37,
    name: '하우스키루',
    area: '마포구 성미산로',
    imageUrl: `${PSTATIC}https%3A%2F%2Fldb-phinf.pstatic.net%2F20250822_10%2F1755831041480iqPh5_JPEG%2FIMG_1794.jpeg`,
  },
};
