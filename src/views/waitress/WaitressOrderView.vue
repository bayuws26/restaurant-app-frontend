<template>
  <div>
    <!-- Navigasi Tab Utama -->
    <ul class="nav nav-pills mb-4 bg-white p-2 rounded shadow-sm">
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeTab === 'new' }"
          @click="activeTab = 'new'"
        >
          <i class="bi bi-plus-circle me-1"></i> Buat Pesanan Baru
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeTab === 'active' }"
          @click="switchToActiveTab"
        >
          <i class="bi bi-list-check me-1"></i> Pesanan Aktif
          <span v-if="activeOrdersCount" class="badge bg-warning text-dark ms-1">
            {{ activeOrdersCount }}
          </span>
        </button>
      </li>
    </ul>

    <!-- TAB 1: BUAT PESANAN BARU -->
    <div v-if="activeTab === 'new'" class="row g-4">
      <div class="col-lg-8">
        <!-- Pilih Meja -->
        <div class="card border-0 shadow-sm mb-4">
          <div class="card-header bg-white fw-bold d-flex justify-content-between align-items-center">
            <span><i class="bi bi-grid-3x3-gap me-2 text-primary"></i>1. Pilih Meja Tersedia</span>
            <button @click="fetchInitialData" class="btn btn-outline-secondary btn-sm">
              <i class="bi bi-arrow-clockwise"></i> Refresh
            </button>
          </div>
          <div class="card-body">
            <div v-if="loading" class="text-center py-3 text-muted">
              <span class="spinner-border spinner-border-sm me-2"></span> Memuat data meja dari database...
            </div>
            <div v-else class="row g-2">
              <div v-for="table in tables" :key="table.id" class="col-6 col-sm-4 col-md-3">
                <button
                  type="button"
                  class="btn w-100 py-3 d-flex flex-column align-items-center"
                  :class="getTableButtonClass(table)"
                  :disabled="table.status !== 'available'"
                  @click="selectTable(table)"
                >
                  <span class="fw-bold fs-5">{{ table.table_number }}</span>
                  <small>Kapasitas: {{ table.capacity }} org</small>
                  <span class="badge mt-1" :class="table.status === 'available' ? 'bg-success' : 'bg-secondary'">
                    {{ table.status === 'available' ? 'Tersedia' : 'Terisi' }}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Pilih Menu -->
        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white fw-bold">
            <i class="bi bi-cup-hot me-2 text-primary"></i>2. Pilih Menu Makanan & Minuman
          </div>
          <div class="card-body">
            <div class="row g-2 mb-3">
              <div class="col-md-5">
                <select v-model="selectedCategory" class="form-select form-select-sm">
                  <option value="">Semua Kategori</option>
                  <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                    {{ cat.name }}
                  </option>
                </select>
              </div>
              <div class="col-md-7">
                <input
                  v-model="searchMenu"
                  type="text"
                  class="form-control form-control-sm"
                  placeholder="Cari nama menu..."
                />
              </div>
            </div>

            <div v-if="loading" class="text-center py-4 text-muted">
              <div class="spinner-border text-primary mb-2" role="status"></div>
              <p class="mb-0 small">Memuat daftar menu dari database...</p>
            </div>
            <div v-else-if="filteredMenus.length === 0" class="text-center py-4 text-muted">
              Menu tidak ditemukan.
            </div>
            <div v-else class="row g-3">
              <div v-for="menu in filteredMenus" :key="menu.id" class="col-sm-6 col-md-4">
                <div class="card h-100 border">
                  <div class="card-body d-flex flex-column justify-content-between p-3">
                    <div>
                      <span class="badge bg-light text-dark border mb-1">{{ menu.category?.name }}</span>
                      <h6 class="fw-bold mb-1">{{ menu.name }}</h6>
                      <p class="text-muted small mb-2">{{ menu.description || '-' }}</p>
                    </div>
                    <div class="d-flex justify-content-between align-items-center pt-2 border-top">
                      <span class="fw-bold text-primary">
                        Rp {{ Number(menu.price).toLocaleString('id-ID') }}
                      </span>
                      <button
                        type="button"
                        class="btn btn-sm btn-primary"
                        :disabled="!menu.is_available"
                        @click="addToCart(menu)"
                      >
                        <i class="bi bi-plus-lg"></i> {{ menu.is_available ? 'Tambah' : 'Habis' }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Kolom Kanan: Keranjang Pesanan -->
      <div class="col-lg-4">
        <div class="card border-0 shadow-sm sticky-top" style="top: 80px;">
          <div class="card-header bg-primary text-white fw-bold">
            <i class="bi bi-cart3 me-2"></i>Ringkasan Pesanan
          </div>
          <div class="card-body">
            <div v-if="validationWarning" class="alert alert-warning py-2 small mb-3">
              <i class="bi bi-exclamation-triangle-fill me-1"></i> {{ validationWarning }}
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold">Meja Terpilih</label>
              <input
                type="text"
                class="form-control form-control-sm bg-light fw-bold"
                :value="selectedTableLabel"
                readonly
                placeholder="Klik meja di sebelah kiri..."
              />
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold">Nama Pelanggan (Opsional)</label>
              <input
                v-model="customerName"
                type="text"
                class="form-control form-control-sm"
                placeholder="Contoh: Pak Budi"
              />
            </div>

            <hr />

            <div v-if="cart.length === 0" class="text-center text-muted py-4 small">
              Keranjang masih kosong. Silakan pilih menu.
            </div>

            <div v-else class="mb-3" style="max-height: 300px; overflow-y: auto;">
              <div v-for="(item, index) in cart" :key="item.menu_id" class="border-bottom pb-2 mb-2">
                <div class="d-flex justify-content-between align-items-center">
                  <span class="fw-semibold small">{{ item.name }}</span>
                  <button @click="removeFromCart(index)" class="btn btn-link text-danger btn-sm p-0">
                    <i class="bi bi-trash"></i>
                  </button>
                </div>
                <div class="d-flex justify-content-between align-items-center mt-1">
                  <div class="btn-group btn-group-sm">
                    <button @click="decreaseQty(index)" class="btn btn-outline-secondary">-</button>
                    <span class="btn btn-light disabled fw-bold">{{ item.quantity }}</span>
                    <button @click="increaseQty(index)" class="btn btn-outline-secondary">+</button>
                  </div>
                  <span class="small fw-bold">
                    Rp {{ (item.price * item.quantity).toLocaleString('id-ID') }}
                  </span>
                </div>
                <input
                  v-model="item.notes"
                  type="text"
                  class="form-control form-control-sm mt-1"
                  placeholder="Catatan item (misal: tidak pedas)"
                />
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold">Catatan Tambahan Pesanan</label>
              <textarea
                v-model="orderNotes"
                rows="2"
                class="form-control form-control-sm"
                placeholder="Catatan umum untuk dapur..."
              ></textarea>
            </div>

            <div class="d-flex justify-content-between align-items-center bg-light p-3 rounded mb-3">
              <span class="fw-bold">Total Estimasi</span>
              <h5 class="fw-bold text-primary mb-0">
                Rp {{ cartTotal.toLocaleString('id-ID') }}
              </h5>
            </div>

            <button
              type="button"
              class="btn btn-success w-100 py-2 fw-bold"
              :disabled="submitting"
              @click="submitOrder"
            >
              <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="bi bi-send-check me-1"></i>
              Kirim Pesanan ke Dapur
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 2: DAFTAR PESANAN AKTIF -->
    <div v-if="activeTab === 'active'" class="card border-0 shadow-sm">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <span class="fw-bold">Daftar Pesanan Aktif (Ordered, Prepared, & Already Paid)</span>
        <button @click="fetchActiveOrders" class="btn btn-outline-primary btn-sm" :disabled="loadingActiveOrders">
          <span v-if="loadingActiveOrders" class="spinner-border spinner-border-sm me-1"></span>
          <i v-else class="bi bi-arrow-clockwise"></i> Refresh
        </button>
      </div>
      <div class="card-body table-responsive">
        <!-- Loading kecil sebelum menampilkan pesan kosong -->
        <div v-if="loadingActiveOrders" class="text-center py-5 text-muted">
          <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
          <span>Memuat pesanan aktif dari database...</span>
        </div>

        <table v-else class="table table-hover align-middle small">
          <thead class="table-light">
            <tr>
              <th>No. Transaksi & Waktu Pesan</th>
              <th>Meja</th>
              <th>Pelanggan</th>
              <th>Rincian Item</th>
              <th>Total</th>
              <th>Status</th>
              <th class="text-end">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="activeOrders.length === 0">
              <td colspan="7" class="text-center text-muted py-4">Tidak ada pesanan aktif saat ini.</td>
            </tr>
            <tr v-for="order in activeOrders" :key="order.id">
              <td>
                <div class="fw-bold">{{ order.transaction_number }}</div>
                <div class="text-primary fw-semibold" style="font-size: 0.78rem;">
                  <i class="bi bi-clock me-1"></i>{{ formatDateTime(order.created_at) }}
                </div>
                <span class="badge bg-light text-danger border mt-1" style="font-size: 0.7rem;">
                  Tunggu: {{ getElapsedMinutes(order.created_at) }}
                </span>
              </td>
              <td><span class="badge bg-dark">{{ order.table?.table_number }}</span></td>
              <td>{{ order.customer_name }}</td>
              <td>
                <ul class="mb-0 ps-3">
                  <li v-for="item in order.items" :key="item.id">
                    {{ item.quantity }}x {{ item.menu?.name }}
                    <span v-if="item.status === 'voided'" class="badge bg-danger">VOID</span>
                  </li>
                </ul>
              </td>
              <td class="fw-bold">Rp {{ Number(order.total_amount).toLocaleString('id-ID') }}</td>
              <td>
                <span
                  class="badge"
                  :class="{
                    'bg-warning text-dark': order.status === 'ordered',
                    'bg-success': order.status === 'prepared',
                    'bg-info text-dark': order.status === 'already_paid'
                  }"
                >
                  {{ formatStatusLabel(order.status) }}
                </span>
              </td>
              <td class="text-end">
                <button @click="openTransferModal(order)" class="btn btn-outline-primary btn-sm me-1">
                  Pindah Meja
                </button>
                <button
                  v-if="order.status !== 'already_paid'"
                  @click="cancelOrder(order)"
                  class="btn btn-outline-danger btn-sm"
                >
                  Batal
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import api from '../../services/api';

