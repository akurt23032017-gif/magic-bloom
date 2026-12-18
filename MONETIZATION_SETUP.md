# Magic Bloom — AdMob + Google Play / App Store

## Eklenenler
- `src/game/nativeMonetization.ts`: AdMob ödüllü reklam (AI ipucu öncesi) + RevenueCat (Play Billing / StoreKit).
- `AICoachModal`: Android/iOS'ta ücretsiz oyuncu ipucu öncesi ödüllü reklam izler; Plus abonesi ve web sürümü eski akışı kullanır.
- `ShopScreen`: gem paketleri native mağazadan satın alınır; web'de demo (ücretsiz) davranış korunur.
- `App.tsx`: native SDK başlatma ve `isPlus` aktarımı. Senin yarım kalmış `payments.ts` / `PremiumModal.tsx` web ödeme akışına dokunulmadı.
- `capacitor.config.ts`, `android/` projesi, `.env.example` değişkenleri.

## Senin yapman gerekenler
1. AdMob uygulama ID'sini `android/app/src/main/res/values/strings.xml` → `admob_app_id` yaz (şu an Google test ID'si).
2. `.env`:
```env
VITE_ADMOB_TEST_MODE=false
VITE_ADMOB_REWARD_ID=ca-app-pub-XXXX/XXXX
VITE_REVENUECAT_GOOGLE_KEY=goog_xxx
VITE_REVENUECAT_APPLE_KEY=appl_xxx
VITE_RC_ENTITLEMENT_MAP={"magic_bloom_ad_free":"remove_ads","magic_bloom_plus_monthly":"plus_monthly","magic_bloom_plus_yearly":"plus_yearly"}
```
3. Play Console / App Store Connect'te SKU'ları oluştur: `gems_100`, `gems_350`, `gems_900`, `magic_bloom_ad_free`, `magic_bloom_plus_monthly`, `magic_bloom_plus_yearly`. Bunlar mevcut `src/functions/payments.ts` kataloğuyla aynı.
4. RevenueCat entitlement'larını yukarıdaki map ile eşleştir. iOS'te In-App Purchase capability'sini aç.

## Doğrulama
- `npm run build` başarılı.
- `npm run lint` şu an senin `src/functions/payments.ts:483` (`clientEmail` / `OAuth2ClientOptions`) hatasında takılıyor — benim değişikliklerimden değil, güvenlik aşamasında birlikte düzelteceğiz.
- Android Gradle derlemesi bu makinede Gradle distribution indirmesi zaman aşımına uğradığı için doğrulanamadı; kod tarafı `cap sync android` ile sorunsuz senkronlandı.
