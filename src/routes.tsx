import HomePage from './pages/HomePage';
import ItinerariesPage from './pages/ItinerariesPage';
import ItineraryDetailPage from './pages/ItineraryDetailPage';
import RemindersPage from './pages/RemindersPage';
import RecommendationsPage from './pages/RecommendationsPage';
import type { ReactNode } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: '首页',
    path: '/',
    element: <HomePage />
  },
  {
    name: '行程总览',
    path: '/itineraries',
    element: <ItinerariesPage />
  },
  {
    name: '行程详情',
    path: '/itinerary/:id',
    element: <ItineraryDetailPage />
  },
  {
    name: '监控与提醒',
    path: '/reminders',
    element: <RemindersPage />
  },
  {
    name: '空档期推荐',
    path: '/recommendations',
    element: <RecommendationsPage />
  }
];

export default routes;
