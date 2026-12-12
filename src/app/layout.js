
import "./globals.css";
import Sidebar from "./Sidebar";

export const metadata = {
  title: "MICS Chess Management",
  description: "Управління учнями, абонементами та оплатами",
};

export default function RootLayout({ children }) {
  return (
    <html lang="uk">
      <body>
        <div className="shell">
          <Sidebar />
          <section className="content">
            {children}
          </section>
        </div>
      </body>
    </html>
  );
}
