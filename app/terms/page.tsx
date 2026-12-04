import { LegalPage, type LegalSection } from "@/components/a1z/legal-page";
import { business, businessAddressLine } from "@/lib/business/profile";

export const metadata = { title: "Terms of Service | A1Z Tint", alternates: { canonical: "/terms" } };
const { name, email, phone } = business;

// DRAFT: needs legal review before launch.
const sections: LegalSection[] = [
  { title: "Using this site", body: [`These terms cover the ${name} website, accounts, uploads and messages. Use them lawfully and give accurate information. You must be an adult who is allowed to request the service. If you do not agree, do not use the site.`] },
  { title: "Quotes and appointments", body: [
    "A quote request or requested time is not a confirmed appointment or a contract. A time is final only after we confirm it.",
    "Price, film, scope, payment, cancellation and any warranty are set in your written quote or work order. If that differs from this website, the written quote or work order applies.",
    "Deposit and cancellation rules: [CANCELLATION POLICY]. Warranty: [WARRANTY DETAILS].",
  ] },
  { title: "Film and results", body: [
    "Film performance depends on the film, the glass and the conditions. Photos and screen colors are examples, not a promise of exact results.",
    "Window tint rules for vehicles: [VEHICLE TINT LAW WORDING]. Glass or building approvals for homes and businesses: [GLASS AND BUILDING APPROVAL WORDING].",
  ] },
  { title: "Accounts", body: ["Keep your sign-in details private and tell us if someone else may have used your account. Do not try to open other people's accounts, disrupt the site, upload harmful code or get around security. We may limit access to stop misuse."] },
  { title: "Your files and our content", body: [`You keep ownership of files you send. You let ${name} store and use them for the work you request. You confirm you have the right to share them. Our own website content may not be copied for other business use without permission.`] },
  { title: "Text messages", body: [`If you opt in, ${name} may send recurring automated texts about appointments, quotes and offers. Message frequency varies. Message and data rates may apply. Consent is not a condition of purchase. Reply STOP to opt out or HELP for help, or contact ${email} or ${phone.display}. Carriers are not liable for delayed or undelivered messages.`] },
  { title: "Email", body: ["Optional emails include news and offers. Use the unsubscribe link or our opt-out page to stop them. We may still email you about an appointment, your account or security."] },
  { title: "Website availability", body: ["We try to keep the site accurate and working, but cannot promise it will always be available or free of errors. Nothing here removes rights that the law does not allow us to remove."] },
  { title: "Questions and changes", body: [`Please contact us first so we can try to fix the problem. Arizona law applies to these website terms, subject to rights you have by law. We may update these terms. The effective date shows the current version. Contact: ${email}, ${phone.display}, ${businessAddressLine}.`] },
];

export default function Page() {
  return <LegalPage title="Terms of Service" sections={sections} />;
}
