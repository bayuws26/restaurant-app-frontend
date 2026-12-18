import axios from 'axios';

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
    headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
    }
});

// Request Interceptor: Cek batas idle 1 hari & sisipkan Bearer Token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('auth_token');
        if (token) {
            const lastActivity = parseInt(localStorage.getItem('last_activity') || '0', 10);
            if (lastActivity && Date.now() - lastActivity > TWO_HOURS_MS) {
                localStorage.removeItem('auth_token');
                localStorage.removeItem('auth_user');
                localStorage.removeItem('last_activity');
                if (window.location.pathname !== '/login') {
                    window.location.href = '/login?expired=1';
                }
                return Promise.reject(new Error('Sesi berakhir karena tidak ada aktivitas selama 2 jam.'));
            }

            localStorage.setItem('last_activity', Date.now().toString());
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response Interceptor: Tangani jika token kedaluwarsa / dicabut (401)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('auth_user');
            localStorage.removeItem('last_activity');
            if (window.location.pathname !== '/login') {
                window.location.href = '/login?expired=1';
            }
        }
        return Promise.reject(error);
    }
);

export default api;