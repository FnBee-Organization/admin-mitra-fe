import { createFileRoute } from '@tanstack/react-router'

import { TableSessionsPage } from '@/pages/table-sessions'

export const Route = createFileRoute('/_authenticated/table-sessions')({
  component: TableSessionsPage,
})
