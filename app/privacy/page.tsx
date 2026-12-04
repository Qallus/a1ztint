import { LegalPage, type LegalSection } from "@/components/a1z/legal-page";
import { business, businessAddressLine } from "@/lib/business/profile";

export const metadata = { title: "Privacy Policy | A1Z Tint", alternates: { canonical: "/privacy" } };
const { name, email, phone } = business;

// DRAFT: needs legal review before launch.
const sections: LegalSection[] = [
  { title: "What we collect", body: [
    "We collect what you give us when you ask for a quote, request an appointment, send a message, use an account or set your text and email choices. This may include your name, email, phone number, company, vehicle or property details, messages, and photos or files.",
    "Our website and its service providers may also record technical details, such as browser type, network address and security logs.",
  ] },
  { title: "How we use it", body: ["We use it to answer you, prepare quotes, schedule and do the work, run your account, prevent misuse and keep business records. Asking for a quote does not sign you up for marketing."] },
  { title: "Photos and files", body: ["Only send files you have permission to share. Staff and service providers may view them to handle your request. We will ask you first before using your photos in advertising."] },
  { title: "Who we share it with", body: [
    "We may use companies that provide hosting, accounts, storage, maps, email and text messages. They receive only what they need for that work. We may also share information when the law requires it or to protect people and security.",
    "We do not sell personal information. We do not share mobile numbers, or text message consent, with others for their own marketing.",
  ] },
  { title: "Cookies and maps", body: ["We use cookies and browser storage for accounts, settings and site features. The Contact page loads maps from Google, which may receive technical details about your visit. Other companies' sites have their own policies."] },
  { title: "Text and email choices", body: [`Text and email marketing are optional and separate. Use our opt-in and opt-out pages, reply STOP to a text, or use the unsubscribe link in an email. Reply HELP for help, or contact ${email}. We may still contact you about an appointment, your account or security.`] },
  { title: "Keeping and protecting information", body: ["We keep information as long as needed for the work, consent records, disputes and legal duties. You can ask to see, correct or delete yours. We may need to confirm who you are, and may have to keep some records. We use safeguards, but no system is completely secure. This site is meant for adults."] },
  { title: "Contact and changes", body: [`Contact ${name} at ${email}, ${phone.display}, or ${businessAddressLine}. We may update this policy. The effective date shows the current version.`] },
];

export default function Page() {
  return <LegalPage title="Privacy Policy" sections={sections} />;
}
