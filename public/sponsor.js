const PF='https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b1d4b5f08653a581e970f2b', KQ='https://www.kelviq.com/buy/94f4a345-559c-4fcc-9bea-73423d5d6748/?enabled=sponsorluk-magic-bloom&plan_identifier=sponsorluk-magic-bloom&charge_period=ONE_TIME', GR='https://arcanian6.gumroad.com/l/wfowcl';
﻿const PF='https://isratradingagencyltd.pocketsflow.com/checkout?productId=6b1d4b5f08653a581e970f2b', KQ='https://www.kelviq.com/buy/94f4a345-559c-4fcc-9bea-73423d5d6748/?enabled=sponsorluk-magic-bloom&plan_identifier=sponsorluk-magic-bloom&charge_period=ONE_TIME';
const a=document.getElementById('accept'), p1=document.getElementById('pay-pf'), p2=document.getElementById('pay-kelviq'), p3=document.getElementById('pay-gumroad'), s=document.getElementById('status');
a.addEventListener('change',function(){
  p1.disabled=p2.disabled=p3.disabled=!a.checked;
  s.textContent=a.checked?'Sözleşme onaylandı. Ödeme sağlayıcısını seçin.':'Onay kutusu işaretlenmedi; ödeme başlatılamaz.';
});
p1.addEventListener('click',function(){ if(!a.checked){s.textContent='Önce onay kutusunu işaretleyin.';return;} window.location.href=PF; });
p2.addEventListener('click',function(){ if(!a.checked){s.textContent='Önce onay kutusunu işaretleyin.';return;} window.location.href=KQ; });


p3.addEventListener('click',function(){ if(!a.checked){s.textContent='Ã–nce onay kutusunu iÅŸaretleyin.';return;} window.location.href=GR; });
