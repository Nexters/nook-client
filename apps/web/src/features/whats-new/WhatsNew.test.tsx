import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RELEASE_NOTE, WHATS_NEW_SEEN_KEY, WhatsNewHost } from './WhatsNew';

const auth = vi.hoisted(() => ({
  authenticated: true,
  hasSaveHistory: true as boolean | undefined,
}));
vi.mock('@/features/auth/session/AuthSessionProvider', () => ({
  useIsAuthenticated: () => auth.authenticated,
}));
vi.mock('@/features/archive/api/queries', () => ({
  useHasSaveHistory: () => auth.hasSaveHistory,
}));
vi.mock('./WhatsNewSheet', () => ({
  WhatsNewSheet: ({ onOpenChange }: { onOpenChange: (open: boolean) => void }) => (
    <button type="button" onClick={() => onOpenChange(false)}>
      업데이트 닫기
    </button>
  ),
}));

function setup(path = '/map') {
  function Location() {
    return <output>{useLocation().search}</output>;
  }
  return render(
    <MemoryRouter initialEntries={[path]}>
      <WhatsNewHost />
      <Location />
    </MemoryRouter>,
  );
}

describe('릴리즈 노트(NOOK-444)', () => {
  afterEach(() => {
    localStorage.clear();
    auth.authenticated = true;
    auth.hasSaveHistory = true;
  });

  it('새 버전은 한 번 띄우고, 닫으면 그 버전을 기억해 다시 띄우지 않는다', () => {
    const first = setup();
    fireEvent.click(screen.getByRole('button', { name: '업데이트 닫기' }));
    expect(screen.queryByRole('button')).toBeNull();
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe(RELEASE_NOTE.version);
    first.unmount();

    setup();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('?whatsNew=1 이면 이미 본 버전도 다시 열고, 닫을 때 그 파라미터만 지운다', () => {
    localStorage.setItem(WHATS_NEW_SEEN_KEY, RELEASE_NOTE.version);
    setup('/archive?whatsNew=1&tab=places');
    fireEvent.click(screen.getByRole('button', { name: '업데이트 닫기' }));
    expect(screen.getByRole('status')).toHaveTextContent('?tab=places');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('아직 저장한 게 없는 새 사용자에겐 띄우지 않고 본 것으로 둔다 — 첫 저장 안내와 겹치지 않게', () => {
    auth.hasSaveHistory = false;
    setup();
    expect(screen.queryByRole('button')).toBeNull();
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBe(RELEASE_NOTE.version);
  });

  it('저장 이력을 아직 모르면 기다린다', () => {
    auth.hasSaveHistory = undefined;
    setup();
    expect(screen.queryByRole('button')).toBeNull();
    expect(localStorage.getItem(WHATS_NEW_SEEN_KEY)).toBeNull();
  });

  it('로그인하지 않았으면 띄우지 않는다', () => {
    auth.authenticated = false;
    setup();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
