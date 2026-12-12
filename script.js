{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=$('toast');
const say=m=>{toast.textContent=m;toast.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>toast.classList.remove('on'),1800)};

/* ===== Tabula calculator ===== */
const KEYS=[
 ['MC','mem'],['MR','mem'],['M+','mem'],['M−','mem'],['AC','ac'],
 ['(','fn'],[')','fn'],['√','fn'],['x²','fn'],['÷','op'],
 ['7'],['8'],['9'],['xʸ','fn'],['×','op'],
 ['4'],['5'],['6'],['%','fn'],['−','op'],
 ['1'],['2'],['3'],['±','fn'],['+','op'],
 ['0','zero'],['.'],['⌫','fn'],['=','eq']
];
const keysEl=$('keys');
keysEl.innerHTML=KEYS.map(([k,c])=>`<button type="button" class="k ${c||''}" data-k="${k}" aria-label="${k==='⌫'?'Backspace':k==='xʸ'?'Power':k==='x²'?'Square':k==='√'?'Square root':k}">${k}</button>`).join('');

const OPS='+−×÷^';
const ENDNUM=/[0-9.)%²]$/;
let expr='',just=false,err=false,mem=0,hist=[];
try{hist=JSON.parse(localStorage.getItem('tabula-history')||'[]');if(!Array.isArray(hist))hist=[];hist=hist.filter(h=>h&&typeof h.e==='string'&&typeof h.r==='string')}catch(e){hist=[]}
const saveHist=()=>{try{localStorage.setItem('tabula-history',JSON.stringify(hist.slice(0,40)))}catch(e){}};

const tokenize=s=>{const t=[];let i=0;while(i<s.length){const m=s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);if(m){t.push({n:parseFloat(m[0])});i+=m[0].length}else{t.push(s[i]);i++}}return t};
const evaluate=src=>{
  let s=src.replace(/[+−×÷^(√]+$/,'');
  if(!s)return null;
  const open=(s.match(/\(/g)||[]).length-(s.match(/\)/g)||[]).length;
  s+=')'.repeat(Math.max(0,open));
  const t=tokenize(s);let p=0;
  const peek=()=>t[p],next=()=>t[p++];
  const sum=()=>{let v=prod();while(peek()==='+'||peek()==='−'){const o=next(),r=prod();v=o==='+'?v+r:v-r}return v};
  const prod=()=>{let v=unary();while(peek()==='×'||peek()==='÷'){const o=next(),r=unary();if(o==='÷'){if(r===0)throw Error('Cannot divide by zero');v/=r}else v*=r}return v};
  const unary=()=>{if(peek()==='−'){next();return -unary()}if(peek()==='+'){next();return unary()}return pow()};
  const pow=()=>{let b=post();if(peek()==='^'){next();b=Math.pow(b,unary())}return b};
  const post=()=>{let v=prim();while(peek()==='%'||peek()==='²')v=next()==='%'?v/100:v*v;return v};
  const prim=()=>{const k=next();
    if(k&&typeof k==='object')return k.n;
    if(k==='('){const v=sum();if(next()!==')')throw Error('Check the brackets');return v}
    if(k==='√'){const v=unary();if(v<0)throw Error('No real square root');return Math.sqrt(v)}
    throw Error('Incomplete expression')};
  const v=sum();
  if(p<t.length)throw Error('Invalid expression');
  if(Number.isNaN(v))throw Error('Not a real number');
  if(!Number.isFinite(v))throw Error('Number too large');
  return v};
const fmt=v=>{if(Object.is(v,-0))v=0;const a=Math.abs(v);let s;
  if(a!==0&&(a>=1e15||a<1e-9))s=v.toExponential(8).replace(/\.?0+e/,'e');else s=String(parseFloat(v.toPrecision(12)));
  return s.replace(/^-/,'−')};
const group=s=>{if(/e/i.test(s))return s;const [i,d]=s.split('.');return i.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(d!==undefined?'.'+d:'')};
/* adds spaces around + × ÷, but not around the + inside a number like 1e+20 (written without lookbehind so older Safari can run it) */
const pretty=s=>s.replace(/(e?)([+×÷])/g,(m,e,o)=>e?m:' '+o+' ').replace(/(\d|\)|%|²)−/g,'$1 − ').replace(/\^/g,'^');
const roman=n=>{if(!Number.isInteger(n))return '';if(n===0)return 'NULLA';if(n<0||n>3999)return '';
  const r=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let o='';for(const [v,l] of r)while(n>=v){o+=l;n-=v}return o};

