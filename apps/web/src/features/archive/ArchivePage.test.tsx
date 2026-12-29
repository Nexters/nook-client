import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BottomMenuVisibilityProvider } from '@/app/bottom-menu-visibility';
import { ArchiveDetailPage } from '@/features/archive/ArchiveDetailPage';
import { ArchiveFormPage } from '@/features/archive/ArchiveFormPage';
import { ArchivePage } from '@/features/archive/ArchivePage';
import type { Archive } from '@/features/archive/types';
import { MOCK_RECAP } from '@/features/recap/recapFixture';
import { onBackGestureChange } from '@/shared/lib/backGesture';
import { runBackInterceptors } from '@/shared/lib/backInterceptors';
import { ToastProvider } from '@/shared/toast';

/**
 * iOS 엣지 스와이프가 하는 일 — 화면을 거치지 않고 히스토리를 한 칸 되돌린다.
 * WKWebView 는 웹에 이벤트를 주지 않고 히스토리를 직접 조작하므로, 라우터 레벨의
 * navigate(-1) 이 그 경로를 그대로 재현한다.
 */
function HistoryBackProbe() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      히스토리 뒤로
    </button>
  );
}

/** 현재 쿼리스트링 프로브 — 진입 파라미터(`?new`)를 지웠는지 본다. */
function SearchParamsProbe() {
  const location = useLocation();
  return <output data-testid="search">{location.search}</output>;
}

/** `/map` 착지 확인용 — 실제 화면 대신 쿼리스트링을 그대로 보여준다. */
function MapRouteProbe() {
  const location = useLocation();
  return <div>지도 화면{location.search}</div>;
}

const ARCHIVES: Archive[] = [
  { id: 1, name: '카페', color: 'yellow', placeCount: 114, accessType: 'OWNED' },
  { id: 2, name: '독립영화관', color: 'blue', placeCount: 3, accessType: 'OWNED' },
  {
    id: 3,
    name: '지우랑 놀러가고 싶은 곳',
    color: 'cement',
    placeCount: 12,
    accessType: 'SHARED',
    owner: { nickname: 'ehoidi' },
    shareToken: 'tok-123',
  },
];

// HTTP 전송이 아니라 화면 ↔ Query ↔ feature API 배선만 검증한다.
const mocks = vi.hoisted(() => ({
  fetchArchives: vi.fn(),
  fetchArchivePosts: vi.fn(),
  fetchArchivePlaces: vi.fn(),
  createArchive: vi.fn(),
  updateArchive: vi.fn(),
  deleteArchive: vi.fn(),
  deleteArchivePosts: vi.fn(),
  issueShareLink: vi.fn(),
  removeSharedArchive: vi.fn(),
  fetchPlaceReminder: vi.fn(),
  updatePlaceReminder: vi.fn(),
  fetchUnlinkedPosts: vi.fn(),
}));
const recapMocks = vi.hoisted(() => ({ fetchMyRecap: vi.fn() }));

vi.mock('@/features/archive/api', () => mocks);
vi.mock('@/features/recap/api', () => recapMocks);

