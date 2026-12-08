/** AdminPharmacyDto / AdminShiftDto in packages/api-contract/openapi.json. */
export type AdminPharmacy = {
  id: string;
  name: string;
  address: string;
  addressNote: string | null;
  phones: string[];
  lat: number | null;
  lng: number | null;
  active: boolean;
  sourceManaged: boolean;
};

export type AdminShift = {
  id: string;
  pharmacy: { id: string; name: string };
  date: string;
  startsAt: string;
  endsAt: string;
  source: 'SCRAPER' | 'MANUAL';
  updatedAt: string;
};
