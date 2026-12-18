<template>
  <div>
    <!-- Header Dashboard & Filter Periode -->
    <div class="d-flex flex-wrap justify-content-between align-items-center bg-white p-3 rounded shadow-sm mb-4 gap-3">
      <div>
        <h4 class="fw-bold text-dark mb-0">
          <i class="bi bi-graph-up-arrow text-primary me-2"></i>Dashboard Laporan Penjualan
        </h4>
        <small class="text-muted">Ringkasan omzet, menu terlaris, filter refund, dan ekspor CSV lengkap</small>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <div class="btn-group btn-group-sm">
          <button
            v-for="p in periods"
            :key="p.value"
            type="button"
            class="btn"
            :class="filter.period === p.value ? 'btn-primary' : 'btn-outline-primary'"
            :disabled="loadingDashboard"
            @click="selectPeriod(p.value)"
          >
            {{ p.label }}
          </button>
        </div>

        <input v-model="filter.start_date" type="date" class="form-control form-control-sm" style="width: auto;" />
        <span class="small text-muted">s/d</span>
        <input v-model="filter.end_date" type="date" class="form-control form-control-sm" style="width: auto;" />
        <button @click="applyCustomDate" class="btn btn-dark btn-sm" :disabled="loadingDashboard">
          <span v-if="loadingDashboard" class="spinner-border spinner-border-sm me-1"></span>
          <i v-else class="bi bi-funnel me-1"></i> Terapkan
        </button>
      </div>
    </div>

    <!-- 4 Kartu Ringkasan KPI -->
    <div v-if="loadingDashboard" class="card border-0 shadow-sm mb-4">
      <div class="card-body text-center py-5 text-muted">
        <div class="spinner-border text-primary mb-2" role="status"></div>
        <p class="mb-0 small">Memuat ringkasan laporan penjualan dari database...</p>
      </div>
    </div>

    <div v-else class="row g-3 mb-4">
      <div class="col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm border-start border-4 border-success h-100">
          <div class="card-body">
            <div class="text-muted small fw-semibold text-uppercase">Total Omzet (Lunas)</div>
            <h3 class="fw-bold text-success my-2">
              Rp {{ Number(summary.total_revenue).toLocaleString('id-ID') }}
            </h3>
            <small class="text-muted">
              Cash: Rp {{ Number(summary.cash_total).toLocaleString('id-ID') }} •
              Transfer: Rp {{ Number(summary.transfer_total).toLocaleString('id-ID') }}
            </small>
          </div>
        </div>
      </div>

      <div class="col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm border-start border-4 border-primary h-100">
          <div class="card-body">
            <div class="text-muted small fw-semibold text-uppercase">Transaksi Lunas</div>
            <h3 class="fw-bold text-primary my-2">{{ summary.total_paid_transactions }}</h3>
            <small class="text-muted">Rata-rata: Rp {{ Number(averageOrderValue).toLocaleString('id-ID') }} / order</small>
          </div>
        </div>
      </div>

      <div class="col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm border-start border-4 border-warning h-100">
          <div class="card-body">
            <div class="text-muted small fw-semibold text-uppercase">Pesanan Aktif Saat Ini</div>
            <h3 class="fw-bold text-warning my-2">{{ summary.active_orders_count }}</h3>
            <small class="text-muted">Ordered & Prepared</small>
          </div>
        </div>
      </div>

      <div class="col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm border-start border-4 border-danger h-100">
          <div class="card-body">
            <div class="text-muted small fw-semibold text-uppercase">Dibatalkan / Refund</div>
            <h3 class="fw-bold text-danger my-2">{{ summary.total_cancelled_transactions }} Order</h3>
            <small class="text-muted">Total Refund: Rp {{ Number(summary.total_refunded).toLocaleString('id-ID') }}</small>
          </div>
        </div>
      </div>
    </div>

    <!-- Grafik Pendapatan Harian & Menu Terlaris -->
    <div v-if="!loadingDashboard" class="row g-4 mb-4">
      <div class="col-lg-7">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-header bg-white fw-bold d-flex justify-content-between align-items-center">
            <span><i class="bi bi-bar-chart-fill text-primary me-2"></i>Tren Pendapatan Harian</span>
            <span class="badge bg-light text-dark border">
              Cash: Rp {{ Number(summary.cash_total).toLocaleString('id-ID') }} |
              Transfer: Rp {{ Number(summary.transfer_total).toLocaleString('id-ID') }}
            </span>
          </div>
          <div class="card-body">
            <div v-if="dailySales.length === 0" class="text-center text-muted py-5">
              Belum ada transaksi lunas pada rentang tanggal ini.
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

      <div class="col-lg-5">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-header bg-white fw-bold">
            <i class="bi bi-trophy-fill text-warning me-2"></i>5 Menu Terlaris
          </div>
          <div class="card-body p-0">
            <div v-if="topMenus.length === 0" class="text-center text-muted py-5">
              Belum ada data penjualan menu.
            </div>
            <ul v-else class="list-group list-group-flush">
              <li
                v-for="(item, idx) in topMenus"
                :key="item.menu_id"
                class="list-group-item d-flex justify-content-between align-items-center py-3"
              >
                <div class="d-flex align-items-center">
                  <span
                    class="badge rounded-pill me-3"
                    :class="idx === 0 ? 'bg-warning text-dark' : 'bg-secondary'"
                  >
                    #{{ idx + 1 }}
                  </span>
                  <div>
                    <div class="fw-bold">{{ item.menu?.name || item.menu_name || '-' }}</div>
                    <small class="text-muted">Omzet: Rp {{ Number(item.total_sales || 0).toLocaleString('id-ID') }}</small>
                  </div>
                </div>
                <span class="badge bg-primary fs-6">{{ item.total_qty }} porsi</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- Tabel Riwayat Transaksi -->
    <div class="card border-0 shadow-sm">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span class="fw-bold"><i class="bi bi-clock-history me-2"></i>Riwayat Transaksi</span>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <!-- Toggle Filter Khusus Transaksi Refund -->
          <div class="form-check form-switch mb-0 me-2">
            <input
              v-model="txFilter.has_refund"
              @change="fetchTransactions(1)"
              class="form-check-input"
              type="checkbox"
              id="filterRefundSwitch"
            />
            <label class="form-check-label small fw-bold text-danger" for="filterRefundSwitch">
              Hanya Refund
            </label>
          </div>

          <select v-model="txFilter.status" @change="fetchTransactions(1)" class="form-select form-select-sm" style="width: auto;">
            <option value="">Semua Status</option>
            <option value="paid">Paid (Lunas)</option>
            <option value="already_paid">Already Paid</option>
            <option value="prepared">Prepared</option>
            <option value="ordered">Ordered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <input
            v-model="txFilter.search"
            @keyup.enter="fetchTransactions(1)"
            type="text"
            class="form-control form-control-sm"
            placeholder="Cari TRX / Nama..."
            style="width: 170px;"
          />

          <button @click="exportExcel" class="btn btn-success btn-sm fw-semibold" :disabled="exportingCsv">
            <span v-if="exportingCsv" class="spinner-border spinner-border-sm me-1"></span>
            <i v-else class="bi bi-file-earmark-excel me-1"></i>
            {{ exportingCsv ? 'Menyiapkan Excel...' : 'Export Excel (.xlsx)' }}
          </button>
        </div>
      </div>

      <div class="card-body table-responsive">
        <div v-if="loadingTx" class="text-center py-4 text-muted">
          <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
          <span>Memuat riwayat transaksi dari database...</span>
        </div>

        <table v-else class="table table-hover align-middle small">
          <thead class="table-light">
            <tr>
              <th>No. Transaksi</th>
              <th>Waktu Pesan & Bayar</th>
              <th>Meja</th>
              <th>Pelanggan</th>
              <th>Metode Bayar</th>
              <th>Total</th>
              <th>Detail Refund</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="transactions.length === 0">
              <td colspan="8" class="text-center text-muted py-4">Tidak ada transaksi ditemukan sesuai filter ini.</td>
            </tr>
            <tr v-for="tx in transactions" :key="tx.id">
              <td class="fw-bold">{{ tx.transaction_number }}</td>
              <td>
                <div class="text-primary" style="font-size: 0.78rem;">
                  <i class="bi bi-clock me-1"></i>Pesan: {{ formatDateTime(tx.created_at) }}
                </div>
                <div v-if="tx.payment?.paid_at" class="text-success" style="font-size: 0.78rem;">
                  <i class="bi bi-check2-circle me-1"></i>Bayar: {{ formatDateTime(tx.payment.paid_at) }}
                </div>
              </td>
              <td><span class="badge bg-dark">{{ tx.table?.table_number }}</span></td>
              <td>{{ tx.customer_name }}</td>
              <td class="text-uppercase">{{ tx.payment?.payment_method || '-' }}</td>
              <td class="fw-bold">Rp {{ Number(tx.total_amount).toLocaleString('id-ID') }}</td>
              <td>
                <template v-if="Number(tx.payment?.refunded_amount) > 0">
                  <div class="text-danger fw-bold">
                    -Rp {{ Number(tx.payment.refunded_amount).toLocaleString('id-ID') }}
                  </div>
                  <div class="text-muted" style="font-size: 0.72rem; max-width: 180px;">
                    {{ tx.payment.refund_reason || '-' }}
                  </div>
                </template>
                <span v-else class="text-muted">-</span>
              </td>
              <td>
                <span
                  class="badge"
                  :class="{
                    'bg-success': tx.status === 'paid',
                    'bg-info text-dark': tx.status === 'already_paid',
                    'bg-primary': tx.status === 'prepared',
                    'bg-warning text-dark': tx.status === 'ordered',
                    'bg-danger': tx.status === 'cancelled'
                  }"
                >
                  {{ formatStatusLabel(tx.status) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="!loadingTx && pagination.last_page > 1" class="d-flex justify-content-between align-items-center mt-3">
          <small class="text-muted">
            Menampilkan {{ transactions.length }} dari total {{ pagination.total }} transaksi (Halaman {{ pagination.current_page }} / {{ pagination.last_page }})
          </small>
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
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import * as XLSX from 'xlsx';
import api from '../../services/api';

// Gunakan value yang sesuai validasi ReportController: today, week, month, all
const periods = [
  { label: 'Hari Ini', value: 'today' },
  { label: 'Minggu Ini', value: 'week' },
  { label: 'Bulan Ini', value: 'month' },
  { label: 'Semua', value: 'all' },
];

const loadingDashboard = ref(true);
const loadingTx = ref(true);
const exportingCsv = ref(false);

const filter = reactive({
  period: 'month',
  start_date: '',
  end_date: '',
});

const txFilter = reactive({
  status: '',
  search: '',
  has_refund: false,
});

// Sinkron dengan struktur JSON summary dari ReportController.php
const summary = reactive({
  total_revenue: 0,
  total_paid_transactions: 0,
  active_orders_count: 0,
  total_cancelled_transactions: 0,
  cash_total: 0,
  transfer_total: 0,
  total_refunded: 0,
});

const dailySales = ref([]);
const topMenus = ref([]);
const transactions = ref([]);
const pagination = ref({ current_page: 1, last_page: 1, total: 0 });

const averageOrderValue = computed(() => {
  if (!summary.total_paid_transactions) return 0;
  return Math.round(Number(summary.total_revenue) / Number(summary.total_paid_transactions));
});

const maxDailyRevenue = computed(() => {
  if (dailySales.value.length === 0) return 1;
  return Math.max(...dailySales.value.map((d) => Number(d.revenue)), 1);
});

const getBarWidth = (revenue) => {
  return Math.round((Number(revenue) / maxDailyRevenue.value) * 100);
};

const formatStatusLabel = (status) => {
  if (status === 'already_paid') return 'ALREADY PAID';
  return status.toUpperCase();
};

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const fetchDashboardData = async () => {
  loadingDashboard.value = true;
  try {
    const params = { period: filter.period };
    if (filter.period === 'custom' && filter.start_date && filter.end_date) {
      params.start_date = filter.start_date;
      params.end_date = filter.end_date;
    }

    const res = await api.get('/reports/dashboard', { params });
    const data = res.data.data;

    Object.assign(summary, data.summary);
    dailySales.value = data.daily_sales || [];
    topMenus.value = data.top_menus || [];

    // Sinkronkan tanggal dari object filter server
    filter.start_date = data.filter?.start_date || '';
    filter.end_date = data.filter?.end_date || '';
  } catch (err) {
    console.error('Gagal memuat dashboard:', err);
  } finally {
    loadingDashboard.value = false;
  }
};

const fetchTransactions = async (page = 1) => {
  loadingTx.value = true;
  try {
    const params = {
      page,
      per_page: 10,
      status: txFilter.status || undefined,
      search: txFilter.search || undefined,
      has_refund: txFilter.has_refund ? 1 : undefined,
      start_date: filter.start_date || undefined,
      end_date: filter.end_date || undefined,
    };

    const res = await api.get('/orders', { params });
    transactions.value = res.data.data.data;
    pagination.value = {
      current_page: res.data.data.current_page,
      last_page: res.data.data.last_page,
      total: res.data.data.total,
    };
  } catch (err) {
    console.error('Gagal memuat riwayat transaksi:', err);
  } finally {
    loadingTx.value = false;
  }
};

const selectPeriod = async (periodValue) => {
  filter.period = periodValue;
  if (periodValue !== 'custom') {
    filter.start_date = '';
    filter.end_date = '';
  }
  await fetchDashboardData();
  await fetchTransactions(1);
};

const applyCustomDate = async () => {
  if (!filter.start_date || !filter.end_date) {
    alert('Pilih tanggal mulai dan tanggal akhir terlebih dahulu.');
    return;
  }
  filter.period = 'custom';
  await fetchDashboardData();
  await fetchTransactions(1);
};

const exportExcel = async () => {
  exportingCsv.value = true;
  try {
    const params = {
      per_page: 5000,
      status: txFilter.status || undefined,
      search: txFilter.search || undefined,
      has_refund: txFilter.has_refund ? 1 : undefined,
      start_date: filter.start_date || undefined,
      end_date: filter.end_date || undefined,
    };

    const res = await api.get('/orders', { params });
    const allOrders = res.data.data.data || [];

    if (allOrders.length === 0) {
      alert('Tidak ada data transaksi untuk diekspor pada filter ini.');
      return;
    }

    // 1. Susun data menjadi array of objects (kunci object = nama header kolom Excel)
    const rows = allOrders.map((t) => ({
      'No Transaksi': t.transaction_number,
      'Waktu Pesan': formatDateTime(t.created_at),
      'Waktu Bayar': t.payment?.paid_at ? formatDateTime(t.payment.paid_at) : '-',
      'Meja': t.table?.table_number || '-',
      'Pelanggan': t.customer_name || '-',
      'Metode Bayar': t.payment?.payment_method?.toUpperCase() || '-',
      'Total Tagihan': Number(t.total_amount || 0),
      'Nominal Refund': Number(t.payment?.refunded_amount || 0),
      'Alasan Refund': t.payment?.refund_reason || '-',
      'Status': formatStatusLabel(t.status),
    }));

    // 2. Buat worksheet & workbook Excel
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // 3. Atur lebar kolom agar teks tidak terpotong di Excel
    worksheet['!cols'] = [
      { wch: 20 }, // No Transaksi
      { wch: 22 }, // Waktu Pesan
      { wch: 22 }, // Waktu Bayar
      { wch: 10 }, // Meja
      { wch: 22 }, // Pelanggan
      { wch: 15 }, // Metode Bayar
      { wch: 16 }, // Total Tagihan
      { wch: 16 }, // Nominal Refund
      { wch: 28 }, // Alasan Refund
      { wch: 15 }, // Status
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan Transaksi');

    // 4. Download file .xlsx
    const startLabel = filter.start_date || 'awal';
    const endLabel = filter.end_date || 'akhir';
    const refundSuffix = txFilter.has_refund ? '-refund' : '';
    const fileName = `laporan-transaksi-${startLabel}_sd_${endLabel}${refundSuffix}.xlsx`;

    XLSX.writeFile(workbook, fileName);
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal mengekspor data Excel.');
  } finally {
    exportingCsv.value = false;
  }
};

onMounted(async () => {
  await fetchDashboardData();
  await fetchTransactions(1);
});
</script>