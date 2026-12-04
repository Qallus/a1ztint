export type ServiceId = 'automotive' | 'residential' | 'commercial';
export type ServiceInfo = {
  id: ServiceId; name: string; menuLabel: string; summary: string; body: string; intro: string;
  benefits: string[]; quoteTips: string[]; propertyTypes: string[];
  /** 'tiers' shows the vehicle film tiers; anything else is shown as text. */
  filmOptions: string;
  booking: {slug: string; color: string};
};
export type FilmTier = {id: string; name: string; level: string; description: string; irRejection: string; uvRejection: string; price: string; popular: boolean};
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
