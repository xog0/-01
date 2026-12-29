/** Print pages have no app chrome (sidebar, header). Each page checks permissions. */
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
