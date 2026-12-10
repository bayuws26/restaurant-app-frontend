<template>
  <div class="row g-4">
    <!-- Kolom Kiri: Manajemen Kategori -->
    <div class="col-lg-4">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">
          <i class="bi bi-tags me-1 text-primary"></i> Kategori Menu
        </div>
        <div class="card-body">
          <form @submit.prevent="saveCategory" class="mb-3">
            <div class="input-group">
              <input
                v-model="categoryForm.name"
                type="text"
                class="form-control form-control-sm"
                placeholder="Nama kategori baru..."
                required
              />
              <button class="btn btn-primary btn-sm" type="submit">
                {{ editingCategoryId ? 'Update' : 'Tambah' }}
              </button>
              <button v-if="editingCategoryId" @click="cancelEditCategory" type="button" class="btn btn-secondary btn-sm">
                Batal
              </button>
            </div>
          </form>

          <ul class="list-group list-group-flush">
            <li
              v-for="cat in categories"
              :key="cat.id"
              class="list-group-item d-flex justify-content-between align-items-center px-0"
            >
              <div>
                <span class="fw-semibold">{{ cat.name }}</span>
                <span class="badge bg-secondary rounded-pill ms-2">{{ cat.menus_count }} menu</span>
              </div>
              <div class="btn-group btn-group-sm">
                <button @click="editCategory(cat)" class="btn btn-outline-warning" title="Edit">
                  <i class="bi bi-pencil"></i>
                </button>
                <button @click="deleteCategory(cat.id)" class="btn btn-outline-danger" title="Hapus">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Kolom Kanan: Manajemen Daftar Menu -->
    <div class="col-lg-8">
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span class="fw-bold"><i class="bi bi-cup-hot me-1 text-primary"></i> Daftar Menu Makanan & Minuman</span>
          <button @click="openMenuModal()" class="btn btn-primary btn-sm">
            <i class="bi bi-plus-lg me-1"></i> Tambah Menu
          </button>
        </div>
        <div class="card-body">
          <!-- Pencarian & Filter -->
          <div class="row g-2 mb-3">
            <div class="col-md-6">
              <input
                v-model="filters.search"
                @input="fetchMenus(1)"
                type="text"
                class="form-control form-control-sm"
                placeholder="Cari nama menu..."
              />
            </div>
            <div class="col-md-6">
              <select v-model="filters.category_id" @change="fetchMenus(1)" class="form-select form-select-sm">
                <option value="">Semua Kategori</option>
                <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
              </select>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table table-hover align-middle small">
              <thead class="table-light">
                <tr>
                  <th>Nama Menu</th>
                  <th>Kategori</th>
                  <th>Harga</th>
                  <th>Status</th>
                  <th class="text-end">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="menus.length === 0">
                  <td colspan="5" class="text-center text-muted py-3">Tidak ada data menu.</td>
                </tr>
                <tr v-for="menu in menus" :key="menu.id">
                  <td>
                    <div class="fw-semibold">{{ menu.name }}</div>
                    <div class="text-muted" style="font-size: 0.75rem;">{{ menu.description }}</div>
                  </td>
                  <td><span class="badge bg-info text-dark">{{ menu.category?.name }}</span></td>
                  <td class="fw-semibold">Rp {{ Number(menu.price).toLocaleString('id-ID') }}</td>
                  <td>
                    <button
                      @click="toggleAvailability(menu)"
                      class="btn btn-sm"
                      :class="menu.is_available ? 'btn-success' : 'btn-outline-secondary'"
                    >
                      {{ menu.is_available ? 'Tersedia' : 'Habis' }}
                    </button>
                  </td>
                  <td class="text-end">
                    <button @click="openMenuModal(menu)" class="btn btn-outline-warning btn-sm me-1">
                      <i class="bi bi-pencil"></i>
                    </button>
                    <button @click="deleteMenu(menu.id)" class="btn btn-outline-danger btn-sm">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          <nav v-if="pagination.last_page > 1" class="d-flex justify-content-end">
            <ul class="pagination pagination-sm mb-0">
              <li
                v-for="page in pagination.last_page"
                :key="page"
                class="page-item"
                :class="{ active: page === pagination.current_page }"
              >
                <button class="page-link" @click="fetchMenus(page)">{{ page }}</button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </div>

    <!-- Form Tambah / Edit Menu (Inline Card Modal Sederhana) -->
    <div v-if="showMenuForm" class="col-12">
      <div class="card border-primary shadow">
        <div class="card-header bg-primary text-white fw-bold d-flex justify-content-between">
          <span>{{ menuForm.id ? 'Edit Menu' : 'Tambah Menu Baru' }}</span>
          <button @click="showMenuForm = false" class="btn-close btn-close-white"></button>
        </div>
        <div class="card-body">
          <form @submit.prevent="saveMenu" class="row g-3">
            <div class="col-md-4">
              <label class="form-label small fw-semibold">Nama Menu</label>
              <input v-model="menuForm.name" type="text" class="form-control" required />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-semibold">Kategori</label>
              <select v-model="menuForm.category_id" class="form-select" required>
                <option value="" disabled>Pilih kategori</option>
                <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-semibold">Harga (Rp)</label>
              <input v-model="menuForm.price" type="number" min="0" class="form-control" required />
            </div>
            <div class="col-md-8">
              <label class="form-label small fw-semibold">Deskripsi Singkat</label>
              <input v-model="menuForm.description" type="text" class="form-control" />
            </div>
            <div class="col-md-4 d-flex align-items-end">
              <div class="form-check mb-2">
                <input v-model="menuForm.is_available" class="form-check-input" type="checkbox" id="availCheck" />
                <label class="form-check-label" for="availCheck">Menu Tersedia</label>
              </div>
            </div>
            <div class="col-12 text-end">
              <button type="button" @click="showMenuForm = false" class="btn btn-secondary me-2">Batal</button>
              <button type="submit" class="btn btn-primary">Simpan Menu</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import api from '../../services/api';

