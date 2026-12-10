<template>
  <div>
    <!-- Navigasi Tab Utama -->
    <ul class="nav nav-pills mb-4 bg-white p-2 rounded shadow-sm">
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeTab === 'create' }"
          @click="activeTab = 'create'"
        >
          <i class="bi bi-cart-plus me-1"></i> Buat Pesanan Baru
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeTab === 'list' }"
          @click="switchToOrderList"
        >
          <i class="bi bi-receipt me-1"></i> Pesanan Aktif
          <span v-if="activeOrders.length" class="badge bg-danger ms-1">{{ activeOrders.length }}</span>
        </button>
      </li>
    </ul>

    <!-- TAB 1: BUAT PESANAN BARU -->
    <div v-if="activeTab === 'create'" class="row g-4">
      <!-- Kolom Kiri: Pilih Meja & Daftar Menu -->
      <div class="col-lg-8">
        <!-- 1. Pemilihan Nomor Meja -->
        <div class="card border-0 shadow-sm mb-4">
          <div class="card-header bg-white fw-bold">
            <i class="bi bi-grid-3x3-gap me-1 text-primary"></i> 1. Pilih Nomor Meja (Hijau = Tersedia)
          </div>
          <div class="card-body">
            <div class="row g-2">
              <div v-for="table in tables" :key="table.id" class="col-4 col-sm-3 col-md-2">
                <button
                  type="button"
                  class="btn w-100 py-2 d-flex flex-column align-items-center"
                  :class="getTableButtonClass(table)"
                  :disabled="table.status !== 'available'"
                  @click="selectedTableId = table.id"
                >
                  <span class="fw-bold">{{ table.table_number }}</span>
                  <small style="font-size: 0.7rem;">
                    {{ table.status === 'available' ? `${table.capacity} Kursi` : 'Terisi' }}
                  </small>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. Katalog Menu Makanan & Minuman -->
        <div class="card border-0 shadow-sm">
          <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span class="fw-bold"><i class="bi bi-cup-hot me-1 text-primary"></i> 2. Pilih Menu</span>
            <div class="d-flex gap-2">
              <input
                v-model="searchMenu"
                type="text"
                class="form-control form-control-sm"
                placeholder="Cari menu..."
              />
              <select v-model="selectedCategory" class="form-select form-select-sm">
                <option value="">Semua Kategori</option>
                <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
              </select>
            </div>
          </div>
          <div class="card-body">
            <div v-if="filteredMenus.length === 0" class="text-center text-muted py-4">
              Menu tidak ditemukan atau sedang habis.
            </div>
            <div class="row g-3">
              <div v-for="menu in filteredMenus" :key="menu.id" class="col-sm-6 col-md-4">
                <div class="card h-100 border shadow-none">
                  <div class="card-body d-flex flex-column justify-content-between p-3">
                    <div>
                      <span class="badge bg-light text-dark border mb-1">{{ menu.category?.name }}</span>
                      <h6 class="fw-bold mb-1">{{ menu.name }}</h6>
                      <p class="text-muted small mb-2">{{ menu.description }}</p>
                    </div>
                    <div class="d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
                      <span class="fw-bold text-primary">Rp {{ Number(menu.price).toLocaleString('id-ID') }}</span>
                      <button @click="addToCart(menu)" class="btn btn-sm btn-outline-primary">
                        <i class="bi bi-plus-lg"></i> Tambah
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Kolom Kanan: Ringkasan Keranjang Pesanan -->
      <div class="col-lg-4">
        <div class="card border-0 shadow-sm sticky-top" style="top: 80px;">
          <div class="card-header bg-primary text-white fw-bold">
            <i class="bi bi-bag-check me-1"></i> Ringkasan Pesanan
          </div>
          <div class="card-body">
            <!-- Info Meja Terpilih -->
            <div class="alert alert-light border py-2 px-3 mb-3 d-flex justify-content-between align-items-center">
              <span class="small text-muted">Meja Terpilih:</span>
              <span class="fw-bold text-primary">
                {{ selectedTable ? selectedTable.table_number : 'Belum dipilih' }}
              </span>
            </div>

            <!-- Input Nama Pelanggan -->
            <div class="mb-3">
              <label class="form-label small fw-semibold">Nama Pelanggan (Opsional)</label>
              <input
                v-model="customerName"
                type="text"
                class="form-control form-control-sm"
                placeholder="Contoh: Bpk. Andi"
              />
            </div>

            <!-- Daftar Item di Keranjang -->
            <div v-if="cart.length === 0" class="text-center text-muted py-4 border rounded mb-3">
              <i class="bi bi-cart3 fs-3 d-block mb-1"></i>
              <small>Keranjang masih kosong</small>
            </div>

            <div v-else class="mb-3" style="max-height: 320px; overflow-y: auto;">
              <div
                v-for="(item, index) in cart"
                :key="item.menu_id"
                class="border rounded p-2 mb-2 bg-light"
              >
                <div class="d-flex justify-content-between align-items-start">
                  <div>
                    <div class="fw-semibold small">{{ item.name }}</div>
                    <div class="text-muted" style="font-size: 0.75rem;">
                      Rp {{ Number(item.price).toLocaleString('id-ID') }} x {{ item.quantity }}
                    </div>
                  </div>
                  <div class="btn-group btn-group-sm">
                    <button @click="decreaseQty(index)" class="btn btn-outline-secondary">-</button>
                    <span class="btn btn-white disabled fw-bold text-dark">{{ item.quantity }}</span>
                    <button @click="increaseQty(index)" class="btn btn-outline-secondary">+</button>
                  </div>
                </div>
                <input
                  v-model="item.notes"
                  type="text"
                  class="form-control form-control-sm mt-2"
                  placeholder="Catatan item (misal: tidak pedas)..."
                />
              </div>
            </div>

            <!-- Catatan Umum Pesanan -->
            <div class="mb-3">
              <label class="form-label small fw-semibold">Catatan Pesanan (Opsional)</label>
              <textarea
                v-model="orderNotes"
                rows="2"
                class="form-control form-control-sm"
                placeholder="Catatan tambahan untuk dapur..."
              ></textarea>
            </div>

            <!-- Total & Tombol Simpan -->
            <div class="d-flex justify-content-between align-items-center border-top pt-3 mb-3">
              <span class="fw-bold">Total Estimasi</span>
              <h5 class="fw-bold text-success mb-0">Rp {{ totalAmount.toLocaleString('id-ID') }}</h5>
            </div>

            <button
              @click="submitOrder"
              class="btn btn-success w-100 fw-semibold py-2"
              :disabled="submitting || !selectedTableId || cart.length === 0"
            >
              <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="bi bi-send-check me-1"></i>
              Kirim Pesanan ke Dapur
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 2: DAFTAR PESANAN AKTIF (ORDERED & PREPARED) -->
    <div v-if="activeTab === 'list'" class="card border-0 shadow-sm">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <span class="fw-bold"><i class="bi bi-list-check me-1 text-primary"></i> Daftar Pesanan Berjalan</span>
        <button @click="fetchActiveOrders" class="btn btn-outline-primary btn-sm">
          <i class="bi bi-arrow-clockwise"></i> Refresh
        </button>
      </div>
      <div class="card-body">
        <div v-if="activeOrders.length === 0" class="text-center text-muted py-4">
          Belum ada pesanan aktif saat ini.
        </div>
        <div class="row g-3">
          <div v-for="order in activeOrders" :key="order.id" class="col-md-6 col-lg-4">
            <div class="card h-100 border">
              <div class="card-header d-flex justify-content-between align-items-center bg-light">
                <span class="fw-bold text-primary">{{ order.table?.table_number }}</span>
                <span
                  class="badge"
                  :class="order.status === 'ordered' ? 'bg-warning text-dark' : 'bg-info text-dark'"
                >
                  {{ order.status.toUpperCase() }}
                </span>
              </div>
              <div class="card-body">
                <div class="small text-muted mb-1">{{ order.transaction_number }}</div>
                <div class="fw-semibold mb-2">Pelanggan: {{ order.customer_name }}</div>
                <ul class="list-unstyled small border-top border-bottom py-2 mb-2">
                  <li v-for="item in order.items" :key="item.id" class="mb-1">
                    <strong>{{ item.quantity }}x</strong> {{ item.menu?.name }}
                    <span v-if="item.notes" class="text-muted fst-italic">({{ item.notes }})</span>
                  </li>
                </ul>
                <div class="fw-bold text-end text-success">
                  Total: Rp {{ Number(order.total_amount).toLocaleString('id-ID') }}
                </div>
              </div>
              <div class="card-footer bg-white d-flex justify-content-between gap-2">
                <button @click="handleTransferTable(order)" class="btn btn-outline-secondary btn-sm w-50">
                  <i class="bi bi-arrow-left-right"></i> Pindah Meja
                </button>
                <button @click="handleCancelOrder(order)" class="btn btn-outline-danger btn-sm w-50">
                  <i class="bi bi-x-circle"></i> Batalkan
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import api from '../../services/api';

