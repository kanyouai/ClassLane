import type { Metadata } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { AcademyBrandProvider } from "@/components/brand/logo";
import { academyTheme, getAcademyBrand } from "@/lib/academy-brand";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getAcademyBrand();
  const title = name ? `${name} | ClassLane by KanyouAI` : "ClassLane by KanyouAI";
  return {
    title: { default: title, template: `%s | ${title}` },
    applicationName: "ClassLane",
    description: "School operations for tutoring centres and small academies. Schedule sessions, record attendance, share materials, and publish assessment results.",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { name, logoUrl, primary, accent } = await getAcademyBrand();
  return (
    <html lang="en" className={`${inter.variable} ${bricolage.variable} h-full antialiased`} style={academyTheme(primary, accent)}>
      <body className="min-h-full flex flex-col font-sans">
        <AcademyBrandProvider brand={{ name, logoUrl }}>{children}</AcademyBrandProvider>
      </body>
    </html>
  );
}
