import type { RouteObject } from 'react-router-dom';
import SupportRequestsPage from './pages/SupportRequestsPage';
import LearningPage from './pages/LearningPage';

export const supportRoutes: RouteObject[] = [
  { path: 'support', element: <SupportRequestsPage /> },
  // Aprender: tutoriales en video de OPOLARITY. Misma regla que Tickets y
  // Capacitaciones: solo sesión, fuera del sistema de permisos.
  // El id es opcional: con él, la pantalla abre ese tutorial (link para compartir).
  { path: 'support/aprender/:tutorialId?', element: <LearningPage /> },
];