const activeTab = ref('new');
const loading = ref(true);
const loadingActiveOrders = ref(true);
const tables = ref([]);
const categories = ref([]);
const menus = ref([]);
const activeOrders = ref([]);

const selectedTableId = ref(null);
const selectedCategory = ref('');
const searchMenu = ref('');
const customerName = ref('');
const orderNotes = ref('');
const cart = ref([]);
const submitting = ref(false);
const validationWarning = ref('');

const formatStatusLabel = (status) => {
  if (status === 'already_paid') return 'ALREADY PAID';
  return status.toUpperCase();
};

const formatDateTime = (dateString) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getElapsedMinutes = (dateString) => {
  if (!dateString) return '-';
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} menit lalu`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs} jam ${remMins} mnt lalu`;
};

const selectedTableLabel = computed(() => {
  const found = tables.value.find((t) => t.id === selectedTableId.value);
  return found ? `Meja ${found.table_number} (Kapasitas ${found.capacity} org)` : '';
});

const filteredMenus = computed(() => {
  return menus.value.filter((menu) => {
    const matchCategory = selectedCategory.value ? menu.category_id === selectedCategory.value : true;
    const matchSearch = menu.name.toLowerCase().includes(searchMenu.value.toLowerCase());
    return matchCategory && matchSearch;
  });
});

