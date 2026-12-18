<template>
  <div>
    <!-- Header & Kontrol Auto-Refresh -->
    <div class="d-flex flex-wrap justify-content-between align-items-center bg-white p-3 rounded shadow-sm mb-4 gap-2">
      <div>
        <h4 class="fw-bold text-danger mb-0">
          <i class="bi bi-fire me-2"></i>Kitchen Display System (Dapur)
        </h4>
        <small class="text-muted">
          Pembaruan otomatis setiap 10 detik • Terakhir diperbarui: {{ lastUpdated }}
        </small>
      </div>

      <div class="d-flex align-items-center gap-2">
        <div class="form-check form-switch me-2">
          <input
            v-model="autoRefresh"
            class="form-check-input"
            type="checkbox"
            id="autoRefreshSwitch"
          />
          <label class="form-check-label small fw-semibold" for="autoRefreshSwitch">
            Auto-Refresh
          </label>
        </div>
        <button @click="fetchOrders(false)" class="btn btn-outline-danger btn-sm" :disabled="loading">
          <span v-if="loading" class="spinner-border spinner-border-sm me-1"></span>
          <i v-else class="bi bi-arrow-clockwise me-1"></i> Refresh Sekarang
        </button>
      </div>
    </div>

    <!-- Navigasi Filter Status Dapur -->
    <ul class="nav nav-pills mb-4 bg-white p-2 rounded shadow-sm">
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeFilter === 'ordered', 'bg-danger': activeFilter === 'ordered' }"
          @click="activeFilter = 'ordered'"
        >
          <i class="bi bi-hourglass-split me-1"></i> Perlu Dimasak
          <span class="badge bg-light text-danger ms-1">{{ orderedList.length }}</span>
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeFilter === 'prepared', 'bg-success': activeFilter === 'prepared' }"
          @click="activeFilter = 'prepared'"
        >
          <i class="bi bi-check2-circle me-1"></i> Siap Disajikan
          <span class="badge bg-light text-success ms-1">{{ preparedList.length }}</span>
        </button>
      </li>
    </ul>

    <!-- Spinner loading awal sebelum memunculkan pesan kosong -->
    <div v-if="initialLoading" class="card border-0 shadow-sm">
      <div class="card-body text-center py-5 text-muted">
        <div class="spinner-border text-danger mb-2" role="status"></div>
        <p class="mb-0">Memuat antrean masakan dapur dari database...</p>
      </div>
    </div>

    <div v-else-if="displayedOrders.length === 0" class="card border-0 shadow-sm">
      <div class="card-body text-center py-5 text-muted">
        <i class="bi bi-emoji-smile fs-1 d-block mb-2"></i>
        <h6 class="fw-bold mb-1">
          {{ activeFilter === 'ordered' ? 'Tidak ada antrean masakan saat ini' : 'Belum ada pesanan selesai dimasak' }}
        </h6>
        <small>Pesanan baru dari Waitress akan otomatis muncul di layar ini.</small>
      </div>
    </div>

    <div v-else class="row g-4">
      <div v-for="order in displayedOrders" :key="order.id" class="col-md-6 col-lg-4">
        <div
          class="card h-100 shadow-sm border-2"
          :class="!order.is_cooked ? 'border-danger' : 'border-success'"
        >
          <div
            class="card-header d-flex justify-content-between align-items-center text-white"
            :class="!order.is_cooked ? 'bg-danger' : 'bg-success'"
          >
            <div>
              <span class="fs-5 fw-bold">{{ order.table?.table_number }}</span>
              <span class="ms-2 badge bg-white text-dark">{{ order.customer_name }}</span>
              <span v-if="order.status === 'already_paid'" class="ms-1 badge bg-info text-dark">ALREADY PAID</span>
            </div>
            <div class="text-end lh-sm">
              <div class="small fw-semibold">
                <i class="bi bi-calendar-event me-1"></i>{{ formatDateTime(order.created_at) }}
              </div>
              <span class="badge bg-dark bg-opacity-50 mt-1" style="font-size: 0.7rem;">
                Tunggu: {{ getElapsedMinutes(order.created_at) }}
              </span>
            </div>
          </div>

          <div class="card-body d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between text-muted small mb-2 pb-1 border-bottom">
                <span>{{ order.transaction_number }}</span>
                <span>Pelayan: {{ order.waiter?.name }}</span>
              </div>

              <div v-if="order.notes" class="alert alert-warning py-2 px-3 small mb-3">
                <strong><i class="bi bi-exclamation-triangle-fill me-1"></i>Catatan Order:</strong>
                {{ order.notes }}
              </div>

              <ul class="list-group list-group-flush mb-3">
                <li
                  v-for="item in getActiveItems(order.items)"
                  :key="item.id"
                  class="list-group-item px-0 py-2"
                >
                  <div class="d-flex align-items-start">
                    <span class="badge bg-dark fs-6 me-2">{{ item.quantity }}x</span>
                    <div>
                      <div class="fw-bold fs-6">{{ item.menu?.name }}</div>
                      <div v-if="item.notes" class="text-danger fw-semibold small mt-1">
                        <i class="bi bi-chat-left-text me-1"></i>Catatan: {{ item.notes }}
                      </div>
                    </div>
                  </div>
                </li>
              </ul>
            </div>

            <div class="pt-2 border-top">
              <button
                v-if="!order.is_cooked"
                @click="markAsPrepared(order)"
                class="btn btn-success w-100 py-2 fw-bold"
                :disabled="processingId === order.id"
              >
                <span v-if="processingId === order.id" class="spinner-border spinner-border-sm me-2"></span>
                <i v-else class="bi bi-check-circle-fill me-1"></i>
                Tandai Selesai Dimasak
              </button>

              <div v-else class="text-center text-success fw-semibold small py-1">
                <i class="bi bi-check-all me-1"></i> Makanan sudah selesai & siap disajikan
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import api from '../../services/api';

