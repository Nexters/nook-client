import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GlobalRecap, PersonalRecap } from '@/shared/api';
import { fetchMyRecap, shortArea } from '.';

const mocks = vi.hoisted(() => ({ me: vi.fn(), global: vi.fn() }));
vi.mock('@/shared/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api')>()),
  me: mocks.me,
  global: mocks.global,
}));

const MINE: PersonalRecap = {
  year: 2026,
  nickname: '하루',
  totals: { places: 7, posts: 3, archives: 2 },
  firstSave: {
    name: '파우세',
    area: '서울 종로구 필운대로 5 1층',
    imageUrl: '',
    savedOn: '8월 21일',
    moods: ['HANOK', 'NOT_A_TAG'],
  },
  months: [
    ['8월', 3],
    ['9월', 4],
  ],
  hours: Array.from({ length: 24 }, () => 0),
  busiestDay: { date: '9월 2일', places: 4 },
  hoods: [['종로구', 5]],
  hoodPlaces: [{ name: '파우세', area: '서울 종로구 필운대로 5 1층', imageUrl: '' }],
  hoodPostImages: [],
  moods: [
    ['HANOK', 3],
    ['NOT_A_TAG', 2],
    ['CAFE', 1],
  ],
  savedPosts: [{ title: '', savedOn: '9월 2일', imageUrl: '' }],
  placePhotos: [],
};
const NOOK: GlobalRecap = {
  nookTopPosts: [{ title: '정동길 산책', area: '중구 정동', imageUrl: 'a.jpg' }],
  nookTopPlace: {
    name: '하우스키루',
    area: '서울 마포구 성미산로 1',
    imageUrl: 'b.jpg',
    postCount: 9,
  },
};
const ok = (success: unknown) => ({ resultType: 'SUCCESS', success, error: null });

describe('fetchMyRecap', () => {
  beforeEach(() => {
    mocks.me.mockReset().mockResolvedValue(ok(MINE));
    mocks.global.mockReset().mockResolvedValue(ok(NOOK));
  });

  it('개인 결산과 누크 전체 집계를 합친다', async () => {
    const recap = await fetchMyRecap();
    expect(recap.totals).toEqual({ places: 7, posts: 3, archives: 2 });
    expect(recap.months).toEqual(MINE.months);
    expect(recap.firstSave).toMatchObject({ area: '종로구 필운대로', savedOn: '8월 21일' });
    expect(recap.hoodPlaces[0]?.area).toBe('종로구 필운대로');
    expect(recap.nookTopPosts).toHaveLength(1);
    expect(recap.nookTopPlace).toMatchObject({ area: '마포구 성미산로', postCount: 9 });
  });

  it('이름을 모르는 태그는 빼고, 제목이 없는 게시물은 대신할 이름을 붙인다', async () => {
    const recap = await fetchMyRecap();
    expect(recap.firstSave?.moods).toEqual(['HANOK']);
    expect(recap.moods).toEqual([
      ['HANOK', 3],
      ['CAFE', 1],
    ]);
    expect(recap.savedPosts[0]?.title).toBe('제목 없는 게시물');
  });

  it('저장 기록이 없어 빠진 값은 null 로 채운다', async () => {
    const { firstSave: _first, busiestDay: _busy, ...empty } = MINE;
    mocks.me.mockResolvedValue(ok(empty));
    mocks.global.mockResolvedValue(ok({ nookTopPosts: [] }));
    const recap = await fetchMyRecap();
    expect(recap).toMatchObject({ firstSave: null, busiestDay: null, nookTopPlace: null });
  });

  it('누크 전체 집계만 실패하면 개인 결산은 보여준다', async () => {
    mocks.global.mockRejectedValue(new Error('500'));
    const recap = await fetchMyRecap();
    expect(recap.totals.places).toBe(7);
    expect(recap.nookTopPosts).toEqual([]);
    expect(recap.nookTopPlace).toBeNull();
  });

  it('개인 결산이 실패하면 전체가 실패한다', async () => {
    mocks.me.mockRejectedValue(new Error('500'));
    await expect(fetchMyRecap()).rejects.toThrow('500');
  });
});

describe('shortArea', () => {
  it.each([
    ['서울 마포구 월드컵로 12', '마포구 월드컵로'],
    ['경기 성남시 분당구 판교역로 1', '분당구 판교역로'],
    ['서울 성동구 서울숲 4길 12', '성동구 서울숲 4길'],
    ['경기 용인시 은이로 72', '용인시 은이로'],
    ['서울 강남구', '강남구'],
    ['1-2-3 Shibuya, Tokyo', '1-2-3 Shibuya, Tokyo'],
    ['', ''],
  ])('%s → %s', (address, expected) => {
    expect(shortArea(address)).toBe(expected);
  });
});
