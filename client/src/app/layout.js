import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
});

export const metadata = {
  title: "EduCenter - Quản Lý Trung Tâm Dạy Thêm",
  description: "Phần mềm quản lý trung tâm dạy thêm đa cơ sở - Quản lý phòng học, học viên, giáo viên, tài chính",
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="font-sans">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
