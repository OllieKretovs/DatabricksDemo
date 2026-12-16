type UserRecord = {
  id: number
  name: string
  email: string
  role: string
  phone: string | null
}

type Params = Record<string, never>

export default async function (_req: { params: Params; user: User }) {
  const result = await retoolDb.query<UserRecord>(
    'SELECT id, name, email, role, phone FROM users ORDER BY name ASC, id ASC',
  )
  return result.data
}
