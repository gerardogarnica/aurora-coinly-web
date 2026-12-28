import { Navigate, type RouteObject } from 'react-router-dom'
import {
  CATEGORIES_PATH,
  PLAN_PATH,
  PROFILE_PATH,
  REGISTER_PATH,
  TRANSACTIONS_PATH,
  WALLETS_PATH,
} from '@/app/layout/nav-items'
import { LoginPage } from '@/features/auth/components/login-page'
import { ProfilePage } from '@/features/profile/components/profile-page'
import { HOME_PATH, LOGIN_PATH } from '@/shared/lib/return-to'
import type { RouteHandle } from '@/app/layout/route-handle'
import { NotFoundPage } from './not-found-page'
import { ProtectedRoute } from './protected-route'
import { RouteError } from './route-error'
import { RouteLoading } from './route-loading'

/** Each feature is its own file, downloaded the first time one of its screens opens. */
const categories = () => import('@/features/categories/pages')
const plan = () => import('@/features/plan/pages')
const home = () => import('@/features/home/pages')
const transactions = () => import('@/features/transactions/pages')
const wallets = () => import('@/features/wallets/pages')

/** Downloads the rest in advance, so opening a screen doesn't wait and works through a short disconnection. */
export function preloadScreens() {
  // One that fails is asked for again when its screen opens.
  void Promise.allSettled([home(), transactions(), wallets(), plan(), categories()])
}

/** For a screen with its own way back: on a phone, the menu would only take its space. */
const focused = (title?: string): RouteHandle => ({ title, hideMobileNav: true })

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      { path: LOGIN_PATH, handle: { title: 'Entrar' }, element: <LoginPage /> },
      {
        element: <ProtectedRoute />,
        HydrateFallback: RouteLoading,
        children: [
          {
            // Inside the shell, so the menu is still there when a screen breaks.
            errorElement: <RouteError />,
            children: [
              { index: true, element: <Navigate to={HOME_PATH} replace /> },
              {
                path: HOME_PATH,
                handle: { title: 'Inicio' },
                lazy: async () => ({ Component: (await home()).HomePage }),
              },
              {
                path: TRANSACTIONS_PATH,
                children: [
                  {
                    index: true,
                    handle: { title: 'Movimientos' },
                    lazy: async () => ({ Component: (await transactions()).TransactionsPage }),
                  },
                  {
                    path: 'pagar',
                    handle: focused('Pagar'),
                    lazy: async () => ({ Component: (await transactions()).PayPage }),
                  },
                  {
                    path: ':id',
                    handle: { title: 'Movimiento' },
                    lazy: async () => ({ Component: (await transactions()).TransactionsPage }),
                  },
                  {
                    path: ':id/editar',
                    handle: focused('Editar movimiento'),
                    lazy: async () => ({ Component: (await transactions()).EditTransactionPage }),
                  },
                  {
                    path: ':id/confirmar',
                    handle: focused('Confirmar movimiento'),
                    lazy: async () => ({ Component: (await transactions()).ConfirmPage }),
                  },
                ],
              },
              {
                path: REGISTER_PATH,
                handle: focused('Registrar un movimiento'),
                lazy: async () => ({ Component: (await transactions()).RegisterPage }),
              },
              {
                path: PLAN_PATH,
                children: [
                  {
                    index: true,
                    handle: { title: 'Plan del mes' },
                    lazy: async () => ({ Component: (await plan()).PlanPage }),
                  },
                  {
                    path: 'ingreso',
                    handle: focused('Ingreso esperado'),
                    lazy: async () => ({ Component: (await plan()).IncomePage }),
                  },
                  {
                    path: 'presupuestos',
                    handle: { title: 'Presupuestos' },
                    lazy: async () => ({ Component: (await plan()).BudgetsPage }),
                  },
                  {
                    path: 'presupuestos/nuevo',
                    handle: focused('Agregar presupuesto'),
                    lazy: async () => ({ Component: (await plan()).NewBudgetPage }),
                  },
                  {
                    path: 'presupuestos/:id',
                    handle: focused('Presupuesto'),
                    lazy: async () => ({ Component: (await plan()).EditBudgetPage }),
                  },
                  {
                    path: 'metas/nueva',
                    handle: focused('Agregar meta'),
                    lazy: async () => ({ Component: (await plan()).NewGoalPage }),
                  },
                  {
                    path: 'metas/:id',
                    handle: focused('Meta'),
                    lazy: async () => ({ Component: (await plan()).EditGoalPage }),
                  },
                  {
                    path: 'ahorro',
                    handle: { title: 'Ahorro del mes' },
                    lazy: async () => ({ Component: (await plan()).SavingsPage }),
                  },
                  {
                    path: 'ahorro/nuevo',
                    handle: focused('Agregar aporte'),
                    lazy: async () => ({ Component: (await plan()).NewContributionPage }),
                  },
                  {
                    path: 'ahorro/:id',
                    handle: focused('Aporte'),
                    lazy: async () => ({ Component: (await plan()).EditContributionPage }),
                  },
                ],
              },
              {
                path: WALLETS_PATH,
                children: [
                  {
                    index: true,
                    handle: { title: 'Cuentas' },
                    lazy: async () => ({ Component: (await wallets()).WalletsPage }),
                  },
                  {
                    path: 'metodos',
                    handle: { title: 'Métodos de pago' },
                    lazy: async () => ({ Component: (await wallets()).WalletsPage }),
                  },
                  {
                    path: 'transferir',
                    handle: focused('Transferir'),
                    lazy: async () => ({ Component: (await wallets()).TransferPage }),
                  },
                  {
                    path: 'nueva',
                    handle: focused('Nueva cuenta'),
                    lazy: async () => ({ Component: (await wallets()).NewWalletPage }),
                  },
                  {
                    path: 'metodos/nuevo',
                    handle: focused('Nuevo método de pago'),
                    lazy: async () => ({ Component: (await wallets()).MethodFormPage }),
                  },
                  {
                    path: 'metodos/:id/editar',
                    handle: focused('Editar método de pago'),
                    lazy: async () => ({ Component: (await wallets()).MethodFormPage }),
                  },
                  {
                    path: ':id',
                    handle: { title: 'Cuenta' },
                    lazy: async () => ({ Component: (await wallets()).WalletsPage }),
                  },
                  {
                    path: ':id/editar',
                    handle: focused('Editar cuenta'),
                    lazy: async () => ({ Component: (await wallets()).EditWalletPage }),
                  },
                  {
                    path: ':id/ajustar',
                    handle: focused('Ajustar saldo'),
                    lazy: async () => ({ Component: (await wallets()).AdjustBalancePage }),
                  },
                ],
              },
              {
                path: CATEGORIES_PATH,
                handle: focused(),
                children: [
                  {
                    index: true,
                    handle: { title: 'Categorías' },
                    lazy: async () => ({ Component: (await categories()).CategoriesPage }),
                  },
                  {
                    path: 'nueva',
                    handle: { title: 'Nueva categoría' },
                    lazy: async () => ({ Component: (await categories()).NewCategoryPage }),
                  },
                  {
                    path: ':id',
                    handle: { title: 'Categoría' },
                    lazy: async () => ({ Component: (await categories()).CategoriesPage }),
                  },
                  {
                    path: ':id/editar',
                    handle: { title: 'Editar categoría' },
                    lazy: async () => ({ Component: (await categories()).EditCategoryPage }),
                  },
                ],
              },
              { path: PROFILE_PATH, handle: { title: 'Tu perfil' }, element: <ProfilePage /> },
              { path: '*', handle: { title: 'Página no encontrada' }, element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]
