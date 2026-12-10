import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { WebSiteSchema, OrganizationSchema } from '@/components/seo/JsonLd'
import { Analytics } from '@vercel/analytics/next'
import { themeInitScript } from '@/lib/theme'

const GOOGLE_TAG_ID = 'GTM-5GQSJ2WP'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://bcryptgenerator.org'),
  title: {
    default: 'Bcrypt Generator — Free Online Bcrypt Hash Generator',
    template: '%s | BcryptGenerator.org',
  },
  description:
    'Free online bcrypt hash generator and verifier. Generate secure password hashes with adjustable salt rounds. Client-side only — your passwords never leave your browser.',
  keywords: [
    'bcrypt generator',
    'bcrypt hash generator',
    'online bcrypt',
    'bcrypt checker',
    'bcrypt verifier',
    'password hash generator',
    'bcrypt online',
    'hash password online',
    'bcrypt nodejs',
    'bcrypt php',
    'bcrypt python',
    'free bcrypt tool',
    'bcrypt hash online',
    'generate bcrypt hash',
    'bcrypt cost factor',
    'bcrypt salt rounds',
  ],
  authors: [{ name: 'BcryptGenerator.org', url: 'https://bcryptgenerator.org' }],
  creator: 'BcryptGenerator.org',
  publisher: 'BcryptGenerator.org',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://bcryptgenerator.org',
    siteName: 'BcryptGenerator.org',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'BcryptGenerator.org' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@bcryptgenerator',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  alternates: {
    canonical: 'https://bcryptgenerator.org',
    languages: { 'en': 'https://bcryptgenerator.org' },
  },
  category: 'technology',
  verification: {
    google: '4zYq5s4U-pnMEvSgAhBrlGx0Rsdt7LR7Ds_CXvdCWQk',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the theme script sets data-theme on <html> before React loads
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* Google tag (Google Analytics 4), as provided by Google */}
        <script async src={`https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`} />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());`,
          }}
        />
        <WebSiteSchema />
        <OrganizationSchema />
        {/* /favicon.ico comes from src/app/favicon.ico (Next.js adds that link automatically) */}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        <link rel="manifest" href="/site.webmanifest" />
        <meta name="theme-color" content="#2563eb" />
        {/* Google AdSense. Plain <script> rather than next/script: AdSense rejects the data-nscript attribute. */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4098284345817036"
          crossOrigin="anonymous"
        />
      </head>
      <body suppressHydrationWarning className="bg-slate-950 text-slate-100 min-h-screen flex flex-col font-sans antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        {/* Vercel Analytics only exists on Vercel; elsewhere its script 404s. */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  )
}
