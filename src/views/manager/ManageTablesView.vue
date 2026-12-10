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
              <input v-model="form.table_number" type="text" class="form-control" placeholder="Contoh: T-09" required />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Kapasitas (Orang)</label>
              <input v-model="form.capacity" type="number" min="1" class="form-control" required />
            </div>
            <button type="submit" class="btn btn-primary w-100">Simpan Meja</button>
            <button v-if="form.id" @click="resetForm" type="button" class="btn btn-secondary w-100 mt-2">Batal</button>
          </form>
        </div>
      </div>
    </div>

    <div class="col-md-8">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">Daftar Meja Rumah Makan</div>
        <div class="card-body">
          <div class="row g-3">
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
                    <button @click="editTable(table)" class="btn btn-outline-warning btn-sm">
                      <i class="bi bi-pencil"></i>
                    </button>
                    <button @click="deleteTable(table.id)" class="btn btn-outline-danger btn-sm">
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
const form = reactive({ id: null, table_number: '', capacity: 4 });

const fetchTables = async () => {
  const res = await api.get('/tables');
  tables.value = res.data.data;
};

const saveTable = async () => {
  try {
    if (form.id) {
      await api.put(`/tables/${form.id}`, form);
    } else {
      await api.post('/tables', form);
    }
    resetForm();
    fetchTables();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan meja');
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
    fetchTables();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menghapus meja');
  }
};

onMounted(fetchTables);
</script>