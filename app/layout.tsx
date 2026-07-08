import type { Metadata } from "next";
import { Space_Grotesk, Noto_Sans_JP } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });
const notoSansJP = Noto_Sans_JP({ subsets: ["latin"], variable: "--font-noto-sans-jp" });

export const metadata: Metadata = {
  title: "QR デザイナー",
  description: "URLを入力してデザイン性の高いQRコードを生成。形状・カラー・ロゴをカスタマイズしてSVG/PNGでダウンロード。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className={`${spaceGrotesk.variable} ${notoSansJP.variable}`}>{children}</body>
    </html>
  );
}
