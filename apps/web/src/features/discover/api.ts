import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { archiveQueryKeys } from '@/features/archive/api/queries';
import type { ArchiveSubscriber } from '@/features/archive/types';
import type { Place } from '@/features/place';
import type { PlaceDetailResponse } from '@/shared/api/generated/models';
import { orvalMutator } from '@/shared/api/orval-mutator';
import type { DiscoverPost } from './data';
import { qaPlaceTitle } from './titleQaFixture';

type Envelope<T> = { resultType: 'SUCCESS'; success: T };

/** Discover 원본 게시물 ID → 내 아카이브에 독립 저장된 내 게시물 ID. */
export type DiscoverSavedMap = Record<string, number>;

const discoverKeys = {
  saved: ['discover', 'saved'] as const,
  archiveSubscribers: (id: string) => ['discover', 'archive', id, 'subscribers'] as const,
  place: (id: number) => ['discover', 'place', id] as const,
};

/** 내가 이미 독립 저장한 Discover 게시물. 로컬 프로토타입 API 가 기록한다. */
export function useDiscoverSaved() {
  return useQuery({
    queryKey: discoverKeys.saved,
    queryFn: async () =>
      (await orvalMutator<Envelope<DiscoverSavedMap>>('/api/v1/discover/saved', {})).success,
  });
}

/** 게시물에 포함된 장소 — 로컬 샘플 장소를 그대로 읽어 지도 상세와 같은 장소를 가리킨다. */
export function useDiscoverPlaces(post: DiscoverPost | undefined) {
  return useQueries({
    queries: (post?.placeIds ?? []).map((id) => ({
      queryKey: discoverKeys.place(id),
      queryFn: async () => {
        const place = (
          await orvalMutator<Envelope<PlaceDetailResponse>>(`/api/v1/places/${id}`, {})
        ).success;
        const row: Place = {
          id: String(place.id),
          name: qaPlaceTitle(id, place.name),
          category: place.category ?? '',
          address: place.address,
          thumbnail: place.thumbnailUrl ?? undefined,
        };
        return { place: row, bookmarked: Boolean(place.bookmarked) };
      },
    })),
  });
}

/** 장소 저장 토글 — 지도·아카이브의 같은 장소 북마크와 같은 값이다. */
export function useToggleDiscoverPlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { placeId: number; bookmarked: boolean }) =>
      orvalMutator(`/api/v1/places/${input.placeId}/bookmark`, {
        method: 'PATCH',
        body: JSON.stringify({ bookmarked: input.bookmarked }),
      }),
    onSuccess: (_, input) =>
      queryClient.invalidateQueries({ queryKey: discoverKeys.place(input.placeId) }),
  });
}

/** Discover 저장은 원본 구독이 아니라 내 아카이브에 독립 저장이다(NOOK-411). */
export function useSaveDiscoverPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { post: DiscoverPost; groupIds: number[]; memo?: string }) =>
      (
        await orvalMutator<Envelope<{ postId: number }>>(
          `/api/v1/discover/posts/${input.post.id}/save`,
          {
            method: 'POST',
            body: JSON.stringify({ ...input.post, groupIds: input.groupIds, memo: input.memo }),
          },
        )
      ).success.postId,
    // 저장한 게시물이 아카이브 목록·상세·지도에 바로 보이도록 전부 다시 읽는다.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

type DiscoverArchiveSubscribers = { saved: boolean; subscribers: ArchiveSubscriber[] };

async function discoverArchiveSubscription(id: string, method: 'GET' | 'POST') {
  return (
    await orvalMutator<Envelope<DiscoverArchiveSubscribers>>(
      `/api/v1/discover/archives/${id}/subscribers`,
      { method },
    )
  ).success;
}

export function useDiscoverArchiveSubscribers(id: string) {
  return useQuery({
    queryKey: discoverKeys.archiveSubscribers(id),
    queryFn: () => discoverArchiveSubscription(id, 'GET'),
    enabled: Boolean(id),
  });
}

export function useSubscribeDiscoverArchive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => discoverArchiveSubscription(id, 'POST'),
    onSuccess: (data, id) => {
      queryClient.setQueryData(discoverKeys.archiveSubscribers(id), data);
      return queryClient.invalidateQueries({ queryKey: archiveQueryKeys.list });
    },
  });
}
