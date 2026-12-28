import { Navigate, type RouteObject } from 'react-router-dom'
import { CATEGORIES_PATH, PROFILE_PATH, REGISTER_PATH, TRANSACTIONS_PATH, WALLETS_PATH } from '@/app/layout/nav-items'
import { LoginPage } from '@/features/auth/components/login-page'
import { ProfilePage } from '@/features/profile/components/profile-page'
import { HOME_PATH, LOGIN_PATH } from '@/shared/lib/return-to'
import type { RouteHandle } from '@/app/layout/route-handle'
import { NotFoundPage } from './not-found-page'
import { ProtectedRoute } from './protected-route'
import { RouteError } from './route-error'
import { UpcomingPage } from './upcoming-page'

/** Each feature is its own file, downloaded the first time one of its screens opens. */
const categories = () => import('@/features/categories/pages')
const home = () => import('@/features/home/pages')
const transactions = () => import('@/features/transactions/pages')
const wallets = () => import('@/features/wallets/pages')

/** For a screen with its own way back: on a phone, the menu would only take its space. */
const FOCUSED: RouteHandle = { hideMobileNav: true }

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      { path: LOGIN_PATH, element: <LoginPage /> },
      {
        element: <ProtectedRoute />,
        HydrateFallback: () => null,
        children: [
          { index: true, element: <Navigate to={HOME_PATH} replace /> },
          { path: HOME_PATH, lazy: async () => ({ Component: (await home()).HomePage }) },
          {
            path: TRANSACTIONS_PATH,
            children: [
              { index: true, lazy: async () => ({ Component: (await transactions()).TransactionsPage }) },
              { path: 'pagar', handle: FOCUSED, lazy: async () => ({ Component: (await transactions()).PayPage }) },
              { path: ':id', lazy: async () => ({ Component: (await transactions()).TransactionsPage }) },
              {
                path: ':id/editar',
                handle: FOCUSED,
                lazy: async () => ({ Component: (await transactions()).EditTransactionPage }),
              },
              {
                path: ':id/confirmar',
                handle: FOCUSED,
                lazy: async () => ({ Component: (await transactions()).ConfirmPage }),
              },
            ],
          },
          {
            path: REGISTER_PATH,
            handle: FOCUSED,
            lazy: async () => ({ Component: (await transactions()).RegisterPage }),
          },
          { path: '/plan', element: <UpcomingPage title="Plan" /> },
          {
            path: WALLETS_PATH,
            children: [
              { index: true, lazy: async () => ({ Component: (await wallets()).WalletsPage }) },
              { path: 'metodos', lazy: async () => ({ Component: (await wallets()).WalletsPage }) },
              {
                path: 'transferir',
                handle: FOCUSED,
                lazy: async () => ({ Component: (await wallets()).TransferPage }),
              },
              {
                path: 'nueva',
                handle: FOCUSED,
                lazy: async () => ({ Component: (await wallets()).NewWalletPage }),
              },
              {
                path: 'metodos/nuevo',
                handle: FOCUSED,
                lazy: async () => ({ Component: (await wallets()).MethodFormPage }),
              },
              {
                path: 'metodos/:id/editar',
                handle: FOCUSED,
                lazy: async () => ({ Component: (await wallets()).MethodFormPage }),
              },
              { path: ':id', lazy: async () => ({ Component: (await wallets()).WalletsPage }) },
              {
                path: ':id/editar',
                handle: FOCUSED,
                lazy: async () => ({ Component: (await wallets()).EditWalletPage }),
              },
              {
                path: ':id/ajustar',
                handle: FOCUSED,
                lazy: async () => ({ Component: (await wallets()).AdjustBalancePage }),
              },
            ],
          },
          {
            path: CATEGORIES_PATH,
            handle: FOCUSED,
            children: [
              { index: true, lazy: async () => ({ Component: (await categories()).CategoriesPage }) },
              { path: 'nueva', lazy: async () => ({ Component: (await categories()).NewCategoryPage }) },
              { path: ':id', lazy: async () => ({ Component: (await categories()).CategoriesPage }) },
              { path: ':id/editar', lazy: async () => ({ Component: (await categories()).EditCategoryPage }) },
            ],
          },
          { path: PROFILE_PATH, element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
