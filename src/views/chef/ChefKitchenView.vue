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
        <button @click="fetchOrders" class="btn btn-outline-danger btn-sm" :disabled="loading">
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
          <i class="bi bi-hourglass-split me-1"></i> Perlu Dimasak (Ordered)
          <span class="badge bg-light text-danger ms-1">{{ orderedList.length }}</span>
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeFilter === 'prepared', 'bg-success': activeFilter === 'prepared' }"
          @click="activeFilter = 'prepared'"
        >
          <i class="bi bi-check2-circle me-1"></i> Siap Disajikan (Prepared)
          <span class="badge bg-light text-success ms-1">{{ preparedList.length }}</span>
        </button>
      </li>
    </ul>

    <!-- Daftar Kartu Pesanan Dapur -->
    <div v-if="displayedOrders.length === 0" class="card border-0 shadow-sm">
      <div class="card-body text-center py-5 text-muted">
        <i class="bi bi-emoji-smile fs-1 d-block mb-2"></i>
        <h6 class="fw-bold mb-1">
          {{ activeFilter === 'ordered' ? 'Tidak ada antrean masakan saat ini' : 'Belum ada pesanan berstatus prepared' }}
        </h6>
        <small>Pesanan baru dari Waitress akan otomatis muncul di layar ini.</small>
      </div>
    </div>

    <div v-else class="row g-4">
      <div v-for="order in displayedOrders" :key="order.id" class="col-md-6 col-lg-4">
        <div
          class="card h-100 shadow-sm border-2"
          :class="order.status === 'ordered' ? 'border-danger' : 'border-success'"
        >
          <!-- Header Kartu: Nomor Meja & Waktu Masuk -->
          <div
            class="card-header d-flex justify-content-between align-items-center text-white"
            :class="order.status === 'ordered' ? 'bg-danger' : 'bg-success'"
          >
            <div>
              <span class="fs-5 fw-bold">{{ order.table?.table_number }}</span>
              <span class="ms-2 badge bg-white text-dark">{{ order.customer_name }}</span>
            </div>
            <span class="small fw-semibold">
              <i class="bi bi-clock me-1"></i>{{ formatTime(order.created_at) }}
            </span>
          </div>

          <!-- Isi Kartu: Daftar Menu & Catatan Masakan -->
          <div class="card-body d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between text-muted small mb-2 pb-1 border-bottom">
                <span>{{ order.transaction_number }}</span>
                <span>Pelayan: {{ order.waiter?.name }}</span>
              </div>

              <!-- Catatan Umum Pesanan (Jika ada) -->
              <div v-if="order.notes" class="alert alert-warning py-2 px-3 small mb-3">
                <strong><i class="bi bi-exclamation-triangle-fill me-1"></i>Catatan Order:</strong>
                {{ order.notes }}
              </div>

              <!-- Rincian Menu Aktif -->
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

            <!-- Tombol Aksi Chef -->
            <div class="pt-2 border-top">
              <button
                v-if="order.status === 'ordered'"
                @click="markAsPrepared(order)"
                class="btn btn-success w-100 py-2 fw-bold"
                :disabled="processingId === order.id"
              >
                <span v-if="processingId === order.id" class="spinner-border spinner-border-sm me-2"></span>
                <i v-else class="bi bi-check-circle-fill me-1"></i>
                Tandai Selesai Dimasak (Prepared)
              </button>

              <div v-else class="text-center text-success fw-semibold small py-1">
                <i class="bi bi-check-all me-1"></i> Makanan sudah selesai & siap diantar ke meja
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
const loading = ref(false);
const processingId = ref(null);
const autoRefresh = ref(true);
const lastUpdated = ref('-');
let pollingTimer = null;

// Urutkan antrean terlama di paling depan (FIFO - First In, First Out)
const orderedList = computed(() =>
  orders.value
    .filter((o) => o.status === 'ordered')
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
);

const preparedList = computed(() =>
  orders.value.filter((o) => o.status === 'prepared')
);

const displayedOrders = computed(() =>
  activeFilter.value === 'ordered' ? orderedList.value : preparedList.value
);

// Hanya tampilkan item yang statusnya 'active' (abaikan item yang di-void)
const getActiveItems = (items = []) => {
  return items.filter((item) => item.status !== 'voided');
};

const formatTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
};

const fetchOrders = async () => {
  loading.value = true;
  try {
    const res = await api.get('/orders', {
      params: { status: 'active', per_page: 50 },
    });
    orders.value = res.data.data.data;
    lastUpdated.value = new Date().toLocaleTimeString('id-ID');
  } catch (err) {
    console.error('Gagal memuat antrean dapur:', err);
  } finally {
    loading.value = false;
  }
};

const markAsPrepared = async (order) => {
  processingId.value = order.id;
  try {
    const res = await api.patch(`/orders/${order.id}/prepare`);
    alert(res.data.message);
    await fetchOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal memperbarui status pesanan.');
  } finally {
    processingId.value = null;
  }
};

onMounted(() => {
  fetchOrders();
  pollingTimer = setInterval(() => {
    if (autoRefresh.value) {
      fetchOrders();
    }
  }, 10000); // Refresh setiap 10 detik
});

onUnmounted(() => {
  if (pollingTimer) {
    clearInterval(pollingTimer);
  }
});
</script>