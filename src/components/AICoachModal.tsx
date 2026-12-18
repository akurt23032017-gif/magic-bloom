import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Lightbulb, Heart, MessageCircle, X, Loader2, LogIn } from 'lucide-react';
import { askAI, type AIRequestType } from '../api/client';
import { sounds } from '../audio';
import { isNative, nativeStore } from '../game/nativeMonetization';

export type AICoachMode = 'hint' | 'coach' | 'pet';

interface AICoachModalProps {
  open: boolean;
  mode: AICoachMode;
  language: string;
  payload: Record<string, unknown>;
  onClose: () => void;
  /** Giriş yapılmamışsa true - AI çağrısı yapılamaz */
  isAuthenticated?: boolean;
  /** Giriş modalını aç */
  onRequireAuth?: () => void;
  /** Plus abonesi ipucu için reklam izlemek zorunda değil */
  isPlus?: boolean;
}

const MODE_CONFIG: Record<AICoachMode, { icon: React.ElementType; title: Record<string, string>; cta: Record<string, string> }> = {
  hint: {
    icon: Lightbulb,
    title: { tr: 'AI İpucu', en: 'AI Hint', ar: 'تلميح الذكاء الاصطناعي' },
    cta: { tr: 'İpucu iste', en: 'Get a hint', ar: 'اطلب تلميحًا' },
  },
  coach: {
    icon: MessageCircle,
    title: { tr: 'AI Koç', en: 'AI Coach', ar: 'مدرب الذكاء الاصطناعي' },
    cta: { tr: 'Koçluk al', en: 'Get coaching', ar: 'احصل على توجيه' },
  },
  pet: {
    icon: Heart,
    title: { tr: 'Pet Tavsiyesi', en: 'Pet Advice', ar: 'نصيحة للحيوان' },
    cta: { tr: 'Tavsiye al', en: 'Get advice', ar: 'احصل على نصيحة' },
  },
};

const FALLBACK: Record<string, Record<string, string>> = {
  hint: {
    tr: '💡 Önce bir özel taşı (roket/bomba) oluşturmaya odaklan, sonra onu patlatarak zincirleme puan kazan.',
    en: '💡 Focus on creating a special tile (rocket/bomb) first, then detonate it to trigger chain scoring.',
    ar: '💡 ركّز على إنشاء رمز خاص (صاروخ/قنبلة) أولاً، ثم فجّره لتح获得 نقاط متتالية.',
  },
  coach: {
    tr: '🌸 Harika gidiyorsun! Enerjini bölüm başına 1 harcamak yerine zor bölümlerde sakla. Petlerini seviye yüksettikçe güçlenir.',
    en: '🌸 Great progress! Save your energy for harder levels instead of spending it early. Your pets get stronger as they level up.',
    ar: '🌸 تقدم رائع! وفّر طاقتك للمستويات الصعبة. حيواناتك become أقوى مع التقدم.',
  },
  pet: {
    tr: '🐰 Petlerini düzenli besle, seviye atladıkça yıldızları artar ve özel yetenekleri güçlenir!',
    en: '🐰 Feed your pets regularly — each level up increases their stars and powers up their special abilities!',
    ar: '🐰 أطعم حيواناتك بانتظام — كل مستوى جديد يزيد نجومهم ويقوّي قدراتهم!',
  },
};