const activeTab = ref('create');
const tables = ref([]);
const categories = ref([]);
const menus = ref([]);
const activeOrders = ref([]);

const selectedTableId = ref(null);
const customerName = ref('');
const orderNotes = ref('');
const searchMenu = ref('');
const selectedCategory = ref('');
const cart = ref([]);
const submitting = ref(false);

const selectedTable = computed(() => tables.value.find((t) => t.id === selectedTableId.value));

const filteredMenus = computed(() => {
  return menus.value.filter((menu) => {
    const matchSearch = menu.name.toLowerCase().includes(searchMenu.value.toLowerCase());
    const matchCategory = !selectedCategory.value || menu.category_id === selectedCategory.value;
    return matchSearch && matchCategory;
  });
});

const totalAmount = computed(() => {
  return cart.value.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
});

const getTableButtonClass = (table) => {
  if (table.status !== 'available') return 'btn-secondary opacity-50';
  if (selectedTableId.value === table.id) return 'btn-primary shadow-sm';
  return 'btn-outline-success';
};

const fetchInitialData = async () => {
  const [resTables, resCats, resMenus] = await Promise.all([
    api.get('/tables'),
    api.get('/categories'),
    api.get('/menus', { params: { all: true, is_available: 1 } }),
  ]);
  tables.value = resTables.data.data;
  categories.value = resCats.data.data;
  menus.value = resMenus.data.data;
};

