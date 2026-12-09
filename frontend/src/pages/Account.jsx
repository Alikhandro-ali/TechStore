import React from 'react'
import ProductPhoto from '../ProductPhoto.jsx'

export default function Account({ page, lang, t, token, email, setEmail, password, setPassword, auth, api, logout, setOrders, setNotice, items, cart, setCart, money, total, qty, checkout, notice, orders, receipt, setReceipt, checkingOut }) {
  const label = (ru, kk) => lang === 'kk' ? kk : ru
  const products = items.filter(product => cart[product.id] > 0)

  function updateQuantity(id, quantity) {
    setCart(previous => {
      const updated = { ...previous }
      if (quantity > 0) updated[id] = quantity
      else delete updated[id]
      return updated
    })
  }

  async function loadOrders() {
    try { setOrders(await api('orders')) }
    catch (error) { setNotice(error.message) }
  }

  const isCart = page === "cart"

  return <div id={page} className="account-layout account-centered">
    {!isCart && <section className="about account-profile">
      <h1>{label('Личный кабинет','Жеке кабинет')}</h1>
      {token ? <>
        <p>{email}</p>
        <div className="account-actions">
          <button disabled={checkingOut} onClick={logout}>{t('Выйти')}</button>
          <button onClick={loadOrders}>{t('Мои заказы')}</button>
        </div>
      </> : <div className="account-login">
        <input type="email" aria-label="Email" placeholder="Email" value={email} onChange={event => setEmail(event.target.value)} />
        <input type="password" aria-label={label('Пароль','Құпиясөз')} placeholder={t('Пароль (от 8 символов)')} value={password} onChange={event => setPassword(event.target.value)} />
        <div className="account-actions">
          <button className="primary-button" onClick={() => auth(false)}>{t('Войти')}</button>
          <button onClick={() => auth(true)}>{t('Регистрация')}</button>
        </div>
      </div>}
      {orders.map(order => <div className="order-history-row" key={order.id}>
        <span>№{order.id}<br />{money(order.total)} · {t(order.status)}</span>
        <button onClick={() => setReceipt(order)}>{label('Чек','Түбіртек')}</button>
      </div>)}
    </section>}

    {isCart && <section className="about cart-panel">
      <h2>{t('Корзина')} <span className="cart-count">{qty}</span></h2>
      {products.length ? <>
        <ul className="cart-items">{products.map(product => <li className="cart-item" key={product.id}>
          <div className="cart-thumb"><ProductPhoto name={product.name} category={product.category} /></div>
          <div className="cart-description"><strong>{product.name}</strong><small>{money(product.price_kzt)}</small></div>
          <div className="cart-controls">
            <div className="quantity-stepper">
              <button disabled={checkingOut || cart[product.id]<=1} aria-label={label('Уменьшить количество','Санын азайту')} onClick={() => updateQuantity(product.id, cart[product.id]-1)}>−</button>
              <span>{cart[product.id]}</span>
              <button disabled={checkingOut || cart[product.id]>=product.stock} aria-label={label('Увеличить количество','Санын көбейту')} onClick={() => updateQuantity(product.id, cart[product.id]+1)}>+</button>
            </div>
            <button className="cart-remove" disabled={checkingOut} onClick={() => updateQuantity(product.id, 0)}>{label('Удалить','Өшіру')}</button>
          </div>
          <strong>{money(product.price_kzt * cart[product.id])}</strong>
        </li>)}</ul>
        <div className="cart-summary"><span>{label('Итого','Жиыны')}</span><strong>{money(total)}</strong></div>
        {!token && <p><a href="/account">{label('Войдите, чтобы оформить заказ.','Тапсырыс беру үшін кіріңіз.')}</a></p>}
        <button className="primary-button checkout-button" disabled={!token || checkingOut || products.some(product=>cart[product.id]>product.stock)} onClick={checkout}>
          {checkingOut ? label('Оформляем…','Рәсімделуде…') : t('Оформить заказ')}
        </button>
      </> : <>
        <p>{label('Корзина пока пуста.','Себет әзірге бос.')}</p>
        <a className="cta" href="/catalog">{t('Каталог')}</a>
      </>}
    </section>}
    {notice && <p className="account-notice" role="status">{notice}</p>}

    {receipt && <section className="about receipt-panel" aria-live="polite">
      <div className="receipt-heading"><div>
        <small>{label('Подтверждение оформления','Рәсімдеуді растау')}</small>
        <h2>{label('Чек заказа','Тапсырыс түбіртегі')} №{receipt.id}</h2>
      </div><button onClick={() => window.print()}>{label('Распечатать','Басып шығару')}</button></div>
      <ul className="receipt-items">{receipt.items.map(item => <li key={item.product_id}>
        <span>{item.name}<small>{item.quantity} × {money(item.price_kzt)}</small></span>
        <strong>{money(item.quantity * item.price_kzt)}</strong>
      </li>)}</ul>
      <div className="cart-summary"><span>{label('Итого','Жиыны')}</span><strong>{money(receipt.total)}</strong></div>
    </section>}
  </div>
}
