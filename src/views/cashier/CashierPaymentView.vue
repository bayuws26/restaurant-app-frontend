<template>
  <div>
    <!-- Header Kasir -->
    <div class="d-flex flex-wrap justify-content-between align-items-center bg-white p-3 rounded shadow-sm mb-4 gap-2">
      <div>
        <h4 class="fw-bold text-success mb-0">
          <i class="bi bi-cash-coin me-2"></i>Kasir & Pembayaran Tagihan
        </h4>
        <small class="text-muted">Pesanan berstatus <strong>PREPARED</strong> maupun <strong>ORDERED</strong> (bayar di awal) dapat langsung diproses</small>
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
          :class="{ active: activeTab === 'early_pay', 'bg-warning text-dark': activeTab === 'early_pay' }"
          @click="switchTab('early_pay')"
        >
          <i class="bi bi-hourglass-split me-1"></i> Masih Dimasak / Bayar Awal
          <span v-if="earlyPayCount" class="badge bg-dark text-warning ms-1">{{ earlyPayCount }}</span>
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
        <div v-if="loading" class="card border-0 shadow-sm">
          <div class="card-body text-center py-5 text-muted">
            <div class="spinner-border text-success mb-2" role="status"></div>
            <p class="mb-0">Memuat daftar pesanan dari database...</p>
          </div>
        </div>

        <div v-else-if="orders.length === 0" class="card border-0 shadow-sm">
          <div class="card-body text-center py-5 text-muted">
            <i class="bi bi-inbox fs-1 d-block mb-2"></i>
            Tidak ada data pesanan pada tab <strong>{{ getTabTitle(activeTab) }}</strong>.
          </div>
        </div>

        <div v-else class="row g-3">
          <div v-for="order in orders" :key="order.id" class="col-md-6">
            <div
              class="card h-100 shadow-sm"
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
                    'bg-info text-dark': order.status === 'already_paid',
                    'bg-primary': order.status === 'paid'
                  }"
                >
                  {{ formatStatusLabel(order.status) }}
                </span>
              </div>
              <div class="card-body">
                <div class="small text-muted">{{ order.transaction_number }}</div>
                <div class="fw-semibold mb-1">{{ order.customer_name }}</div>

                <!-- Tanggal & Waktu Pesan -->
                <div class="text-primary fw-semibold" style="font-size: 0.78rem;">
                  <i class="bi bi-clock me-1"></i>Pesan: {{ formatDateTime(order.created_at) }}
                </div>

                <!-- Tanggal & Waktu Bayar (Muncul di Riwayat Lunas / Already Paid) -->
                <div v-if="order.payment?.paid_at" class="text-success fw-semibold mt-1" style="font-size: 0.78rem;">
                  <i class="bi bi-check2-circle me-1"></i>Bayar: {{ formatDateTime(order.payment.paid_at) }}
                </div>

                <div class="small text-muted my-2">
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
        <div class="card border-0 shadow-sm sticky-top" style="top: 80px;">
          <div class="card-header bg-dark text-white fw-bold d-flex justify-content-between align-items-center">
            <span><i class="bi bi-receipt me-1"></i> Rincian & Proses Pembayaran</span>
            <!-- Tombol Cetak Struk untuk pesanan yang sudah dibayar -->
            <button
              v-if="selectedOrder && ['already_paid', 'paid'].includes(selectedOrder.status)"
              @click="openPrintModal(selectedOrder)"
              class="btn btn-warning btn-sm fw-bold py-0 px-2"
            >
              <i class="bi bi-printer-fill me-1"></i> Cetak Struk
            </button>
          </div>
          <div class="card-body">
            <div v-if="!selectedOrder" class="text-center text-muted py-5">
              <i class="bi bi-hand-index-thumb fs-2 d-block mb-2"></i>
              Klik salah satu kartu pesanan di sebelah kiri untuk melihat rincian tagihan.
            </div>

            <div v-else>
              <div class="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <h5 class="fw-bold mb-0">Meja {{ selectedOrder.table?.table_number }}</h5>
                  <small class="text-muted">{{ selectedOrder.transaction_number }} • {{ selectedOrder.customer_name }}</small>
                  <div class="text-primary small fw-semibold mt-1">
                    <i class="bi bi-clock me-1"></i>Waktu Pesan: {{ formatDateTime(selectedOrder.created_at) }}
                  </div>
                  <div v-if="selectedOrder.payment?.paid_at" class="text-success small fw-semibold">
                    <i class="bi bi-cash-stack me-1"></i>Waktu Bayar: {{ formatDateTime(selectedOrder.payment.paid_at) }}
                  </div>
                </div>
                <span
                  class="badge"
                  :class="{
                    'bg-success': selectedOrder.status === 'prepared',
                    'bg-warning text-dark': selectedOrder.status === 'ordered',
                    'bg-info text-dark': selectedOrder.status === 'already_paid',
                    'bg-primary': selectedOrder.status === 'paid'
                  }"
                >
                  {{ formatStatusLabel(selectedOrder.status) }}
                </span>
              </div>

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
                    <button
                      v-if="item.status === 'active' && !['already_paid', 'paid'].includes(selectedOrder.status)"
                      @click="handleVoidItem(item)"
                      class="btn btn-outline-danger btn-sm py-0 px-2"
                    >
                      Void
                    </button>
                    <button
                      v-if="item.status === 'active' && ['already_paid', 'paid'].includes(selectedOrder.status)"
                      @click="handleRefundItem(item)"
                      class="btn btn-outline-warning btn-sm py-0 px-2"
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

              <!-- Info jika status 'ordered' -->
              <div v-if="selectedOrder.status === 'ordered'" class="alert alert-info py-2 small">
                <i class="bi bi-info-circle-fill me-1"></i>
                Pesanan masih dimasak dapur, namun <strong>sudah dapat dibayar di awal</strong> (status akan menjadi <strong>ALREADY PAID</strong> sampai Chef selesai memasak).
              </div>

              <!-- Info jika sudah 'already_paid' -->
              <div v-if="selectedOrder.status === 'already_paid'" class="alert alert-info small mb-0">
                <i class="bi bi-check-circle-fill me-1"></i>
                <strong>ALREADY PAID</strong> via <strong>{{ selectedOrder.payment?.payment_method?.toUpperCase() }}</strong>
                (Rp {{ Number(selectedOrder.payment?.amount_paid).toLocaleString('id-ID') }}).
                <div v-if="Number(selectedOrder.payment?.refunded_amount) > 0" class="text-danger fw-semibold mt-1">
                  Total Refund: Rp {{ Number(selectedOrder.payment.refunded_amount).toLocaleString('id-ID') }}
                </div>
                <div class="mt-2">
                  <button @click="openPrintModal(selectedOrder)" class="btn btn-dark btn-sm w-100">
                    <i class="bi bi-printer me-1"></i> Cetak Struk Pembayaran
                  </button>
                </div>
              </div>

              <!-- Info jika sudah 'paid' -->
              <div v-else-if="selectedOrder.status === 'paid'" class="alert alert-success small mb-0">
                <i class="bi bi-check-circle-fill me-1"></i>
                Pesanan ini sudah lunas dibayar via <strong>{{ selectedOrder.payment?.payment_method?.toUpperCase() }}</strong>
                (Rp {{ Number(selectedOrder.payment?.amount_paid).toLocaleString('id-ID') }}).
                <div v-if="Number(selectedOrder.payment?.refunded_amount) > 0" class="text-danger fw-semibold mt-1">
                  Total Refund: Rp {{ Number(selectedOrder.payment.refunded_amount).toLocaleString('id-ID') }}
                </div>
                <div class="mt-2">
                  <button @click="openPrintModal(selectedOrder)" class="btn btn-dark btn-sm w-100">
                    <i class="bi bi-printer me-1"></i> Cetak Struk Pembayaran
                  </button>
                </div>
              </div>

              <!-- Form Pembayaran -->
              <form v-else-if="['prepared', 'ordered'].includes(selectedOrder.status)" @submit.prevent="submitPayment">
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

                <div v-if="paymentForm.payment_method === 'cash'" class="mb-3">
                  <label class="form-label small fw-bold">Uang Diterima (Rp)</label>
                  <input
                    v-model.number="paymentForm.amount_paid"
                    type="number"
                    min="0"
                    class="form-control form-control-lg fw-bold"
                    required
                  />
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

                  <div
                    class="alert mt-3 mb-0 py-2 d-flex justify-content-between align-items-center"
                    :class="changeAmount >= 0 ? 'alert-success' : 'alert-danger'"
                  >
                    <span class="fw-semibold small">Kembalian:</span>
                    <span class="fw-bold fs-5">
                      {{ changeAmount >= 0 ? `Rp ${changeAmount.toLocaleString('id-ID')}` : 'Uang Kurang!' }}
                    </span>
                  </div>
                </div>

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
                  Selesaikan Pembayaran
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Cetak Struk -->
    <ReceiptPrintModal :order="printableOrder" @close="printableOrder = null" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api from '../../services/api';
