import { useEffect, useMemo, useState } from 'react';
import { IonApp, IonContent, IonIcon } from '@ionic/react';
import { add, arrowDown, arrowUp, chevronDown, close, ellipsisHorizontal, home, notificationsOutline, search, sparkles, walletOutline, trendingUp, restaurantOutline, carOutline, bagHandleOutline, flashOutline, heartOutline, cafeOutline, airplaneOutline, gridOutline, helpCircleOutline, logOutOutline, arrowForward, checkmarkCircle, personCircleOutline } from 'ionicons/icons';
import { supabase, type Transaction } from './lib/supabase';

const today = new Date();
const iso = (days: number) => { const d = new Date(today); d.setDate(d.getDate() - days); return d.toISOString().slice(0, 10); };
const sample: Transaction[] = [
  { id: '1', title: 'Monthly salary', category: 'Salary', amount: 48500, kind: 'income', occurred_on: iso(1) },
  { id: '2', title: 'Weekly groceries', category: 'Groceries', amount: 2350, kind: 'expense', occurred_on: iso(1) },
  { id: '3', title: 'Coffee with Mia', category: 'Food & drink', amount: 285, kind: 'expense', occurred_on: iso(2) },
  { id: '4', title: 'Grab ride', category: 'Transport', amount: 190, kind: 'expense', occurred_on: iso(3) },
  { id: '5', title: 'Electricity bill', category: 'Bills', amount: 2180, kind: 'expense', occurred_on: iso(4) },
  { id: '6', title: 'Freelance project', category: 'Side hustle', amount: 8500, kind: 'income', occurred_on: iso(6) },
  { id: '7', title: 'New headphones', category: 'Shopping', amount: 3490, kind: 'expense', occurred_on: iso(8) },
  { id: '8', title: 'Lunch out', category: 'Food & drink', amount: 520, kind: 'expense', occurred_on: iso(10) },
];
const money = (n: number, currency = 'PHP') => new Intl.NumberFormat('en-PH', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(n));
const iconFor = (category: string) => category === 'Groceries' ? basketIcon : category === 'Transport' ? carOutline : category === 'Bills' ? flashOutline : category === 'Shopping' ? bagHandleOutline : category === 'Health' ? heartOutline : category === 'Food & drink' ? cafeOutline : category === 'Travel' ? airplaneOutline : walletOutline;
const basketIcon = restaurantOutline;

