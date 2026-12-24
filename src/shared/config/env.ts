const DEFAULT_API_BASE_URL = 'https://demo.optikmulti.space'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, '')
