import "@fontsource-variable/manrope";
import "./globals.css";
export const metadata = {
  title: "VietNest — аренда жилья во Вьетнаме",
  description: "Поиск квартир, домов и вилл в шести городах Вьетнама",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
