import { reactive, computed } from 'vue';
import api from '../services/api';

const TWO_HOURS_MS = 2 * 60 * 60 * 1000; // 2 Jam dalam milidetik

const state = reactive({
    token: localStorage.getItem('auth_token') || null,
    user: JSON.parse(localStorage.getItem('auth_user') || 'null'),
});

export function useAuth() {
    const isAuthenticated = computed(() => {
        if (!state.token || !state.user) return false;
        const lastActivity = parseInt(localStorage.getItem('last_activity') || '0', 10);
        if (lastActivity && Date.now() - lastActivity > TWO_HOURS_MS) {
            clearAuth();
            return false;
        }
        return true;
    });

    const userRole = computed(() => state.user?.role || null);

    const updateActivity = () => {
        if (state.token) {
            localStorage.setItem('last_activity', Date.now().toString());
        }
    };

    const setAuth = (token, user) => {
        state.token = token;
        state.user = user;
        localStorage.setItem('auth_token', token);
        localStorage.setItem('auth_user', JSON.stringify(user));
        localStorage.setItem('last_activity', Date.now().toString());
    };

    const clearAuth = () => {
        state.token = null;
        state.user = null;
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('last_activity');
    };

    const logout = async () => {
        try {
            if (state.token) {
                await api.post('/logout');
            }
        } catch (error) {
            // Abaikan error jika token sudah kedaluwarsa di server
        } finally {
            clearAuth();
        }
    };

    const getHomeRouteByRole = (role) => {
        switch (role) {
            case 'waitress':
                return '/waitress';
            case 'chef':
                return '/chef';
            case 'cashier':
                return '/cashier';
            case 'manager':
                return '/manager';
            default:
                return '/login';
        }
    };

    return {
        state,
        isAuthenticated,
        userRole,
        updateActivity,
        setAuth,
        clearAuth,
        logout,
        getHomeRouteByRole,
    };
}