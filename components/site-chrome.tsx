'use client';
import { usePathname } from 'next/navigation';
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname.startsWith('/bioai') ? null : children;
}
