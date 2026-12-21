
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "EasyEPI | EPI Management System",
    template: "%s | EasyEPI",
  },
  description:
    "EasyEPI - ডিজিটাল EPI Management System। শিশু, মহিলা ও কিশোরী নিবন্ধন এবং টিকাদান তথ্য ব্যবস্থাপনা।",
  applicationName: "EasyEPI",
  icons: {
  icon: "/favicon.ico",
  shortcut: "/favicon.ico",
  apple: "/easyepi-icon.png",
},
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="bn"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
