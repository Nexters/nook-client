import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { PrototypeWhatsNew } from './PrototypeWhatsNew';

vi.mock('@/shared/config/env', () => ({ env: { localPrototype: true } }));
vi.mock('@/features/whats-new/WhatsNewSheet', () => ({
  WHATS_NEW_RELEASES: [
    { version: '1.2.9', items: [] },
    { version: '1.4.0', items: [] },
  ],
  WhatsNewSheet: ({
    open,
    onOpenChange,
    version,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    version: string;
  }) =>
    open ? (
      <button
        type="button"
        aria-label="업데이트 닫기"
        data-version={version}
        onClick={() => onOpenChange(false)}
      >
        {version}
      </button>
    ) : null,
}));
afterEach(() => localStorage.removeItem('nook.prototype.whats-new.seen'));
function setup(path = '/map') {
  function Location() {
    return <output>{useLocation().search}</output>;
  }
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PrototypeWhatsNew />
      <Location />
    </MemoryRouter>,
  );
}
it('opens a new version on map entry and remembers dismissing it', () => {
  const first = setup();
  expect(screen.getByRole('button', { name: '업데이트 닫기' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '업데이트 닫기' }));
  expect(screen.queryByRole('button')).toBeNull();
  expect(localStorage.getItem('nook.prototype.whats-new.seen')).toBe('1.2.9');
  first.unmount();
  setup();
  expect(screen.queryByRole('button')).toBeNull();
});
it('allows the QA link to replay an already seen version and removes only its parameter', () => {
  localStorage.setItem('nook.prototype.whats-new.seen', '1.2.9');
  setup('/archive?whatsNew=1&reminder=12');
  expect(screen.getByRole('button', { name: '업데이트 닫기' })).toHaveTextContent('1.2.9');
  fireEvent.click(screen.getByRole('button', { name: '업데이트 닫기' }));
  expect(screen.getByRole('status')).toHaveTextContent('?reminder=12');
  expect(screen.queryByRole('button')).toBeNull();
});
it('opens an earlier version when the QA link names it', () => {
  localStorage.setItem('nook.prototype.whats-new.seen', '1.2.9');
  setup('/archive?whatsNew=1.4.0');
  expect(screen.getByRole('button', { name: '업데이트 닫기' })).toHaveTextContent('1.4.0');
});
