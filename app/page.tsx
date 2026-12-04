import type { Metadata } from "next";
import { HomePage } from "@/components/a1z/home-page";
import { BusinessJsonLd } from "@/components/layeredfx/business-json-ld";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  return <><BusinessJsonLd /><HomePage /></>;
}
