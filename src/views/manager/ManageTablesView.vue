<template>
  <div class="row g-4">
    <div class="col-md-4">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">
          {{ form.id ? 'Edit Meja' : 'Tambah Meja Baru' }}
        </div>
        <div class="card-body">
          <form @submit.prevent="saveTable">
            <div class="mb-3">
              <label class="form-label small fw-semibold">Nomor Meja</label>
              <input
                v-model="form.table_number"
                type="text"
                class="form-control"
                placeholder="Contoh: T-09"
                :disabled="savingTable"
                required
              />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Kapasitas (Orang)</label>
              <input
                v-model="form.capacity"
                type="number"
                min="1"
                class="form-control"
                :disabled="savingTable"
                required
              />
            </div>
            <button type="submit" class="btn btn-primary w-100" :disabled="savingTable">
              <span v-if="savingTable" class="spinner-border spinner-border-sm me-1"></span>
              Simpan Meja
            </button>
            <button
              v-if="form.id"
              @click="resetForm"
              type="button"
              class="btn btn-secondary w-100 mt-2"
              :disabled="savingTable"
            >
              Batal
            </button>
          </form>
        </div>
      </div>
    </div>

    <div class="col-md-8">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">Daftar Meja Rumah Makan</div>
        <div class="card-body">
          <!-- Loading Daftar Meja -->
          <div v-if="loadingTables" class="text-center text-muted py-5">
            <div class="spinner-border text-primary mb-2" role="status"></div>
            <p class="mb-0 small">Memuat daftar meja...</p>
          </div>

          <!-- Kosong Meja -->
          <div v-else-if="tables.length === 0" class="text-center text-muted py-5">
            Belum ada data meja rumah makan.
          </div>

          <!-- Grid Kartu Meja -->
          <div v-else class="row g-3">
            <div v-for="table in tables" :key="table.id" class="col-6 col-sm-4 col-lg-3">
              <div
                class="card h-100 text-center"
                :class="table.status === 'available' ? 'border-success' : 'border-danger'"
              >
                <div class="card-body p-3">
                  <h5 class="fw-bold mb-1">{{ table.table_number }}</h5>
                  <div class="small text-muted mb-2"><i class="bi bi-people"></i> {{ table.capacity }} Kursi</div>
                  <span
                    class="badge mb-3"
                    :class="table.status === 'available' ? 'bg-success' : 'bg-danger'"
                  >
                    {{ table.status === 'available' ? 'Tersedia' : 'Terisi' }}
                  </span>
                  <div class="d-flex justify-content-center gap-1">
                    <button @click="editTable(table)" class="btn btn-outline-warning btn-sm" title="Edit">
                      <i class="bi bi-pencil"></i>
                    </button>
                    <button @click="deleteTable(table.id)" class="btn btn-outline-danger btn-sm" title="Hapus">
                      <i class="bi bi-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import api from '../../services/api';

const tables = ref([]);
const loadingTables = ref(true);
const savingTable = ref(false);
const form = reactive({ id: null, table_number: '', capacity: 4 });

const fetchTables = async () => {
  loadingTables.value = true;
  try {
    const res = await api.get('/tables');
    tables.value = res.data.data;
  } catch (err) {
    console.error('Gagal memuat daftar meja:', err);
  } finally {
    loadingTables.value = false;
  }
};

const saveTable = async () => {
  savingTable.value = true;
  try {
    if (form.id) {
      await api.put(`/tables/${form.id}`, form);
    } else {
      await api.post('/tables', form);
    }
    resetForm();
    await fetchTables();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan meja');
  } finally {
    savingTable.value = false;
  }
};

const editTable = (table) => {
  Object.assign(form, { id: table.id, table_number: table.table_number, capacity: table.capacity });
};

const resetForm = () => {
  Object.assign(form, { id: null, table_number: '', capacity: 4 });
};

const deleteTable = async (id) => {
  if (!confirm('Hapus meja ini?')) return;
  try {
    await api.delete(`/tables/${id}`);
    await fetchTables();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menghapus meja');
  }
};

onMounted(fetchTables);
</script>