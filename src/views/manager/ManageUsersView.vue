<template>
  <div class="row g-4">
    <div class="col-lg-4">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">
          {{ form.id ? 'Edit Akun Staf' : 'Tambah Staf Baru' }}
        </div>
        <div class="card-body">
          <form @submit.prevent="saveUser">
            <div class="mb-2">
              <label class="form-label small fw-semibold">Nama Lengkap</label>
              <input v-model="form.name" type="text" class="form-control form-control-sm" :disabled="savingUser" required />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Email</label>
              <input v-model="form.email" type="email" class="form-control form-control-sm" :disabled="savingUser" required />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Role / Jabatan</label>
              <select v-model="form.role" class="form-select form-select-sm" :disabled="savingUser" required>
                <option value="waitress">Waitress (Pelayan)</option>
                <option value="chef">Chef (Koki)</option>
                <option value="cashier">Cashier (Kasir)</option>
                <option value="manager">Manager</option>
              </select>
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">
                Password {{ form.id ? '(Kosongkan jika tidak diubah)' : '' }}
              </label>
              <input v-model="form.password" type="password" class="form-control form-control-sm" :disabled="savingUser" :required="!form.id" />
            </div>
            <div class="form-check mb-3">
              <input v-model="form.is_active" class="form-check-input" type="checkbox" id="activeUser" :disabled="savingUser" />
              <label class="form-check-label small" for="activeUser">Akun Aktif</label>
            </div>
            <button type="submit" class="btn btn-primary btn-sm w-100" :disabled="savingUser">
              <span v-if="savingUser" class="spinner-border spinner-border-sm me-1"></span>
              Simpan Staf
            </button>
            <button v-if="form.id" @click="resetForm" type="button" class="btn btn-secondary btn-sm w-100 mt-1" :disabled="savingUser">
              Batal
            </button>
          </form>
        </div>
      </div>
    </div>

    <div class="col-lg-8">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">Daftar Akun Staf Rumah Makan</div>
        <div class="card-body table-responsive">
          <table class="table table-hover align-middle small mb-0">
            <thead class="table-light">
              <tr>
                <th>Nama</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th class="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loadingUsers">
                <td colspan="5" class="text-center text-muted py-4">
                  <span class="spinner-border spinner-border-sm text-primary me-2"></span>
                  Memuat daftar akun staf...
                </td>
              </tr>
              <tr v-else-if="users.length === 0">
                <td colspan="5" class="text-center text-muted py-3">Belum ada akun staf terdaftar.</td>
              </tr>
              <tr v-else v-for="user in users" :key="user.id">
                <td class="fw-semibold">{{ user.name }}</td>
                <td>{{ user.email }}</td>
                <td><span class="badge bg-dark text-uppercase">{{ user.role }}</span></td>
                <td>
                  <span class="badge" :class="user.is_active ? 'bg-success' : 'bg-danger'">
                    {{ user.is_active ? 'Aktif' : 'Nonaktif' }}
                  </span>
                </td>
                <td class="text-end">
                  <button @click="editUser(user)" class="btn btn-outline-warning btn-sm" :disabled="savingUser">
                    <i class="bi bi-pencil"></i> Edit
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import api from '../../services/api';

const users = ref([]);
const loadingUsers = ref(true);
const savingUser = ref(false);
const form = reactive({ id: null, name: '', email: '', role: 'waitress', password: '', is_active: true });

const fetchUsers = async () => {
  loadingUsers.value = true;
  try {
    const res = await api.get('/users');
    users.value = res.data.data;
  } catch (err) {
    console.error('Gagal memuat daftar staf:', err);
  } finally {
    loadingUsers.value = false;
  }
};

const saveUser = async () => {
  savingUser.value = true;
  try {
    if (form.id) {
      await api.put(`/users/${form.id}`, form);
    } else {
      await api.post('/users', form);
    }
    resetForm();
    await fetchUsers();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan data staf');
  } finally {
    savingUser.value = false;
  }
};

const editUser = (user) => {
  Object.assign(form, {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    password: '',
    is_active: user.is_active,
  });
};

const resetForm = () => {
  Object.assign(form, { id: null, name: '', email: '', role: 'waitress', password: '', is_active: true });
};

onMounted(fetchUsers);
</script>