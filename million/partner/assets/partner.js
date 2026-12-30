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
/* личные данные — в хранилище в России (pd.biznespik.ru), касса видит только код партнёра и суммы */
var PD="https://pd.biznespik.ru/v1";
function pdPost(p,b){return fetch(PD+p,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(b),cache:"no-store"}).then(function(r){return r.json()})}
function pdLoad(j){
  if(!j||!j.pd||!j.pd.ticket){if(j)j.pdErr=true;return j}
  return pdPost("/me.php",{t:j.pd.ticket}).catch(function(){return null}).then(function(d){
    if(!d||!d.ok||!d.partner){j.pdErr=true;return j}
    var P=d.partner;j.partner.name=P.name;j.partner.email=P.email;j.partner.tax=P.tax;j.partner.age=P.age;
    if(j.ord){var o=d.ord||{};j.ord.abroad=P.tax==="abroad";j.ord.fio=o.fio||"";j.ord.inn=o.inn||P.inn||"";j.ord.address=o.address||"";j.ord.pages=o.pages||[]}
    if(d.payee){var y=j.payee||{card:d.payee.card,cardOk:true,holdUntil:0};y.fio=d.payee.fio;y.status=d.payee.status;y.card=y.card||d.payee.card;y.holdUntil=Math.max(y.holdUntil||0,d.payee.holdUntil||0);j.payee=y}
    j.payeePending=!!d.payeePending;return j})
}
function copy(t,b){
  function ok(){var o=b.textContent;b.textContent="Скопировано";b.classList.add("on");setTimeout(function(){b.textContent=o;b.classList.remove("on")},1800)}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb();
  function fb(){var a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();try{document.execCommand("copy");ok()}catch(e){}document.body.removeChild(a)}
}

/* ---------- анкета ---------- */
var JT="";
function join(){
  var e=$("f-err"),b=$("b-send");
  var body={name:$("f-name").value,email:$("f-email").value,tg:$("f-tg").value,country:$("f-country").value,tax:radio("tax"),inn:$("f-inn").value,agree:$("f-agree").checked,site:$("f-site").value};
  if(!$("f-pd").checked){e.textContent="Поставь галочку: нужно согласие на обработку персональных данных.";return}
  e.textContent="Отправляю…";b.disabled=true;
  /* 1) касса: код партнёра и билет, без личных данных; 2) хранилище: анкета с билетом */
  (JT?Promise.resolve({ok:true,ticket:JT}):fetch("/pay/partner/join"+(KEY?"?key="+encodeURIComponent(KEY):""),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({agree:body.agree,site:body.site})}).then(function(r){return r.json()})).then(function(j){
    if(!j||!j.ok||!j.ticket)return j;JT=j.ticket;body.t=JT;return pdPost("/join.php",body)}).then(function(j){
    b.disabled=false;if(j&&j.retry)JT="";
    if(!j||!j.ok){e.textContent=(j&&j.error)||"Не получилось. Попробуй ещё раз.";var f=j&&j.field&&$("f-"+j.field);if(f&&f.focus)f.focus();return}
    if(!j.code){e.textContent="Анкета отправлена.";return}
    JT="";e.textContent="";enter(j.code,false,true);
  }).catch(function(){b.disabled=false;e.textContent="Нет связи с сервером. Проверь интернет и попробуй ещё раз."});
}

