import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { ApiAuthError, loginRequest, setSession } from '@/shared/auth'
import { LoginForm } from '@/shared/ui/login-form'
import type { LoginFormValues } from '@/shared/ui/login-form'

export function LoginPage() {
  const navigate = useNavigate()

  async function handleSubmit(values: LoginFormValues) {
    try {
      const session = await loginRequest(values)
      setSession(session)
      await navigate({ to: '/dashboard', replace: true })
    } catch (error) {
      if (error instanceof ApiAuthError) {
        toast.error(error.message)
        return
      }
      toast.error('Tidak dapat terhubung ke server. Periksa koneksi Anda.')
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <LoginForm onSubmit={handleSubmit} />
    </div>
  )
}
