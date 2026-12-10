<template>
  <div>
    <!-- Header Kasir -->
    <div class="d-flex flex-wrap justify-content-between align-items-center bg-white p-3 rounded shadow-sm mb-4 gap-2">
      <div>
        <h4 class="fw-bold text-success mb-0">
          <i class="bi bi-cash-coin me-2"></i>Kasir & Pembayaran Tagihan
        </h4>
        <small class="text-muted">Pilih tagihan berstatus <strong>PREPARED</strong> untuk memproses pelunasan</small>
      </div>
      <button @click="fetchOrders" class="btn btn-outline-success btn-sm" :disabled="loading">
        <span v-if="loading" class="spinner-border spinner-border-sm me-1"></span>
        <i v-else class="bi bi-arrow-clockwise me-1"></i> Refresh Tagihan
      </button>
    </div>

    <!-- Navigasi Tab Status -->
    <ul class="nav nav-pills mb-4 bg-white p-2 rounded shadow-sm">
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeTab === 'prepared', 'bg-success': activeTab === 'prepared' }"
          @click="switchTab('prepared')"
        >
          <i class="bi bi-check2-circle me-1"></i> Siap Bayar (Prepared)
          <span v-if="preparedCount" class="badge bg-light text-success ms-1">{{ preparedCount }}</span>
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeTab === 'ordered', 'bg-warning text-dark': activeTab === 'ordered' }"
          @click="switchTab('ordered')"
        >
          <i class="bi bi-hourglass-split me-1"></i> Masih Dimasak (Ordered)
        </button>
      </li>
      <li class="nav-item">
        <button
          class="nav-link fw-semibold"
          :class="{ active: activeTab === 'paid', 'bg-primary': activeTab === 'paid' }"
          @click="switchTab('paid')"
        >
          <i class="bi bi-receipt-cutoff me-1"></i> Riwayat Lunas (Paid)
        </button>
      </li>
    </ul>

    <div class="row g-4">
      <!-- Kolom Kiri: Daftar Kartu Pesanan -->
      <div class="col-lg-7">
        <div v-if="orders.length === 0" class="card border-0 shadow-sm">
          <div class="card-body text-center py-5 text-muted">
            <i class="bi bi-inbox fs-1 d-block mb-2"></i>
            Tidak ada data pesanan pada tab <strong>{{ activeTab.toUpperCase() }}</strong>.
          </div>
        </div>

        <div v-else class="row g-3">
          <div v-for="order in orders" :key="order.id" class="col-md-6">
            <div
              class="card h-100 shadow-sm cursor-pointer"
              :class="selectedOrder?.id === order.id ? 'border-success border-2 bg-light' : 'border-0'"
              style="cursor: pointer;"
              @click="selectOrder(order)"
            >
              <div class="card-header bg-white d-flex justify-content-between align-items-center">
                <span class="fs-5 fw-bold text-dark">{{ order.table?.table_number }}</span>
                <span
                  class="badge"
                  :class="{
                    'bg-success': order.status === 'prepared',
                    'bg-warning text-dark': order.status === 'ordered',
                    'bg-primary': order.status === 'paid'
                  }"
                >
                  {{ order.status.toUpperCase() }}
                </span>
              </div>
              <div class="card-body">
                <div class="small text-muted">{{ order.transaction_number }}</div>
                <div class="fw-semibold mb-2">{{ order.customer_name }}</div>
                <div class="small text-muted mb-2">
                  {{ order.items?.filter(i => i.status === 'active').length }} item aktif
                </div>
                <div class="d-flex justify-content-between align-items-center border-top pt-2">
                  <span class="small text-muted">Total Tagihan:</span>
                  <span class="fw-bold text-success fs-6">
                    Rp {{ Number(order.total_amount).toLocaleString('id-ID') }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Kolom Kanan: Panel Detail Tagihan & Form Pembayaran -->
      <div class="col-lg-5">
        <!-- Struk Sukses Setelah Pembayaran -->
        <div v-if="receiptOrder" class="card border-success shadow-sm mb-4">
          <div class="card-header bg-success text-white d-flex justify-content-between align-items-center">
            <span class="fw-bold"><i class="bi bi-check-circle-fill me-1"></i> Struk Pembayaran Lunas</span>
            <button @click="receiptOrder = null" class="btn-close btn-close-white btn-sm"></button>
          </div>
          <div class="card-body">
            <div class="text-center border-bottom pb-2 mb-3">
              <h6 class="fw-bold mb-0">RESTAURANT POS</h6>
              <small class="text-muted">{{ receiptOrder.transaction_number }}</small><br />
              <small class="text-muted">Meja {{ receiptOrder.table?.table_number }} • {{ receiptOrder.customer_name }}</small>
            </div>
            <div v-for="item in receiptOrder.items.filter(i => i.status === 'active')" :key="item.id" class="d-flex justify-content-between small mb-1">
              <span>{{ item.quantity }}x {{ item.menu?.name }}</span>
              <span>Rp {{ Number(item.subtotal).toLocaleString('id-ID') }}</span>
            </div>
            <hr />
            <div class="d-flex justify-content-between fw-bold">
              <span>Total Tagihan</span>
              <span>Rp {{ Number(receiptOrder.total_amount).toLocaleString('id-ID') }}</span>
            </div>
            <div class="d-flex justify-content-between small mt-1">
              <span>Metode ({{ receiptOrder.payment?.payment_method?.toUpperCase() }})</span>
              <span>Rp {{ Number(receiptOrder.payment?.amount_paid).toLocaleString('id-ID') }}</span>
            </div>
            <div class="d-flex justify-content-between small fw-bold text-success mt-1">
              <span>Kembalian</span>
              <span>Rp {{ Number(receiptOrder.payment?.change_amount).toLocaleString('id-ID') }}</span>
            </div>
            <div v-if="receiptOrder.payment?.reference_number" class="small text-muted mt-1">
              Ref Transfer: {{ receiptOrder.payment.reference_number }}
            </div>
          </div>
        </div>

        <!-- Panel Detail & Input Pembayaran -->
        <div class="card border-0 shadow-sm sticky-top" style="top: 80px;">
          <div class="card-header bg-dark text-white fw-bold">
            <i class="bi bi-receipt me-1"></i> Rincian & Proses Pembayaran
          </div>
          <div class="card-body">
            <div v-if="!selectedOrder" class="text-center text-muted py-5">
              <i class="bi bi-hand-index-thumb fs-2 d-block mb-2"></i>
              Klik salah satu kartu pesanan di sebelah kiri untuk melihat rincian tagihan.
            </div>

            <div v-else>
              <div class="d-flex justify-content-between align-items-center mb-2">
                <div>
                  <h5 class="fw-bold mb-0">Meja {{ selectedOrder.table?.table_number }}</h5>
                  <small class="text-muted">{{ selectedOrder.transaction_number }} • {{ selectedOrder.customer_name }}</small>
                </div>
                <span class="badge bg-secondary">{{ selectedOrder.status.toUpperCase() }}</span>
              </div>

              <!-- Daftar Item Pesanan + Tombol Void/Refund -->
              <div class="border rounded p-2 mb-3 bg-light">
                <div
                  v-for="item in selectedOrder.items"
                  :key="item.id"
                  class="d-flex justify-content-between align-items-center py-2 border-bottom"
                >
                  <div :class="{ 'text-decoration-line-through text-muted': item.status === 'voided' }">
                    <div class="fw-semibold small">
                      {{ item.quantity }}x {{ item.menu?.name }}
                      <span v-if="item.status === 'voided'" class="badge bg-danger ms-1">VOID</span>
                    </div>
                    <small class="text-muted">
                      @ Rp {{ Number(item.unit_price).toLocaleString('id-ID') }}
                    </small>
                    <div v-if="item.void_reason" class="text-danger" style="font-size: 0.72rem;">
                      Alasan: {{ item.void_reason }}
                    </div>
                  </div>

                  <div class="d-flex align-items-center gap-2">
                    <span class="fw-semibold small" :class="{ 'text-decoration-line-through text-muted': item.status === 'voided' }">
                      Rp {{ Number(item.subtotal).toLocaleString('id-ID') }}
                    </span>
                    <!-- Tombol Void jika belum dibayar -->
                    <button
                      v-if="item.status === 'active' && selectedOrder.status !== 'paid'"
                      @click="handleVoidItem(item)"
                      class="btn btn-outline-danger btn-sm py-0 px-2"
                      title="Void item tidak terantar"
                    >
                      Void
                    </button>
                    <!-- Tombol Refund jika sudah dibayar -->
                    <button
                      v-if="item.status === 'active' && selectedOrder.status === 'paid'"
                      @click="handleRefundItem(item)"
                      class="btn btn-outline-warning btn-sm py-0 px-2"
                      title="Refund item komplain"
                    >
                      Refund
                    </button>
                  </div>
                </div>

                <div class="d-flex justify-content-between align-items-center pt-2">
                  <span class="fw-bold">TOTAL TAGIHAN</span>
                  <h4 class="fw-bold text-success mb-0">
                    Rp {{ Number(selectedOrder.total_amount).toLocaleString('id-ID') }}
                  </h4>
                </div>
              </div>

              <!-- Peringatan jika status masih 'ordered' -->
              <div v-if="selectedOrder.status === 'ordered'" class="alert alert-warning small">
                <i class="bi bi-exclamation-triangle-fill me-1"></i>
                Pesanan ini masih berstatus <strong>ORDERED</strong> (belum selesai dimasak oleh Chef) sehingga belum dapat dibayar.
              </div>

              <!-- Info jika sudah 'paid' -->
              <div v-else-if="selectedOrder.status === 'paid'" class="alert alert-info small mb-0">
                <i class="bi bi-check-circle-fill me-1"></i>
                Pesanan ini sudah lunas dibayar via <strong>{{ selectedOrder.payment?.payment_method?.toUpperCase() }}</strong>
                (Rp {{ Number(selectedOrder.payment?.amount_paid).toLocaleString('id-ID') }}).
                <div v-if="Number(selectedOrder.payment?.refunded_amount) > 0" class="text-danger fw-semibold mt-1">
                  Total Refund: Rp {{ Number(selectedOrder.payment.refunded_amount).toLocaleString('id-ID') }}
                </div>
              </div>

              <!-- Form Pembayaran (Hanya muncul jika status === 'prepared') -->
              <form v-else-if="selectedOrder.status === 'prepared'" @submit.prevent="submitPayment">
                <div class="mb-3">
                  <label class="form-label small fw-bold">Metode Pembayaran</label>
                  <div class="btn-group w-100">
                    <button
                      type="button"
                      class="btn"
                      :class="paymentForm.payment_method === 'cash' ? 'btn-success' : 'btn-outline-success'"
                      @click="setPaymentMethod('cash')"
                    >
                      <i class="bi bi-cash me-1"></i> Cash (Tunai)
                    </button>
                    <button
                      type="button"
                      class="btn"
                      :class="paymentForm.payment_method === 'transfer' ? 'btn-primary' : 'btn-outline-primary'"
                      @click="setPaymentMethod('transfer')"
                    >
                      <i class="bi bi-bank me-1"></i> Transfer / QRIS
                    </button>
                  </div>
                </div>

                <!-- Input Nominal Bayar (Cash) -->
                <div v-if="paymentForm.payment_method === 'cash'" class="mb-3">
                  <label class="form-label small fw-bold">Uang Diterima (Rp)</label>
                  <input
                    v-model.number="paymentForm.amount_paid"
                    type="number"
                    min="0"
                    class="form-control form-control-lg fw-bold"
                    required
                  />
                  <!-- Tombol Nominal Cepat -->
                  <div class="d-flex flex-wrap gap-1 mt-2">
                    <button
                      type="button"
                      class="btn btn-outline-secondary btn-sm"
                      @click="paymentForm.amount_paid = Number(selectedOrder.total_amount)"
                    >
                      Uang Pas
                    </button>
                    <button type="button" class="btn btn-outline-secondary btn-sm" @click="paymentForm.amount_paid = 50000">
                      50.000
                    </button>
                    <button type="button" class="btn btn-outline-secondary btn-sm" @click="paymentForm.amount_paid = 100000">
                      100.000
                    </button>
                    <button type="button" class="btn btn-outline-secondary btn-sm" @click="paymentForm.amount_paid = 200000">
                      200.000
                    </button>
                  </div>

                  <!-- Tampilan Kembalian -->
                  <div class="alert mt-3 mb-0 py-2 d-flex justify-content-between align-items-center"
                    :class="changeAmount >= 0 ? 'alert-success' : 'alert-danger'"
                  >
                    <span class="fw-semibold small">Kembalian:</span>
                    <span class="fw-bold fs-5">
                      {{ changeAmount >= 0 ? `Rp ${changeAmount.toLocaleString('id-ID')}` : 'Uang Kurang!' }}
                    </span>
                  </div>
                </div>

                <!-- Input Nomor Referensi (Transfer) -->
                <div v-if="paymentForm.payment_method === 'transfer'" class="mb-3">
                  <label class="form-label small fw-bold">Nomor Referensi / Bukti Transfer</label>
                  <input
                    v-model="paymentForm.reference_number"
                    type="text"
                    class="form-control"
                    placeholder="Contoh: TRF-BCA-982312"
                    required
                  />
                  <small class="text-muted">Nominal otomatis sesuai tagihan: Rp {{ Number(selectedOrder.total_amount).toLocaleString('id-ID') }}</small>
                </div>

                <button
                  type="submit"
                  class="btn btn-success w-100 py-2 fw-bold mt-2"
                  :disabled="submitting || (paymentForm.payment_method === 'cash' && changeAmount < 0)"
                >
                  <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
                  <i v-else class="bi bi-check2-all me-1"></i>
                  Selesaikan Pembayaran (Paid)
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api from '../../services/api';

const activeTab = ref('prepared');
const orders = ref([]);
const preparedCount = ref(0);
const selectedOrder = ref(null);
const receiptOrder = ref(null);
const loading = ref(false);
const submitting = ref(false);

const paymentForm = reactive({
  payment_method: 'cash',
  amount_paid: 0,
  reference_number: '',
});

const changeAmount = computed(() => {
  if (!selectedOrder.value) return 0;
  return Number(paymentForm.amount_paid) - Number(selectedOrder.value.total_amount);
});

const fetchOrders = async () => {
  loading.value = true;
  try {
    const [resCurrent, resPrepared] = await Promise.all([
      api.get('/orders', { params: { status: activeTab.value, per_page: 50 } }),
      api.get('/orders', { params: { status: 'prepared', per_page: 50 } }),
    ]);
    orders.value = resCurrent.data.data.data;
    preparedCount.value = resPrepared.data.data.total;
  } catch (err) {
    console.error('Gagal memuat daftar tagihan:', err);
  } finally {
    loading.value = false;
  }
};

const switchTab = (tab) => {
  activeTab.value = tab;
  selectedOrder.value = null;
  fetchOrders();
};

const selectOrder = async (order) => {
  try {
    const res = await api.get(`/orders/${order.id}`);
    selectedOrder.value = res.data.data;
    paymentForm.payment_method = 'cash';
    paymentForm.amount_paid = Number(selectedOrder.value.total_amount);
    paymentForm.reference_number = '';
  } catch (err) {
    alert('Gagal memuat detail pesanan.');
  }
};

const setPaymentMethod = (method) => {
  paymentForm.payment_method = method;
  if (selectedOrder.value) {
    paymentForm.amount_paid = Number(selectedOrder.value.total_amount);
  }
};

const submitPayment = async () => {
  if (!selectedOrder.value) return;

  submitting.value = true;
  try {
    const payload = {
      payment_method: paymentForm.payment_method,
      amount_paid: paymentForm.payment_method === 'transfer'
        ? Number(selectedOrder.value.total_amount)
        : Number(paymentForm.amount_paid),
      reference_number: paymentForm.payment_method === 'transfer' ? paymentForm.reference_number : null,
    };

    const res = await api.post(`/orders/${selectedOrder.value.id}/pay`, payload);
    alert(res.data.message);
    receiptOrder.value = res.data.data;
    selectedOrder.value = null;
    await fetchOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal memproses pembayaran.');
  } finally {
    submitting.value = false;
  }
};

const handleVoidItem = async (item) => {
  const reason = prompt(`Masukkan alasan void item "${item.menu?.name}":`);
  if (!reason) return;

  try {
    const res = await api.patch(`/orders/${selectedOrder.value.id}/items/${item.id}/void`, {
      void_reason: reason,
    });
    alert(res.data.message);
    await selectOrder(selectedOrder.value);
    await fetchOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal melakukan void item.');
  }
};

const handleRefundItem = async (item) => {
  const reason = prompt(`Masukkan alasan refund item "${item.menu?.name}" (Rp ${Number(item.subtotal).toLocaleString('id-ID')}):`);
  if (!reason) return;

  try {
    const res = await api.post(`/orders/${selectedOrder.value.id}/items/${item.id}/refund`, {
      refund_reason: reason,
    });
    alert(res.data.message);
    await selectOrder(selectedOrder.value);
    await fetchOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal memproses refund.');
  }
};

onMounted(fetchOrders);
</script>