// От сурови RSS потоци до събития: четене, място, тема, обединяване на повторенията, важност.
// Без зависимости от страницата, за да може по-късно да работи и на сървър.
globalThis.PIPELINE=(()=>{
const DAY=864e5;

/* ---------- Четене на RSS ---------- */
const ENT={amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",laquo:"«",raquo:"»",bdquo:"„",ldquo:"“",rdquo:"”",lsquo:"‘",rsquo:"’",ndash:"–",mdash:"—",hellip:"…",euro:"€",deg:"°"};
const chr=n=>{try{return String.fromCodePoint(n)}catch{return""}};
const ent=s=>s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi,(m,c)=>c[0]==="#"?chr(/x/i.test(c[1])?parseInt(c.slice(2),16):+c.slice(1)):ENT[c.toLowerCase()]??m);
const plain=s=>ent(ent(s.replace(/<!\[CDATA\[|\]\]>/g,"")).replace(/<[^>]*>/g," ")).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
const tag=(x,n)=>x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`,"i"))?.[1]??"";
function shorten(s,max=190){if(s.length<=max)return s;const c=s.slice(0,max);return c.slice(0,Math.max(c.lastIndexOf(" "),max-30)).replace(/[\s,;:–.-]+$/,"")+"…"}
const SKIP=/най-важните новини|важните новини през|спортни новини \(|latest news bulletin|while you were sleeping|news summary|today in history|хороскоп|horoscope|на днешния ден|рецепта|зоди[яи]|имен(?:ник|ата, които празнуват)|crossword|кой празнува/i;
function parse(xml,feed,now){
  return[...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].map(([x])=>{
    const url=plain(tag(x,"link")||tag(x,"guid")),when=Date.parse(plain(tag(x,"pubDate")||tag(x,"dc:date")));
    const title=plain(tag(x,"title")).replace(/\s*\((видео|снимк[аи]|галерия|обзор|video|photos?)[^)]*\)/gi,"").trim();
    let text=plain(tag(x,"description"));if(text.toLowerCase().startsWith(title.toLowerCase()))text=text.slice(title.length).replace(/^[\s.:–-]+/,"");
    return{feed,url,title,text:text.slice(0,600),time:Math.min(when,now),topic:[...x.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/g)].map(m=>plain(m[1])).join(" / ")};
  }).filter(a=>a.title.length>12&&/^https?:\/\//.test(a.url)&&now-a.time<DAY&&!SKIP.test(a.title));
}

/* ---------- Държави: код, български корени | английски корени ---------- */
const COUNTRIES=`UA украин|ukrain
RU руси(?:я|и),руск,руснац,руснак,кремъл|russia,kremlin
US сащ,съединените щати,американск,американц,тръмп,белия дом,пентагон,тексас,калифорни,флорида,аляска|u\\.s\\.?,us(?![a-z]),united states,american,trump,white house,pentagon,texas,california,florida,alaska
GB великобритан,британ,англи,шотланд|britain,british,uk(?![a-z]),england,scotland,united kingdom
DE герман|german
FR франци,френск,макрон|france,french,macron
IT итали|italy,italian
ES испан|spain,spanish
PT португал|portug
GR гърци,гръцк|greece,greek
TR турци,турск,ердоган|turkey,turkish,türkiye,turkiye,erdogan
RS сърби,сръбск,вучич|serbia,vucic
RO румън|romania
MK македони|macedonia
AL албан|albania
XK косов|kosovo
BA босн|bosnia
HR хърват|croatia
SI словени|slovenia
ME черна гора,черногор|montenegr
HU унгар,орбан|hungar
AT австри|austria
CH швейцар|switzerland,swiss
PL полша,полск|poland,polish
CZ чехи,чешк|czech
SK словаш,словак|slovak
NL нидерланд,холанд|netherlands,dutch
BE белги|belgium,belgian
DK дания,датск|denmark,danish
SE швеци,шведск|sweden,swedish
NO норвег,норвеж|norway,norwegian
FI финланд,финск|finland,finnish
IS исланд|iceland
IE ирланд|ireland,irish
LV латви|latvia
LT литв,литов|lithuania
EE естон|estonia
MD молдов|moldova
BY беларус|belarus
GE грузия,грузинск|tbilisi
AM армения,арменск|armenia
AZ азербайдж|azerbai
CY кипър|cyprus,cypriot
MT малта|malta(?![a-z])
IL израел|israel
PS палестин,газа(?![а-я]),западния бряг|palestin,gaza,west bank
LB ливан|lebanon,lebanese
SY сирия,сирийск|syria
IR иран|iran
IQ ирак|iraq
SA саудитск|saudi
YE йемен|yemen
QA катар|qatar
AE емират,дубай|emirates,uae(?![a-z]),dubai
KW кувейт|kuwait
JO йордания|jordanian
OM оман(?![а-я])|oman(?![a-z])
EG египет,египетск|egypt
LY либия,либийск|libya
TN тунис|tunisia
DZ алжир|algeria
MA мароко,марокан|morocc
SS южен судан|south sudan
SD судан|sudan
ET етиоп|ethiopia
SO сомали|somali
KE кения,кенийск|kenya
UG уганд|uganda
RW руанд|rwanda
CD др конго,дрк(?![а-я]),конго|drc(?![a-z]),congo
NG нигерия,нигерийск|nigeria
GH гана(?![а-я])|ghana
SN сенегал|senegal
ML мали(?![а-я])|mali(?![a-z])
CM камерун|cameroon
ZA южна африка,юар|south africa
ZW зимбабв|zimbabw
MZ мозамби|mozambi
IN индия,индийск|india(?![a-z]),indian(?![a-z])
PK пакистан|pakistan
AF афганистан,афганск,талибан|afghan,taliban
BD бангладеш|bangladesh
LK шри ланка|sri lanka
NP непал|nepal
CN китай|china,chinese
TW тайван|taiwan
HK хонконг|hong kong
JP япони,японск|japan
KP северна коре,северноко|north korea,n\\. korea,kim jong
KR южна коре,южноко|south korea,s\\. korea
MN монголи|mongolia
VN виетнам|vietnam
TH тайланд|thailand,thai(?![a-z])
MM мианма|myanmar
KH камбодж|cambodia
MY малайзи|malaysia
SG сингапур|singapore
ID индонези|indonesia
PH филипин|philippin
AU австрали,тасмани|australia,tasmania
NZ нова зеланди,новозеланд|new zealand
KZ казахстан|kazakh
UZ узбекистан|uzbek
CA канада,канадск|canad
MX мексик|mexic
CU куба(?![а-я]),кубинск|cuba
HT хаити|haiti
VE венецуел|venezuela
CO колумби|colombia
PE перу(?![а-я]),перуанск|peru(?![a-z]),peruvian
BR бразил|brazil
AR аржентин|argentin
CL чили(?![а-я]),чилийск|chile
BO боливи|bolivia
EC еквадор|ecuador
UY уругва|uruguay
VA ватикан,папата,папа лъв|vatican,pope(?![a-z])
BG българ|bulgari`.split("\n").map(l=>{const[b,e]=l.slice(3).split("|");return[l.slice(0,2),new RegExp(`(?<![\\p{L}])(?:${(b+","+e).split(",").join("|")})`,"giu")]});
function countriesIn(s){
  const f=[];for(const[cc,re]of COUNTRIES){re.lastIndex=0;const m=re.exec(s);if(m)f.push({cc,at:m.index})}
  if(f.some(x=>x.cc==="SS"))return f.filter(x=>x.cc!=="SD").sort((a,b)=>a.at-b.at);
  return f.sort((a,b)=>a.at-b.at);
}

/* ---------- Места ---------- */
const low=s=>s.toLowerCase();
let BGP,CITY,OBL,TOWNS,MID,CAP;
// „Видинската катедрала“, „Плевенско село“: прилагателното подсказва областта
const ADJ=Object.entries({"Видин":"видинск","Враца":"врачанск","Монтана":"монтанск","Плевен":"плевенск","Ловеч":"ловешк","Габрово":"габровск","Велико Търново":"великотърновск","Русе":"русенск","Разград":"разградск","Силистра":"силистренск","Добрич":"добричк","Варна":"варненск","Шумен":"шуменск","Търговище":"търговищк","Бургас":"бургаск","Сливен":"сливенск","Ямбол":"ямболск","Стара Загора":"старозагорск","Хасково":"хасковск","Кърджали":"кърджалийск","Смолян":"смолянск","Пловдив":"пловдивск","Пазарджик":"пазарджишк","Благоевград":"благоевградск","Кюстендил":"кюстендилск","Перник":"пернишк","София":"столичн|софийск"}).map(([bg,r])=>[bg,new RegExp(`(?<!\\p{L})(?:${r})`,"iu")]);
function loadPlaces(P){
  BGP=new Map();CITY=new Map();OBL=[];TOWNS=[];MID=P.mid;
  const add=(m,k,v)=>{k=low(k);m.has(k)?m.get(k).push(v):m.set(k,[v])};
  for(const l of P.bg.trim().split("\n")){const[bg,en,x,y,t,pop]=l.split("|"),p={bg,en,at:[+x,+y],t,pop:+pop,cc:"BG"};
    if(t==="o"){OBL.push(p);continue}
    add(BGP,bg,p);if(t==="c"){add(BGP,en,p);TOWNS.push({...p,stem:low(bg).slice(0,Math.max(5,bg.length-2))})}}
  for(const l of P.cities.trim().split("\n")){const[en,bg,x,y,cc,pop,cap]=l.split("|"),p={en:en.split(",")[0],at:[+x,+y],pop:+pop,cap:!!cap,cc,t:"c"};
    for(const n of en.split(","))add(CITY,n,p);for(const n of bg.split(",").filter(Boolean))add(CITY,n,{...p,bg:n})}
  // Новина само за област отива при областния град, а не в средата на областта
  for(const o of OBL){o.bg=o.bg.replace("Тарново","Търново").replace(/-Град$/,"");const c=(BGP.get(low(o.bg))||[]).filter(p=>p.t==="c").sort((a,b)=>b.pop-a.pop)[0];if(c){o.at=c.at;o.en=c.en}}
  OBL=OBL.filter((o,i)=>OBL.findIndex(x=>x.bg===o.bg)===i);
  for(const[k,v]of CITY)v.sort((a,b)=>(b.cap-a.cap)||b.pop-a.pop);
  const alias=(names,p)=>names.forEach(n=>CITY.set(low(n),[{...p,fixed:true}]));
  alias(["Цариброд"],{en:"Dimitrovgrad (Serbia)",bg:"Цариброд",at:[22.779,43.015],pop:3e5,cc:"RS",t:"c"});
  alias(["Кремъл","Кремъла","Kremlin"],{en:"Moscow",bg:"Москва",at:[37.617,55.75],pop:1e7,cc:"RU",t:"c"});
  alias(["Белия дом","Белият дом","White House"],{en:"Washington",bg:"Вашингтон",at:[-77.037,38.898],pop:1e7,cc:"US",t:"c"});
  alias(["Вашингтон","Washington"],{en:"Washington",bg:"Вашингтон",at:[-77.037,38.898],pop:1e7,cc:"US",t:"c"});
  alias(["Киев","Kyiv","Kiev"],{en:"Kyiv",bg:"Киев",at:[30.524,50.45],pop:1e7,cc:"UA",t:"c"});
  alias(["Витлеем","Bethlehem"],{en:"Bethlehem",bg:"Витлеем",at:[35.2,31.705],pop:3e5,cc:"PS",t:"c"});
  CAP={};for(const v of CITY.values())for(const p of v)if(p.cap&&!(CAP[p.cc]?.pop>=p.pop))CAP[p.cc]=p;
  for(const n of["вашингтон","киев","кремъл"]){const p=CITY.get(n)[0];CAP[p.cc]=p}
  CAP.BG=OBL.find(o=>o.bg==="София");
}
// Български имена на честите световни градове, когато за събитието има само английски статии
const NAMES=Object.fromEntries("Paris Париж,Rome Рим,London Лондон,Berlin Берлин,Madrid Мадрид,Milan Милано,Athens Атина,Istanbul Истанбул,Ankara Анкара,Belgrade Белград,Bucharest Букурещ,Skopje Скопие,Vienna Виена,Brussels Брюксел,Amsterdam Амстердам,Geneva Женева,Lisbon Лисабон,Warsaw Варшава,Prague Прага,Budapest Будапеща,Dublin Дъблин,Copenhagen Копенхаген,Stockholm Стокхолм,Oslo Осло,Helsinki Хелзинки,Moscow Москва,Kyiv Киев,Odesa Одеса,Kharkiv Харков,Lviv Лвов,Minsk Минск,Tbilisi Тбилиси,Yerevan Ереван,Baku Баку,Tehran Техеран,Baghdad Багдад,Beirut Бейрут,Damascus Дамаск,Aleppo Алепо,Jerusalem Йерусалим,Gaza Газа,Cairo Кайро,Tripoli Триполи,Tunis Тунис,Algiers Алжир,Riyadh Рияд,Dubai Дубай,Doha Доха,Kabul Кабул,Islamabad Исламабад,Karachi Карачи,Lahore Лахор,Mumbai Мумбай,Delhi Делхи,Dhaka Дака,Kathmandu Катманду,Colombo Коломбо,Beijing Пекин,Shanghai Шанхай,Taipei Тайпе,Tokyo Токио,Osaka Осака,Seoul Сеул,Pyongyang Пхенян,Singapore Сингапур,Bangkok Банкок,Hanoi Ханой,Manila Манила,Jakarta Джакарта,Sydney Сидни,Melbourne Мелбърн,Brisbane Бризбейн,Perth Пърт,Canberra Канбера,Wellington Уелингтън,Auckland Окланд,Nairobi Найроби,Lagos Лагос,Abuja Абуджа,Accra Акра,Khartoum Хартум,Kinshasa Киншаса,Goma Гома,Johannesburg Йоханесбург,Pretoria Претория,Boston Бостън,Chicago Чикаго,Houston Хюстън,Miami Маями,Philadelphia Филаделфия,Atlanta Атланта,Detroit Детройт,Seattle Сиатъл,Dallas Далас,Denver Денвър,Washington Вашингтон,Toronto Торонто,Montreal Монреал,Vancouver Ванкувър,Ottawa Отава,Havana Хавана,Caracas Каракас,Lima Лима,Quito Кито,Santiago Сантяго,Manchester Манчестър,Liverpool Ливърпул,Birmingham Бирмингам,Glasgow Глазгоу,Edinburgh Единбург,Munich Мюнхен,Hamburg Хамбург,Frankfurt Франкфурт,Barcelona Барселона,Valencia Валенсия,Naples Неапол,Venice Венеция,Florence Флоренция,Thessaloniki Солун,Marseille Марсилия,Lyon Лион,Nice Ница".split(",").map(x=>x.split(" ")));
Object.assign(NAMES,{"New York City":"Ню Йорк","New York":"Ню Йорк","Los Angeles":"Лос Анджелис","San Francisco":"Сан Франциско","Mexico City":"Мексико Сити","Cape Town":"Кейптаун","Tel Aviv":"Тел Авив","New Delhi":"Ню Делхи","Hong Kong":"Хонконг","Rio de Janeiro":"Рио де Жанейро","São Paulo":"Сао Пауло","Buenos Aires":"Буенос Айрес","La Paz":"Ла Пас","Addis Ababa":"Адис Абеба","Kuala Lumpur":"Куала Лумпур","Rovaniemi":"Рованиеми","Puno":"Пуно"});
const RANGES=[["Рила","Rila",23.45,42.1],["Пирин","Pirin",23.42,41.7],["Родопите","Rhodopes",24.6,41.7],["Стара планина","Balkan Mountains",24.9,42.75],["Витоша","Vitosha",23.28,42.57],["Странджа","Strandzha",27.35,42.1],["Прохода на Републиката","Republic Pass",25.63,42.87],["Хаинбоаз","Hainboaz Pass",25.63,42.87],["Троянския проход","Troyan Pass",24.61,42.78],["Шипка","Shipka",25.32,42.75],["Рожен","Rozhen",24.74,41.69],["Слънчев бряг","Sunny Beach",27.71,42.69],["Златни пясъци","Golden Sands",28.04,43.28],["Боровец","Borovets",23.6,42.27],["Пампорово","Pamporovo",24.69,41.65]]
  .map(([bg,en,x,y])=>({bg,en,at:[x,y],t:/проход|хаинбоаз|бряг|пясъци|рожен|шипка/i.test(bg)?"s":"m",pop:3e4,cc:"BG",re:new RegExp(`(?<![\\p{L}])${bg}(?![\\p{L}])`,"iu")}));
const CUE_BG=new Set("в във край до от на при за над под към из село с селото град гр града близо курорта".split(" "));
const CUE_EN=new Set("in near at outside to from of across around central northern southern eastern western".split(" "));
const KIND={село:"v",селото:"v",с:"v",селата:"v",град:"c",гр:"c",града:"c",връх:"t",вр:"t",проход:"s",прохода:"s",квартал:"q",кв:"q",жк:"q",квартала:"q",язовир:"r",яз:"r"};
const NOT_PLACE=new Set("kennedy carrefour toyota jamaica austin труд победа свобода левски ботев славия берое европа бог коледа българия изток запад север юг център черно море пирин рила витоша родина слава христос борис камен момчил орлин радост надежда младост дружба възраждане правда мир зора искра звезда утро септември народен sale nice reading mobile most split male van orange police christmas independence liberty victoria hit of university same bari come date man most data long best deal santa may san новини газа мария александър анна елена иван калоян симеон стефан павел петър георги димитър никола николай васил тодор атанас асен александрово струма тракия арда места марица тунджа хемус европа дунав янтра".split(" "));
const words=s=>[...s.matchAll(/[\p{L}\d][\p{L}\d'’-]*/gu)].map(m=>({w:m[0],i:m.index}));
const isCap=w=>w[0]!==low(w[0]);
function found(s,where,a){
  const W=words(s),out=[],bgText=a.feed.lang==="bg";
  for(let i=0;i<W.length;i++){
    if(!isCap(W[i].w))continue;
    for(let n=Math.min(4,W.length-i);n>0;n--){
      const g=W.slice(i,i+n);if(g.some((x,k)=>k&&s.slice(g[k-1].i+g[k-1].w.length,x.i).trim()))continue;
      const key=low(g.map(x=>x.w).join(" ")),prev=i?low(W[i-1].w):"",short=i&&prev.length<4&&s[W[i-1].i+W[i-1].w.length]!==".",kind=short&&prev!=="жк"?undefined:KIND[prev];
      const B=BGP.get(key),C=CITY.get(key);if(!B&&!C)continue;
      const cue=(bgText?CUE_BG:CUE_EN).has(prev),next=W[i+n],person=next&&isCap(next.w)&&s.slice(W[i+n-1].i+W[i+n-1].w.length,next.i)===" ",first=i===0;
      if(NOT_PLACE.has(key)&&!kind)break;
      const base=(where==="title"?3:1)+(cue?1.5:0)-i*.02;
      if(B)for(const p of B){
        if(kind){if(p.t!==kind&&!(kind==="v"&&p.t==="c")&&!(kind==="c"&&p.t==="v"))continue}
        else if("tsqr".includes(p.t))continue;
        else if(p.t==="v"&&(!cue||person||first))continue;
        else if(p.pop<2e4&&!cue)continue;
        else if(person&&!cue)continue;
        out.push({p,s:base+(kind?2:0)+(p.t==="c"?2:1.6),key,small:p.pop<2e4&&!kind});
      }
      if(C&&!kind||C&&kind==="c"){const p=C[0],big=p.cap||p.pop>=5e5;if((big||cue)&&!(person&&!cue))out.push({p:{...p,shown:bgText&&/[а-я]/i.test(key)?g.map(x=>x.w).join(" "):null},s:base+(p.cap?2.2:2),key})}
      i+=n-1;break;
    }
  }
  return out;
}
const km=(a,b)=>Math.hypot((a[0]-b[0])*82,(a[1]-b[1])*111);
const ABROAD=/свят|балкани|европа|америка|изток|международни|world|азия|африка/i,HOME=/българия|регионал|софия|пловдив|бургас|варна|общество|крими|инциденти|темида|политика/i;
function locate(a){
  const full=a.title+". "+a.text,cs=countriesIn(a.title),cAll=cs.length?cs:countriesIn(a.text),foreign=cAll.find(c=>c.cc!=="BG");
  const local=a.feed.cc==="BG",abroad=ABROAD.test(a.topic),home=local&&!abroad&&HOME.test(a.topic);
  let list=[...found(a.title,"title",a),...found(a.text,"text",a)];
  for(const r of RANGES){if(local&&r.re.test(full)&&!/сп\.|пирин фолк|пирин ?(благоевград|разлог)/i.test(full))list.push({p:r,s:(r.re.test(a.title)?3:1)+(r.t==="s"?3:1.8),key:low(r.bg)})}
  for(const o of OBL){if(local&&new RegExp(`(?:област(?:та)?|община) ${o.bg}(?![\\p{L}])`,"iu").test(full))list.push({p:{...o,t:"region"},s:2.6,key:"o"+o.bg})}
  if(local)for(const[bg,re]of ADJ){const s=re.test(a.title)?2.6:re.test(a.text)?1.3:0;if(s)list.push({p:{...OBL.find(o=>o.bg===bg),t:"region"},s,key:"o"+bg,adj:true})}
  if(/принцес|кралиц|princess|queen/i.test(full))list=list.filter(c=>c.key!=="софия");
  // Дали „българско“ място е наистина в България
  for(const c of list){
    if(c.p.cc==="BG"){
      c.s+=home||a.feed.city?1.5:0;if(abroad)c.s-=c.small?6:3;if(foreign&&!home)c.s-=c.small?4:.8;if(!local&&a.feed.lang==="en")c.s-=c.p.pop>3e4&&/bulgari/i.test(full)?0:9;
      if(/димитровград/.test(c.key)&&/сърб|сръбск|цариброд/i.test(full))c.s-=9;
    }else{if(home&&!foreign)c.s-=2.5;if(foreign&&c.p.cc===foreign.cc)c.s+=1.2;else if(foreign&&c.p.pop<1e6&&!c.p.cap)c.s-=2}
  }
  // Няколко села с едно име: помага по-големият град, споменат в текста
  const byKey=new Map();list.forEach(c=>{const k=c.key+c.p.cc;byKey.has(k)?byKey.get(k).push(c):byKey.set(k,[c])});
  const t=low(full),near=TOWNS.filter(x=>t.includes(x.stem));if(a.feed.city)near.push(...(BGP.get(low(a.feed.city))||[]).filter(p=>p.t==="c"));
  list=[...byKey.values()].flatMap(g=>{
    const u=g.filter((c,i)=>g.findIndex(d=>km(d.p.at,c.p.at)<4)===i);
    if(u.length<2||u[0].p.cc!=="BG")return[g.reduce((x,y)=>y.s>x.s?y:x)];
    const city=u.filter(c=>c.p.t==="c").sort((x,y)=>y.p.pop-x.p.pop)[0];if(city&&!near.some(n=>n.bg!==city.p.bg))return[city];
    const ref=near.filter(n=>low(n.bg)!==low(u[0].p.bg));
    if(ref.length){const d=u.map(c=>[Math.min(...ref.map(n=>km(n.at,c.p.at))),c]).sort((x,y)=>x[0]-y[0]);if(d[0][0]<45)return[d[0][1]]}
    return city?[city]:[];
  });
  const wide=local&&!foreign&&/в страната|в цялата страна|в \d+ области|в половин България|къде ще вали|за коледа|на бъдни вечер|облачно|валежи/i.test(a.title);
  const inTitle=cs.map(c=>c.cc);
  // Ако заглавието назовава друга държава, място само от текста не я измества. Новини „за цялата страна“ не отиват в първия споменат град.
  list=list.filter(c=>c.s>=2.9+1.5||a.title.toLowerCase().includes(c.key.replace(/^o/,""))||c.adj&&c.s>=2.6||!(inTitle.length&&!inTitle.includes(c.p.cc))&&!(wide&&/времето|валеж|дъжд|сняг|области|облачно/i.test(full)));
  if(!list.length&&!inTitle.length&&/(?<!\p{L})(?:ООН|UN|U\.N\.)(?!\p{L})/u.test(a.title))return{at:[-73.968,40.749],cc:"US",key:"US:New York",bg:"Ню Йорк",en:"New York",prec:"city"};
  const best=list.filter(c=>c.s>1).sort((x,y)=>y.s-x.s)[0];
  if(best){const p=best.p;return{at:p.at,cc:p.cc,key:p.cc+":"+p.en,bg:(p.cc==="BG"?p.bg:(p.fixed?p.bg:p.shown)||NAMES[p.en]||(a.feed.lang==="bg"?p.bg:null))||null,en:p.en,prec:p.t==="region"?"region":p.t==="c"?"city":p.t==="v"?"village":p.t==="q"?"quarter":p.t==="t"||p.t==="m"?"mountain":"place"}}
  if(a.feed.city){const p=BGP.get(low(a.feed.city)).find(p=>p.t==="c");if(!foreign&&/регионал/i.test(a.topic)||low(a.topic).includes(low(a.feed.city)))return{at:p.at,cc:"BG",key:"BG:"+p.en,bg:p.bg,en:p.en,prec:"city"}}
  const cc=foreign&&!(home&&cAll[0].cc==="BG")?foreign.cc:cAll[0]?.cc||(home&&!/свят|светов|планета|космос|вселен/i.test(full)?"BG":null);
  // Без точно място: при столицата, а не в средата на държавата (средата на България е между Казанлък и Павел баня)
  return cc?{at:CAP[cc]?.at||MID[cc]||null,cc,key:cc,prec:"country"}:null;
}

/* ---------- Теми ---------- */
const TOPICS={
  sport:/футбол|волейбол|баскетбол|тенис|сумист|шампион|олимпи|мондиал|треньор|дерби|първа лига|купата|състезани|(?<!\p{L})(?:цска|левски|лудогорец|ботев|локомотив|нба|фифа|уефа|гол(?:а|ове)?(?!\p{L})|мач\p{L}*|отбор\p{L}*|трансфер\p{L}*|полуфинал\p{L}*|ски(?!\p{L}))|(?<!\p{L})(?:football\p{L}*|soccer|tennis|nba|nfl|fifa|uefa|cricket|olympic\p{L}*|championship|premier league|coach|striker|midfielder|goalkeeper|grand slam|f1|rugby|basketball|match(?:es)?)(?!\p{L})/giu,
  energy:/топлофикац|парно|електроенерг|ток(?:а)?(?!\p{L})|газопровод|природен газ|аец|козлодуй|енергети|петрол|ядрен\p{L}* (?:централ|реактор)|фотоволта|възобновяем|(?<!\p{L})(?:power grid|electricity|nuclear (?:plant|power|reactor)|pipeline|crude|oil price\p{L}*|natural gas|renewable\p{L}*|solar|wind farm|power outage|blackout|energy)(?!\p{L})/giu,
  health:/болниц|лекар|медиц|медик|здрав(?:на|ната|еопаз|ен)|ваксин|грип|вирус|заболяван|пациент|рак(?:а|ът)?(?!\p{L})|хирург|ебола|епидем|(?<!\p{L})(?:hospital\p{L}*|health|vaccin\p{L}*|virus|disease\p{L}*|patient\p{L}*|cancer|doctor\p{L}*|ebola|outbreak|medical|surgery)(?!\p{L})/giu,
  justice:/полици|прокурат|прокурор|съд(?:а|ът|и|ия|ебн\p{L}*)?(?!\p{L})|арест|задържа|убий|убит\p{L}* (?:мъж|жена)|обвинен|разследван|катастроф|загина|шофьор|наркоти|кражб|измам|затвор(?:а|ник)|присъд|стрелб|пиян|дрог|(?<!\p{L})(?:police|court|arrest\p{L}*|murder\p{L}*|jail\p{L}*|sentence\p{L}*|trial|prosecut\p{L}*|charged|crash|shooting|stabb\p{L}*|lawsuit|suspect\p{L}*|judge|prison|convicted)(?!\p{L})/giu,
  climate:/времето|градус|дъжд|сняг|снег|наводн|земетрес|буря|вятър|свлачищ|климат|замърс|пожар|валеж|мъгла|лавин|магнитна|жълт код|оранжев код|прогноза|(?<!\p{L})(?:weather|storm\p{L}*|flood\p{L}*|earthquake|quake|climate|wildfire\p{L}*|typhoon|hurricane|snow|heatwave|mudslide\p{L}*|landslide\p{L}*|el ni[nñ]o|pollution|emissions|volcan\p{L}*|drought|cyclone)(?!\p{L})/giu,
  tech:/изкуствен\p{L}* интелект|технолог|кибер|хакер|дигитал|робот|смартфон|приложени|интернет|умни(?:те)? очила|телеграм|(?<!\p{L})(?:ai(?!\p{L})|чип\p{L}*|openai|google|meta|apple|microsoft|spacex|starlink|tech|cyber\p{L}*|hack\p{L}*|chip\p{L}*|software|robot\p{L}*|smartphone\p{L}*|smart glasses|data cent(?:er|re)s?)(?!\p{L})/giu,
  education:/училищ|ученик|учени(?!\p{L})|университет|матур|студент|научн|наука|космос|космическ|археолог|учител|астроном|наса|детска градина|(?<!\p{L})(?:school\p{L}*|universit\p{L}*|student\p{L}*|scientist\p{L}*|science|research\p{L}*|nasa|astronaut\p{L}*|archaeolog\p{L}*|telescope|space station|spacewalk|teacher\p{L}*)(?!\p{L})/giu,
  culture:/театър|филм|кино|концерт|изложб|книга|книги|писател|музик|актьор|актриса|режисьор|музей|фестивал|евровизи|художник|певец|певица|богослуж|патриарх|традици|бъдни вечер|обича(?:и|й)|литург|(?<!\p{L})(?:film\p{L}*|movie\p{L}*|music\p{L}*|concert\p{L}*|museum\p{L}*|art|artist\p{L}*|theatre|theater|eurovision|festival|book|novel|actor|actress|singer|album|christmas eve)(?!\p{L})/giu,
  economy:/икономи|инфлац|цен(?:а|и|ите|ата)(?!\p{L})|заплат|бюджет|бизнес|пазар(?:а|ът|и|ите)?(?!\p{L})|инвест|банк|данъ|еврозон|борс|имот|мит(?:а|ата)(?!\p{L})|търгов|фирм|компани|(?<!\p{L})(?:econom\p{L}*|inflation|price\p{L}*|market\p{L}*|stock\p{L}*|shares|trade|tariff\p{L}*|bank\p{L}*|invest\p{L}*|budget|wage\p{L}*|business\p{L}*|gdp|exports?|shareholder)(?!\p{L})/giu,
  society:/пенси|социалн|доброволц|дарен|благотвор|демограф|хора с увреждания|помощи|майки|раждаемост|протест|църква|послание|възрастни|(?<!\p{L})(?:pension\p{L}*|welfare|charity|volunteer\p{L}*|protest\p{L}*|migrant\p{L}*|refugee\p{L}*|birth rate|families|homeless\p{L}*|lgbt\p{L}*|humanitarian)(?!\p{L})/giu,
  world:/войн|примирие|нато|ес(?!\p{L})|оон|зеленски|путин|тръмп|ракет|дрон|военн|посланик|санкции|атака|удар(?:и|а)?(?!\p{L})|външн\p{L}* министър|хамас|хизбула|(?<!\p{L})(?:war|truce|ceasefire|nato|eu|zelensky\p{L}*|putin|missile\p{L}*|drone\p{L}*|military|troops|sanctions|strike[sd]?|foreign minister|hamas|hezbollah|un security council|embassy|bombing|militant\p{L}*|insurgent\p{L}*)(?!\p{L})/giu,
  politics:/парламент|правителств|министър|кабинет|избори|президент|депутат|партия|кмет|общин(?:а|ата|ски)|премиер|гласуван|оставка|коалиц|(?<!\p{L})(?:гЕРБ|пп-дб|дпс|бсп|възраждане|итн)(?!\p{L})|(?<!\p{L})(?:election\p{L}*|parliament\p{L}*|president\p{L}*|prime minister|minister\p{L}*|government|senate|congress|opposition|cabinet|vote\p{L}*|lawmaker\p{L}*|party|coalition)(?!\p{L})/giu,
  life:/любопит|звезд(?:а|ата|и)|туриз|туристи|кулинар|мода|красота|диета|елха|дядо коледа|подаръ|шоубизнес|сватб|развод|меган|принц|кралск|коледн\p{L}* (?:базар|украс)|(?<!\p{L})(?:celebrit\p{L}*|royal|fashion|recipe\p{L}*|travel|tourism|tourist\p{L}*|santa|lifestyle|wedding|diet|food|prince|princess)(?!\p{L})/giu
};
// Корените важат само от началото на думата („ток“ не е „изток“)
for(const k in TOPICS)TOPICS[k]=new RegExp(`(?<!\\p{L})(?:${TOPICS[k].source})`,"giu");
const FEEDCAT=[[/футбол|спорт|тенис|sport|волейбол/i,"sport"],[/крими|темида|инцидент|112|crime|криминал/i,"justice"],[/култур|книги|развлечен|culture|кино|entertainment/i,"culture"],[/наука|космос|science|образован/i,"education"],[/технолог|technology/i,"tech"],[/любопит|полезно|животът|lifestyle|tourism/i,"life"],[/икономика|бизнес|business|финанси/i,"economy"],[/политика|politics/i,"politics"],[/здраве|health/i,"health"],[/environment|времето/i,"climate"],[/енергетика|energy/i,"energy"]];
function topicScores(a){
  const s={};for(const[k,re]of Object.entries(TOPICS)){const n=(a.title.match(re)||[]).length*3+Math.min(3,(a.text.match(re)||[]).length);if(n)s[k]=n}
  for(const[re,k]of FEEDCAT)if(re.test(a.topic))s[k]=(s[k]||0)+(k==="sport"?9:k==="life"?1.5:2.5);
  if(a.feed.cat)s[a.feed.cat]=(s[a.feed.cat]||0)+9;
  return s;
}

/* ---------- Обединяване на повторенията ---------- */
const STOP=new Set("и в на за с от до по при не се да че ще са като след без над под между към или но а той тя те то това този тази тези които който която което има бе беше бяха през пред още вече само може си му й ги го я им ни how why what who when where the a an of in on at to for and or but is are was were be been has have had with by from as it its that this these those after over into about more than not no new says said say will would could can his her their our you your we they he she amid out up off than two one first".split(" "));
const LAT={а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ж:"z",з:"z",и:"i",й:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"",ц:"k",ч:"k",ш:"s",щ:"st",ъ:"a",ь:"",ю:"u",я:"a"};
// Скелет от съгласни: „Зеленски“ и „Zelensky“ дават един и същ ключ
const bones=w=>[...low(w)].map(c=>LAT[c]??c).join("").replace(/sch|sh/g,"s").replace(/ch|ck|ts/g,"k").replace(/zh/g,"z").replace(/ph/g,"f").replace(/th/g,"t").replace(/[cq]/g,"k").replace(/w/g,"v").replace(/x/g,"ks").replace(/[aeiouyhj'’-]/g,"").replace(/(.)\1+/g,"$1");
const CONCEPT=`земетрес|earthquake,quake;примир|truce,ceasefire;загин,убит,жертв,смърт|killed,dead,death,kills;ранен|injured,wounded;наводн|flood;свлачищ|mudslide,landslide;пожар|fire,blaze;арест,задърж|arrest,detain;забран|ban,banned,bans;продаж,продав|sale,sell,selling;очила|glasses;съд|court;избор|election;президент|president;премиер|premier,prime;кмет|mayor;взрив,експлоз|explosion,blast,bomb,bombing;самоубий,атентат|suicide;погреб|funeral;ракет|missile;дрон|drone;търгов|trade;митa,мита|tariff;сателит,спътни|satellite;самолет|plane,aircraft,jet;влак|train;автобус|bus;кораб,танкер|ship,tanker,vessel;близнац|twins;бебе|baby,babies;коледа,коледн|christmas;вирус|virus;ебола|ebola;евровиз|eurovision;стрел,застрел|shot,shooting,gunman;мина,миньор|mine,miners,miner;злат|gold;папа|pope;храм,църкв,катедрал|church,cathedral;протест|protest;бежан,мигрант|migrant,refugee;санкци|sanction;парламент|parliament;бюджет|budget;заплат|wage;астронавт,космонавт|astronaut,spacewalk;зъб,вампир|vampire;базар|market;болниц|hospital;училищ|school;удълж|extend,extended;оттегл,отказ|withdraw,pull,refuse;участ|participate,compete,part;генерал|general;секретар|secretary;войн|war;атак,удар|attack,strike,strikes;спасен,спасих|rescued,rescue;изчезн|missing;спря,спира|stop,halt;нефт,петрол|oil;преговор|talks,negotiation;договор,споразум,сделк|deal,agreement,agree;обвин|charge,accuse,accusation;снаб|supply`.split(";").map((l,i)=>{const[b,e]=l.split("|");return{id:"#"+i,b:b.split(","),e:new Set(e.split(","))}});
const concept=w=>CONCEPT.find(c=>c.e.has(w)||c.e.has(w.replace(/s$/,""))||c.b.some(b=>w.startsWith(b)))?.id;
function features(a){
  const f=new Map(),x=new Map(),put=(m,k,v)=>m.set(k,Math.max(m.get(k)||0,v));
  for(const[s,v]of[[a.title,2],[a.text.slice(0,260),1]])words(s).forEach(({w},i)=>{
    const l=low(w);if(STOP.has(l)||l.length<3&&!/\d/.test(l))return;
    put(f,/\d/.test(l)?l:l.slice(0,l.length>7?6:5),v);
    const c=concept(l);if(c)put(x,c,v);
    else if(/^\d{2,}$/.test(l)&&!/^20\d\d$/.test(l))put(x,"n"+l,v*.6);
    else if(isCap(w)&&(i||s!==a.title)){const b=bones(w);if(b.length>2)put(x,"@"+b,v)}
  });
  for(const c of countriesIn(a.title+" "+a.text.slice(0,260)))put(x,"&"+c.cc,1.4);
  if(a.place&&a.place.prec!=="country")put(x,"%"+a.place.key,2);
  a.f=f;a.x=x;
}
function weigh(list,field){
  const df=new Map();for(const a of list)for(const k of a[field].keys())df.set(k,(df.get(k)||0)+1);
  for(const a of list){let n=0;for(const[k,v]of a[field]){const w=v*Math.log(1+list.length/df.get(k));a[field].set(k,w);n+=w*w}a[field+"n"]=Math.sqrt(n)||1}
  return df;
}
let RARE=0,DFX=null;
function dot(a,b,f){let s=0,n=0,rare=0;const[p,q]=a[f].size<b[f].size?[a[f],b[f]]:[b[f],a[f]];for(const[k,v]of p){const w=q.get(k);if(w){s+=v*w;if(k[0]!=="&"){n++;if(DFX?.get(k)<RARE)rare++}}}return[s/(a[f+"n"]*b[f+"n"]),n,rare]}
const SAME=.36,CROSS=.47;
function cluster(list){
  list.forEach(features);const dfF=weigh(list,"f"),dfX=weigh(list,"x");
  DFX=dfX;RARE=Math.max(8,list.length*.02);
  const ix=new Map(),groups=[],cap=Math.max(40,list.length*.06);
  for(const a of[...list].sort((x,y)=>x.time-y.time)){
    const cand=new Map();
    for(const[f,df]of[["f",dfF],["x",dfX]])for(const k of a[f].keys())if(df.get(k)<cap)for(const b of ix.get(k)||[])cand.set(b,1);
    const per=new Map();
    for(const b of cand.keys()){
      const same=a.feed.lang===b.feed.lang;let v;
      if(same)v=dot(a,b,"f")[0]/SAME;else{const[s,n,rare]=dot(a,b,"x");v=n>=3&&rare>=2?s/CROSS:n>=2?s/(CROSS*1.2):0}
      const g=per.get(b.g)||{best:0,sum:0,n:0};g.best=Math.max(g.best,v);if(same){g.sum+=v;g.n++}per.set(b.g,g);
    }
    let best=null,bv=1;for(const[g,r]of per){const avg=r.n?r.sum/r.n:r.best;const v=r.best*.7+avg*.3;if(r.best>=1&&v>=.85&&v>bv*.85){if(!best||v>best.v)best={g,v}}}
    const g=best?.g||{items:[]};if(!best)groups.push(g);
    a.g=g;g.items.push(a);
    for(const f of["f","x"])for(const k of a[f].keys())ix.has(k)?ix.get(k).push(a):ix.set(k,[a]);
  }
  return groups.map(g=>g.items);
}

/* ---------- Събития ---------- */
const part=(v,max)=>Math.min(1,Math.log(v+1)/Math.log(max+1));
const RUMOUR=/слух|твърди се|непотвърден|разкри тайна|alleged|rumou?r|reportedly|unconfirmed/i;
const LEVEL={village:5,quarter:5,place:4.5,mountain:4.5,city:4,region:2,country:1};
function toEvent(items){
  const outlets=new Map();for(const a of items)if(!outlets.has(a.feed.id))outlets.set(a.feed.id,a);
  const by=l=>items.filter(a=>a.feed.lang===l).sort((x,y)=>!!y.text-!!x.text||x.title.length-y.title.length);
  const pick=l=>{const v=by(l);return v[Math.floor((v.filter(a=>a.text).length||v.length)/2)]||null};
  const bg=pick("bg"),en=pick("en"),one=bg||en,two=en||bg;
  // Мястото: гласуват всички статии, по-точното тежи повече
  const votes=new Map();for(const a of items)if(a.place){const v=votes.get(a.place.key)||{p:a.place,s:0};v.s+=LEVEL[a.place.prec]*(a.place.prec==="country"?.5:1);if(a.place.bg&&a.feed.lang==="bg")v.p={...v.p,bg:a.place.bg};votes.set(a.place.key,v)}
  const place=[...votes.values()].sort((x,y)=>y.s-x.s)[0]?.p||null;
  const sc={};for(const a of items)for(const[k,v]of Object.entries(topicScores(a)))sc[k]=(sc[k]||0)+v;
  if(place&&place.cc!=="BG"&&sc.politics)sc.world=(sc.world||0)+sc.politics;
  if(place?.cc==="BG"&&sc.world)sc.world*=.5;
  const cat=Object.entries(sc).sort((x,y)=>y[1]-x[1])[0]?.[0]||(place&&place.cc!=="BG"?"world":"society");
  const c=new Set([...outlets.values()].map(a=>a.feed.cc)).size,m=outlets.size,bm=[...outlets.values()].filter(a=>a.feed.cc==="BG").length,n=items.length;
  const isBg=place?.cc==="BG",about=isBg||items.some(a=>/българ|bulgari/i.test(a.title)||(a.feed.cc!=="BG"&&/bulgari/i.test(a.text)));
  const age=(items[0].now-Math.min(...items.map(a=>a.time)))/36e5;
  return{key:items[0].url,cat,at:place?.at||null,cc:place?.cc||null,prec:place?.prec||"none",places:place?[place.bg||null,place.en||null]:null,
    h:Math.max(0,age),last:Math.max(...items.map(a=>a.time)),c,m,a:n,bm,bg:isBg,about,
    title:[one.title,two.title],text:[shorten(one.text),shorten(two.text)],langs:[one.feed.lang,two.feed.lang],
    unconfirmed:m<3&&items.some(a=>RUMOUR.test(a.title)),
    sources:[...outlets.values()].sort((x,y)=>x.time-y.time).map(a=>({name:a.feed.name,url:a.url,lang:a.feed.lang,title:a.title,cc:a.feed.cc})),
    world:Math.round(100*(.55*part(c-1,9)+.3*part(m-1,18)+.15*part(n-1,28))),
    local:about?Math.round(100*(.75*part(bm-1,11)+.25*part(n-1,20))):0};
}
function run(raw,feeds,places,now){
  if(!BGP)loadPlaces(places);
  const list=[],seen=new Set();
  for(const f of feeds)if(raw[f.id])for(const a of parse(raw[f.id],f,now)){const k=f.id+low(a.title);if(seen.has(k)||seen.has(a.url))continue;seen.add(k).add(a.url);a.now=now;a.place=locate(a);list.push(a)}
  const events=cluster(list).map(toEvent);
  const fresh=e=>1-.25*e.h/24;
  [...events].sort((x,y)=>y.world*fresh(y)-x.world*fresh(x)||y.last-x.last).forEach((e,i)=>e.rw=i);
  events.filter(e=>e.about).sort((x,y)=>y.local*fresh(y)-x.local*fresh(x)||y.last-x.last).forEach((e,i)=>e.rl=i);
  return{events,articles:list.length};
}
return{run};
})();
