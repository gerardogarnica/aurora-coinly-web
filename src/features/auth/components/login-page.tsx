import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth.store'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/text-field'
import { getErrorMessage } from '@/shared/api/error-message'
import { getSafeReturnTo, HOME_PATH, RETURN_TO_PARAM } from '@/shared/lib/return-to'
import { useLogin } from '../hooks/use-login'
import { loginSchema, type LoginForm } from '../schemas/login.schema'
import { LoginCoins } from './login-coins'

export function LoginPage() {
  const hasSession = useAuthStore((state) => state.user !== null)
  const [searchParams] = useSearchParams()

  if (hasSession) return <Navigate to={getSafeReturnTo(searchParams.get(RETURN_TO_PARAM)) ?? HOME_PATH} replace />

  return (
    <main className="flex flex-1 flex-col lg:flex-row">
      <section className="overflow-hidden bg-patina lg:flex lg:w-1/2 lg:flex-col lg:p-10">
        <div className="flex items-center justify-between gap-4 px-5 py-6 lg:flex-1 lg:flex-col lg:items-start lg:p-0">
          <div className="lg:order-last">
            <h1 className="text-5xl font-extrabold tracking-tight lg:text-8xl">Coinly</h1>
            <p className="mt-1 max-w-52 text-lg text-balance leading-snug font-medium lg:mt-3 lg:max-w-md lg:text-2xl">
              Cuánto te queda, en qué se te va y qué viene.
            </p>
          </div>
          <div className="lg:hidden">
            <LoginCoins width={132} />
          </div>
          <div className="hidden flex-1 place-items-center self-center lg:grid">
            <LoginCoins width={500} />
          </div>
        </div>
      </section>
      <section className="flex flex-1 justify-center px-5 pt-8 pb-10 lg:items-center">
        <LoginFields />
      </section>
    </main>
  )
}

function LoginFields() {
  const { mutate: login, isPending, error } = useLogin()
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

  const Icon = showPassword ? EyeOff : Eye

  return (
    <form noValidate onSubmit={handleSubmit((values) => login(values))} className="flex w-full max-w-sm flex-col gap-5">
      <h2 className="text-2xl font-extrabold lg:text-4xl">Entra a tu cuenta</h2>

      {error && (
        <p role="alert" className="rounded-3xl border-2 border-exceso bg-exceso-claro px-5 py-3 font-semibold text-exceso">
          {getErrorMessage(error)}
        </p>
      )}

      <TextField
        label="Correo"
        type="email"
        autoComplete="email"
        inputMode="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <TextField
        label="Contraseña"
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        error={errors.password?.message}
        action={
          <button
            type="button"
            aria-label={showPassword ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
            onClick={() => setShowPassword((shown) => !shown)}
            className="grid size-11 place-items-center rounded-full hover:bg-patina-clara"
          >
            <Icon aria-hidden="true" size={21} />
          </button>
        }
        {...register('password')}
      />

      <Button type="submit" variant="principal" size="lg" disabled={isPending} className="mt-2 w-full">
        {isPending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  )
}
