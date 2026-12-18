import { createRouter, createWebHistory } from 'vue-router';
import { useAuth } from '../stores/auth';
import LoginView from '../views/LoginView.vue';
import MainLayout from '../layouts/MainLayout.vue';

const routes = [
    {
        path: '/login',
        name: 'login',
        component: LoginView,
        meta: { guestOnly: true },
    },
    {
        path: '/',
        component: MainLayout,
        meta: { requiresAuth: true },
        children: [
            {
                path: '',
                redirect: () => {
                    const { userRole, getHomeRouteByRole } = useAuth();
                    return getHomeRouteByRole(userRole.value);
                },
            },
            {
                path: 'waitress',
                name: 'waitress.order',
                component: () => import('../views/waitress/WaitressOrderView.vue'),
                meta: { roles: ['waitress', 'manager'] },
            },
            {
                path: 'chef',
                name: 'chef.kitchen',
                component: () => import('../views/chef/ChefKitchenView.vue'),
                meta: { roles: ['chef'] },
            },
            {
                path: 'cashier',
                name: 'cashier.payment',
                component: () => import('../views/cashier/CashierPaymentView.vue'),
                meta: { roles: ['cashier', 'manager'] },
            },
            {
                path: 'manager',
                name: 'manager.dashboard',
                component: () => import('../views/manager/ManagerDashboardView.vue'),
                meta: { roles: ['manager'] },
            },
            {
                path: 'manager/menus',
                name: 'manager.menus',
                component: () => import('../views/manager/ManageMenusView.vue'),
                meta: { roles: ['manager'] },
            },
            {
                path: 'manager/tables',
                name: 'manager.tables',
                component: () => import('../views/manager/ManageTablesView.vue'),
                meta: { roles: ['manager'] },
            },
            {
                path: 'manager/users',
                name: 'manager.users',
                component: () => import('../views/manager/ManageUsersView.vue'),
                meta: { roles: ['manager'] },
            },
            {
                path: 'manager/settings',
                name: 'manager.settings',
                component: () => import('../views/manager/ManageSettingsView.vue'),
                meta: { roles: ['manager'] },
            },
        ],
    },
    {
        path: '/:pathMatch(.*)*',
        redirect: '/login',
    },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

// Navigation Guard: Cek autentikasi dan hak akses role
router.beforeEach((to, from, next) => {
    const { isAuthenticated, userRole, getHomeRouteByRole } = useAuth();

    // 1. Jika halaman butuh login tapi belum login -> lempar ke /login
    if (to.meta.requiresAuth && !isAuthenticated.value) {
        return next('/login');
    }

    // 2. Jika sudah login tapi membuka /login -> arahkan ke beranda rolenya
    if (to.meta.guestOnly && isAuthenticated.value) {
        return next(getHomeRouteByRole(userRole.value));
    }

    // 3. Cek pembatasan role pada meta.roles
    if (to.meta.roles && !to.meta.roles.includes(userRole.value)) {
        return next(getHomeRouteByRole(userRole.value));
    }

    next();
});

export default router;