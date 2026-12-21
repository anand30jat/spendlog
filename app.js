/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>(n<0?'-':'')+'₹'+Math.round(Math.abs(n)).toLocaleString('en-IN');
const pad=n=>String(n).padStart(2,'0');
const ymOf=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const dayKey=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtDay=ts=>{const d=new Date(ts);return d.getDate()+' '+MON[d.getMonth()]};
const monthLabel=ym=>{const[y,m]=ym.split('-');return MON[+m-1]+' '+y};
const shiftYm=(ym,n)=>{const[y,m]=ym.split('-').map(Number);const d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2200)}

/* ---------- categories ---------- */
const CATS=[
 {n:'Food & Dining',c:'#e4572e',b:6000,k:['swiggy','zomato','eatsure','dominos','pizza','mcdonalds','kfc','burger','starbucks','cafe','coffee','restaurant','biryani','bakery','dhaba','kitchen','chai','juice','sweets','eatery','subway','haldirams','barbeque','canteen','mess','tiffin','dhaba','food court']},
 {n:'Groceries',c:'#5b9a3c',b:6000,k:['blinkit','zepto','bigbasket','instamart','dmart','jiomart','grofers','reliance fresh','supermarket','kirana','vegetables','fruits','milk','dairy','provision','nature basket','licious','freshtohome','mart','grocery']},
 {n:'Transport',c:'#3b82c4',b:3000,k:['uber','ola','olacabs','rapido','metro','fuel','petrol','diesel','hpcl','bpcl','iocl','indian oil','shell','fastag','parking','namma yatri','yulu','bharat petroleum','hindustan petroleum','auto','cab']},
 {n:'Shopping',c:'#9b5de5',b:4000,k:['amazon','flipkart','myntra','ajio','meesho','nykaa','decathlon','ikea','croma','reliance digital','lenskart','tatacliq','shoppers','lifestyle','pantaloons','zudio','westside','fashion','apple']},
 {n:'Bills & Utilities',c:'#d49a00',b:4000,k:['electricity','bescom','bses','tneb','msedcl','tata power','airtel','bharti airtel','jio','myjio','vodafone','bsnl','recharge','broadband','fibernet','gas','water','insurance','lic','postpaid','dth','tata sky','tatasky','tata play','billdesk','cred','mobile']},
 {n:'Entertainment',c:'#e0457b',b:1500,k:['netflix','spotify','hotstar','prime video','bookmyshow','pvr','inox','youtube','sonyliv','zee5','steam','google play','playstore','gaana','jiosaavn','apple music','cinema','movie']},
 {n:'Health',c:'#16a2a2',b:2000,k:['pharmacy','apollo','pharmeasy','1mg','netmeds','hospital','clinic','diagnostic','medplus','practo','cult','gym','medical','labs','pathology','dental']},
 {n:'Education',c:'#6c7ae0',b:0,k:['udemy','coursera','byjus','unacademy','school','college','university','fees','books','physics wallah','tuition']},
 {n:'Travel',c:'#c0692a',b:3000,k:['makemytrip','goibibo','cleartrip','airbnb','oyo','indigo','air india','ixigo','yatra','irctc','redbus','spicejet','akasa','vistara','hotel','hotels','resort']},
 {n:'Rent & Housing',c:'#8a6f55',b:0,k:['rent','nobroker','maintenance','society','nestaway','housing','rentomojo','furlenco']},
 {n:'Investments',c:'#2f8f5a',b:0,k:['zerodha','groww','upstox','mutual fund','sip','nps','ppf','kuvera','coin','indmoney','smallcase','angel one']},
 {n:'Cash',c:'#7a7a7a',b:3000,k:['atm','withdrawal','cash']},
 {n:'Transfers',c:'#b0508a',b:5000,k:[]},
 {n:'Uncategorized',c:'#a8a59c',b:0,k:[]}
];
const CAT=Object.fromEntries(CATS.map(c=>[c.n,c]));
const INCATS=[
 {n:'Sales & customer payments',c:'#2f8f5a',k:[]},
 {n:'Salary',c:'#3b82c4',k:['salary','payroll','stipend','sal cr','salcr']},
 {n:'Refunds & cashback',c:'#9b5de5',k:['refund','reversal','reversed','cashback','chargeback','reward']},
 {n:'Interest',c:'#d49a00',k:['interest','intpd','int pd','int cr','dividend','intcoll']},
 {n:'Transfers in',c:'#b0508a',k:['self transfer','own account']},
 {n:'Cash deposit',c:'#7a7a7a',k:['cash dep','cash deposit','cdm','by cash','cash cr']},
 {n:'Other income',c:'#a8a59c',k:[]}
];
const INCAT=Object.fromEntries(INCATS.map(c=>[c.n,c]));
const catsFor=dir=>dir==='in'?INCATS:CATS;
const catOk=(n,dir)=>!!(dir==='in'?INCAT:CAT)[n];
const catColor=n=>(CAT[n]||INCAT[n]||CAT.Uncategorized).c;
const ruleKey=(mk,dir)=>dir==='in'?'in:'+mk:mk;

/* ---------- state + storage ---------- */
const DEF_SETTINGS=()=>({total:35000,warnAt:80,gone:[],budgets:Object.fromEntries(CATS.map(c=>[c.n,c.b])),rules:Object.create(null),touched:false});
let S={log:[],txns:Object.create(null),settings:DEF_SETTINGS()};
let store={mode:'local',db:null,base:null};
let dirtyMonths=new Set(),dirtySettings=false,flushT=null;
const LS='spendlog.v1';

const SAFE_SRC=['sms','csv','xls','pdf','manual','sample'];
function cleanTxn(t){
  if(!t||typeof t!=='object')return null;
  const id=String(t.id||'').slice(0,80),ts=+t.ts,amt=+t.amt;
  if(!/^[A-Za-z0-9_.\-]+$/.test(id)||!isFinite(ts)||!isFinite(amt)||amt<=0||amt>1e9)return null;
  const merchant=String(t.merchant||'Unknown').slice(0,60);
  const dir=t.dir==='in'?'in':'out';
  return{id,ts,amt,merchant,mk:mkey(merchant),...(dir==='in'?{dir}:{}),cat:catOk(t.cat,dir)?t.cat:dir==='in'?'Other income':'Uncategorized',ref:String(t.ref||'').replace(/\D/g,'').slice(0,20),src:SAFE_SRC.includes(t.src)?t.src:'manual',tm:!!t.tm,al:Array.isArray(t.al)?t.al.filter(a=>typeof a==='string'&&/^[A-Za-z0-9_.\-]{1,80}$/.test(a)).slice(0,20):[]};
}
function loadTxns(list){const o=Object.create(null);(Array.isArray(list)?list:Object.values(list||{})).forEach(x=>{const t=cleanTxn(x);if(t)o[t.id]=t});return o}
function mergeSettings(x){const d=DEF_SETTINGS();if(!x)return d;if(typeof x!=='object')return d;
  const num=(v,lo,hi,df)=>{v=+v;return isFinite(v)&&v>=lo&&v<=hi?v:df};
  const budgets={...d.budgets};CATS.forEach(c=>{if(x.budgets&&c.n in x.budgets)budgets[c.n]=num(x.budgets[c.n],0,1e8,c.b)});
  const rules=Object.create(null);Object.entries(x.rules||{}).forEach(([k,v])=>{if(/^(in:)?[a-z0-9]{1,24}$/.test(k)&&catOk(v,k.startsWith('in:')?'in':'out'))rules[k]=v});
  const gone=Array.isArray(x.gone)?x.gone.filter(a=>typeof a==='string'&&/^[A-Za-z0-9_.\-]{1,80}$/.test(a)).slice(-3000):[];
  return{total:num(x.total,0,1e9,d.total),warnAt:num(x.warnAt,1,100,d.warnAt),budgets,rules,gone,touched:!!x.touched}}
function schedule(){clearTimeout(flushT);flushT=setTimeout(flush,400)}
function markTx(ts){dirtyMonths.add(ymOf(ts));schedule()}
function markSettings(){dirtySettings=true;S.settings.touched=true;schedule()}
async function flush(){
  if(store.mode==='local'){
    try{localStorage.setItem(LS,JSON.stringify({txns:S.txns,settings:S.settings,log:S.log}))}catch(e){}
    dirtyMonths.clear();dirtySettings=false;return;
  }
  const months=[...dirtyMonths];dirtyMonths.clear();const ds=dirtySettings;dirtySettings=false;
  try{
    for(const m of months){
      const arr=Object.values(S.txns).filter(t=>ymOf(t.ts)===m);
      await store.db.doc(store.base+'/m-'+m).set({t:arr});
    }
    if(ds)await store.db.doc(store.base+'/settings').set({v:S.settings});
  }catch(e){months.forEach(m=>dirtyMonths.add(m));dirtySettings=dirtySettings||ds;setStatus('Save failed - will retry');setTimeout(flush,4000);return}
  setStatus('Saved to your account');
}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){clearTimeout(flushT);flush()}});
addEventListener('pagehide',()=>{clearTimeout(flushT);flush()});
function setStatus(t){$('#status').textContent=t}

async function initStore(){
  store={mode:'local',db:null,base:null};
  try{const x=JSON.parse(localStorage.getItem(LS)||'null');if(x){S.txns=loadTxns(x.txns);S.settings=mergeSettings(x.settings);S.log=cleanLog(x.log)}}catch(e){}
  try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(e){}
  setStatus(isStandalone()?'Saved on this phone':'Open from Home Screen');
}
const isStandalone=()=>window.navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;

