import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RecapPage, RecapStory } from './RecapPage';
import { recapSlides } from './RecapSlides';
import { josa, type MyRecap } from './recapData';
import { MOCK_RECAP } from './recapFixture';

const mocks = vi.hoisted(() => ({ fetchMyRecap: vi.fn(), fetchMyProfile: vi.fn() }));

vi.mock('./api', () => ({ fetchMyRecap: mocks.fetchMyRecap }));
vi.mock('@/features/my/api', () => ({ fetchMyProfile: mocks.fetchMyProfile }));
vi.mock('@/features/auth/session/AuthSessionProvider', () => ({ useIsAuthenticated: () => true }));

const EMPTY_RECAP: MyRecap = {
  year: 2026,
  totals: { places: 0, posts: 0, archives: 0 },
  firstSave: null,
  months: [],
  hoods: [],
  hoodPlaces: [],
  hoodPostImages: [],
  placePhotos: [],
  moods: [],
  savedPosts: [],
  hours: [],
  busiestDay: null,
  nookTopPosts: [],
  nookTopPlace: null,
};

const ids = (recap: MyRecap) => recapSlides(recap, '하루').map((slide) => slide.id);
const current = () => screen.getByRole('region', { name: /\d+ \/ \d+/ });
const next = () => fireEvent.click(screen.getByRole('button', { name: '다음 장' }));

function renderStory(recap = MOCK_RECAP) {
  const onClose = vi.fn();
  return { onClose, ...render(<RecapStory recap={recap} nickname="하루" onClose={onClose} />) };
}

describe('결산 장 구성', () => {
  it('데이터가 모두 있으면 13장이다', () => {
    expect(ids(MOCK_RECAP)).toHaveLength(13);
  });

  it('데이터가 없는 장은 빼고 표지와 마지막 장만 남긴다', () => {
    expect(ids(EMPTY_RECAP)).toEqual(['cover', 'closing']);
  });

  it('누크 전체 집계가 아직 없으면 그 두 장만 빠진다', () => {
    const result = ids({ ...MOCK_RECAP, nookTopPosts: [], nookTopPlace: null });
    expect(result).toHaveLength(11);
    expect(result).not.toContain('nook-top-posts');
    expect(result).not.toContain('nook-top-place');
  });

  it('저장 수가 모두 0인 달·시간 장은 뺀다', () => {
    const result = ids({ ...MOCK_RECAP, months: [['12월', 0]], hours: Array(24).fill(0) });
    expect(result).not.toContain('months');
    expect(result).not.toContain('hours');
  });

  it('받침에 맞는 조사를 고른다', () => {
    expect(josa('카페', '과', '와')).toBe('와');
    expect(josa('감성적인', '과', '와')).toBe('과');
  });
});

describe('결산 스토리', () => {
  afterEach(() => vi.useRealTimers());

  it('오른쪽·왼쪽을 누르면 다음·이전 장으로 간다', () => {
    const { container } = renderStory();
    expect(current()).toHaveAccessibleName('1 / 13');
    next();
    expect(current()).toHaveAccessibleName('2 / 13');
    expect(container.querySelectorAll('.recap-bars .done')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '이전 장' }));
    expect(current()).toHaveAccessibleName('1 / 13');
  });

  it('진행 막대가 다 차면 넘어가고, 마지막 장에서는 멈춘다', () => {
    const { container } = renderStory(EMPTY_RECAP);
    const finishBar = () => {
      const bar = container.querySelector('.recap-bars .now b');
      if (!bar) throw new Error('진행 중인 막대가 없다');
      fireEvent.animationEnd(bar);
    };
    finishBar();
    expect(current()).toHaveAccessibleName('2 / 2');
    finishBar();
    expect(current()).toHaveAccessibleName('2 / 2');
  });

  it('길게 누르면 멈추고, 떼면 넘기지 않고 이어서 재생한다', () => {
    vi.useFakeTimers();
    const { container } = renderStory();
    const button = screen.getByRole('button', { name: '다음 장' });
    fireEvent.pointerDown(button);
    act(() => vi.advanceTimersByTime(300));
    expect(container.querySelector('.recap')).toHaveClass('is-paused');
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    expect(container.querySelector('.recap')).not.toHaveClass('is-paused');
    expect(current()).toHaveAccessibleName('1 / 13');
  });

  it('모든 장을 넘겨 볼 수 있다', () => {
    const { container } = renderStory();
    let text = '';
    for (let i = 1; i < 13; i++) {
      next();
      text += container.textContent;
    }
    expect(current()).toHaveAccessibleName('13 / 13');
    expect(screen.getByText(/함께 모아요/)).toBeInTheDocument();
    expect(text).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('가장 많은 게시물에 나온 곳은 등장한 게시물 수를 함께 보여준다', () => {
    renderStory();
    for (let i = 1; i < 11; i++) next();
    expect(screen.getByText(/게시물 37개에 등장했어요/)).toBeInTheDocument();
  });

  it('게시물이 0건이면 평균 문구를 숨긴다', () => {
    renderStory({ ...EMPTY_RECAP, totals: { places: 3, posts: 0, archives: 1 } });
    next();
    next();
    expect(screen.getByText('만든 아카이브')).toBeInTheDocument();
    expect(screen.queryByText(/평균/)).not.toBeInTheDocument();
  });
});

describe('결산 화면 진입', () => {
  beforeEach(() => {
    mocks.fetchMyRecap.mockReset().mockResolvedValue(MOCK_RECAP);
    mocks.fetchMyProfile.mockReset().mockResolvedValue({ nickname: '누크' });
  });

  function renderPage() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/recap']}>
          <Routes>
            <Route path="/recap" element={<RecapPage />} />
            <Route path="/archive" element={<p>아카이브</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  }

  it('내 닉네임으로 결산을 연다', async () => {
    renderPage();
    expect(await screen.findByLabelText('누크님의 nook 2026 결산')).toBeInTheDocument();
  });

  it('돌아갈 화면이 없으면 닫을 때 아카이브로 간다', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: '결산 닫기' }));
    expect(screen.getByText('아카이브')).toBeInTheDocument();
  });

  it.each([
    ['없으면', () => mocks.fetchMyRecap.mockResolvedValue(null)],
    ['조회에 실패하면', () => mocks.fetchMyRecap.mockRejectedValue(new Error('500'))],
  ])('결산이 %s 아카이브로 보낸다', async (_case, arrange) => {
    arrange();
    renderPage();
    expect(await screen.findByText('아카이브')).toBeInTheDocument();
  });
});

it('사진이 없는 장소는 빈 주소로 부르지 않는다', () => {
  const { container } = renderStory({
    ...EMPTY_RECAP,
    nookTopPlace: { name: '하우스키루', area: '마포구 성미산로', imageUrl: '', postCount: 2 },
  });
  next();
  expect(container.querySelector('.recap-photo img')?.getAttribute('src')).toMatch(/^data:image/);
});
