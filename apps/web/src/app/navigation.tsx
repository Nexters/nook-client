import { env } from '@/shared/config/env';
import {
  Icon32ArchiveSelected,
  Icon32ArchiveUnselected,
  Icon32DiscoverSelected,
  Icon32DiscoverUnselected,
  Icon32MapSelected,
  Icon32MapUnselected,
  Icon32MySelected,
  Icon32MyUnselected,
} from '@/shared/icons/NookIcons';
import type { BottomMenuItem } from '@/shared/ui';

// 시안 `NAV` 기준 순서 — 왼쪽부터 archive / (discover) / map / my.
// discover 는 서버 API 전이라 로컬 프로토타입에서만 보인다(NOOK-411).
const discoverItem: BottomMenuItem = {
  to: '/discover',
  label: 'discover',
  icon: <Icon32DiscoverUnselected />,
  activeIcon: <Icon32DiscoverSelected />,
};

const baseItems: BottomMenuItem[] = [
  {
    to: '/archive',
    label: 'archive',
    icon: <Icon32ArchiveUnselected />,
    activeIcon: <Icon32ArchiveSelected />,
  },
  {
    to: '/map',
    label: 'map',
    icon: <Icon32MapUnselected />,
    activeIcon: <Icon32MapSelected />,
  },
  {
    to: '/my',
    label: 'my',
    icon: <Icon32MyUnselected />,
    activeIcon: <Icon32MySelected />,
  },
];

export const bottomMenuItems: BottomMenuItem[] = env.localPrototype
  ? [baseItems[0] as BottomMenuItem, discoverItem, ...baseItems.slice(1)]
  : baseItems;
