import { useEffect, useState } from "react";
import { useLanguageStore } from "../state/useLanguageStore";
import { translateText } from "../api";

interface TranslateProps {
    text?: string | null;
    className?: string;
}

export default function Translate({ text, className }: TranslateProps) {
    const { language, translations, cacheTranslation } = useLanguageStore();
    const [displayedText, setDisplayedText] = useState(text || "");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!text) {
            setDisplayedText("");
            return;
        }

        if (language === "en-US" || text.length < 2) {
            setDisplayedText(text);
            return;
        }

        const cacheKey = `${language}:${text}`;
        if (translations[cacheKey]) {
            setDisplayedText(translations[cacheKey]);
            return;
        }

        let isMounted = true;
        setLoading(true);

        translateText(text, language)
            .then((res) => {
                if (!isMounted) return;
                const translated = res.data.translatedText || text;
                cacheTranslation(cacheKey, translated);
                setDisplayedText(translated);
            })
            .catch((err) => {
                console.warn("Translation failed", err);
                if (isMounted) setDisplayedText(text);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [text, language, translations, cacheTranslation]);

    if (loading) {
        return (
            <span className={`animate-pulse ${className || ""}`}>
                {displayedText} <span className="text-[10px] opacity-50">(translating)</span>
            </span>
        );
    }

    return <span className={className}>{displayedText}</span>;
}
