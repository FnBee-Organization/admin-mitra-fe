import { Outlet, useRouterState } from '@tanstack/react-router'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'

import { ThemeProvider, useTheme } from '@/app/theme'
import { Toaster } from '@/shared/ui/sonner'

import { ThemeToggle } from './theme-toggle'

function RootShell() {
  const { theme } = useTheme()
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const showFloatingToggle = pathname === '/'

  return (
    <>
      <div className="relative flex min-h-svh flex-col">
        {showFloatingToggle ? (
          <div className="absolute top-4 right-4 z-10">
            <ThemeToggle />
          </div>
        ) : null}
        <main className="flex flex-1 flex-col">
          <Outlet />
        </main>
      </div>
      <Toaster theme={theme} />
      <TanStackDevtools
        config={{
          position: 'bottom-right',
        }}
        plugins={[
          {
            name: 'TanStack Router',
            render: <TanStackRouterDevtoolsPanel />,
          },
        ]}
      />
    </>
  )
}

export function RootLayout() {
  return (
    <ThemeProvider>
      <RootShell />
    </ThemeProvider>
  )
}
