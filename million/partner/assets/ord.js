/* Партнёрский кабинет: данные для маркировки рекламы (Яндекс ОРД) и просмотры за месяц. 06.12.2026 */
(function(){
"use strict";
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var MN=["январь","февраль","март","апрель","май","июнь","июль","август","сентябрь","октябрь","ноябрь","декабрь"];
function mname(m){var p=String(m||"").split("-");return (MN[+p[1]-1]||"")+" "+p[0]}
var NOTE='<p class="note" style="color:var(--tx)">';
var polls=0;
var PD="https://pd.biznespik.ru/v1"; /* хранилище личных данных в России */
(function(){var s=document.createElement("style");s.textContent=".fld textarea{display:block;width:100%;box-sizing:border-box;font:400 18px/1.4 var(--b);padding:13px 14px;border:1px solid var(--ln);border-radius:4px;background:#fff;color:var(--tx);resize:vertical;min-height:96px}";document.head.appendChild(s)})();

function form(o,btn){
  return '<label class="fld"><span>Фамилия, имя и отчество</span><input id="o-fio" maxlength="120" autocomplete="name" value="'+esc(o.fio)+'"><small>Того, на кого оформлены страницы в соцсетях. Полностью, как в паспорте.</small></label>'+
  '<label class="fld"><span>ИНН</span><input id="o-inn" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="12 цифр" value="'+esc(o.inn)+'"><small>Свой ИНН можно узнать на сайте nalog.gov.ru или в приложении «Мой налог».</small></label>'+
  '<label class="fld"><span>Адрес регистрации</span><input id="o-address" maxlength="300" autocomplete="street-address" placeholder="Город, улица, дом, квартира" value="'+esc(o.address)+'"></label>'+
  '<label class="fld"><span>Страницы, где будет стоять ссылка</span><textarea id="o-pages" rows="3" maxlength="1500" placeholder="https://t.me/мой_канал">'+esc((o.pages||[]).join("\n"))+'</textarea><small>Каждая страница с новой строки: канал, профиль, блог. Добавишь новую страницу позже — впиши её сюда, ссылка останется прежней.</small></label>'+
  '<button class="btn" type="button" id="o-send">'+btn+'</button><p class="err" id="o-err" role="status"></p>';
}

/* вместо ссылки, пока её нет */
window.ordHtml=function(j){
  var o=j.ord;
  if(!o)return NOTE+'<b>Ссылка готовится.</b> Мы регистрируем её у оператора рекламных данных, как требует закон. Когда всё будет готово, здесь появится блок «ссылка и пометка о рекламе» с кнопкой «Скопировать». До этого ничего не публикуй.</p>';
  if(o.abroad)return NOTE+'<b>Ссылка готовится.</b> Для партнёров из других стран мы оформляем маркировку вручную. Напиши в <a href="https://t.me/ervyedengi_support_bot">бот поддержки</a>, и мы всё сделаем.</p>';
  if(o.state==="work")return NOTE+'<b>Регистрируем ссылку.</b> Мы передали данные оператору рекламных данных. Обычно это занимает 1–2 минуты, страница обновится сама. Можно закрыть её и вернуться позже: мы пришлём сообщение, когда ссылка будет готова.</p>';
  var h='<h2 class="mt">Получи свою ссылку</h2><p>Ссылка на продукт — это реклама. По закону её нужно зарегистрировать у оператора рекламных данных и поставить рядом пометку «Реклама». Регистрацию мы делаем сами, от тебя нужны только данные ниже. Через пару минут здесь появится готовая ссылка.</p>';
  if(o.state==="error")h+=NOTE+'<b>Оператор не принял данные.</b> '+esc(o.err)+'. Проверь поля и отправь ещё раз. Если не получается, напиши в <a href="https://t.me/ervyedengi_support_bot">бот поддержки</a>.</p>';
  return h+form(o,"Получить ссылку");
};

/* под готовой ссылкой: страницы и правка */
window.ordEditHtml=function(j){
  var o=j.ord;if(!o||o.state==="none")return "";
  var h='<p class="sm">Ссылка зарегистрирована для страниц: '+(o.pages||[]).map(function(u){return esc(u.replace(/^https:\/\//,""))}).join(", ")+'. Ставь её только на эти страницы.</p>';
  if(o.state==="work")return h+NOTE+'Обновляем данные у оператора рекламных данных. Ссылка остаётся прежней.</p>';
  if(o.state==="error")h+=NOTE+'<b>Оператор не принял новые данные:</b> '+esc(o.err)+'. Ссылка работает по-прежнему. Исправь данные и отправь ещё раз.</p>';
  return h+'<p><button class="b2 lt" type="button" id="o-edit">Добавить страницу или изменить данные</button></p><div id="o-form" hidden>'+form(o,"Сохранить")+'</div>';
};

/* просмотры за прошлый месяц */
window.ordViewsHtml=function(j){
  var o=j.ord;if(!o||!o.views||!o.views.ask||o.views.sent)return "";
  var v=o.views;
  return '<h2 class="mt">Просмотры за '+esc(mname(v.month))+'</h2><p>Раз в месяц мы передаём оператору рекламных данных, сколько раз люди видели твою ссылку. Посмотри в статистике каждой площадки, сколько просмотров было у страниц со ссылкой за '+esc(mname(v.month))+', сложи и впиши общее число до 5-го числа. Если не впишешь, передадим число переходов по ссылке.</p>'+
  '<label class="fld"><span>Всего просмотров</span><input id="o-views" inputmode="numeric" maxlength="12" value="'+(v.value==null?"":esc(v.value))+'"></label>'+
  '<button class="b2 lt" type="button" id="o-vsend">'+(v.value==null?"Отправить":"Исправить")+'</button><p class="err" id="o-verr" role="status">'+(v.value==null?"":"Указано: "+esc(Number(v.value).toLocaleString("ru-RU"))+".")+'</p>';
};

window.ordBind=function(j,code,reload){
  var o=j.ord;if(!o)return;
  function post(body,err,btn,done){
    err.textContent="Отправляю…";if(btn)btn.disabled=true;
    var w=function(b){return fetch("/pay/partner/ord?code="+encodeURIComponent(code),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)}).then(function(r){return r.json()})};
    /* ФИО, ИНН, адрес, страницы — в хранилище; кассе — только квитанция «сохранено» */
    (body.action==="views"?w(body):fetch(PD+"/ord.php",{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(Object.assign({t:j.pd&&j.pd.ticket},body)),cache:"no-store"}).then(function(r){return r.json()}).then(function(x){return x&&x.ok&&x.receipt?w({action:"start",receipt:x.receipt}):x})).then(function(x){
      if(btn)btn.disabled=false;
      if(x&&x.ok){done(x);return}
      err.textContent=(x&&x.error)||"Не получилось. Попробуй ещё раз.";
      var f=x&&x.field&&$("o-"+x.field);if(f&&f.focus)f.focus();
    }).catch(function(){if(btn)btn.disabled=false;err.textContent="Нет связи с сервером. Проверь интернет и попробуй ещё раз."});
  }
  var ed=$("o-edit");if(ed)ed.addEventListener("click",function(){$("o-form").hidden=false;ed.hidden=true});
  var s=$("o-send");
  if(s)s.addEventListener("click",function(){
    post({fio:$("o-fio").value,inn:$("o-inn").value,address:$("o-address").value,pages:$("o-pages").value},$("o-err"),s,function(){polls=0;reload()});
  });
  var vs=$("o-vsend");
  if(vs)vs.addEventListener("click",function(){
    post({action:"views",views:$("o-views").value},$("o-verr"),vs,function(x){$("o-verr").textContent="Спасибо, записали: "+Number(x.views).toLocaleString("ru-RU")+"."});
  });
  if(o.state==="work"&&polls<30){polls++;setTimeout(reload,polls<10?6000:20000)}
};
})();
