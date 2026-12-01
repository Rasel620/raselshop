const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function adminHeaders() {
  const token = localStorage.getItem('admin_token')
  return token ? { 'X-Admin-Token': token } : {}
}

async function request(path, options = {}) {
  // Headers must be merged AFTER spreading options: spreading options last
  // would replace the whole headers object and drop the JSON Content-Type,
  // which makes the API reject the body (422) on every request that carries
  // its own headers (profile save, logged-in checkout, all admin writes).
  const { headers: extraHeaders, ...rest } = options
  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...(extraHeaders || {}) },
  })
  if (!res.ok) {
    let detail = 'Request failed'
    try {
      const data = await res.json()
      if (typeof data.detail === 'string') {
        detail = data.detail
      } else if (Array.isArray(data.detail)) {
        // FastAPI validation errors: a list of {msg, ...} objects
        detail = data.detail.map((d) => d.msg).filter(Boolean).join(', ') || detail
      }
    } catch {}
    throw new Error(detail)
  }
  return res.json()
}

export const api = {
  getProducts: (search = '', category = '') => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (category) params.set('category', category)
    const q = params.toString()
    return request(`/api/products${q ? `?${q}` : ''}`)
  },
  getProduct: (id) => request(`/api/products/${id}`),
  getCategories: () => request('/api/products/categories'),
  getSuggestion: (search) =>
    request(`/api/products/suggestion?search=${encodeURIComponent(search)}`),
  createOrder: (order) => {
    const userToken = localStorage.getItem('user_token')
    return request('/api/orders', {
      method: 'POST',
      headers: userToken ? { Authorization: `Bearer ${userToken}` } : {},
      body: JSON.stringify(order),
    })
  },
  updateMe: (data) =>
    request('/api/auth/me', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${localStorage.getItem('user_token')}` },
      body: JSON.stringify(data),
    }),
  myOrders: () =>
    request('/api/auth/my-orders', {
      headers: { Authorization: `Bearer ${localStorage.getItem('user_token')}` },
    }),
  adminProfile: () => request('/api/admin/profile', { headers: adminHeaders() }),
  getAnnouncement: () => request('/api/settings/announcement'),
  updateAnnouncement: (data) =>
    request('/api/admin/settings/announcement', { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(data) }),
  getCategoriesAdmin: () => request('/api/admin/categories', { headers: adminHeaders() }),
  createCategory: (name) =>
    request('/api/admin/categories', { method: 'POST', headers: adminHeaders(), body: JSON.stringify({ name }) }),
  renameCategory: (id, name) =>
    request(`/api/admin/categories/${id}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify({ name }) }),
  deleteCategory: (id) =>
    request(`/api/admin/categories/${id}`, { method: 'DELETE', headers: adminHeaders() }),
  getUsersAdmin: () => request('/api/admin/users', { headers: adminHeaders() }),
  deleteUserAdmin: (id) =>
    request(`/api/admin/users/${id}`, { method: 'DELETE', headers: adminHeaders() }),

  register: (data) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  loginUser: (email, password) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  googleAuth: (credential) =>
    request('/api/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),

  // Admin login is two steps: email+password sends a code, then verify it
  adminLogin: (email, password) =>
    request('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  adminVerify: (email, code) =>
    request('/api/admin/verify', { method: 'POST', body: JSON.stringify({ email, code }) }),
  createProduct: (p) =>
    request('/api/products', { method: 'POST', headers: adminHeaders(), body: JSON.stringify(p) }),
  updateProduct: (id, p) =>
    request(`/api/products/${id}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(p) }),
  deleteProduct: (id) =>
    request(`/api/products/${id}`, { method: 'DELETE', headers: adminHeaders() }),
  getOrders: () => request('/api/orders', { headers: adminHeaders() }),
  updateOrderStatus: (id, status) =>
    request(`/api/orders/${id}/status`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ status }),
    }),
}