/* ---------- parsing ---------- */
const monthIdx=s=>MON.findIndex(m=>m.toLowerCase()===s.slice(0,3).toLowerCase());
function getDate(t,fb){
  let y,mo,d,m;
  if(m=t.match(/(\d{4})-(\d{2})-(\d{2})/)){y=+m[1];mo=+m[2]-1;d=+m[3]}
  else if(m=t.match(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/)){d=+m[1];mo=+m[2]-1;y=+m[3];if(y<100)y+=2000}
  else if(m=t.match(/\b(\d{1,2})[-\s\/]?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-\s\/,]*(\d{2,4})\b/i)){d=+m[1];mo=monthIdx(m[2]);y=+m[3];if(y<100)y+=2000}
  if(y!==undefined&&mo>=0&&mo<12&&d>=1&&d<=31){
    let h=12,mi=0,sec=0;const tm=t.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if(tm&&+tm[1]<24){h=+tm[1];mi=+tm[2];sec=+(tm[3]||0)}
    return new Date(y,mo,d,h,mi,sec).getTime();
  }
  return fb||Date.now();
}
function cleanName(s){
  s=s.replace(/[._]+/g,' ').replace(/\b\d*[xX*]{3,}\d*\b/g,' ').replace(/\s+/g,' ').trim();
  s=s.replace(/\b(upi|pvt|ltd|limited|private)\b/ig,'').replace(/\s+(com|in|co)$/i,'').replace(/\s+/g,' ').trim();
  if(!s)return'';
  if(s===s.toLowerCase()||s===s.toUpperCase())s=s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
  return s.slice(0,40);
}
function getMerchant(t){
  let m;
  if(m=t.match(/UPI\/P2[MP]\/\d+\/([^\/\s][^\/]*?)(?:\s{2,}|\/|$)/i))return cleanName(m[1]);
  if(m=t.match(/(?:to|at)\s+(?:VPA\s+)?([A-Za-z0-9._\-]{2,})@[A-Za-z0-9]+/i))return cleanName(m[1].replace(/^paytm-?\d+$/i,'Paytm merchant'));
  if(m=t.match(/[;,]\s*([A-Za-z0-9&'.\- ]{2,40}?)\s+credited/i))return cleanName(m[1]);
  const re=/\b(?:trf to|transfer to|paid to|sent to|to|at)\s+([A-Za-z0-9&'.\- ]{2,40}?)(?=\s+(?:on|ref|upi|via|using|from|dated|txn|a\/c|acct|credited|\(|-)|[.;,]|$)/ig;
  let x;while(x=re.exec(t)){const n=x[1].trim();if(/^(your|a\/c|ac|acct|account|bank|the)\b/i.test(n)||/^[\d\s*x]+$/i.test(n)&&n.replace(/\D/g,'').length<10)continue;return cleanName(n)}
  if(m=t.match(/([A-Za-z0-9._\-]{3,})@[A-Za-z]{2,}/))return cleanName(m[1]);
  return'Unknown';
}
function getPayer(t){
  let m;
  if(m=t.match(/refund\b.*?\b(?:for|from|on)\s+(?:your\s+)?([A-Za-z][A-Za-z0-9&.]{2,25}(?:\s[A-Za-z][A-Za-z0-9&.]{1,20})?)\s+(?:order|purchase|booking|txn|transaction)/i))return cleanName(m[1]+' refund');
  if(m=t.match(/UPI\/(?:CR|P2[AMP])\/\d+\/([^\/\s][^\/]*?)(?:\s{2,}|\/|$)/i))return cleanName(m[1]);
  if(m=t.match(/(?:from|by)\s+(?:VPA\s+)?([A-Za-z0-9._\-]{2,})@[A-Za-z0-9]+/i))return cleanName(m[1]);
  const re=/\b(?:from|by|received from|sent by|credited by)\s+([A-Za-z0-9&'.\- ]{2,40}?)(?=\s+(?:on|ref|upi|via|using|to|dated|txn|a\/c|acct|in your|\(|-)|[.;,]|$)/ig;
  let x;while(x=re.exec(t)){const n=x[1].trim();if(/^(your|a\/c|ac|acct|account|bank|the|upi|vpa|imps|neft|rtgs|a|an|linked|mobile)\b/i.test(n)||/^[\d\s*x]+$/i.test(n))continue;return cleanName(n)}
  if(m=t.match(/([A-Za-z0-9._\-]{3,})@[A-Za-z]{2,}/))return cleanName(m[1]);
  if(m=t.match(/\b(NEFT|IMPS|RTGS)[\s\-:\/]+(?:CR[\s\-:\/]+)?(?:[A-Z0-9]{6,}[\s\-:\/]+)?([A-Za-z][A-Za-z &.]{2,40})/i))return cleanName(m[2]);
  return'Unknown';
}
const mkey=m=>m.toLowerCase().replace(/[^a-z0-9]+/g,'').replace(/\d{4,}$/,'').slice(0,24)||'unknown';
function categorize(merchant){
  const key=mkey(merchant);
  if(S.settings.rules[key])return S.settings.rules[key];
  if(/^\d{10}$/.test(merchant.replace(/\D/g,''))&&merchant.replace(/\D/g,'').length===10)return'Transfers';
  const words=merchant.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean),compact=words.join('');
  for(const c of CATS)for(const k of c.k){
    const kk=k.replace(/\s/g,'');
    if(kk.length>=5?compact.includes(kk):words.includes(kk))return c.n;
  }
  return'Uncategorized';
}
function categorizeIn(name,ctx){
  const mk=mkey(name);
  if(S.settings.rules['in:'+mk])return S.settings.rules['in:'+mk];
  const t=(' '+(ctx||'')+' '+name+' ').toLowerCase().replace(/[^a-z0-9]+/g,' ');
  for(const c of INCATS)for(const k of c.k)if(t.includes(' '+k+' ')||(k.length>=6&&t.replace(/ /g,'').includes(k.replace(/ /g,''))))return c.n;
  if(/\b(upi|neft|imps|rtgs|p2a|p2m|vpa|transfer|received|credited)\b/.test(t))return'Sales & customer payments';
  return'Other income';
}
function hash53(str){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return(4294967296*(2097151&h2)+(h1>>>0)).toString(36)}
/* id rules: a UPI/bank reference wins; else SMS = hash of the message text; else statement row = day+amount+merchant (+ _x2, _x3 for repeats inside one statement) */
function mkTxn({ts,amt,merchant,ref,src,key,tm,dir,ctx}){
  const mk=mkey(merchant),isIn=dir==='in';
  const id=ref?(isIn?'ri':'r')+ref:key?key:(isIn?'hi':'h')+[ts,Math.round(amt*100),mk].join('_');
  const t={id,ts,amt,merchant,mk,cat:isIn?categorizeIn(merchant,ctx):categorize(merchant),ref:ref||'',src,tm:!!tm};
  if(isIn)t.dir='in';
  return t;
}
function splitMessages(text){
  text=text.replace(/\r/g,'');
  let chunks=text.split(/\n\s*\n|^\s*#{3,}\s*$/m).map(s=>s.trim()).filter(Boolean);
  const out=[];
  for(const c of chunks){
    const lines=c.split('\n').filter(l=>l.trim());
    const amtLines=lines.filter(l=>/(?:rs\.?|inr|₹)\s*[\d,]+/i.test(l));
    if(lines.length>1&&amtLines.length===lines.length)lines.forEach(l=>out.push(l));else out.push(c);
  }
  return out;
}
function parseSms(text){
  const items=[];let skipped=0;
  for(let msg of splitMessages(text)){
    let fb=null;const hm=msg.match(/^@@\s*(\S+)\s*\n?/);
    if(hm){const d=new Date(hm[1]);if(!isNaN(d))fb=d.getTime();msg=msg.slice(hm[0].length)}
    const t=msg.replace(/\s+/g,' ').trim();
    const am=t.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
    if(!am||/\botp\b/i.test(t)){skipped++;continue}
    const amt=parseFloat(am[1].replace(/,/g,''));
    if(/\b(will be (debited|deducted|credited)|is due|due (on|by)|has requested|requested (rs|inr|money)|collect request|e-?mandate|autopay (set|regist))/i.test(t)){skipped++;continue}
    const debit=/\b(debited|sent|paid|spent|withdrawn|purchase|payment of)\b/i.test(t);
    const credit=!debit&&/\b(credited|received|deposited|refunded|refund of|added to your)\b/i.test(t);
    if(!amt||!(debit||credit)){skipped++;continue}
    const dir=credit?'in':'out';
    const rm=t.match(/(?:ref(?:erence)?(?:\s*(?:no|number))?\.?|upi[:\/ ]+|p2[mp]\/|rrn)\s*:?\s*(\d{9,14})/i);
    const norm=t.toLowerCase().replace(/[^a-z0-9.@\/:-]+/g,' ').trim();
    const dated=getDate(t,-1)!==-1;
    items.push(mkTxn({ts:getDate(t,fb),amt,merchant:dir==='in'?getPayer(t):getMerchant(t),ref:rm?rm[1]:'',src:'sms',key:'m'+hash53(norm),tm:dated&&/\b\d{1,2}:\d{2}/.test(t),dir,ctx:t}));
  }
  return{items,skipped};
}
function parseCsvRows(text){
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(q){if(ch==='"'&&text[i+1]==='"'){cur+='"';i++}else if(ch==='"')q=false;else cur+=ch}
    else if(ch==='"')q=true;
    else if(ch===','||ch==='\t'){row.push(cur);cur=''}
    else if(ch==='\n'){row.push(cur);rows.push(row);row=[];cur=''}
    else if(ch!=='\r')cur+=ch;
  }
  if(cur||row.length){row.push(cur);rows.push(row)}
  return rows.filter(r=>r.some(c=>c.trim()));
}
function parseCsv(text){return parseRows(parseCsvRows(text),'csv')}

/* ----- statement tables (CSV / Excel / PDF) ----- */
const NARR_RE=/(narration|description|details|particulars|remarks|merchant|payee|transaction info)/;
const TYPE_RE=/(dr\s*[\/|]\s*cr|cr\s*[\/|]\s*dr|^type$|txn type|transaction type|^dr\s*\/?\s*cr$)/;
const DR_RE=/(debit|withdrawal|withdrawl|paid out|^dr\.?$|dr amount|money out)/;
const CR_RE=/(credit|deposit|paid in|^cr\.?$|cr amount|money in)/;
function headerCols(cells){
  const h=cells.map(c=>String(c||'').trim().toLowerCase().replace(/\s+/g,' '));
  const fi=(re,not)=>h.findIndex(c=>c&&re.test(c)&&!(not&&not.test(c)));
  let iD=fi(/^(txn |tran |transaction |post(ing)? |value )?date|date$/,/value/);if(iD<0)iD=fi(/date/);
  const iN=fi(NARR_RE),iT=fi(TYPE_RE),iDr=fi(DR_RE,TYPE_RE),iCr=fi(CR_RE,TYPE_RE);
  const iA=h.findIndex((c,i)=>/amount|amt/.test(c)&&i!==iDr&&i!==iCr&&!/balance/.test(c));
  return{iD,iN,iT,iDr,iCr,iA,ok:iD>=0&&iN>=0&&(iDr>=0||iA>=0)};
}
const dateOrNull=s=>{s=String(s||'').trim();if(!/\d/.test(s))return null;const v=getDate(s.replace(/\b([A-Za-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{4})\b/,'$2 $1 $3'),-1);return v===-1?null:v};
const numOf=s=>{const m=String(s||'').replace(/,/g,'').match(/-?\d+(?:\.\d+)?/);return m?parseFloat(m[0]):NaN};
function stmtMerchant(desc){
  const d=desc.replace(/\s+/g,' ').trim();
  if(/\bupi\b/i.test(d)){
    let vpa='',name='';
    const toks=d.split(/[\/\-:|]+/).map(x=>x.trim()).filter(Boolean);
    for(const tk of toks){
      if(tk.includes('@')){vpa=vpa||tk.split('@')[0];continue}
      if(/^(upi|dr|cr|p2m|p2a|p2p|payment|paymen|pay|sent|na|null|to transfer|by transfer|transfer|upiintent|collect|request|ref|txn|rev|reversal|from|to)$/i.test(tk))continue;
      if(/^\d+$/.test(tk.replace(/\s/g,'')))continue;
      if(/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(tk)||/^[A-Z]{4}$/.test(tk))continue;
      if(/\b(bank|bank ltd|bank limited|bank l|payments bank|small finance|ybs|ltd)$/i.test(tk)&&!/account/i.test(tk))continue;
      if(/^(pay|paid|payment|paymen|sent|send)(\s+(by|to|from))?$/i.test(tk))continue;
      if(/[a-z]{2,}/i.test(tk)&&!/^(payment|paid|sent|pay|transfer|upi)\b|\b(from ph|via|payment from|paid to)\b/i.test(tk)){name=cleanName(tk);break}
    }
    if(!vpa){const v=d.match(/([A-Za-z0-9._]{2,})@[A-Za-z]{2,}/);if(v)vpa=v[1]}
    const vName=vpa?cleanName(vpa.replace(/[._\-](payu|razorpay|rzp|paytm|bdsk|billdesk|cashfree|pinelabs|ezetap)\b.*$/i,'').replace(/^(paytm|bharatpe|q)[\-.]?\d+$/i,'')):'';
    if(name&&vName&&!/^\d+$/.test(vName)&&categorize(name)==='Uncategorized'&&categorize(vName)!=='Uncategorized')return{m:vName,vpa};
    if(name)return{m:name,vpa};
    if(vName)return{m:vName,vpa};
  }
  let m=getMerchant(d);
  if(m==='Unknown'||/^(cr|dr)$/i.test(m))m=cleanName(d.replace(/^(upi|imps|neft|rtgs|pos|ecom|nfs|ach|bil|vin)[\/\-\s:]*/i,'').replace(/^(cr|dr)\b[\s\/\-:]*/i,'').replace(/\d{6,}/g,'').split(/[\/\-]/).find(x=>/[a-z]{2}/i.test(x))||'')||'Unknown';
  const v=d.match(/([A-Za-z0-9._]{2,})@[A-Za-z]{2,}/);
  return{m,vpa:v?v[1]:''};
}
function parseRows(rows,src){
  rows=rows.map(r=>r.map(c=>String(c??'')));
  let hi=-1,H=null;
  for(let i=0;i<Math.min(rows.length,150);i++){const c=headerCols(rows[i]);if(c.ok){hi=i;H=c;break}}
  if(hi<0)return{items:[],skipped:rows.length,noTable:true};
  const items=[];let skipped=0;const seen=Object.create(null);
  for(const r of rows.slice(hi+1)){
    if(headerCols(r).ok)continue;
    const ts=dateOrNull(r[H.iD]);
    if(ts===null){continue}
    if(/^(opening|closing|transaction total|total)\b/i.test(String(r[H.iN]||'').trim()))continue;
    let amt=0,dir='out';
    const typeTxt=((H.iT>=0?r[H.iT]:'')+' ').toLowerCase();
    const dv=H.iDr>=0?numOf(r[H.iDr]):NaN,cv=H.iCr>=0&&H.iCr!==H.iDr?numOf(r[H.iCr]):NaN;
    if(dv>0)amt=dv;
    else if(cv>0){amt=cv;dir='in'}
    else if(H.iA>=0){
      const raw=String(r[H.iA]),a=numOf(raw),tag=(typeTxt+' '+raw).toLowerCase();
      if(/\b(cr|credit|c|deposit)\b/.test(tag)){amt=Math.abs(a);dir='in'}
      else if(/\b(dr|debit|withdraw\w*|d)\b/.test(tag)||a<0)amt=Math.abs(a);
    }
    if(!(amt>0)||!isFinite(amt)){skipped++;continue}
    const desc=String(r[H.iN]||'').replace(/\s+/g,' ').trim();
    const rm=desc.match(/\b(\d{12})\b/);
    const sm=stmtMerchant(desc),t=mkTxn({ts,amt:Math.round(amt*100)/100,merchant:sm.m,ref:rm?rm[1]:'',src,dir,ctx:desc});
    if(!t.ref){const n=seen[t.id]=(seen[t.id]||0)+1;if(n>1)t.id+='_x'+n}else if(seen[t.id]){skipped++;continue}else seen[t.id]=1;
    if(dir!=='in'&&t.cat==='Uncategorized'&&!S.settings.rules[t.mk]&&(/^(\+?91)?\d{10}$/.test(sm.vpa)||/\bupi\/p2a\//i.test(desc)||/^(neft|imps|rtgs)\b/i.test(desc)))t.cat='Transfers';
    items.push(t);
  }
  return{items,skipped};
}

/* Excel: parsed in a separate worker that is thrown away afterwards */
function readExcel(buf){
  return new Promise((res,rej)=>{
    let w;try{w=new Worker('lib/xlsx-worker.js')}catch(e){rej(new Error('Excel reader could not start'));return}
    const t=setTimeout(()=>{w.terminate();rej(new Error('That file took too long to read'))},25000);
    w.onmessage=e=>{clearTimeout(t);w.terminate();e.data&&e.data.ok?res(e.data.rows):rej(new Error(e.data&&e.data.error==='locked'?'This Excel file is password-protected. Open it, remove the password (or save as CSV), then import again.':'Could not read that Excel file'))};
    w.onerror=()=>{clearTimeout(t);w.terminate();rej(new Error('Could not read that Excel file'))};
    w.postMessage(buf,[buf]);
  });
}

/* PDF: text is pulled out with pdf.js (no scripts, no fonts, no eval) and rebuilt into table rows */
let pdfjsP=null;
function loadPdfjs(){
  if(!pdfjsP)pdfjsP=import('./lib/pdf.min.js').then(m=>{m.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.js',location.href).href;return m}).catch(e=>{pdfjsP=null;const x=new Error('The PDF reader could not start on this phone ('+(e&&e.message||e)+')');x.name='LoaderError';throw x});
  return pdfjsP;
}
let pdfInline=false;
async function openPdf(pdfjs,buf,password){
  const opts=()=>({data:new Uint8Array(buf.slice(0)),password:password||undefined,isEvalSupported:false,enableScripting:false,enableXfa:false,disableFontFace:true,useSystemFonts:false,stopAtErrors:false});
  try{return await pdfjs.getDocument(opts()).promise}
  catch(e){
    if(!e||e.name==='PasswordException'||e.name==='InvalidPDFException'||pdfInline)throw e;
    /* the background worker failed: run the reader directly on the page instead */
    try{await import('./lib/pdf.worker.min.js');pdfInline=true}catch(e2){throw e}
    return await pdfjs.getDocument(opts()).promise;
  }
}
async function pdfLines(buf,password){
  const pdfjs=await loadPdfjs();
  const doc=await openPdf(pdfjs,buf,password);
  const lines=[];
  try{
    for(let p=1;p<=Math.min(doc.numPages,60);p++){
      const page=await doc.getPage(p),tc=await page.getTextContent();
      const its=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str.trim(),x0:i.transform[4],x1:i.transform[4]+(i.width||0),y:i.transform[5],h:Math.abs(i.transform[3])||8}));
      its.sort((a,b)=>b.y-a.y||a.x0-b.x0);
      const pl=[];
      for(const it of its){const L=pl.find(l=>Math.abs(l.y-it.y)<=Math.max(2,it.h*0.35));if(L)L.items.push(it);else pl.push({y:it.y,items:[it]})}
      pl.sort((a,b)=>b.y-a.y);
      for(const l of pl){
        l.items.sort((a,b)=>a.x0-b.x0);
        const cells=[];
        for(const it of l.items){const c=cells[cells.length-1];if(c&&it.x0-c.x1<Math.max(3,it.h*0.45)){c.s+=(it.x0-c.x1>0.8?' ':'')+it.s;c.x1=Math.max(c.x1,it.x1)}else cells.push({...it})}
        lines.push({page:p,y:l.y,h:Math.max(...l.items.map(i=>i.h)),cells});
      }
      page.cleanup();
    }
  }finally{doc.destroy()}
  return lines;
}
function pdfToRows(lines){
  let cols=null,H=null,headerSent=false;const rows=[],dated=[],loose=[];
  const center=c=>(c.x0+c.x1)/2;
  for(const ln of lines){
    const names=ln.cells.map(c=>c.s),hc=headerCols(names);
    if(hc.ok){cols=ln.cells.map(c=>({x0:c.x0,x1:c.x1,c:center(c)}));H=hc;if(!headerSent){rows.push(names);headerSent=true}continue}
    if(!cols)continue;
    const row=Array(cols.length).fill('');
    for(const c of ln.cells){
      let best=0,bd=1e9;
      cols.forEach((k,i)=>{const d=Math.min(Math.abs(center(c)-k.c),Math.abs(c.x1-k.x1),Math.abs(c.x0-k.x0));if(d<bd){bd=d;best=i}});
      /* words never belong in an amount column - they're a piece of the description that sits further right */
      if([H.iDr,H.iCr,H.iA].includes(best)&&H.iN>=0&&!/^[-+]?[\d,]+(\.\d+)?\s*(dr|cr)?\.?$/i.test(c.s.trim()))best=H.iN;
      row[best]=row[best]?row[best]+' '+c.s:c.s;
    }
    if(dateOrNull(row[H.iD])!==null){const r={row,page:ln.page,y:ln.y,h:ln.h,parts:row[H.iN]?[{y:ln.y,s:row[H.iN]}]:[]};dated.push(r);rows.push(r)}
    else if(row[H.iN]&&row.filter(Boolean).length===1&&row[H.iN].length<120&&!/page \d|statement|balance|total|opening|closing|legend/i.test(row[H.iN]))loose.push({page:ln.page,y:ln.y,h:ln.h,s:row[H.iN]});
  }
  /* a wrapped description line belongs to whichever dated row it sits closest to - some banks put it above the date, some below */
  for(const l of loose){
    let best=null,bd=1e9;
    for(const r of dated){if(r.page!==l.page)continue;const d=Math.abs(r.y-l.y);if(d<bd||(d===bd&&r.y>l.y)){bd=d;best=r}}
    if(best&&bd<=Math.max(l.h,best.h)*3.2)best.parts.push({y:l.y,s:l.s});
  }
  return rows.map(r=>{if(Array.isArray(r))return r;const out=r.row.slice();out[H.iN]=r.parts.sort((a,b)=>b.y-a.y).map(p=>p.s).join(' ');return out});
}
async function parsePdf(buf,password){
  const lines=await pdfLines(buf,password);
  if(!lines.length)return{items:[],skipped:0,noText:true};
  const r=parseRows(pdfToRows(lines),'pdf');
  if(r.items.length||!r.noTable)return r;
  const s=parseSms(lines.map(l=>l.cells.map(c=>c.s).join(' ')).join('\n'));
  s.items.forEach(t=>t.src='pdf');
  return s.items.length?s:r;
}

/* ---------- duplicates ---------- */
const STMT=['csv','xls','pdf'];
function knownIds(){const k=new Set();all().forEach(x=>{k.add(x.id);(x.al||[]).forEach(a=>k.add(a))});return k}
function looksSame(t,x){
  if((t.dir||'out')!==(x.dir||'out')||dayKey(t.ts)!==dayKey(x.ts)||Math.abs(t.amt-x.amt)>=0.01)return false;
  if(t.ref&&x.ref&&t.ref!==x.ref)return false;               // two different bank references = two payments
  if(t.tm&&x.tm&&Math.abs(t.ts-x.ts)>180e3)return false;     // both have a time and they're >3 min apart
  if(STMT.includes(t.src)&&STMT.includes(x.src))return false; // statements never repeat a row
  return true;
}
function classify(list){
  const known=knownIds(),gone=new Set(S.settings.gone||[]),ids=new Set(),out={fresh:[],maybe:[],deleted:[],restore:null,known:0,dupInBatch:0},used=new Set();
  for(const t of list){
    if(ids.has(t.id)){out.dupInBatch++;continue}ids.add(t.id);
    if(known.has(t.id)){out.known++;continue}
    if(gone.has(t.id)){out.deleted.push(t);continue}
    const x=all().find(x=>!used.has(x.id)&&looksSame(t,x));
    if(x){used.add(x.id);t._add=false;out.maybe.push({t,x})}else out.fresh.push(t);
  }
  return out;
}

/* ---------- recent activity ---------- */
const LOG_KINDS=['import','add','delete','undo','restore','wipe'];
const okId=a=>typeof a==='string'&&/^[A-Za-z0-9_.\-]{1,80}$/.test(a);
function cleanLog(list){
  if(!Array.isArray(list))return[];
  return list.slice(-150).map(e=>{
    if(!e||!LOG_KINDS.includes(e.kind))return null;
    return{id:String(e.id||'').replace(/[^a-z0-9]/gi,'').slice(0,30)||'a'+Math.random().toString(36).slice(2),at:+e.at||0,kind:e.kind,
      src:SAFE_SRC.includes(e.src)?e.src:'',label:String(e.label||'').slice(0,80),
      ids:Array.isArray(e.ids)?e.ids.filter(okId).slice(0,3000):[],items:Array.isArray(e.items)?e.items.slice(0,3000).map(cleanTxn).filter(Boolean):[],
      n:Math.max(0,+e.n||0),total:Math.max(0,+e.total||0),skipped:Math.max(0,+e.skipped||0),back:Math.max(0,+e.back||0),
      ref:String(e.ref||'').replace(/[^a-z0-9]/gi,'').slice(0,30),undone:!!e.undone,restored:!!e.restored};
  }).filter(Boolean);
}
function logAct(e){e.id='a'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);e.at=Date.now();e.ids=e.ids||[];e.items=e.items||[];S.log.push(e);if(S.log.length>150)S.log=S.log.slice(-150);schedule();return e}
const snap=t=>{const c={...t};delete c._add;return c};
function forget(ids){const g=new Set(ids);S.settings.gone=(S.settings.gone||[]).filter(x=>!g.has(x));markSettings()}
function remember(list){S.settings.gone=[...(S.settings.gone||[]),...list.flatMap(t=>[t.id,...(t.al||[])])].slice(-3000);markSettings()}
/* every payment you deleted (and haven't restored), with the action that deleted it */
function deletedMap(){
  const g=new Set(S.settings.gone||[]),m=new Map();
  S.log.forEach(e=>{if((e.kind==='delete'||e.kind==='undo')&&!e.restored)e.items.forEach(t=>{[t.id,...(t.al||[])].forEach(id=>{if(g.has(id)&&!S.txns[t.id])m.set(id,{t,e})})})});
  return m;
}
const fmtWhen=ts=>{const d=new Date(ts);let h=d.getHours(),ap=h>=12?'pm':'am';h=h%12||12;const t=h+':'+pad(d.getMinutes())+' '+ap;const dk=dayKey(ts);
  if(dk===dayKey(Date.now()))return'today at '+t;if(dk===dayKey(Date.now()-864e5))return'yesterday at '+t;return fmtDay(ts)+' at '+t};
const onWhen=ts=>{const w=fmtWhen(ts);return/^(today|yesterday)/.test(w)?w[0].toUpperCase()+w.slice(1):'On '+w};
const SRC_NAME={sms:'SMS',pdf:'PDF statement',xls:'Excel statement',csv:'CSV statement',manual:'manual entry',sample:'sample data'};
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

/* ---------- calculations ---------- */
const all=()=>Object.values(S.txns);
const isIn=t=>t.dir==='in';
const outs=a=>a.filter(t=>!isIn(t)),ins=a=>a.filter(isIn);
const inMonth=ym=>all().filter(t=>ymOf(t.ts)===ym);
const sumBy=(arr,f)=>{const o={};arr.forEach(t=>{const k=f(t);o[k]=(o[k]||0)+t.amt});return o};
const total=a=>a.reduce((s,t)=>s+t.amt,0);
const nowYm=()=>ymOf(Date.now());
const pct=(a,b)=>b>0?Math.round((a-b)/b*100):null;
const signed=n=>(n>=0?'+':'−')+inr(Math.abs(n)).replace('-','');
function monthStats(ym){
  const mt=inMonth(ym),txs=outs(mt),inTxs=ins(mt),spent=total(txs),received=total(inTxs),cats=sumBy(txs,t=>t.cat);
  const [y,m]=ym.split('-').map(Number),dim=new Date(y,m,0).getDate();
  const cur=ym===nowYm(),day=cur?new Date().getDate():dim,left=Math.max(dim-day,0);
  const limit=+S.settings.total||0,proj=cur?spent/Math.max(day,1)*dim:spent;
  return{txs,inTxs,spent,received,cats,dim,day,left,limit,proj,cur};
}
function alertsFor(ym){
  const st=monthStats(ym),A=[],w=+S.settings.warnAt||80;
  if(st.limit>0){
    const p=st.spent/st.limit*100;
    if(p>=100)A.push({k:'bad',t:`You've crossed your overall monthly limit: ${inr(st.spent)} of ${inr(st.limit)}.`});
    else if(p>=w)A.push({k:'warn',t:`${Math.round(p)}% of your overall limit is used (${inr(st.spent)} of ${inr(st.limit)}).${st.cur&&st.left?` Roughly ${inr((st.limit-st.spent)/st.left)}/day to stay within it.`:''}`});
    else if(st.cur&&st.proj>st.limit*1.05&&st.day>=5)A.push({k:'warn',t:`At this pace you'll end the month near ${inr(st.proj)}, above your ${inr(st.limit)} limit.`});
  }
  CATS.forEach(c=>{
    const b=+S.settings.budgets[c.n]||0;if(!b)return;const s=st.cats[c.n]||0,p=s/b*100;
    if(p>=100)A.push({k:'bad',t:s-b>=1?`${c.n}: over budget by ${inr(s-b)} (${inr(s)} / ${inr(b)}).`:`${c.n}: budget fully used (${inr(b)}). Anything more goes over.`});
    else if(p>=w)A.push({k:'warn',t:`${c.n}: ${Math.round(p)}% of budget used (${inr(s)} / ${inr(b)}).`});
    else if(st.cur&&st.day>=7&&st.proj>0&&s/st.day*st.dim>b*1.1)A.push({k:'warn',t:`${c.n}: on pace to cross its ${inr(b)} budget (projected ${inr(s/st.day*st.dim)}).`});
  });
  return A.sort((a,b)=>(a.k==='bad'?0:1)-(b.k==='bad'?0:1));
}

/* ---------- report periods ---------- */
function weekStart(ts){const d=new Date(ts);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
const WEEK=7*864e5;
let repMode='week',repOff=0,repFrom='',repTo='';
function periodOf(mode,off){
  const now=Date.now();
  if(mode==='week'){const s=weekStart(now)+off*WEEK;return{mode,s,e:s+WEEK,word:'week',label:`${fmtDay(s)} – ${fmtDay(s+WEEK-864e5)}${off===0?' · this week':''}`,cur:off===0,prev:o=>periodOf('week',off-o)}}
  if(mode==='month'){const ym=shiftYm(nowYm(),off),[y,m]=ym.split('-').map(Number);const s=new Date(y,m-1,1).getTime();return{mode,s,e:new Date(y,m,1).getTime(),word:'month',label:monthLabel(ym)+(off===0?' · this month':''),cur:off===0,prev:o=>periodOf('month',off-o)}}
  const d0=new Date();const f=repFrom||dayKey(new Date(d0.getFullYear(),d0.getMonth(),1).getTime()),t=repTo||dayKey(now);
  let s=new Date(f+'T00:00:00').getTime(),e=new Date(t+'T00:00:00').getTime()+864e5;if(!(s<e))[s,e]=[e-864e5,s+864e5];
  const len=e-s;return{mode,s,e,word:'period',label:`${fmtDay(s)} – ${fmtDay(e-864e5)}`,cur:s<=now&&now<e,prev:o=>({s:s-len*o,e:e-len*o})};
}
function repData(P){
  const inP=(a,b)=>all().filter(t=>t.ts>=a&&t.ts<b);
  const txs=inP(P.s,P.e),out=outs(txs),inn=ins(txs),q=P.prev(1),pt=inP(q.s,q.e);
  const n=P.mode==='custom'?1:4,hist=[...Array(n)].map((_,i)=>{const r=P.prev(i+1);return outs(inP(r.s,r.e))});
  const avg={};CATS.forEach(c=>{avg[c.n]=hist.reduce((s,h)=>s+total(h.filter(t=>t.cat===c.n)),0)/n});
  return{P,txs,out,inn,spent:total(out),received:total(inn),prevSpent:total(outs(pt)),prevReceived:total(ins(pt)),avg,avgSpent:hist.reduce((s,h)=>s+total(h),0)/n,histN:n,
    cats:sumBy(out,t=>t.cat),incats:sumBy(inn,t=>t.cat)};
}
function insights(D){
  const P=D.P,w=P.word,out=[];
  if(!D.out.length)return[];
  if(D.prevSpent>0){const d=pct(D.spent,D.prevSpent);
    out.push(d>10?`Spending is up ${d}% on the previous ${w} (${inr(D.spent)} vs ${inr(D.prevSpent)}).`:d<-10?`Nice - spending is down ${-d}% on the previous ${w} (${inr(D.spent)} vs ${inr(D.prevSpent)}).`:`Spending is about the same as the previous ${w} (${inr(D.spent)} vs ${inr(D.prevSpent)}).`)}
  const usual=D.histN>1?'your usual':'the previous '+w+"'s";
  CATS.map(c=>({n:c.n,s:D.cats[c.n]||0,a:D.avg[c.n]})).filter(x=>x.a>0&&x.s>x.a*1.3&&x.s-x.a>300).sort((a,b)=>(b.s-b.a)-(a.s-a.a)).slice(0,3)
    .forEach(x=>out.push(`Slow down on ${x.n}: ${inr(x.s)} this ${w} against ${usual} ${inr(x.a)} (+${inr(x.s-x.a)}).`));
  const mer={};D.out.forEach(t=>{(mer[t.merchant]=mer[t.merchant]||{n:0,s:0}).n++;mer[t.merchant].s+=t.amt});
  Object.entries(mer).filter(([,v])=>v.n>=(w==='week'?4:8)).sort((a,b)=>b[1].s-a[1].s).slice(0,2).forEach(([k,v])=>out.push(`${k} showed up ${v.n} times, ${inr(v.s)} in total. Worth batching?`));
  const small=D.out.filter(t=>t.amt<200);if(small.length>=8)out.push(`${small.length} small payments under ₹200 added up to ${inr(total(small))}.`);
  if(D.received>0){const net=D.received-D.spent;out.push(net>=0?`You kept ${inr(net)} this ${w}: ${inr(D.received)} came in and ${inr(D.spent)} went out.`:`More went out than came in this ${w}: ${signed(net)} net.`)}
  if(P.cur&&P.mode!=='custom'){const st=monthStats(nowYm());if(st.limit>0&&st.left>0)out.push(st.spent<st.limit?`To stay within your monthly limit you can spend about ${inr((st.limit-st.spent)/st.left)}/day for the remaining ${st.left} days.`:`You're past your monthly limit, with ${st.left} days left in the month.`)}
  const days=new Set(D.out.map(t=>dayKey(t.ts))),elapsed=Math.max(1,Math.round((Math.min(Date.now(),P.e)-P.s)/864e5+0.49));
  if(elapsed-days.size>0&&elapsed<=62)out.push(`${elapsed-days.size} no-spend ${elapsed-days.size===1?'day':'days'} this ${w}.`);
  const big=[...D.out].sort((a,b)=>b.amt-a.amt)[0];if(big)out.push(`Biggest single payment: ${inr(big.amt)} to ${big.merchant} (${big.cat}).`);
  return out;
}

/* ---------- sample data ---------- */
function loadSample(){
  let seed=7;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const T=[['Swiggy',90,520,5],['Zomato',120,600,3],['Blinkit',150,900,4],['Zepto',100,700,3],['Uber',90,420,3],['Rapido',40,160,3],['Amazon',299,3200,2],['Myntra',500,2500,1],['Airtel',299,799,0.3],['Netflix',199,649,0.15],['BookMyShow',300,900,0.4],['Apollo Pharmacy',120,900,0.7],['Indian Oil',500,2000,0.8],['Starbucks',180,520,1.4],['Ramesh Kirana',80,600,1.2],['9876501234',200,2500,0.7],['Chai Point',30,120,1.5]];
  const now=Date.now();let n=0;
  for(let d=0;d<45;d++){
    const base=new Date(now-d*864e5);
    T.forEach(([m,lo,hi,wt])=>{
      if(rnd()<wt/6){const ts=new Date(base.getFullYear(),base.getMonth(),base.getDate(),8+Math.floor(rnd()*13),Math.floor(rnd()*60)).getTime();
        if(ts>now)return;
        const t=mkTxn({ts,amt:Math.round(lo+rnd()*(hi-lo)),merchant:m,ref:'',src:'sample'});t.id='s'+(n++)+'_'+t.id;S.txns[t.id]=t;markTx(ts)}
    });
  }
  [['Sharma Traders',2000,15000,0.7],['Gupta Enterprises',1500,9000,0.5],['Walk-in customer',150,1800,2.2],['Amazon refund',200,900,0.15]].forEach(([m,lo,hi,wt])=>{
    for(let d=0;d<45;d++){if(rnd()<wt/6){const b0=new Date(now-d*864e5),ts=new Date(b0.getFullYear(),b0.getMonth(),b0.getDate(),10+Math.floor(rnd()*9),Math.floor(rnd()*60)).getTime();if(ts>now)continue;
      const t=mkTxn({ts,amt:Math.round(lo+rnd()*(hi-lo)),merchant:m,ref:'',src:'sample',dir:'in',ctx:m.includes('refund')?'refund':'upi'});t.id='s'+(n++)+'_'+t.id;S.txns[t.id]=t;markTx(ts)}}
  });
  toast('Sample data added');
}
const hasSample=()=>all().some(t=>t.src==='sample');
function removeSample(){all().filter(t=>t.src==='sample').forEach(t=>{delete S.txns[t.id];markTx(t.ts)});toast('Sample data removed');render()}

/* ---------- views ---------- */
let homeMode='out',histDir='all',manualDir='out',pendingLabel='',pendingSrc='sms',tab='home',viewYm=nowYm(),histFilter='',histUncat=false,pending=[],pasteDraft='',pendingSkipped=0;
const inAmt=t=>`<b style="color:${isIn(t)?'var(--ok)':'inherit'}">${isIn(t)?'+':''}${inr(t.amt)}</b>`;
const seg=(act,val,cur,label,extra='')=>`<span class="chip ${val===cur?'on':''}" data-act="${act}" data-m="${val}" ${extra}>${label}</span>`;
function barCls(p,w){return p>=100?'b':p>=w?'w':''}
function monthNav(){return`<div class="row" style="margin-bottom:10px"><button class="g" data-act="mprev">◀</button><div class="sp" style="text-align:center;font-weight:600">${monthLabel(viewYm)}</div><button class="g" data-act="mnext" ${viewYm>=nowYm()?'disabled style="opacity:.3"':''}>▶</button></div>`}

function viewHome(){
  const st=monthStats(viewYm),w=+S.settings.warnAt||80;
  let h=monthNav();
  if(!isStandalone())h+=`<div class="alert info small"><b>Install:</b> tap the Share button in Safari → <b>Add to Home Screen</b>, then open Spendlog from its icon. Data added here in Safari stays separate from the installed app.</div>`;
  if(hasSample())h+=`<div class="alert info small">You're looking at <b>sample data</b> so you can try things out. Remove it anytime in Settings.</div>`;
  if(!all().length){
    return h+`<div class="card" style="text-align:center;padding:26px 16px"><div style="font-size:34px">🧾</div><p><b>Nothing recorded yet</b></p><p class="mute small">Paste your bank's UPI SMS, or import a statement. Money going out and coming in is sorted into categories automatically.</p><button class="p" data-tab="add">Add payments</button> <button data-act="sample">Try with sample data</button></div>`;
  }
  const net=st.received-st.spent;
  h+=`<div class="card" style="display:flex;text-align:center;padding:12px 6px">
    <div class="sp"><div class="small mute">Money in</div><b style="color:var(--ok);font-size:17px">+${inr(st.received)}</b></div>
    <div class="sp" style="border-left:1px solid var(--line);border-right:1px solid var(--line)"><div class="small mute">Money out</div><b style="font-size:17px">${inr(st.spent)}</b></div>
    <div class="sp"><div class="small mute">Net</div><b style="font-size:17px;color:${net>=0?'var(--ok)':'var(--bad)'}">${signed(net)}</b></div></div>`;
  h+=`<div style="margin:12px 0 10px">${seg('homemode','out',homeMode,'Money out (debits)')}${seg('homemode','in',homeMode,'Money in (credits)')}</div>`;
  if(homeMode==='in'){
    const prevIn=total(ins(inMonth(shiftYm(viewYm,-1))));
    h+=`<div class="card"><div class="mute small">Received in ${monthLabel(viewYm)}</div><div class="big" style="color:var(--ok)">+${inr(st.received)}</div><div class="small mute">${st.inTxs.length} credit${st.inTxs.length===1?'':'s'}${prevIn?` · last month +${inr(prevIn)}${pct(st.received,prevIn)!==null?` (${pct(st.received,prevIn)>0?'+':''}${pct(st.received,prevIn)}%)`:''}`:''}</div></div>`;
    if(!st.inTxs.length)return h+`<div class="card mute small">No money in recorded for this month. Credit SMS (e.g. "Rs 2,000 credited to your a/c… from …") and the Credit column of statements are picked up automatically.</div>`+recentAct();
    const ic=sumBy(st.inTxs,t=>t.cat),mx=Math.max(...Object.values(ic),1);
    h+=`<h2>Where it came from</h2><div class="card">`+INCATS.filter(c=>ic[c.n]).sort((a,b)=>ic[b.n]-ic[a.n]).map(c=>`<div style="margin-bottom:12px"><div class="row"><span class="dot" style="background:${c.c}"></span><span class="sp">${esc(c.n)}</span><b>${inr(ic[c.n])}</b></div><div class="bar"><i style="width:${ic[c.n]/mx*100}%;background:${c.c}"></i></div></div>`).join('')+`</div>`;
    const pay={};st.inTxs.forEach(t=>{(pay[t.merchant]=pay[t.merchant]||{n:0,s:0}).n++;pay[t.merchant].s+=t.amt});
    h+=`<h2>Top payers</h2><div class="card"><table>${Object.entries(pay).sort((a,b)=>b[1].s-a[1].s).slice(0,8).map(([k,v])=>`<tr><td>${esc(k)} <span class="small mute">· ${v.n}×</span></td><td><b>${inr(v.s)}</b></td></tr>`).join('')}</table></div>`;
    return h+recentAct();
  }
  const p=st.limit?st.spent/st.limit*100:0;
  h+=`<div class="card"><div class="mute small">Spent in ${monthLabel(viewYm)}</div><div class="big">${inr(st.spent)}</div>`;
  if(st.limit){
    h+=`<div class="bar ${barCls(p,w)}"><i style="width:${Math.min(p,100)}%"></i></div><div class="row small mute" style="margin-top:6px"><span class="sp">${Math.round(p)}% of ${inr(st.limit)} limit</span><span>${st.spent<=st.limit?inr(st.limit-st.spent)+' left':inr(st.spent-st.limit)+' over'}</span></div>`;
    if(st.cur)h+=`<div class="small mute" style="margin-top:6px">On this pace: ~${inr(st.proj)} by month end${st.left&&st.spent<st.limit?` · safe spend ${inr((st.limit-st.spent)/st.left)}/day`:''}</div>`;
  }
  h+='</div>';
  const A=alertsFor(viewYm);
  if(A.length){h+=A.map(a=>`<div class="alert ${a.k}">${a.k==='bad'?'🚨':'⚠️'} ${esc(a.t)}</div>`).join('')}
  else if(st.txs.length&&st.cur)h+=`<div class="alert info">✅ All good - nothing close to its limit.</div>`;
  h+=`<h2>By category</h2><div class="card">`;
  const rows=CATS.filter(c=>(st.cats[c.n]||0)>0||(+S.settings.budgets[c.n]>0)).sort((a,b)=>(st.cats[b.n]||0)-(st.cats[a.n]||0));
  rows.forEach(c=>{
    const s=st.cats[c.n]||0,b=+S.settings.budgets[c.n]||0,pp=b?s/b*100:0;
    h+=`<div style="margin-bottom:12px"><div class="row"><span class="dot" style="background:${c.c}"></span><span class="sp">${esc(c.n)}</span><b>${inr(s)}</b><span class="mute small">${b?'/ '+inr(b):''}</span></div>${b?`<div class="bar ${barCls(pp,w)}"><i style="width:${Math.min(pp,100)}%"></i></div>`:''}</div>`;
  });
  const unc=st.cats['Uncategorized']?st.txs.filter(t=>t.cat==='Uncategorized').length:0;
  if(unc)h+=`<button class="g" data-act="review">Review ${unc} uncategorized →</button>`;
  h+='</div>';
  return h+recentAct();
}
function recentAct(){
  const R=[...S.log].reverse().slice(0,3);
  return R.length?`<h2>Recent activity</h2><div class="card" style="padding:6px 14px">${R.map(e=>actCard(e,true)).join('')}<button class="g" data-act="seeact" style="margin-top:4px">See all, undo or restore →</button></div>`:'';
}

const catOptions=dir=>'<option value="">Auto</option>'+catsFor(dir).map(c=>`<option>${esc(c.n)}</option>`).join('');
function viewAdd(){
  const today=dayKey(Date.now());
  return`<h2 style="margin-top:6px">Paste bank SMS</h2><div class="card">
<textarea id="paste" placeholder="Paste one or many bank messages here (debits and credits), e.g.&#10;Rs.450.00 debited from A/c XX1234 on 21-12-26 to VPA swiggy@icici (UPI Ref No 123456789012)">${esc(pasteDraft)}</textarea>
<div class="row" style="margin-top:8px"><button class="p" data-act="parse">Read messages</button><span class="small mute">Money out and money in are both read. OTPs and reminders are ignored, duplicates skipped.</span></div></div>
<div id="preview"></div>
<h2>Import a file</h2><div class="card"><p class="small mute" style="margin-top:0">A bank statement (PDF, Excel .xls/.xlsx or CSV), or the text file your iPhone Shortcut collects (see Settings).</p><input type="file" id="file" accept=".pdf,.xls,.xlsx,.csv,.tsv,.txt,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain"><div id="filemsg"></div></div>
<h2>Add manually</h2><div class="card">
<div style="margin-bottom:6px">${seg('mdir','out',manualDir,'Money out','id="md-out"')}${seg('mdir','in',manualDir,'Money in','id="md-in"')}</div>
<div class="row"><div class="sp"><label style="margin-top:0">Amount (₹)</label><input id="m-amt" type="number" inputmode="decimal"></div><div class="sp"><label style="margin-top:0">Date</label><input id="m-date" type="date" value="${today}"></div></div>
<label id="m-who">${manualDir==='in'?'Received from':'Paid to'}</label><input id="m-merch" placeholder="${manualDir==='in'?'e.g. Sharma Traders':'e.g. Chai wala'}">
<label>Category (auto if left on Auto)</label><select id="m-cat">${catOptions(manualDir)}</select>
<div style="margin-top:12px"><button class="p" data-act="manual" id="m-go">${manualDir==='in'?'Add money in':'Add spend'}</button></div></div>`;
}
const EMPTY_C=()=>({fresh:[],maybe:[],deleted:[],restore:null,known:0,dupInBatch:0});
let C=EMPTY_C();
function setPending(items,skipped){pending=items;pendingSkipped=skipped;C=classify(items);if(C.deleted.length)setTimeout(askDeleted,60)}
/* the "you deleted this before" question */
function askDeleted(){
  const dm=deletedMap(),N=C.deleted.length;if(!N)return;
  const infos=C.deleted.map(t=>dm.get(t.id)).filter(Boolean);
  const entries=[...new Set(infos.map(i=>i.e))];
  const what=pendingSrc==='sms'?(pendingLabel==='Pasted messages'?'paste':'file'):'statement';
  const others=C.fresh.length+C.maybe.length;
  let title,body='';
  const e=entries[0];
  if(entries.length===1&&e.kind==='undo'){
    const imp=S.log.find(x=>x.id===e.ref);
    title=N===1?'You removed this payment before':`You removed these ${N} payments before`;
    body=`<p>${imp?`<b>${esc(onWhen(imp.at))}</b>, you added payments from <b>${esc(e.label||'an import')}</b>. `:''}<b>${esc(onWhen(e.at))}</b>, you <b>undid that import</b>, which removed ${plural(e.n,'payment')}.</p><p>This ${what} contains <b>${N===1?'one of those payments':N+' of those payments'}</b> again.</p>`;
  }else{
    title=N===1?'You deleted this payment before':`You deleted ${N} of these payments before`;
    body=`<p>This ${what} has ${N===1?'a payment':N+' payments'} that you deleted earlier:</p><div class="card" style="padding:4px 12px">`+
      C.deleted.slice(0,8).map(t=>{const i=dm.get(t.id);return`<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><div class="sp"><div>${esc(t.merchant)} · paid ${fmtDay(t.ts)}</div><div class="small mute">Deleted ${esc(i?fmtWhen(i.e.at):'earlier')}</div></div><b>${inr(t.amt)}</b></div>`}).join('')+
      (N>8?`<div class="small mute" style="padding:7px 0">…and ${N-8} more</div>`:'')+'</div>';
  }
  if(others)body+=`<p class="small mute">The other ${plural(others,'new payment')} in this ${what} ${others===1?'is':'are'} not affected.</p>`;
  askBox(title,body+`<p style="font-weight:600">Do you want to add ${N===1?'it':'them'} back?</p>`,
    N===1?'Yes, add it back':`Yes, add all ${N} back`,N===1?'No, keep it deleted':'No, keep them deleted',
    ()=>{C.restore=true;renderPreview()},()=>{C.restore=false;renderPreview()});
}
function renderPreview(){
  const el=$('#preview');if(!el)return;
  if(!pending.length&&!pendingSkipped){el.innerHTML='';return}
  const row=t=>`<div class="sp"><div>${esc(t.merchant)}</div><div class="small mute">${fmtDay(t.ts)}${t.tm?' · '+new Date(t.ts).toTimeString().slice(0,5):''}</div></div>`;
  const sel=t=>`<select data-pi="${pending.indexOf(t)}" style="width:auto;max-width:140px">${catsFor(t.dir).map(c=>`<option ${c.n===t.cat?'selected':''}>${esc(c.n)}</option>`).join('')}</select>`;
  const skippedTxt=[C.known?`${C.known} already saved`:'',C.dupInBatch?`${C.dupInBatch} repeated in this file`:'',pendingSkipped?`${pendingSkipped} not payments`:''].filter(Boolean).join(' · ');
  const fo=C.fresh.filter(t=>!isIn(t)),fi=C.fresh.filter(isIn);
  let h=`<div class="card"><b>${C.fresh.length} new payment${C.fresh.length===1?'':'s'}</b>${C.fresh.length?`<div class="small mute">${fo.length} money out (${inr(total(fo))}) · <span style="color:var(--ok)">${fi.length} money in (+${inr(total(fi))})</span></div>`:''}${skippedTxt?`<div class="small mute">Skipped: ${skippedTxt}</div>`:''}`;
  C.fresh.slice(0,80).forEach(t=>{h+=`<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">${row(t)}${sel(t)}${inAmt(t)}</div>`});
  if(C.fresh.length>80)h+=`<div class="small mute" style="padding-top:8px">…and ${C.fresh.length-80} more (all will be added)</div>`;
  if(C.maybe.length){
    h+=`<div style="margin-top:14px"><b>${C.maybe.length} possible duplicate${C.maybe.length===1?'':'s'}</b><div class="small mute">Same day and amount as a payment you already have. Left unticked, they're treated as the same payment and skipped.</div></div>`;
    C.maybe.forEach((m,i)=>{h+=`<label class="row" style="padding:8px 0;border-bottom:1px solid var(--line);color:var(--ink);margin:0;font-size:15px"><input type="checkbox" data-mi="${i}" ${m.t._add?'checked':''} style="width:auto">${row(m.t)}<b>${inr(m.t.amt)}</b></label><div class="small mute" style="margin:-4px 0 6px 28px">Matches: ${esc(m.x.merchant)} · ${fmtDay(m.x.ts)} · from ${esc(m.x.src)}</div>`});
  }
  if(C.deleted.length){
    const N=C.deleted.length;
    h+=`<div class="alert ${C.restore?'info':'warn'} small" style="margin-top:12px">${C.restore===true?`🔁 ${plural(N,'payment')} you deleted earlier will be <b>added back</b>.`:C.restore===false?`🗑️ ${plural(N,'payment')} you deleted earlier will <b>stay deleted</b>.`:`${plural(N,'payment')} in here ${N===1?'was':'were'} deleted by you earlier.`} <button class="g" data-act="askdel" style="padding:2px 4px">${C.restore===null?'Decide':'Change'}</button></div>`;
  }
  const prev=pendingLabel&&pendingLabel!=='Pasted messages'?[...S.log].reverse().find(e=>e.kind==='import'&&e.label===pendingLabel):null;
  if(prev&&!C.fresh.length&&!C.maybe.length&&!C.deleted.length)h+=`<div class="alert info small" style="margin-top:12px">You already added <b>${esc(pendingLabel)}</b> ${esc(fmtWhen(prev.at))}. Everything in it is already saved, so nothing will change.</div>`;
  const n=C.fresh.length+C.maybe.filter(m=>m.t._add).length+(C.restore?C.deleted.length:0);
  h+=n?`<div style="margin-top:12px"><button class="p" data-act="commit">Add ${n}</button> <button data-act="cancel">Cancel</button></div>`:`<div style="margin-top:10px">${C.maybe.length||C.deleted.length?'<button class="p" data-act="commit">Done</button> ':''}<button data-act="cancel">Close</button></div>`;
  el.innerHTML=h+'</div>';
}

let histMode='pay';
function actItems(e){return e.items.length?e.items:e.ids.map(id=>S.txns[id]).filter(Boolean)}
function actCard(e,compact){
  const src=SRC_NAME[e.src]||'';const lab=e.label?`“${esc(e.label)}”`:'';
  let icon,title,sub=[],btn='';
  switch(e.kind){
    case'import':icon='📥';
      title=`Added ${plural(e.n,'payment')} from ${e.src==='sms'?(e.label==='Pasted messages'?'pasted SMS':'SMS file '+lab):esc(src)+' '+lab}`;
      sub.push(inr(e.total));if(e.skipped)sub.push(`${e.skipped} skipped (already saved or deleted)`);if(e.back)sub.push(`${e.back} deleted earlier, added back`);if(e.undone)sub.push('<b>undone</b>');
      if(!e.undone&&e.ids.some(id=>S.txns[id]))btn=`<button data-act="undoimp" data-eid="${esc(e.id)}">Undo this import</button>`;break;
    case'add':icon='✍️';title=`Added by hand: ${esc(e.label)}`;sub.push(inr(e.total));break;
    case'delete':{icon='🗑️';const t=e.items[0];title=`Deleted a payment: ${esc(e.label)}`;sub.push(inr(e.total));if(t)sub.push('paid '+fmtDay(t.ts));if(e.restored)sub.push('<b>restored</b>');
      if(!e.restored&&e.items.some(t=>!S.txns[t.id]))btn=`<button data-act="restore" data-eid="${esc(e.id)}">Restore</button>`;break}
    case'undo':icon='↩️';title=`Undid import of ${e.src==='sms'&&e.label==='Pasted messages'?'pasted SMS':lab||'an import'}`;sub.push(`${plural(e.n,'payment')} removed`,inr(e.total));if(e.restored)sub.push('<b>restored</b>');
      if(!e.restored&&e.items.some(t=>!S.txns[t.id]))btn=`<button data-act="restore" data-eid="${esc(e.id)}">Restore ${e.n===1?'it':'these '+e.n}</button>`;break;
    case'restore':icon='♻️';title=`Restored ${plural(e.n,'payment')}${lab?' from '+lab:''}`;sub.push(inr(e.total));break;
    case'wipe':icon='⚠️';title='Deleted everything';if(e.n)sub.push(plural(e.n,'payment'));break;
  }
  sub.unshift(esc(fmtWhen(e.at)));
  if(compact)return`<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span style="font-size:18px">${icon}</span><div class="sp"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${title}</div><div class="small mute">${sub.join(' · ')}</div></div></div>`;
  const its=actItems(e);
  return`<div class="card"><div class="row" style="align-items:flex-start"><span style="font-size:20px">${icon}</span><div class="sp"><div style="font-weight:600">${title}</div><div class="small mute">${sub.join(' · ')}</div></div></div>${btn?`<div style="margin-top:10px">${btn}</div>`:''}${its.length&&e.kind!=='add'?`<details style="margin-top:8px"><summary class="small" style="color:var(--acc);cursor:pointer">${e.kind==='import'&&its.length<e.n?`Show the ${its.length} still saved`:`Show ${its.length===1?'the payment':its.length+' payments'}`}</summary>${its.slice(0,60).map(t=>`<div class="row small" style="padding:5px 0;border-bottom:1px solid var(--line)"><span class="sp">${esc(t.merchant)} · ${fmtDay(t.ts)}</span><b>${inr(t.amt)}</b></div>`).join('')}${its.length>60?`<div class="small mute">…and ${its.length-60} more</div>`:''}</details>`:''}</div>`;
}
function viewAct(){
  const L=[...S.log].reverse();
  if(!L.length)return`<div class="card mute" style="text-align:center">Nothing yet. Imports, payments you add by hand and deletions will show up here.</div>`;
  return`<div class="small mute" style="margin:0 2px 8px">Your last ${plural(L.length,'action')}, newest first. Undo an import or restore a deleted payment any time.</div>`+L.map(e=>actCard(e,false)).join('');
}
function histTabs(){return`<div style="margin-bottom:10px"><span class="chip ${histMode==='pay'?'on':''}" data-act="hmode" data-m="pay">Payments</span><span class="chip ${histMode==='act'?'on':''}" data-act="hmode" data-m="act">Recent activity</span></div>`}
function viewHist(){
  if(histMode==='act')return histTabs()+viewAct();
  let txs=inMonth(viewYm).sort((a,b)=>b.ts-a.ts);
  if(histDir==='out')txs=outs(txs);else if(histDir==='in')txs=ins(txs);
  if(histUncat)txs=txs.filter(t=>t.cat==='Uncategorized');
  const q=histFilter.trim().toLowerCase();if(q)txs=txs.filter(t=>(t.merchant+' '+t.cat).toLowerCase().includes(q));
  let h=histTabs()+monthNav()+`<input id="q" placeholder="Search merchant or category" value="${esc(histFilter)}" style="margin-bottom:8px"><div style="margin-bottom:8px">${seg('hdir','all',histDir,'All')}${seg('hdir','out',histDir,'Money out')}${seg('hdir','in',histDir,'Money in')}<span class="chip ${histUncat?'on':''}" data-act="uncat">Needs category</span></div>`;
  if(!txs.length)return h+`<div class="card mute" style="text-align:center">Nothing here.</div>`;
  let day='';h+='<div class="card">';
  txs.forEach(t=>{
    const dk=dayKey(t.ts);
    if(dk!==day){day=dk;const dd=txs.filter(x=>dayKey(x.ts)===dk),o=total(outs(dd)),i=total(ins(dd));h+=`<div class="row small mute" style="padding-top:8px"><span class="sp">${fmtDay(t.ts)}</span><span>${o?'−'+inr(o):''}${o&&i?' · ':''}${i?`<span style="color:var(--ok)">+${inr(i)}</span>`:''}</span></div>`}
    h+=`<div class="tx" data-edit="${esc(t.id)}"><span class="dot" style="background:${catColor(t.cat)}"></span><div class="sp"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${isIn(t)?'From ':''}${esc(t.merchant)}</div><div class="small mute">${esc(t.cat)}</div></div>${inAmt(t)}</div>`;
  });
  return h+'</div>';
}

function viewRep(){
  const P=periodOf(repMode,repOff),D=repData(P);
  let h=`<div style="margin-bottom:10px">${seg('rmode','week',repMode,'Week')}${seg('rmode','month',repMode,'Month')}${seg('rmode','custom',repMode,'Custom')}</div>`;
  if(repMode==='custom')h+=`<div class="row" style="margin-bottom:10px"><div class="sp"><label style="margin-top:0">From</label><input type="date" id="rep-from" value="${dayKey(P.s)}"></div><div class="sp"><label style="margin-top:0">To</label><input type="date" id="rep-to" value="${dayKey(P.e-864e5)}"></div></div>`;
  else h+=`<div class="row" style="margin-bottom:10px"><button class="g" data-act="rprev">◀</button><div class="sp" style="text-align:center;font-weight:600">${P.label}</div><button class="g" data-act="rnext" ${repOff>=0?'disabled style="opacity:.3"':''}>▶</button></div>`;
  if(!D.txs.length)return h+`<div class="card mute" style="text-align:center">Nothing recorded in this ${P.word}.</div>`;
  const w=P.word,net=D.received-D.spent,cmp=(a,b,good)=>{const d=pct(a,b);return d===null?'':`<div class="small" style="color:${(good?d<0:d>0)&&Math.abs(d)>10?'var(--bad)':'var(--mute)'}">${d>0?'+':''}${d}% vs last</div>`};
  h+=`<div class="card" style="display:flex;text-align:center;padding:12px 6px">
    <div class="sp"><div class="small mute">Money in</div><b style="color:var(--ok);font-size:17px">+${inr(D.received)}</b>${cmp(D.received,D.prevReceived,true)}</div>
    <div class="sp" style="border-left:1px solid var(--line);border-right:1px solid var(--line)"><div class="small mute">Money out</div><b style="font-size:17px">${inr(D.spent)}</b>${cmp(D.spent,D.prevSpent,false)}</div>
    <div class="sp"><div class="small mute">Net</div><b style="font-size:17px;color:${net>=0?'var(--ok)':'var(--bad)'}">${signed(net)}</b></div></div>`;
  // bars: days, or weeks for long custom ranges
  const days=Math.round((P.e-P.s)/864e5),step=days>45?7:1,nb=Math.ceil(days/step),B=[];
  for(let i=0;i<nb;i++){const a=P.s+i*step*864e5,b=Math.min(P.e,a+step*864e5),tt=D.txs.filter(t=>t.ts>=a&&t.ts<b);B.push({a,o:total(outs(tt)),i:total(ins(tt))})}
  const mx=Math.max(...B.map(b=>Math.max(b.o,b.i)),1),every=nb<=8?1:nb<=16?2:nb<=31?5:Math.ceil(nb/6);
  const lab=(b,i)=>P.mode==='week'?'MTWTFSS'[i]:i%every===0?(step===7?fmtDay(b.a):String(new Date(b.a).getDate())):'';
  h+=`<div class="card"><div class="row small mute"><span class="sp">${step===7?'By week':'By day'}</span><span><span class="dot" style="display:inline-block;background:var(--acc);width:8px;height:8px"></span> out <span class="dot" style="display:inline-block;background:var(--ok);opacity:.45;width:8px;height:8px;margin-left:6px"></span> in</span></div>
  <div class="week" style="gap:${nb>20?1:4}px">${B.map((b,i)=>`<div><span style="display:flex;align-items:flex-end;gap:1px;height:66px"><i style="flex:1;height:${Math.round(b.o/mx*64)}px"></i><i style="flex:1;height:${Math.round(b.i/mx*64)}px;background:var(--ok);opacity:.45"></i></span>${lab(b,i)}</div>`).join('')}</div></div>`;
  const ins_=insights(D);
  if(ins_.length)h+=`<h2>Insights</h2><div class="card">${ins_.map(x=>`<p style="margin:0 0 9px">• ${esc(x)}</p>`).join('')}</div>`;
  if(D.out.length){
    h+=`<h2>Money out by category</h2><div class="card"><table>`;
    CATS.filter(c=>D.cats[c.n]).sort((a,b)=>D.cats[b.n]-D.cats[a.n]).forEach(c=>{
      const s=D.cats[c.n],d=pct(s,D.avg[c.n]);
      h+=`<tr><td><span class="dot" style="display:inline-block;background:${c.c};margin-right:8px"></span>${esc(c.n)}</td><td><b>${inr(s)}</b>${d!==null?` <span class="small" style="color:${d>30?'var(--bad)':'var(--mute)'}">${d>0?'+':''}${d}%</span>`:''}</td></tr>`;
    });
    h+=`</table><div class="small mute" style="margin-top:6px">% is against ${D.histN>1?`your average of the previous ${D.histN} ${w}s`:`the previous ${w} of the same length`}.</div></div>`;
  }
  if(D.inn.length){
    h+=`<h2>Money in by category</h2><div class="card"><table>${INCATS.filter(c=>D.incats[c.n]).sort((a,b)=>D.incats[b.n]-D.incats[a.n]).map(c=>`<tr><td><span class="dot" style="display:inline-block;background:${c.c};margin-right:8px"></span>${esc(c.n)}</td><td><b style="color:var(--ok)">+${inr(D.incats[c.n])}</b></td></tr>`).join('')}</table></div>`;
    const pay={};D.inn.forEach(t=>{(pay[t.merchant]=pay[t.merchant]||{n:0,s:0}).n++;pay[t.merchant].s+=t.amt});
    h+=`<h2>Who paid you</h2><div class="card"><table>${Object.entries(pay).sort((a,b)=>b[1].s-a[1].s).slice(0,8).map(([k,v])=>`<tr><td>${esc(k)} <span class="small mute">· ${v.n}×</span></td><td>+${inr(v.s)}</td></tr>`).join('')}</table></div>`;
  }
  if(D.out.length){
    const mer={};D.out.forEach(t=>{mer[t.merchant]=(mer[t.merchant]||0)+t.amt});
    h+=`<h2>Where money went</h2><div class="card"><table>${Object.entries(mer).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${inr(v)}</td></tr>`).join('')}</table></div>`;
  }
  return h+`<button data-act="copyrep">Copy this report</button>`;
}
function repText(){
  const P=periodOf(repMode,repOff),D=repData(P);
  const pay={};D.inn.forEach(t=>{pay[t.merchant]=(pay[t.merchant]||0)+t.amt});
  return`Spendlog report - ${P.label.replace(' · ',' (')}${P.label.includes(' · ')?')':''}\nMoney in: +${inr(D.received)}\nMoney out: ${inr(D.spent)}\nNet: ${signed(D.received-D.spent)}\n\nMoney out by category:\n`+
    CATS.filter(c=>D.cats[c.n]).sort((a,b)=>D.cats[b.n]-D.cats[a.n]).map(c=>`${c.n}: ${inr(D.cats[c.n])}`).join('\n')+
    (D.inn.length?'\n\nMoney in by category:\n'+INCATS.filter(c=>D.incats[c.n]).map(c=>`${c.n}: +${inr(D.incats[c.n])}`).join('\n')+'\n\nTop payers:\n'+Object.entries(pay).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>`${k}: +${inr(v)}`).join('\n'):'')+
    '\n\n'+insights(D).map(x=>'- '+x).join('\n');
}

function viewSet(){
  let h=`<h2 style="margin-top:6px">Monthly limits</h2><div class="card"><label style="margin-top:0">Overall monthly limit (₹)</label><input type="number" inputmode="numeric" data-set="total" value="${+S.settings.total||0}">
<label>Warn me when this much is used (%)</label><input type="number" inputmode="numeric" data-set="warnAt" value="${+S.settings.warnAt||80}">
<div class="small mute" style="margin-top:8px">Category limits (0 = no limit). These are starting values - set your own.</div>
${CATS.filter(c=>c.n!=='Uncategorized').map(c=>`<div class="row" style="margin-top:8px"><span class="dot" style="background:${c.c}"></span><span class="sp">${esc(c.n)}</span><input type="number" inputmode="numeric" style="width:110px" data-bud="${esc(c.n)}" value="${+S.settings.budgets[c.n]||0}"></div>`).join('')}</div>`;
  const rules=Object.entries(S.settings.rules);
  h+=`<h2>Learned merchants</h2><div class="card">${rules.length?rules.map(([k,v])=>`<div class="row" style="padding:5px 0"><span class="sp">${esc(k.replace(/^in:/,''))}${k.startsWith('in:')?' <span class="small mute">(money in)</span>':''} → ${esc(v)}</span><button class="g d" data-delrule="${esc(k)}">Forget</button></div>`).join(''):'<span class="mute small">When you change a payment\'s category, Spendlog remembers that merchant and sorts it the same way next time.</span>'}</div>`;
  h+=`<h2>Automate capture on iPhone</h2><div class="card small"><p style="margin-top:0">UPI apps don't let other apps read your payments, but your bank sends an SMS for every debit and credit. iPhone Shortcuts can quietly save those SMS to a file, and you import that file here (e.g. each Sunday).</p>
<ol class="s"><li>Shortcuts app → <b>Automation</b> → <b>+</b> → <b>Message</b>.</li><li>Under <b>Message Contains</b> enter <b>debited</b>. Make a second automation for <b>credited</b> so money in is captured too (and one for <b>Sent Rs</b> if your bank words it that way). Optionally pick your bank's sender.</li><li>Choose <b>Run Immediately</b>.</li><li>Add action <b>Append to File</b> → file <b>spends.txt</b> in iCloud Drive. In the text put: <b>@@</b>, the <b>Current Date</b> variable, a new line, the <b>Message</b> variable, then two blank lines.</li><li>Here, tap <b>Add → Import a file</b> and pick spends.txt. Repeats are skipped automatically.</li></ol>
<p class="mute" style="margin-bottom:0">Alerts show up when you open Spendlog. Real push notifications would need a server, which this version doesn't have.</p></div>`;
  h+=`<h2>Data</h2><div class="card"><div class="row" style="flex-wrap:wrap"><button data-act="backupfile">Save backup file</button><button data-act="export">Copy backup</button><button data-act="importjson">Restore from backup</button>${hasSample()?'<button data-act="rmsample">Remove sample data</button>':'<button data-act="sample">Add sample data</button>'}<button class="d" data-act="wipe">Delete everything</button></div><div id="json"></div><div class="small mute" style="margin-top:10px">Everything stays on this phone - nothing is uploaded anywhere. Save a backup file to iCloud Drive now and then, in case you delete the app.</div></div>`;
  return h;
}

function render(){
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  const v={home:viewHome,add:viewAdd,hist:viewHist,week:viewRep,set:viewSet}[tab]();
  $('#view').innerHTML=v;
  if(tab==='add')renderPreview();
}

/* ---------- sheet (edit a payment) ---------- */
function openEdit(id){
  const t=S.txns[id];if(!t)return;
  const same=all().filter(x=>x.mk===t.mk&&x.id!==t.id&&isIn(x)===isIn(t)).length;
  const sh=$('#sheet');sh.hidden=false;
  sh.innerHTML=`<div><div class="row"><div class="sp"><b style="font-size:17px">${esc(t.merchant)}</b><div class="small mute">${fmtDay(t.ts)} · ${esc(t.src==='sample'?'sample':t.src)}</div></div><span style="font-size:20px">${inAmt(t)}</span></div>
<div class="small" style="margin-top:6px">${isIn(t)?'<span style="color:var(--ok)">Money in</span>':'Money out'} · <button class="g" data-act="flipdir" style="padding:2px 4px">This is money ${isIn(t)?'out':'in'}, change it</button></div>
<label>Category</label><div id="chips">${catsFor(t.dir).map(c=>`<span class="chip ${c.n===t.cat?'on':''}" data-cat="${esc(c.n)}">${esc(c.n)}</span>`).join('')}</div>
<label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="remember" checked style="width:auto"> Always file "${esc(t.merchant)}" this way${same?` (also updates ${same} earlier)`:''}</label>
<div class="row" style="margin-top:14px"><button class="d" data-delete="${esc(t.id)}">Delete payment</button><span class="sp"></span><button data-close>Close</button></div></div>`;
  sh.dataset.id=id;
}
function closeSheet(){const s=$('#sheet');s.hidden=true;s.innerHTML='';delete s.dataset.ask}
function askBox(title,bodyHtml,yesLabel,noLabel,onYes,onNo){
  const sh=$('#sheet');sh.hidden=false;
  sh.innerHTML=`<div><b style="font-size:18px;display:block;margin-bottom:8px">${esc(title)}</b>${bodyHtml}<div style="display:flex;flex-direction:column;gap:8px;margin-top:14px"><button class="p" id="ay">${esc(yesLabel)}</button><button id="an">${esc(noLabel)}</button></div></div>`;
  $('#ay').onclick=()=>{closeSheet();onYes&&onYes()};
  $('#an').onclick=()=>{closeSheet();onNo&&onNo()};
  sh.dataset.ask='1';
}
function confirmBox(msg,yes,label){
  const sh=$('#sheet');sh.hidden=false;
  sh.innerHTML=`<div><p style="margin-top:0">${esc(msg)}</p><div class="row"><button class="d" id="cy">${esc(label||'Yes, do it')}</button><span class="sp"></span><button data-close>Cancel</button></div></div>`;
  $('#cy').onclick=()=>{closeSheet();yes()};
}

/* ---------- file import ---------- */
let lockedPdf=null;
function fileMsg(html){const el=$('#filemsg');if(el)el.innerHTML=html}
function showResult(r,label){
  setPending(r.items,r.skipped);
  if(pending.length)fileMsg('');
  else if(r.noText)fileMsg(`<div class="alert warn small" style="margin-top:10px">This PDF has no readable text - it is probably a scan or photo. Download the statement from net banking as PDF/Excel/CSV instead.</div>`);
  else if(r.noTable)fileMsg(`<div class="alert warn small" style="margin-top:10px">Couldn't find a transactions table in this ${esc(label)}. Try the Excel or CSV version of the statement if your bank offers one.</div>`);
  else fileMsg(`<div class="alert info small" style="margin-top:10px">No debits found in this ${esc(label)}.</div>`);
  renderPreview();
}
async function importFile(f){
  const name=f.name||'',ext=(name.match(/\.([a-z0-9]+)$/i)||[,''])[1].toLowerCase();
  const kind=ext==='pdf'||f.type==='application/pdf'?'pdf':/^(xls|xlsx|xlsm|xlsb|ods)$/.test(ext)||/spreadsheet|ms-excel/.test(f.type)?'excel':/^(csv|tsv)$/.test(ext)?'csv':'text';
  const max=kind==='text'||kind==='csv'?5e6:25e6;
  if(f.size>max){fileMsg(`<div class="alert warn small" style="margin-top:10px">That file is too large (max ${max/1e6} MB).</div>`);return}
  pendingLabel=name.slice(0,80)||'file';pendingSrc=kind==='pdf'?'pdf':kind==='excel'?'xls':kind==='csv'?'csv':'sms';
  fileMsg('<div class="small mute" style="margin-top:10px">Reading '+esc(name)+'…</div>');
  try{
    if(kind==='pdf'){const buf=await f.arrayBuffer();await tryPdf(buf,'',name);return}
    if(kind==='excel'){const rows=await readExcel(await f.arrayBuffer());showResult(parseRows(rows,'xls'),'spreadsheet');return}
    const txt=await f.text();
    const looksCsv=kind==='csv'||(txt.split('\n')[0].split(/[,\t]/).length>3&&/date/i.test(txt.slice(0,600)));
    const r=looksCsv?parseCsv(txt):parseSms(txt);
    if(looksCsv&&!r.items.length&&r.noTable){const s=parseSms(txt);if(s.items.length){showResult(s,'file');return}}
    showResult(r,'file');
  }catch(err){fileMsg(`<div class="alert bad small" style="margin-top:10px">${esc(err&&err.message||'Could not read that file')}</div>`)}
}
async function tryPdf(buf,pw,name){
  try{
    const r=await parsePdf(buf.slice(0),pw);
    lockedPdf=null;showResult(r,'PDF');
  }catch(err){
    if(err&&err.name==='PasswordException'){
      lockedPdf={buf,name};
      fileMsg(`<div class="alert warn small" style="margin-top:10px">${pw?'That password didn\'t work. Try again.':'This statement is password-protected.'}<br>Banks usually use something like your customer ID, or the first letters of your name + date of birth (check the email the statement came with).</div>
<div class="row"><input type="password" id="pdfpw" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="PDF password"><button class="p" data-act="unlockpdf">Unlock</button></div><div class="small mute" style="margin-top:6px">The password is only used to open this file on your phone. It is never saved.</div>`);
      setTimeout(()=>$('#pdfpw')?.focus(),50);
      return;
    }
    lockedPdf=null;
    const ios=(navigator.userAgent.match(/OS (\d+)_(\d+)/)||[]),iosV=ios[1]?ios[1]+'.'+ios[2]:'';
    const why=err&&err.name==='InvalidPDFException'?'The file looks damaged or isn\'t a real PDF. Try downloading the statement again.'
      :iosV&&+ios[1]<16?`Your iPhone is on iOS ${iosV}. Reading PDFs needs iOS 16 or later - update in Settings → General → Software Update, or import the Excel/CSV version of the statement instead.`
      :'Something on this phone stopped the PDF reader. Import the Excel or CSV version of the statement for now, and send the details below to get it fixed.';
    fileMsg(`<div class="alert bad small" style="margin-top:10px"><b>Couldn't read that PDF.</b> ${esc(why)}<div class="mute" style="margin-top:6px;font-size:11.5px;word-break:break-word">Details: ${esc((err&&err.name||'Error')+': '+String(err&&err.message||err).slice(0,180))}${iosV?' · iOS '+esc(iosV):''}</div></div>`);
  }
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-tab],[data-act],[data-edit],[data-cat],[data-delete],[data-close],[data-delrule]');
  if(e.target.id==='sheet'){if($('#an')){$('#an').click()}else closeSheet();return}
  if(!el)return;
  const D=el.dataset;
  if(D.tab){tab=D.tab;render();window.scrollTo(0,0);return}
  if('close' in D){closeSheet();return}
  if(D.edit){openEdit(D.edit);return}
  if(D.cat){
    const id=$('#sheet').dataset.id,t=S.txns[id];if(!t)return;
    t.cat=D.cat;markTx(t.ts);
    if($('#remember')?.checked){
      S.settings.rules[ruleKey(t.mk,t.dir)]=D.cat;markSettings();
      all().filter(x=>x.mk===t.mk&&isIn(x)===isIn(t)&&x.cat!==D.cat).forEach(x=>{x.cat=D.cat;markTx(x.ts)});
    }
    closeSheet();render();toast('Moved to '+D.cat);return;
  }
  if(D.delete){const t=S.txns[D.delete];if(t){if(t.src!=='sample'){remember([t]);logAct({kind:'delete',src:t.src,label:t.merchant,items:[snap(t)],n:1,total:t.amt})}delete S.txns[D.delete];markTx(t.ts)}closeSheet();render();toast('Deleted · you can restore it from Recent activity');return}
  if(D.delrule){delete S.settings.rules[D.delrule];markSettings();render();return}
  switch(D.act){
    case'mprev':viewYm=shiftYm(viewYm,-1);render();break;
    case'mnext':if(viewYm<nowYm()){viewYm=shiftYm(viewYm,1);render()}break;
    case'rprev':repOff--;render();break;
    case'rnext':if(repOff<0){repOff++;render()}break;
    case'rmode':repMode=D.m;repOff=0;render();break;
    case'homemode':homeMode=D.m;render();break;
    case'hdir':histDir=D.m;render();break;
    case'mdir':{manualDir=D.m;
      $('#md-out')?.classList.toggle('on',manualDir==='out');$('#md-in')?.classList.toggle('on',manualDir==='in');
      const w=$('#m-who');if(w)w.textContent=manualDir==='in'?'Received from':'Paid to';
      const mm=$('#m-merch');if(mm)mm.placeholder=manualDir==='in'?'e.g. Sharma Traders':'e.g. Chai wala';
      const mc=$('#m-cat');if(mc)mc.innerHTML=catOptions(manualDir);
      const g=$('#m-go');if(g)g.textContent=manualDir==='in'?'Add money in':'Add spend';break}
    case'flipdir':{const t=S.txns[$('#sheet').dataset.id];if(!t)break;
      if(isIn(t)){delete t.dir;t.cat=categorize(t.merchant)}else{t.dir='in';t.cat=categorizeIn(t.merchant,'')}
      markTx(t.ts);closeSheet();render();toast(isIn(t)?'Now counted as money in':'Now counted as money out');break}
    case'sample':loadSample();render();break;
    case'rmsample':removeSample();break;
    case'review':histUncat=true;histMode='pay';tab='hist';render();break;
    case'uncat':histUncat=!histUncat;render();break;
    case'parse':{pasteDraft=$('#paste').value;pendingLabel='Pasted messages';pendingSrc='sms';const r=parseSms(pasteDraft);setPending(r.items,r.skipped);if(!pending.length)toast('No debit payments found');renderPreview();break}
    case'unlockpdf':{const pw=$('#pdfpw')?.value||'';if(!lockedPdf||!pw)break;const L=lockedPdf;$('#pdfpw').value='';fileMsg('<div class="small mute" style="margin-top:10px">Unlocking…</div>');await tryPdf(L.buf,pw,L.name);break}
    case'askdel':askDeleted();break;
    case'seeact':tab='hist';histMode='act';render();window.scrollTo(0,0);break;
    case'hmode':histMode=D.m;render();break;
    case'undoimp':{
      const e=S.log.find(x=>x.id===D.eid);if(!e)break;
      const items=e.ids.map(id=>S.txns[id]).filter(Boolean);if(!items.length){toast('Those payments are already gone');break}
      askBox('Undo this import?',`<p>This removes the <b>${plural(items.length,'payment')}</b> (${inr(total(items))}) that were added from <b>${esc(e.label||SRC_NAME[e.src]||'this import')}</b> ${esc(fmtWhen(e.at))}.</p><p class="small mute">Changed your mind later? You can restore them from Recent activity.</p>`,`Yes, remove ${items.length===1?'it':'these '+items.length}`,'No, keep them',()=>{
        remember(items);items.forEach(t=>{delete S.txns[t.id];markTx(t.ts)});e.undone=true;
        logAct({kind:'undo',src:e.src,label:e.label,ref:e.id,items:items.map(snap),n:items.length,total:total(items)});render();toast('Import undone');
      });break}
    case'restore':{
      const e=S.log.find(x=>x.id===D.eid);if(!e)break;
      const items=e.items.filter(t=>!S.txns[t.id]);if(!items.length){toast('Already restored');break}
      askBox(items.length===1?'Restore this payment?':`Restore ${items.length} payments?`,`<p>${items.length===1?`<b>${inr(items[0].amt)}</b> to <b>${esc(items[0].merchant)}</b>, paid ${fmtDay(items[0].ts)}, will be`:`These ${items.length} payments (${inr(total(items))}) will be`} put back exactly as ${items.length===1?'it was':'they were'}.</p>`,'Yes, restore','No',()=>{
        items.forEach(t=>{S.txns[t.id]={...t};markTx(t.ts)});forget(items.flatMap(t=>[t.id,...(t.al||[])]));e.restored=true;
        if(e.kind==='undo'){const imp=S.log.find(x=>x.id===e.ref);if(imp)imp.undone=false}
        logAct({kind:'restore',src:e.src,label:e.label,ids:items.map(t=>t.id),n:items.length,total:total(items)});render();toast('Restored');
      });break}
    case'cancel':fileMsg('');pending=[];pendingSkipped=0;C=EMPTY_C();renderPreview();break;
    case'commit':{
      if(C.deleted.length&&C.restore===null){askDeleted();break}
      const back=C.restore?C.deleted:[];
      const add=[...C.fresh,...C.maybe.filter(m=>m.t._add).map(m=>m.t),...back];
      if(back.length)forget(back.flatMap(t=>[t.id,...(t.al||[])]));
      add.forEach(t=>{delete t._add;S.txns[t.id]=t;markTx(t.ts)});
      C.maybe.filter(m=>!m.t._add).forEach(({t,x})=>{x.al=[...(x.al||[]),t.id].slice(-20);if(!x.ref&&t.ref)x.ref=t.ref;if(!x.tm&&t.tm){x.ts=t.ts;x.tm=true}markTx(x.ts)});
      const n=add.length;
      if(n)logAct({kind:'import',src:pendingSrc,label:pendingLabel,ids:add.map(t=>t.id),n,total:total(add),skipped:C.known+C.dupInBatch+C.maybe.filter(m=>!m.t._add).length+(C.restore?0:C.deleted.length),back:back.length});
      C=EMPTY_C();pending=[];pendingSkipped=0;pasteDraft='';lockedPdf=null;viewYm=nowYm();tab='home';render();toast(n?plural(n,'payment')+' added':'Nothing new to add');break}
    case'manual':{
      const amt=parseFloat($('#m-amt').value),m=$('#m-merch').value.trim()||(manualDir==='in'?'Cash received':'Cash spend'),d=$('#m-date').value;
      if(!(amt>0)){toast('Enter an amount');break}
      const ts=d?new Date(d+'T12:00:00').getTime():Date.now();
      const t=mkTxn({ts,amt,merchant:m,ref:'',src:'manual',dir:manualDir,ctx:manualDir==='in'?($('#m-merch').value.trim()?'received':'cash deposit'):''});t.id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
      const c=$('#m-cat').value;if(c)t.cat=c;
      const save=()=>{S.txns[t.id]=t;markTx(ts);logAct({kind:'add',src:'manual',label:t.merchant,ids:[t.id],n:1,total:t.amt});toast('Added '+inr(amt));$('#m-amt').value='';$('#m-merch').value=''};
      const x=all().find(x=>looksSame(t,x));
      let dx=null;if(!x)for(const v of deletedMap().values()){if(looksSame(t,v.t)){dx=v;break}}
      if(x)askBox('This payment is already saved',`<p>You already have <b>${inr(x.amt)}</b> to <b>${esc(x.merchant)}</b> on <b>${fmtDay(x.ts)}</b> (added from ${esc(SRC_NAME[x.src]||x.src)}).</p><p style="font-weight:600">Is this a different payment?</p>`,'Yes, add it as a new payment','No, don\'t add it',save);
      else if(dx)askBox('You deleted this payment before',`<p><b>${inr(dx.t.amt)}</b> to <b>${esc(dx.t.merchant)}</b>, paid on <b>${fmtDay(dx.t.ts)}</b>.</p><p>You deleted it <b>${esc(fmtWhen(dx.e.at))}</b>.</p><p style="font-weight:600">Do you want to add it again?</p>`,'Yes, add it again','No, keep it deleted',save);
      else save();
      break}
    case'copyrep':copyText(repText(),'Report copied');break;
    case'backupfile':{const j=JSON.stringify({txns:Object.values(S.txns).filter(t=>t.src!=='sample'),settings:S.settings});const name='spendlog-backup-'+dayKey(Date.now())+'.json';
      try{const f=new File([j],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});break}}catch(err){if(err&&err.name==='AbortError')break}
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([j],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove();break}
    case'export':{const j=JSON.stringify({txns:Object.values(S.txns).filter(t=>t.src!=='sample'),settings:S.settings});copyText(j,'Backup copied');break}
    case'importjson':$('#json').innerHTML='<label>Pick a backup file</label><input type="file" id="jfile" accept=".json,application/json"><label>…or paste backup text</label><textarea id="jin"></textarea><div style="margin-top:8px"><button class="p" data-act="dorestore">Restore</button></div>';break;
    case'dorestore':try{const x=JSON.parse($('#jin').value);const got=loadTxns(x.txns);Object.values(got).forEach(t=>{S.txns[t.id]=t;markTx(t.ts)});if(x.settings){S.settings=mergeSettings(x.settings);markSettings()}toast('Restored');render()}catch(err){toast('That backup could not be read')}break;
    case'wipe':confirmBox('Delete all payments and settings? This cannot be undone.',()=>{const months=new Set(all().map(t=>ymOf(t.ts)));const wn=all().length;S.txns=Object.create(null);S.settings=DEF_SETTINGS();S.log=[];logAct({kind:'wipe',n:wn});if(store.mode==='db'){months.forEach(m=>store.db.doc(store.base+'/m-'+m).delete().catch(()=>{}));dirtySettings=true}else{dirtyMonths.add('x')}schedule();render();toast('Everything deleted')});break;
  }
});
function copyText(t,ok){
  const fallback=()=>{const pre=document.createElement('pre');pre.textContent=t;const box=$('#view');box.appendChild(pre);const r=document.createRange();r.selectNodeContents(pre);const s=getSelection();s.removeAllRanges();s.addRange(r);toast('Select and copy the text shown')};
  try{navigator.clipboard.writeText(t).then(()=>toast(ok),fallback)}catch(e){fallback()}
}
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.dataset.mi!==undefined){const m=C.maybe[+t.dataset.mi];if(m){m.t._add=t.checked;renderPreview()}}
  else if(t.dataset.pi!==undefined){const p=pending[+t.dataset.pi];if(p){p.cat=t.value;S.settings.rules[ruleKey(p.mk,p.dir)]=t.value;pending.forEach(x=>{if(x.mk===p.mk&&isIn(x)===isIn(p))x.cat=t.value});markSettings()}}
  else if(t.id==='file'&&t.files[0]){
    const f=t.files[0];t.value='';importFile(f);
  }
  else if(t.id==='jfile'&&t.files[0]){if(t.files[0].size>20e6){toast('File too large');return}$('#jin').value=await t.files[0].text();toast('Backup loaded - tap Restore')}
  else if(t.id==='rep-from'||t.id==='rep-to'){if(t.id==='rep-from')repFrom=t.value;else repTo=t.value;render()}
  else if(t.dataset.set==='total'||t.dataset.set==='warnAt'){const v=Math.max(0,+t.value||0);S.settings[t.dataset.set]=t.dataset.set==='warnAt'?Math.min(Math.max(v,1),100):Math.min(v,1e9);markSettings()}
  else if(t.dataset.bud&&CAT[t.dataset.bud]){S.settings.budgets[t.dataset.bud]=Math.min(Math.max(0,+t.value||0),1e8);markSettings()}
});
document.addEventListener('keydown',e=>{if(e.target.id==='pdfpw'&&e.key==='Enter'){e.preventDefault();document.querySelector('[data-act=unlockpdf]')?.click()}});
document.addEventListener('input',e=>{
  if(e.target.id==='q'){histFilter=e.target.value;const pos=e.target.selectionStart;render();const q=$('#q');q.focus();q.setSelectionRange(pos,pos)}
  if(e.target.id==='paste')pasteDraft=e.target.value;
});

/* ---------- boot ---------- */
async function start(d){
  tab='home';
  render();
  await initStore();
  render();
}
start({});
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
