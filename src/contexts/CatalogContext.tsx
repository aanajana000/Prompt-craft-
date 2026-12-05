import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SUBCATEGORIES,
  DEFAULT_TEMPLATE_FIELDS,
  DEFAULT_TEMPLATES,
} from '../data/catalog';
import { getPublicSiteSettings, loadPublicCatalog } from '../lib/firestoreService';
import type {
  PromptCategory,
  PromptSubcategory,
  PromptTemplate,
  SiteSetting,
  TemplateFieldConfig,
} from '../types/promptcraft';
import { useAuth } from './AuthContext';

interface CatalogContextValue {
  categories: PromptCategory[];
  subcategories: PromptSubcategory[];
  templates: PromptTemplate[];
  fields: TemplateFieldConfig[];
  siteSettings: SiteSetting;
  loading: boolean;
  fromFirestore: boolean;
  refreshCatalog: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { isAdmin, authReady } = useAuth();
  const [categories, setCategories] = useState<PromptCategory[]>(DEFAULT_CATEGORIES);
  const [subcategories, setSubcategories] = useState<PromptSubcategory[]>(DEFAULT_SUBCATEGORIES);
  const [templates, setTemplates] = useState<PromptTemplate[]>(DEFAULT_TEMPLATES);
  const [fields, setFields] = useState<TemplateFieldConfig[]>(DEFAULT_TEMPLATE_FIELDS);
  const [siteSettings, setSiteSettings] = useState<SiteSetting>({
    key: 'public_config',
    siteName: 'PromptCraft',
    tagline: 'Create Better Prompts. Get Better Results.',
    guestModeEnabled: true,
    maintenanceMode: false,
    announcement: '',
  });
  const [loading, setLoading] = useState(true);
  const [fromFirestore, setFromFirestore] = useState(false);

  const refreshCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [catalog, settings] = await Promise.all([
        loadPublicCatalog(isAdmin),
        getPublicSiteSettings(),
      ]);
      setCategories(catalog.categories);
      setSubcategories(catalog.subcategories);
      setTemplates(catalog.templates);
      setFields(catalog.fields);
      setFromFirestore(catalog.fromFirestore);
      setSiteSettings(settings);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void refreshCatalog();
  }, [authReady, refreshCatalog]);

  return (
    <CatalogContext.Provider
      value={{
        categories,
        subcategories,
        templates,
        fields,
        siteSettings,
        loading,
        fromFirestore,
        refreshCatalog,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
