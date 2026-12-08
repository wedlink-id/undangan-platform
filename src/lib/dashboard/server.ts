import { DEFAULT_FORM, findForm, findMenu, type MenuDefinition, type SubMenuItem } from './menu';

export interface ServerMenuState {
  menu: MenuDefinition;
  form: SubMenuItem;
}

/**
 * Versi server dari `resolveMenuState`: dipakai halaman `/configuration/{id}`
 * untuk memilih panel yang dirender dari `?menu=&form=`.
 */
export function resolveServerMenu(params: {
  menu?: string | string[];
  form?: string | string[];
}): ServerMenuState {
  const menuKey = Array.isArray(params.menu) ? params.menu[0] : params.menu;
  const formKey = Array.isArray(params.form) ? params.form[0] : params.form;
  const menu = findMenu(menuKey ?? 'dashboard') ?? (findMenu('dashboard') as MenuDefinition);
  const fallbackKey = DEFAULT_FORM[menu.key];
  return { menu, form: findForm(menu, formKey ?? fallbackKey) };
}
