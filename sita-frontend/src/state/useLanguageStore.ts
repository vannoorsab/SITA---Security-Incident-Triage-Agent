import { create } from "zustand";
import { persist } from "zustand/middleware";

export type LanguageCode = "en-US" | "es-ES" | "fr-FR" | "de-DE" | "ja-JP" | "zh-CN";

interface LanguageState {
    language: LanguageCode;
    translations: Record<string, string>; // Cache key: original -> translated
    setLanguage: (lang: LanguageCode) => void;
    cacheTranslation: (original: string, translated: string) => void;
}

export const useLanguageStore = create<LanguageState>()(
    persist(
        (set) => ({
            language: "en-US",
            translations: {},
            setLanguage: (language) => set({ language }),
            cacheTranslation: (original, translated) =>
                set((state) => ({
                    translations: { ...state.translations, [original]: translated },
                })),
        }),
        {
            name: "sita-language-storage",
        }
    )
);
