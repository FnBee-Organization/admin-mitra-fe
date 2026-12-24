import { createFileRoute, redirect } from '@tanstack/react-router'

import { LoginPage } from '@/pages/login'
import { isAuthenticated } from '@/shared/auth'

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    if (isAuthenticated()) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: LoginPage,
})