const cartTotal = computed(() => {
  return cart.value.reduce((sum, item) => sum + item.price * item.quantity, 0);
});

const getTableButtonClass = (table) => {
  if (table.status !== 'available') return 'btn-outline-secondary';
  return selectedTableId.value === table.id ? 'btn-primary shadow' : 'btn-outline-success';
};

const selectTable = (table) => {
  selectedTableId.value = table.id;
  validationWarning.value = '';
};

const addToCart = (menu) => {
  validationWarning.value = '';
  const existing = cart.value.find((item) => item.menu_id === menu.id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.value.push({
      menu_id: menu.id,
      name: menu.name,
      price: Number(menu.price),
      quantity: 1,
      notes: '',
    });
  }
};

const increaseQty = (index) => cart.value[index].quantity++;
const decreaseQty = (index) => {
  if (cart.value[index].quantity > 1) {
    cart.value[index].quantity--;
  } else {
    cart.value.splice(index, 1);
  }
};
const removeFromCart = (index) => cart.value.splice(index, 1);

const activeOrdersCount = ref(0);

const fetchInitialData = async () => {
  loading.value = true;
  try {
    const res = await api.get('/waitress/init');
    tables.value = res.data.data.tables;
    categories.value = res.data.data.categories;
    menus.value = res.data.data.menus;
    activeOrdersCount.value = res.data.data.active_orders_count ?? 0;
  } catch (err) {
    console.error('Gagal memuat data awal:', err);
  } finally {
    loading.value = false;
  }
};

