<template>
  <div class="inventory-app">
    <header>
      <div class="header-row">
        <h1>📦 Inventory Manager</h1>
        <div class="header-tools">
          <button
            type="button"
            class="theme-toggle"
            :title="`Theme: ${THEME_LABELS[theme]} (click to change)`"
            :aria-label="`Theme: ${THEME_LABELS[theme]}. Click to change.`"
            @click="cycleTheme"
          >
            <AppIcon :name="THEME_ICONS[theme]" />
            <span class="theme-label">{{ THEME_LABELS[theme] }}</span>
          </button>
          <span class="app-version">{{ appVersion }}</span>
        </div>
      </div>
      <nav aria-label="Main">
        <router-link to="/items" exact-active-class="active">Items</router-link>
        <router-link
          v-for="cat in categories"
          :key="cat.id"
          :to="categoryRoute(cat)"
          class="category-link"
          exact-active-class="active"
        >{{ cat.name }}</router-link>
        <router-link :to="{ name: 'locations' }" class="nav-admin" exact-active-class="active">Manage Locations</router-link>
        <router-link :to="{ name: 'manage' }" exact-active-class="active">Manage</router-link>
      </nav>
    </header>

    <main v-if="ready">
      <router-view v-slot="{ Component, route: current }">
        <component
          :is="Component"
          v-bind="current.name === 'items' ? { selectedCategory, onSelectCategory: openCategory } : {}"
        />
      </router-view>
    </main>

    <NotificationHost />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from './components/AppIcon.vue';
import NotificationHost from './components/NotificationHost.vue';
import { useTheme } from './composables/useTheme.js';
import { categoriesService } from './services/api.js';

const { theme, cycleTheme } = useTheme();
const THEME_ICONS = { auto: 'auto', light: 'sun', dark: 'moon' };
const THEME_LABELS = { auto: 'Auto', light: 'Light', dark: 'Dark' };

const buildVersion = import.meta.env.VITE_APP_VERSION || 'dev';
const appVersion = /^\d+\.\d+\.\d+/.test(buildVersion) ? `v${buildVersion}` : buildVersion;

const route = useRoute();
const router = useRouter();
const categories = ref([]);
// The first view waits for the categories so a #/items/<slug> link loads its items once
const ready = ref(false);

const slugify = (name) => name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
const categoryRoute = (category) => ({ name: 'items', params: { category: slugify(category.name) } });

const selectedCategory = computed(() => {
  const slug = route.params.category;
  if (!slug) return null;
  return categories.value.find((cat) => slugify(cat.name) === slug)?.id ?? null;
});

const openCategory = (categoryId) => {
  const category = categories.value.find((cat) => cat.id === categoryId);
  if (category) router.push(categoryRoute(category));
};

onMounted(async () => {
  try {
    const response = await categoriesService.getAll();
    categories.value = response.data || [];
  } catch (error) {
    console.error('Error loading categories:', error);
  } finally {
    ready.value = true;
  }
});
</script>

<style scoped>
.inventory-app {
  min-height: 100vh;
  background: var(--bg);
}

header {
  background: var(--surface);
  color: var(--text);
  padding: 0.9rem 2rem 0;
  border-bottom: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

header h1 {
  margin: 0 0 0.6rem 0;
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.header-tools {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.6rem;
}

.theme-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 32px;
  padding: 0.2rem 0.65rem;
  background: var(--surface-2);
  color: var(--text-muted);
  border: 1px solid transparent;
  border-radius: 999px;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.theme-toggle:hover {
  color: var(--text);
  border-color: var(--border-strong);
}

.app-version {
  background: var(--surface-2);
  color: var(--text-muted);
  border-radius: 999px;
  padding: 0.2rem 0.65rem;
  font-size: 0.75rem;
  font-weight: 600;
}

/* Tabs: the current page is marked by an accent underline instead of a filled button */
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.15rem;
}

nav a.nav-admin {
  margin-left: auto;
}

nav a {
  display: inline-block;
  color: var(--text-muted);
  text-decoration: none;
  padding: 0.6rem 0.85rem;
  border-bottom: 3px solid transparent;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
  font-size: 0.92rem;
  font-weight: 500;
}

nav a.nav-admin ~ a.nav-admin,
nav a.nav-admin + a {
  margin-left: 0;
}

nav a:hover {
  color: var(--text);
  background: var(--surface-2);
}

nav a.active {
  color: var(--accent);
  border-bottom-color: var(--accent);
}

main {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

@media (max-width: 768px) {
  header {
    padding: 0.6rem 1rem 0;
  }

  .header-tools {
    margin-bottom: 0.5rem;
  }

  .theme-label {
    display: none;
  }

  .theme-toggle {
    min-width: 44px;
    min-height: 44px;
    justify-content: center;
  }

  header h1 {
    margin: 0 0 0.5rem 0;
    font-size: 1.25rem;
  }

  /* One row that scrolls sideways instead of three wrapped rows */
  nav {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 0.4rem;
    -webkit-overflow-scrolling: touch;
  }

  nav a,
  nav a.category-link {
    flex: 0 0 auto;
    white-space: nowrap;
    padding: 0.7rem 0.9rem;
  }

  nav a.nav-admin {
    margin-left: 0;
  }

  main {
    padding: 1rem;
  }
}

</style>
