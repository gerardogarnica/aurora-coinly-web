import { Navigate, type RouteObject } from 'react-router-dom'
import { CATEGORIES_PATH, PROFILE_PATH, REGISTER_PATH } from '@/app/layout/nav-items'
import { LoginPage } from '@/features/auth/components/login-page'
import { ProfilePage } from '@/features/profile/components/profile-page'
import { HOME_PATH, LOGIN_PATH } from '@/shared/lib/return-to'
import { NotFoundPage } from './not-found-page'
import { ProtectedRoute } from './protected-route'
import { RouteError } from './route-error'
import { UpcomingPage } from './upcoming-page'

// From phase 1 on, each screen loads with `lazy`, in its own file.
export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      { path: LOGIN_PATH, element: <LoginPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { index: true, element: <Navigate to={HOME_PATH} replace /> },
          { path: HOME_PATH, element: <UpcomingPage title="Inicio" /> },
          { path: '/movimientos', element: <UpcomingPage title="Movimientos" /> },
          { path: REGISTER_PATH, element: <UpcomingPage title="Registrar" /> },
          { path: '/plan', element: <UpcomingPage title="Plan" /> },
          { path: '/cuentas', element: <UpcomingPage title="Cuentas" /> },
          { path: CATEGORIES_PATH, element: <UpcomingPage title="Categorías" /> },
          { path: PROFILE_PATH, element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
