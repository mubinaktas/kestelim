/** Views returned by `/admin/*` content endpoints (apps/api content-admin; K-080). Dates are ISO strings on the wire. */
export type MarketRule = { id: string; weekday: number; opensAt: string; closesAt: string; activeFrom: string; activeTo: string | null };
export type MarketException = {
  id: string;
  date: string;
  type: 'CANCELLED' | 'MOVED' | 'TIME_CHANGED';
  note: string;
  movedAddress: string | null;
  newOpensAt: string | null;
  newClosesAt: string | null;
};
export type AdminMarket = {
  id: string;
  name: string;
  neighborhoodId: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  description: string | null;
  transportInfo: string | null;
  active: boolean;
  source: string | null;
  sourceCheckedAt: string | null;
  schedule: MarketRule[];
  exceptions: MarketException[];
};
export type AnnouncementType = 'ANNOUNCEMENT' | 'OUTAGE' | 'EVENT' | 'EMERGENCY';
export type AdminAnnouncement = {
  id: string;
  title: string;
  body: string;
  type: AnnouncementType;
  publishStartAt: string;
  publishEndAt: string | null;
  targetNeighborhoodIds: string[];
  state: 'SCHEDULED' | 'LIVE' | 'ENDED';
  pushRequestedAt: string | null;
  pushSentAt: string | null;
};
export type AnnouncementPage = { items: AdminAnnouncement[]; page: number; pageSize: number; total: number };
export type AdminContact = { id: string; name: string; number: string; category: string; sortOrder: number; source: string | null; sourceCheckedAt: string | null };
export type AdminNeighborhood = {
  id: string;
  name: string;
  muhtarName: string | null;
  muhtarPhone: string | null;
  muhtarAddress: string | null;
  lat: number | null;
  lng: number | null;
  source: string | null;
  sourceCheckedAt: string | null;
};
export type AdminPhoto = {
  id: string;
  title: string;
  locationName: string | null;
  photographer: string;
  license: string;
  licenseNote: string | null;
  sourceUrl: string | null;
  active: boolean;
  sortOrder: number;
  lat: number | null;
  lng: number | null;
  previewUrl: string | null;
};
export type NeighborhoodOption = { id: string; name: string };
