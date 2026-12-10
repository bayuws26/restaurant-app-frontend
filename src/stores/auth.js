import { reactive, computed } from 'vue';
import api from '../services/api';

const state = reactive({
    token: localStorage.getItem('auth_token') || null,
    user: JSON.parse(localStorage.getItem('auth_user') || 'null'),
});

export function useAuth() {
    const isAuthenticated = computed(() => !!state.token && !!state.user);
    const userRole = computed(() => state.user?.role || null);

    const setAuth = (token, user) => {
        state.token = token;
        state.user = user;
        localStorage.setItem('auth_token', token);
        localStorage.setItem('auth_user', JSON.stringify(user));
    };

    const clearAuth = () => {
        state.token = null;
        state.user = null;
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
    };

    const logout = async () => {
        try {
            if (state.token) {
                await api.post('/logout');
            }
        } catch (error) {
            // Abaikan error jika token sudah tidak valid di server
        } finally {
            clearAuth();
        }
    };

    // Menentukan rute beranda default sesuai role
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
        setAuth,
        clearAuth,
        logout,
        getHomeRouteByRole,
    };
}