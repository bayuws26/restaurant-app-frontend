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
              <input v-model="form.name" type="text" class="form-control form-control-sm" required />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Email</label>
              <input v-model="form.email" type="email" class="form-control form-control-sm" required />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Role / Jabatan</label>
              <select v-model="form.role" class="form-select form-select-sm" required>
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
              <input v-model="form.password" type="password" class="form-control form-control-sm" :required="!form.id" />
            </div>
            <div class="form-check mb-3">
              <input v-model="form.is_active" class="form-check-input" type="checkbox" id="activeUser" />
              <label class="form-check-label small" for="activeUser">Akun Aktif</label>
            </div>
            <button type="submit" class="btn btn-primary btn-sm w-100">Simpan Staf</button>
            <button v-if="form.id" @click="resetForm" type="button" class="btn btn-secondary btn-sm w-100 mt-1">Batal</button>
          </form>
        </div>
      </div>
    </div>

    <div class="col-lg-8">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">Daftar Akun Staf Rumah Makan</div>
        <div class="card-body table-responsive">
          <table class="table table-hover align-middle small">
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
              <tr v-for="user in users" :key="user.id">
                <td class="fw-semibold">{{ user.name }}</td>
                <td>{{ user.email }}</td>
                <td><span class="badge bg-dark text-uppercase">{{ user.role }}</span></td>
                <td>
                  <span class="badge" :class="user.is_active ? 'bg-success' : 'bg-danger'">
                    {{ user.is_active ? 'Aktif' : 'Nonaktif' }}
                  </span>
                </td>
                <td class="text-end">
                  <button @click="editUser(user)" class="btn btn-outline-warning btn-sm">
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
const form = reactive({ id: null, name: '', email: '', role: 'waitress', password: '', is_active: true });

const fetchUsers = async () => {
  const res = await api.get('/users');
  users.value = res.data.data;
};

const saveUser = async () => {
  try {
    if (form.id) {
      await api.put(`/users/${form.id}`, form);
    } else {
      await api.post('/users', form);
    }
    resetForm();
    fetchUsers();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan data staf');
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