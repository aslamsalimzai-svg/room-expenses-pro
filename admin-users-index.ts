import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors={ 'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS' };
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS') return new Response('ok',{headers:cors});
 const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}});
 try{
  const url=Deno.env.get('SUPABASE_URL')!, anon=Deno.env.get('SUPABASE_ANON_KEY')!, service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const auth=req.headers.get('Authorization')||'';
  const caller=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:ue}=await caller.auth.getUser(); if(ue||!user)return json({error:'Unauthorized'},401);
  const admin=createClient(url,service);
  const {data:me}=await admin.from('profiles').select('is_admin,is_active').eq('id',user.id).single();
  if(!me?.is_admin||!me.is_active)return json({error:'یوازې ادمین دا کار کولی شي.'},403);
  const body=await req.json();
  if(body.action==='create'){
   const full_name=String(body.full_name||'').trim(), username=String(body.username||'').trim().toLowerCase(), password=String(body.password||'');
   if(!full_name||!/^([a-z0-9._-]){3,30}$/.test(username)||password.length<8)return json({error:'نوم، معتبر کارن نوم او لږ تر لږه ۸ توري پاسورډ اړین دي.'},400);
   const {data:created,error:ce}=await admin.auth.admin.createUser({email:`${username}@room.local`,password,email_confirm:true,user_metadata:{full_name}});
   if(ce)return json({error:ce.message},400);
   const {error:pe}=await admin.from('profiles').insert({id:created.user.id,full_name,username,email:body.email||null,can_add:!!body.can_add,can_edit:!!body.can_edit,can_delete:!!body.can_delete,is_admin:false,is_active:true});
   if(pe){await admin.auth.admin.deleteUser(created.user.id);return json({error:pe.message},400)}
   return json({ok:true});
  }
  if(body.action==='delete'){
   const id=String(body.user_id||''); if(!id||id===user.id)return json({error:'دا کارن نشي حذف کېدای.'},400);
   const {data:target}=await admin.from('profiles').select('is_admin').eq('id',id).single();
   if(!target||target.is_admin)return json({error:'ادمین حساب د دې لارې نه حذف کېږي.'},400);
   const {error:de}=await admin.auth.admin.deleteUser(id);if(de)return json({error:de.message},400);return json({ok:true});
  }
  return json({error:'Unknown action'},400);
 }catch(e){return json({error:String(e)},500)}
});
