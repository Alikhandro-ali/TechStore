import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import {translate} from './i18n.js'
import Configurator from './Configurator.jsx'
import ProductPhoto from './ProductPhoto.jsx'

const money = (n) => new Intl.NumberFormat('ru-KZ').format(n) + ' ₸'

function App() {
  const [lang,setLang]=useState(()=>localStorage.getItem('techstore-lang')==='kk'?'kk':'ru')
  const t=key=>translate(lang,key)
  useEffect(()=>{localStorage.setItem('techstore-lang',lang);document.documentElement.lang=lang},[lang])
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
    <header><div className="shell top"><a href="#" className="logo" aria-label="TechStore"><span className="brand-mark">T</span>Tech<span>Store</span><small>HARDWARE</small></a><nav><button onClick={()=>setLang(v=>v==="ru"?"kk":"ru")}>{lang==="ru"?"KZ":"RU"}</button><a href="#catalog">{t("Каталог")}</a><a href="#builder">{t("Сборка ПК")}</a><a href="#account">{t("Аккаунт")}</a><a href="#about">{t("О проекте")}</a></nav><a href="#account" className="cart"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 4h2l2.5 11h11L21 7H6"/><circle cx="9" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg><span>{t("Корзина")} <b>{qty}</b></span><small>{money(total)}</small></a></div></header>
    <main className="shell">
      <section className="hero"><div><div className="eyebrow">{t("КОМПЬЮТЕРНЫЕ КОМПЛЕКТУЮЩИЕ")}</div><h1>{t("Собери свой ")}<em>{t("идеальный ПК.")}</em></h1><p>{t("Процессоры, видеокарты, память и накопители. Выбирай комплектующие по отличной цене.")}</p><div className="hero-actions"><a className="cta" href="#catalog">{t("Смотреть каталог →")}</a><a className="cta secondary" href="#builder">{t("Сборка ПК")}</a></div></div><div className="hero-graphic"><div className="hero-photo"><ProductPhoto name="DeepCool CH560" category="Корпуса" eager/></div><small>DEEPCOOL / CH560</small></div></section><div className="feature-strip"><div><strong>01</strong><span>{t("Каталог комплектующих")}</span></div><div><strong>02</strong><span>{t("Конфигуратор ПК")}</span></div><div><strong>03</strong><span>{t("Сравнение товаров")}</span></div></div>
      <section id="catalog"><div className="section-title"><div><div className="eyebrow">SHOP / 01</div><h2>{t("Каталог комплектующих")}</h2></div><div className="count">{visible.length} товаров</div></div>
        <div className="filters"><input aria-label={t("Поиск")} placeholder={t("Поиск по названию...")} value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label={t("Категория")} value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c} value={c}>{t(c)}</option>)}</select></div>
        {error && <div className="error">{error}</div>}
        <div className="filters"><select aria-label={t("Сортировка")} value={sort} onChange={e=>setSort(e.target.value)}><option value="default">{t("По умолчанию")}</option><option value="asc">{t("Сначала дешевле")}</option><option value="desc">{t("Сначала дороже")}</option><option value="name">{t("По названию")}</option></select><label><input type="checkbox" checked={inStock} onChange={e=>setInStock(e.target.checked)}/> Только в наличии</label></div><div className="catalog-toolbar"><button className="filter-toggle" aria-pressed={onlyFavorites} onClick={()=>setOnlyFavorites(v=>!v)}>{t(onlyFavorites?"Все товары":"Избранное")} {onlyFavorites?"":"· "+favorites.length}</button><span className="count">{t("Сравнение товаров")}: {compare.length}/4</span></div><div className="products">{visible.map(p=><article className="product" key={p.id}><div className="product-art"><ProductPhoto name={p.name} category={p.category}/>{p.original_price>p.price_kzt&&<span className="discount-badge">−{Math.round((1-p.price_kzt/p.original_price)*100)}%</span>}{p.stock===0&&<span className="sold-out">{t("Нет в наличии")}</span>}</div><div className="product-body"><div className="product-tools"><button className="favorite-button" aria-label={t("Избранное")+": "+p.name} aria-pressed={favorites.includes(p.id)} onClick={()=>setFavorites(v=>v.includes(p.id)?v.filter(x=>x!==p.id):[...v,p.id])}>{favorites.includes(p.id)?"♥":"♡"}</button><button aria-pressed={compare.includes(p.id)} onClick={()=>setCompare(v=>v.includes(p.id)?v.filter(x=>x!==p.id):v.length<4?[...v,p.id]:v)}>{t(compare.includes(p.id)?"Убрать":"Сравнить")}</button></div><div className="category">{t(p.category)}</div><h3>{p.name}</h3><p className={"stock "+(!p.stock?"out-of-stock":"")}>{p.stock ? "● "+t("В наличии")+" · "+p.stock+" "+t("шт.") : t("Нет в наличии")}</p><div className="purchase"><div>{p.original_price>p.price_kzt&&<del>{money(p.original_price)}</del>}<strong>{money(p.price_kzt)}</strong></div><button disabled={!p.stock || (cart[p.id]||0)>=p.stock} onClick={()=>add(p)}>{t((cart[p.id]||0)>0 ? '+ Ещё' : 'В корзину')}</button></div></div></article>)}</div>
        {!error && items.length===0 && <p>{t("Загружаем каталог...")}</p>}
        {!error && items.length>0 && visible.length===0 && <p>{t("По запросу ничего не найдено.")}</p>}
      </section>
      <div id="builder"><Configurator items={items} money={money} t={t} addBuild={parts=>setCart(prev=>{const next={...prev};for(const p of parts)next[p.id]=Math.min(p.stock,(next[p.id]||0)+1);return next})}/></div><section className="about"><h2>{t("Сравнение товаров")}</h2>{items.filter(p=>compare.includes(p.id)).map(p=><p key={p.id}>{p.name} — {p.category} — {money(p.price_kzt)} — остаток {p.stock}</p>)}</section>
      <section className="about" id="account"><h2>{t("Аккаунт и корзина")}</h2>
      {!token?<div className="filters"><input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/><input type="password" placeholder={t("Пароль (от 8 символов)")} value={password} onChange={e=>setPassword(e.target.value)}/><button onClick={()=>auth(false)}>{t("Войти")}</button><button onClick={()=>auth(true)}>{t("Регистрация")}</button></div>:<div><p>{email}</p><button onClick={async()=>{try{await api('logout','POST')}catch(e){setNotice(e.message)}finally{setToken('');setOrders([]);setAdmin(null);setStats(null);setCustomers([])}}}>{t("Выйти")}</button><button onClick={async()=>{try{setOrders(await api('orders'))}catch(e){setNotice(e.message)}}}>{t("Мои заказы")}</button></div>}
      {items.filter(p=>cart[p.id]>0).map(p=><p key={p.id}>{p.name} × {cart[p.id]} <button onClick={()=>setCart(c=>({...c,[p.id]:Math.max(0,c[p.id]-1)}))}>−</button></p>)}
      <p>Итого: {money(total)}</p><button className="primary-button" disabled={!token||!qty} onClick={checkout}>{t("Оформить заказ")}</button><p role="status">{notice}</p>
      {orders.map(o=><p key={o.id}>Заказ №{o.id} · {money(o.total)} · {t(o.status)}</p>)}</section>
      {token&&<section className="about"><button onClick={openAdmin}>{t("Администрирование")}</button>{admin!==null&&<div><h2>{t("Статистика магазина")}</h2>{stats&&<div className="stats-grid">{[['Товары',stats.products],['Клиенты',stats.customers],['Заказы',stats.orders],['Завершённые',stats.completed],['Сумма завершённых',money(stats.completed_value)],['Мало на складе',stats.low_stock]].map(([k,v])=><div key={k}><small>{t(k)}</small><strong>{v}</strong></div>)}</div>}<h2>{t("Клиенты")}</h2>{customers.map(c=><p key={c.id}>#{c.id} · {c.email}</p>)}<h2>{t("Управление товарами")}</h2>{items.map(p=><p key={p.id}>{p.name} · {p.stock} <button onClick={()=>{setEditId(p.id);setDraft({name:p.name,category:p.category,price_kzt:p.original_price??p.price_kzt,stock:p.stock})}}>{t("Редактировать")}</button><button onClick={async()=>{const raw=window.prompt('Скидка в процентах (0–90)', '0');if(raw===null)return;const percent=Number(raw);if(!Number.isInteger(percent)||percent<0||percent>90){setNotice('Введите целое число от 0 до 90');return}try{await api('admin/products/'+p.id+'/discount','PUT',{percent});setItems(await api('products'));setNotice('Скидка сохранена')}catch(e){setNotice(e.message)}}}>{t("Скидка")}</button></p>)}<div className="filters">{Object.keys(draft).map(k=><input key={k} aria-label={k} placeholder={k} type={typeof draft[k]==='number'?'number':'text'} value={draft[k]} onChange={e=>setDraft(d=>({...d,[k]:typeof d[k]==='number'?Number(e.target.value):e.target.value}))}/>)}<button onClick={saveProduct}>{t(editId?'Сохранить':'Добавить товар')}</button></div><h2>{t("Заказы")}</h2>{admin.map(o=><p key={o.id}>№{o.id} · {money(o.total)} <select value={o.status} onChange={async e=>{try{await api('admin/orders/'+o.id,'PATCH',{status:e.target.value});await openAdmin()}catch(err){setNotice(err.message)}}}>{['pending','processing','completed'].map(x=><option key={x} value={x}>{t(x)}</option>)}</select></p>)}</div>}</section>}
      <section className="about" id="about"><h2>TechStore — учебный IT-проект</h2><p>Команда: Туленов Мухаммедали (PM / Backend), Максат Мирас (Frontend), Сапабек Аян (Design & QA).</p><p>Учебный магазин: каталог, корзина, аккаунт и оформление заказов без онлайн-оплаты.</p></section>
    </main><footer><div className="shell">© TechStore · Educational project</div></footer>
  </div>
}
createRoot(document.getElementById('root')).render(<App />)
