import { apiRequest } from './client'

export type AdminInfo = {
  module: string
  name: string
  description: string
}

export type AdminSubscription = {
  plan_code: string
  plan_name: string
  status: string
  expires_at: string | null
}

export type AdminLimits = {
  max_outlets: number
  max_users: number
}

export type AdminProfile = {
  code: string
  domain: string
  business_name: string
  owner_name: string
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  province: string | null
  postal_code: string | null
  logo_url: string | null
  timezone: string
  currency: string
  subscription: AdminSubscription | null
  limits: AdminLimits
  features: string[]
}

export type UpdateAdminProfilePayload = {
  business_name: string
  owner_name: string
  phone: string
  address: string
  city: string
  province: string
  postal_code: string
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export type OpeningHourRange = {
  open: string
  close: string
}

export type OpeningHours = Record<DayKey, OpeningHourRange | null>

export type AdminSettings = {
  tax_percent: number
  tax_included: boolean
  service_charge_percent: number
  payment_methods: string[]
  platform_channels?: string[]
  receipt_header: string | null
  receipt_footer: string | null
  opening_hours: OpeningHours
}

export type UpdateAdminSettingsPayload = {
  tax_percent: number
  tax_included: boolean
  service_charge_percent: number
  payment_methods: string[]
  platform_channels: string[]
  receipt_header: string
  receipt_footer: string
  opening_hours: OpeningHours
}

export type AdminOutlet = {
  id: string
  code: string
  name: string
  address: string | null
  phone: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type AdminOutletMeta = {
  active_count: number
  active_limit: number
}

export type CreateAdminOutletPayload = {
  code: string
  name: string
  address: string
  phone: string
  is_active: boolean
}

export type UpdateAdminOutletPayload = {
  name: string
  is_active: boolean
}

export type AdminMenuCategory = {
  id: string
  name: string
  description: string | null
  sort_order: number
  is_active: boolean
  menus_count: number
  created_at: string
  updated_at: string
}

export type CreateAdminMenuCategoryPayload = {
  name: string
  description: string
  is_active: boolean
}

export type UpdateAdminMenuCategoryPayload = {
  name?: string
  sort_order?: number
}

export type AdminModifierOption = {
  id: string
  name: string
  price_delta: number
  is_available: boolean
}

export type AdminModifierGroup = {
  id: string
  name: string
  min_select: number
  max_select: number
  is_active: boolean
  options: AdminModifierOption[]
}

export type CreateAdminModifierOptionPayload = {
  name: string
  price_delta: number
  is_available: boolean
}

export type CreateAdminModifierGroupPayload = {
  name: string
  min_select: number
  max_select: number
  is_active: boolean
  options: CreateAdminModifierOptionPayload[]
}

export type UpdateAdminModifierGroupPayload = {
  name?: string
  max_select?: number
}

export type UpdateAdminModifierOptionPayload = {
  is_available: boolean
}

export type AdminMenu = {
  id: string
  category_id: string
  sku: string
  name: string
  description: string | null
  price: number
  is_available: boolean
  is_active: boolean
  prep_time_min: number
  image_url?: string | null
  category?: AdminMenuCategory | null
  modifier_groups?: AdminModifierGroup[]
  outlet_overrides?: AdminMenuOutletOverride[]
  channel_prices?: AdminMenuChannelPrice[]
  created_at?: string
  updated_at?: string
}

export type AdminMenuOutletOverride = {
  outlet_id: string
  outlet_name?: string
  price_override: number | null
  is_available: boolean
}

export type AdminMenuChannelPrice = {
  channel: 'GOFOOD' | 'GRABFOOD' | 'SHOPEEFOOD'
  price: number
  is_available: boolean
}

export type AdminMenuPaginationMeta = {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
}

export type AdminMenuList = {
  data: AdminMenu[]
  links?: {
    first: string | null
    last: string | null
    prev: string | null
    next: string | null
  }
  meta: AdminMenuPaginationMeta
}

export type CreateAdminMenuPayload = {
  category_id: string
  sku: string
  name: string
  description: string
  price: number
  is_available: boolean
  is_active: boolean
  prep_time_min: number
}

export type UpdateAdminMenuPayload = {
  category_id?: string
  sku?: string
  name?: string
  description?: string
  price?: number
  is_available?: boolean
  is_active?: boolean
  prep_time_min?: number
}

export type AdminMenuOutletPayload = {
  price_override: number | null
  is_available: boolean
}

export type AdminMenuChannelPayload = {
  price: number
  is_available: boolean
}

export type AdminTableActiveSession = {
  id: string
  guest_count: number
  opened_at: string
  status?: string
}

export type AdminTable = {
  id: string
  outlet_id?: string
  outlet_name?: string
  outlet?: AdminStaffOutlet | null
  table_number: string
  capacity: number
  is_active: boolean
  qr_url?: string | null
  qr_token?: string | null
  active_session?: AdminTableActiveSession | null
  created_at?: string
  updated_at?: string
}

export type AdminTableSessionOutletRef =
  | string
  | {
      id?: string
      code?: string | null
      name?: string | null
    }

export type AdminTableSession = {
  id: string
  table_id?: string | null
  table_number?: string | null
  table?: {
    id?: string
    table_number?: string | null
    outlet_id?: string | null
    outlet_name?: string | null
    outlet?: AdminTableSessionOutletRef | null
  } | null
  outlet_id?: string | null
  outlet_name?: string | null
  outlet?: AdminTableSessionOutletRef | null
  guest_count?: number
  opened_at?: string | null
  closed_at?: string | null
  status?: string | null
  unpaid_total?: number
}

export type AdminSupportTicketStatus =
  | string
  | {
      name?: string
      slug?: string
    }

export type AdminSupportTicketMessage = {
  id?: string | number
  sender_type?: string
  sender_name?: string | null
  body?: string | null
  message?: string | null
  created_at?: string | null
}

export type AdminSupportTicket = {
  support_number: string
  subject: string
  category?: string | null
  priority?: string | null
  status?: AdminSupportTicketStatus | null
  created_at?: string | null
  updated_at?: string | null
  messages?: AdminSupportTicketMessage[]
}

export type AdminSupportTicketDetail = {
  ticket: AdminSupportTicket
  messages: AdminSupportTicketMessage[]
}

export type CreateAdminSupportTicketPayload = {
  subject: string
  category: string
  priority: string
  body: string
}

const ADMIN_CUSTOMER_SUPPORT_TICKET_STATUSES = [
  'OPEN',
  'IN_PROGRESS',
  'WAITING_CUSTOMER',
  'RESOLVED',
  'CLOSED',
] as const

const ADMIN_CUSTOMER_SUPPORT_TICKET_PRIORITIES = [
  'LOW',
  'NORMAL',
  'HIGH',
  'URGENT',
] as const

const ADMIN_CUSTOMER_SUPPORT_TICKET_CATEGORIES = [
  'BUG',
  'BILLING',
  'ACCOUNT',
  'FEATURE_REQUEST',
  'OTHER',
] as const

export type AdminCustomerSupportTicketStatus =
  (typeof ADMIN_CUSTOMER_SUPPORT_TICKET_STATUSES)[number]

export type AdminCustomerSupportTicketPriority =
  (typeof ADMIN_CUSTOMER_SUPPORT_TICKET_PRIORITIES)[number]

export type AdminCustomerSupportTicketCategory =
  (typeof ADMIN_CUSTOMER_SUPPORT_TICKET_CATEGORIES)[number] | (string & {})

export type AdminCustomerSupportTicketRequester = {
  id: string | null
  name: string
  email: string | null
  phone: string | null
}

export type AdminCustomerSupportTicketAssignee = {
  id: string
  name: string
}

export type AdminCustomerSupportTicketMessage = {
  id: string | number
  ticket_id?: string
  author_type: string
  author_id?: string | null
  author_name: string
  body: string
  is_internal: boolean
  created_at: string | null
}

export type AdminCustomerSupportTicket = {
  id: string
  number: string
  subject: string
  category: AdminCustomerSupportTicketCategory
  priority: AdminCustomerSupportTicketPriority
  status: AdminCustomerSupportTicketStatus
  requester_type: string
  requester: AdminCustomerSupportTicketRequester
  assignee: AdminCustomerSupportTicketAssignee | null
  last_activity_at: string | null
  resolved_at: string | null
  closed_at: string | null
  created_at: string | null
  messages?: AdminCustomerSupportTicketMessage[]
}

export type AdminCustomerSupportTicketDetail = AdminCustomerSupportTicket & {
  messages: AdminCustomerSupportTicketMessage[]
}

export type AdminCustomerSupportTicketPaginationMeta = {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
}

export type AdminCustomerSupportTicketList = {
  data: AdminCustomerSupportTicket[]
  meta: AdminCustomerSupportTicketPaginationMeta
}

export type AdminCustomerSupportTicketListParams = {
  page?: number
  perPage?: number
  status?: AdminCustomerSupportTicketStatus
  priority?: AdminCustomerSupportTicketPriority
}

export type UpdateAdminCustomerSupportTicketPayload = {
  status?: AdminCustomerSupportTicketStatus
  priority?: AdminCustomerSupportTicketPriority
}

export type ReplyAdminCustomerSupportTicketPayload = {
  body: string
  is_internal?: boolean
}

export type CreateAdminTablePayload = {
  outlet_id: string
  table_number: string
  capacity: number
  is_active: boolean
}

export type BulkCreateAdminTablePayload = {
  outlet_id: string
  prefix: string
  from: number
  to: number
  capacity: number
}

export type UpdateAdminTablePayload = {
  table_number?: string
  capacity?: number
  is_active?: boolean
}

export type AdminStaffRole = {
  code: string
  name: string
}

export type AdminStaffOutlet = {
  id: string
  code: string
  name: string
}

export type AdminStaff = {
  id: string
  username: string
  email: string
  full_name: string
  phone: string | null
  is_active: boolean
  outlet: AdminStaffOutlet | null
  roles: AdminStaffRole[]
  last_login_at: string | null
  created_at: string
  updated_at: string
}

export type AdminStaffPaginationMeta = {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
  active_count: number
  active_limit: number
}

export type AdminStaffList = {
  data: AdminStaff[]
  links: {
    first: string | null
    last: string | null
    prev: string | null
    next: string | null
  }
  meta: AdminStaffPaginationMeta
}

export type CreateAdminStaffPayload = {
  username: string
  email: string
  full_name: string
  phone: string
  password: string
  outlet_id: string | null
  roles: string[]
  is_active: boolean
}

export type UpdateAdminStaffPayload = {
  full_name: string
  roles: string[]
  is_active: boolean
}

export type AdminPermission = {
  code: string
  name: string
  module: string
  grantable: boolean
}

export type AdminRole = {
  id: string
  code: string
  name: string
  description: string
  is_system: boolean
  permissions: string[]
  users_count: number
  created_at: string
}

export type CreateAdminRolePayload = {
  name: string
  description: string
  permissions: string[]
}

export type UpdateAdminRolePayload = {
  permissions: string[]
}

type DataEnvelope<T> = {
  data: T
}

function unwrapData<T>(response: DataEnvelope<T> | T): T {
  if (response !== null && typeof response === 'object' && 'data' in response) {
    return response.data
  }
  return response
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function parseAdminSupportTicketMessage(
  value: unknown,
): AdminSupportTicketMessage {
  if (!isRecord(value)) {
    throw new Error('Respons percakapan tiket tidak valid.')
  }
  const body =
    typeof value.body === 'string'
      ? value.body
      : typeof value.message === 'string'
        ? value.message
        : null
  if (body === null) {
    throw new Error('Pesan pada percakapan tiket tidak valid.')
  }

  const senderType =
    typeof value.author_type === 'string'
      ? value.author_type
      : typeof value.sender_type === 'string'
        ? value.sender_type
        : undefined
  const senderName =
    typeof value.author_name === 'string'
      ? value.author_name
      : typeof value.sender_name === 'string'
        ? value.sender_name
        : isRecord(value.author) && typeof value.author.name === 'string'
          ? value.author.name
          : isRecord(value.sender) && typeof value.sender.name === 'string'
            ? value.sender.name
            : null

  return {
    id:
      typeof value.id === 'string' || typeof value.id === 'number'
        ? value.id
        : undefined,
    sender_type: senderType,
    sender_name: senderName,
    body,
    created_at: typeof value.created_at === 'string' ? value.created_at : null,
  }
}

function parseAdminSupportTicket(value: unknown): AdminSupportTicket {
  if (!isRecord(value) || typeof value.subject !== 'string') {
    throw new Error('Respons tiket bantuan tidak valid.')
  }
  const ticketNumber = [
    value.number,
    value.partner_ticket_number,
    value.support_number,
    value.ticket_number,
  ].find((candidate): candidate is string => {
    return typeof candidate === 'string' && candidate.trim().length > 0
  })
  if (!ticketNumber) {
    throw new Error('Respons tiket tidak menyertakan nomor tiket.')
  }

  let status: AdminSupportTicketStatus | null | undefined
  if (typeof value.status === 'string' || value.status === null) {
    status = value.status
  } else if (isRecord(value.status)) {
    status = {
      name:
        typeof value.status.name === 'string' ? value.status.name : undefined,
      slug:
        typeof value.status.slug === 'string' ? value.status.slug : undefined,
    }
  }

  let messages: AdminSupportTicketMessage[] | undefined
  if (value.messages !== undefined) {
    if (!Array.isArray(value.messages)) {
      throw new Error('Respons percakapan tiket tidak valid.')
    }
    messages = value.messages.map(parseAdminSupportTicketMessage)
  }

  const updatedAt =
    typeof value.updated_at === 'string'
      ? value.updated_at
      : typeof value.last_activity_at === 'string'
        ? value.last_activity_at
        : null

  return {
    support_number: ticketNumber,
    subject: value.subject,
    category: typeof value.category === 'string' ? value.category : null,
    priority: typeof value.priority === 'string' ? value.priority : null,
    status,
    created_at: typeof value.created_at === 'string' ? value.created_at : null,
    updated_at: updatedAt,
    messages,
  }
}

function parseCustomerSupportTicketStatus(
  value: unknown,
): AdminCustomerSupportTicketStatus {
  if (
    typeof value === 'string' &&
    (ADMIN_CUSTOMER_SUPPORT_TICKET_STATUSES as readonly string[]).includes(
      value,
    )
  ) {
    return value as AdminCustomerSupportTicketStatus
  }
  throw new Error('Status tiket pelanggan tidak valid.')
}

function parseCustomerSupportTicketPriority(
  value: unknown,
): AdminCustomerSupportTicketPriority {
  if (
    typeof value === 'string' &&
    (ADMIN_CUSTOMER_SUPPORT_TICKET_PRIORITIES as readonly string[]).includes(
      value,
    )
  ) {
    return value as AdminCustomerSupportTicketPriority
  }
  throw new Error('Prioritas tiket pelanggan tidak valid.')
}

function parseCustomerSupportTicketCategory(
  value: unknown,
): AdminCustomerSupportTicketCategory {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim()
  }
  throw new Error('Kategori tiket pelanggan tidak valid.')
}

function parseCustomerSupportTicketRequester(
  value: unknown,
): AdminCustomerSupportTicketRequester {
  if (value === null || value === undefined) {
    return {
      id: null,
      name: 'Pelanggan',
      email: null,
      phone: null,
    }
  }
  if (!isRecord(value) || typeof value.name !== 'string') {
    throw new Error('Pemohon tiket pelanggan tidak valid.')
  }

  return {
    id: typeof value.id === 'string' ? value.id : null,
    name: value.name,
    email: typeof value.email === 'string' ? value.email : null,
    phone: typeof value.phone === 'string' ? value.phone : null,
  }
}

function parseCustomerSupportTicketAssignee(
  value: unknown,
): AdminCustomerSupportTicketAssignee | null {
  if (value === null || value === undefined) return null
  if (!isRecord(value) || typeof value.id !== 'string') {
    throw new Error('Petugas tiket pelanggan tidak valid.')
  }
  const name =
    typeof value.full_name === 'string'
      ? value.full_name
      : typeof value.name === 'string'
        ? value.name
        : null
  if (!name) {
    throw new Error('Petugas tiket pelanggan tidak valid.')
  }

  return { id: value.id, name }
}

function parseCustomerSupportTicketMessage(
  value: unknown,
): AdminCustomerSupportTicketMessage {
  if (
    !isRecord(value) ||
    (typeof value.id !== 'string' && typeof value.id !== 'number') ||
    typeof value.author_type !== 'string' ||
    typeof value.author_name !== 'string' ||
    typeof value.body !== 'string'
  ) {
    throw new Error('Pesan tiket pelanggan tidak valid.')
  }

  return {
    id: value.id,
    ticket_id:
      typeof value.ticket_id === 'string' ? value.ticket_id : undefined,
    author_type: value.author_type,
    author_id: typeof value.author_id === 'string' ? value.author_id : null,
    author_name: value.author_name,
    body: value.body,
    is_internal: value.is_internal === true,
    created_at: typeof value.created_at === 'string' ? value.created_at : null,
  }
}

function parseAdminCustomerSupportTicket(
  value: unknown,
): AdminCustomerSupportTicket {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.number !== 'string' ||
    !value.number.trim() ||
    typeof value.subject !== 'string' ||
    typeof value.requester_type !== 'string'
  ) {
    throw new Error('Respons tiket pelanggan tidak valid.')
  }

  let messages: AdminCustomerSupportTicketMessage[] | undefined
  if (value.messages !== undefined) {
    if (!Array.isArray(value.messages)) {
      throw new Error('Percakapan tiket pelanggan tidak valid.')
    }
    messages = value.messages.map(parseCustomerSupportTicketMessage)
  }

  return {
    id: value.id,
    number: value.number,
    subject: value.subject,
    category: parseCustomerSupportTicketCategory(value.category),
    priority: parseCustomerSupportTicketPriority(value.priority),
    status: parseCustomerSupportTicketStatus(value.status),
    requester_type: value.requester_type,
    requester: parseCustomerSupportTicketRequester(value.requester),
    assignee: parseCustomerSupportTicketAssignee(value.assignee),
    last_activity_at:
      typeof value.last_activity_at === 'string'
        ? value.last_activity_at
        : null,
    resolved_at:
      typeof value.resolved_at === 'string' ? value.resolved_at : null,
    closed_at: typeof value.closed_at === 'string' ? value.closed_at : null,
    created_at: typeof value.created_at === 'string' ? value.created_at : null,
    messages,
  }
}

function parseAdminCustomerSupportTicketDetail(
  value: unknown,
): AdminCustomerSupportTicketDetail {
  const ticket = parseAdminCustomerSupportTicket(value)
  if (!ticket.messages) {
    throw new Error(
      'Respons detail tiket pelanggan tidak menyertakan percakapan.',
    )
  }
  return { ...ticket, messages: ticket.messages }
}

function parseCustomerSupportTicketPaginationMeta(
  value: unknown,
): AdminCustomerSupportTicketPaginationMeta {
  if (!isRecord(value)) {
    throw new Error('Metadata daftar tiket pelanggan tidak valid.')
  }
  const currentPage = value.current_page
  const lastPage = value.last_page
  const perPage = value.per_page
  const total = value.total
  if (
    typeof currentPage !== 'number' ||
    typeof lastPage !== 'number' ||
    typeof perPage !== 'number' ||
    typeof total !== 'number'
  ) {
    throw new Error('Metadata daftar tiket pelanggan tidak valid.')
  }

  return {
    current_page: currentPage,
    from: typeof value.from === 'number' ? value.from : null,
    last_page: lastPage,
    per_page: perPage,
    to: typeof value.to === 'number' ? value.to : null,
    total,
  }
}

function parseAdminCustomerSupportTicketList(
  value: unknown,
): AdminCustomerSupportTicketList {
  if (!isRecord(value) || !Array.isArray(value.data)) {
    throw new Error('Respons daftar tiket pelanggan tidak valid.')
  }

  return {
    data: value.data.map(parseAdminCustomerSupportTicket),
    meta: parseCustomerSupportTicketPaginationMeta(value.meta),
  }
}

export function getAdminInfo(): Promise<AdminInfo> {
  return apiRequest<AdminInfo>('/api/v1/admin')
}

export async function getAdminProfile(): Promise<AdminProfile> {
  const response = await apiRequest<DataEnvelope<AdminProfile>>(
    '/api/v1/admin/profile',
  )
  return unwrapData(response)
}

export async function updateAdminProfile(
  payload: UpdateAdminProfilePayload,
): Promise<AdminProfile> {
  const response = await apiRequest<DataEnvelope<AdminProfile> | AdminProfile>(
    '/api/v1/admin/profile',
    {
      method: 'PATCH',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function uploadAdminLogo(
  file: File,
): Promise<{ logo_url: string | null }> {
  const formData = new FormData()
  formData.append('logo', file)

  const response = await apiRequest<
    DataEnvelope<{ logo_url?: string | null }> | { logo_url?: string | null }
  >('/api/v1/admin/profile/logo', {
    method: 'POST',
    body: formData,
  })

  const unwrapped = unwrapData(response)
  return {
    logo_url:
      typeof unwrapped.logo_url === 'string' ? unwrapped.logo_url : null,
  }
}

export async function deleteAdminLogo(): Promise<void> {
  await apiRequest<unknown>('/api/v1/admin/profile/logo', {
    method: 'DELETE',
  })
}

export async function getAdminSettings(): Promise<AdminSettings> {
  const response = await apiRequest<DataEnvelope<AdminSettings>>(
    '/api/v1/admin/settings',
  )
  return unwrapData(response)
}

export async function updateAdminSettings(
  payload: UpdateAdminSettingsPayload,
): Promise<AdminSettings> {
  const response = await apiRequest<
    DataEnvelope<AdminSettings> | AdminSettings
  >('/api/v1/admin/settings', {
    method: 'PATCH',
    body: payload,
  })
  return unwrapData(response)
}

export async function getAdminOutlets(): Promise<{
  data: AdminOutlet[]
  meta: AdminOutletMeta
}> {
  return apiRequest('/api/v1/admin/outlets')
}

export async function getAdminOutlet(id: string): Promise<AdminOutlet> {
  const response = await apiRequest<DataEnvelope<AdminOutlet> | AdminOutlet>(
    `/api/v1/admin/outlets/${encodeURIComponent(id)}`,
  )
  return unwrapData(response)
}

export async function createAdminOutlet(
  payload: CreateAdminOutletPayload,
): Promise<AdminOutlet> {
  const response = await apiRequest<DataEnvelope<AdminOutlet> | AdminOutlet>(
    '/api/v1/admin/outlets',
    {
      method: 'POST',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function updateAdminOutlet(
  id: string,
  payload: UpdateAdminOutletPayload,
): Promise<AdminOutlet> {
  const response = await apiRequest<DataEnvelope<AdminOutlet> | AdminOutlet>(
    `/api/v1/admin/outlets/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function getAdminMenuCategories(): Promise<AdminMenuCategory[]> {
  const response = await apiRequest<DataEnvelope<AdminMenuCategory[]>>(
    '/api/v1/admin/menu-categories',
  )
  return unwrapData(response)
}

export async function createAdminMenuCategory(
  payload: CreateAdminMenuCategoryPayload,
): Promise<void> {
  await apiRequest<unknown>('/api/v1/admin/menu-categories', {
    method: 'POST',
    body: payload,
  })
}

export async function updateAdminMenuCategory(
  id: string,
  payload: UpdateAdminMenuCategoryPayload,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/menu-categories/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}

export async function deleteAdminMenuCategory(id: string): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/menu-categories/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
}

export async function updateAdminMenuCategoryOrder(
  ids: string[],
): Promise<void> {
  await apiRequest<unknown>('/api/v1/admin/menu-categories/order', {
    method: 'PUT',
    body: { ids },
  })
}

export async function getAdminModifierGroups(): Promise<AdminModifierGroup[]> {
  const response = await apiRequest<
    DataEnvelope<AdminModifierGroup[]> | AdminModifierGroup[]
  >('/api/v1/admin/modifier-groups')
  return unwrapData(response)
}

export async function getAdminModifierGroup(
  id: string,
): Promise<AdminModifierGroup> {
  const response = await apiRequest<
    DataEnvelope<AdminModifierGroup> | AdminModifierGroup
  >(`/api/v1/admin/modifier-groups/${encodeURIComponent(id)}`)
  return unwrapData(response)
}

export async function createAdminModifierGroup(
  payload: CreateAdminModifierGroupPayload,
): Promise<void> {
  await apiRequest<unknown>('/api/v1/admin/modifier-groups', {
    method: 'POST',
    body: payload,
  })
}

export async function updateAdminModifierGroup(
  id: string,
  payload: UpdateAdminModifierGroupPayload,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/modifier-groups/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}

export async function deleteAdminModifierGroup(id: string): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/modifier-groups/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
}

export async function createAdminModifierOption(
  groupId: string,
  payload: CreateAdminModifierOptionPayload,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/modifier-groups/${encodeURIComponent(groupId)}/options`,
    {
      method: 'POST',
      body: payload,
    },
  )
}

export async function updateAdminModifierOption(
  optionId: string,
  payload: UpdateAdminModifierOptionPayload,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/modifier-options/${encodeURIComponent(optionId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}

export async function deleteAdminModifierOption(
  optionId: string,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/modifier-options/${encodeURIComponent(optionId)}`,
    { method: 'DELETE' },
  )
}

export async function getAdminMenus(
  page = 1,
  categoryId?: string,
): Promise<AdminMenuList> {
  const params = new URLSearchParams({ page: String(page) })
  if (categoryId) params.set('category_id', categoryId)
  return apiRequest(`/api/v1/admin/menus?${params.toString()}`)
}

export async function getAdminMenu(id: string): Promise<AdminMenu> {
  const response = await apiRequest<DataEnvelope<AdminMenu> | AdminMenu>(
    `/api/v1/admin/menus/${encodeURIComponent(id)}`,
  )
  return unwrapData(response)
}

export async function createAdminMenu(
  payload: CreateAdminMenuPayload,
): Promise<AdminMenu> {
  const response = await apiRequest<DataEnvelope<AdminMenu> | AdminMenu>(
    '/api/v1/admin/menus',
    {
      method: 'POST',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function updateAdminMenu(
  id: string,
  payload: UpdateAdminMenuPayload,
): Promise<AdminMenu> {
  const response = await apiRequest<DataEnvelope<AdminMenu> | AdminMenu>(
    `/api/v1/admin/menus/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function deleteAdminMenu(id: string): Promise<void> {
  await apiRequest<unknown>(`/api/v1/admin/menus/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function uploadAdminMenuImage(
  id: string,
  file: File,
): Promise<{ image_url: string | null }> {
  const formData = new FormData()
  formData.append('image', file)
  const response = await apiRequest<
    DataEnvelope<{ image_url?: string | null }> | { image_url?: string | null }
  >(`/api/v1/admin/menus/${encodeURIComponent(id)}/image`, {
    method: 'POST',
    body: formData,
  })
  const unwrapped = unwrapData(response)
  return {
    image_url:
      typeof unwrapped.image_url === 'string' ? unwrapped.image_url : null,
  }
}

export async function deleteAdminMenuImage(id: string): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/menus/${encodeURIComponent(id)}/image`,
    { method: 'DELETE' },
  )
}

export async function updateAdminMenuOutlet(
  menuId: string,
  outletId: string,
  payload: AdminMenuOutletPayload,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/menus/${encodeURIComponent(menuId)}/outlets/${encodeURIComponent(outletId)}`,
    {
      method: 'PUT',
      body: payload,
    },
  )
}

export async function resetAdminMenuOutlet(
  menuId: string,
  outletId: string,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/menus/${encodeURIComponent(menuId)}/outlets/${encodeURIComponent(outletId)}`,
    { method: 'DELETE' },
  )
}

export async function updateAdminMenuChannelPrice(
  menuId: string,
  channel: 'GOFOOD' | 'GRABFOOD' | 'SHOPEEFOOD',
  payload: AdminMenuChannelPayload,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/menus/${encodeURIComponent(menuId)}/channel-prices/${channel}`,
    {
      method: 'PUT',
      body: payload,
    },
  )
}

export async function resetAdminMenuChannelPrice(
  menuId: string,
  channel: 'GOFOOD' | 'GRABFOOD' | 'SHOPEEFOOD',
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/menus/${encodeURIComponent(menuId)}/channel-prices/${channel}`,
    { method: 'DELETE' },
  )
}

export async function updateAdminMenuModifierGroups(
  menuId: string,
  groupIds: string[],
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/menus/${encodeURIComponent(menuId)}/modifier-groups`,
    {
      method: 'PUT',
      body: { group_ids: groupIds },
    },
  )
}

export async function getAdminTables(): Promise<AdminTable[]> {
  const response = await apiRequest<DataEnvelope<AdminTable[]> | AdminTable[]>(
    '/api/v1/admin/tables',
  )
  return unwrapData(response)
}

export async function getAdminTable(id: string): Promise<AdminTable> {
  const response = await apiRequest<DataEnvelope<AdminTable> | AdminTable>(
    `/api/v1/admin/tables/${encodeURIComponent(id)}`,
  )
  return unwrapData(response)
}

export async function getAdminTableQrSvg(id: string): Promise<string> {
  return apiRequest<string>(
    `/api/v1/admin/tables/${encodeURIComponent(id)}/qr?format=svg`,
    { responseType: 'text' },
  )
}

export async function getAdminTablesPrintHtml(
  outletId: string,
): Promise<string> {
  return apiRequest<string>(
    `/api/v1/admin/tables/print?outlet_id=${encodeURIComponent(outletId)}`,
    {
      responseType: 'text',
      headers: { Accept: 'text/html' },
    },
  )
}

export async function createAdminTable(
  payload: CreateAdminTablePayload,
): Promise<AdminTable> {
  const response = await apiRequest<DataEnvelope<AdminTable> | AdminTable>(
    '/api/v1/admin/tables',
    {
      method: 'POST',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function bulkCreateAdminTables(
  payload: BulkCreateAdminTablePayload,
): Promise<AdminTable[]> {
  const response = await apiRequest<DataEnvelope<AdminTable[]> | AdminTable[]>(
    '/api/v1/admin/tables/bulk',
    {
      method: 'POST',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function updateAdminTable(
  id: string,
  payload: UpdateAdminTablePayload,
): Promise<AdminTable> {
  const response = await apiRequest<DataEnvelope<AdminTable> | AdminTable>(
    `/api/v1/admin/tables/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function deleteAdminTable(id: string): Promise<void> {
  await apiRequest<unknown>(`/api/v1/admin/tables/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function regenerateAdminTableQr(id: string): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/tables/${encodeURIComponent(id)}/qr/regenerate`,
    { method: 'POST' },
  )
}

export async function getAdminTableSessions(): Promise<AdminTableSession[]> {
  const response = await apiRequest<
    DataEnvelope<AdminTableSession[]> | AdminTableSession[]
  >('/api/v1/admin/table-sessions')
  return unwrapData(response)
}

export async function closeAdminTableSession(
  id: string,
  options?: { force?: boolean },
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/table-sessions/${encodeURIComponent(id)}/close`,
    {
      method: 'POST',
      body: { force: options?.force ?? false },
    },
  )
}

export async function getAdminSupportTickets(): Promise<AdminSupportTicket[]> {
  const response = await apiRequest<unknown>('/api/v1/admin/support-tickets')
  const tickets = unwrapData(response)
  if (!Array.isArray(tickets)) {
    throw new Error('Respons daftar tiket bantuan tidak valid.')
  }
  return tickets.map(parseAdminSupportTicket)
}

export async function createAdminSupportTicket(
  payload: CreateAdminSupportTicketPayload,
): Promise<void> {
  await apiRequest<unknown>('/api/v1/admin/support-tickets', {
    method: 'POST',
    body: payload,
  })
}

export async function getAdminSupportTicket(
  ticketNumber: string,
): Promise<AdminSupportTicketDetail> {
  const response = await apiRequest<unknown>(
    `/api/v1/admin/support-tickets/${encodeURIComponent(ticketNumber)}`,
  )
  const data = unwrapData(response)
  if (!isRecord(data)) {
    throw new Error('Respons detail tiket bantuan tidak valid.')
  }

  if ('ticket' in data) {
    const ticket = parseAdminSupportTicket(data.ticket)
    const rawMessages = data.messages ?? ticket.messages
    if (!Array.isArray(rawMessages)) {
      throw new Error('Respons detail tiket tidak menyertakan percakapan.')
    }
    return {
      ticket,
      messages: rawMessages.map(parseAdminSupportTicketMessage),
    }
  }

  const ticket = parseAdminSupportTicket(data)
  if (!ticket.messages) {
    throw new Error('Respons detail tiket tidak menyertakan percakapan.')
  }
  return {
    ticket,
    messages: ticket.messages,
  }
}

export async function replyAdminSupportTicket(
  ticketNumber: string,
  body: string,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/support-tickets/${encodeURIComponent(ticketNumber)}/messages`,
    {
      method: 'POST',
      body: { body },
    },
  )
}

export async function closeAdminSupportTicket(
  ticketNumber: string,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/support-tickets/${encodeURIComponent(ticketNumber)}/close`,
    { method: 'POST' },
  )
}

export async function getAdminCustomerSupportTickets(
  params: AdminCustomerSupportTicketListParams = {},
): Promise<AdminCustomerSupportTicketList> {
  const query = new URLSearchParams()
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.perPage !== undefined)
    query.set('per_page', String(params.perPage))
  if (params.status) query.set('status', params.status)
  if (params.priority) query.set('priority', params.priority)
  const queryString = query.toString()

  const response = await apiRequest<unknown>(
    `/api/v1/admin/customer-support-tickets${queryString ? `?${queryString}` : ''}`,
  )
  return parseAdminCustomerSupportTicketList(response)
}

export async function getAdminCustomerSupportTicket(
  ticketNumber: string,
): Promise<AdminCustomerSupportTicketDetail> {
  const response = await apiRequest<unknown>(
    `/api/v1/admin/customer-support-tickets/${encodeURIComponent(ticketNumber)}`,
  )
  return parseAdminCustomerSupportTicketDetail(unwrapData(response))
}

export async function updateAdminCustomerSupportTicket(
  ticketNumber: string,
  payload: UpdateAdminCustomerSupportTicketPayload,
): Promise<AdminCustomerSupportTicket> {
  const response = await apiRequest<unknown>(
    `/api/v1/admin/customer-support-tickets/${encodeURIComponent(ticketNumber)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
  return parseAdminCustomerSupportTicket(unwrapData(response))
}

export async function replyAdminCustomerSupportTicket(
  ticketNumber: string,
  payload: ReplyAdminCustomerSupportTicketPayload,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/customer-support-tickets/${encodeURIComponent(ticketNumber)}/messages`,
    {
      method: 'POST',
      body: payload,
    },
  )
}

export async function closeAdminCustomerSupportTicket(
  ticketNumber: string,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/customer-support-tickets/${encodeURIComponent(ticketNumber)}/close`,
    { method: 'POST' },
  )
}

export function getAdminStaff(page = 1): Promise<AdminStaffList> {
  return apiRequest(`/api/v1/admin/staff?page=${page}`)
}

export async function getAdminStaffMember(id: string): Promise<AdminStaff> {
  const response = await apiRequest<DataEnvelope<AdminStaff> | AdminStaff>(
    `/api/v1/admin/staff/${encodeURIComponent(id)}`,
  )
  return unwrapData(response)
}

export async function createAdminStaff(
  payload: CreateAdminStaffPayload,
): Promise<AdminStaff> {
  const response = await apiRequest<DataEnvelope<AdminStaff> | AdminStaff>(
    '/api/v1/admin/staff',
    {
      method: 'POST',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function updateAdminStaff(
  id: string,
  payload: UpdateAdminStaffPayload,
): Promise<AdminStaff> {
  const response = await apiRequest<DataEnvelope<AdminStaff> | AdminStaff>(
    `/api/v1/admin/staff/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function updateAdminStaffPassword(
  id: string,
  password: string,
): Promise<void> {
  await apiRequest<unknown>(
    `/api/v1/admin/staff/${encodeURIComponent(id)}/password`,
    {
      method: 'PUT',
      body: { password },
    },
  )
}

export async function getAdminPermissions(): Promise<AdminPermission[]> {
  const response = await apiRequest<
    DataEnvelope<AdminPermission[]> | AdminPermission[]
  >('/api/v1/admin/permissions')
  return unwrapData(response)
}

export async function getAdminRoles(): Promise<AdminRole[]> {
  const response = await apiRequest<DataEnvelope<AdminRole[]> | AdminRole[]>(
    '/api/v1/admin/roles',
  )
  return unwrapData(response)
}

export async function getAdminRole(id: string): Promise<AdminRole> {
  const response = await apiRequest<DataEnvelope<AdminRole> | AdminRole>(
    `/api/v1/admin/roles/${encodeURIComponent(id)}`,
  )
  return unwrapData(response)
}

export async function createAdminRole(
  payload: CreateAdminRolePayload,
): Promise<AdminRole> {
  const response = await apiRequest<DataEnvelope<AdminRole> | AdminRole>(
    '/api/v1/admin/roles',
    {
      method: 'POST',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function updateAdminRole(
  id: string,
  payload: UpdateAdminRolePayload,
): Promise<AdminRole> {
  const response = await apiRequest<DataEnvelope<AdminRole> | AdminRole>(
    `/api/v1/admin/roles/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
  return unwrapData(response)
}

export async function deleteAdminRole(id: string): Promise<void> {
  await apiRequest<unknown>(`/api/v1/admin/roles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
