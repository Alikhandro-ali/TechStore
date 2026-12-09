import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import {translate} from './i18n.js'
import Catalog from './pages/Catalog.jsx'
import Account from './pages/Account.jsx'
import Admin from './pages/Admin.jsx'
import SupportBot from './SupportBot.jsx'

const money = (n) => new Intl.NumberFormat('ru-KZ').format(n) + ' ₸'

function App() {
  const page = ({'/account':'account','/cart':'cart','/admin':'admin'})[location.pathname] || 'catalog'
  const [lang,setLang]=useState(()=>localStorage.getItem('techstore-lang')==='kk'?'kk':'ru')
  const t=key=>translate(lang,key)
  useEffect(()=>{localStorage.setItem('techstore-lang',lang);document.documentElement.lang=lang},[lang])
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [sort,setSort]=useState('default')
  const [inStock,setInStock]=useState(false)
  const [category, setCategory] = useState('Все')
  const [cart, setCart] = useState(()=>{try{return JSON.parse(sessionStorage.getItem('techstore-cart')||'{}')}catch{return {}}})
  const [token,setToken] = useState(()=>sessionStorage.getItem('techstore-token')||'')
  const [email,setEmail] = useState(()=>sessionStorage.getItem('techstore-email')||'')
  const [password,setPassword] = useState('')
  const [notice,setNotice] = useState('')
  const [receipt,setReceipt] = useState(null)
  const [checkingOut,setCheckingOut] = useState(false)
  const checkoutLock = React.useRef(false)
  const [orders,setOrders] = useState([])
  const [admin,setAdmin] = useState(null)
  const [stats,setStats]=useState(null)
  const [customers,setCustomers]=useState([])
  const [draft,setDraft] = useState({name:'',category:'',price_kzt:0,stock:0})
  const [editId,setEditId] = useState(null)
  const [favorites,setFavorites] = useState(()=>{try{return JSON.parse(localStorage.getItem('techstore-favorites')||'[]')}catch{return []}})
  useEffect(()=>{localStorage.setItem('techstore-favorites',JSON.stringify(favorites))},[favorites])
  const [onlyFavorites,setOnlyFavorites] = useState(false)
  async function openAdmin(){try{const [o,s,c]=await Promise.all([api('admin/orders'),api('admin/stats'),api('admin/customers')]);setAdmin(o);setStats(s);setCustomers(c)}catch(e){setNotice(e.message)}}
  async function saveProduct(){try{await api('admin/products'+(editId?'/'+editId:''),editId?'PUT':'POST',draft);setItems(await api('products'));setEditId(null);setDraft({name:'',category:'',price_kzt:0,stock:0});setNotice('Товар сохранён')}catch(e){setNotice(e.message)}}

  async function api(path,method='GET',body) {
    const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})})
    const data=await r.json()
    if(!r.ok) throw new Error(typeof data.detail==='string'?data.detail:'Проверьте введённые данные')
    return data
  }
  useEffect(()=>{sessionStorage.setItem('techstore-cart',JSON.stringify(cart))},[cart])
  useEffect(()=>{
    if (page==='admin' && token) openAdmin()
  },[page,token])

  async function logout(){
    try { await api('logout','POST') }
    catch(e) { setNotice(e.message) }
    finally {
      sessionStorage.removeItem('techstore-token')
      sessionStorage.removeItem('techstore-email')
      setToken('');setReceipt(null);setOrders([]);setAdmin(null);setStats(null);setCustomers([])
    }
  }
  async function auth(register) {
    try {
      if(register) await api('register','POST',{email,password})
      const data=await api('login','POST',{email,password})
      sessionStorage.setItem('techstore-token',data.token)
      sessionStorage.setItem('techstore-email',email)
      setToken(data.token);setPassword('');setNotice('Вы вошли в аккаунт')
    } catch(e){setNotice(e.message)}
  }
  async function checkout(){
    if (checkoutLock.current) return
    checkoutLock.current = true
    setCheckingOut(true)
    setNotice('')
    try {
      const order = await api('orders','POST',{
        items:Object.entries(cart).filter(([,quantity])=>quantity>0)
          .map(([id,quantity])=>({product_id:Number(id),quantity}))
      })
      setReceipt(order)
      setOrders(previous=>[order,...previous.filter(item=>item.id!==order.id)])
      setCart({})
      api('products').then(setItems).catch(()=>setError(t('Не удалось обновить каталог')))
    } catch(e) {
      setNotice(e.message)
    } finally {
      checkoutLock.current = false
      setCheckingOut(false)
    }
  }
  useEffect(() => {
    fetch('/api/products')
      .then(r => { if (!r.ok) throw new Error('API недоступен'); return r.json() })
      .then(setItems)
      .catch(() => setError('Не удалось загрузить товары. Запусти backend: uvicorn app.main:app --reload'))
  }, [])
  const categories = ['Все', ...new Set(items.map(p => p.category))]
  const searchTerm = query.trim().toLowerCase()
  const visible = useMemo(() => items.filter(p =>
    (!inStock || p.stock>0) && (!onlyFavorites || favorites.includes(p.id)) && (category === 'Все' || p.category === category) &&
    [p.name, p.category, translate("kk", p.category)].some(value => value.toLowerCase().includes(searchTerm))
  ).sort((a,b)=>sort==='asc'?a.price_kzt-b.price_kzt:sort==='desc'?b.price_kzt-a.price_kzt:sort==='name'?a.name.localeCompare(b.name):a.id-b.id), [items, category, searchTerm, onlyFavorites, favorites, sort, inStock])
  const qty = Object.values(cart).reduce((a, b) => a + b, 0)
  const total = items.reduce((a, p) => a + (cart[p.id] || 0) * p.price_kzt, 0)
  const add = (p) => setCart(prev => ({ ...prev, [p.id]: Math.min(p.stock, (prev[p.id] || 0) + 1) }))
  return <div>
    <header><div className="shell top"><a href="/catalog" className="logo" aria-label="TechStore"><span className="brand-mark">T</span>Tech<span>Store</span><small>HARDWARE</small></a><nav aria-label={lang==='kk'?'Негізгі мәзір':'Главное меню'}><button className="language-button" onClick={()=>setLang(v=>v==="ru"?"kk":"ru")}>{lang==="ru"?"KZ":"RU"}</button><a href="/catalog" aria-current={page==='catalog'?'page':undefined}>{t("Каталог")}</a><a href="/catalog#builder">{t("Сборка ПК")}</a><a href="/account" aria-current={page==='account'?'page':undefined}>{lang==='kk'?'Жеке кабинет':'Личный кабинет'}</a><a href="/admin" aria-current={page==='admin'?'page':undefined}>{lang==='kk'?'Әкімші панелі':'Админ-панель'}</a></nav><a href="/cart" className="cart" aria-current={page==='cart'?'page':undefined}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 4h2l2.5 11h11L21 7H6"/><circle cx="9" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg><span>{t("Корзина")} <b>{qty}</b></span><small>{money(total)}</small></a></div></header>
    <main className="shell">
      {page==='catalog' && <Catalog t={t} visible={visible} query={query} setQuery={setQuery} category={category} setCategory={setCategory} categories={categories} error={error} sort={sort} setSort={setSort} inStock={inStock} setInStock={setInStock} onlyFavorites={onlyFavorites} setOnlyFavorites={setOnlyFavorites} favorites={favorites} setFavorites={setFavorites} cart={cart} items={items} money={money} add={add} setCart={setCart} /> }
      {(page==='account' || page==='cart') && <Account page={page} lang={lang} receipt={receipt} setReceipt={setReceipt} checkingOut={checkingOut} t={t} token={token} email={email} setEmail={setEmail} password={password} setPassword={setPassword} auth={auth} api={api} logout={logout} setOrders={setOrders} setNotice={setNotice} items={items} cart={cart} setCart={setCart} money={money} total={total} qty={qty} checkout={checkout} notice={notice} orders={orders} /> }
      {page==='admin' && <Admin t={t} token={token} openAdmin={openAdmin} admin={admin} stats={stats} money={money} customers={customers} items={items} editId={editId} setEditId={setEditId} setDraft={setDraft} setNotice={setNotice} api={api} setItems={setItems} draft={draft} saveProduct={saveProduct} notice={notice} /> }
    </main><SupportBot lang={lang} /><footer><div className="shell">© TechStore · Educational project</div></footer>
  </div>
}
createRoot(document.getElementById('root')).render(<App />)
