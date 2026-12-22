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

## Web ödemeleri: Pocketsflow / Shopier / Kelviq / Gumroad
- `public/payment-providers.js`: 4 sağlayıcının sponsorluk ve ürün checkout URL'leri için tek yapılandırma. URL'si boş olan sağlayıcı otomatik gizlenir/devre dışı kalır (Shopier ürün linki bekleniyor).
- `public/sponsor.html` + `public/sponsor.js` + `public/sponsor-agreement.html`: sözleşme onayı olmadan ödeme başlatılmaz; dijital onay `localStorage`'a yazılır, "ödendi" durumu yazılmaz.
- `src/functions/payments.ts`:
  - `POST /checkout` `{ productId, provider }` → `pending_checkouts` kaydı + gerçek sağlayıcı URL'sine yönlendirme (`checkout_ref` ile).
  - `POST /webhook/:provider` → HMAC-SHA256 imza doğrulaması (`*_WEBHOOK_SECRET` zorunlu), idempotent işleme, yalnızca doğrulanmış ödemede `purchases`/`subscriptions` güncellenir.
  - `POST /verify` → dönüş URL'si kanıt kabul edilmez; yalnızca webhook ile onaylanmış kayıt veya Google Play receipt doğrulanır.
  - `GET /providers` → hangi sağlayıcı/ürünlerin yapılandırıldığını döner.
- Neon Function env: `<PROVIDER>_URL_<PRODUCT_ID>` (ör. `POCKETSFLOW_URL_PLUS_MONTHLY`) ve `<PROVIDER>_WEBHOOK_SECRET`.
- `src/components/PremiumModal.tsx` ve `src/components/ShopScreen.tsx`: web'de 4 sağlayıcıdan seçimle gerçek ödeme; native'de RevenueCat korunur. Ürün kataloğu (`gems_small/medium/large`, `plus_monthly/yearly`) iki tarafta eşitlendi.

## Doğrulama
- `npm run build` başarılı.
- `npm run lint` (`tsc --noEmit`) temiz geçiyor: Google Play doğrulaması eksik `google-auth-library` yerine `jose` ile yapıldı, `HowToPlayModal` prop hatası ve `require` kullanımı düzeltildi.
- Android Gradle derlemesi bu makinede Gradle distribution indirmesi zaman aşımına uğradığı için doğrulanamadı; kod tarafı `cap sync android` ile sorunsuz senkronlandı.
