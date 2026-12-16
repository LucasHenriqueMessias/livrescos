import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import StarryBackground from "@/components/layout/StarryBackground";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const siteDescription =
  "Resenhas literárias, diário de leitura, parcerias com autores e indicações de livros. Um refúgio para quem lê com o coração, por Livia.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Livrescos | Blog literário de Livia",
    template: "%s | Livrescos",
  },
  description: siteDescription,
  applicationName: "Livrescos",
  authors: [{ name: "Livia" }],
  creator: "Livia",
  keywords: [
    "blog literário",
    "resenhas de livros",
    "diário de leitura",
    "fantasia",
    "romance",
    "livros nacionais",
    "Livia",
    "livrescos",
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: siteUrl,
    siteName: "Livrescos",
    title: "Livrescos | Blog literário de Livia",
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: "Livrescos | Blog literário de Livia",
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#060B19",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-dvh bg-night font-sans text-ink antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-gold focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-night"
        >
          Pular para o conteúdo
        </a>

        <StarryBackground />

        <div className="relative z-10 flex min-h-dvh flex-col">{children}</div>
      </body>
    </html>
  );
}
