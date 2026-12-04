/** A1Z Tint artwork; dark/light describe the intended background. Redrawn logo: replace with the owner's original. */
export const brand = {
  frontend: { light: '/brand/a1z_logo_light.svg', dark: '/brand/a1z_logo_dark.svg' },
  dashboard: { light: '/brand/a1z_logo_light.svg', dark: '/brand/a1z_logo_dark.svg' },
  favicon: { light: '/brand/a1z_icon.png', dark: '/brand/a1z_icon.png' },
  app: '/brand/a1z_icon.svg',
  email: { light: '/brand/a1z_logo_light_email.png', dark: '/brand/a1z_logo_dark_email.png' },
  emailSimple: { light: '/brand/a1z_logo_light_email.png' },
} as const;

/** Email templates need an absolute, publicly accessible asset URL. */
export function emailLogoUrl(siteUrl: string, background: 'light' | 'dark' = 'light') {
  return new URL(brand.email[background], siteUrl).href;
}