import ReceiptPrintModal from '../../components/ReceiptPrintModal.vue';

const activeTab = ref('prepared');
const orders = ref([]);
const preparedCount = ref(0);
const earlyPayCount = ref(0);
const selectedOrder = ref(null);
const printableOrder = ref(null);
const loading = ref(true);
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

const formatStatusLabel = (status) => {
  if (status === 'already_paid') return 'ALREADY PAID';
  return status.toUpperCase();
};

const getTabTitle = (tab) => {
  if (tab === 'prepared') return 'SIAP BAYAR (PREPARED)';
  if (tab === 'early_pay') return 'MASIH DIMASAK / BAYAR AWAL';
  return 'RIWAYAT LUNAS (PAID)';
};

const formatDateTime = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const fetchOrders = async () => {
  loading.value = true;
  try {
    const [resCurrent, resPrepared, resEarlyPay] = await Promise.all([
      api.get('/orders', { params: { status: activeTab.value, per_page: 50 } }),
      api.get('/orders', { params: { status: 'prepared', per_page: 50 } }),
      api.get('/orders', { params: { status: 'early_pay', per_page: 50 } }),
    ]);
    orders.value = resCurrent.data.data.data;
    preparedCount.value = resPrepared.data.data.total;
    earlyPayCount.value = resEarlyPay.data.data.total;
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

const openPrintModal = async (order) => {
  try {
    const res = await api.get(`/orders/${order.id}`);
    printableOrder.value = res.data.data;
  } catch (err) {
    printableOrder.value = order;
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
    printableOrder.value = res.data.data; // Otomatis buka modal pratinjau & cetak struk!
    selectedOrder.value = null;
    await fetchOrders();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal memproses pembayaran.');
  } finally {
    submitting.value = false;
  }
};

const handleVoidItem = async (item) => {
  let qtyToVoid = item.quantity;

  if (item.quantity > 1) {
    const inputQty = prompt(
      `Item "${item.menu?.name}" berjumlah ${item.quantity}.\nMasukkan jumlah (qty) yang ingin di-VOID (1 - ${item.quantity}):`,
      '1'
    );
    if (!inputQty) return;
    qtyToVoid = parseInt(inputQty, 10);
    if (isNaN(qtyToVoid) || qtyToVoid < 1 || qtyToVoid > item.quantity) {
      alert(`Jumlah void tidak valid. Harus antara 1 sampai ${item.quantity}.`);
      return;
    }
  }

  const reason = prompt(`Masukkan alasan void untuk ${qtyToVoid}x "${item.menu?.name}":`);
  if (!reason) return;

  try {
    const res = await api.patch(`/orders/${selectedOrder.value.id}/items/${item.id}/void`, {
      quantity: qtyToVoid,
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
  let qtyToRefund = item.quantity;

  if (item.quantity > 1) {
    const inputQty = prompt(
      `Item "${item.menu?.name}" berjumlah ${item.quantity}.\nMasukkan jumlah (qty) yang ingin di-REFUND (1 - ${item.quantity}):`,
      '1'
    );
    if (!inputQty) return;
    qtyToRefund = parseInt(inputQty, 10);
    if (isNaN(qtyToRefund) || qtyToRefund < 1 || qtyToRefund > item.quantity) {
      alert(`Jumlah refund tidak valid. Harus antara 1 sampai ${item.quantity}.`);
      return;
    }
  }

  const totalRefundRp = (qtyToRefund * Number(item.unit_price)).toLocaleString('id-ID');
  const reason = prompt(`Masukkan alasan refund untuk ${qtyToRefund}x "${item.menu?.name}" (Rp ${totalRefundRp}):`);
  if (!reason) return;

  try {
    const res = await api.post(`/orders/${selectedOrder.value.id}/items/${item.id}/refund`, {
      quantity: qtyToRefund,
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