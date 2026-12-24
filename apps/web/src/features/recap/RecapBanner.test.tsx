import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test } from 'vitest';
import { RECAP_BANNER_DISMISSED_KEY, RecapBanner } from './RecapBanner';
import { MOCK_RECAP } from './recapData';

function renderBanner() {
  return render(
    <MemoryRouter initialEntries={['/archive']}>
      <Routes>
        <Route path="/archive" element={<RecapBanner />} />
        <Route path="/recap" element={<p>결산 화면</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  sessionStorage.clear();
});

test('opens the recap story when the banner is pressed', () => {
  renderBanner();
  fireEvent.click(screen.getByRole('button', { name: '결산 보러가기' }));
  expect(screen.getByText('결산 화면')).toBeInTheDocument();
});

test('closing hides the banner only for this session', () => {
  renderBanner();
  fireEvent.click(screen.getByRole('button', { name: '결산 안내 닫기' }));
  expect(sessionStorage.getItem(RECAP_BANNER_DISMISSED_KEY)).toBe(String(MOCK_RECAP.year));
  expect(
    screen.getByLabelText(`${MOCK_RECAP.year} 결산 안내`).closest('[data-visible]'),
  ).toHaveAttribute('data-visible', 'false');
});

test('stays hidden after being closed in this session', () => {
  sessionStorage.setItem(RECAP_BANNER_DISMISSED_KEY, String(MOCK_RECAP.year));
  renderBanner();
  expect(
    screen.getByLabelText(`${MOCK_RECAP.year} 결산 안내`).closest('[data-visible]'),
  ).toHaveAttribute('data-visible', 'false');
});