/* ---------- реквизиты для выплат (ЮKassa «Выплаты») ---------- */
var CARD={token:"",mask:""},MAN=false;
function payeeHtml(j){
  var y=j.payee,h='';MAN=j.payoutMode==="manual";
  if(j.telegram){h+='<h2 class="mt">Уведомления в Telegram</h2>';
    h+=j.telegram.connected?'<p>Подключены: о каждой продаже по твоей ссылке и о каждой выплате тебе придёт сообщение.</p>':'<p>Получай сообщение о каждой продаже по твоей ссылке и о каждой выплате. Нажми кнопку, откроется наш бот, нажми в нём «Запустить».</p><p><a class="btn" href="'+esc(j.telegram.link)+'" target="_blank" rel="noopener">Подключить уведомления</a></p>';}
  if(j.bot){h+='<h2 class="mt">Подключить бота</h2><p>Твой бот выдаёт каждому человеку личную ссылку на программу и сам узнаёт, купил человек или нет: кто не купил — получает 7 дней полезных сообщений, кто купил — 7 дней поддержки, чтобы не откладывал старт. Подключает бота ИИ-агент (миссия 4-3): он даст тебе адрес бота. Вставь его сюда, нажми «Сохранить» и отдай агенту ключ, который появится ниже.</p>';
    h+='<label class="fld"><span>Адрес бота (даёт агент)</span><input id="bt-url" maxlength="300" placeholder="https://…" value="'+esc(j.bot.url)+'"></label><p><button class="btn" type="button" id="bt-save">Сохранить</button> '+(j.bot.url?'<button class="b2 lt" type="button" id="bt-test">Проверить связь</button>':'')+'</p><p class="err" id="bt-err" role="status"></p>';
    if(j.bot.key)h+='<p class="sm">Данные для агента (скопируй и отправь ему целиком):</p><div class="lnk"><code id="bt-data" style="white-space:pre-wrap">'+esc("Ключ бота: "+j.bot.key+"\nЛичная ссылка: "+j.bot.linkTemplate+"<метка человека>\nЗапасной путь: "+j.bot.eventsUrl)+'</code><button class="cp" type="button" id="bt-cp">Скопировать</button></div>';}
  h+='<h2 class="mt">Реквизиты для выплат</h2>';
  if(j.payeePending)h+='<p class="note" style="color:var(--tx)"><b>Подтверди реквизиты.</b> Мы отправили письмо на '+esc(j.partner.email)+'. Нажми в нём «Подтвердить реквизиты»: без этого реквизиты не сохранятся. Так никто, кроме тебя, не сможет поменять реквизиты.</p>';
  if(y&&y.holdUntil>Date.now())h+='<p class="note" style="color:var(--tx)">Реквизиты недавно изменены. Выплаты на них начнутся '+dt(y.holdUntil)+': это защита от смены реквизитов чужим человеком.</p>';
  if(y&&y.cardOk){
    h+='<p>Получатель: <b>'+esc(y.fio)+'</b>, '+(y.status==="ip"?"ИП":"самозанятый")+(MAN?'. Счёт: <b>'+esc(y.card||"добавлен")+'</b>. Мы переводим деньги в течение 3 рабочих дней, начиная с 15-го дня после каждой оплаты.</p>':'. Карта: <b>'+esc(y.card||"добавлена")+'</b>. Выплаты уходят на неё автоматически на 15-й день после каждой оплаты.</p>');
    if(y.status==="npd")h+='<p class="note" style="color:var(--tx)">После каждой выплаты выбей чек в приложении «Мой налог»: доход от индивидуального предпринимателя, ИНН '+'910214902670'+', услуга «Партнёрское вознаграждение», сумма — как в выплате. Потом вставь ссылку на чек в разделе «Выплаты» ниже. Это обязанность самозанятого, займёт минуту.</p>'+npdHelp(false);
    else h+='<p class="note" style="color:var(--tx)">Учитывай каждую выплату как доход ИП по своему налоговому режиму.</p>';
    h+='<p><button class="b2 lt" type="button" id="y-edit">Изменить реквизиты</button></p><div id="y-form" hidden>'+payeeForm(y)+'</div>';
  }else{
    if(y&&!y.cardOk)h+='<p class="note" style="color:var(--tx)">Последняя выплата не прошла: банк не принял карту. Добавь карту ещё раз, и выплата уйдёт автоматически.</p>';
    h+='<p>'+(MAN?'Мы переводим деньги на твой счёт в течение 3 рабочих дней, начиная с 15-го дня после оплаты.':'Выплаты уходят автоматически на 15-й день после оплаты на твою карту.')+' Для выплат нужен статус самозанятого или ИП. Пока реквизитов нет, начисления копятся и ждут.</p>'+npdHelp(true)+'<div id="y-form">'+payeeForm(y)+'</div>';
  }
  return h;
}
/* как стать самозанятым: цифры и порядок сверены с npd.nalog.ru 30.12.2026 */
function npdHelp(open){
  function d(t,b){return'<details class="zd nh"><summary>'+t+'</summary>'+b+'</details>'}
  function a(u,t){return'<a href="'+u+'" target="_blank" rel="noopener">'+t+'</a>'}
  var h='<p>Самозанятый — это обычный человек, который официально получает деньги за свою работу. Регистрация бесплатная и занимает около 10 минут в телефоне. В налоговую ходить не нужно, отчёты сдавать не нужно, основную работу бросать не нужно.</p>'+
  '<h3>Зачем оформляться</h3><p>Если бы выплата была одна, статус не понадобился бы: разовый доход можно получить и без него. Но партнёрские выплаты идут регулярно, с каждой продажи. А постоянный доход по закону нужно оформить.</p><p>Если получать деньги регулярно и без оформления, налоговая может посчитать налог 13% за всё время и добавить штраф. У самозанятого всё просто: налог 4–6%, деньги приходят официально, вопросов ни к тебе, ни к нам не будет.</p><p>Данные ниже нужны для этого же: чтобы переводить тебе деньги официально и каждый раз без задержек.</p>'+
  '<h3>Сколько ты получишь с одной продажи</h3><div class="tbl"><table><tbody>'+
  '<tr><td>Мы переводим тебе</td><td><b>4 995 ₽</b></td></tr>'+
  '<tr><td>Твой налог сначала: 4%</td><td>около 200 ₽, остаётся <b>4 795 ₽</b></td></tr>'+
  '<tr><td>Твой налог потом: 6%</td><td>около 300 ₽, остаётся <b>4 695 ₽</b></td></tr></tbody></table></div>'+
  '<p>Ставка для выплат от ИП — 6%. Новичку государство один раз даёт бонус 10 000 ₽, и пока он не потрачен, ты платишь 4%. При таких выплатах бонуса хватает примерно на 100 продаж. Приложение всё считает само. Нет дохода — нет и налога.</p>'+
  '<h3>Кто что платит</h3><ul class="rules"><li><b>Мы</b> переводим твою половину целиком. Комиссии платёжных систем и налоги со своей доли платим сами.</li><li><b>Ты</b> платишь только свой налог, 4% или 6%. Он приходит в приложение раз в месяц.</li></ul>'+
  '<h3>Как оформиться</h3><ol class="zway pz"><li><b>Скачай приложение «Мой налог».</b> Это бесплатное приложение налоговой службы. Бери его по ссылке с '+a("https://npd.nalog.ru/app/","официального сайта")+'. Нет смартфона — там же есть версия для компьютера.</li>'+
  '<li><b>Выбери, как войти.</b> Проще всего через Госуслуги: нужны только логин и пароль, паспорт не понадобится. Можно войти по ИНН и паролю от личного кабинета налоговой. Если нет ни того ни другого, выбери вход по паспорту: приложение попросит отсканировать его камерой и сделать фото лица.</li>'+
  '<li><b>Подтверди номер телефона и выбери регион,</b> где работаешь. Он может не совпадать с пропиской.</li>'+
  '<li><b>Проверь свои данные и подтверди регистрацию.</b> Обычно статус появляется сразу, но налоговая может проверять заявление до 6 дней.</li>'+
  '<li><b>Вернись сюда и заполни реквизиты ниже.</b> Свой ИНН ты найдёшь в приложении, в профиле. Перед каждой выплатой мы проверяем статус в налоговой, присылать нам справки не нужно.</li></ol>'+
  d("Какие документы нужны",'<p>Бумажных заявлений нет. Для входа через Госуслуги или кабинет налоговой документы не нужны, только логин и пароль. Для входа по паспорту нужен паспорт гражданина России и телефон с камерой.</p><p>Граждане Беларуси, Армении, Казахстана, Киргизии и Украины тоже могут оформиться. Для этого нужны ИНН и пароль от личного кабинета российской налоговой: их выдают в налоговой инспекции по документу, удостоверяющему личность.</p>')+
  d("Что делать, когда пришла выплата",'<p>Выбей чек в тот же день, это займёт минуту:</p><ol class="rules"><li>Открой «Мой налог» и нажми «Новая продажа».</li><li>Название услуги: «Партнёрское вознаграждение».</li><li>Сумма: ровно столько, сколько пришло.</li><li>Кому: «Юридическому лицу или ИП». Впиши ИНН 910214902670 и название: ИП Рыжова Валентина Николаевна.</li><li>Нажми «Выдать чек» и сохрани его.</li><li>Скопируй ссылку на чек и вставь её здесь, в кабинете, в разделе «Выплаты». Нужен отдельный чек на каждую выплату.</li></ol><p>Если чека нет больше 5 дней, следующая выплата подождёт, пока ты его не добавишь.</p>')+
  d("Как и когда платить налог",'<p>До 12-го числа следующего месяца в приложении появится сумма. Оплати её до 28-го числа картой прямо в приложении или включи автоплатёж. Если налог за месяц не больше 100 ₽, он переносится на следующий.</p><p>Пример: в марте пришли две выплаты, 9 990 ₽. До 12 апреля приложение покажет налог, около 400 ₽ с бонусом или 600 ₽ без него. Заплатить нужно до 28 апреля.</p>')+
  d("Я работаю по трудовому договору. Можно?",'<p>Да. Зарплата в этот доход не входит, трудовой стаж на работе не прерывается. Для государственных и муниципальных служащих есть ограничение: им самозанятость разрешена только для сдачи жилья в аренду.</p>')+
  d("Мне ещё нет 18 лет",'<p>С 14 лет можно оформиться с письменного согласия родителей. Но в нашей программе анкету заполняет и выплаты получает взрослый из семьи, на которого оформлены аккаунты в соцсетях. Значит, и статус оформляет он.</p>')+
  d("Есть ли ограничение по доходу",'<p>Да, 2,4 млн ₽ за календарный год. Это около 480 продаж. Если приближаешься к этой сумме, заранее напиши нам в поддержку.</p>')+
  d("Можно получать деньги без статуса?",'<p>Нет. Приводить покупателей можно уже сейчас: начисления копятся в кабинете и не сгорают. Как только оформишь статус и добавишь реквизиты, мы их выплатим.</p>')+
  d("Можно ли потом отказаться",'<p>Да, в любой момент: в приложении открой «Профиль» и нажми «Сняться с учёта». Останется заплатить налог с уже полученных денег. Потом можно зарегистрироваться снова.</p>');
  return'<details class="zd nh nm"'+(open?" open":"")+'><summary>Как стать самозанятым и получать выплаты</summary>'+h+'</details>';
}
function payeeForm(y){
  return '<label class="fld"><span>Твои фамилия, имя и отчество</span><input id="y-fio" maxlength="120" autocomplete="name" value="'+esc(y&&y.fio||"")+'"><small>Как в паспорте. Выплаты получает сам партнёр.</small></label>'+
  '<label class="fld"><span>Твой ИНН</span><input id="y-inn" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="12 цифр"></label>'+
  '<fieldset class="ch2" id="y-status"><legend>Твой статус</legend><label><input type="radio" name="ystatus" value="npd"'+(y&&y.status==="npd"?" checked":"")+'> Самозанятый</label><label><input type="radio" name="ystatus" value="ip"'+(y&&y.status==="ip"?" checked":"")+'> Индивидуальный предприниматель</label></fieldset>'+
  (MAN?'<label class="fld"><span>Номер счёта</span><input id="y-acc" inputmode="numeric" maxlength="26" autocomplete="off" placeholder="20 цифр"><small>Это номер счёта, а не карты. Он есть в приложении банка, в разделе «Реквизиты счёта».</small></label><label class="fld"><span>БИК банка</span><input id="y-bik" inputmode="numeric" maxlength="11" autocomplete="off" placeholder="9 цифр"><small>Стоит там же, рядом с номером счёта.</small></label>':'<div class="fld"><span>Твоя карта</span><div id="yk-card"></div><small id="y-card">Номер карты вводится в защищённую форму ЮKassa. Мы его не видим и не храним.</small></div>')+
  '<label class="agr"><input type="checkbox" id="y-agree"> Это мои реквизиты, и я принимаю <a href="usloviya/" target="_blank" rel="noopener">условия партнёрской программы</a>.</label>'+
  '<button class="btn" type="button" id="y-save">Сохранить реквизиты</button><p class="err" id="y-err" role="status"></p>';
}
function payeeWidget(agent){
  if(!agent||!$("yk-card")||$("yk-card").getAttribute("data-on"))return;
  $("yk-card").setAttribute("data-on","1");
  function go(){
    try{
      var w=new window.PayoutsData({type:"payout",account_id:String(agent),
        success_callback:function(d){d=d||{};CARD.token=d.payout_token||d.synonim||d.token||"";CARD.mask=(d.first6?String(d.first6).slice(0,4)+" ":"")+"•••• "+(d.last4||"");$("y-card").textContent=CARD.token?"Карта "+CARD.mask+" добавлена. Нажми «Сохранить реквизиты».":"Карта не добавлена, попробуй ещё раз."},
        error_callback:function(){$("y-card").textContent="Форма карты не загрузилась. Обнови страницу или напиши в поддержку."}});
      w.render("yk-card");
    }catch(e){$("y-card").textContent="Форма карты не загрузилась. Обнови страницу или напиши в поддержку."}
  }
  if(window.PayoutsData)return go();
  var s=document.createElement("script");s.src="https://yookassa.ru/payouts-data/3.1.0/widget.js";s.onload=go;s.onerror=function(){$("y-card").textContent="Форма карты не загрузилась. Проверь интернет и обнови страницу."};document.head.appendChild(s);
}
function botBind(j){
  var sv=$("bt-save");if(!sv)return;
  function call(body,done){fetch("/pay/partner/bot?code="+encodeURIComponent(code),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}).then(function(r){return r.json()}).then(done).catch(function(){$("bt-err").textContent="Нет связи с сервером."})}
  sv.addEventListener("click",function(){$("bt-err").textContent="Сохраняю…";call({url:$("bt-url").value},function(x){if(x&&x.ok)enter(code,true);else $("bt-err").textContent=(x&&x.error)||"Не получилось."})});
  var ts=$("bt-test");if(ts)ts.addEventListener("click",function(){$("bt-err").textContent="Проверяю…";call({action:"test"},function(x){$("bt-err").textContent=x&&x.ok?"Связь есть: бот получил проверочное сообщение.":((x&&x.error)||"Не получилось.")})});
  var cp=$("bt-cp");if(cp)cp.addEventListener("click",function(){copy($("bt-data").textContent,this)});
}
function payeeBind(j){
  var ed=$("y-edit");if(ed)ed.addEventListener("click",function(){$("y-form").hidden=false;ed.hidden=true;payeeWidget(j.payoutAgent)});
  if($("y-form")&&!$("y-form").hidden)payeeWidget(j.payoutAgent);
  var sv=$("y-save");if(!sv)return;
  sv.addEventListener("click",function(){
    var e=$("y-err");e.textContent="Сохраняю…";sv.disabled=true;
    var body={fio:$("y-fio").value,inn:$("y-inn").value,status:radio("ystatus"),agree:$("y-agree").checked,token:CARD.token,mask:CARD.mask,acc:$("y-acc")?$("y-acc").value:"",bik:$("y-bik")?$("y-bik").value:""};
    body.t=j.pd&&j.pd.ticket;body.key=KEY;delete body.token;delete body.mask;
    pdPost("/payee.php",body).then(function(x){
      sv.disabled=false;if(x&&x.ok){e.textContent="";enter(code,true)}else e.textContent=(x&&x.error)||"Не получилось. Попробуй ещё раз.";
    }).catch(function(){sv.disabled=false;e.textContent="Нет связи с сервером."});
  });
}

