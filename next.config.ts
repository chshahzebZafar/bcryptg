import type { NextConfig } from 'next'

// React needs eval() for dev-only debugging features; production never uses it.
const isDev = process.env.NODE_ENV === 'development'

// Hosts Google AdSense loads scripts, frames and beacons from.
const GOOGLE_ADS = [
  'https://*.googlesyndication.com',
  'https://*.doubleclick.net',
  'https://*.google.com',
  'https://*.gstatic.com',
  'https://*.googletagservices.com',
  'https://*.adtrafficquality.google',
].join(' ')

// Hosts the Google tag (Google Analytics 4) loads from and sends measurements to.
const GOOGLE_TAG = [
  'https://*.googletagmanager.com',
  'https://*.google-analytics.com',
  'https://*.analytics.google.com',
].join(' ')

const securityHeaders = [
  // Prevent clickjacking — only allow framing from same origin
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  // Prevent MIME type sniffing
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Control referrer information sent with requests
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Restrict browser features not needed by this app
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  // Force HTTPS for 1 year (Vercel also sets this, but explicit is better)
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
  // Content Security Policy — allows Next.js inline scripts (JSON-LD), Google Fonts and Google AdSense.
  // Ad creatives render in cross-origin iframes with their own policy; only the loader, its frames
  // and its beacons need allowing here.
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} ${GOOGLE_ADS} ${GOOGLE_TAG}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      // api.pwnedpasswords.com: the password leak checker sends only a 5-character SHA-1 prefix
      `connect-src 'self' https://api.pwnedpasswords.com ${GOOGLE_ADS} ${GOOGLE_TAG}`,
      `frame-src ${GOOGLE_ADS}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
]

const nextConfig: NextConfig = {
  images: {
    formats: ['image/webp', 'image/avif'],
  },
  async redirects() {
    return [
      // One canonical host. Vercel did this in its domain settings; on Hostinger
      // the app has to, or www serves a full duplicate of the site.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.bcryptgenerator.org' }],
        destination: 'https://bcryptgenerator.org/:path*',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