export const AICoachModal: React.FC<AICoachModalProps> = ({
  open,
  mode,
  language,
  payload,
  onClose,
  isAuthenticated = true,
  onRequireAuth,
  isPlus = false,
}) => {
  const [response, setResponse] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [asked, setAsked] = useState(false);

  const lang = language in MODE_CONFIG.hint.title ? language : 'en';
  const config = MODE_CONFIG[mode];
  const Icon = config.icon;

  if (!open) return null;

  const fallbackText = FALLBACK[mode]?.[lang] || FALLBACK[mode]?.en || '';

  const handleAsk = async () => {
    // Giriş yoksa AI çağrısı yapılamaz - giriş modalını aç
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }

    // Native builds: a free player watches one rewarded ad per AI hint.
    // Plus subscribers and the web build keep the existing flow.
    if (mode === 'hint' && isNative() && !isPlus && !nativeStore.plus) {
      setLoading(true);
      const rewarded = await nativeStore.watchRewardedHint();
      setLoading(false);
      if (!rewarded) {
        setResponse(
          lang === 'tr'
            ? 'İpucu almak için reklamı izlemen gerekiyor.'
            : 'Watch the ad to get your hint.'
        );
        setAsked(true);
        return;
      }
    }

    setLoading(true);
    setResponse('');
    setAsked(true);
    sounds.playBooster();
    try {
      const full = await askAI(mode, payload, lang, (chunk) => {
        setResponse((prev) => prev + chunk);
      });
      if (!full.trim()) setResponse(fallbackText);
    } catch (err) {
      // Backend'e ulaşılamazsa veya limit varsa yerel ipucu göster
      const message = (err as Error).message || '';
      if (message.includes('429')) {
        setResponse(
          lang === 'tr'
            ? '⏳ AI kullanım limitine ulaşıldı, biraz sonra tekrar dene. Şimdilik bir ipucu: ' + fallbackText
            : '⏳ AI usage limit reached, try again later. For now: ' + fallbackText
        );
      } else if (message.includes('401') || message.includes('403')) {
        // Oturum gerekli - giriş modalını aç
        setResponse(
          lang === 'tr'
            ? '🔒 Bu özellik için giriş yapman gerekiyor.'
            : '🔒 You need to sign in to use this feature.'
        );
        onRequireAuth?.();
      } else {
        setResponse(fallbackText);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setResponse('');
    setAsked(false);
    setLoading(false);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <motion.div
        initial={{ y: 60, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-[#9B59B6]/40 bg-gradient-to-b from-[#3B1470] to-[#2A0A5E] p-5 shadow-2xl"
      >
        {/* Header */}
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9B59B6] to-[#6B2FA0]">
              <Icon size={24} className="text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#FFD700]">
                {config.title[lang] || config.title.en}
              </h3>
              <p className="text-xs text-[#FDF4FF]/60">
                Neon AI Gateway · Gemini
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Answer area */}
        <div className="mb-4 min-h-[110px] rounded-2xl bg-black/25 p-4">
          {!isAuthenticated ? (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <p className="text-3xl">🔒</p>
              <p className="mt-2 text-sm text-[#FDF4FF]/70">
                {lang === 'tr'
                  ? 'AI özelliklerini kullanmak için giriş yapmalısın.'
                  : 'Sign in to use AI features.'}
              </p>
            </div>
          ) : loading ? (
            <div className="flex items-center gap-3 text-sm text-[#FDF4FF]/70">
              <Loader2 size={18} className="animate-spin" />
              <span>AI düşünüyor...</span>
            </div>
          ) : response ? (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="whitespace-pre-wrap text-sm leading-relaxed text-[#FDF4FF]"
            >
              {response}
            </motion.p>
          ) : (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <Sparkles size={30} className="mb-2 text-[#FFD700]/60" />
              <p className="text-sm text-[#FDF4FF]/60">
                {lang === 'tr'
                  ? 'Yapay zeka sana yardımcı olsun mu?'
                  : 'Let AI help you out?'}
              </p>
            </div>
          )}
        </div>

        {/* Action button */}
        <button
          onClick={handleAsk}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#6B2FA0] to-[#9B59B6] py-3 font-bold text-white transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : !isAuthenticated ? (
            <LogIn size={18} />
          ) : (
            <Sparkles size={18} />
          )}
          {!isAuthenticated
            ? lang === 'tr' ? 'Giriş Yap' : 'Sign In'
            : asked && !loading
            ? lang === 'tr' ? 'Tekrar sor' : 'Ask again'
            : config.cta[lang] || config.cta.en}
        </button>
      </motion.div>
    </motion.div>
  );
};
