import { reactive } from 'vue';
import api from '../services/api';

const STORAGE_KEY = 'restaurant_settings_cache';
const cached = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');

const settingsState = reactive({
    restaurant_name: cached?.restaurant_name || '',
    tagline: cached?.tagline || '',
    address: cached?.address || '',
    phone: cached?.phone || '',
    logo_url: cached?.logo_url || null,
    receipt_footer: cached?.receipt_footer || '',
    serverTimeOffsetMs: 0,
    // Langsung true jika cache lokal sudah ada, false jika pertama kali buka
    loaded: !!cached,
});

export function useSettings() {
    const applyBrowserBranding = () => {
        if (settingsState.restaurant_name) {
            document.title = `${settingsState.restaurant_name} - POS System`;
        }

        if (settingsState.logo_url) {
            let link = document.querySelector("link[rel~='icon']");
            if (!link) {
                link = document.createElement('link');
                link.rel = 'icon';
                document.head.appendChild(link);
            }
            link.href = settingsState.logo_url;
        }
    };

    const saveToCache = (data) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            restaurant_name: data.restaurant_name,
            tagline: data.tagline,
            address: data.address,
            phone: data.phone,
            logo_url: data.logo_url,
            receipt_footer: data.receipt_footer,
        }));
    };

    // Terapkan judul & favicon langsung dari cache jika tersedia
    if (cached) {
        applyBrowserBranding();
    }

    const fetchSettings = async () => {
        try {
            const clientBefore = Date.now();
            const res = await api.get('/settings');
            const clientAfter = Date.now();

            const data = res.data.data;
            settingsState.restaurant_name = data.restaurant_name;
            settingsState.tagline = data.tagline;
            settingsState.address = data.address;
            settingsState.phone = data.phone;
            settingsState.logo_url = data.logo_url;
            settingsState.receipt_footer = data.receipt_footer;
            settingsState.loaded = true;

            saveToCache(data);

            if (res.data.server_time) {
                const serverMs = new Date(res.data.server_time).getTime();
                const estimatedClientAtServer = (clientBefore + clientAfter) / 2;
                settingsState.serverTimeOffsetMs = serverMs - estimatedClientAtServer;
            }

            applyBrowserBranding();
        } catch (err) {
            console.error('Gagal memuat pengaturan restoran:', err);
            // Fallback jika server gagal dihubungi dan cache kosong
            if (!settingsState.restaurant_name) {
                settingsState.restaurant_name = 'Restaurant POS';
            }
            settingsState.loaded = true;
        }
    };

    const updateSettingsLocal = (data) => {
        settingsState.restaurant_name = data.restaurant_name;
        settingsState.tagline = data.tagline;
        settingsState.address = data.address;
        settingsState.phone = data.phone;
        settingsState.logo_url = data.logo_url;
        settingsState.receipt_footer = data.receipt_footer;
        settingsState.loaded = true;

        saveToCache(data);
        applyBrowserBranding();
    };

    const getServerNow = () => {
        return new Date(Date.now() + settingsState.serverTimeOffsetMs);
    };

    return {
        settingsState,
        fetchSettings,
        updateSettingsLocal,
        getServerNow,
    };
}