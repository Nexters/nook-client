/**
 * Figma 시안 기준 스냅(뷰포트 대비 노출 비율).
 * peek: 핸들+타이틀만 살짝(≈185/812) · detailCompact: 사진 없는 장소 상세(172/812) ·
 * detailPage: 장소 상세 기본 노출(≈325/812) · mid: 카드 그리드 전체(≈617/812) ·
 * full: 전체화면(장소 상세 확장)
 *
 * vaul 은 snapPoints 배열을 오름차순(가장 접힌 상태 → 완전히 펼친 상태)으로 기대한다
 * (배열의 마지막 값을 "완전히 펼침"으로 취급). 아래 배열들의 순서를 바꾸지 않도록 주의.
 */
export const PEEK_SNAP_POINT = 0.23;
/** detailCompact 의 "표식" 값 — 실제 높이는 detailPage 와 같은 방식으로 고정(NOOK-453). */
export const DETAIL_COMPACT_SNAP_POINT = 0.21;
/**
 * detailPage 의 "표식" 값. 실제 높이는 `PlaceSheet` 가 시안 콘텐츠 고정 높이를 비율로 바꿔
 * vaul 에 넘긴다(NOOK-453, `getFixedSnapRatio`). 앱 상태·URL 은 이 값으로 비교한다.
 */
export const DETAIL_PAGE_SNAP_POINT = 0.5;
export const MID_SNAP_POINT = 0.76;
export const FULL_SNAP_POINT = 1;

/**
 * 장소 미선택(카드 그리드 탐색) 상태의 스냅. mid 는 이 상태 전용이고,
 * full(Figma 94:4165)에서는 최근 저장 목록이 전체화면으로 펼쳐진다.
 */
export const BROWSE_SNAP_POINTS = [PEEK_SNAP_POINT, MID_SNAP_POINT, FULL_SNAP_POINT];

/**
 * 검색 입력에 포커스가 있는 동안(=키보드가 떠 있는 동안) 쓰는 탐색 스냅. peek 을 뺀다 —
 * peek 은 키보드가 시트를 통째로 덮어버리는 높이라, 입력이 살아있는 채로는 갈 수 없는
 * 상태로 둔다(QA). 필드 밖을 잡으면 `PlaceSearchPanel` 이 먼저 포커스를 풀어서 원래
 * 스냅으로 돌아오므로, 실제로 막히는 건 입력 필드를 쥐고 끌어내리는 경우뿐이다.
 */
export const BROWSE_SNAP_POINTS_WITH_KEYBOARD = [MID_SNAP_POINT, FULL_SNAP_POINT];

/**
 * 장소 선택(상세 보기) 상태의 스냅.
 *
 * mid 는 일부러 뺐다 — mid(카드 그리드 높이)는 상세 콘텐츠와 무관한 높이라 여기 끼워
 * 넣으면 아무 것도 안 바뀌는 정류장이 된다. detailPage 에서 더 당기면 곧장 full 이다.
 *
 * peek 도 뺐다. 최저점은 detailCompact 다 — 상세를 끝까지 끌어내리면 목록으로 튕겨
 * 나가는 대신 "사진 없는 버전"의 상세가 그 높이에 걸린다(시안 263:11099). 목록으로
 * 되돌아가는 길은 헤더의 닫기 버튼 하나로 모은다(제스처로 실수로 닫히지 않는다).
 */
export const DETAIL_SNAP_POINTS = [
  DETAIL_COMPACT_SNAP_POINT,
  DETAIL_PAGE_SNAP_POINT,
  FULL_SNAP_POINT,
];

/**
 * 사진이 아예 없는 장소의 상세 스냅. detailPage 를 뺀다 — 그 높이는 사진 자리를 포함해
 * 잡은 것이라, 사진이 없으면 태그 아래가 통째로 빈 여백이 된다. detailCompact 가 곧
 * 이 장소의 "기본 높이"이고, 더 보려면 full 뿐이다.
 */
export const DETAIL_SNAP_POINTS_WITHOUT_PHOTOS = [DETAIL_COMPACT_SNAP_POINT, FULL_SNAP_POINT];

/**
 * 개별 장소 핀(썸네일+이름표)을 그리는 최소 줌 레벨(네이버 지도 줌 — 클수록 확대, 기본 18).
 * 이보다 zoom-out 하면 근처 핀을 `ClusterBubble` 로 묶어 개수만 보여준다(혼자 남은 장소는 개별 핀).
 *
 */
export const PIN_DETAIL_MIN_ZOOM = 16;

/**
 * 지도를 처음 열 때의 확대 정도. 저장한 장소가 어디에 몰려 있는지 한눈에 보이는 광역
 * 축척이라, 개별 핀 대신 클러스터 버블이 뜬다(`PIN_DETAIL_MIN_ZOOM` 보다 작으므로).
 */
export const DEFAULT_ZOOM = 9;

/**
 * 현재위치 버튼으로 되돌아갈 때의 확대 정도 — 초기 줌과 일부러 분리했다. 초기 화면은
 * 전체 분포를 보는 축척이고, 현재위치는 "지금 내 주변"이라 개별 핀이 보이기 시작하는
 * 선(`PIN_DETAIL_MIN_ZOOM` 과 같은 값)까지 당긴다.
 */
export const RECENTER_ZOOM = 16;

/**
 * 클러스터 병합 반경(화면 픽셀). 기준 핀에서 이 거리 안에 있는 핀이 한 덩어리가 된다.
 * 키우면 더 넓은 범위를 하나로 묶는다. 버블 지름(44px)보다 넉넉해야 버블끼리 붙어 보이지 않는다.
 *
 * 반경이라 한 덩어리의 지름은 이 값의 두 배까지 벌어질 수 있다.
 */
export const CLUSTER_MERGE_RADIUS_PX = 72;

/**
 * 장소를 선택해 지도를 옮길 때 선택 핀(물방울 끝)이 드로어 위 남은 영역의 어느 높이에
 * 오는지 — 위에서부터의 비율. 0.5 면 정가운데. 핀 아래로 이름표가 붙어 있어 가운데보다
 * 조금 아래(드로어 쪽)가 보기 편하다(QA).
 */
export const SELECTED_PIN_VISIBLE_AREA_RATIO = 0.75;

/**
 * 선택 장소로 지도를 옮기는 애니메이션 시간(ms). SDK 기본값으로는 멀리 갈 때 너무 빨라
 * 어디로 가는지 따라가기 어렵다(QA).
 */
export const SELECTED_PLACE_MOVE_DURATION_MS = 1200;
