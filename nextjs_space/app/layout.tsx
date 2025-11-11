
export const dynamic = "force-dynamic"

import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/providers"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || 'http://localhost:3000'),
  title: {
    default: "DELFOS - Plataforma de Trading Inteligente",
    template: "%s | DELFOS"
  },
  description: "Sistema automatizado de day trading que opera até 100 pares de criptomoedas simultaneamente com assistência de IA. Baixo risco, alta frequência, lucros consistentes.",
  keywords: ["trading", "criptomoedas", "bitcoin", "AI", "automação", "day trading", "DELFOS"],
  authors: [{ name: "DELFOS Platform" }],
  creator: "DELFOS Platform",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    title: "DELFOS - Plataforma de Trading Inteligente",
    description: "Sistema automatizado de day trading com IA para criptomoedas. Opere até 100 ativos simultaneamente com gestão avançada de risco.",
    siteName: "DELFOS",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "DELFOS Trading Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DELFOS - Plataforma de Trading Inteligente",
    description: "Sistema automatizado de day trading com IA para criptomoedas",
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
