import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mini-sklep",
  description: "Projekt zaliczeniowy: programowanie i testowanie aplikacji webowych",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}