const resEl=$('res'),exEl=$('ex'),romEl=$('rom');
const carve=()=>{resEl.classList.remove('carve');void resEl.offsetWidth;resEl.classList.add('carve')};
const render=()=>{
  resEl.classList.remove('err');
  if(just){exEl.textContent=exEl.dataset.last||'';resEl.textContent=group(expr);}
  else{
    exEl.textContent=pretty(expr);
    let v=null;try{v=evaluate(expr)}catch(e){v=null}
    resEl.textContent=v===null?(expr?'…':'0'):group(fmt(v));
  }
  let v=null;try{v=evaluate(expr)}catch(e){}
  romEl.textContent=v===null?'':roman(v);
  $('mflag').classList.toggle('on',mem!==0);$('mval').textContent=group(fmt(mem));
};
const showErr=m=>{err=true;resEl.textContent=m;resEl.classList.add('err');romEl.textContent=''};
const current=()=>{try{const v=evaluate(expr);return v===null?0:v}catch(e){return null}};

const renderHist=()=>{$('hist').innerHTML=hist.length?hist.map((h,i)=>`<li><button type="button" data-h="${i}"><small>${esc(pretty(h.e))} =</small><b>${esc(group(h.r))}</b></button></li>`).join(''):'<li class="empty">Your calculations will be inscribed here.</li>'};

