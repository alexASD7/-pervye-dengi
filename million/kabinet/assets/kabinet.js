(function(){
"use strict";
var K=window.MKARTA||{levels:[],releases:[]},P="million",CK="mb-code",API="/pay/";
var ALL=[],BY={},code=null,S=null,timer=null;
K.levels.forEach(function(lv){lv.m.forEach(function(m){m.lv=lv;ALL.push(m);BY[m.id]=m})});
/* порядок прохождения: как в релизах карты, остальные миссии — после, по номерам */
/* порядок прохождения — строго по списку уровней */
var ORD=ALL.slice();
var READY=ORD.filter(function(m){return m.k});
function $(i){return document.getElementById(i)}
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function del(k){try{localStorage.removeItem(k)}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function q(p){return API+p+(p.indexOf("?")<0?"?":"&")+"p="+P+"&code="+encodeURIComponent(code)}
function blank(){return{done:[],fields:{r:{},ok:{},last:""},updated:0}}
function norm(s){var b=blank();if(!s||typeof s!=="object")return b;b.done=Array.isArray(s.done)?s.done.filter(function(x){return BY[x]}):[];var f=s.fields||{};b.fields.r=f.r||{};b.fields.ok=f.ok||{};b.fields.last=f.last||"";b.updated=+s.updated||0;return b}
function isDone(id){return S.done.indexOf(id)>=0}
function skey(){return"mb-state:"+code}

/* ---------- вход ---------- */
function show(id){["in","hq","ms"].forEach(function(x){$(x).hidden=(x!==id)});$("out").hidden=(id==="in");window.scrollTo(0,0)}
function fail(t){show("in");$("err").textContent=t||""}
function enter(c,silent){
  c=String(c||"").trim().toUpperCase();if(!c)return;
  $("err").textContent=silent?"":"Проверяю код…";
  fetch(API+"verify?p="+P+"&code="+encodeURIComponent(c),{cache:"no-store"}).then(function(r){return r.json()}).then(function(j){
    if(!j||!j.valid){del(CK);fail(silent?"":"Код не подошёл. Проверь его в письме: он начинается с MB-.");return}
    code=c;put(CK,c);
    var u=new URL(location.href);if(u.searchParams.has("code")){u.searchParams.delete("code");history.replaceState(null,"",u.pathname+u.search+u.hash)}
    $("err").textContent="";
    S=norm(JSON.parse(get(skey())||"null"));
    route();
    fetch(q("progress"),{cache:"no-store"}).then(function(r){return r.json()}).then(function(j){
      var sv=j&&j.state?norm(j.state):null;
      if(sv&&sv.updated>S.updated){S=sv;put(skey(),JSON.stringify(S));route()}
      else if(S.updated&&(!sv||S.updated>sv.updated))push();
    }).catch(function(){});
  }).catch(function(){fail("Нет связи с сервером. Проверь интернет и попробуй ещё раз.")});
}
function save(){S.updated=Date.now();put(skey(),JSON.stringify(S));clearTimeout(timer);timer=setTimeout(push,1500);top()}
function push(){
  fetch(q("progress"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({done:S.done,fields:S.fields}),keepalive:true})
  .then(function(r){return r.json()}).then(function(j){if(j&&j.saved&&j.updated){S.updated=j.updated;put(skey(),JSON.stringify(S))}}).catch(function(){});
}

/* ---------- общее ---------- */
function top(){
  var n=S?S.done.length:0;$("pc").textContent=S?"выполнено "+n+" из "+ALL.length:"";
  $("pf").style.transform="scaleX("+(ALL.length?n/ALL.length:0)+")";
}
function relMissions(rl){
  var ids=[];rl.levels.forEach(function(l){K.levels.forEach(function(lv){if(lv.id===l)lv.m.forEach(function(m){ids.push(m.id)})})});
  return ids.concat(rl.extra||[]).filter(function(id){return BY[id]});
}
function nextMission(){
  var l=BY[S.fields.last];if(l&&l.k&&!isDone(l.id))return l;
  for(var i=0;i<READY.length;i++)if(!isDone(READY[i].id)&&!READY[i].opt)return READY[i];
  return null;
}
function route(){
  top();var h=location.hash.match(/^#m\/([0-9]+-[0-9]+)$/);
  if(h&&BY[h[1]]&&BY[h[1]].k)mission(BY[h[1]]);else hq();
}

/* ---------- кабинет ---------- */
function hq(){
  var REQ=ALL.filter(function(m){return !m.opt}),n=REQ.filter(function(m){return isDone(m.id)}).length,nm=nextMission(),html="";
  var BADGES=[];K.releases.forEach(function(rl){var ids=relMissions(rl).filter(function(id){return BY[id]&&!BY[id].opt});if(ids.length&&ids.every(isDone))BADGES.push('Этап '+rl.n+' пройден')});if(n===REQ.length)BADGES.push('Программа пройдена');
  html+='<div class="hd"><div class="w"><span class="l">Миллион без своего продукта</span><h1>Кабинет архитектора</h1>';
  html+='<p>Здесь ты становишься мастером трафика — человеком, который умеет приводить покупателей к готовому продукту. Свой продукт для этого создавать не нужно. ИИ-агент пишет ролики и посты, подсказывает, что и куда выкладывать, и сам их публикует — около 80% работы. Ты выбираешь темы и одобряешь готовые ролики. Задание агенту можно написать или сказать голосом. Человек смотрит ролик, переходит по твоей ссылке и покупает продукт, а тебе начисляется половина цены.</p><p>Большинство партнёрских программ платит 5–30% цены. Наш продукт платит 50%: 4 995 ₽ с каждой покупки за 9 990 ₽. Поэтому начинай с него.</p><p>Твоя первая цель — получить первую продажу. Проходи миссии по порядку и в своём темпе. Доход зависит от того, сколько роликов ты выложишь и сколько людей перейдёт по твоей ссылке.</p>';
  html+='<div class="st"><div><b>'+n+' из '+REQ.length+'</b><span>обязательных миссий выполнено</span></div><div><b>'+READY.length+'</b><span>миссий открыто сейчас</span></div><div><b>1</b><span>первая продажа — твоя первая цель</span></div></div>';
  if(BADGES.length)html+='<div class="bdg"><span class="l">Твои отметки</span>'+BADGES.map(function(b){return '<span class="bd">✓ '+esc(b)+'</span>'}).join('')+'</div>';
  if(nm)html+='<div class="cont"><a class="btn" href="#m/'+nm.id+'">'+(S.fields.last===nm.id?"Продолжить":"Начать")+': миссия '+esc(nm.id)+'</a><p>'+esc(nm.t)+'</p></div>';
  else html+='<div class="cont"><p>Все открытые миссии выполнены. Новые появятся здесь, как только будут готовы. Твой прогресс сохранится.</p></div>';
  html+='</div></div>';
  html+='<div class="sec"><div class="w"><h2>Рабочая папка агентства</h2><p>В ней лежат готовые папки, правила для ИИ-агента, навыки (готовые команды для агента), бот, скрипты и запросы. Скачать её нужно в миссии 3-3, там же написано, как её распаковать.</p><a class="btn" href="agentstvo.zip" download>Скачать рабочую папку</a></div></div>';
  html+='<div class="sec"><div class="w"><h2>Четыре этапа</h2><p>Сроков нет. Этап закончен, когда ты выполнил все его миссии.</p><ul class="rel">';
  var nowSet=false;
  K.releases.forEach(function(rl){
    var ids=relMissions(rl).filter(function(id){return BY[id]&&!BY[id].opt}),d=ids.filter(isDone).length,now=!nowSet&&d<ids.length;if(now)nowSet=true;
    html+='<li'+(now?' class="now"':"")+'><span class="l">'+(now?"Сейчас":"Этап "+rl.n)+'</span><h3>'+esc(rl.t)+(ids.length&&d===ids.length?' ✓':'')+'</h3><div class="bar"><i style="transform:scaleX('+(ids.length?d/ids.length:0)+')"></i></div><p>'+d+' из '+ids.length+' миссий'+(rl.note?", "+esc(rl.note):"")+'</p></li>';
  });
  html+='</ul></div></div>';
  html+='<div class="sec"><div class="w"><h2>Уровни и миссии</h2><p>Миссии с пометкой «готовится» откроются здесь сами, как только будут готовы.</p>';
  K.levels.forEach(function(lv){
    var d=lv.m.filter(function(m){return isDone(m.id)}).length,all=d===lv.m.length,open=nm&&nm.lv===lv;
    html+='<details class="lvl'+(all?" all":"")+'"'+(open?" open":"")+'><summary><span class="n">'+lv.id+'</span><div><h3>Уровень '+lv.id+'. '+esc(lv.t)+'</h3><p>'+esc(lv.d)+'</p></div><span class="c">'+d+' / '+lv.m.length+'</span></summary><ul class="ml">';
    var g="";
    lv.m.forEach(function(m){
      if(m.g&&m.g!==g){g=m.g;html+='<li class="g">'+esc(g)+'</li>'}
      var st=isDone(m.id)?'<span class="ch ok">выполнена</span>':(m.k?'<span class="ch go">открыть</span>':'<span class="ch">готовится</span>');
      var inner='<span class="id">'+m.id+'</span><span><b>'+esc(m.t)+'</b>'+(m.opt?' <em class="op">'+esc(m.opt)+'</em>':'')+(m.r?'<small>'+esc(m.r)+'</small>':"")+'</span>'+st;
      html+='<li>'+(m.k?'<a href="#m/'+m.id+'">'+inner+'</a>':'<div class="soon">'+inner+'</div>')+'</li>';
    });
    html+='</ul></details>';
  });
  html+='</div></div><div class="sec"><div class="w"><h2>Словарь</h2><p>Короткие объяснения слов, которые встречаются в программе.</p><details class="slv"><summary>Открыть словарь</summary><dl>'+[
['Мастер трафика','Человек, который умеет приводить покупателей к готовому продукту с помощью роликов и постов.'],
['Трафик','Люди, которые приходят к продукту по твоим роликам и ссылкам.'],
['Партнёрская программа','Договорённость с компанией: ты приводишь покупателей, компания платит тебе часть цены.'],
['Партнёрская ссылка','Твоя личная ссылка на продукт. По ней видно, что покупатель пришёл от тебя.'],
['Пометка о рекламе','Строка рядом со ссылкой: что это реклама и кто продаёт. Она уже есть в готовом блоке из кабинета.'],
['Площадка','Сайт или приложение, где люди смотрят и читают публикации: TikTok, YouTube, Instagram, Telegram и другие.'],
['Контент','Всё, что ты публикуешь: ролики, посты, карусели, статьи.'],
['Контент-агентство','Твои аккаунты, ролики и ИИ-агенты вместе.'],
['ИИ-агент','Программа с искусственным интеллектом на твоём компьютере: сама пишет, собирает ролики и сохраняет файлы. Это Claude Code или Codex.'],
['Рабочая папка','Папка agentstvo на компьютере: в ней все записи агентства, правила для агента, навыки и готовый бот.'],
['Навык','Готовая команда для агента: одно слово запускает целую работу по шагам.'],
['Кодовое слово','Короткое слово, которое человек пишет в комментарии под роликом, чтобы получить обещанное.'],
['Автоответ','Сообщение, которое приходит человеку само, когда он написал кодовое слово.'],
['Бот','Программа в мессенджере, которая сама отвечает и 7 дней присылает полезные сообщения.'],
['Шапка профиля','Верх страницы аккаунта: имя, пара строк о себе и ссылка.'],
['Владелец аккаунтов','Человек, на которого оформлены аккаунты и подписки: ты сам или кто-то из твоей семьи.'],
['Срок возврата','14 дней после покупки, когда покупатель может вернуть деньги. Потом выплата приходит тебе автоматически.'],
['Доход на 1000 просмотров','Сколько денег приносит каждая тысяча просмотров твоих роликов. По этой цифре видно, что работает лучше.']
].map(function(x){return '<dt>'+x[0]+'</dt><dd>'+x[1]+'</dd>'}).join('')+'</dl></details></div></div><div class="sec"><div class="w"><h2>Партнёрская программа</h2><p>Стать партнёром можно бесплатно. В партнёрском кабинете лежит твоя готовая ссылка с пометкой о рекламе. Там же видно, сколько людей перешло по ссылке, сколько купило и сколько денег тебе начислено. Выплата приходит автоматически через 14 дней после покупки, если покупатель не вернул деньги. Как открыть партнёрский кабинет, написано в миссии 1-1.</p><a class="btn" href="/million/partner/">Стать партнёром</a></div></div>';
  html+='<div class="foot"><div class="w"><p>Если появился вопрос по миссии или доступу, напиши в круглосуточный <a href="https://t.me/ervyedengi_support_bot" target="_blank" rel="noopener">бот поддержки в Telegram</a>.</p><p>Подпишись на наш <a href="https://t.me/alexryzzo" target="_blank" rel="noopener">канал в Telegram</a>: там много полезного и интересного — приёмы для роликов, работа с ИИ-агентами, разборы и новости программы.</p></div></div>';
  $("hq").innerHTML=html;show("hq");document.title="Кабинет архитектора — Миллион без своего продукта";
}

/* ---------- миссия ---------- */
function mission(m){
  var i=READY.indexOf(m),pv=READY[i-1],nx=READY[i+1];
  var html='<div class="mh"><div class="w"><a class="bk" href="#">← В кабинет</a><span class="l">Уровень '+m.lv.id+'. '+esc(m.lv.t)+' · миссия '+m.id+'</span><h1>'+esc(m.t)+'</h1></div></div>';
  html+='<div class="mz"><div class="w"><div id="zb"><div class="ldr">Загружаю миссию…</div></div>';
  var ag=READY.indexOf(BY['3-2']),ran=ag>=0&&i<ag;
  html+='<div class="hlp"><h2>Что-то непонятно?</h2><p><b>Спроси бота поддержки.</b> Круглосуточный <a href="https://t.me/ervyedengi_support_bot" target="_blank" rel="noopener">бот поддержки в Telegram</a> отвечает на любые вопросы по программе.</p>'+(ran?'<p><b>Спроси ИИ.</b> Сделай скриншот непонятного места, вставь его в любой чат с ИИ и напиши: «Объясни это простыми словами». Когда в миссии 3-2 ты установишь ИИ-агента, сможешь проходить программу вместе с ним.</p>':'<p><b>Спроси своего ИИ-агента.</b> Сделай скриншот непонятного места, вставь его в Claude Code или Codex (Ctrl+V) и напиши: «Объясни это простыми словами и покажи на моём примере». Можно проходить программу вместе с агентом: вставь ему текст или скриншот миссии и попроси провести тебя по шагам. Так ты быстрее разберёшься и в программе, и в самом агенте.</p>')+'</div>';
  html+='<div class="fin" id="fin" hidden><h2>Миссия выполнена?</h2><p>Поставь миссии оценку от 1 до 5: насколько она была понятной и полезной. По этим оценкам мы улучшаем миссии.</p><div class="rt" id="rt">';
  for(var r=1;r<=5;r++)html+='<button type="button" data-r="'+r+'" aria-label="Оценка '+r+'">'+r+'</button>';
  html+='</div><button class="dn" type="button" id="dn"></button></div>';
  html+='<div class="nav">'+(pv?'<a href="#m/'+pv.id+'"><span>← Предыдущая</span><b>'+esc(pv.t)+'</b></a>':'<a href="#"><span>←</span><b>В кабинет</b></a>')+(nx?'<a class="nx" href="#m/'+nx.id+'"><span>Следующая →</span><b>'+esc(nx.t)+'</b></a>':'<a class="nx" href="#"><span>→</span><b>В кабинет</b></a>')+'</div></div></div>';
  $("ms").innerHTML=html;show("ms");document.title=m.t+" — Кабинет архитектора";
  S.fields.last=m.id;save();
  load(m,0);
}
function load(m,tries){
  /* перед первым открытием миссий — подтверждение: после открытия возврат невозможен (решение владельца 01.12) */
  if(!(S.fields&&S.fields.openOk)&&get("mb-open-ok")!==code){
    $("zb").innerHTML='<div class="opn"><h2>Перед тем как открыть программу</h2><p>Внутри 10 уровней и 98 миссий: от первой цели до первой продажи и роста. В каждой миссии — понятные шаги, готовые запросы к ИИ-агенту и проверка «Готово, если».</p><p><b>Вернуть деньги можно в течение 14 дней после оплаты, пока ты не открыл ни одной миссии.</b> Как только откроешь первую миссию, все материалы уже у тебя, и возврат станет невозможен. Если хочешь ещё подумать, описание программы и первую миссию можно посмотреть на <a href="/million/">странице программы</a>.</p><label class="agr"><input type="checkbox" id="opc"> Понимаю: после открытия миссий деньги вернуть нельзя.</label><p><button class="btn" type="button" id="opb" disabled>Открыть программу</button></p></div>';
    $("opc").addEventListener("change",function(){$("opb").disabled=!this.checked});
    $("opb").addEventListener("click",function(){S.fields.openOk=String(Date.now());put("mb-open-ok",code);save();load(m,0)});
    return;
  }
  fetch(q("million-content")+"&m="+encodeURIComponent(m.id),{cache:"no-store"}).then(function(r){
    if(r.status===403){var e=new Error("code");e.code=1;throw e}
    if(!r.ok)throw new Error("net");return r.text();
  }).then(function(t){
    if(location.hash!=="#m/"+m.id)return;
    $("zb").innerHTML=t;enhance(m);
  }).catch(function(e){
    if(e&&e.code){del(CK);fail("Этот код больше не открывает кабинет. Посмотри код в письме ещё раз или напиши в поддержку.");return}
    if(tries<2){setTimeout(function(){load(m,tries+1)},900);return}
    $("zb").innerHTML='<div class="ldr">Миссия не загрузилась. Проверь интернет.<br><br><button class="b2" type="button" id="re">Загрузить ещё раз</button></div>';
    $("re").addEventListener("click",function(){load(m,0)});
  });
}
function copy(t,b){
  function ok(){b.textContent="Скопировано";b.classList.add("on");setTimeout(function(){b.textContent="Скопировать";b.classList.remove("on")},1800)}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,function(){fb()})}else fb();
  function fb(){var a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();try{document.execCommand("copy");ok()}catch(e){}document.body.removeChild(a)}
}
function enhance(m){
  [].forEach.call(document.querySelectorAll("#zb .zp"),function(z){
    var pre=z.querySelector("pre"),hd=z.querySelector(".zpn");if(!pre||!hd)return;
    var b=document.createElement("button");b.type="button";b.className="cp";b.textContent="Скопировать";
    b.addEventListener("click",function(){copy(pre.textContent,b)});hd.appendChild(b);
  });
  [].forEach.call(document.querySelectorAll("#zb .ztab table"),function(t){
    var hs=[].map.call(t.querySelectorAll("thead th"),function(h){return h.textContent});
    [].forEach.call(t.querySelectorAll("tbody tr"),function(tr){[].forEach.call(tr.children,function(td,i){if(hs[i])td.setAttribute("data-l",hs[i])})});
  });
  var ok=S.fields.ok[m.id]||[];
  [].forEach.call(document.querySelectorAll("#zb .zok li"),function(li,i){
    var lb=document.createElement("label"),cb=document.createElement("input"),sp=document.createElement("span");
    cb.type="checkbox";cb.checked=ok.indexOf(i)>=0;sp.innerHTML=li.innerHTML;li.innerHTML="";lb.appendChild(cb);lb.appendChild(sp);li.appendChild(lb);
    cb.addEventListener("change",function(){var a=(S.fields.ok[m.id]||[]).filter(function(x){return x!==i});if(cb.checked)a.push(i);S.fields.ok[m.id]=a;save()});
  });
  $("fin").hidden=false;
  var rt=$("rt");
  function paintR(){[].forEach.call(rt.children,function(b){b.classList.toggle("on",+b.getAttribute("data-r")===+S.fields.r[m.id])})}
  rt.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;S.fields.r[m.id]=+b.getAttribute("data-r");paintR();save()});
  paintR();
  var dn=$("dn");
  function paintD(){var d=isDone(m.id);dn.classList.toggle("on",d);dn.textContent=d?"✓ Миссия выполнена":"Отметить миссию выполненной"}
  dn.addEventListener("click",function(){if(isDone(m.id))S.done=S.done.filter(function(x){return x!==m.id});else S.done.push(m.id);paintD();save()});
  paintD();
}

/* ---------- старт ---------- */
window.addEventListener("hashchange",function(){if(code&&S)route()});
document.addEventListener("DOMContentLoaded",function(){
  $("go").addEventListener("click",function(){enter($("code").value,false)});
  $("code").addEventListener("keydown",function(e){if(e.key==="Enter")enter($("code").value,false)});
  $("out").addEventListener("click",function(){del(CK);code=null;S=null;top();history.replaceState(null,"",location.pathname);show("in")});
  var u=new URL(location.href),c=u.searchParams.get("code");
  if(c)enter(c,false);else if(get(CK))enter(get(CK),true);
});
})();
