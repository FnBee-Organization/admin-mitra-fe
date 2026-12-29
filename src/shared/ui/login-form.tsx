import type { ComponentProps } from 'react'

import { z } from 'zod'

import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Card, CardContent } from '@/shared/ui/card'
import { Field, FieldGroup } from '@/shared/ui/field'
import { FnBeeLogo } from '@/shared/ui/fnbee-logo'
import { useAppForm } from '@/shared/ui/form'

const usernameValidator = z.string().trim().min(1, 'Username wajib diisi')
const passwordValidator = z.string().min(1, 'Password wajib diisi')

export type LoginFormValues = {
  username: string
  password: string
}

export type LoginFormProps = Omit<ComponentProps<'div'>, 'onSubmit'> & {
  onSubmit?: (values: LoginFormValues) => void | Promise<void>
}

export function LoginForm({ className, onSubmit, ...props }: LoginFormProps) {
  const form = useAppForm({
    defaultValues: { username: '', password: '' } satisfies LoginFormValues,
    onSubmit: async ({ value }) => {
      await onSubmit?.({
        username: value.username.trim(),
        password: value.password,
      })
    },
  })

  return (
    <div
      className={cn('flex w-full max-w-md flex-col gap-6', className)}
      {...props}
    >
      <Card className="overflow-hidden p-0">
        <CardContent className="p-6 md:p-8">
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              event.stopPropagation()
              void form.handleSubmit()
            }}
          >
            <FieldGroup>
              <div className="flex flex-col items-center gap-2 text-center">
                <FnBeeLogo className="size-11" />
                <h1 className="text-2xl font-bold">Admin FnBee</h1>
                <p className="text-balance text-muted-foreground">
                  Masuk menggunakan username dan password Anda
                </p>
              </div>

              <form.AppField
                name="username"
                validators={{ onChange: usernameValidator }}
              >
                {(field) => (
                  <field.Input
                    label="Username"
                    type="text"
                    placeholder="username"
                    autoComplete="username"
                    required
                  />
                )}
              </form.AppField>

              <form.AppField
                name="password"
                validators={{ onChange: passwordValidator }}
              >
                {(field) => (
                  <field.Input
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                )}
              </form.AppField>

              <form.Subscribe
                selector={(state) => [state.canSubmit, state.isSubmitting]}
              >
                {([canSubmit, isSubmitting]) => (
                  <Field>
                    <Button type="submit" disabled={!canSubmit || isSubmitting}>
                      {isSubmitting ? 'Memproses...' : 'Login'}
                    </Button>
                  </Field>
                )}
              </form.Subscribe>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