const fetchActiveOrders = async () => {
  loadingActiveOrders.value = true;
  try {
    const res = await api.get('/orders', { params: { status: 'active', per_page: 50 } });
    activeOrders.value = res.data.data.data;
    activeOrdersCount.value = res.data.data.total ?? activeOrders.value.length;
  } catch (err) {
    console.error('Gagal memuat pesanan aktif:', err);
  } finally {
    loadingActiveOrders.value = false;
  }
};

const switchToActiveTab = () => {
  activeTab.value = 'active';
  fetchActiveOrders();
};

const submitOrder = async () => {
  if (!selectedTableId.value && cart.value.length === 0) {
    validationWarning.value = 'Harap pilih meja tersedia dan tambahkan minimal 1 menu ke keranjang terlebih dahulu.';
    alert(validationWarning.value);
    return;
  }

  if (!selectedTableId.value) {
    validationWarning.value = 'Meja belum dipilih! Silakan klik salah satu meja yang tersedia di sebelah kiri.';
    alert(validationWarning.value);
    return;
  }

  if (cart.value.length === 0) {
    validationWarning.value = 'Keranjang pesanan masih kosong! Silakan pilih minimal 1 menu terlebih dahulu.';
    alert(validationWarning.value);
    return;
  }

  validationWarning.value = '';
  submitting.value = true;
  try {
    const payload = {
      table_id: selectedTableId.value,
      customer_name: customerName.value || null,
      notes: orderNotes.value || null,
      items: cart.value.map((item) => ({
        menu_id: item.menu_id,
        quantity: item.quantity,
        notes: item.notes || null,
      })),
    };

    const res = await api.post('/orders', payload);
    alert(`Sukses! Nomor Transaksi: ${res.data.data.transaction_number}`);

    selectedTableId.value = null;
    customerName.value = '';
    orderNotes.value = '';
    cart.value = [];
    await fetchInitialData();
    await fetchActiveOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan pesanan.');
  } finally {
    submitting.value = false;
  }
};

const openTransferModal = async (order) => {
  const availableTables = tables.value.filter((t) => t.status === 'available');
  if (availableTables.length === 0) {
    alert('Tidak ada meja kosong yang tersedia untuk pindah meja.');
    return;
  }

  const listInfo = availableTables.map((t) => `${t.id}: ${t.table_number}`).join('\n');
  const newTableId = prompt(`Masukkan ID Meja tujuan untuk ${order.transaction_number}:\n${listInfo}`);
  if (!newTableId) return;

  try {
    await api.patch(`/orders/${order.id}/transfer-table`, { new_table_id: Number(newTableId) });
    alert('Berhasil memindahkan meja.');
    await fetchInitialData();
    await fetchActiveOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal memindahkan meja.');
  }
};

const cancelOrder = async (order) => {
  const reason = prompt(`Masukkan alasan pembatalan untuk ${order.transaction_number}:`);
  if (!reason) return;

  try {
    await api.patch(`/orders/${order.id}/cancel`, { cancel_reason: reason });
    alert('Pesanan berhasil dibatalkan.');
    await fetchInitialData();
    await fetchActiveOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal membatalkan pesanan.');
  }
};

onMounted(() => {
  fetchInitialData();
});
</script>