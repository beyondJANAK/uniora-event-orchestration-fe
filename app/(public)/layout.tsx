import PublicNavbar from "@/components/public-navbar";
import PublicFooter from "@/components/public-footer";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="public-page">
      <PublicNavbar />
      <main className="public-page__content">{children}</main>
      <PublicFooter />
    </div>
  );
}