const orders = ref([]);
const activeFilter = ref('ordered');
const initialLoading = ref(true);
const loading = ref(false);
const processingId = ref(null);
const autoRefresh = ref(true);
const lastUpdated = ref('-');
let pollingTimer = null;

const orderedList = computed(() =>
  orders.value
    .filter((o) => !o.is_cooked)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
);

const preparedList = computed(() =>
  orders.value.filter((o) => o.is_cooked)
);

const displayedOrders = computed(() =>
  activeFilter.value === 'ordered' ? orderedList.value : preparedList.value
);

const getActiveItems = (items = []) => {
  return items.filter((item) => item.status !== 'voided');
};

const formatDateTime = (dateString) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getElapsedMinutes = (dateString) => {
  if (!dateString) return '-';
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} mnt`;
  return `${Math.floor(mins / 60)}j ${mins % 60}m`;
};

const fetchOrders = async (isBackground = false) => {
  if (!isBackground) {
    loading.value = true;
  }

  try {
    const res = await api.get('/orders', {
      params: { kitchen_queue: 1, per_page: 50 },
    });
    orders.value = res.data.data.data;
    lastUpdated.value = new Date().toLocaleTimeString('id-ID');
  } catch (err) {
    console.error('Gagal memuat antrean dapur:', err);
  } finally {
    loading.value = false;
    initialLoading.value = false;
  }
};

const markAsPrepared = async (order) => {
  processingId.value = order.id;
  try {
    const res = await api.patch(`/orders/${order.id}/prepare`);
    alert(res.data.message);
    await fetchOrders(false);
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal memperbarui status pesanan.');
  } finally {
    processingId.value = null;
  }
};

onMounted(() => {
  fetchOrders(false);
  pollingTimer = setInterval(() => {
    if (autoRefresh.value) {
      fetchOrders(true);
    }
  }, 10000);
});

onUnmounted(() => {
  if (pollingTimer) {
    clearInterval(pollingTimer);
  }
});
</script>