function renderArchiveRoutes(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const wrapper = (children: ReactNode) => (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BottomMenuVisibilityProvider value={{ hidden: false, setHidden: () => {} }}>
          {children}
        </BottomMenuVisibilityProvider>
      </ToastProvider>
    </QueryClientProvider>
  );

  return render(
    wrapper(
      <MemoryRouter initialEntries={[initialPath]}>
        <HistoryBackProbe />
        <SearchParamsProbe />
        <Routes>
          <Route path="/archive" element={<ArchivePage />} />
          <Route path="/archive/:archiveId" element={<ArchiveDetailPage />} />
          <Route path="/archive/:archiveId/edit" element={<ArchiveFormPage mode="edit" />} />
          <Route path="/shared/:token/post/:postId" element={<div>공유 게시물 상세</div>} />
          <Route path="/map" element={<MapRouteProbe />} />
          <Route path="/recap" element={<div>결산 화면</div>} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}

describe('아카이브 화면', () => {
  beforeEach(() => {
    // 보기·정렬 설정(아카이브별 localStorage)이 다음 테스트로 새지 않게 한다.
    localStorage.clear();
    sessionStorage.clear();
    recapMocks.fetchMyRecap.mockReset().mockResolvedValue(null);
    mocks.fetchArchives.mockReset().mockResolvedValue(ARCHIVES);
    mocks.fetchArchivePosts
      .mockReset()
      .mockResolvedValue({ posts: [], nextPage: undefined, totalElements: 0 });
    mocks.fetchArchivePlaces
      .mockReset()
      .mockResolvedValue({ places: [], nextPage: undefined, totalElements: 0 });
    mocks.fetchPlaceReminder
      .mockReset()
      .mockResolvedValue({ enabled: true, showBanner: false, unlinkedPostCount: 0 });
    mocks.updatePlaceReminder.mockReset().mockResolvedValue(null);
    mocks.fetchUnlinkedPosts.mockReset().mockResolvedValue({ posts: [], nextPage: undefined });
    mocks.createArchive.mockReset().mockResolvedValue(undefined);
    mocks.updateArchive.mockReset().mockResolvedValue(undefined);
    mocks.deleteArchive.mockReset().mockResolvedValue(undefined);
    mocks.deleteArchivePosts.mockReset().mockResolvedValue(undefined);
    mocks.issueShareLink.mockReset().mockResolvedValue('tok-123');
    mocks.removeSharedArchive.mockReset().mockResolvedValue(undefined);
  });

  it('목록을 기다리는 동안 카드 자리에 스켈레톤 3장을 깔고, 도착하면 치운다', async () => {
    // 응답을 손으로 풀어 pending 구간을 붙잡는다.
    let resolveArchives: (value: Archive[]) => void = () => {};
    mocks.fetchArchives.mockReturnValue(
      new Promise<Archive[]>((resolve) => {
        resolveArchives = resolve;
      }),
    );

    renderArchiveRoutes('/archive');

    // 예전엔 이 구간에 아무것도 없어서 목록 영역이 통째로 비어 보였다.
    const cards = document.querySelectorAll('[data-slot="archive-card-skeleton"]');
    expect(cards).toHaveLength(3);
    // 빈 상태 문구가 스쳐 지나가서는 안 된다(스켈레톤이 그 역할을 대신한다).
    expect(screen.queryByText('아직 생성한 아카이브가 없어요')).not.toBeInTheDocument();

    resolveArchives(ARCHIVES);

    expect(await screen.findByRole('button', { name: /카페/ })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="archive-card-skeleton"]')).not.toBeInTheDocument();
  });

  it('아카이브 상세는 메타를 기다리는 동안 헤더를 살려둔 채 카드 자리를 뼈대로 채운다', async () => {
    let resolveArchives: (value: Archive[]) => void = () => {};
    mocks.fetchArchives.mockReturnValue(
      new Promise<Archive[]>((resolve) => {
        resolveArchives = resolve;
      }),
    );

    renderArchiveRoutes('/archive/1');

    // 예전엔 이 구간이 헤더째 빈 화면이었다 — 최소한 뒤로가기는 즉시 눌려야 한다.
    expect(screen.getByRole('button', { name: '뒤로 가기' })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();

    resolveArchives(ARCHIVES);

    expect(await screen.findByRole('heading', { name: '카페' })).toBeInTheDocument();
  });

  it('아카이브 상세의 첫 페이지가 오기 전엔 빈 상태 대신 카드 자리를 뼈대로 채운다', async () => {
    let resolvePosts: (value: unknown) => void = () => {};
    mocks.fetchArchivePosts.mockReturnValue(
      new Promise((resolve) => {
        resolvePosts = resolve;
      }),
    );

    renderArchiveRoutes('/archive/1');

    // 아직 오지 않은 것과 없는 것은 다른 화면이어야 한다.
    expect(await screen.findByRole('heading', { name: '카페' })).toBeInTheDocument();
    expect(screen.queryByText('저장한 게시물이 없어요')).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();

    resolvePosts({ posts: [], nextPage: undefined, totalElements: 0 });

    expect(await screen.findByText('저장한 게시물이 없어요')).toBeInTheDocument();
    expect(document.querySelector('[data-slot="skeleton"]')).not.toBeInTheDocument();
  });

  it('목록에서 아카이브를 누르면 상세로 이동한다', async () => {
    renderArchiveRoutes('/archive');

    fireEvent.click(await screen.findByRole('button', { name: /카페/ }));

    expect(screen.getByRole('heading', { name: '카페' })).toBeInTheDocument();
  });

  it('저장한 게시물이 없으면 저장 방법 안내 모달을 띄우고, 닫으면 사라진다', async () => {
    mocks.fetchArchives.mockResolvedValue([
      { id: 1, name: '내 아카이브', color: 'blue', placeCount: 0, accessType: 'OWNED' },
    ]);
    renderArchiveRoutes('/archive');

    const dialog = await screen.findByRole('alertdialog', {
      name: /첫 게시물을 저장해보세요/,
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('저장한 게시물이 있으면 안내 모달을 띄우지 않는다', async () => {
    renderArchiveRoutes('/archive');

    await screen.findByRole('button', { name: /카페/ });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('목록에 없는 아카이브 상세는 못 찾는 화면 대신 목록으로 돌려보낸다', async () => {
    renderArchiveRoutes('/archive/999');

    // 삭제 직후 무효화가 팝업의 navigate 보다 먼저 끝났을 때도 같은 분기를 탄다.
    expect(await screen.findByRole('button', { name: /카페/ })).toBeInTheDocument();
    expect(screen.queryByText('아카이브를 찾을 수 없어요')).not.toBeInTheDocument();
  });

  it('새 아카이브 생성은 이름이 비면 버튼이 비활성화되고, 입력하면 생성 요청을 보낸다', async () => {
    renderArchiveRoutes('/archive');
    fireEvent.click(await screen.findByRole('button', { name: '새 아카이브 만들기' }));

    const submit = screen.getByRole('button', { name: '완료' });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText('아카이브 이름'), { target: { value: '토요일 모임' } });
    expect(submit).toBeEnabled();

    fireEvent.click(submit);
    // mutate 는 두 번째 인자로 mutation context 를 넘기므로 첫 인자만 본다.
    await vi.waitFor(() =>
      expect(mocks.createArchive.mock.calls[0]?.[0]).toEqual({
        name: '토요일 모임',
        color: 'yellow',
        description: '',
      }),
    );
  });

  it('아카이브 편집에서 이름과 색상을 바꿔 저장하면 수정 요청을 보낸다', async () => {
    renderArchiveRoutes('/archive/1/edit');

    const input = await screen.findByDisplayValue('카페');
    fireEvent.change(input, { target: { value: '동네 카페' } });
    fireEvent.click(screen.getByRole('button', { name: 'purple 아카이브 색상' }));
    fireEvent.click(screen.getByRole('button', { name: '완료' }));

    await vi.waitFor(() =>
      expect(mocks.updateArchive.mock.calls[0]?.[0]).toEqual({
        archiveId: 1,
        name: '동네 카페',
        color: 'purple',
        // 비워 둔 소개글은 빈 문자열로 보내야 서버가 지운다(생략은 유지).
        description: '',
      }),
    );
  });

  it('아카이브 상세는 저장된 게시물 목록과 소유자 닉네임을 그린다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, authorHandle: '@abcde', thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 12,
    });
    mocks.fetchArchivePlaces.mockResolvedValue({
      places: [],
      nextPage: undefined,
      totalElements: 114,
    });

    renderArchiveRoutes('/archive/1');

    expect(await screen.findByText('초록뷰 카페')).toBeInTheDocument();
    expect(mocks.fetchArchivePosts.mock.calls[0]?.[0]).toBe(1);
    expect(screen.getByText('by Purr')).toBeInTheDocument();
    // 소유자 닉네임은 아카이브 조회가 아니라 게시물 페이지 응답에서 온다.
    const card = screen.getByRole('button', { name: /초록뷰 카페/ });
    expect(within(card).getByText('@abcde')).toBeInTheDocument();
    expect(within(card).getByText('3 Places')).toBeInTheDocument();
    // 탭 카운트는 각 목록 응답의 totalElements 가 채운다.
    expect(screen.getByRole('tab', { name: /게시물/ })).toHaveTextContent('12');
    expect(screen.getByRole('tab', { name: /장소/ })).toHaveTextContent('114');
  });

  it('아카이브 상세 장소 탭을 누르면 저장된 장소 목록을 그린다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, authorHandle: '@abcde', thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 1,
    });
    mocks.fetchArchivePlaces.mockResolvedValue({
      places: [{ id: '42', name: '을지다락', category: '카페', region: '서울' }],
      nextPage: undefined,
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/1');

    fireEvent.click(await screen.findByRole('tab', { name: /장소/ }));

    expect(await screen.findByText('을지다락')).toBeInTheDocument();
    // 장소 카드는 게시물 카드와 같은 그리드에 놓이는 세로형(PlaceCard) — 지역·업종을 보여준다.
    expect(screen.getByRole('button', { name: /을지다락/ })).toHaveTextContent('을지다락서울카페');
    expect(mocks.fetchArchivePlaces.mock.calls[0]?.[0]).toBe(1);
  });

  it('필터에서 오래된순을 적용하면 전 페이지를 받아 뒤집어 그리고, 아카이브별로 기억한다', async () => {
    const post = (id: number) => ({ id, name: `게시물${id}`, placeCount: 0, thumbnails: [] });
    mocks.fetchArchivePosts.mockImplementation(async (_id: number, page = 0) =>
      page === 0
        ? { posts: [post(4), post(3)], nextPage: 1, totalElements: 4 }
        : { posts: [post(2), post(1)], nextPage: undefined, totalElements: 4 },
    );

    renderArchiveRoutes('/archive/1');

    fireEvent.click(await screen.findByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '아카이브 필터' }));
    fireEvent.click(screen.getByRole('radio', { name: '오래된순' }));
    fireEvent.click(screen.getByRole('radio', { name: '리스트형' }));
    fireEvent.click(screen.getByRole('button', { name: '적용하기' }));

    await screen.findByText('게시물1');
    const names = screen.getAllByText(/^게시물\d$/).map((node) => node.textContent);
    expect(names).toEqual(['게시물1', '게시물2', '게시물3', '게시물4']);
    expect(JSON.parse(localStorage.getItem('nook.archive-view.v1.1') ?? '{}')).toEqual({
      view: 'list',
      sort: 'OLDEST',
    });
    expect(localStorage.getItem('nook.archive-view.v1.2')).toBeNull();
  });

  it('아카이브 상세에 게시물이 없으면 탭 없이 빈 상태를 보여준다', async () => {
    renderArchiveRoutes('/archive/1');

    expect(await screen.findByText('저장한 게시물이 없어요')).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    // 편집·공유 칩도 함께 내린다(시안 263:10971) — 두 액션은 더보기 메뉴에만 남는다.
    expect(screen.queryByRole('button', { name: '아카이브 편집' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /공유/ })).not.toBeInTheDocument();
  });

  it('상세 더보기 메뉴의 아카이브 편집을 누르면 편집 화면으로 이동한다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, authorHandle: '@abcde', thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/1');
    expect(await screen.findByText('초록뷰 카페')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '아카이브 편집' }));

    expect(await screen.findByDisplayValue('카페')).toBeInTheDocument();
  });

  it('더보기 메뉴의 아카이브 공유는 링크를 발급해 공유 시트를 연다', async () => {
    renderArchiveRoutes('/archive/1');

    fireEvent.click(await screen.findByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '아카이브 공유' }));

    // mutate 는 두 번째 인자로 mutation context 를 넘기므로 첫 인자만 본다.
    await vi.waitFor(() => expect(mocks.issueShareLink.mock.calls[0]?.[0]).toBe(1));
    // 시트에 조립된 공유 URL 대신 시안의 프리뷰 카드와 공유 수단이 보인다.
    expect(await screen.findByText('링크 복사')).toBeInTheDocument();
    expect(screen.getByText('더보기')).toBeInTheDocument();
    // 프리뷰 카드 — 아카이브 이름과 개수 요약.
    expect(screen.getByText('114 Places')).toBeInTheDocument();
  });

  it('상세 더보기 메뉴의 아카이브 삭제는 확인 팝업을 거쳐 삭제 요청을 보낸다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, authorHandle: '@abcde', thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/1');
    expect(await screen.findByText('초록뷰 카페')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '아카이브 삭제' }));
    expect(screen.getByText('아카이브를 삭제하시겠어요?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '삭제하기' }));
    await vi.waitFor(() => expect(mocks.deleteArchive.mock.calls[0]?.[0]).toBe(1));
    // 목록으로 돌아간 뒤에도 무엇을 지웠는지 이름으로 알려준다.
    expect(await screen.findByText('"카페" 아카이브가 삭제 됐어요.')).toBeInTheDocument();
  });

  it('선택 삭제는 고른 게시물을 확인 팝업을 거쳐 일괄 삭제 요청으로 보낸다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, thumbnails: [] },
        { id: 8, name: '을지로 카페', placeCount: 2, thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 2,
    });

    renderArchiveRoutes('/archive/1');
    expect(await screen.findByText('초록뷰 카페')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '선택 삭제' }));

    // 아무것도 고르지 않은 동안은 삭제 버튼이 비활성이다.
    expect(screen.getByRole('button', { name: '삭제하기' })).toBeDisabled();

    // 선택 모드에서 카드 탭은 상세 이동이 아니라 선택 토글이다.
    fireEvent.click(screen.getByRole('button', { name: /초록뷰 카페/ }));
    fireEvent.click(screen.getByRole('button', { name: /을지로 카페/ }));

    fireEvent.click(screen.getByRole('button', { name: '2개 삭제하기' }));
    expect(screen.getByText('2개 게시물을 삭제하시겠어요?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '삭제하기' }));
    await vi.waitFor(() => expect(mocks.deleteArchivePosts.mock.calls[0]?.[0]).toEqual([7, 8]));
  });

  it('장소 탭에서는 선택 삭제 메뉴가 없다 — 장소는 여기서 지울 수 없다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [{ id: 7, name: '초록뷰 카페', placeCount: 3, thumbnails: [] }],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 1,
    });
    mocks.fetchArchivePlaces.mockResolvedValue({
      places: [{ id: '42', name: '을지다락', category: '카페', region: '서울' }],
      nextPage: undefined,
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/1');

    // 게시물 탭에서는 있다.
    fireEvent.click(await screen.findByRole('button', { name: '더보기' }));
    expect(screen.getByRole('menuitem', { name: '선택 삭제' })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });

    fireEvent.click(screen.getByRole('tab', { name: /장소/ }));
    expect(await screen.findByText('을지다락')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '더보기' }));
    expect(screen.queryByRole('menuitem', { name: '선택 삭제' })).not.toBeInTheDocument();
    // 아카이브 편집·삭제는 그대로 있다.
    expect(screen.getByRole('menuitem', { name: '아카이브 삭제' })).toBeInTheDocument();
  });

  it('선택 모드에서 장소 탭으로 넘어가면 선택 모드가 끝난다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [{ id: 7, name: '초록뷰 카페', placeCount: 3, thumbnails: [] }],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/1');
    expect(await screen.findByText('초록뷰 카페')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '선택 삭제' }));
    expect(screen.getByRole('button', { name: '삭제하기' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /장소/ }));

    expect(screen.queryByRole('button', { name: '삭제하기' })).not.toBeInTheDocument();
  });

  it('선택 삭제 모드에서 뒤로가기는 페이지를 떠나지 않고 모드만 종료한다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, authorHandle: '@abcde', thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/1');
    expect(await screen.findByText('초록뷰 카페')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '선택 삭제' }));
    expect(screen.getByRole('button', { name: '삭제하기' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '뒤로 가기' }));

    expect(screen.queryByRole('button', { name: '삭제하기' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '카페' })).toBeInTheDocument();
    expect(mocks.deleteArchivePosts).not.toHaveBeenCalled();
  });

  it('선택 삭제 모드에서 히스토리 뒤로(iOS 엣지 스와이프)면 모드만 종료되고 선택도 비워진다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, authorHandle: '@abcde', thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'Purr',
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/1');
    expect(await screen.findByText('초록뷰 카페')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '선택 삭제' }));
    fireEvent.click(screen.getByRole('button', { name: /초록뷰 카페/ }));
    expect(screen.getByRole('button', { name: '1개 삭제하기' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '히스토리 뒤로' }));

    // 모드만 접힌다 — 승격 전에는 여기서 아카이브 상세를 떠났다.
    expect(screen.queryByRole('button', { name: /삭제하기/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '카페' })).toBeInTheDocument();

    // 다시 들어가도 지난 선택은 남아 있지 않다.
    fireEvent.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '선택 삭제' }));
    expect(screen.getByRole('button', { name: '삭제하기' })).toBeInTheDocument();
  });

  it('아카이브 편집은 기존 이름을 채우고 삭제 확인 후 삭제 요청을 보낸다', async () => {
    renderArchiveRoutes('/archive/1/edit');

    expect(await screen.findByDisplayValue('카페')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '아카이브 삭제' }));
    expect(screen.getByText('아카이브를 삭제하시겠어요?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '삭제하기' }));
    await vi.waitFor(() => expect(mocks.deleteArchive.mock.calls[0]?.[0]).toBe(1));
    expect(await screen.findByText('"카페" 아카이브가 삭제 됐어요.')).toBeInTheDocument();
  });

  it('공유받은 아카이브 카드는 색 칩 대신 프로필 이미지를 놓고 소유자 닉네임을 보여준다', async () => {
    const { container } = renderArchiveRoutes('/archive');

    expect(await screen.findByText('ehoidi')).toBeInTheDocument();
    // 목록의 공유 아카이브는 하나뿐이고, 내 아카이브(OWNED)는 색 칩을 그대로 쓴다.
    const avatars = container.querySelectorAll('[data-slot="avatar"]');
    expect(avatars).toHaveLength(1);
    // 이 소유자에겐 profileImageUrl 이 없어 Avatar 의 기본(엠티) 이미지가 들어간다.
    expect(avatars[0]?.querySelector('img')).toHaveAttribute('src');
  });

  it('공유받은 아카이브 소유자에게 프로필 이미지가 있으면 그 이미지를 쓴다', async () => {
    mocks.fetchArchives.mockResolvedValue(
      ARCHIVES.map((archive) =>
        archive.accessType === 'SHARED'
          ? { ...archive, owner: { nickname: 'ehoidi', profileImageUrl: 'https://img/me.png' } }
          : archive,
      ),
    );

    const { container } = renderArchiveRoutes('/archive');

    expect(await screen.findByText('ehoidi')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="avatar"] img')).toHaveAttribute(
      'src',
      'https://img/me.png',
    );
  });

  it('공유받은 아카이브 상세의 게시물 카드는 공유 게시물 상세로 이동한다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, authorHandle: '@abcde', thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'ehoidi',
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/3');
    fireEvent.click(await screen.findByRole('button', { name: /초록뷰 카페/ }));

    expect(await screen.findByText('공유 게시물 상세')).toBeInTheDocument();
  });

  it('공유받은 아카이브 상세의 처리 중·실패 게시물 카드는 탭해도 이동하지 않는다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        {
          id: 7,
          name: '',
          placeCount: 0,
          thumbnails: [],
          processingState: 'failed',
        },
      ],
      nextPage: undefined,
      ownerNickname: 'ehoidi',
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/3');
    // 처리 실패 카드는 onClick 이 없어 button 이 아니라 div 로 렌더된다 — 탭할 버튼 자체가 없다.
    expect(await screen.findByText('불러오지 못했어요.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /불러오지 못했어요/ })).not.toBeInTheDocument();
  });

  it('공유받은 아카이브 상세의 장소 카드도 지도의 장소 상세로 이동한다', async () => {
    mocks.fetchArchivePosts.mockResolvedValue({
      posts: [
        { id: 7, name: '초록뷰 카페', placeCount: 3, authorHandle: '@abcde', thumbnails: [] },
      ],
      nextPage: undefined,
      ownerNickname: 'ehoidi',
      totalElements: 1,
    });
    mocks.fetchArchivePlaces.mockResolvedValue({
      places: [{ id: '42', name: '을지다락', category: '카페', region: '서울' }],
      nextPage: undefined,
      totalElements: 1,
    });

    renderArchiveRoutes('/archive/3');
    fireEvent.click(await screen.findByRole('tab', { name: /장소/ }));
    fireEvent.click(await screen.findByText('을지다락'));

    // 구독 아카이브의 장소는 내 상세 API 로 404 라, 공개 API 우회용 토큰이 함께 실린다.
    expect(await screen.findByText('지도 화면?placeId=42&shareToken=tok-123')).toBeInTheDocument();
  });

  it('공유받은 아카이브 상세 메뉴는 제거만 제공하고, 제거하면 구독 해제를 호출한다', async () => {
    renderArchiveRoutes('/archive/3');

    fireEvent.click(await screen.findByRole('button', { name: '더보기' }));
    expect(screen.queryByRole('menuitem', { name: '아카이브 편집' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('menuitem', { name: '내 목록에서 제거' }));
    fireEvent.click(screen.getByRole('button', { name: '제거하기' }));

    // mutate 는 두 번째 인자로 mutation context 를 넘기므로 첫 인자만 본다.
    await vi.waitFor(() => expect(mocks.removeSharedArchive.mock.calls[0]?.[0]).toBe(3));
  });

  /**
   * 생성 화면은 아래에서 올라오는 시트라, 나가는 길도 아래로 내려가는 전환 하나로 모은다
   * (시안 273:10642 — 좌상단 뒤로가기 대신 우상단 닫기). 옆으로 밀려 나가는 iOS 좌측
   * 스와이프는 축이 어긋나 허용하지 않는다.
   */
  describe('새 아카이브 생성 화면 나가기', () => {
    /** 지금 이 화면이 iOS 좌측 스와이프를 허용하는지 — 셸에 알리는 그 값 그대로다. */
    function listenBackGesture() {
      const calls: boolean[] = [];
      onBackGestureChange((enabled) => calls.push(enabled));
      return calls;
    }

    /** 목록의 + 로 들어간다 — 실제 진입 경로이자, 되감을 히스토리를 만드는 유일한 길이다. */
    async function openCreateFromList() {
      renderArchiveRoutes('/archive');
      fireEvent.click(await screen.findByRole('button', { name: '새 아카이브 만들기' }));
      return screen.findByRole('button', { name: '완료' });
    }

    /** 생성 오버레이. 사라졌으면 null 이다 — 목록의 main 과 섞이지 않게 data-slot 으로 잡는다. */
    const createForm = () => document.querySelector('[data-slot="archive-form"]');
    const archiveList = () => screen.getByRole('button', { name: /카페/ });

    it('좌상단 닫기는 내려가는 전환이라 좌측 스와이프를 허용하지 않는다', async () => {
      const gesture = listenBackGesture();
      await openCreateFromList();

      expect(screen.getByRole('button', { name: '닫기' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '뒤로 가기' })).not.toBeInTheDocument();
      // 허용 판정은 공용 뒤로가기 버튼의 존재가 곧 규칙이다 — 버튼이 없으니 꺼져 있다.
      await vi.waitFor(() => expect(gesture.at(-1)).toBe(false));
    });

    it('탭바·로고 헤더 위로 덮는다 — 셸 안에 두면 그것들에 가려진다', async () => {
      await openCreateFromList();

      // 셸은 스택 컨텍스트라, body 로 포탈된 그것들 위로 가려면 이 화면도 body 에 있어야 한다.
      expect(createForm()?.parentElement).toBe(document.body);
      expect(createForm()).toHaveClass('z-[70]');
    });

    it('닫기를 누르면 목록 위에서 아래로 내려간 다음 사라진다', async () => {
      await openCreateFromList();

      fireEvent.click(screen.getByRole('button', { name: '닫기' }));

      // 내려가는 동안에도 뒤에는 목록이 그대로 있다 — 라우트였을 땐 이 자리가 빈 배경이었다.
      expect(createForm()).toHaveClass('translate-y-full');
      expect(archiveList()).toBeInTheDocument();
      await vi.waitFor(() => expect(createForm()).toBeNull());
    });

    it('Android 하드웨어 백도 같은 전환을 태운다', async () => {
      await openCreateFromList();
      await vi.waitFor(() => expect(createForm()).toHaveClass('translate-y-0'));

      // 인터셉터가 받았으면 true — 히스토리 뒤로가기로 곧장 빠지지 않는다.
      act(() => {
        expect(runBackInterceptors()).toBe(true);
      });

      expect(createForm()).toHaveClass('translate-y-full');
      await vi.waitFor(() => expect(createForm()).toBeNull());
      expect(archiveList()).toBeInTheDocument();
    });

    it('생성이 끝나도 같은 전환으로 닫힌다', async () => {
      await openCreateFromList();

      fireEvent.change(screen.getByLabelText('아카이브 이름'), {
        target: { value: '토요일 모임' },
      });
      fireEvent.click(screen.getByRole('button', { name: '완료' }));

      await vi.waitFor(() => expect(createForm()).toHaveClass('translate-y-full'));
      await vi.waitFor(() => expect(createForm()).toBeNull());
      expect(archiveList()).toBeInTheDocument();
    });

    it('목록 밖에서 `?new` 로 들어오면 목록 위에 열고 파라미터는 지운다 — 저장 시트 경로다', async () => {
      renderArchiveRoutes('/archive?new=1');

      expect(await screen.findByRole('button', { name: '완료' })).toBeInTheDocument();
      // 오버레이가 목록보다 먼저 뜬다(목록은 응답을 기다린다) — 뒤에 목록이 채워지는 것까지 본다.
      expect(await screen.findByRole('button', { name: /카페/ })).toBeInTheDocument();
      // 남겨두면 새로고침·뒤로가기로 다시 열린다.
      await vi.waitFor(() => expect(screen.getByTestId('search').textContent).toBe(''));
    });

    it('편집 화면은 그대로 좌상단 뒤로가기를 쓴다 — 옆에서 열리는 화면이다', async () => {
      renderArchiveRoutes('/archive/1/edit');

      expect(await screen.findByDisplayValue('카페')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '뒤로 가기' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '닫기' })).not.toBeInTheDocument();
    });
  });
  describe('장소 미연결 배너(NOOK-419)', () => {
    const banner = () => screen.queryByRole('region', { name: '장소 미연결 게시물 안내' });

    beforeEach(() => {
      mocks.fetchPlaceReminder.mockResolvedValue({
        enabled: true,
        showBanner: true,
        unlinkedPostCount: 5,
      });
    });

    it('대상이 있으면 개수와 함께 보인다', async () => {
      renderArchiveRoutes('/archive');
      expect(await screen.findByText('5개')).toBeInTheDocument();
      expect(banner()).toBeInTheDocument();
    });

    it('설정이 꺼져 있으면(showBanner false) 보이지 않는다', async () => {
      mocks.fetchPlaceReminder.mockResolvedValue({
        enabled: false,
        showBanner: false,
        unlinkedPostCount: 5,
      });
      renderArchiveRoutes('/archive');
      await screen.findByRole('button', { name: /카페/ });
      expect(banner()).toBeNull();
    });

    it('X 는 토스트 없이 닫고, 24시간 동안은 다시 들어와도 숨긴다', async () => {
      const first = renderArchiveRoutes('/archive');
      await screen.findByText('5개');
      fireEvent.click(screen.getByRole('button', { name: '미연결 게시물 안내 닫기' }));

      expect(banner()).toBeNull();
      expect(screen.queryByText(/설정에서/)).toBeNull();
      expect(mocks.updatePlaceReminder).not.toHaveBeenCalled();

      first.unmount();
      renderArchiveRoutes('/archive');
      await screen.findByRole('button', { name: /카페/ });
      await vi.waitFor(() => expect(mocks.fetchPlaceReminder).toHaveBeenCalledTimes(2));
      expect(banner()).toBeNull();
    });

    it('24시간이 지나면 다음 진입에 다시 보인다', async () => {
      localStorage.setItem('nook.placeReminder.hiddenUntil', String(Date.now() - 1));
      renderArchiveRoutes('/archive');
      expect(await screen.findByText('5개')).toBeInTheDocument();
      expect(banner()).toBeInTheDocument();
    });

    it('다시 보지 않음은 설정을 끄고 안내 토스트를 띄우며, 취소하면 다시 켠다', async () => {
      renderArchiveRoutes('/archive');
      await screen.findByText('5개');
      fireEvent.click(screen.getByRole('button', { name: '다시 보지 않음' }));

      await vi.waitFor(() => expect(mocks.updatePlaceReminder.mock.calls[0]?.[0]).toBe(false));
      expect(
        await screen.findByText('마이페이지> 설정에서 다시 킬 수 있어요.'),
      ).toBeInTheDocument();
      expect(banner()).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: '취소' }));
      await vi.waitFor(() => expect(mocks.updatePlaceReminder.mock.calls[1]?.[0]).toBe(true));
      expect(
        await screen.findByRole('region', { name: '장소 미연결 게시물 안내' }),
      ).toBeInTheDocument();
    });
  });

  describe('연말 결산 배너(NOOK-480)', () => {
    const recapBanner = () => screen.queryByRole('region', { name: '2026 결산 안내' });
    const reminder = () => screen.queryByRole('region', { name: '장소 미연결 게시물 안내' });

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00+09:00') });
      recapMocks.fetchMyRecap.mockResolvedValue(MOCK_RECAP);
      mocks.fetchPlaceReminder.mockResolvedValue({
        enabled: true,
        showBanner: true,
        unlinkedPostCount: 5,
      });
    });
    afterEach(() => vi.useRealTimers());

    it('누르면 결산 화면으로 간다', async () => {
      renderArchiveRoutes('/archive');
      expect(await screen.findByText('올해 저장한 장소 128곳 돌아보기')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: '결산 보러가기' }));
      expect(screen.getByText('결산 화면')).toBeInTheDocument();
    });

    it('떠 있는 동안 장소 미연결 배너를 접어 두고, 닫으면 이어서 연다', async () => {
      renderArchiveRoutes('/archive');
      await screen.findByText('5개');
      expect(recapBanner()).toBeInTheDocument();
      expect(reminder()).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: '결산 안내 닫기' }));
      expect(recapBanner()).toBeNull();
      expect(reminder()).toBeInTheDocument();
    });

    it('닫으면 앱을 쓰는 동안 숨기고, 앱을 다시 켜면 다시 뜬다', async () => {
      const first = renderArchiveRoutes('/archive');
      fireEvent.click(await screen.findByRole('button', { name: '결산 안내 닫기' }));
      first.unmount();

      const second = renderArchiveRoutes('/archive');
      expect(await screen.findByText('올해 저장한 장소 128곳 돌아보기')).toBeInTheDocument();
      expect(recapBanner()).toBeNull();
      second.unmount();

      // 앱을 다시 켜면 sessionStorage 는 비고 localStorage 는 남는다.
      sessionStorage.clear();
      renderArchiveRoutes('/archive');
      await vi.waitFor(() => expect(recapBanner()).toBeInTheDocument());
    });

    it.each(['2026-12-28T00:00:00+09:00', '2027-01-31T23:59:59+09:00'])(
      '노출 기간의 처음과 끝(%s)에는 뜬다',
      async (now) => {
        vi.setSystemTime(new Date(now));
        renderArchiveRoutes('/archive');
        await vi.waitFor(() => expect(recapBanner()).toBeInTheDocument());
      },
    );

    it.each(['2026-12-27T23:59:59+09:00', '2027-02-01T00:00:00+09:00'])(
      '노출 기간 밖(%s)이면 장소 미연결 배너만 뜬다',
      async (now) => {
        vi.setSystemTime(new Date(now));
        renderArchiveRoutes('/archive');
        await vi.waitFor(() => expect(reminder()).toBeInTheDocument());
        expect(recapBanner()).toBeNull();
      },
    );

    it('담은 장소가 5곳이면 뜬다', async () => {
      recapMocks.fetchMyRecap.mockResolvedValue({
        ...MOCK_RECAP,
        totals: { places: 5, posts: 2, archives: 1 },
      });
      renderArchiveRoutes('/archive');
      await vi.waitFor(() => expect(recapBanner()).toBeInTheDocument());
    });

    it('담은 장소가 5곳보다 적으면 장소 미연결 배너만 뜬다', async () => {
      recapMocks.fetchMyRecap.mockResolvedValue({
        ...MOCK_RECAP,
        totals: { places: 4, posts: 2, archives: 1 },
      });
      renderArchiveRoutes('/archive');
      await vi.waitFor(() => expect(reminder()).toBeInTheDocument());
      expect(recapBanner()).toBeNull();
    });

    it('결산 조회에 실패해도 장소 미연결 배너는 뜬다', async () => {
      recapMocks.fetchMyRecap.mockRejectedValue(new Error('500'));
      renderArchiveRoutes('/archive');
      await vi.waitFor(() => expect(reminder()).toBeInTheDocument());
      expect(recapBanner()).toBeNull();
    });
  });
});
