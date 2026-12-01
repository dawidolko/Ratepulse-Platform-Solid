/**
 * Picks the page component for the current address and wraps it in the
 * shared layout. Every page is its own HTML file, so this runs once per load.
 */

import type { JSX } from 'solid-js';
import { route } from './app-state.ts';
import { Layout } from './components/Layout.tsx';
import { CurrencyPage } from './pages/Currency.tsx';
import { GoldPage } from './pages/Gold.tsx';
import { HistoryPage } from './pages/History.tsx';
import { AccessibilityPage, DataPage, NotFoundPage, SupportPage } from './pages/Static.tsx';
import { TodayPage } from './pages/Today.tsx';
import { TripPage } from './pages/Trip.tsx';
import { WatchPage } from './pages/Watch.tsx';
import type { PageId } from './routes.ts';

const PAGES: Record<PageId, () => JSX.Element> = {
  today: TodayPage,
  history: HistoryPage,
  gold: GoldPage,
  trip: TripPage,
  watch: WatchPage,
  currency: CurrencyPage,
  data: DataPage,
  support: SupportPage,
  accessibility: AccessibilityPage,
  notFound: NotFoundPage,
};

export function App() {
  const Page = PAGES[route.page];
  return (
    <Layout>
      <Page />
    </Layout>
  );
}
