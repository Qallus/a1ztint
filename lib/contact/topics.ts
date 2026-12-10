// The four kinds of message on the Contact page. Each has its own extra fields.
// The form builds itself from this list, and the server checks every answer against it, so the two never drift apart.
import {locations} from '@/lib/business/profile';
import {serviceChoices} from '@/lib/services/catalog.mjs';

export type ContactField = {
  key: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'chips';
  options?: readonly string[];
  required?: boolean;
  placeholder?: string;
  /** Longest text answer, in characters. */
  max?: number;
  /** Takes the full form width. */
  wide?: boolean;
};

export type ContactTopic = {
  id: 'quote' | 'appointment' | 'aftercare' | 'business';
  label: string;
  summary: string;
  eyebrow: string;
  title: string;
  intro: string;
  fields: readonly ContactField[];
  companyRequired?: boolean;
  messageRequired: boolean;
  messageLabel: string;
  messagePlaceholder: string;
  photos: boolean;
  submit: string;
};
export type ContactTopicId = ContactTopic['id'];
export type ContactDetails = Record<string, string | string[]>;

const shopNames = locations.map(shop => shop.name);
const anyShop = [...shopNames, 'No preference'];

export const CONTACT_TOPICS: readonly ContactTopic[] = [
  {
    id: 'quote',
    label: 'Get a quote',
    summary: 'Price window film for a vehicle, home or business.',
    eyebrow: 'New customers',
    title: 'Tell us what you want tinted',
    intro: 'A few details help us price the right film. Only the starred fields are required.',
    fields: [
      {key: 'service', label: 'Service', type: 'select', options: serviceChoices, required: true},
      {key: 'shop', label: 'Preferred shop', type: 'select', options: anyShop},
      {key: 'item', label: 'Vehicle or property', type: 'text', placeholder: 'For example: 2022 Toyota Tacoma, or a 3-bedroom home', max: 150, wide: true},
      {key: 'goals', label: 'What matters most?', type: 'chips', options: ['Heat', 'Glare', 'Privacy', 'UV protection', 'Looks', 'Security']},
    ],
    messageRequired: false,
    messageLabel: 'Anything else we should know?',
    messagePlaceholder: 'Your timeline, questions, or what you want the film to fix',
    photos: true,
    submit: 'Request a quote',
  },
  {
    id: 'appointment',
    label: 'My appointment',
    summary: 'Reschedule, cancel or ask about a booked visit.',
    eyebrow: 'Booked customers',
    title: 'Change or ask about a visit',
    intro: 'Tell us which visit and what you need. Only the starred fields are required.',
    fields: [
      {key: 'request', label: 'What do you need?', type: 'select', options: ['Reschedule', 'Cancel', 'Running late', 'A question'], required: true},
      {key: 'shop', label: 'Shop', type: 'select', options: shopNames},
      {key: 'date', label: 'Appointment date', type: 'date'},
    ],
    messageRequired: true,
    messageLabel: 'Details',
    messagePlaceholder: 'For example: can we move this to the afternoon?',
    photos: false,
    submit: 'Send request',
  },
  {
    id: 'aftercare',
    label: 'After your install',
    summary: 'Film care, bubbles or a warranty question.',
    eyebrow: 'Past customers',
    title: 'Help with your film',
    intro: 'Photos help us see what is going on. Only the starred fields are required.',
    fields: [
      {key: 'issue', label: 'What is it about?', type: 'chips', options: ['Bubbles', 'Haze or cloudiness', 'Peeling edge', 'Scratch', 'Care question', 'Warranty question']},
      {key: 'shop', label: 'Installed at', type: 'select', options: [...shopNames, 'Not sure']},
      {key: 'installed', label: 'About when?', type: 'text', placeholder: 'Month and year', max: 40},
      {key: 'item', label: 'Vehicle or property', type: 'text', placeholder: 'For example: 2022 Toyota Tacoma', max: 150, wide: true},
    ],
    messageRequired: true,
    messageLabel: 'What are you seeing?',
    messagePlaceholder: 'Which window, and when you first noticed it',
    photos: true,
    submit: 'Send to our team',
  },
  {
    id: 'business',
    label: 'Business & fleet',
    summary: 'Fleets, dealers, storefronts and offices.',
    eyebrow: 'Businesses',
    title: 'Tint for your business',
    intro: 'Tell us about the vehicles or the building. Only the starred fields are required.',
    fields: [
      {key: 'type', label: 'Project type', type: 'select', options: ['Fleet vehicles', 'Dealership', 'Storefront', 'Office building', 'Other'], required: true},
      {key: 'size', label: 'How many vehicles or windows?', type: 'text', placeholder: 'An estimate is fine', max: 60},
      {key: 'shop', label: 'Closest shop', type: 'select', options: anyShop, wide: true},
    ],
    companyRequired: true,
    messageRequired: true,
    messageLabel: 'Project details',
    messagePlaceholder: 'Timing, access, and anything we should know before a site visit',
    photos: true,
    submit: 'Send project details',
  },
];

export const topicById = (id: unknown) => CONTACT_TOPICS.find(topic => topic.id === id);

/**
 * Checks a form's extra answers against its topic. Unknown fields are dropped, and a choice must be one of the listed options.
 * Returns the clean answers, or a message for the visitor.
 */
export function cleanDetails(topic: ContactTopic, raw: unknown): {details: ContactDetails} | {error: string} {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const details: ContactDetails = {};
  for (const field of topic.fields) {
    const value = input[field.key];
    if (field.type === 'chips') {
      const picked = Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string'))] : [];
      if (picked.some(v => !field.options!.includes(v))) return {error: `Choose ${field.label.toLowerCase()} from the list.`};
      if (picked.length) details[field.key] = picked;
      continue;
    }
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) {
      if (field.required) return {error: `Choose ${field.label.toLowerCase()}.`};
      continue;
    }
    if (field.type === 'select' && !field.options!.includes(text)) return {error: `Choose ${field.label.toLowerCase()} from the list.`};
    if (field.type === 'date' && (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text)))) return {error: 'Enter a valid date.'};
    if (field.type === 'text' && /[\r\n\x00]/.test(text)) return {error: `Keep ${field.label.toLowerCase()} on one line.`};
    details[field.key] = text.slice(0, field.max ?? 100);
  }
  return {details};
}

/** The extra answers as "Label: value" lines, for the dashboard and for notes. */
export function detailLines(topic: ContactTopic, details: ContactDetails | undefined) {
  return topic.fields.flatMap(field => {
    const value = details?.[field.key];
    if (!value || (Array.isArray(value) && !value.length)) return [];
    return [{label: field.label, value: Array.isArray(value) ? value.join(', ') : value}];
  });
}
