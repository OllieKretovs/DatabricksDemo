type Params = {
  id?: number
  name: string
  email: string
  role: string
  phone: string
}

type UserRecord = {
  id: number
  name: string
  email: string
  role: string
  phone: string | null
}

export default async function (req: { params: Params; user: User }) {
  const name = req.params.name.trim()
  const email = req.params.email.trim().toLowerCase()
  const role = req.params.role.trim()
  const phone = req.params.phone.trim()

  if (!name || !email || !role) {
    throw new Error('Name, email, and role are required.')
  }

  const result = req.params.id
    ? await retoolDb.updateBy<UserRecord>({
        tableName: 'users',
        filterBy: [{ key: 'id', operation: '=', value: req.params.id }],
        changeset: { name, email, role, phone: phone || null },
      })
    : await retoolDb.insert<UserRecord>({
        tableName: 'users',
        changeset: { name, email, role, phone: phone || null },
      })

  return result.data
}
