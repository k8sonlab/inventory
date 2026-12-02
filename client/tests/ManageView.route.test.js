import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import { createAppRouter } from '../src/router.js';
import ManageView from '../src/views/ManageView.vue';
import { categoriesService } from '../src/services/api.js';

vi.mock('../src/services/api.js', () => ({
  categoriesService: { getAll: vi.fn(), create: vi.fn(), delete: vi.fn() },
  backupService: { download: vi.fn(), restore: vi.fn() },
  enumsService: { getValues: vi.fn(), createValue: vi.fn(), deleteValue: vi.fn() }
}));

async function mountAt(path) {
  const router = createAppRouter(createMemoryHistory());
  router.push(path);
  await router.isReady();
  const wrapper = mount(ManageView, { global: { plugins: [router] } });
  await flushPromises();
  return { wrapper, router };
}

beforeEach(() => {
  vi.clearAllMocks();
  categoriesService.getAll.mockResolvedValue({ data: [{ id: 'c1', name: 'Screws' }] });
});

describe('manage sections in the address', () => {
  it('opens nothing at /manage', async () => {
    const { wrapper } = await mountAt('/manage');
    expect(wrapper.text()).toContain('Choose what you want to manage');
  });

  it('opens categories and backup directly', async () => {
    expect((await mountAt('/manage/categories')).wrapper.get('.manage-section h2').text()).toContain('Categories');
    expect((await mountAt('/manage/backup')).wrapper.get('.manage-section h2').text()).toContain('Backup');
  });

  it('follows the address when it changes and ignores unknown sections', async () => {
    const { wrapper, router } = await mountAt('/manage/categories');
    await router.push('/manage/backup');
    await flushPromises();
    expect(wrapper.get('.manage-section h2').text()).toContain('Backup');
    await router.push('/manage/nonsense');
    await flushPromises();
    expect(wrapper.text()).toContain('Choose what you want to manage');
  });
});
