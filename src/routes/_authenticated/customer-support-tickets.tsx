import { createFileRoute } from '@tanstack/react-router'

import { CustomerSupportTicketsPage } from '@/pages/customer-support-tickets'

export const Route = createFileRoute(
  '/_authenticated/customer-support-tickets',
)({
  component: CustomerSupportTicketsPage,
})
