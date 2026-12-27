# Room Expenses Pro — د نصب لارښود

دا د اطاق د مصارفو مستقل آنلاین ویب اپ دی. د React/Vite، Supabase Auth او Postgres کاروي.

## امکانات
- پښتو RTL انټرفېس، AFN اسعار
- د Username او Password له لارې ننوتل؛ د کاروونکي ایمیل جلا اختیاري پروفایل فیلډ دی
- ادمین کارن جوړوي او حذفوي، او د خپل مصرف د ثبت/ایدیت/حذف صلاحیتونه ټاکي
- هر کارن یوازې خپل مصرف ایدیت/حذفولی شي؛ ادمین ټول کنټرول لري
- ټول مصارف په مساوي ډول د فعالو اوسېدونکو ترمنځ وېشل کېږي
- د هر کس طلب/باقي په اتومات ډول ښکاري

## ۱) Supabase پروژه
1. په https://supabase.com/dashboard کې نوی Project جوړ کړئ؛ نوم `Room Expenses Pro` ورکړئ.
2. د Project Settings → API څخه Project URL او anon/public key واخلئ.
3. د SQL Editor کې `supabase/schema.sql` ټول کوډ اجرا کړئ.

## ۲) لومړی ادمین جوړول
1. د Supabase → Authentication → Users → Add user له لارې لومړی Auth user جوړ کړئ.
2. د ایمیل په ځای د دې بڼې داخلي ایمیل ورکړئ: `aslam@room.local`؛ پاسورډ پخپله وټاکئ او Email Confirm فعال/تایید کړئ.
3. د جوړ شوي user UUID کاپي کړئ.
4. SQL Editor کې دا کوډ د UUID او نوم سره اجرا کړئ:
```sql
insert into public.profiles(id,full_name,username,email,is_admin,can_add,can_edit,can_delete)
values ('PASTE_AUTH_USER_UUID','محمد اسلم سلیم زي','aslam',null,true,true,true,true);
```
دا ادمین حساب دی. له دې وروسته نور کارنان د اپ دننه د ادمین له برخې جوړېږي.

## ۳) Edge Function د کارن جوړولو/حذفولو لپاره
دا فولډر د Supabase CLI په وسیله deploy کړئ:
```bash
supabase functions deploy admin-users
```
د `admin-users` Edge Function لپاره د Supabase project secrets کې `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` اړین دي. په Supabase-hosted functions کې دا secrets عموماً د پروژې په چاپېریال کې موجود وي؛ که نه وي، د Dashboard → Edge Functions → Secrets کې یې تنظیم کړئ. **Service Role Key هېڅکله په frontend یا عام فایل کې مه ږدئ.**

## ۴) اپ چلول او Deploy
```bash
npm install
cp .env.example .env
```
په `.env` کې `VITE_SUPABASE_URL` او `VITE_SUPABASE_ANON_KEY` ډک کړئ، بیا:
```bash
npm run dev
```
د Vercel لپاره GitHub ته پروژه پورته کړئ او نوی Vercel project له همدې repo څخه جوړ کړئ. Environment Variables کې هماغه دوه `VITE_` متغیرونه ورکړئ. Build command `npm run build` او output directory `dist` دی.

## د حساب محاسبه
د هر فعال کس ونډه = د ټولو مصارفو مجموعه ÷ د فعالو کاروونکو شمېر.
د کس خالص حساب = د هغه ثبت شوي مصارف − د هغه ونډه.
- مثبت: طلبکار دی.
- منفي: باقي دی او باید ورکړي.
- صفر: حساب برابر دی.

## مهم امنیتي یادښت
دا اپ د RLS پالیسۍ کاروي. د `service_role` کلید یوازې د Supabase Edge Function secret کې وساتئ. د پروژې د لومړي ځل نصب، ادمین جوړولو او deploy لپاره کمپیوټر/ترمینل ته اړتیا ده؛ یوازې د Supabase SQL فایل اجرا کول بشپړ live اپ نه خپروي.
