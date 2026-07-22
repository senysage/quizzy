const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export async function api(path, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
    };
    const res = await fetch(API_URL + path, { ...options, headers });
    const data = await res.json();

    const isAuthRequest = path === '/api/login' || path === '/api/register';

    if (res.status === 401 && !isAuthRequest && token) {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        alert('Сессия истекла, войдите снова');
        window.location.href = '/auth';
        throw new Error('Не авторизован');
    }

    if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
    return data;
}

export { API_URL };
