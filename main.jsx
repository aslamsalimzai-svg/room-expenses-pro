async function login(e) {
  e.preventDefault();
  setError('');
  setLoading(true);

  const input = username.trim().toLowerCase();
  const email = input.includes('@') ? input : `${input}@room.local`;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  setLoading(false);

  if (error) {
    setError('کارن نوم یا پاسورډ ناسم دی.');
  }
}
