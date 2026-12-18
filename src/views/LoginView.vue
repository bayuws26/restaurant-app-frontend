<template>
  <div class="min-vh-100 d-flex align-items-center justify-content-center bg-dark bg-gradient p-3">
    <div class="card shadow-lg border-0" style="max-width: 430px; width: 100%;">
      <div class="card-body p-4 p-md-5">
        <div class="text-center mb-4">
          <div v-if="!settingsState.loaded" class="py-4 text-muted">
            <div class="spinner-border text-primary mb-2" role="status"></div>
            <div class="small">Memuat profil restoran...</div>
          </div>
          <template v-else>
            <img
              v-if="settingsState.logo_url"
              :src="settingsState.logo_url"
              alt="Logo Resto"
              class="rounded-circle border shadow-sm mb-3 bg-white p-1"
              style="width: 72px; height: 72px; object-fit: contain;"
            />
            <div
              v-else
              class="bg-warning text-dark rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
              style="width: 64px; height: 64px;"
            >
              <i class="bi bi-shop fs-2"></i>
            </div>
            <h4 class="fw-bold mb-1">{{ settingsState.restaurant_name }}</h4>
            <p class="text-muted small mb-0">{{ settingsState.tagline || 'Silakan masuk menggunakan akun staf Anda' }}</p>
          </template>
        </div>

        <div v-if="expiredNotice" class="alert alert-warning py-2 small">
          <i class="bi bi-clock-history me-1"></i> Sesi Anda berakhir otomatis karena tidak ada aktivitas selama 2 jam. Silakan masuk kembali.
        </div>

        <div v-if="errorMessage" class="alert alert-danger py-2 small">
          <i class="bi bi-exclamation-triangle-fill me-1"></i> {{ errorMessage }}
        </div>

        <form @submit.prevent="handleLogin">
          <div class="mb-3">
            <label class="form-label fw-semibold small">Email Staf</label>
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-envelope"></i></span>
              <input
                v-model="form.email"
                type="email"
                class="form-control"
                placeholder="nama@resto.com"
                required
                autofocus
              />
            </div>
          </div>

          <div class="mb-4">
            <label class="form-label fw-semibold small">Password</label>
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-lock"></i></span>
              <input
                v-model="form.password"
                type="password"
                class="form-control"
                placeholder="Masukkan password"
                required
              />
            </div>
          </div>

          <button type="submit" class="btn btn-primary w-100 py-2 fw-semibold" :disabled="loading">
            <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
            <i v-else class="bi bi-box-arrow-in-right me-1"></i>
            Masuk ke Sistem
          </button>
        </form>

        <!-- Tombol Cepat Akun Demo -->
        <div class="mt-4 pt-3 border-top">
          <p class="text-muted text-center mb-2" style="font-size: 0.78rem;">
            Isi Cepat Akun Demo (Password: <code>password123</code>):
          </p>
          <div class="d-flex flex-wrap gap-1 justify-content-center">
            <button type="button" @click="fillDemo('waitress@resto.com')" class="btn btn-outline-secondary btn-sm">Waitress</button>
            <button type="button" @click="fillDemo('chef@resto.com')" class="btn btn-outline-secondary btn-sm">Chef</button>
            <button type="button" @click="fillDemo('cashier@resto.com')" class="btn btn-outline-secondary btn-sm">Cashier</button>
            <button type="button" @click="fillDemo('manager@resto.com')" class="btn btn-outline-dark btn-sm">Manager</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import api from '../services/api';
import { useAuth } from '../stores/auth';
import { useSettings } from '../stores/settings';

const router = useRouter();
const route = useRoute();
const { setAuth, getHomeRouteByRole } = useAuth();
const { settingsState, fetchSettings } = useSettings();

const form = reactive({
  email: '',
  password: '',
});

const loading = ref(false);
const errorMessage = ref('');
const expiredNotice = ref(route.query.expired === '1');

const fillDemo = (email) => {
  form.email = email;
  form.password = 'password123';
};

const handleLogin = async () => {
  loading.value = true;
  errorMessage.value = '';

  try {
    const response = await api.post('/login', form);
    const { access_token, user } = response.data.data;

    setAuth(access_token, user);
    router.push(getHomeRouteByRole(user.role));
  } catch (error) {
    errorMessage.value =
      error.response?.data?.message || 'Terjadi kesalahan saat menghubungi server.';
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchSettings();
});
</script>