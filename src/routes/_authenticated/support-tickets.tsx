import { createFileRoute } from '@tanstack/react-router'

import { SupportTicketsPage } from '@/pages/support-tickets'

export const Route = createFileRoute('/_authenticated/support-tickets')({
  component: SupportTicketsPage,
})
