import type { Metadata } from "next";
import { Inter, Newsreader, Source_Code_Pro } from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const sourceCode = Source_Code_Pro({
  variable: "--font-source-code",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "Nkili Jović — Romancier",
  description:
    "Nkili Jović, romancier. Auteur de « Désolé… ou presque » et de « Derrière le mur ». Lisez et écoutez ses ouvrages.",
  // Le « ć » de Jović, accent vermillon. Le SVG s'adapte aux onglets clairs et
  // sombres ; le .ico sert de repli aux navigateurs qui ne lisent pas le SVG.
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${newsreader.variable} ${inter.variable} ${sourceCode.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
