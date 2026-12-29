import { useId } from 'react'
import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib/cn'

export function FnBeeLogo({ className, ...props }: ComponentProps<'svg'>) {
  const gradientId = useId()

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="Admin FnBee"
      className={cn('size-8 shrink-0', className)}
      {...props}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="8"
          y1="4"
          x2="56"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F2432F" />
          <stop offset="100%" stopColor="#D41E12" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <path
        d="M32 9.5L51.5 20.75V43.25L32 54.5L12.5 43.25V20.75L32 9.5Z"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      <rect x="21.5" y="19.5" width="6" height="25" rx="3" fill="#FFFFFF" />
      <rect x="21.5" y="19.5" width="21.5" height="6" rx="3" fill="#FFFFFF" />
      <rect
        x="21.5"
        y="29.5"
        width="16.5"
        height="5.8"
        rx="2.9"
        fill="#FFFFFF"
      />
      <circle cx="39.6" cy="41.1" r="3.4" fill="#FCD34D" />
    </svg>
  )
}
