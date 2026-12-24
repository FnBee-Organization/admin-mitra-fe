import { createFileRoute } from '@tanstack/react-router'

import { OutletPage } from '@/pages/outlets'

export const Route = createFileRoute('/_authenticated/outlets')({
  component: OutletPage,
})
