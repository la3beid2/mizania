import { useEffect, useMemo, useState } from 'react'
import { db, money, today, monthKey, type Income, type Expense, totals } from './db'
import { Plus, Wallet, TrendingUp, TrendingDown, Home, PieChart, Settings, Download, Upload, Trash2, X, ArrowDownToLine, ShieldCheck, Sparkles } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const categories = ['مصروفات البيت','البنزين والسيارة','الرصيد والإنترنت','القهوة والمشروبات','السجائر','الأكل والمطاعم','التسوق والمشتريات','المصروفات الشخصية','الترفيه والخروجات','الصحة والأدوية','مصروفات أخرى']
const sources = [{id:'barber',name:'دخل الحلاقة',color:'#35c7a1'},{id:'salary',name:'المرتب',color:'#6da8ff'},{id:'other',name:'دخل خارجي',color:'#d5a6ff'}] as const
type Tab = 'home'|'transactions'|'rent'|'reports'|'settings'
export default function App() {
  const [tab,setTab] = useState<Tab>('home')
  const [inc,setInc] = useState<Income[]>([])
  const [exp,setExp] = useState<Expense[]>([])
  const [rent,setRent] = useState<any[]>([])
  const [sum,setSum] = useState({income:0,spent:0,reserved:0,available:0,total:0,rentPaid:0})
  const [modal,setModal] = useState<'income'|'expense'|'rent'|null>(null)
  const [amount,setAmount] = useState('')
  const [source,setSource] = useState<Income['source']>('barber')
  const [category,setCategory] = useState(categories[0])
  const [date,setDate] = useState(today())
  const [note,setNote] = useState('')
  const [dark,setDark] = useState(true)
  const [rentGoal,setRentGoal] = useState(750)
  const [salary,setSalary] = useState('')
  const [salaryDay,setSalaryDay] = useState('1')
  const [message,setMessage] = useState('')
  const [filter,setFilter] = useState('all')

  async function refresh() {
    const [i,e,r,t] = await Promise.all([db.incomes.orderBy('date').reverse().toArray(),db.expenses.orderBy('date').reverse().toArray(),db.rent.orderBy('date').reverse().toArray(),totals()])
    setInc(i); setExp(e); setRent(r); setSum(t)
  }
  useEffect(()=>{ refresh(); const g=localStorage.getItem('rentGoal'); if(g)setRentGoal(Number(g)); const d=localStorage.getItem('dark'); if(d)setDark(d==='true'); const s=localStorage.getItem('salary'); if(s)setSalary(s); const sd=localStorage.getItem('salaryDay'); if(sd)setSalaryDay(sd) },[])
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('dark',String(dark))},[dark])
  const thisMonth = monthKey()
  const monthIncome = inc.filter(x=>x.date.startsWith(thisMonth)).reduce((s,x)=>s+x.amount,0)
  const monthExpense = exp.filter(x=>x.date.startsWith(thisMonth)).reduce((s,x)=>s+x.amount,0)
  const todayIncome = inc.filter(x=>x.date===today()).reduce((s,x)=>s+x.amount,0)
  const todayExpense = exp.filter(x=>x.date===today()).reduce((s,x)=>s+x.amount,0)
  const rentReserved = rent.filter(x=>x.date.startsWith(thisMonth)).reduce((s,x)=>s+(x.kind==='reserve'?x.amount:x.kind==='release'?-x.amount:0),0)
  const rentPaid = rent.filter(x=>x.date.startsWith(thisMonth)&&x.kind==='payment').reduce((s,x)=>s+x.amount,0)
  const rentProgress = Math.min(100,Math.max(0,(rentReserved/rentGoal)*100))
  const chart = useMemo(()=>Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const k=d.toISOString().slice(0,10);return {day:k.slice(5),دخل:inc.filter(x=>x.date===k).reduce((s,x)=>s+x.amount,0),مصروف:exp.filter(x=>x.date===k).reduce((s,x)=>s+x.amount,0)}}),[inc,exp])
  const txs = [...inc.map(x=>({...x,type:'income' as const})),...exp.map(x=>({...x,type:'expense' as const}))].sort((a,b)=>b.date.localeCompare(a.date))
  function open(kind:'income'|'expense'|'rent'){setModal(kind);setAmount('');setNote('');setDate(today())}
  async function save() {
    const n=Number(amount)
    if(!Number.isFinite(n)||n<=0){setMessage('أدخل مبلغاً صحيحاً أكبر من صفر');return}
    if(modal==='income') await db.incomes.add({source,amount:n,date,note} as Income)
    if(modal==='expense') await db.expenses.add({category,amount:n,date,note} as Expense)
    if(modal==='rent') await db.rent.add({kind:'reserve',amount:n,date,note})
    setModal(null);setMessage('تم حفظ العملية بنجاح');await refresh()
  }
  async function remove(type:string,id:number){if(!confirm('متأكد من حذف العملية؟'))return;if(type==='income')await db.incomes.delete(id);else if(type==='expense')await db.expenses.delete(id);else await db.rent.delete(id);await refresh()}
  async function payRent(){const v=Number(prompt('كم دفعت من صندوق الإيجار؟'));if(!v||v<=0)return;await db.rent.add({kind:'payment',amount:v,date:today(),note:'دفع الإيجار'});await db.expenses.add({amount:v,category:'إيجار',date:today(),note:'دفع من صندوق الإيجار'});await refresh()}
  async function releaseRent(){const v=Number(prompt('كم تريد إرجاعه من المبلغ المحجوز؟'));if(!v||v<=0)return;await db.rent.add({kind:'release',amount:v,date:today(),note:'إرجاع من صندوق الإيجار'});await refresh()}
  async function backup(){const data={version:1,createdAt:new Date().toISOString(),incomes:inc,expenses:exp,rent};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`la3beid-finance-backup-${today()}.json`;a.click();URL.revokeObjectURL(a.href)}
  async function restore(file:File){try{const data=JSON.parse(await file.text());if(data.version!==1)throw Error();await db.transaction('rw',db.incomes,db.expenses,db.rent,async()=>{await db.incomes.clear();await db.expenses.clear();await db.rent.clear();await db.incomes.bulkAdd(data.incomes.map(({id,...x}:any)=>x));await db.expenses.bulkAdd(data.expenses.map(({id,...x}:any)=>x));await db.rent.bulkAdd(data.rent.map(({id,...x}:any)=>x))});await refresh();setMessage('تمت استعادة النسخة الاحتياطية')}catch{setMessage('تعذر استعادة الملف. تأكد أنه نسخة LA3BEID FINANCE صحيحة')}}
  const sourceName=(s:string)=>sources.find(x=>x.id===s)?.name||s
  return <div className="app">
    <header className="top"><div><div className="brand">LA3BEID <b>FINANCE</b></div><small>مساعدك المالي الشخصي</small></div><button className="iconbtn" onClick={()=>setDark(!dark)} title="تغيير المظهر">{dark?'☀️':'🌙'}</button></header>
    {message&&<div className="toast" onClick={()=>setMessage('')}>{message} <X size={15}/></div>}
    <main>
      {tab==='home'&&<><section className="hero"><div className="eyebrow">إجمالي أموالك</div><div className="big">{money(sum.total)}</div><div className="heroGrid"><div><small>المتاح للصرف</small><b>{money(sum.available)}</b></div><div><small>محجوز للإيجار</small><b>{money(sum.reserved)}</b></div></div></section>
        <section className="quick"><button onClick={()=>open('income')} className="quickIncome"><Plus/> إضافة دخل</button><button onClick={()=>open('expense')} className="quickExpense"><TrendingDown/> إضافة مصروف</button><button onClick={()=>open('rent')}><Home/> حجز للإيجار</button></section>
        <section className="section"><div className="sectionHead"><h2>ملخص اليوم</h2><span>{new Date().toLocaleDateString('ar-LY',{weekday:'long',day:'numeric',month:'long'})}</span></div><div className="stats"><div className="stat"><TrendingUp color="#35c7a1"/><small>دخل اليوم</small><b>{money(todayIncome)}</b></div><div className="stat"><TrendingDown color="#f28b82"/><small>مصروف اليوم</small><b>{money(todayExpense)}</b></div><div className="stat"><Wallet/><small>صافي اليوم</small><b>{money(todayIncome-todayExpense)}</b></div></div></section>
        <section className="section rentCard"><div className="sectionHead"><h2>صندوق الإيجار</h2><span>{rentProgress.toFixed(0)}%</span></div><div className="progress"><i style={{width:`${rentProgress}%`}}/></div><div className="rentNumbers"><b>{money(rentReserved)}</b><span>الهدف {money(rentGoal)}</span></div><small>المتبقي: {money(Math.max(0,rentGoal-rentReserved))}</small><div className="rowBtns"><button onClick={()=>open('rent')}>+ تخصيص مبلغ</button><button onClick={payRent}>تسجيل دفع الإيجار</button></div></section>
        <section className="section"><div className="sectionHead"><h2>آخر العمليات</h2><button className="link" onClick={()=>setTab('transactions')}>عرض الكل</button></div><Transactions items={txs.slice(0,5)} remove={remove} sourceName={sourceName}/></section>
      </>}
      {tab==='transactions'&&<section className="section"><div className="sectionHead"><h2>كل العمليات</h2><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">الكل</option><option value="income">الدخل</option><option value="expense">المصروفات</option></select></div><Transactions items={txs.filter(x=>filter==='all'||x.type===filter)} remove={remove} sourceName={sourceName}/></section>}
      {tab==='rent'&&<section className="section"><h2>ادخار الإيجار</h2><div className="rentBig">{money(rentReserved)}<small>من {money(rentGoal)}</small></div><div className="progress"><i style={{width:`${rentProgress}%`}}/></div><h3>المتبقي {money(Math.max(0,rentGoal-rentReserved))}</h3><div className="rowBtns"><button onClick={()=>open('rent')}>تخصيص مبلغ</button><button onClick={payRent}>دفع الإيجار</button><button onClick={releaseRent}>إرجاع مبلغ</button></div><h3>سجل الصندوق</h3>{rent.map(x=><div className="listRow" key={x.id}><div><b>{x.kind==='reserve'?'تخصيص للإيجار':x.kind==='payment'?'دفع الإيجار':'إرجاع مبلغ'}</b><small>{x.date}</small></div><strong>{money(x.amount)}</strong></div>)}</section>}
      {tab==='reports'&&<><section className="section"><h2>تحليل آخر 7 أيام</h2><div className="chart"><ResponsiveContainer width="100%" height={240}><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)"/><XAxis dataKey="day" stroke="var(--muted)"/><YAxis stroke="var(--muted)"/><Tooltip/><Bar dataKey="دخل" fill="#35c7a1" radius={[5,5,0,0]}/><Bar dataKey="مصروف" fill="#f28b82" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section><section className="section"><h2>ملخص الشهر الحالي</h2><div className="listRow"><span>إجمالي الدخل</span><b>{money(monthIncome)}</b></div><div className="listRow"><span>إجمالي المصروفات</span><b>{money(monthExpense)}</b></div><div className="listRow"><span>الفائض</span><b>{money(monthIncome-monthExpense)}</b></div>{sources.map(s=><div className="listRow" key={s.id}><span>{s.name}</span><b>{money(inc.filter(x=>x.date.startsWith(thisMonth)&&x.source===s.id).reduce((a,x)=>a+x.amount,0))}</b></div>)}</section></>}
      {tab==='settings'&&<section className="section"><h2>الإعدادات</h2><label>هدف الإيجار الشهري (د.ل)<input type="number" value={rentGoal} onChange={e=>{setRentGoal(Number(e.target.value));localStorage.setItem('rentGoal',e.target.value)}}/></label><label>قيمة المرتب (د.ل)<input type="number" value={salary} onChange={e=>{setSalary(e.target.value);localStorage.setItem('salary',e.target.value)}} placeholder="أدخل قيمة المرتب"/></label><label>يوم استلام المرتب<input type="number" min="1" max="31" value={salaryDay} onChange={e=>{setSalaryDay(e.target.value);localStorage.setItem('salaryDay',e.target.value)}}/></label><p className="hint">المرتب لا يُسجل تلقائياً ولا يدخل في الرصيد إلا بعد تأكيد استلامه وإضافته كدخل.</p><button className="wide" onClick={backup}><Download/> إنشاء نسخة احتياطية</button><label className="fileBtn"><Upload/> استعادة نسخة احتياطية<input type="file" accept="application/json" onChange={e=>e.target.files?.[0]&&restore(e.target.files[0])}/></label><div className="privacy"><ShieldCheck/><div><b>بياناتك على جهازك</b><small>يستخدم التطبيق قاعدة بيانات محلية داخل المتصفح ولا يرسل معاملاتك إلى خادم خارجي. النسخة الحالية لا تشفّر قاعدة البيانات تلقائياً؛ احفظ النسخ الاحتياطية في مكان آمن.</small></div></div><button className="wide danger" onClick={async()=>{if(confirm('سيتم حذف جميع بياناتك نهائياً. هل أنت متأكد؟')){await db.delete();location.reload()}}}><Trash2/> حذف جميع البيانات</button></section>}
    </main>
    <nav className="nav">{[{id:'home',icon:Wallet,label:'الرئيسية'},{id:'transactions',icon:ArrowDownToLine,label:'العمليات'},{id:'rent',icon:Home,label:'الإيجار'},{id:'reports',icon:PieChart,label:'التقارير'},{id:'settings',icon:Settings,label:'الإعدادات'}].map(n=><button key={n.id} className={tab===n.id?'active':''} onClick={()=>setTab(n.id as Tab)}><n.icon size={20}/><small>{n.label}</small></button>)}</nav>
    {modal&&<div className="overlay" onClick={()=>setModal(null)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="sectionHead"><h2>{modal==='income'?'إضافة دخل':modal==='expense'?'إضافة مصروف':'تخصيص للإيجار'}</h2><button className="iconbtn" onClick={()=>setModal(null)}><X/></button></div><label>المبلغ (د.ل)<input autoFocus type="number" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00"/></label>{modal==='income'&&<label>مصدر الدخل<select value={source} onChange={e=>setSource(e.target.value as Income['source'])}>{sources.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label>}{modal==='expense'&&<label>التصنيف<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>}<label>التاريخ<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>ملاحظة (اختياري)<input value={note} onChange={e=>setNote(e.target.value)} placeholder="أضف ملاحظة"/></label><button className="submit" onClick={save}>حفظ العملية</button></div></div>}
  </div>
}
function Transactions({items,remove,sourceName}:any){if(!items.length)return <div className="empty">لا توجد عمليات مسجلة حتى الآن</div>;return <div>{items.map((x:any)=><div className="listRow" key={`${x.type}-${x.id}`}><div className="txIcon">{x.type==='income'?<TrendingUp color="#35c7a1"/>:<TrendingDown color="#f28b82"/>}</div><div className="txInfo"><b>{x.type==='income'?sourceName(x.source):x.category}</b><small>{x.date}{x.note?` • ${x.note}`:''}</small></div><strong className={x.type==='income'?'positive':'negative'}>{x.type==='income'?'+':'−'}{money(x.amount)}</strong><button className="delete" onClick={()=>remove(x.type,x.id)}><Trash2 size={16}/></button></div>)}</div>}