/* ---------- кабинет ---------- */
function enter(c,silent,fresh){
  c=String(c||"").trim().toUpperCase();if(!c)return;
  $("l-err").textContent=silent?"":"Проверяю код…";
  fetch("/pay/partner/me?code="+encodeURIComponent(c),{cache:"no-store"}).then(function(r){
    if(r.status===403){var x=new Error("code");x.code=1;throw x}return r.json();
  }).then(pdLoad).then(function(j){
    code=c;put(CK,c);
    var u=new URL(location.href);if(u.searchParams.has("code")){u.searchParams.delete("code");history.replaceState(null,"",u.pathname+u.search)}
    $("l-err").textContent="";render(j,fresh);
  }).catch(function(x){
    if(x&&x.code){del(CK);show("lg");$("l-err").textContent=silent?"":"Код не подошёл. Проверь письмо: код начинается с PR-.";return}
    show("lg");$("l-err").textContent="Нет связи с сервером. Проверь интернет и попробуй ещё раз.";
  });
}
var ST={hold:"ждёт выплаты на 15-й день",ready:"к выплате",requested:"выплачивается",paid:"выплачено",refunded:"деньги возвращены, не начисляется"};
/* ---------- чек самозанятого за выплату ---------- */
function chkCell(p){return p.status!=="paid"||!p.chk?"—":p.chk==="ok"?"принят":p.chk==="look"?"на проверке":"нужен"}
function chkForm(j){
  var w=j.payouts.filter(function(p){return p.status==="paid"&&p.chk==="wait"}).sort(function(a,b){return a.paid_at-b.paid_at});
  if(!w.length)return"";
  return'<div class="note" style="color:var(--tx);margin-top:20px"><p><b>Добавь чек за выплату</b></p><p>Выбей чек в приложении «Мой налог» на точную сумму, открой его, нажми «Поделиться» и скопируй ссылку. Вставь её сюда.</p>'+
    (w.length>1?'<label class="fld"><span>За какую выплату чек</span><select id="c-po">'+w.map(function(p){return'<option value="'+esc(p.id)+'">'+dt(p.paid_at)+", "+(p.amount||0).toLocaleString("ru-RU")+' ₽</option>'}).join("")+'</select></label>':'<p>Выплата '+dt(w[0].paid_at)+', сумма <b>'+(w[0].amount||0).toLocaleString("ru-RU")+' ₽</b>.</p><input type="hidden" id="c-po" value="'+esc(w[0].id)+'">')+
    '<label class="fld"><span>Ссылка на чек</span><input id="c-url" inputmode="url" autocomplete="off" maxlength="300" placeholder="https://lknpd.nalog.ru/api/v1/receipt/…"></label><p><button class="btn" type="button" id="c-go">Отправить чек</button></p><p class="err" id="c-err" role="status"></p></div>';
}
function chkBind(j){
  var g=$("c-go");if(!g)return;
  function bad(t){g.disabled=false;$("c-err").textContent=t}
  g.addEventListener("click",function(){
    var u=$("c-url").value.trim();if(!u)return bad("Вставь ссылку на чек.");
    g.disabled=true;$("c-err").textContent="Проверяем чек в налоговой…";
    pdPost("/check.php",{t:j.pd.ticket,po:$("c-po").value,url:u}).then(function(x){
      if(!x||!x.ok)return bad((x&&x.error)||"Не получилось. Попробуй позже.");
      return fetch("/pay/partner/check?code="+encodeURIComponent(code),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({receipt:x.receipt})}).then(function(r){return r.json()}).then(function(y){
        if(!y||!y.ok)return bad((y&&y.error)||"Не получилось. Попробуй позже.");enter(code,true)});
    }).catch(function(){bad("Нет связи с сервером. Проверь интернет и попробуй ещё раз.")});
  });
}
function render(j,fresh){
  var f=j.funnel,b=j.balance,h="";
  $("pc").textContent="партнёр "+j.partner.code;
  h+='<div class="hd"><div class="w"><span class="l">Партнёрский кабинет</span><h1>'+(fresh?"Готово, ":"")+esc(j.partner.name)+'</h1>';
  if(fresh)h+='<p>Теперь ты партнёр. Мы отправили на '+esc(j.partner.email)+' письмо со ссылкой для входа и кодом. Сохрани это письмо.</p>';
  if(j.pdErr)h+='<p class="note" style="color:var(--tx)"><b>Не загрузились личные данные</b> (имя, данные для маркировки, реквизиты). Ничего не заполняй заново: обнови страницу через минуту.</p>';
  if(j.saleOpen===false)h+='<p class="note" style="color:var(--tx)">Продукт пока не продаётся. Продажи откроются, когда мы начнём выкладывать свои ролики. Ссылка уже закреплена за тобой, и переходы по ней считаются с первого дня.</p>';
  var blk=j.link?(j.adLine+"\n"+j.link):"";
  if(blk){h+='<div class="lnk"><code id="lk" style="white-space:pre-wrap">'+esc(blk)+'</code><button class="cp" type="button" id="b-cp">Скопировать</button></div>';
    h+='<p class="sm">Это готовая ссылка с пометкой о рекламе, как требует закон. Копируй блок целиком и ставь в шапку профиля и в сообщения бота.</p>';if(window.ordEditHtml)h+=ordEditHtml(j)}
  else if(window.ordHtml)h+=ordHtml(j);
  else h+='<p class="note" style="color:var(--tx)"><b>Ссылка готовится.</b> Твой личный код уже закреплён за тобой навсегда. Сейчас мы регистрируем ссылку у оператора рекламных данных, как требует закон. Обычно это занимает до суток. Когда всё будет готово, здесь появится блок «ссылка и пометка о рекламе» с кнопкой «Скопировать». До этого ничего не публикуй.</p>';
  if(window.ordViewsHtml)h+=ordViewsHtml(j);
  h+='</div></div>';
  h+='<div class="sec"><div class="w"><h2>Переходы и оплаты</h2><p>Здесь цифры за всё время и за последние 30 дней.</p><div class="fn">';
  h+='<div><b>'+f.click.total+'</b><span>перешли по ссылке</span><em>30 дней: '+f.click.d30+'</em></div>';
  h+='<div><b>'+f.pay_open.total+'</b><span>открыли страницу оплаты</span><em>30 дней: '+f.pay_open.d30+'</em></div>';
  h+='<div><b>'+b.count+'</b><span>оплатили</span></div>';
  h+='<div><b>'+rub(b.hold+b.ready+b.requested+b.paid)+'</b><span>начислено всего</span></div></div>';
  h+='<h2 class="mt">Деньги</h2><div class="bl"><div><b>'+rub(b.hold)+'</b><span>ждёт выплаты на 15-й день</span></div><div class="r"><b>'+rub(b.ready)+'</b><span>к выплате</span></div><div><b>'+rub(b.requested)+'</b><span>выплачивается</span></div><div><b>'+rub(b.paid)+'</b><span>выплачено</span></div></div>';
  h+='<div class="pay"><p class="empty">'+(j.payoutMode==="manual"?'Мы переводим деньги в течение 3 рабочих дней, начиная с 15-го дня после оплаты. Минимальной суммы нет.':'На 15-й день после оплаты выплата уходит автоматически. Минимальной суммы нет: каждая продажа выплачивается отдельно.')+(b.ready>0&&!(j.payee&&j.payee.cardOk)?' Сейчас к выплате '+rub(b.ready)+': чтобы получить их, добавь ниже реквизиты.':'')+'</p></div>';
  h+=payeeHtml(j);
  h+='<h2 class="mt">Продажи</h2>';
  if(!j.sales.length)h+='<p class="empty">Пока продаж нет. Здесь появится каждая оплата по твоей ссылке.</p>';
  else{h+='<div class="tbl"><table><thead><tr><th>Дата</th><th>Покупатель</th><th>Оплата</th><th>Тебе</th><th>Статус</th></tr></thead><tbody>';
    j.sales.forEach(function(s){h+='<tr><td data-l="Дата">'+dt(s.paid_at)+'</td><td data-l="Покупатель">'+esc(s.buyer)+'</td><td data-l="Оплата">'+rub(s.amount)+'</td><td data-l="Тебе">'+rub(s.commission)+'</td><td data-l="Статус" class="s-'+esc(s.status)+'">'+esc(ST[s.status]||s.status)+(s.ready_at?' до '+dt(s.ready_at):"")+'</td></tr>'});
    h+='</tbody></table></div>'}
  if(j.payouts.length){h+='<h2 class="mt">Выплаты</h2><div class="tbl"><table><thead><tr><th>Заявка</th><th>Сумма</th><th>Статус</th><th>Чек</th></tr></thead><tbody>';
    j.payouts.forEach(function(p){h+='<tr><td data-l="Заявка">'+esc(p.id)+' от '+dt(p.requested_at)+'</td><td data-l="Сумма">'+rub(p.amount)+'</td><td data-l="Статус">'+(p.status==="paid"?"выплачено "+dt(p.paid_at):"оформляется")+'</td><td data-l="Чек">'+chkCell(p)+'</td></tr>'});
    h+='</tbody></table></div>'+chkForm(j)}
  h+='<h2 class="mt">Главное</h2><ul class="rules"><li>В конце ролика или поста говори, куда нажать: «ссылка в шапке профиля». Или попроси зрителей написать кодовое слово, и бот пришлёт им ссылку.</li><li>Ссылку бери только отсюда, кнопкой «Скопировать»: пометку о рекламе мы уже оформили. Не меняй в ней ни одного знака, иначе продажа не засчитается.</li><li>Тебе начисляется ровно половина цены продукта: с «Миллиона без своего продукта» за 9 990 ₽ — 4 995 ₽. Комиссии платёжных систем и наши налоги мы платим из своей половины, из твоей ничего не вычитается.</li><li>Не обещай людям доход, суммы и сроки.</li><li>Ссылка твоя навсегда. Человека, который перешёл по ней, сайт помнит 400 дней: если он купит через месяц, продажа всё равно засчитается тебе. Если до покупки он перейдёт по ссылке другого партнёра, продажа достанется тому, чья ссылка была последней.</li><li>Приводить людей по твоей ссылке может и целая команда: как делить доход, вы решаете сами.</li></ul>';
  h+='<p class="sm" style="margin-top:28px">Если появился вопрос, напиши в круглосуточный <a href="https://t.me/ervyedengi_support_bot">бот поддержки в Telegram</a>.</p></div></div>';
  $("cab").innerHTML=h;show("cab");
  payeeBind(j);botBind(j);chkBind(j);if(window.ordBind)ordBind(j,code,function(){enter(code,true)});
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
