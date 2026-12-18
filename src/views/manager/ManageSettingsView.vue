<template>
  <div class="row g-4">
    <!-- Kolom Kiri: Form Pengaturan CMS -->
    <div class="col-lg-7">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">
          <i class="bi bi-sliders me-1 text-primary"></i> Pengaturan Profil, Logo & Struk Restoran (CMS)
        </div>
        <div class="card-body">
          <div v-if="successMessage" class="alert alert-success py-2 small">
            <i class="bi bi-check-circle-fill me-1"></i> {{ successMessage }}
          </div>
          <div v-if="errorMessage" class="alert alert-danger py-2 small">
            <i class="bi bi-exclamation-triangle-fill me-1"></i> {{ errorMessage }}
          </div>

          <form @submit.prevent="saveSettings">
            <div class="mb-3">
              <label class="form-label small fw-bold">Upload Logo / Icon Restoran</label>
              <input
                type="file"
                accept="image/png, image/jpeg, image/jpg, image/webp, image/svg+xml"
                class="form-control form-control-sm"
                @change="handleFileChange"
              />
              <small class="text-muted">
                Logo akan otomatis tampil di Navbar, Halaman Login, Favicon Tab Browser, dan Header Struk Bayar (Maks. 2MB).
              </small>
            </div>

            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <label class="form-label small fw-bold">Nama Restoran *</label>
                <input v-model="form.restaurant_name" type="text" class="form-control" required />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-bold">Tagline / Slogan</label>
                <input v-model="form.tagline" type="text" class="form-control" placeholder="Contoh: Cita Rasa Asli Nusantara" />
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-bold">Nomor Telepon / WhatsApp Restoran</label>
              <input v-model="form.phone" type="text" class="form-control" placeholder="Contoh: 021-5551234 / 0812-3456-7890" />
            </div>

            <div class="mb-3">
              <label class="form-label small fw-bold">Alamat Lengkap Restoran</label>
              <textarea v-model="form.address" rows="2" class="form-control" placeholder="Jl. Contoh Alamat No. 10, Kota"></textarea>
            </div>

            <div class="mb-4">
              <label class="form-label small fw-bold">Catatan Kaki Struk (Footer Receipt)</label>
              <input v-model="form.receipt_footer" type="text" class="form-control" placeholder="Terima kasih atas kunjungan Anda!" />
            </div>

            <button type="submit" class="btn btn-primary fw-semibold" :disabled="saving">
              <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="bi bi-save me-1"></i> Simpan Perubahan Profil
            </button>
          </form>
        </div>
      </div>
    </div>

    <!-- Kolom Kanan: Pratinjau Header Struk & Branding -->
    <div class="col-lg-5">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-dark text-white fw-bold">
          <i class="bi bi-receipt me-1 text-warning"></i> Pratinjau Tampilan Header Struk
        </div>
        <div class="card-body bg-light d-flex justify-content-center">
          <div class="bg-white border p-3 shadow-sm font-monospace" style="width: 300px; font-size: 0.8rem;">
            <div class="text-center border-bottom border-dark pb-2 mb-2">
              <img
                v-if="previewLogo || settingsState.logo_url"
                :src="previewLogo || settingsState.logo_url"
                alt="Preview Logo"
                class="mb-1"
                style="max-height: 54px; max-width: 120px; object-fit: contain;"
              />
              <div class="fw-bold fs-6 text-uppercase">{{ form.restaurant_name || 'NAMA RESTORAN' }}</div>
              <div v-if="form.tagline" class="text-muted" style="font-size: 0.72rem;">{{ form.tagline }}</div>
              <div v-if="form.address" class="mt-1">{{ form.address }}</div>
              <div v-if="form.phone">Telp: {{ form.phone }}</div>
            </div>

            <div class="text-muted small py-2 text-center">
              --- Contoh Isi Item Transaksi ---
            </div>

            <div class="text-center border-top border-dark pt-2 mt-2">
              <div>{{ form.receipt_footer || 'Terima kasih!' }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue';
import api from '../../services/api';
import { useSettings } from '../../stores/settings';

const { settingsState, fetchSettings, updateSettingsLocal } = useSettings();

const form = reactive({
  restaurant_name: '',
  tagline: '',
  address: '',
  phone: '',
  receipt_footer: '',
});

const selectedFile = ref(null);
const previewLogo = ref(null);
const saving = ref(false);
const successMessage = ref('');
const errorMessage = ref('');

const handleFileChange = (event) => {
  const file = event.target.files[0];
  if (file) {
    selectedFile.value = file;
    previewLogo.value = URL.createObjectURL(file);
  }
};

const loadForm = () => {
  form.restaurant_name = settingsState.restaurant_name || '';
  form.tagline = settingsState.tagline || '';
  form.address = settingsState.address || '';
  form.phone = settingsState.phone || '';
  form.receipt_footer = settingsState.receipt_footer || '';
};

const saveSettings = async () => {
  saving.value = true;
  successMessage.value = '';
  errorMessage.value = '';

  try {
    const formData = new FormData();
    formData.append('restaurant_name', form.restaurant_name);
    formData.append('tagline', form.tagline || '');
    formData.append('address', form.address || '');
    formData.append('phone', form.phone || '');
    formData.append('receipt_footer', form.receipt_footer || '');

    if (selectedFile.value) {
      formData.append('logo', selectedFile.value);
    }

    const res = await api.post('/settings', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    updateSettingsLocal(res.data.data);
    selectedFile.value = null;
    successMessage.value = res.data.message;
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'Gagal menyimpan pengaturan restoran.';
  } finally {
    saving.value = false;
  }
};

onMounted(async () => {
  if (!settingsState.loaded) {
    await fetchSettings();
  }
  loadForm();
});
</script>