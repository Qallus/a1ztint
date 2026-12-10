import {business,directionsUrl,isPlaceholder} from '@/lib/business/profile';

/**
 * schema.org data built only from lib/business/profile.ts. Used on the homepage only.
 * Unknown values are left out, and a shop that has not opened yet is not published as a location.
 */
export function businessJsonLd(origin: string = business.website) {
  const email = isPlaceholder(business.email) ? {} : {email: business.email};
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${origin}/#business`,
    name: business.name,
    url: origin,
    logo: `${origin}/icons/icon-512.png`,
    image: `${origin}/images/social-card.png`,
    description: business.description,
    telephone: business.phone.e164,
    ...email,
    areaServed: business.serviceArea.cities.map(city => ({'@type': 'City', name: `${city}, AZ`})),
    contactPoint: [{'@type': 'ContactPoint', contactType: 'customer service', telephone: business.phone.e164, ...email, areaServed: 'US-AZ', availableLanguage: 'English'}],
    location: business.locations.filter(location => location.status === 'open').map(location => ({
      '@type': 'AutomotiveBusiness',
      '@id': `${origin}/#${location.id}`,
      name: `${business.name} ${location.name}`,
      telephone: business.phone.e164,
      address: {'@type': 'PostalAddress', streetAddress: location.address.street, addressLocality: location.address.city, addressRegion: location.address.region, postalCode: location.address.postalCode, addressCountry: location.address.country},
      openingHours: business.hours.schema,
      hasMap: directionsUrl(location),
    })),
  };
}

export function BusinessJsonLd() {
  // Escape "<" so the JSON can never close the script element.
  const json = JSON.stringify(businessJsonLd()).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: json}}/>;
}