const fetchActiveOrders = async () => {
  const res = await api.get('/orders', { params: { status: 'active' } });
  activeOrders.value = res.data.data.data;
};

const switchToOrderList = () => {
  activeTab.value = 'list';
  fetchActiveOrders();
};

const addToCart = (menu) => {
  const existing = cart.value.find((item) => item.menu_id === menu.id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.value.push({
      menu_id: menu.id,
      name: menu.name,
      price: menu.price,
      quantity: 1,
      notes: '',
    });
  }
};

const increaseQty = (index) => {
  cart.value[index].quantity++;
};

const decreaseQty = (index) => {
  if (cart.value[index].quantity > 1) {
    cart.value[index].quantity--;
  } else {
    cart.value.splice(index, 1);
  }
};

const submitOrder = async () => {
  if (!selectedTableId.value || cart.value.length === 0) return;

  submitting.value = true;
  try {
    const payload = {
      table_id: selectedTableId.value,
      customer_name: customerName.value,
      notes: orderNotes.value,
      items: cart.value.map((item) => ({
        menu_id: item.menu_id,
        quantity: item.quantity,
        notes: item.notes,
      })),
    };

    const res = await api.post('/orders', payload);
    alert(`${res.data.message}\nNo. Transaksi: ${res.data.data.transaction_number}`);

    // Reset form & muat ulang status meja
    cart.value = [];
    selectedTableId.value = null;
    customerName.value = '';
    orderNotes.value = '';
    await fetchInitialData();
    await fetchActiveOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan pesanan.');
  } finally {
    submitting.value = false;
  }
};

const handleTransferTable = async (order) => {
  const availableTables = tables.value.filter((t) => t.status === 'available');
  if (availableTables.length === 0) {
    return alert('Tidak ada meja kosong yang tersedia untuk pindah meja.');
  }

  const listText = availableTables.map((t) => `${t.id}: ${t.table_number}`).join('\n');
  const inputId = prompt(`Pilih ID meja tujuan:\n${listText}`);
  if (!inputId) return;

  try {
    const res = await api.patch(`/orders/${order.id}/transfer-table`, {
      new_table_id: Number(inputId),
    });
    alert(res.data.message);
    await fetchInitialData();
    await fetchActiveOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal pindah meja.');
  }
};

const handleCancelOrder = async (order) => {
  const reason = prompt(`Masukkan alasan pembatalan pesanan ${order.transaction_number}:`);
  if (!reason) return;

  try {
    const res = await api.patch(`/orders/${order.id}/cancel`, {
      cancel_reason: reason,
    });
    alert(res.data.message);
    await fetchInitialData();
    await fetchActiveOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal membatalkan pesanan.');
  }
};

onMounted(() => {
  fetchInitialData();
  fetchActiveOrders();
});
</script>