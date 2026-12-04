// Default A1Z Tint booking email templates. They live in the shared email template store (Dashboard > Communications >
// Templates), where staff can edit them. They start as Draft, and nothing is sent until the owner approves:
// a template must be Active AND the server must have A1Z_BOOKING_EMAILS=on (see lib/bookings/server.ts).
import type {ContentItem} from '@/ctrlp/lib/admin/types';

export type BookingEmailEvent = 'booked' | 'rescheduled' | 'canceled';
export type BookingNotificationType = 'confirmation' | 'updated' | 'cancelled' | 'team_alert';
export const BOOKING_TEMPLATE_SLUGS = {booked: 'booking-confirmation', rescheduled: 'booking-updated', canceled: 'booking-cancelled', team: 'booking-team-alert'} as const;
/** Merge tags filled for every booking email; see bookingVariables in ./model. */
export const BOOKING_MERGE_TAGS = ['first_name', 'last_name', 'full_name', 'email', 'phone', 'company', 'notes', 'appointment_type', 'service', 'shop', 'property_type', 'vehicle', 'film_tier', 'addons', 'deposit', 'date', 'time', 'end_time', 'duration', 'location', 'timezone', 'status', 'reference', 'manage_url', 'book_url', 'admin_url', 'event'] as const;

const created = '2026-12-03T00:00:00.000Z';
function template(id: string, slug: string, title: string, subject: string, preheader: string, content: string): ContentItem {
  return {
    id, author_id: null, content_type: 'email_template', source_id: null, title, slug, subject, preheader, content,
    excerpt: 'Booking email. Starts as Draft: nothing is sent until the owner approves sending. Keep merge tags such as {{date}} and {{manage_url}}.',
    featured_image_url: null, gallery: [], video_url: null, image_url: null, hashtags: [], tags: ['bookings'], categories: ['Transactional'],
    status: 'draft', published_at: null, meta_title: null, meta_description: null, created_at: created, updated_at: created,
  };
}
const details = '<ul><li><strong>Service:</strong> {{service}}</li><li><strong>Shop:</strong> {{location}}</li><li><strong>Requested time:</strong> {{date}}, {{time}} ({{timezone}})</li><li><strong>Vehicle or property:</strong> {{property_type}}</li><li><strong>Vehicle:</strong> {{vehicle}}</li><li><strong>Film tier:</strong> {{film_tier}}</li><li><strong>Add-ons:</strong> {{addons}}</li><li><strong>Deposit:</strong> {{deposit}}</li><li><strong>Reference:</strong> {{reference}}</li></ul>';

export const bookingTemplates: ContentItem[] = [
  template('b0a6c1e2-7c1f-4f5a-9d3e-000000000001', BOOKING_TEMPLATE_SLUGS.booked, 'Booking: Request received',
    'We received your A1Z Tint request for {{date}}', 'Your time is not final until we call or text to confirm.',
    `<h1>We got your request, {{first_name}}.</h1><p>Thanks for choosing A1Z Tint. Your requested time is not final yet. We will call or text you to confirm the time and pricing.</p>${details}<p><a href="{{manage_url}}">View your request</a></p><p>To see or change your request online, sign in or create an account with {{email}}. Questions? Reply to this email or call us.</p>`),
  template('b0a6c1e2-7c1f-4f5a-9d3e-000000000002', BOOKING_TEMPLATE_SLUGS.rescheduled, 'Booking: Time changed',
    'Your A1Z Tint appointment time changed: {{date}} at {{time}}', 'Here are your new details.',
    `<h1>Your appointment time changed.</h1><p>Hi {{first_name}}, here are your new details.</p>${details}<p><a href="{{manage_url}}">View your appointment</a></p><p>If you did not make this change, reply to this email or call us.</p>`),
  template('b0a6c1e2-7c1f-4f5a-9d3e-000000000003', BOOKING_TEMPLATE_SLUGS.canceled, 'Booking: Canceled',
    'Your A1Z Tint appointment on {{date}} was canceled', 'Book again whenever you are ready.',
    '<h1>Your appointment was canceled.</h1><p>Hi {{first_name}}, this appointment was canceled.</p><ul><li><strong>Service:</strong> {{service}}</li><li><strong>Shop:</strong> {{location}}</li><li><strong>Time:</strong> {{date}}, {{time}} ({{timezone}})</li><li><strong>Reference:</strong> {{reference}}</li></ul><p><a href="{{book_url}}">Request a new time</a></p><p>If you did not cancel, reply to this email or call us.</p>'),
  template('b0a6c1e2-7c1f-4f5a-9d3e-000000000004', BOOKING_TEMPLATE_SLUGS.team, 'Booking: Team alert',
    '{{event}}: {{service}} at {{shop}} with {{full_name}}', '{{date}} at {{time}} Arizona time.',
    `<h1>{{event}}</h1><p>{{full_name}} · {{email}} · {{phone}}</p>${details}<p><strong>Customer message:</strong> {{notes}}</p><p><strong>Status:</strong> {{status}}</p><p><a href="{{admin_url}}">Open bookings dashboard</a></p>`),
];

/** Adds any default booking template missing from a stored template list (matched by id or slug). */
export function withBookingTemplates<T extends {items: ContentItem[]}>(state: T): T {
  const missing = bookingTemplates.filter(item => !state.items.some(existing => existing.id === item.id || existing.slug === item.slug));
  return missing.length ? {...state, items: [...state.items, ...missing]} : state;
}
