// Appointment types for booking, the portal and /admin/bookings. Built from the one service catalog.
import {DEFAULT_APPOINTMENT_MINUTES, services, unsure} from '@/lib/services/catalog.mjs';

export type LocationType = 'phone_call' | 'video_meeting' | 'in_person' | 'onsite_installation' | 'custom_location';
export type AppointmentOption = {slug: string; name: string; minutes: number; color: string; description: string; location: string; locationType: LocationType};
export const BOOKING_TIMEZONE = 'America/Phoenix';
const LOCATION = 'Location confirmed by the team';
export const appointments: AppointmentOption[] = [
  ...services.map(service => ({slug: service.booking.slug, name: service.name, minutes: DEFAULT_APPOINTMENT_MINUTES, color: service.booking.color, description: service.body, location: LOCATION, locationType: 'in_person' as const})),
  {slug: unsure.booking.slug, name: unsure.booking.name, minutes: DEFAULT_APPOINTMENT_MINUTES, color: unsure.booking.color, description: 'Not sure which film you need? We will help you choose.', location: LOCATION, locationType: 'in_person'},
];
export const appointmentBySlug = (slug: string) => appointments.find(item => item.slug === slug);
export const appointmentByName = (name: string) => appointments.find(item => item.name === name);