const press=k=>{
  if(err&&k!=='AC'){expr='';err=false;just=false}
  const l=expr.slice(-1);
  if(/^[0-9]$/.test(k)){if(just)expr='';if(/[)%²]$/.test(expr))expr+='×';expr+=k}
  else if(k==='.'){if(just)expr='';const m=expr.match(/[0-9.]*$/)[0];if(m.includes('.'))return;if(!m){if(/[)%²]$/.test(expr))expr+='×';expr+='0'}expr+='.'}
  else if('+−×÷'.includes(k)||k==='xʸ'){
    const o=k==='xʸ'?'^':k;
    if(!expr||l==='('||l==='√'){if(o==='−')expr+='−';else return}
    else if(OPS.includes(l)){
      if(o==='−'&&'×÷^'.includes(l))expr+='−';
      else{const base=expr.replace(/[+−×÷^]+$/,'');if(!base||/[(√]$/.test(base)){expr=base+(o==='−'?'−':'')}else expr=base+o}
    }else expr+=o}
  else if(k==='('){if(just)expr='';if(ENDNUM.test(expr))expr+='×';expr+='('}
  else if(k===')'){const open=(expr.match(/\(/g)||[]).length-(expr.match(/\)/g)||[]).length;if(open>0&&ENDNUM.test(expr))expr+=')';else return}
  else if(k==='√'){if(just)expr='';if(ENDNUM.test(expr))expr+='×';expr+='√'}
  else if(k==='%'||k==='x²'){if(ENDNUM.test(expr))expr+=(k==='%'?'%':'²');else return}
  else if(k==='±'){
    const m=expr.match(/(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/);if(!m)return;
    const before=expr.slice(0,-m[0].length),p=before.slice(-1),pp=before.slice(-2,-1);
    if(p==='−'&&(before.length===1||'+−×÷^(√'.includes(pp)))expr=before.slice(0,-1)+m[0];
    else if(p==='+')expr=before.slice(0,-1)+'−'+m[0];
    else if(p==='−')expr=before.slice(0,-1)+'+'+m[0];
    else expr=before+'−'+m[0];
    if(just){exEl.dataset.last='';}
  }
  else if(k==='⌫'){if(just){expr='';exEl.dataset.last=''}else expr=expr.slice(0,-1)}
  else if(k==='AC'){expr='';err=false;exEl.dataset.last=''}
  else if(k==='MC'){mem=0;say('Memory cleared')}
  else if(k==='MR'){if(!mem&&mem!==0)return;const s=fmt(mem);if(just||!expr)expr=s;else{if(ENDNUM.test(expr))expr+='×';expr+=s}}
  else if(k==='M+'||k==='M−'){const v=current();if(v===null){say('Finish the expression first');return}mem+=k==='M+'?v:-v;say('Memory: '+group(fmt(mem)))}
  else if(k==='='){
    if(!expr)return;
    try{const v=evaluate(expr);if(v===null)return;
      const r=fmt(v);const open=(expr.match(/\(/g)||[]).length-(expr.match(/\)/g)||[]).length;
      const full=expr.replace(/[+−×÷^(√]+$/,'')+')'.repeat(Math.max(0,open));
      exEl.dataset.last=pretty(full)+' =';
      hist.unshift({e:full,r});hist=hist.slice(0,40);saveHist();renderHist();
      expr=r;just=true;render();carve();
    }catch(e){showErr(e.message)}
    return}
  just=(k==='MC'||k==='M+'||k==='M−')?just:false;
  if(just&&k!=='MC'&&k!=='M+'&&k!=='M−')just=false;
  render();
};
keysEl.addEventListener('click',e=>{const b=e.target.closest('.k');if(b)press(b.dataset.k)});
$('hist').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;const h=hist[+b.dataset.h];expr=h.r;just=true;err=false;exEl.dataset.last=pretty(h.e)+' =';render();carve()});
$('clearHist').addEventListener('click',()=>{hist=[];saveHist();renderHist()});
$('copy').addEventListener('click',async()=>{const v=resEl.textContent.replace(/,/g,'').replace(/−/g,'-');try{await navigator.clipboard.writeText(v);say('Copied: '+v)}catch(e){say('Copy blocked — select the number instead')}});
const KB={'*':'×','x':'×','X':'×','/':'÷','-':'−','+':'+','^':'xʸ','(':'(',')':')','%':'%','.':'.',',':'.','s':'√','S':'√','Enter':'=','=':'=','Backspace':'⌫','Escape':'AC','Delete':'AC'};
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target.closest&&e.target.closest('input,textarea,select'))return;
  const k=/^[0-9]$/.test(e.key)?e.key:KB[e.key];if(!k)return;
  if(e.key==='Enter'&&e.target.closest&&e.target.closest('button,a')&&!e.target.closest('#calc'))return;
  e.preventDefault();press(k);
  const b=keysEl.querySelector(`[data-k="${CSS.escape(k)}"]`);if(b){b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),120)}
});
renderHist();render();


/* dark / light theme toggle */
const root=document.documentElement,themeBtn=$('themeBtn');
const sysDark=matchMedia('(prefers-color-scheme: dark)');
let savedTheme=null;try{savedTheme=localStorage.getItem('theme')}catch(e){}
const setTheme=(t,save)=>{
  root.dataset.theme=t;
  themeBtn.setAttribute('aria-label',t==='dark'?'Switch to light theme':'Switch to dark theme');
  themeBtn.title=themeBtn.getAttribute('aria-label');
  if(save){savedTheme=t;try{localStorage.setItem('theme',t)}catch(e){}}
};
setTheme(savedTheme==='dark'||savedTheme==='light'?savedTheme:(sysDark.matches?'dark':'light'),false);
themeBtn.addEventListener('click',()=>{
  const t=root.dataset.theme==='dark'?'light':'dark';
  setTheme(t,true);
  themeBtn.classList.remove('spin');void themeBtn.offsetWidth;themeBtn.classList.add('spin');
  say(t==='dark'?'Dark theme':'Light theme');
});
/* follow the device setting until the visitor picks a theme themselves */
sysDark.addEventListener('change',e=>{if(!savedTheme)setTheme(e.matches?'dark':'light',false)});
}
