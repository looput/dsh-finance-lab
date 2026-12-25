import "./globals.css";
export const metadata = {
  title: "FinPilot · 金融智能终端",
  description: "网页驱动的金融研究工作台",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
