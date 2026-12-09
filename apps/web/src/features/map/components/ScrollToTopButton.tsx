import { Icon20ArrowUp } from '@/shared/icons/NookIcons';
import { FloatingButton } from '@/shared/ui';

/** 이만큼 넘게 내려야 "스크롤했다"로 본다. */
export const SCROLL_TOP_THRESHOLD = 4;
/**
 * 바닥까지 이 거리 안이면 "맨 아래에 도착"으로 본다. scrollHeight·clientHeight 는 소수점
 * 레이아웃에서 1px 안쪽으로 어긋나 정확히 같아지지 않는 경우가 있어 여유를 둔다.
 */
const SCROLL_AT_BOTTOM_THRESHOLD = 8;
/**
 * 장소 상세의 스크롤 끝 여백 — "위로가기"(바닥 2.5rem + 48px)가 목록 맨 아래에 닿는 순간
 * 뜨므로, 마지막 콘텐츠가 그 위로 1rem 떨어져 끝나도록 버튼 몫만큼 비운다(NOOK-320).
 */
export const SCROLL_TO_TOP_CLEARANCE = 'calc(6.5rem + env(safe-area-inset-bottom))';

/**
 * "위로가기"는 목록 맨 아래에 닿았을 때만 뜬다(QA) — 스크롤을 내리는 내내 떠 있으면
 * 콘텐츠를 가린다. 스크롤했는지도 함께 보므로 스크롤이 없는 짧은 상세에서는 뜨지 않는다.
 */
export function shouldShowScrollToTop(el: HTMLElement): boolean {
  const { scrollTop, clientHeight, scrollHeight } = el;
  return (
    scrollTop > SCROLL_TOP_THRESHOLD &&
    scrollTop + clientHeight >= scrollHeight - SCROLL_AT_BOTTOM_THRESHOLD
  );
}

/** 장소 상세 바닥의 "위로가기"(Figma `Button/48_up` 330:14349). 부모가 `relative`/`absolute` 여야 한다. */
export function ScrollToTopButton({ onClick }: { onClick: () => void }) {
  return (
    <FloatingButton
      floating={false}
      size="lg"
      tone="light"
      aria-label="맨 위로"
      onClick={onClick}
      className="-translate-x-1/2 absolute bottom-[calc(2.5rem+env(safe-area-inset-bottom))] left-1/2 border border-gray-20 shadow-none"
    >
      {/* 생성 아이콘은 stroke 가 검정으로 박혀 있어 시안색(gray-80)은 여기서 덮는다. */}
      <Icon20ArrowUp className="[&_path]:stroke-gray-80" />
    </FloatingButton>
  );
}
