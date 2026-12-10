<template>
  <div>
    <!-- Baris Atas: Judul & Akses Cepat Operasional Manager -->
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
      <div>
        <h4 class="fw-bold mb-0"><i class="bi bi-speedometer2 me-2 text-primary"></i>Dashboard & Laporan Manager</h4>
        <small class="text-muted">Pantau omzet penjualan, performa menu, dan riwayat transaksi rumah makan</small>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <router-link to="/waitress" class="btn btn-primary btn-sm">
          <i class="bi bi-plus-circle me-1"></i> Input Pesanan
        </router-link>
        <router-link to="/cashier" class="btn btn-success btn-sm">
          <i class="bi bi-cash-coin me-1"></i> Buka Kasir
        </router-link>
        <button @click="exportCsv" class="btn btn-outline-dark btn-sm" :disabled="transactions.length === 0">
          <i class="bi bi-file-earmark-spreadsheet me-1"></i> Export CSV
        </button>
      </div>
    </div>

    <!-- Panel Filter Periode Laporan -->
    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body py-3">
        <div class="row g-2 align-items-end">
          <div class="col-md-5">
            <label class="form-label small fw-bold mb-1">Periode Cepat</label>
            <div class="btn-group w-100">
              <button
                type="button"
                class="btn btn-sm"
                :class="filter.period === 'today' ? 'btn-primary' : 'btn-outline-primary'"
                @click="setPeriod('today')"
              >
                Hari Ini
              </button>
              <button
                type="button"
                class="btn btn-sm"
                :class="filter.period === 'week' ? 'btn-primary' : 'btn-outline-primary'"
                @click="setPeriod('week')"
              >
                Minggu Ini
              </button>
              <button
                type="button"
                class="btn btn-sm"
                :class="filter.period === 'month' ? 'btn-primary' : 'btn-outline-primary'"
                @click="setPeriod('month')"
              >
                Bulan Ini
              </button>
              <button
                type="button"
                class="btn btn-sm"
                :class="filter.period === 'all' ? 'btn-primary' : 'btn-outline-primary'"
                @click="setPeriod('all')"
              >
                Semua
              </button>
            </div>
          </div>

          <div class="col-6 col-md-2">
            <label class="form-label small fw-bold mb-1">Dari Tanggal</label>
            <input v-model="filter.start_date" type="date" class="form-control form-control-sm" />
          </div>

          <div class="col-6 col-md-2">
            <label class="form-label small fw-bold mb-1">Sampai Tanggal</label>
            <input v-model="filter.end_date" type="date" class="form-control form-control-sm" />
          </div>

          <div class="col-md-3">
            <button @click="applyCustomDate" class="btn btn-dark btn-sm w-100">
              <i class="bi bi-funnel me-1"></i> Terapkan Rentang Tanggal
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 4 Kartu Ringkasan Utama -->
    <div class="row g-3 mb-4">
      <div class="col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm h-100 border-start border-success border-4">
          <div class="card-body">
            <div class="small text-muted fw-semibold">TOTAL OMZET (PAID)</div>
            <h4 class="fw-bold text-success mt-1 mb-1">
              Rp {{ Number(summary.total_revenue).toLocaleString('id-ID') }}
            </h4>
            <small class="text-muted">
              Cash: Rp {{ Number(summary.cash_total).toLocaleString('id-ID') }} •
              Transfer: Rp {{ Number(summary.transfer_total).toLocaleString('id-ID') }}
            </small>
          </div>
        </div>
      </div>

      <div class="col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm h-100 border-start border-primary border-4">
          <div class="card-body">
            <div class="small text-muted fw-semibold">TRANSAKSI LUNAS</div>
            <h4 class="fw-bold text-primary mt-1 mb-1">{{ summary.total_paid_transactions }} Transaksi</h4>
            <small class="text-muted">Periode terpilih</small>
          </div>
        </div>
      </div>

      <div class="col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm h-100 border-start border-warning border-4">
          <div class="card-body">
            <div class="small text-muted fw-semibold">PESANAN AKTIF (LIVE)</div>
            <h4 class="fw-bold text-warning mt-1 mb-1">{{ summary.active_orders_count }} Pesanan</h4>
            <small class="text-muted">Status ordered & prepared</small>
          </div>
        </div>
      </div>

      <div class="col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm h-100 border-start border-danger border-4">
          <div class="card-body">
            <div class="small text-muted fw-semibold">BATAL & REFUND</div>
            <h4 class="fw-bold text-danger mt-1 mb-1">{{ summary.total_cancelled_transactions }} Batal</h4>
            <small class="text-muted">Total Refund: Rp {{ Number(summary.total_refunded).toLocaleString('id-ID') }}</small>
          </div>
        </div>
      </div>
    </div>

    <!-- Baris Tengah: Grafik Tren Harian & Menu Terlaris -->
    <div class="row g-4 mb-4">
      <!-- Grafik Batang Pendapatan Harian -->
      <div class="col-lg-7">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-header bg-white fw-bold">
            <i class="bi bi-bar-chart-line me-1 text-primary"></i> Grafik Penjualan Harian
          </div>
          <div class="card-body">
            <div v-if="dailySales.length === 0" class="text-center text-muted py-5">
              Belum ada data penjualan lunas pada periode ini.
            </div>
            <div v-else>
              <div v-for="day in dailySales" :key="day.date" class="mb-3">
                <div class="d-flex justify-content-between small mb-1">
                  <span class="fw-semibold">{{ formatDate(day.date) }} ({{ day.transactions }} trx)</span>
                  <span class="fw-bold text-success">Rp {{ Number(day.revenue).toLocaleString('id-ID') }}</span>
                </div>
                <div class="progress" style="height: 14px;">
                  <div
                    class="progress-bar bg-success"
                    role="progressbar"
                    :style="{ width: getBarWidth(day.revenue) + '%' }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Top 5 Menu Terlaris -->
      <div class="col-lg-5">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-header bg-white fw-bold">
            <i class="bi bi-trophy me-1 text-warning"></i> 5 Menu Terlaris
          </div>
          <div class="card-body p-0">
            <div v-if="topMenus.length === 0" class="text-center text-muted py-5">
              Belum ada data menu terjual.
            </div>
            <ul v-else class="list-group list-group-flush">
              <li
                v-for="(item, index) in topMenus"
                :key="item.menu_id"
                class="list-group-item d-flex justify-content-between align-items-center py-3"
              >
                <div class="d-flex align-items-center">
                  <span class="badge bg-primary rounded-pill me-3">#{{ index + 1 }}</span>
                  <div>
                    <div class="fw-bold">{{ item.menu?.name }}</div>
                    <small class="text-muted">{{ item.menu?.category?.name }}</small>
                  </div>
                </div>
                <div class="text-end">
                  <div class="fw-bold text-dark">{{ item.total_qty }} Porsi</div>
                  <small class="text-success">Rp {{ Number(item.total_sales).toLocaleString('id-ID') }}</small>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- Baris Bawah: Tabel Riwayat Transaksi Lengkap -->
    <div class="card border-0 shadow-sm">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span class="fw-bold"><i class="bi bi-clock-history me-1 text-primary"></i> Riwayat Transaksi</span>
        <div class="d-flex gap-2">
          <input
            v-model="txSearch"
            @keyup.enter="fetchTransactions(1)"
            type="text"
            class="form-control form-control-sm"
            placeholder="Cari No. TRX / Pelanggan..."
          />
          <select v-model="txStatus" @change="fetchTransactions(1)" class="form-select form-select-sm">
            <option value="">Semua Status</option>
            <option value="paid">Paid (Lunas)</option>
            <option value="prepared">Prepared (Siap Bayar)</option>
            <option value="ordered">Ordered (Diproses)</option>
            <option value="cancelled">Cancelled (Batal)</option>
          </select>
        </div>
      </div>
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>No. Transaksi</th>
              <th>Waktu</th>
              <th>Meja</th>
              <th>Pelanggan</th>
              <th>Pelayan</th>
              <th>Metode</th>
              <th>Total</th>
              <th>Status</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="transactions.length === 0">
              <td colspan="9" class="text-center text-muted py-4">Tidak ada riwayat transaksi ditemukan.</td>
            </tr>
            <tr v-for="tx in transactions" :key="tx.id">
              <td class="fw-semibold small">{{ tx.transaction_number }}</td>
              <td class="small text-muted">{{ formatDateTime(tx.created_at) }}</td>
              <td><span class="badge bg-light text-dark border">{{ tx.table?.table_number }}</span></td>
              <td>{{ tx.customer_name }}</td>
              <td class="small">{{ tx.waiter?.name }}</td>
              <td class="small text-uppercase">{{ tx.payment?.payment_method || '-' }}</td>
              <td class="fw-bold">Rp {{ Number(tx.total_amount).toLocaleString('id-ID') }}</td>
              <td>
                <span
                  class="badge"
                  :class="{
                    'bg-success': tx.status === 'paid',
                    'bg-info text-dark': tx.status === 'prepared',
                    'bg-warning text-dark': tx.status === 'ordered',
                    'bg-danger': tx.status === 'cancelled'
                  }"
                >
                  {{ tx.status.toUpperCase() }}
                </span>
              </td>
              <td>
                <button @click="openDetail(tx.id)" class="btn btn-outline-primary btn-sm">
                  <i class="bi bi-eye"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="pagination.last_page > 1" class="card-footer bg-white d-flex justify-content-between align-items-center">
        <small class="text-muted">Halaman {{ pagination.current_page }} dari {{ pagination.last_page }}</small>
        <div class="btn-group btn-group-sm">
          <button
            class="btn btn-outline-secondary"
            :disabled="pagination.current_page === 1"
            @click="fetchTransactions(pagination.current_page - 1)"
          >
            Sebelumnya
          </button>
          <button
            class="btn btn-outline-secondary"
            :disabled="pagination.current_page === pagination.last_page"
            @click="fetchTransactions(pagination.current_page + 1)"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Detail Transaksi & Jejak Audit -->
    <div v-if="detailOrder" class="modal d-block" style="background: rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content border-0 shadow">
          <div class="modal-header bg-dark text-white">
            <h6 class="modal-title fw-bold">Detail Transaksi: {{ detailOrder.transaction_number }}</h6>
            <button @click="detailOrder = null" class="btn-close btn-close-white"></button>
          </div>
          <div class="modal-body">
            <div class="row small mb-3">
              <div class="col-sm-6">
                <div><strong>Meja:</strong> {{ detailOrder.table?.table_number }}</div>
                <div><strong>Pelanggan:</strong> {{ detailOrder.customer_name }}</div>
                <div><strong>Dicatat oleh:</strong> {{ detailOrder.waiter?.name }}</div>
              </div>
              <div class="col-sm-6">
                <div><strong>Status:</strong> {{ detailOrder.status.toUpperCase() }}</div>
                <div v-if="detailOrder.payment">
                  <strong>Kasir:</strong> {{ detailOrder.payment.cashier?.name }} ({{ detailOrder.payment.payment_method.toUpperCase() }})
                </div>
                <div v-if="detailOrder.cancel_reason" class="text-danger">
                  <strong>Alasan Batal:</strong> {{ detailOrder.cancel_reason }}
                </div>
              </div>
            </div>

            <h6 class="fw-bold small border-bottom pb-1">Rincian Item</h6>
            <ul class="list-group list-group-flush small mb-3">
              <li v-for="item in detailOrder.items" :key="item.id" class="list-group-item d-flex justify-content-between px-0">
                <span :class="{ 'text-decoration-line-through text-muted': item.status === 'voided' }">
                  {{ item.quantity }}x {{ item.menu?.name }}
                  <span v-if="item.status === 'voided'" class="badge bg-danger ms-1">VOID</span>
                </span>
                <span>Rp {{ Number(item.subtotal).toLocaleString('id-ID') }}</span>
              </li>
            </ul>

            <h6 class="fw-bold small border-bottom pb-1">Jejak Audit Status (Audit Trail)</h6>
            <ul class="list-unstyled small mb-0">
              <li v-for="hist in detailOrder.status_histories" :key="hist.id" class="mb-1">
                <span class="badge bg-secondary me-1">{{ hist.status.toUpperCase() }}</span>
                <span class="text-muted">{{ formatDateTime(hist.created_at) }}</span> —
                {{ hist.notes }}
              </li>
            </ul>
          </div>
          <div class="modal-footer">
            <button @click="detailOrder = null" class="btn btn-secondary btn-sm">Tutup</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api from '../../services/api';

