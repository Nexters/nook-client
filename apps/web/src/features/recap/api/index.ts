import {
  type GlobalRecap,
  global as getGlobalRecapEndpoint,
  me as getMyRecapEndpoint,
  type PersonalRecap,
  unwrapApiResponse,
} from '@/shared/api';
import { MOOD_LABEL, type MyRecap, type RecapMoodTag } from '../recapData';

const UNTITLED_POST = '제목 없는 게시물';

const isMoodTag = (tag: unknown): tag is RecapMoodTag =>
  typeof tag === 'string' && Object.hasOwn(MOOD_LABEL, tag);

/** 스펙에 `[라벨, 개수]` 의 원소 타입이 없어 여기서 확인한다. */
function toCounts(rows: unknown[][]): [string, number][] {
  return rows.flatMap(([label, count]) =>
    typeof label === 'string' && typeof count === 'number' ? [[label, count]] : [],
  );
}

/** 전체 주소 → 구 + 도로명. 예: "서울 마포구 월드컵로 12" → "마포구 월드컵로". 모르는 형식은 그대로 둔다. */
export function shortArea(address: string): string {
  const tokens = address.trim().split(/\s+/);
  const district = tokens.findIndex((token) => /[구군]$/.test(token));
  const start = district >= 0 ? district : tokens.findIndex((token) => /시$/.test(token));
  if (start < 0) return address;
  const road = tokens.findIndex((token, i) => i > start && /(로|길|동|읍|면|가)$/.test(token));
  return tokens.slice(start, road < 0 ? start + 1 : road + 1).join(' ');
}

export function toMyRecap(mine: PersonalRecap, nook: GlobalRecap | null): MyRecap {
  const { firstSave, busiestDay } = mine;
  const nookTopPlace = nook?.nookTopPlace;
  return {
    year: mine.year,
    totals: mine.totals,
    firstSave: firstSave
      ? { ...firstSave, area: shortArea(firstSave.area), moods: firstSave.moods.filter(isMoodTag) }
      : null,
    months: toCounts(mine.months),
    hoods: toCounts(mine.hoods),
    hoodPlaces: mine.hoodPlaces.map((place) => ({ ...place, area: shortArea(place.area) })),
    hoodPostImages: mine.hoodPostImages,
    placePhotos: mine.placePhotos,
    moods: toCounts(mine.moods).flatMap(([tag, count]) => (isMoodTag(tag) ? [[tag, count]] : [])),
    savedPosts: mine.savedPosts.map((post) => ({ ...post, title: post.title || UNTITLED_POST })),
    hours: mine.hours,
    busiestDay: busiestDay ?? null,
    nookTopPosts: (nook?.nookTopPosts ?? []).map((post) => ({
      ...post,
      title: post.title || UNTITLED_POST,
    })),
    nookTopPlace: nookTopPlace ? { ...nookTopPlace, area: shortArea(nookTopPlace.area) } : null,
  };
}

/** 내 연말 결산. 누크 전체 집계만 실패하면 그 두 장을 빼고 보여준다. */
export async function fetchMyRecap(): Promise<MyRecap> {
  const [mine, nook] = await Promise.all([
    getMyRecapEndpoint({ auth: 'required' }),
    getGlobalRecapEndpoint({ auth: 'required' })
      .then(unwrapApiResponse)
      .catch(() => null),
  ]);
  const personal = unwrapApiResponse(mine);
  if (!personal) throw new Error('개인 결산 응답이 비어 있습니다.');
  return toMyRecap(personal, nook ?? null);
}
