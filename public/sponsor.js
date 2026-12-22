/**
 * Magic Bloom — Etik Sponsorluk onay ve ödeme yönlendirmesi.
 *
 * Kurallar:
 *  - Sözleşme onaylanmadan hiçbir sağlayıcıya yönlendirme yapılmaz.
 *  - Yalnızca gerçek sağlayıcıya yönlendirilir; "ödendi" durumu burada
 *    asla işaretlenmez (sahte ödeme / sahte onay yasaktır).
 *  - Sağlayıcı yapılandırması /payment-providers.js içinden okunur.
 */
(function () {
  'use strict';

  var config = window.MAGIC_BLOOM_PAYMENT_CONFIG || { sponsors: [], agreementVersion: '1.0' };
  var providers = {};
  (config.sponsors || []).forEach(function (p) {
    if (p && p.id && p.url) providers[p.id] = p;
  });

  var accept = document.getElementById('accept');
  var status = document.getElementById('status');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-provider]'));
  var CONSENT_KEY = 'magic_bloom_sponsor_consent';
  var PROVIDER_KEY = 'magic_bloom_sponsor_provider';

  function setStatus(text) {
    if (status) status.textContent = text;
  }

  function availableCount() {
    return buttons.filter(function (b) {
      return Boolean(providers[b.getAttribute('data-provider')]);
    }).length;
  }

  function syncButtons() {
    buttons.forEach(function (button) {
      var id = button.getAttribute('data-provider');
      var provider = providers[id];
      button.disabled = !accept.checked || !provider;
      button.hidden = !provider;
      button.setAttribute('aria-disabled', button.disabled ? 'true' : 'false');
      button.title = provider
        ? provider.label + ' ile güvenli ödeme'
        : 'Bu sağlayıcının ürün bağlantısı henüz yapılandırılmadı';
    });

    if (!accept.checked) {
      setStatus('Onay kutusu işaretlenmedi; ödeme başlatılamaz.');
    } else if (availableCount() === 0) {
      setStatus('Ödeme sağlayıcıları henüz yapılandırılmadı.');
    } else {
      setStatus('Sözleşme onaylandı. Ödeme sağlayıcısını seçin.');
    }
  }

  accept.addEventListener('change', syncButtons);

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var id = button.getAttribute('data-provider');
      var provider = providers[id];
      if (!accept.checked) {
        setStatus('Önce sözleşmeyi onaylayın.');
        return;
      }
      if (!provider || !provider.url) {
        setStatus('Bu sağlayıcı henüz yapılandırılmadı.');
        return;
      }

      // Dijital onay kaydı (ödeme kanıtı değil; yalnızca sözleşme onayı)
      try {
        localStorage.setItem(
          CONSENT_KEY,
          JSON.stringify({
            version: config.agreementVersion || '1.1',
            acceptedAt: new Date().toISOString(),
            provider: id,
          })
        );
        sessionStorage.setItem(PROVIDER_KEY, id);
      } catch (e) {
        // Depolama kapalıysa yönlendirmeyi engelleme
      }

      setStatus(provider.label + ' ödeme sayfasına yönlendiriliyorsunuz...');
      window.location.assign(provider.url);
    });
  });

  syncButtons();
})();
