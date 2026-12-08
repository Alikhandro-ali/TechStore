import React,{useState} from 'react'
import photos from './productMedia.json'
import HardwareArt from './HardwareArt.jsx'

function ImageWithFallback({name,category,eager}){
 const photo=photos[name]
 const [stage,setStage]=useState(0)
 const candidates=photo?[import.meta.env.BASE_URL+'products/'+photo.slug+'.webp',photo.url]:[]
 if(stage>=candidates.length) return <div className="photo-placeholder"><HardwareArt category={category}/><small>Фото недоступно / Фото қолжетімсіз</small></div>
 return <img className="product-photo" src={candidates[stage]} alt={name} loading={eager?'eager':'lazy'} decoding="async" referrerPolicy="no-referrer" onError={()=>setStage(v=>v+1)}/>
}
export default function ProductPhoto(props){return <ImageWithFallback key={props.name} {...props}/>}
