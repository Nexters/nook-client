import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WhatsNewSheet } from './WhatsNewSheet';

describe('WhatsNewSheet', () => {
  it('시트 뒤(딤) 영역을 눌러도 닫히지 않고, 닫기 버튼으로만 닫힌다', async () => {
    const onOpenChange = vi.fn();
    render(
      <WhatsNewSheet
        open
        onOpenChange={onOpenChange}
        version="1.3.0"
        items={[{ id: 'a', title: '제목', description: '설명', preview: null }]}
      />,
    );
    await screen.findByRole('dialog');
    // Radix 는 열린 직후 한 틱 뒤에 바깥 탭 리스너를 단다.
    await new Promise((resolve) => setTimeout(resolve, 0));

    fireEvent.pointerDown(document.body);
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
