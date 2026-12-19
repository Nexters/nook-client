import { Link } from 'react-router-dom';
import { Icon16Check, Icon16Plus } from '@/shared/icons/NookIcons';
import { cn } from '@/shared/lib/utils';

export const ARCHIVE_ACTION_CHIP = cn(
  'inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg bg-gray-10 px-4',
  'text-b3 font-medium text-gray-100',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100',
);

export function ArchiveAddButton({
  saved,
  pending,
  onAdd,
  variant = 'secondary',
}: {
  saved: boolean;
  pending: boolean;
  onAdd: () => void;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <button
      type="button"
      disabled={saved || pending}
      onClick={onAdd}
      className={
        saved
          ? 'inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg bg-gray-80 px-4 text-b3 font-semibold text-gray-0'
          : cn(
              ARCHIVE_ACTION_CHIP,
              variant === 'primary' &&
                'bg-gray-100 text-gray-0 enabled:hover:bg-gray-90 enabled:active:bg-gray-90',
            )
      }
    >
      아카이브 추가
      {saved ? <Icon16Check /> : <Icon16Plus className="[&>path]:fill-current" />}
    </button>
  );
}

export function ArchiveSubscriberLink({ count, to }: { count: number; to: string }) {
  if (count === 0) return null;
  return (
    <Link
      to={to}
      className="mt-1 self-start text-b3 font-medium text-gray-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100"
    >
      {count}명이 추가함
    </Link>
  );
}
