import type { Metadata } from 'next';
import localFont from 'next/font/local';
import '@fontsource/noto-serif-kr/700.css';
import './globals.css';
import { sitePath } from '@/lib/site';
const font = localFont({
  src: '../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
  weight: '45 920',
  display: 'swap',
});
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_ORIGIN || 'https://kodaeung12.github.io'),
  icons: { icon: sitePath('/pencil.svg') },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  // Hide the static A sample until the browser has selected the requested group.
  const guard =
    "if (new URLSearchParams(location.search).get('group')==='B'||new URLSearchParams(location.search).has('case')) document.documentElement.setAttribute('data-pending-sample','')";
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: guard }} />
      </head>
      <body className={font.className}>{children}</body>
    </html>
  );
}