const filter = reactive({
  period: 'month',
  start_date: '',
  end_date: '',
});

const summary = reactive({
  total_revenue: 0,
  total_paid_transactions: 0,
  active_orders_count: 0,
  total_cancelled_transactions: 0,
  cash_total: 0,
  transfer_total: 0,
  total_refunded: 0,
});

const topMenus = ref([]);
const dailySales = ref([]);
const transactions = ref([]);
const txSearch = ref('');
const txStatus = ref('');
const detailOrder = ref(null);
const pagination = reactive({ current_page: 1, last_page: 1 });

const maxDailyRevenue = computed(() => {
  if (dailySales.value.length === 0) return 1;
  return Math.max(...dailySales.value.map((d) => Number(d.revenue)), 1);
});

const getBarWidth = (revenue) => {
  return Math.round((Number(revenue) / maxDailyRevenue.value) * 100);
};

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDateTime = (dateStr) => {
  return new Date(dateStr).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const fetchDashboardData = async () => {
  const res = await api.get('/reports/dashboard', { params: filter });
  const data = res.data.data;

  Object.assign(summary, data.summary);
  topMenus.value = data.top_menus;
  dailySales.value = data.daily_sales;

  // Sinkronkan input tanggal dengan hasil filter server
  filter.start_date = data.filter.start_date || '';
  filter.end_date = data.filter.end_date || '';
};

const fetchTransactions = async (page = 1) => {
  const res = await api.get('/orders', {
    params: {
      page,
      per_page: 10,
      search: txSearch.value,
      status: txStatus.value,
      start_date: filter.start_date || undefined,
      end_date: filter.end_date || undefined,
    },
  });
  transactions.value = res.data.data.data;
  pagination.current_page = res.data.data.current_page;
  pagination.last_page = res.data.data.last_page;
};

const setPeriod = async (period) => {
  filter.period = period;
  if (period !== 'custom') {
    filter.start_date = '';
    filter.end_date = '';
  }
  await fetchDashboardData();
  await fetchTransactions(1);
};

const applyCustomDate = async () => {
  if (!filter.start_date || !filter.end_date) {
    return alert('Pilih tanggal mulai dan tanggal akhir terlebih dahulu.');
  }
  filter.period = 'custom';
  await fetchDashboardData();
  await fetchTransactions(1);
};

const openDetail = async (orderId) => {
  const res = await api.get(`/orders/${orderId}`);
  detailOrder.value = res.data.data;
};

const exportCsv = () => {
  const headers = ['No Transaksi', 'Waktu', 'Meja', 'Pelanggan', 'Status', 'Metode', 'Total'];
  const rows = transactions.value.map((tx) => [
    tx.transaction_number,
    tx.created_at,
    tx.table?.table_number || '',
    `"${tx.customer_name || ''}"`,
    tx.status,
    tx.payment?.payment_method || '-',
    tx.total_amount,
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `laporan_penjualan_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

onMounted(async () => {
  await fetchDashboardData();
  await fetchTransactions(1);
});
</script>