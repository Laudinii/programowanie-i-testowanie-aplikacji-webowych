import type { Metadata } from "next";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Mini-sklep", template: "%s | Mini-sklep" },
  description: "Projekt zaliczeniowy: programowanie i testowanie aplikacji webowych",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl">
      {/* break-words: długie słowo, np. w nazwie produktu, nie może poszerzyć strony na telefonie.
          Elementy flex i grid z takim tekstem potrzebują jeszcze min-w-0. */}
      <body className="bg-stone-50 break-words text-stone-900">
        <Header />
        <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
