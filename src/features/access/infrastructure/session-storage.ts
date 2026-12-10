const key = 'torres-bus-user:v1'
export const localSession = {
  read: () => localStorage.getItem(key),
  save(id: string | null) {
    if (id === null) localStorage.removeItem(key)
    else localStorage.setItem(key, id)
  },
}
