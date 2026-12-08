const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5072/api'

// Con { withStatus: true } devuelve { status, data } en vez de solo data
export async function apiFetch(path, options = {}) {
  const { withStatus = false, ...fetchOptions } = options
  const token = localStorage.getItem('token')

  const response = await fetch(`${API_URL}${path}`, {
    ...fetchOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...fetchOptions.headers,
    },
  })

  // En /auth/* un 401 son credenciales inválidas, no una sesión vencida:
  // sigue como error normal para que la vista muestre su message
  const isAuthEndpoint = path.startsWith('/auth/')

  if (response.status === 401 && token && !isAuthEndpoint) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login'
    throw new Error('Sesión expirada')
  }

  if (!response.ok) {
    let message = `Error ${response.status}`

    try {
      const body = await response.json()
      if (body?.message) message = body.message
    } catch {
      // La respuesta no tenía cuerpo JSON: nos quedamos con el mensaje genérico
    }

    const error = new Error(message)
    error.status = response.status
    throw error
  }

  const data = response.status === 204 ? null : await response.json()

  return withStatus ? { status: response.status, data } : data
}