import { Providers } from '@/components/providers/Providers'
import '@/css/style.css'
import '@/css/home.css'
import { Metadata } from 'next'
import {
  Cormorant_Garamond,
  IBM_Plex_Sans,
  JetBrains_Mono,
} from 'next/font/google'

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-display',
})

const ibmPlex = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-mono',
})

const title = 'Pristian Budi Dharmawan, Backend Engineer'
const description =
  'Backend engineer with almost 3 years in healthcare and pharma software: system architecture, software engineering and DevOps.'

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: 'website' },
  robots: { index: true, follow: true },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${ibmPlex.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning style={{ margin: 0 }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
