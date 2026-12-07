'use client';

import type { ThemeSections } from '@/themes/_core/contract';

/**
 * Section khas keluarga ini. Kosongkan bila semua memakai `_shared`.
 * Saat menimpa satu section, hormati `layout` dari SectionProps agar preset
 * tata letak dari dashboard benar-benar bekerja (docs/19 §A).
 */
export const sections: ThemeSections = {};
