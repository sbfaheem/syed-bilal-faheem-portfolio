import MotionEnhancements from './motion-enhancements';
import ClientScripts from './client-scripts';

export const metadata = {
  title: 'Syed Bilal Faheem | AI Automation, SaaS & Software Engineer',
  description: 'Explore AI appointment receptionists, custom SaaS, enterprise Sitecore development, Power BI and creative media by Syed Bilal Faheem.',
  icons: { icon: '/assets/favicon.svg' }
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#000000'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Work+Sans:wght@400;500;600&display=swap"
        />
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        {children}
        <MotionEnhancements />
        <ClientScripts />
      </body>
    </html>
  );
}
