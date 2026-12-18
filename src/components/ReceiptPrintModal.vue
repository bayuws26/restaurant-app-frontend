<template>
  <div v-if="order" class="modal fade show d-block" tabindex="-1" style="background: rgba(0,0,0,0.55);">
    <div class="modal-dialog modal-dialog-centered" style="max-width: 400px;">
      <div class="modal-content border-0 shadow-lg">
        <div class="modal-header bg-dark text-white py-2 no-print">
          <h6 class="modal-title fw-bold">
            <i class="bi bi-printer me-1 text-warning"></i> Pratinjau & Cetak Struk
          </h6>
          <button type="button" class="btn-close btn-close-white btn-sm" @click="$emit('close')"></button>
        </div>

        <div class="modal-body bg-light d-flex justify-content-center p-3">
          <!-- AREA STRUK YANG AKAN DICETAK -->
          <div id="printable-receipt" class="bg-white p-3 border font-monospace text-dark" style="width: 310px; font-size: 12px; line-height: 1.4;">
            <!-- Header Restoran dari CMS -->
            <div class="text-center border-bottom border-dark pb-2 mb-2">
              <img
                v-if="settingsState.logo_url"
                :src="settingsState.logo_url"
                alt="Logo Resto"
                class="mb-1"
                style="max-height: 55px; max-width: 130px; object-fit: contain;"
              />
              <div class="fw-bold text-uppercase" style="font-size: 14px;">
                {{ settingsState.restaurant_name }}
              </div>
              <div v-if="settingsState.tagline" style="font-size: 10px;">
                {{ settingsState.tagline }}
              </div>
              <div v-if="settingsState.address" class="mt-1" style="font-size: 11px;">
                {{ settingsState.address }}
              </div>
              <div v-if="settingsState.phone" style="font-size: 11px;">
                Telp: {{ settingsState.phone }}
              </div>
            </div>

            <!-- Info Transaksi, Waktu Pesan & Waktu Bayar -->
            <div class="border-bottom border-dark pb-2 mb-2" style="font-size: 11px;">
              <div class="d-flex justify-content-between">
                <span>No. Trx:</span>
                <span class="fw-bold">{{ order.transaction_number }}</span>
              </div>
              <div class="d-flex justify-content-between">
                <span>Meja / Cust:</span>
                <span>{{ order.table?.table_number }} / {{ order.customer_name }}</span>
              </div>
              <div class="d-flex justify-content-between">
                <span>Kasir:</span>
                <span>{{ order.payment?.cashier?.name || '-' }}</span>
              </div>
              <div class="d-flex justify-content-between">
                <span>Waktu Pesan:</span>
                <span>{{ formatDateTime(order.created_at) }}</span>
              </div>
              <div class="d-flex justify-content-between">
                <span>Waktu Bayar:</span>
                <span>{{ formatDateTime(order.payment?.paid_at) }}</span>
              </div>
            </div>

            <!-- Daftar Item Aktif -->
            <div class="border-bottom border-dark pb-2 mb-2">
              <div
                v-for="item in activeItems"
                :key="item.id"
                class="mb-1"
              >
                <div class="fw-bold">{{ item.menu?.name }}</div>
                <div class="d-flex justify-content-between">
                  <span>{{ item.quantity }} x {{ formatNumber(item.unit_price) }}</span>
                  <span>{{ formatNumber(item.subtotal) }}</span>
                </div>
              </div>
            </div>

            <!-- Ringkasan Total, Bayar, Kembalian, & Refund (jika ada) -->
            <div style="font-size: 12px;">
              <div class="d-flex justify-content-between fw-bold">
                <span>TOTAL</span>
                <span>Rp {{ formatNumber(order.total_amount) }}</span>
              </div>
              <div class="d-flex justify-content-between">
                <span>Bayar ({{ order.payment?.payment_method?.toUpperCase() }})</span>
                <span>Rp {{ formatNumber(order.payment?.amount_paid) }}</span>
              </div>
              <div class="d-flex justify-content-between">
                <span>Kembali</span>
                <span>Rp {{ formatNumber(order.payment?.change_amount) }}</span>
              </div>
              <div v-if="order.payment?.reference_number" class="d-flex justify-content-between" style="font-size: 10px;">
                <span>No. Ref:</span>
                <span>{{ order.payment.reference_number }}</span>
              </div>
              <div v-if="Number(order.payment?.refunded_amount) > 0" class="d-flex justify-content-between text-danger fw-bold mt-1 pt-1 border-top">
                <span>Refund:</span>
                <span>-Rp {{ formatNumber(order.payment.refunded_amount) }}</span>
              </div>
            </div>

            <!-- Footer Struk dari CMS -->
            <div class="text-center border-top border-dark pt-2 mt-2" style="font-size: 11px;">
              <div>{{ settingsState.receipt_footer || 'Terima kasih atas kunjungan Anda!' }}</div>
              <div class="mt-1" style="font-size: 10px;">*** LUNAS ({{ order.status.toUpperCase() }}) ***</div>
            </div>
          </div>
        </div>

        <div class="modal-footer py-2 no-print">
          <button type="button" class="btn btn-secondary btn-sm" @click="$emit('close')">
            Tutup
          </button>
          <button type="button" class="btn btn-primary btn-sm fw-bold" @click="triggerPrint">
            <i class="bi bi-printer-fill me-1"></i> Cetak Struk Sekarang
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSettings } from '../stores/settings';

const props = defineProps({
  order: {
    type: Object,
    default: null,
  },
});

defineEmits(['close']);

const { settingsState } = useSettings();

const activeItems = computed(() => {
  if (!props.order?.items) return [];
  return props.order.items.filter((i) => i.status === 'active');
});

const formatNumber = (val) => {
  return Number(val || 0).toLocaleString('id-ID');
};

const formatDateTime = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const triggerPrint = () => {
  window.print();
};
</script>

<style>
@media print {
  @page {
    margin: 0;
    size: 80mm auto;
  }

  /* 1. Sembunyikan seluruh isi body dengan display: none, KECUALI rantai elemen yang membungkus #printable-receipt */
  body *:not(:has(#printable-receipt)):not(#printable-receipt):not(#printable-receipt *) {
    display: none !important;
  }

  /* 2. Reset ukuran html & body agar pas 1 halaman struk */
  html,
  body {
    width: 80mm !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
  }

  /* 3. Netralkan posisi & padding semua pembungkus (MainLayout, modal, card, dll) */
  #app,
  main,
  .modal,
  .modal-dialog,
  .modal-content,
  .modal-body {
    position: static !important;
    display: block !important;
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    box-shadow: none !important;
    background: #fff !important;
    overflow: visible !important;
  }

  /* 4. Tampilkan struk rapi di halaman 1 */
  #printable-receipt {
    display: block !important;
    position: static !important;
    width: 80mm !important;
    margin: 0 !important;
    padding: 3mm 4mm !important;
    border: none !important;
    box-shadow: none !important;
    background: #fff !important;
    color: #000 !important;
    page-break-after: avoid !important;
    page-break-inside: avoid !important;
  }

  /* 5. Pastikan tombol cetak/tutup tidak ikut tercetak */
  .no-print {
    display: none !important;
  }
}
</style>