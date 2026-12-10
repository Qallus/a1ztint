export type ServiceId = 'automotive' | 'residential' | 'commercial';
export type ServiceInfo = {
  id: ServiceId; name: string; menuLabel: string; summary: string; body: string; intro: string;
  benefits: string[]; quoteTips: string[]; propertyTypes: string[];
  /** 'tiers' shows the vehicle film tiers; anything else is shown as text. */
  filmOptions: string;
  booking: {slug: string; color: string};
};
export type FilmTier = {id: string; name: string; level: string; description: string; xpel: string; irRejection: string; uvRejection: string; price: string; popular: boolean};
export const services: ServiceInfo[];
export const unsure: {id: 'not-sure'; name: string; booking: {slug: string; name: string; color: string}};
export const filmTiers: FilmTier[];
export type Addon = {id: string; name: string; note: string; price: string};
export const addons: Addon[];
export function addonById(id: string): Addon | undefined;
export const deposit: {amount: string; online: boolean};
export const DEFAULT_APPOINTMENT_MINUTES: number;
export const serviceNames: string[];
export const serviceChoices: string[];
export const propertyTypes: string[];
export function serviceById(id: string): ServiceInfo | undefined;
export function servicePath(service: Pick<ServiceInfo, 'id'>): string;
export function bookingSlugForChoice(name: string): string | undefined;
export function serviceIdForChoice(name: string): string | undefined;
export const vehicleTypes: string[];

export type XpelLineId = 'xr-plus' | 'xr-black' | 'xr-blue' | 'hp-black' | 'cs-black';
export const XPEL_SOURCE: string;
/** shades: [shade name, VLT %, TSER %, IR rejection %] */
export const xpelLines: Record<XpelLineId, {name: string; color: string; note: string; shades: [number, number, number, number][]}>;
export const tierLines: Record<string, XpelLineId[]>;
export function shadeInfo(lineId: string, shade: number): {shade: number; vlt: number; tser: number; ir: number} | null;
export const AZ_FRONT_MIN_VLT: number;
export type VehicleWindowId = 'front-sides' | 'rear-sides' | 'quarters' | 'back-glass';
export const vehicleWindows: {id: VehicleWindowId; name: string}[];
export function windowsFor(vehicleType: string): VehicleWindowId[];
export function defaultVehicleWindows(vehicleType: string): VehicleWindowId[];
export const vehicleGlassSqFt: Record<string, Record<string, number | null>>;
export function vehicleSqFt(vehicleType: string, ids: string[]): number | null;
export type WindowAccessId = 'ground' | 'ladder' | 'lift';
export const windowAccess: {id: WindowAccessId; name: string; note: string}[];
export type HomeFilmTypeId = 'solar' | 'clear-view' | 'reflective' | 'decorative' | 'safety';
export const homeFilmTypes: {id: HomeFilmTypeId; name: string; note: string}[];
export type HomeShadeId = 'light' | 'medium' | 'dark';
export const homeShades: {id: HomeShadeId; name: string}[];
export const PANE_LIMITS: {rows: number; inches: number; count: number};
export type Pane = {width: number; height: number; count: number; access: WindowAccessId};
export type ProductOptions =
  | {kind: 'vehicle'; windows: VehicleWindowId[]; line: XpelLineId | null; front: number | null; rear: number | null}
  | {kind: 'panes'; panes: Pane[]; filmType: HomeFilmTypeId | null; shade: HomeShadeId | null};
export function paneSqFt(pane: Pick<Pane, 'width' | 'height' | 'count'>): number;
export function totalPaneSqFt(panes: Pick<Pane, 'width' | 'height' | 'count'>[]): number;
export function productOptions(raw: unknown, options: {vehicle: boolean; tier?: string | null; vehicleType?: string}): ProductOptions | null;
export function productOptionsText(options: ProductOptions | null | undefined): string;
