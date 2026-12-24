import { createFileRoute } from '@tanstack/react-router'

import { ModifierMenuPage } from '@/pages/modifier-menu'

export const Route = createFileRoute('/_authenticated/modifier-menu')({
  component: ModifierMenuPage,
})
