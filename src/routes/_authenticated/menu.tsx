import { createFileRoute } from '@tanstack/react-router'

import { MenuPage } from '@/pages/menu'

export const Route = createFileRoute('/_authenticated/menu')({
  component: MenuPage,
})
