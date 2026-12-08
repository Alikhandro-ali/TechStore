import React,{useState} from 'react'
const specs={
 'AMD Ryzen 5 7600':{socket:'AM5',ram:'DDR5'},
 'Intel Core i5-14600KF':{socket:'LGA1700',ram:'DDR4/DDR5'},
 'MSI B650 Gaming Plus WiFi':{socket:'AM5',ram:'DDR5'},
 'Kingston Fury Beast 32GB DDR5':{ram:'DDR5'},
 'MSI PRO B760M-A WIFI DDR4':{socket:'LGA1700',ram:'DDR4'},
 'Corsair Vengeance 16GB DDR4':{ram:'DDR4'}
}
const categories=['Процессоры','Материнские платы','Оперативная память','Видеокарты','SSD','Блоки питания','Корпуса','Охлаждение']
export default function Configurator({items,money,addBuild,t=(s)=>s}){
 const [chosen,setChosen]=useState({})
 const parts=categories.map(c=>items.find(p=>p.id===Number(chosen[c])))
 const [cpu,board,ram]=parts
 const a=specs[cpu?.name],b=specs[board?.name],r=specs[ram?.name]
 const errors=[]
 if(a&&b&&a.socket!==b.socket) errors.push('Сокеты процессора и платы несовместимы')
 if(b&&r&&b.ram!==r.ram) errors.push('Тип памяти не подходит к плате')
 const known=cpu&&board&&ram&&a&&b&&r
 return <section className="about"><h2>{t("Конфигуратор ПК")}</h2>{categories.map(c=><p key={c}><label>{t(c)} <select value={chosen[c]||''} onChange={e=>setChosen(v=>({...v,[c]:e.target.value}))}><option value="">{t("Выберите")}</option>{items.filter(p=>p.category===c&&p.stock>0).map(p=><option key={p.id} value={p.id}>{p.name} — {money(p.price_kzt)}</option>)}</select></label></p>)}<p>Стоимость: {money(parts.reduce((sum,p)=>sum+(p?.price_kzt||0),0))}</p><p role="status">{errors.length?errors.map(t).join('; '):t(known?'Сокет и тип памяти совместимы':'Выберите CPU, плату и память с известными характеристиками')}</p><button disabled={!known||errors.length>0||parts.some(p=>!p||p.stock<1)} onClick={()=>addBuild(parts)}>{t('Добавить сборку в корзину')}</button><small>{t("Проверка ограничена сокетом и типом RAM для известных моделей. Питание, габариты и BIOS необходимо проверить отдельно.")}</small></section>
}
