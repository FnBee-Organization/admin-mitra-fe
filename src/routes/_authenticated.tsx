import { createFileRoute, redirect } from '@tanstack/react-router'

import { AuthenticatedLayout } from '@/app/layout'
import { isAuthenticated } from '@/shared/auth'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/' })
    }
  },
  component: AuthenticatedLayout,
})
