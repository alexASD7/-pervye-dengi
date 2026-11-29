(function(){
"use strict";
var CK="mp-code",code=null,KEY=new URL(location.href).searchParams.get("key")||"";
function $(i){return document.getElementById(i)}
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function del(k){try{localStorage.removeItem(k)}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function rub(n){return Math.round(n||0).toLocaleString("ru-RU")+" ₽"}
function dt(t){if(!t)return"";var d=new Date(t);return("0"+d.getDate()).slice(-2)+"."+("0"+(d.getMonth()+1)).slice(-2)+"."+d.getFullYear()}
function show(id){["in","fm","lg","cab"].forEach(function(x){$(x).hidden=(x!==id)});$("out").hidden=(id!=="cab");window.scrollTo(0,0)}
function radio(n){var r=document.querySelector("input[name="+n+"]:checked");return r?r.value:""}
function copy(t,b){
  function ok(){var o=b.textContent;b.textContent="Скопировано";b.classList.add("on");setTimeout(function(){b.textContent=o;b.classList.remove("on")},1800)}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb();
  function fb(){var a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();try{document.execCommand("copy");ok()}catch(e){}document.body.removeChild(a)}
}

/* ---------- анкета ---------- */
function join(){
  var e=$("f-err"),b=$("b-send");
  var body={name:$("f-name").value,email:$("f-email").value,tg:$("f-tg").value,country:$("f-country").value,tax:radio("tax"),inn:$("f-inn").value,agree:$("f-agree").checked,site:$("f-site").value};
  e.textContent="Отправляю…";b.disabled=true;
  fetch("/pay/partner/join"+(KEY?"?key="+encodeURIComponent(KEY):""),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}).then(function(r){return r.json()}).then(function(j){
    b.disabled=false;
    if(!j||!j.ok){e.textContent=(j&&j.error)||"Не получилось. Попробуй ещё раз.";var f=j&&j.field&&$("f-"+j.field);if(f&&f.focus)f.focus();return}
    if(!j.code){e.textContent="Анкета отправлена.";return}
    e.textContent="";enter(j.code,false,true);
  }).catch(function(){b.disabled=false;e.textContent="Нет связи с сервером. Проверь интернет и попробуй ещё раз."});
}

/* ---------- кабинет ---------- */
function enter(c,silent,fresh){
  c=String(c||"").trim().toUpperCase();if(!c)return;
  $("l-err").textContent=silent?"":"Проверяю код…";
  fetch("/pay/partner/me?code="+encodeURIComponent(c),{cache:"no-store"}).then(function(r){
    if(r.status===403){var x=new Error("code");x.code=1;throw x}return r.json();
  }).then(function(j){
    code=c;put(CK,c);
    var u=new URL(location.href);if(u.searchParams.has("code")){u.searchParams.delete("code");history.replaceState(null,"",u.pathname+u.search)}
    $("l-err").textContent="";render(j,fresh);
  }).catch(function(x){
    if(x&&x.code){del(CK);show("lg");$("l-err").textContent=silent?"":"Код не подошёл. Проверь письмо: код начинается с PR-.";return}
    show("lg");$("l-err").textContent="Нет связи с сервером. Проверь интернет и попробуй ещё раз.";
  });
}
var ST={hold:"ждёт конца срока возврата",ready:"к выплате",requested:"выплачивается",paid:"выплачено",refunded:"деньги возвращены, не начисляется"};
function render(j,fresh){
  var f=j.funnel,b=j.balance,h="";
  $("pc").textContent="партнёр "+j.partner.code;
  h+='<div class="hd"><div class="w"><span class="l">Партнёрский кабинет</span><h1>'+(fresh?"Готово, ":"")+esc(j.partner.name)+'</h1>';
  if(fresh)h+='<p>Теперь ты партнёр. Мы отправили на '+esc(j.partner.email)+' письмо со ссылкой для входа и кодом. Сохрани это письмо.</p>';
  if(j.saleOpen===false)h+='<p class="note" style="color:var(--tx)">Продукт пока не продаётся. Продажи откроются, когда мы начнём выкладывать свои ролики. Ссылка уже закреплена за тобой, и переходы по ней считаются с первого дня.</p>';
  var blk=j.link?(j.adLine+"\n"+j.link):"";
  if(blk){h+='<div class="lnk"><code id="lk" style="white-space:pre-wrap">'+esc(blk)+'</code><button class="cp" type="button" id="b-cp">Скопировать</button></div>';
    h+='<p class="sm">Это готовая ссылка с пометкой о рекламе, как требует закон. Копируй блок целиком и ставь в шапку профиля и в сообщения бота.</p>'}
  else h+='<p class="note" style="color:var(--tx)"><b>Ссылка готовится.</b> Твой личный код уже закреплён за тобой навсегда. Сейчас мы регистрируем ссылку у оператора рекламных данных, как требует закон. Обычно это занимает до суток. Когда всё будет готово, здесь появится блок «ссылка и пометка о рекламе» с кнопкой «Скопировать». До этого ничего не публикуй.</p>';
  h+='</div></div>';
  h+='<div class="sec"><div class="w"><h2>Переходы и оплаты</h2><p>Здесь цифры за всё время и за последние 30 дней.</p><div class="fn">';
  h+='<div><b>'+f.click.total+'</b><span>перешли по ссылке</span><em>30 дней: '+f.click.d30+'</em></div>';
  h+='<div><b>'+f.pay_open.total+'</b><span>открыли страницу оплаты</span><em>30 дней: '+f.pay_open.d30+'</em></div>';
  h+='<div><b>'+b.count+'</b><span>оплатили</span></div>';
  h+='<div><b>'+rub(b.hold+b.ready+b.requested+b.paid)+'</b><span>начислено всего</span></div></div>';
  h+='<h2 class="mt">Деньги</h2><div class="bl"><div><b>'+rub(b.hold)+'</b><span>ждёт конца срока возврата, '+j.holdDays+' дней</span></div><div class="r"><b>'+rub(b.ready)+'</b><span>к выплате</span></div><div><b>'+rub(b.requested)+'</b><span>выплачивается</span></div><div><b>'+rub(b.paid)+'</b><span>выплачено</span></div></div>';
  h+='<div class="pay"><p class="empty">На 15-й день после оплаты, если покупатель не вернул деньги, выплата уходит автоматически. Минимальной суммы нет: каждая продажа выплачивается отдельно.'+(b.ready>0?' Сейчас к выплате '+rub(b.ready)+': она уйдёт, как только в кабинете будут реквизиты самозанятого или ИП.':'')+'</p></div>';
  h+='<h2 class="mt">Продажи</h2>';
  if(!j.sales.length)h+='<p class="empty">Пока продаж нет. Здесь появится каждая оплата по твоей ссылке.</p>';
  else{h+='<div class="tbl"><table><thead><tr><th>Дата</th><th>Покупатель</th><th>Оплата</th><th>Тебе</th><th>Статус</th></tr></thead><tbody>';
    j.sales.forEach(function(s){h+='<tr><td data-l="Дата">'+dt(s.paid_at)+'</td><td data-l="Покупатель">'+esc(s.buyer)+'</td><td data-l="Оплата">'+rub(s.amount)+'</td><td data-l="Тебе">'+rub(s.commission)+'</td><td data-l="Статус" class="s-'+esc(s.status)+'">'+esc(ST[s.status]||s.status)+(s.ready_at?' до '+dt(s.ready_at):"")+'</td></tr>'});
    h+='</tbody></table></div>'}
  if(j.payouts.length){h+='<h2 class="mt">Выплаты</h2><div class="tbl"><table><thead><tr><th>Заявка</th><th>Сумма</th><th>Статус</th></tr></thead><tbody>';
    j.payouts.forEach(function(p){h+='<tr><td data-l="Заявка">'+esc(p.id)+' от '+dt(p.requested_at)+'</td><td data-l="Сумма">'+rub(p.amount)+'</td><td data-l="Статус">'+(p.status==="paid"?"выплачено "+dt(p.paid_at):"оформляется")+'</td></tr>'});
    h+='</tbody></table></div>'}
  h+='<h2 class="mt">Главное</h2><ul class="rules"><li>В конце ролика или поста говори, куда нажать: «ссылка в шапке профиля». Или попроси зрителей написать кодовое слово, и бот пришлёт им ссылку.</li><li>Ссылку бери только отсюда, кнопкой «Скопировать»: пометку о рекламе мы уже оформили. Не меняй в ней ни одного знака, иначе продажа не засчитается.</li><li>Тебе начисляется ровно половина цены продукта: с «Миллиона без своего продукта» за 9 990 ₽ — 4 995 ₽. Комиссии платёжных систем и наши налоги мы платим из своей половины, из твоей ничего не вычитается.</li><li>Не обещай людям доход, суммы и сроки.</li><li>Ссылка твоя навсегда. Человека, который перешёл по ней, сайт помнит 400 дней: если он купит через месяц, продажа всё равно засчитается тебе. Если до покупки он перейдёт по ссылке другого партнёра, продажа достанется тому, чья ссылка была последней.</li><li>Приводить людей по твоей ссылке может и целая команда: как делить доход, вы решаете сами.</li></ul>';
  h+='<p class="sm" style="margin-top:28px">Если появился вопрос, напиши в круглосуточный <a href="https://t.me/ervyedengi_support_bot">бот поддержки в Telegram</a>.</p></div></div>';
  $("cab").innerHTML=h;show("cab");
  var bc=$("b-cp");if(bc)bc.addEventListener("click",function(){copy(blk,this)});
  var bp=$("b-pay");if(bp)bp.addEventListener("click",function(){
    bp.disabled=true;$("p-err").textContent="Отправляю заявку…";
    fetch("/pay/partner/payout?code="+encodeURIComponent(code),{method:"POST"}).then(function(r){return r.json()}).then(function(x){
      if(x&&x.ok){enter(code,true)}else{bp.disabled=false;$("p-err").textContent=(x&&x.error)||"Не получилось. Попробуй позже."}
    }).catch(function(){bp.disabled=false;$("p-err").textContent="Нет связи с сервером."});
  });
}

document.addEventListener("DOMContentLoaded",function(){
  $("b-join").addEventListener("click",function(){show("fm")});
  $("b-have").addEventListener("click",function(){show("lg")});
  [].forEach.call(document.querySelectorAll("[data-go]"),function(b){b.addEventListener("click",function(){show(b.getAttribute("data-go"))})});
  if(KEY){var cn=document.querySelector(".cont");if(cn)cn.hidden=false;var nt=$("in-note");if(nt)nt.hidden=true}
  $("b-send").addEventListener("click",join);
  $("b-login").addEventListener("click",function(){enter($("l-code").value,false)});
  $("l-code").addEventListener("keydown",function(e){if(e.key==="Enter")enter($("l-code").value,false)});
  $("out").addEventListener("click",function(){del(CK);code=null;$("pc").textContent="";show("in")});
  var u=new URL(location.href),c=u.searchParams.get("code");
  if(c)enter(c,false);else if(get(CK))enter(get(CK),true);
});
})();
