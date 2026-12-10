<template>
  <div class="min-vh-100 d-flex flex-column bg-light">
    <!-- Navbar Atas -->
    <nav
      class="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm sticky-top"
    >
      <div class="container-fluid px-3 px-lg-4">
        <router-link
          class="navbar-brand fw-bold d-flex align-items-center"
          :to="homeRoute"
        >
          <i class="bi bi-shop-window text-warning me-2 fs-4"></i>
          <span>RestoPOS</span>
        </router-link>

        <button
          class="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNavbar"
        >
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="mainNavbar">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            <!-- Menu Waitress & Manager -->
            <li v-if="canAccess(['waitress', 'manager'])" class="nav-item">
              <router-link
                class="nav-link"
                active-class="active fw-semibold text-warning"
                to="/waitress"
              >
                <i class="bi bi-journal-plus me-1"></i> Pemesanan (Waitress)
              </router-link>
            </li>

            <!-- Menu Chef -->
            <li v-if="canAccess(['chef'])" class="nav-item">
              <router-link
                class="nav-link"
                active-class="active fw-semibold text-warning"
                to="/chef"
              >
                <i class="bi bi-fire me-1"></i> Layar Dapur (Chef)
              </router-link>
            </li>

            <!-- Menu Cashier & Manager -->
            <li v-if="canAccess(['cashier', 'manager'])" class="nav-item">
              <router-link
                class="nav-link"
                active-class="active fw-semibold text-warning"
                to="/cashier"
              >
                <i class="bi bi-cash-coin me-1"></i> Kasir (Pembayaran)
              </router-link>
            </li>

            <!-- Menu Khusus Manager -->
            <template v-if="canAccess(['manager'])">
              <li class="nav-item">
                <router-link
                  class="nav-link"
                  active-class="active fw-semibold text-warning"
                  to="/manager"
                >
                  <i class="bi bi-graph-up-arrow me-1"></i> Dashboard
                </router-link>
              </li>
              <li class="nav-item dropdown">
                <a
                  class="nav-link dropdown-toggle"
                  href="#"
                  role="button"
                  data-bs-toggle="dropdown"
                >
                  <i class="bi bi-database-gear me-1"></i> Master Data
                </a>
                <ul class="dropdown-menu">
                  <li>
                    <router-link class="dropdown-item" to="/manager/menus">
                      <i class="bi bi-cup-hot me-2"></i>Menu & Kategori
                    </router-link>
                  </li>
                  <li>
                    <router-link class="dropdown-item" to="/manager/tables">
                      <i class="bi bi-grid-3x3-gap me-2"></i>Data Meja
                    </router-link>
                  </li>
                  <li><hr class="dropdown-divider" /></li>
                  <li>
                    <router-link class="dropdown-item" to="/manager/users">
                      <i class="bi bi-people me-2"></i>Manajemen Staf
                    </router-link>
                  </li>
                </ul>
              </li>
            </template>
          </ul>

          <!-- Info User Login & Logout -->
          <div class="d-flex align-items-center gap-3 text-white mt-2 mt-lg-0">
            <div class="text-end lh-sm">
              <div class="fw-semibold small">{{ state.user?.name }}</div>
              <span
                class="badge bg-warning text-dark text-uppercase"
                style="font-size: 0.7rem"
              >
                {{ state.user?.role }}
              </span>
            </div>
            <button @click="handleLogout" class="btn btn-outline-danger btn-sm">
              <i class="bi bi-box-arrow-right me-1"></i> Keluar
            </button>
          </div>
        </div>
      </div>
    </nav>

    <!-- Konten Utama Halaman -->
    <main class="container-fluid px-3 px-lg-4 py-4 flex-grow-1">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useAuth } from "../stores/auth";

const router = useRouter();
const { state, userRole, logout, getHomeRouteByRole } = useAuth();

const homeRoute = computed(() => getHomeRouteByRole(userRole.value));

const canAccess = (allowedRoles) => {
  return allowedRoles.includes(userRole.value);
};

const handleLogout = async () => {
  await logout();
  router.push("/login");
};
</script>