const categories = ref([]);
const menus = ref([]);
const pagination = reactive({ current_page: 1, last_page: 1 });
const filters = reactive({ search: '', category_id: '' });

const categoryForm = reactive({ name: '' });
const editingCategoryId = ref(null);

const showMenuForm = ref(false);
const menuForm = reactive({
  id: null,
  category_id: '',
  name: '',
  description: '',
  price: 0,
  is_available: true,
});

const fetchCategories = async () => {
  const res = await api.get('/categories');
  categories.value = res.data.data;
};

const fetchMenus = async (page = 1) => {
  const res = await api.get('/menus', {
    params: { page, per_page: 8, search: filters.search, category_id: filters.category_id },
  });
  menus.value = res.data.data.data;
  pagination.current_page = res.data.data.current_page;
  pagination.last_page = res.data.data.last_page;
};

const saveCategory = async () => {
  try {
    if (editingCategoryId.value) {
      await api.put(`/categories/${editingCategoryId.value}`, categoryForm);
    } else {
      await api.post('/categories', categoryForm);
    }
    categoryForm.name = '';
    editingCategoryId.value = null;
    fetchCategories();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan kategori');
  }
};

const editCategory = (cat) => {
  editingCategoryId.value = cat.id;
  categoryForm.name = cat.name;
};

const cancelEditCategory = () => {
  editingCategoryId.value = null;
  categoryForm.name = '';
};

const deleteCategory = async (id) => {
  if (!confirm('Hapus kategori ini?')) return;
  try {
    await api.delete(`/categories/${id}`);
    fetchCategories();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menghapus kategori');
  }
};

const openMenuModal = (menu = null) => {
  if (menu) {
    Object.assign(menuForm, {
      id: menu.id,
      category_id: menu.category_id,
      name: menu.name,
      description: menu.description || '',
      price: menu.price,
      is_available: menu.is_available,
    });
  } else {
    Object.assign(menuForm, {
      id: null,
      category_id: categories.value[0]?.id || '',
      name: '',
      description: '',
      price: 0,
      is_available: true,
    });
  }
  showMenuForm.value = true;
};

const saveMenu = async () => {
  try {
    if (menuForm.id) {
      await api.put(`/menus/${menuForm.id}`, menuForm);
    } else {
      await api.post('/menus', menuForm);
    }
    showMenuForm.value = false;
    fetchMenus(pagination.current_page);
    fetchCategories();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan menu');
  }
};

const toggleAvailability = async (menu) => {
  await api.patch(`/menus/${menu.id}/toggle-availability`);
  fetchMenus(pagination.current_page);
};

const deleteMenu = async (id) => {
  if (!confirm('Hapus menu ini?')) return;
  try {
    await api.delete(`/menus/${id}`);
    fetchMenus(pagination.current_page);
    fetchCategories();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menghapus menu');
  }
};

onMounted(() => {
  fetchCategories();
  fetchMenus();
});
</script>