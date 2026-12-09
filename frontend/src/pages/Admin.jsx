import React, { useRef } from 'react'

const statusOptions = ['pending', 'processing', 'completed']

export default function Admin({ t, token, openAdmin, admin, stats, money, customers, items, editId, setEditId, setDraft, setNotice, api, setItems, draft, saveProduct, notice }) {
  const form = useRef(null)

  function edit(product) {
    setEditId(product.id)
    setDraft({ name: product.name, category: product.category, price_kzt: product.original_price ?? product.price_kzt, stock: product.stock })
    form.current?.scrollIntoView({ block: 'center' })
    form.current?.querySelector('input')?.focus({ preventScroll: true })
  }

  async function discount(product) {
    const input = window.prompt(t('Скидка в процентах (0–90)'))
    if (input === null) return
    const percent = Number(input)
    if (!input.trim() || !Number.isInteger(percent) || percent < 0 || percent > 90) {
      setNotice(t('Введите целое число от 0 до 90'))
      return
    }
    try {
      await api('admin/products/' + product.id + '/discount', 'PUT', { percent })
      setItems(await api('products'))
      setNotice(t('Скидка сохранена'))
    } catch (error) { setNotice(error.message) }
  }

  async function changeOrder(id, status) {
    try {
      await api('admin/orders/' + id, 'PATCH', { status })
      await openAdmin()
    } catch (error) { setNotice(error.message) }
  }

  const metrics = stats ? [
    ['Товары', stats.products], ['Клиенты', stats.customers], ['Заказы', stats.orders],
    ['Завершённые', stats.completed], ['Сумма завершённых', money(stats.completed_value)], ['Мало на складе', stats.low_stock],
  ] : []
  const fields = [['name', 'Название'], ['category', 'Категория'], ['price_kzt', 'Цена'], ['stock', 'В наличии']]

  return <div className="admin-layout">
    <div className="admin-title">
      <h1>{t('Администрирование')}</h1>
      {!token && <a className="cta" href="/account">{t('Войти')}</a>}
      {token && admin === null && <button onClick={openAdmin}>{t('Обновить')}</button>}
      {notice && <p role="status">{notice}</p>}
    </div>
    {admin !== null && <>
      <section className="about admin-card">
        <h2>{t('Статистика магазина')}</h2>
        <div className="stats-grid">{metrics.map(([label, value]) => <div key={label}>
          <small>{t(label)}</small><strong>{value}</strong>
        </div>)}</div>
      </section>

      <section className="about admin-card">
        <h2>{t('Управление товарами')}</h2>
        <form ref={form} className="admin-form" onSubmit={event => { event.preventDefault(); saveProduct() }}>
          {fields.map(([key, label]) => <label key={key}>
            {t(label)}
            <input required type={typeof draft[key] === 'number' ? 'number' : 'text'} min={0} value={draft[key]}
              onChange={event => setDraft(current => ({ ...current, [key]: typeof current[key] === 'number' ? Number(event.target.value) : event.target.value }))} />
          </label>)}
          <button className="primary-button" type="submit">{t(editId ? 'Сохранить' : 'Добавить товар')}</button>
        </form>
        <ul className="admin-list">{items.map(product => <li className="admin-product" key={product.id}>
          <div><strong>{product.name}</strong><small>{t(product.category)} · {money(product.price_kzt)}</small></div>
          <span className={'admin-stock' + (!product.stock ? ' admin-stock-empty' : '')}>{product.stock} {t('шт.')}</span>
          <div className="admin-actions">
            <button onClick={() => edit(product)}>{t('Редактировать')}</button>
            <button onClick={() => discount(product)}>{t('Скидка')}</button>
          </div>
        </li>)}</ul>
      </section>

      <div className="admin-bottom">
        <section className="about admin-card">
          <h2>{t('Заказы')}</h2>
          <ul className="admin-list">{admin.map(order => <li className="admin-order" key={order.id}>
            <span>№{order.id} · <strong>{money(order.total)}</strong></span>
            <select aria-label={t('Заказы') + ' №' + order.id} value={order.status} onChange={event => changeOrder(order.id, event.target.value)}>
              {statusOptions.map(status => <option key={status} value={status}>{t(status)}</option>)}
            </select>
          </li>)}</ul>
        </section>
        <section className="about admin-card">
          <h2>{t('Клиенты')}</h2>
          <ul className="admin-list">{customers.map(customer => <li className="admin-client" key={customer.id}>
            <span>#{customer.id}</span><strong>{customer.email}</strong>
          </li>)}</ul>
        </section>
      </div>
    </>}
  </div>
}
