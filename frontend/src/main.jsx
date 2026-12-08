import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import Configurator from './Configurator.jsx'
import HardwareArt from './HardwareArt.jsx'

const money = (n) => new Intl.NumberFormat('ru-KZ').format(n) + ' ₸'

function App() {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [sort,setSort]=useState('default')
  const [inStock,setInStock]=useState(false)
  const [category, setCategory] = useState('Все')
  const [cart, setCart] = useState({})
  const [token,setToken] = useState('')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [notice,setNotice] = useState('')
  const [orders,setOrders] = useState([])
  const [admin,setAdmin] = useState(null)
  const [stats,setStats]=useState(null)
  const [customers,setCustomers]=useState([])
  const [draft,setDraft] = useState({name:'',category:'',price_kzt:0,stock:0})
  const [editId,setEditId] = useState(null)
  const [favorites,setFavorites] = useState(()=>{try{return JSON.parse(localStorage.getItem('techstore-favorites')||'[]')}catch{return []}})
  useEffect(()=>{localStorage.setItem('techstore-favorites',JSON.stringify(favorites))},[favorites])
  const [onlyFavorites,setOnlyFavorites] = useState(false)
  const [compare,setCompare] = useState([])
  async function openAdmin(){try{const [o,s,c]=await Promise.all([api('admin/orders'),api('admin/stats'),api('admin/customers')]);setAdmin(o);setStats(s);setCustomers(c)}catch(e){setNotice(e.message)}}
  async function saveProduct(){try{await api('admin/products'+(editId?'/'+editId:''),editId?'PUT':'POST',draft);setItems(await api('products'));setEditId(null);setDraft({name:'',category:'',price_kzt:0,stock:0});setNotice('Товар сохранён')}catch(e){setNotice(e.message)}}

  async function api(path,method='GET',body) {
    const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})})
    const data=await r.json()
    if(!r.ok) throw new Error(typeof data.detail==='string'?data.detail:'Проверьте введённые данные')
    return data
  }
  async function auth(register) {
    try {
      if(register) await api('register','POST',{email,password})
      const data=await api('login','POST',{email,password})
      setToken(data.token);setPassword('');setNotice('Вы вошли в аккаунт')
    } catch(e){setNotice(e.message)}
  }
  async function checkout(){
    try {
      const order=await api('orders','POST',{items:Object.entries(cart).filter(([id,q])=>q>0).map(([id,q])=>({product_id:Number(id),quantity:q}))})
      setCart({});setNotice('Заказ №'+order.id+' оформлен');setItems(await api('products'))
    }catch(e){setNotice(e.message)}
  }
  useEffect(() => {
    fetch('/api/products')
      .then(r => { if (!r.ok) throw new Error('API недоступен'); return r.json() })
      .then(setItems)
      .catch(() => setError('Не удалось загрузить товары. Запусти backend: uvicorn app.main:app --reload'))
  }, [])
  const categories = ['Все', ...new Set(items.map(p => p.category))]
  const visible = useMemo(() => items.filter(p =>
    (!inStock || p.stock>0) && (!onlyFavorites || favorites.includes(p.id)) && (category === 'Все' || p.category === category) &&
    p.name.toLowerCase().includes(query.toLowerCase())
  ).sort((a,b)=>sort==='asc'?a.price_kzt-b.price_kzt:sort==='desc'?b.price_kzt-a.price_kzt:sort==='name'?a.name.localeCompare(b.name):a.id-b.id), [items, category, query, onlyFavorites, favorites, sort, inStock])
  const qty = Object.values(cart).reduce((a, b) => a + b, 0)
  const total = items.reduce((a, p) => a + (cart[p.id] || 0) * p.price_kzt, 0)
  const add = (p) => setCart(prev => ({ ...prev, [p.id]: Math.min(p.stock, (prev[p.id] || 0) + 1) }))
  return <div>
    <header><div className="shell top"><strong className="logo">Tech<span>Store</span></strong><nav><a href="#catalog">Каталог</a><a href="#builder">Сборка ПК</a><a href="#account">Аккаунт</a><a href="#about">О проекте</a></nav><a href="#account" className="cart">🛒 Корзина: {qty} · {money(total)}</a></div></header>
    <main className="shell">
      <section className="hero"><div><div className="eyebrow">КОМПЬЮТЕРНЫЕ КОМПЛЕКТУЮЩИЕ</div><h1>Собери свой <em>идеальный ПК.</em></h1><p>Процессоры, видеокарты, память и накопители. Выбирай комплектующие по отличной цене.</p><a className="cta" href="#catalog">Смотреть каталог →</a></div><div className="hero-graphic">⚡<small>TECHSTORE / HARDWARE</small></div></section>
      <section id="catalog"><div className="section-title"><div><div className="eyebrow">SHOP / 01</div><h2>Каталог комплектующих</h2></div><div className="count">{visible.length} товаров</div></div>
        <div className="filters"><input aria-label="Поиск" placeholder="Поиск по названию..." value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Категория" value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></div>
        {error && <div className="error">{error}</div>}
        <div className="filters"><select aria-label="Сортировка" value={sort} onChange={e=>setSort(e.target.value)}><option value="default">По умолчанию</option><option value="asc">Сначала дешевле</option><option value="desc">Сначала дороже</option><option value="name">По названию</option></select><label><input type="checkbox" checked={inStock} onChange={e=>setInStock(e.target.checked)}/> Только в наличии</label></div><button onClick={()=>setOnlyFavorites(v=>!v)}>{onlyFavorites?"Все товары":"Избранное"}</button><div className="products">{visible.map(p=><article className="product" key={p.id}><div className="product-art"><HardwareArt category={p.category}/>{p.stock===0&&<span className="sold-out">Нет в наличии</span>}</div><div className="product-body"><button onClick={()=>setFavorites(v=>v.includes(p.id)?v.filter(x=>x!==p.id):[...v,p.id])}>{favorites.includes(p.id)?"♥":"♡"}</button><button onClick={()=>setCompare(v=>v.includes(p.id)?v.filter(x=>x!==p.id):v.length<4?[...v,p.id]:v)}> {compare.includes(p.id)?"Убрать":"Сравнить"}</button><div className="category">{p.category}</div><h3>{p.name}</h3><p className="stock">{p.stock ? '● В наличии · ' + p.stock + ' шт.' : 'Нет в наличии'}</p><div className="purchase"><div>{p.original_price>p.price_kzt&&<del>{money(p.original_price)}</del>}<strong>{money(p.price_kzt)}</strong></div><button disabled={!p.stock || (cart[p.id]||0)>=p.stock} onClick={()=>add(p)}>{(cart[p.id]||0)>0 ? '+ Ещё' : 'В корзину'}</button></div></div></article>)}</div>
        {!error && items.length===0 && <p>Загружаем каталог...</p>}
        {!error && items.length>0 && visible.length===0 && <p>По запросу ничего не найдено.</p>}
      </section>
      <div id="builder"><Configurator items={items} money={money}/></div><section className="about"><h2>Сравнение товаров</h2>{items.filter(p=>compare.includes(p.id)).map(p=><p key={p.id}>{p.name} — {p.category} — {money(p.price_kzt)} — остаток {p.stock}</p>)}</section>
      <section className="about" id="account"><h2>Аккаунт и корзина</h2>
      {!token?<div className="filters"><input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/><input type="password" placeholder="Пароль (от 8 символов)" value={password} onChange={e=>setPassword(e.target.value)}/><button onClick={()=>auth(false)}>Войти</button><button onClick={()=>auth(true)}>Регистрация</button></div>:<div><p>{email}</p><button onClick={async()=>{try{await api('logout','POST')}catch(e){setNotice(e.message)}finally{setToken('');setOrders([]);setAdmin(null);setStats(null);setCustomers([])}}}>Выйти</button><button onClick={async()=>{try{setOrders(await api('orders'))}catch(e){setNotice(e.message)}}}>Мои заказы</button></div>}
      {items.filter(p=>cart[p.id]>0).map(p=><p key={p.id}>{p.name} × {cart[p.id]} <button onClick={()=>setCart(c=>({...c,[p.id]:Math.max(0,c[p.id]-1)}))}>−</button></p>)}
      <p>Итого: {money(total)}</p><button disabled={!token||!qty} onClick={checkout}>Оформить заказ</button><p role="status">{notice}</p>
      {orders.map(o=><p key={o.id}>Заказ №{o.id} · {money(o.total)} · {o.status}</p>)}</section>
      {token&&<section className="about"><button onClick={openAdmin}>Администрирование</button>{admin!==null&&<div><h2>Статистика магазина</h2>{stats&&<div className="stats-grid">{[['Товары',stats.products],['Клиенты',stats.customers],['Заказы',stats.orders],['Завершённые',stats.completed],['Сумма завершённых',money(stats.completed_value)],['Мало на складе',stats.low_stock]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>}<h2>Клиенты</h2>{customers.map(c=><p key={c.id}>#{c.id} · {c.email}</p>)}<h2>Управление товарами</h2>{items.map(p=><p key={p.id}>{p.name} · {p.stock} <button onClick={()=>{setEditId(p.id);setDraft({name:p.name,category:p.category,price_kzt:p.original_price??p.price_kzt,stock:p.stock})}}>Редактировать</button><button onClick={async()=>{const raw=window.prompt('Скидка в процентах (0–90)', '0');if(raw===null)return;const percent=Number(raw);if(!Number.isInteger(percent)||percent<0||percent>90){setNotice('Введите целое число от 0 до 90');return}try{await api('admin/products/'+p.id+'/discount','PUT',{percent});setItems(await api('products'));setNotice('Скидка сохранена')}catch(e){setNotice(e.message)}}}>Скидка</button></p>)}<div className="filters">{Object.keys(draft).map(k=><input key={k} aria-label={k} placeholder={k} type={typeof draft[k]==='number'?'number':'text'} value={draft[k]} onChange={e=>setDraft(d=>({...d,[k]:typeof d[k]==='number'?Number(e.target.value):e.target.value}))}/>)}<button onClick={saveProduct}>{editId?'Сохранить':'Добавить товар'}</button></div><h2>Заказы</h2>{admin.map(o=><p key={o.id}>№{o.id} · {money(o.total)} <select value={o.status} onChange={async e=>{try{await api('admin/orders/'+o.id,'PATCH',{status:e.target.value});await openAdmin()}catch(err){setNotice(err.message)}}}>{['pending','processing','completed'].map(x=><option key={x}>{x}</option>)}</select></p>)}</div>}</section>}
      <section className="about" id="about"><h2>TechStore — учебный IT-проект</h2><p>Команда: Туленов Мухаммедали (PM / Backend), Максат Мирас (Frontend), Сапабек Аян (Design & QA).</p><p>Учебный магазин: каталог, корзина, аккаунт и оформление заказов без онлайн-оплаты.</p></section>
    </main><footer><div className="shell">© TechStore · Educational project</div></footer>
  </div>
}
createRoot(document.getElementById('root')).render(<App />)