export default function App() {
  const [rows, setRows] = useState<Transaction[]>(sample);
  const [filter, setFilter] = useState<'All' | 'Income' | 'Expenses'>('All');
  const [period, setPeriod] = useState<'This month' | 'Last month'>('This month');
  const [showForm, setShowForm] = useState(false);
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food & drink');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(iso(0));
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authMessage, setAuthMessage] = useState('');
  const [profileName, setProfileName] = useState('Jamie Parker');
  const [currency, setCurrency] = useState('PHP');
  const [editProfile, setEditProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState('');
  const [currencyDraft, setCurrencyDraft] = useState('PHP');
  const [loading, setLoading] = useState(Boolean(supabase));
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!supabase) {
      try { const saved = localStorage.getItem('pocketwise-transactions'); if (saved) setRows(JSON.parse(saved)); } catch { /* use sample data */ }
      try { const profile = JSON.parse(localStorage.getItem('pocketwise-profile') || '{}'); setProfileName(profile.name || 'Jamie Parker'); setCurrency(profile.currency || 'PHP'); } catch { /* use defaults */ }
      setLoading(false); return;
    }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (data.session) { setProfileName(data.session.user.user_metadata?.display_name || data.session.user.email?.split('@')[0] || ''); void fetchRows(data.session.user.id); } else setLoading(false); });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); if (next) { setCurrency('PHP'); setProfileName(next.user.user_metadata?.display_name || next.user.email?.split('@')[0] || ''); void fetchRows(next.user.id); } else { setProfileName(''); setRows([]); setLoading(false); } });
    return () => data.subscription.unsubscribe();
  }, []);

  const fetchRows = async (userId?: string) => {
    if (!supabase) return;
    setLoading(true);
    const [transactions, profile] = await Promise.all([
      supabase.from('transactions').select('*').order('occurred_on', { ascending: false }).limit(100),
      userId ? supabase.from('profiles').select('display_name,currency').eq('id', userId).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    if (transactions.error) setNotice(transactions.error.message); else setRows(transactions.data || []);
    if (profile.data?.display_name) setProfileName(profile.data.display_name);
    if (profile.data?.currency) setCurrency(profile.data.currency);
    setLoading(false);
  };
  const inPeriod = (t: Transaction) => {
    const d = new Date(today.getFullYear(), today.getMonth() - (period === 'Last month' ? 1 : 0), 1);
    return t.occurred_on.slice(0, 7) === `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const visibleRows = useMemo(() => rows.filter(inPeriod).filter(t => filter === 'All' || t.kind === (filter === 'Income' ? 'income' : 'expense')), [rows, filter, period]);
  const income = rows.filter(inPeriod).filter(t => t.kind === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expenses = rows.filter(inPeriod).filter(t => t.kind === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const balance = income - expenses;
  const monthName = new Intl.DateTimeFormat('en', { month: 'long' }).format(today);
  const expenseCats = ['Food & drink', 'Transport', 'Shopping', 'Bills', 'Health', 'Travel', 'Other'];
  const categorySpend = expenseCats.map(name => ({ name, total: rows.filter(inPeriod).filter(t => t.kind === 'expense' && t.category === name).reduce((s, t) => s + Number(t.amount), 0) })).filter(c => c.total > 0).sort((a, b) => b.total - a.total).slice(0, 4);
  const budget = 30000;
  const budgetPct = Math.min(expenses / budget * 100, 100);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const item: Transaction = { id: crypto.randomUUID(), title: title.trim(), category, amount: Number(amount), kind, occurred_on: date };
    if (!item.title || item.amount <= 0) return;
    if (supabase && session) {
      const { data, error } = await supabase.from('transactions').insert({ title: item.title, category, amount: item.amount, kind, occurred_on: date, user_id: session.user.id }).select().single();
      if (error) { setNotice(error.message); return; } setRows(prev => [data, ...prev]);
    } else { const next = [item, ...rows]; setRows(next); localStorage.setItem('pocketwise-transactions', JSON.stringify(next)); }
    setTitle(''); setAmount(''); setShowForm(false); setNotice(`${kind === 'income' ? 'Income' : 'Expense'} added`); window.setTimeout(() => setNotice(''), 2800);
  };
  const signIn = async (e: React.FormEvent) => {
    e.preventDefault(); if (!supabase || !email || !password) return;
    const result = authMode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { display_name: signupName.trim() || email.split('@')[0] } } });
    setAuthMessage(result.error ? result.error.message : authMode === 'login' ? 'Signed in successfully.' : 'Account created. Check your email if confirmation is required.');
  };
  const resetPassword = async () => {
    if (!supabase || !email) { setAuthMessage('Enter your email address first.'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    setAuthMessage(error ? error.message : 'Password reset link sent. Check your email.');
  };
  const openProfile = () => { setProfileDraft(profileName || session?.user?.email?.split('@')[0] || ''); setCurrencyDraft(currency); setEditProfile(true); };
  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = profileDraft.trim(); if (!name) return;
    if (supabase && session) {
      const { error } = await supabase.from('profiles').upsert({ id: session.user.id, display_name: name, currency: currencyDraft, updated_at: new Date().toISOString() });
      if (error) { setNotice(error.message); return; }
      const { error: metadataError } = await supabase.auth.updateUser({ data: { display_name: name } });
      if (metadataError) { setNotice(metadataError.message); return; }
    } else localStorage.setItem('pocketwise-profile', JSON.stringify({ name, currency: currencyDraft }));
    setProfileName(name); setCurrency(currencyDraft); setEditProfile(false); setNotice('Profile updated'); window.setTimeout(() => setNotice(''), 2800);
  };
  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) { setNotice(error.message); return; }
    setEditProfile(false); setAuthMessage('');
  };
  const remove = async (id: string) => {
    if (supabase && session) { const { error } = await supabase.from('transactions').delete().eq('id', id); if (error) { setNotice(error.message); return; } }
    const next = rows.filter(t => t.id !== id); setRows(next); if (!supabase) localStorage.setItem('pocketwise-transactions', JSON.stringify(next));
  };

  if (supabase && !session && loading) return <IonApp><IonContent><div className="auth-page"><div className="auth-card"><Brand/><p className="auth-copy">Loading your secure account…</p></div></div></IonContent></IonApp>;
  if (supabase && !session && !loading) return <IonApp><IonContent><div className="auth-page"><div className="auth-card"><Brand/><div className="auth-icon"><IonIcon icon={personCircleOutline}/></div><p className="eyebrow">YOUR MONEY, IN ONE PLACE</p><h1>{authMode === 'login' ? <>Welcome back to<br/>a clearer way to spend.</> : <>Create your<br/>Pocketwise account.</>}</h1><p className="auth-copy">{authMode === 'login' ? 'Sign in to see your money in focus.' : 'A few details and you’re ready to get started.'}</p><div className="kind-tabs auth-tabs"><button type="button" className={authMode==='login'?'chosen':''} onClick={()=>{setAuthMode('login');setAuthMessage('')}}>Log in</button><button type="button" className={authMode==='signup'?'chosen':''} onClick={()=>{setAuthMode('signup');setAuthMessage('')}}>Create account</button></div><form onSubmit={signIn}>{authMode==='signup' && <><label className="field-label">Your name</label><input type="text" maxLength={80} value={signupName} onChange={e=>setSignupName(e.target.value)} placeholder="Jamie Parker"/></>}<label className="field-label">Email address</label><input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/><label className="field-label">Password</label><input type="password" required minLength={6} autoComplete={authMode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/><button className="primary full" type="submit">{authMode==='login'?'Log in':'Create account'} <IonIcon icon={arrowForward}/></button></form>{authMode==='login' && <button className="forgot-password" onClick={()=>void resetPassword()}>Forgot your password?</button>}{authMessage && <p className="auth-message">{authMessage}</p>}<p className="auth-safe"><IonIcon icon={checkmarkCircle}/> Your financial data stays private and secure.</p></div></div></IonContent></IonApp>;

  return <IonApp><IonContent fullscreen><div className="app-shell">
    <aside className="sidebar"><Brand/><div className="workspace-label">WORKSPACE</div><button className="nav-item active"><IonIcon icon={home}/> <span>Overview</span></button><button className="nav-item" onClick={() => setFilter('Expenses')}><IonIcon icon={walletOutline}/> <span>Transactions</span><span className="nav-count">{rows.length}</span></button><button className="nav-item" onClick={() => document.getElementById('budget-card')?.scrollIntoView({ behavior: 'smooth' })}><IonIcon icon={trendingUp}/> <span>Budgets</span></button><button className="nav-item" onClick={() => setNotice('Insights are on the way')}><IonIcon icon={gridOutline}/> <span>Insights</span><span className="soon">SOON</span></button><div className="sidebar-bottom"><div className="sidebar-help"><div className="help-icon"><IonIcon icon={helpCircleOutline}/></div><strong>Need a hand?</strong><p>We’re here to help you feel good about money.</p><button onClick={() => setNotice('Help center coming soon')}>Visit help center <IonIcon icon={arrowForward}/></button></div><div className="profile-row"><button className="profile-edit-trigger" onClick={openProfile}><div className="avatar">{(profileName || session?.user?.email || 'J')[0].toUpperCase()}</div><div className="profile-info"><strong>{profileName || session?.user?.email?.split('@')[0] || 'Jamie Parker'}</strong><span>{currency} · Personal account</span></div></button>{session && <button className="icon-btn" title="Sign out" onClick={() => supabase?.auth.signOut()}><IonIcon icon={logOutOutline}/></button>}</div></div></aside>
    <main className="main"><header className="topbar"><div className="breadcrumb">Your space <span>/</span> <strong>Overview</strong></div><div className="top-actions"><button className="icon-btn" aria-label="Search" onClick={() => setNotice('Search is coming soon')}><IonIcon icon={search}/></button><button className="icon-btn notification" aria-label="Notifications" onClick={() => setNotice('You’re all caught up')}><IonIcon icon={notificationsOutline}/><i/></button><button className="top-avatar avatar-button" aria-label="Edit profile" onClick={openProfile}>{(profileName || session?.user?.email || 'J')[0].toUpperCase()}</button></div></header>
      <div className="page-content"><section className="welcome-row"><div><div className="date-kicker">{today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div><h1>Your money, <span>in focus.</span> <span className="wave">✳</span></h1><p>A little clarity goes a long way. Here’s your financial snapshot.</p></div><button className="primary add-button" onClick={() => setShowForm(true)}><IonIcon icon={add}/> Add transaction</button></section>
      {!supabase && <div className="demo-note"><IonIcon icon={sparkles}/> You’re exploring with sample data. Entries save on this device. Connect Supabase to sync securely.</div>}
      <section className="summary-grid"><article className="balance-card"><div className="balance-top"><span className="metric-label">TOTAL BALANCE</span><span className="balance-mark"><IonIcon icon={walletOutline}/></span></div><div className="balance-amount">{money(balance,currency)}</div><div className="balance-footer"><span className="balance-pill"><IonIcon icon={trendingUp}/> Looking good</span><span>Income minus expenses</span></div><div className="balance-decoration decor-one"/><div className="balance-decoration decor-two"/></article><article className="metric-card"><div className="metric-top"><span className="metric-label">INCOME</span><span className="metric-icon income-icon"><IonIcon icon={arrowDown}/></span></div><div className="metric-value">{money(income,currency)}</div><div className="metric-bottom"><span className="trend-up">↗ &nbsp;On track</span><span>This month</span></div><div className="mini-bars income-bars">{[28,42,35,54,43,60,46,72,54,82,63,92].map((h,i)=><i style={{height:`${h}%`}} key={i}/>)}</div></article><article className="metric-card"><div className="metric-top"><span className="metric-label">EXPENSES</span><span className="metric-icon expense-icon"><IonIcon icon={arrowUp}/></span></div><div className="metric-value">{money(expenses,currency)}</div><div className="metric-bottom"><span className="trend-calm">↓ &nbsp;Under budget</span><span>This month</span></div><div className="mini-bars expense-bars">{[70,55,64,45,59,42,51,36,48,32,40,30].map((h,i)=><i style={{height:`${h}%`}} key={i}/>)}</div></article></section>
      <section className="content-grid"><article className="panel transactions-panel"><div className="panel-heading"><div><div className="section-title">Recent transactions <span className="count-badge">{visibleRows.length}</span></div><p>Your latest money moves</p></div><button className="select-button" onClick={() => setPeriod(period === 'This month' ? 'Last month' : 'This month')}>{period}<IonIcon icon={chevronDown}/></button></div><div className="filter-tabs">{(['All','Income','Expenses'] as const).map(x=><button key={x} className={filter===x?'selected':''} onClick={()=>setFilter(x)}>{x}</button>)}</div><div className="transaction-list">{loading ? <div className="empty-state">Loading your transactions…</div> : visibleRows.length ? visibleRows.slice(0,7).map(t=><div className="transaction-row" key={t.id}><div className={`transaction-icon ${t.kind}`}><IonIcon icon={iconFor(t.category)}/></div><div className="transaction-desc"><strong>{t.title}</strong><span>{t.category}</span></div><div className="transaction-date">{new Intl.DateTimeFormat('en', { month:'short', day:'numeric' }).format(new Date(`${t.occurred_on}T12:00:00`))}</div><div className={`transaction-amount ${t.kind}`}>{t.kind==='income'?'+':'−'}{money(t.amount,currency)}</div><button className="delete-btn" title="Delete transaction" onClick={()=>void remove(t.id)}><IonIcon icon={close}/></button></div>) : <div className="empty-state">Nothing here yet. Add a transaction to get started.</div>}</div><button className="view-all" onClick={() => setFilter('All')}>Showing latest activity <IonIcon icon={arrowForward}/></button></article>
      <div className="right-column"><article className="panel budget-panel" id="budget-card"><div className="panel-heading"><div><div className="section-title">Monthly budget</div><p>A gentle spending guide</p></div><button className="more-btn" onClick={() => setNotice('Budget editing is coming soon')} aria-label="Budget options"><IonIcon icon={ellipsisHorizontal}/></button></div><div className="budget-amount"><strong>{money(expenses,currency)}</strong><span>of {money(budget,currency)}</span></div><div className="progress-track"><div style={{width:`${budgetPct}%`}}/></div><div className="budget-foot"><span>{Math.round(budgetPct)}% used</span><span>{money(Math.max(0,budget-expenses),currency)} left</span></div><div className="budget-divider"/><div className="category-heading"><span>TOP CATEGORIES</span><span>{monthName.toUpperCase()}</span></div>{categorySpend.length ? categorySpend.map(c=><div className="category-row" key={c.name}><span className={`category-dot ${c.name.toLowerCase().split(' ')[0].replace('&','')}`}/><span className="category-name">{c.name}</span><strong>{money(c.total,currency)}</strong></div>) : <div className="category-empty">Your spending categories will show up here.</div>}</article><article className="tip-card"><div className="tip-spark"><IonIcon icon={sparkles}/></div><div><div className="tip-label">A SMALL MONEY NOTE</div><h3>Little steps add up.</h3><p>Tracking your spending is a great first step toward your goals.</p></div><span className="tip-decoration">✳</span></article></div></section><footer className="page-footer"><span>Made for a little more peace of mind <span className="footer-heart">♥</span></span><span>POCKETWISE · YOUR PERSONAL FINANCE SPACE</span></footer></div>
    </main>
    {showForm && <div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)setShowForm(false)}}><form className="transaction-modal" onSubmit={save}><div className="modal-heading"><div><div className="eyebrow">MONEY MOVES</div><h2>Add transaction</h2></div><button type="button" className="icon-btn" onClick={()=>setShowForm(false)}><IonIcon icon={close}/></button></div><div className="kind-tabs"><button type="button" className={kind==='expense'?'chosen':''} onClick={()=>{setKind('expense');setCategory('Food & drink')}}>Expense</button><button type="button" className={kind==='income'?'chosen income-chosen':''} onClick={()=>{setKind('income');setCategory('Salary')}}>Income</button></div><label className="field-label">Description</label><input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Coffee with a friend"/><label className="field-label">Amount <span>{currency}</span></label><div className="amount-input"><span>{new Intl.NumberFormat('en', {style:'currency',currency, currencyDisplay:'narrowSymbol'}).formatToParts(0).find(p=>p.type==='currency')?.value}</span><input required min="0.01" step="0.01" type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00"/></div><div className="form-two"><div><label className="field-label">Category</label><select value={category} onChange={e=>setCategory(e.target.value)}>{(kind==='income'?['Salary','Side hustle','Gift','Investment','Other']:expenseCats).map(c=><option key={c}>{c}</option>)}</select></div><div><label className="field-label">Date</label><input required type="date" value={date} onChange={e=>setDate(e.target.value)}/></div></div><button className="primary full modal-submit" type="submit">Save {kind} <IonIcon icon={arrowForward}/></button></form></div>}
    {editProfile && <div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)setEditProfile(false)}}><form className="transaction-modal" onSubmit={saveProfile}><div className="modal-heading"><div><div className="eyebrow">YOUR ACCOUNT</div><h2>Edit profile</h2></div><button type="button" className="icon-btn" aria-label="Close" onClick={()=>setEditProfile(false)}><IonIcon icon={close}/></button></div><div className="profile-preview"><div className="avatar profile-large">{(profileDraft || 'J')[0].toUpperCase()}</div><div><strong>{session?.user?.email || 'Demo account'}</strong><span>{session ? 'Signed in securely' : 'Saved on this device'}</span></div></div><label className="field-label">Display name</label><input required maxLength={80} value={profileDraft} onChange={e=>setProfileDraft(e.target.value)} placeholder="Your name"/><label className="field-label">Preferred currency</label><select value={currencyDraft} onChange={e=>setCurrencyDraft(e.target.value)}>{[['PHP','Philippine peso'],['USD','US dollar'],['EUR','Euro'],['GBP','British pound'],['CAD','Canadian dollar'],['AUD','Australian dollar']].map(([code,label])=><option value={code} key={code}>{code} · {label}</option>)}</select><button className="primary full modal-submit" type="submit">Save profile <IonIcon icon={arrowForward}/></button>{session && <button type="button" className="logout-button" onClick={()=>void signOut()}><IonIcon icon={logOutOutline}/> Log out</button>}</form></div>}
    {notice && <div className="toast"><IonIcon icon={checkmarkCircle}/>{notice}<button onClick={()=>setNotice('')}><IonIcon icon={close}/></button></div>}
  </div></IonContent></IonApp>;
}

function Brand() { return <div className="brand"><span className="brand-mark"><span/><span/><span/><span/></span><span>pocketwise<span className="brand-period">.</span></span></div>; }
