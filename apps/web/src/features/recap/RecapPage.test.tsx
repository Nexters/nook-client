import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RecapPage } from './RecapPage';
import { RECAP_SLIDES } from './RecapSlides';
import { MOCK_RECAP } from './recapData';

function setup() {
  return render(
    <MemoryRouter initialEntries={['/my', '/recap']} initialIndex={1}>
      <Routes>
        <Route path="/recap" element={<RecapPage />} />
        <Route path="/my" element={<p>마이페이지</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const current = () => screen.getByRole('region', { name: /\d+ \/ \d+/ });

describe('RecapPage', () => {
  it('첫 장(표지)부터 진행 막대 한 칸씩 그린다', () => {
    const { container } = setup();
    expect(current()).toHaveAccessibleName(`1 / ${RECAP_SLIDES.length}`);
    expect(container.querySelectorAll('.recap-bars i')).toHaveLength(RECAP_SLIDES.length);
    expect(container.querySelector('.recap-bars .now')).not.toBeNull();
    expect(screen.getByText(`${MOCK_RECAP.nickname}님의`)).toBeInTheDocument();
  });

  it('오른쪽을 누르면 다음 장, 왼쪽을 누르면 이전 장으로 간다', () => {
    const { container } = setup();
    fireEvent.click(screen.getByRole('button', { name: '다음 장' }));
    expect(current()).toHaveAccessibleName(`2 / ${RECAP_SLIDES.length}`);
    expect(container.querySelectorAll('.recap-bars .done')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '이전 장' }));
    expect(current()).toHaveAccessibleName(`1 / ${RECAP_SLIDES.length}`);
  });

  it('진행 막대가 다 차면 다음 장으로 넘어간다', () => {
    const { container } = setup();
    const bar = container.querySelector('.recap-bars .now b');
    if (!bar) throw new Error('진행 중인 막대가 없다');
    fireEvent.animationEnd(bar);
    expect(current()).toHaveAccessibleName(`2 / ${RECAP_SLIDES.length}`);
  });

  it('닫기를 누르면 들어온 화면으로 돌아간다', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: '결산 닫기' }));
    expect(screen.getByText('마이페이지')).toBeInTheDocument();
  });

  it('모든 장이 예시 데이터로 오류 없이 그려진다', () => {
    setup();
    for (let i = 1; i < RECAP_SLIDES.length; i++)
      fireEvent.click(screen.getByRole('button', { name: '다음 장' }));
    expect(current()).toHaveAccessibleName(`${RECAP_SLIDES.length} / ${RECAP_SLIDES.length}`);
    expect(screen.getByText(/곳을 담았어요/)).toBeInTheDocument();
  });
});
