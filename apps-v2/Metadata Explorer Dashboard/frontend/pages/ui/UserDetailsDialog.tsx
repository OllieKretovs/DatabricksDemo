import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Pencil, Plus, RefreshCw, Save, UserRound, UsersRound } from 'lucide-react'
import { useGetUsers, useSaveUser } from '../../hooks/backend/users'
import { Badge } from '../../lib/shadcn/badge'
import { Button } from '../../lib/shadcn/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../lib/shadcn/dialog'
import { Input } from '../../lib/shadcn/input'
import { Label } from '../../lib/shadcn/label'
import { Skeleton } from '../../lib/shadcn/skeleton'

type UserRecord = {
  id: number
  name: string
  email: string
  role: string
  phone: string | null
}

type UserForm = {
  name: string
  email: string
  role: string
  phone: string
}

const emptyForm: UserForm = { name: '', email: '', role: '', phone: '' }

function isUserRecord(value: unknown): value is UserRecord {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate['id'] === 'number' &&
    typeof candidate['name'] === 'string' &&
    typeof candidate['email'] === 'string' &&
    typeof candidate['role'] === 'string' &&
    (typeof candidate['phone'] === 'string' || candidate['phone'] === null)
  )
}

function getUsers(value: unknown): UserRecord[] {
  return Array.isArray(value) ? value.filter(isUserRecord) : []
}

export default function UserDetailsDialog() {
  const [open, setOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null)
  const [form, setForm] = useState<UserForm>(emptyForm)
  const usersQuery = useGetUsers({ cachePolicy: 'stale-while-revalidate' })
  const saveUser = useSaveUser()
  const users = useMemo(() => getUsers(usersQuery.data), [usersQuery.data])

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  useEffect(() => {
    if (!open) return
    void usersQuery.trigger({}, { skipCache: true }).result.catch(() => undefined)
  }, [open, usersQuery.trigger])

  const beginCreate = () => {
    setEditingUser(null)
    setForm(emptyForm)
  }

  const beginEdit = (user: UserRecord) => {
    setEditingUser(user)
    setForm({ name: user.name, email: user.email, role: user.role, phone: user.phone ?? '' })
  }

  const updateField = (field: keyof UserForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const params = {
      ...(editingUser ? { id: editingUser.id } : {}),
      name: form.name,
      email: form.email,
      role: form.role,
      phone: form.phone,
    }
    try {
      await saveUser.trigger(params, { skipCache: true }).result
      await usersQuery.trigger({}, { skipCache: true }).result
      beginCreate()
    } catch {
      // The hook error is rendered below with the form so the user can correct it.
    }
  }

  const isSaving = saveUser.loading
  const isLoading = usersQuery.loading && users.length === 0
  const formTitle = editingUser ? 'Edit user' : 'Add user'

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button type="button" variant="outline" className="gap-2" onClick={() => setOpen(true)}>
        <UserRound className="h-4 w-4" />
        User details
      </Button>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-primary/10 p-2 text-primary"><UsersRound className="h-5 w-5" /></div>
            <div>
              <DialogTitle>User details</DialogTitle>
              <DialogDescription>Read and manage users stored in Retool DB.</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-6 pr-1">
          <section className="rounded-xl border bg-card/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold">Users</h3>
                <p className="text-xs text-muted-foreground">{users.length} saved {users.length === 1 ? 'user' : 'users'}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" size="icon" variant="ghost" aria-label="Refresh users" onClick={() => void usersQuery.trigger({}, { skipCache: true })} disabled={usersQuery.loading}>
                  <RefreshCw className={usersQuery.loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
                </Button>
                <Button type="button" size="sm" className="gap-2" onClick={beginCreate}>
                  <Plus className="h-4 w-4" />
                  Add user
                </Button>
              </div>
            </div>
            {usersQuery.error ? <p className="mt-3 text-sm text-destructive">{usersQuery.error}</p> : null}
            <div className="mt-4 space-y-2">
              {isLoading ? <><Skeleton className="h-14 rounded-lg" /><Skeleton className="h-14 rounded-lg" /></> : null}
              {!isLoading && users.length === 0 && !usersQuery.error ? <div className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">No users yet. Add the first user below.</div> : null}
              {users.map((user) => (
                <div key={user.id} className="flex items-center gap-3 rounded-lg border bg-background/70 p-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><UserRound className="h-4 w-4" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}{user.phone ? ` · ${user.phone}` : ''}</p>
                  </div>
                  <Badge variant="secondary" className="hidden sm:inline-flex">{user.role}</Badge>
                  <Button type="button" size="icon" variant="ghost" aria-label={`Edit ${user.name}`} onClick={() => beginEdit(user)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </section>

          <form id="user-details-form" onSubmit={(event) => void handleSubmit(event)} className="space-y-4 rounded-xl border bg-card/70 p-4">
            <div>
              <h3 className="font-semibold">{formTitle}</h3>
              <p className="text-xs text-muted-foreground">Changes are written directly to the production Retool DB.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="user-name">Name</Label><Input id="user-name" value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="Alex Morgan" required /></div>
              <div className="space-y-2"><Label htmlFor="user-email">Email</Label><Input id="user-email" type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} placeholder="alex@example.com" required /></div>
              <div className="space-y-2"><Label htmlFor="user-role">Role</Label><Input id="user-role" value={form.role} onChange={(event) => updateField('role', event.target.value)} placeholder="Account manager" required /></div>
              <div className="space-y-2"><Label htmlFor="user-phone">Phone</Label><Input id="user-phone" type="tel" value={form.phone} onChange={(event) => updateField('phone', event.target.value)} placeholder="(555) 010-1234" /></div>
            </div>
            {saveUser.error ? <p className="text-sm text-destructive">{saveUser.error}</p> : null}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button>
          <Button type="submit" form="user-details-form" className="gap-2" disabled={isSaving}><Save className="h-4 w-4" />{isSaving ? 'Saving…' : editingUser ? 'Save changes' : 'Create user'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
