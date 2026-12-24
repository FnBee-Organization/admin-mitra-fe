import { createFileRoute } from '@tanstack/react-router'

import { RolePage } from '@/pages/roles'

export const Route = createFileRoute('/_authenticated/roles')({
  component: RolePage,
})
