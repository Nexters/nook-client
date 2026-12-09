import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/shared/lib/utils';

const ELLIPSIS = '… ';

/**
 * `fits(n)` 가 참인 가장 큰 n(0~total)을 이분 탐색으로 찾는다. `fits` 는 n 이 작을수록
 * 참이어야 한다(앞에서 n 글자만 남기면 줄 수가 늘지 않는다).
 */
export function fitLength(total: number, fits: (n: number) => boolean): number {
  let lo = 0;
  let hi = total;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (fits(mid)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * 접힌 본문을 `lines` 줄 안에 "…" + 더보기 까지 들어가게 자른다(NOOK-456). 다 들어가면 null.
 *
 * 너비·글꼴·버튼 폭에 따라 달라서 글자 수가 아니라 실제 높이로 잰다 — 화면에는 안 보이는
 * 같은 폭의 측정용 문단에 후보 길이를 넣어 보고, 너비가 바뀌면(회전 등) 다시 잰다.
 */
function useInlineTruncation(caption: string, lines: number, enabled: boolean) {
  const measureRef = useRef<HTMLParagraphElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState<string | null>(null);

  useLayoutEffect(() => {
    const box = measureRef.current;
    const text = textRef.current;
    if (!enabled || !box || !text) return;

    // ponytail: 코드 포인트 단위로 자른다 — 합자 이모지(👨‍👩‍👧)는 중간이 잘릴 수 있다. 문제 되면 Intl.Segmenter.
    const chars = Array.from(caption);
    const measure = () => {
      const max = Number.parseFloat(getComputedStyle(box).lineHeight) * lines + 1;
      const fits = (n: number) => {
        text.textContent =
          n === chars.length ? caption : chars.slice(0, n).join('').trimEnd() + ELLIPSIS;
        return box.offsetHeight <= max;
      };
      if (fits(chars.length)) return setCut(null);
      setCut(
        chars
          .slice(0, fitLength(chars.length - 1, fits))
          .join('')
          .trimEnd(),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    // 측정용 문단은 잴 때마다 높이가 바뀌므로 너비만 따라가는 바깥 틀을 본다.
    if (box.parentElement) observer.observe(box.parentElement);
    return () => observer.disconnect();
  }, [caption, lines, enabled]);

  return { measureRef, textRef, cut };
}

/**
 * 게시물 본문 — 접혀 있을 땐 한 줄만 보이고 "더보기"로 펼친다.
 *
 * 펼친 뒤엔 "접기" 버튼뿐 아니라 본문을 다시 눌러도 접힌다. 긴 본문을 펼치면 접기
 * 버튼이 화면 아래로 밀려나서, 읽던 자리에서 바로 접을 수 있어야 한다. 접힌 본문은
 * 그대로 텍스트다 — 펼치는 건 "더보기" 뿐이다.
 *
 * `inlineToggle` 이면 "더보기"를 본문 아래 줄이 아니라 접힌 본문 마지막 글자 뒤에 붙이고,
 * 본문이 `lines` 줄 안에 다 들어가면 더보기를 띄우지 않는다(장소 상세 저장된 게시물, NOOK-456).
 *
 * 접는 본문은 `tabIndex={-1}` 로 탭 순서에서 뺀다 — 키보드·보조기기는 바로 아래
 * "접기" 버튼으로 같은 일을 하므로 탭 정지점이 둘일 이유가 없다.
 */
export function ExpandableCaption({
  caption,
  lines = 1,
  inlineToggle = false,
  toggleClassName,
  className,
}: {
  caption: string;
  /** 접힌 상태에서 보여줄 줄 수. */
  lines?: 1 | 2;
  /** 접힌 상태의 "더보기"를 본문 끝에 이어 붙인다. */
  inlineToggle?: boolean;
  /** 더보기/접기 버튼 스타일 덮어쓰기 — 쓰는 카드마다 정렬·굵기가 다르다. */
  toggleClassName?: string;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const bodyRef = useRef<HTMLButtonElement>(null);
  const { measureRef, textRef, cut } = useInlineTruncation(
    caption,
    lines,
    inlineToggle && !expanded,
  );

  /**
   * 본문을 드래그하거나 길게 눌러 텍스트를 고르면 손을 뗄 때 click 이 따라온다 —
   * 복사하려던 것뿐인데 접히면 안 되므로, 본문 안에 잡힌 선택이 있으면 넘긴다.
   */
  function collapseUnlessSelecting() {
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && bodyRef.current?.contains(selection.anchorNode)) {
      return;
    }
    setExpanded(false);
  }

  const toggleBase =
    'text-b2 font-medium text-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100';
  const bodyText = 'whitespace-pre-wrap text-b2 font-normal text-gray-80';

  if (inlineToggle && !expanded) {
    return (
      <div className={cn('relative flex flex-col', className)}>
        {/* 긴 URL 이 가로로 넘치면 높이로 잴 수 없어 break-words 로 줄을 바꾼다. */}
        <p className={cn(bodyText, 'break-words')}>
          {cut === null ? (
            caption
          ) : (
            <>
              {cut}
              {ELLIPSIS}
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className={cn(toggleBase, 'font-semibold')}
              >
                더보기
              </button>
            </>
          )}
        </p>
        {/* 측정용 — 같은 폭·글꼴로 후보 길이를 넣어 보는 자리다. 버튼 자리는 같은 굵기의 글자로 잡는다. */}
        <p
          ref={measureRef}
          aria-hidden="true"
          className={cn(
            bodyText,
            'break-words pointer-events-none invisible absolute inset-x-0 top-0',
          )}
        >
          <span ref={textRef} />
          <span className={cn(toggleBase, 'font-semibold')}>더보기</span>
        </p>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col', className)}>
      {expanded ? (
        <button
          ref={bodyRef}
          type="button"
          tabIndex={-1}
          onClick={collapseUnlessSelecting}
          className={cn('select-text text-left', bodyText)}
        >
          {caption}
        </button>
      ) : (
        <p className={cn(bodyText, lines === 2 ? 'line-clamp-2' : 'line-clamp-1')}>{caption}</p>
      )}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className={cn('self-start', toggleBase, toggleClassName)}
      >
        {expanded ? '접기' : '더보기'}
      </button>
    </div>
  );
}
