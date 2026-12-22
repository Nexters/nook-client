import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { WHATS_NEW_RELEASES, WhatsNewSheet } from '@/features/whats-new/WhatsNewSheet';
import { env } from '@/shared/config/env';

const LATEST = WHATS_NEW_RELEASES[0];
const SEEN_KEY = 'nook.prototype.whats-new.seen';

/**
 * 새 버전은 한 번 자동 안내하고, QA 리모컨은 언제든 다시 열 수 있다.
 * `?whatsNew=1` 은 최신 버전, `?whatsNew=1.4.0` 처럼 버전을 주면 그 버전을 연다.
 */
export function PrototypeWhatsNew() {
  const [params, setParams] = useSearchParams();
  const [unseen, setUnseen] = useState(() => {
    if (!env.localPrototype || !LATEST) return false;
    try {
      return localStorage.getItem(SEEN_KEY) !== LATEST.version;
    } catch {
      return true;
    }
  });
  const requested = params.get('whatsNew');
  const release =
    WHATS_NEW_RELEASES.find((item) => item.version === requested) ?? (requested ? LATEST : null);
  const shown = release ?? (unseen ? LATEST : null);
  if (!env.localPrototype || !shown) return null;
  return (
    <WhatsNewSheet
      key={shown.version}
      open
      onOpenChange={(open) => {
        if (open) return;
        setUnseen(false);
        try {
          if (LATEST) localStorage.setItem(SEEN_KEY, LATEST.version);
        } catch {
          /* This session still dismisses. */
        }
        const next = new URLSearchParams(params);
        next.delete('whatsNew');
        setParams(next, { replace: true });
      }}
      version={shown.version}
      items={shown.items}
    />
  );
}
