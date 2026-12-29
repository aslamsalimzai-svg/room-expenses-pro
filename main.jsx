import React, {useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import './style.css';

const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase=url&&key?createClient(url,key):null;
const money=n=>new Intl.NumberFormat('en-US').format(Number(n||0))+' AFN';

function App(){
 const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[profiles,setProfiles]=useState([]),[expenses,setExpenses]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [username,setUsername]=useState(''),[password,setPassword]=useState('');
 const [form,setForm]=useState({amount:'',description:'',spent_on:new Date().toISOString().slice(0,10)});
 const [editing,setEditing]=useState(null),[userForm,setUserForm]=useState({full_name:'',username:'',password:'',email:'',can_add:true,can_edit:true,can_delete:true});

 useEffect(()=>{
  if(!supabase)return;
  supabase.auth.getSession().then(({data})=>setSession(data.session));
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));
  return()=>subscription.unsubscribe();
 },[]);

 useEffect(()=>{
  if(session)loadAll();
  else{setProfile(null);setProfiles([]);setExpenses([])}
 },[session]);

 async function loadAll(){
  setLoading(true);setError('');
  try{
   const {data:p,error:pe}=await supabase.from('profiles').select('*').eq('id',session.user.id).single();
   if(pe)throw pe;
   setProfile(p);
   const [{data:ps,error:e1},{data:es,error:e2}]=await Promise.all([
    supabase.from('profiles').select('*').eq('is_active',true).order('full_name'),
    supabase.from('expenses').select('*').order('spent_on',{ascending:false}).order('created_at',{ascending:false})
   ]);
   if(e1)throw e1;
   if(e2)throw e2;
   setProfiles(ps||[]);
   setExpenses(es||[]);
  }catch(e){setError(e.message||'د معلوماتو په لوستلو کې ستونزه');}
  finally{setLoading(false)}
 }

 async function login(e){
  e.preventDefault();setError('');setLoading(true);
  const input=username.trim().toLowerCase();
  const email=input.includes('@')?input:`${input}@room.local`;
  const {error}=await supabase.auth.signInWithPassword({email,password});
  setLoading(false);
  if(error)setError('کارن نوم یا پاسورډ ناسم دی.');
 }

 async function logout(){await supabase.auth.signOut()}

 async function saveExpense(e){
  e.preventDefault();setError('');
  const payload={amount:Number(form.amount),description:form.description.trim(),spent_on:form.spent_on};
  let q=editing?supabase.from('expenses').update(payload).eq('id',editing.id):supabase.from('expenses').insert({...payload,user_id:session.user.id});
  const {error}=await q;
  if(error)setError(error.message);
  else{
   setNotice('مصرف ثبت شو.');
   setForm({amount:'',description:'',spent_on:new Date().toISOString().slice(0,10)});
   setEditing(null);loadAll();
  }
 }

 async function removeExpense(id){
  if(!confirm('دا مصرف حذف شي؟'))return;
  const {error}=await supabase.from('expenses').delete().eq('id',id);
  if(error)setError(error.message);
  else loadAll();
 }

 async function createUser(e){
  e.preventDefault();setError('');
  const {data:{session:s}}=await supabase.auth.getSession();if(!s){setError('لومړی له اډمین حساب سره ننوزئ.');return;}
  const {data,error}=await supabase.functions.invoke('admin-users',{
   body:{action:'create',...userForm},
   headers:{Authorization:`Bearer ${s.access_token}`}
  });
  if(error||data?.error){setError(data?.error||error.message);return;}
  setUserForm({full_name:'',username:'',password:'',email:'',can_add:true,can_edit:true,can_delete:true});
  setNotice('نوی کارن جوړ شو.');loadAll();
 }

 async function deleteUser(id){
  if(!confirm('دا کارن او حساب یې حذف شي؟'))return;
  const {data:{session:s}}=await supabase.auth.getSession();
  const {data,error}=await supabase.functions.invoke('admin-users',{
   body:{action:'delete',user_id:id},
   headers:{Authorization:`Bearer ${s.access_token}`}
  });
  if(error||data?.error)setError(data?.error||error.message);
  else loadAll();
 }

 const total=expenses.reduce((s,x)=>s+Number(x.amount),0);
 const share=profiles.length?total/profiles.length:0;
 const balances=useMemo(()=>profiles.map(p=>{
  const paid=expenses.filter(x=>x.user_id===p.id).reduce((s,x)=>s+Number(x.amount),0);
  return {...p,paid,net:paid-share};
 }),[profiles,expenses,share]);

 if(!supabase)return <main className="wrap"><section className="card"><h1>د اطاق مصارف</h1><p>د پروژې د نښلولو لپاره د .env فایل کې د Supabase URL او Anon Key ولیکئ.</p><p>لارښود په README-PS.md کې دی.</p></section></main>;

 if(!session)return <main className="wrap narrow"><section className="card">
  <div className="logo">د اطاق حساب</div><h1>سیستم ته ننوتل</h1>
  <p className="muted">خپل کارن نوم او پاسورډ ولیکئ.</p>
  <form onSubmit={login}>
   <label>کارن نوم یا ایمیل</label>
   <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="لکه aslam یا ایمیل" required/>
   <label>پاسورډ</label>
   <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/>
   <button disabled={loading}>ننوتل</button>
  </form>
  {error&&<p className="error">{error}</p>}
 </section></main>;

 return <main className="wrap">
  <header>
   <div><div className="logo small">د اطاق حساب</div><h1>سلام، {profile?.full_name||'کارن'}</h1></div>
   <button className="ghost" onClick={logout}>وتل</button>
  </header>

  {error&&<p className="error">{error}</p>}
  {notice&&<p className="notice">{notice}</p>}
  {loading&&<p className="muted">مهرباني وکړئ انتظار وکړئ...</p>}

  <section className="stats">
   <article><span>ټول مصارف</span><b>{money(total)}</b></article>
   <article><span>د هر کس ونډه</span><b>{money(share)}</b></article>
   <article><span>اوسېدونکي</span><b>{profiles.length}</b></article>
  </section>

  <section className="card">
   <h2>{editing?'مصرف ایدیت کول':'نوی مصرف ثبتول'}</h2>
   {profile?.can_add||profile?.is_admin?
    <form className="grid" onSubmit={saveExpense}>
     <div><label>اندازه (افغانۍ)</label><input type="number" min="1" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} required/></div>
     <div><label>نېټه</label><input type="date" value={form.spent_on} onChange={e=>setForm({...form,spent_on:e.target.value})} required/></div>
     <div className="wide"><label>د مصرف تفصیل</label><input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="لکه د خوراک توکي" required/></div>
     <div className="wide actions">
      <button>{editing?'بدلون خوندي کول':'مصرف ثبتول'}</button>
      {editing&&<button type="button" className="ghost" onClick={()=>{setEditing(null);setForm({amount:'',description:'',spent_on:new Date().toISOString().slice(0,10)})}}>لغوه</button>}
     </div>
    </form>
    :<p className="muted">تاسو د مصرف ثبتولو اجازه نه لرئ.</p>
   }
  </section>

  <section className="card">
   <h2>د هر کس حساب</h2>
   <div className="tablewrap">
    <table>
     <thead><tr><th>نوم</th><th>ټول ورکړل شوي</th><th>ونډه</th><th>حساب</th></tr></thead>
     <tbody>{balances.map(p=><tr key={p.id}>
      <td>{p.full_name}</td><td>{money(p.paid)}</td><td>{money(share)}</td>
      <td className={p.net>=0?'positive':'negative'}>{Math.abs(p.net)<.01?'برابر':p.net>0?`طلب ${money(p.net)}`:`باقي ${money(-p.net)}`}</td>
     </tr>)}</tbody>
    </table>
   </div>
   <p className="hint">مثبت حساب = طلبکار؛ منفي حساب = باید پیسې ورکړي. وېش د فعالو اوسېدونکو ترمنځ مساوي دی.</p>
  </section>

  <section className="card">
   <h2>د مصارفو لېست</h2>
   <div className="tablewrap">
    <table>
     <thead><tr><th>نېټه</th><th>چا ثبت کړی؟</th><th>تفصیل</th><th>اندازه</th><th>عمل</th></tr></thead>
     <tbody>{expenses.map(x=>{
      const owner=profiles.find(p=>p.id===x.user_id);
      const own=x.user_id===session.user.id;
      return <tr key={x.id}>
       <td>{x.spent_on}</td><td>{owner?.full_name||'—'}</td><td>{x.description}</td><td>{money(x.amount)}</td>
       <td className="actions">
        {(profile?.is_admin||(own&&profile?.can_edit))&&<button className="mini" onClick={()=>{setEditing(x);setForm({amount:String(x.amount),description:x.description,spent_on:x.spent_on});window.scrollTo({top:0,behavior:'smooth'})}}>ایدیت</button>}
        {(profile?.is_admin||(own&&profile?.can_delete))&&<button className="mini danger" onClick={()=>removeExpense(x.id)}>حذف</button>}
       </td>
      </tr>
     })}</tbody>
    </table>
   </div>
  </section>

  {profile?.is_admin&&<section className="card">
   <h2>نوی کارن اضافه کول</h2>
   <form className="grid" onSubmit={createUser}>
    <div><label>بشپړ نوم</label><input value={userForm.full_name} onChange={e=>setUserForm({...userForm,full_name:e.target.value})} required/></div>
    <div><label>کارن نوم (English)</label><input value={userForm.username} onChange={e=>setUserForm({...userForm,username:e.target.value})} pattern="[A-Za-z0-9._-]{3,30}" required/></div>
    <div><label>پاسورډ (لږ تر لږه ۸ توري)</label><input type="password" minLength="8" value={userForm.password} onChange={e=>setUserForm({...userForm,password:e.target.value})} required/></div>
    <div><label>ایمیل (اختیاري)</label><input type="email" value={userForm.email} onChange={e=>setUserForm({...userForm,email:e.target.value})}/></div>
    <div className="wide checks">
     <label><input type="checkbox" checked={userForm.can_add} onChange={e=>setUserForm({...userForm,can_add:e.target.checked})}/> خپل مصرف ثبت کړي</label>
     <label><input type="checkbox" checked={userForm.can_edit} onChange={e=>setUserForm({...userForm,can_edit:e.target.checked})}/> خپل مصرف ایدیت کړي</label>
     <label><input type="checkbox" checked={userForm.can_delete} onChange={e=>setUserForm({...userForm,can_delete:e.target.checked})}/> خپل مصرف حذف کړي</label>
    </div>
    <div className="wide"><button>کارن جوړول</button></div>
   </form>
   <h3>کاروونکي</h3>
   {profiles.filter(p=>!p.is_admin).map(p=><div className="userrow" key={p.id}>
    <span>{p.full_name} <small>(@{p.username})</small></span>
    <button className="mini danger" onClick={()=>deleteUser(p.id)}>حذف</button>
   </div>)}
  </section>}

  <footer>Room Expenses Pro · AFN</footer>
 </main>;
}

createRoot(document.getElementById('root')).render(<App/>);
