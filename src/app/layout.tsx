import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Danq",
  description:
    "AI voice interviews. An AI interviewer asks your questions out loud, then scores each answer against your rubric with the candidate's own words as proof.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: "#1a1f2a",
              color: "#e7e9ee",
              border: "1px solid #2a303d",
              borderRadius: "10px",
              fontSize: "14px",
            },
            success: { iconTheme: { primary: "#c6f432", secondary: "#07080b" } },
            error: { iconTheme: { primary: "#f2716b", secondary: "#07080b" } },
          }}
        />
      </body>
    </html>
  );
}
