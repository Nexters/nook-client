import './whats-new.css';
import { type ReactNode, useState } from 'react';
import { Icon32Delete } from '@/shared/icons/NookIcons';
import {
  Button,
  CarouselIndicator,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  SwipePager,
} from '@/shared/ui';

export interface WhatsNewItem {
  id: string;
  title: string;
  description: string;
  /**
   * 미리보기 영역 343×220 (rounded-xl). 업데이트마다 Figma 에서 이 프레임 크기로 잡아
   * @3x(1029×660) PNG/WebP 로 내보내 `image` 로 넣는다. 이미지가 없을 때만 `preview`
   * (실제 컴포넌트를 줄여 얹은 임시 화면)를 쓴다.
   */
  image?: string;
  preview?: ReactNode;
}

/**
 * 업데이트 안내 바텀시트 — "새로워진 점".
 * 버전 → 큰 제목 → 미리보기(실제 컴포넌트) → 아이콘·설명 한 줄 → 하단 버튼.
 * 항목이 여럿이면 좌우로 넘기고, 마지막 장에서 버튼이 '확인'이 된다.
 */
export function WhatsNewSheet({
  open,
  onOpenChange,
  version,
  items,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  version: string;
  items: WhatsNewItem[];
}) {
  const [index, setIndex] = useState(0);
  const last = index >= items.length - 1;
  const close = () => onOpenChange(false);

  // 우리 제목형 바텀시트 규격(ArchiveFilterSheet 와 같다): 핸들 없음, rounded-t-xl,
  // 헤더 px-4 pt-5 pb-4 에 H2 제목 + 닫기(Icon32Delete), 탭바 위 z-[70],
  // 하단 버튼 Button_52(lg) 풀폭 p-4 + safe-area.
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setIndex(0);
      }}
    >
      <DrawerContent
        aria-describedby={undefined}
        showHandle={false}
        overlayClassName="z-[70]"
        className="z-[70] max-h-[calc(100dvh-2.5rem)]"
        // 앱 시작 직후 뜨는 시트라 지도 장소 시트(비모달)보다 먼저 마운트된다. Radix 는 나중에
        // 마운트된 레이어를 위로 보고 이 시트에 pointer-events:none 을 걸어 탭이 안 먹는다 —
        // 이 시트는 딤과 함께 항상 맨 위(z-70)라 직접 켜 둔다. Radix 는 props.style 을 뒤에 펼친다.
        style={{ paddingBottom: 'env(safe-area-inset-bottom)', pointerEvents: 'auto' }}
        // 딤을 잘못 눌러 안내를 놓치지 않게 바깥 탭으로는 닫지 않는다 — 닫기·확인 버튼,
        // 아래로 스와이프, 안드로이드 뒤로가기로만 닫힌다.
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <div className="flex items-start justify-between px-4 pt-5 pb-4">
          <div className="flex flex-col">
            <p className="text-b3 font-normal text-gray-60">버전 {version}</p>
            <DrawerTitle className="text-b1 font-semibold text-gray-100">
              이번에 업데이트 됐어요
            </DrawerTitle>
          </div>
          <button
            type="button"
            aria-label="닫기"
            onClick={close}
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100"
          >
            <Icon32Delete />
          </button>
        </div>

        <SwipePager index={index} onIndexChange={setIndex} className="h-[310px] min-h-0 shrink-0">
          {items.map((item) => (
            <section key={item.id} aria-label={item.title} className="flex flex-col gap-5 px-4">
              <div
                aria-hidden="true"
                className="relative h-[220px] overflow-hidden rounded-xl bg-gray-10"
              >
                {item.image ? (
                  <img src={item.image} alt="" className="size-full object-cover" />
                ) : (
                  // 임시 화면 — 실제 컴포넌트를 343 폭 그대로 그리고 줄여 얹는다.
                  <div className="absolute top-5 left-1/2 w-[343px] origin-top -translate-x-1/2 scale-[0.66] rounded-t-xl bg-gray-0 px-4 pt-5 pb-6 shadow-[0_4px_20px_0_rgba(0,0,0,0.1)]">
                    {item.preview}
                  </div>
                )}
              </div>
              <div className="flex items-start gap-3">
                <div className="flex min-w-0 flex-col gap-0.5 pt-0.5">
                  <p className="text-b1 font-semibold text-gray-100">{item.title}</p>
                  <DrawerDescription className="whitespace-pre-line text-b2 font-normal tracking-[-0.4304px] text-gray-80">
                    {item.description}
                  </DrawerDescription>
                </div>
              </div>
            </section>
          ))}
        </SwipePager>

        {items.length > 1 ? (
          <CarouselIndicator
            count={items.length}
            activeIndex={index}
            onIndexChange={setIndex}
            className="mt-4"
          />
        ) : null}
        <div className="flex h-[87px] shrink-0 items-end px-4 pt-5 pb-4">
          <Button size="lg" fullWidth onClick={() => (last ? close() : setIndex(index + 1))}>
            {last ? '확인' : '다음'}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
