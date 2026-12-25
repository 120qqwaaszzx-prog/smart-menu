import {app,db,$,esc,money,STATUS,doc,collection,onSnapshot,addDoc,setDoc,updateDoc,deleteDoc,query,orderBy} from "./common.js";
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
const auth=getAuth(app);let products=[],editing=null,stop=[];
const run=p=>p.then(()=>true,e=>(alert("فشلت العملية: "+e.code),false));
const image=file=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,700/i.width),c=document.createElement("canvas");c.width=i.width*k;c.height=i.height*k;c.getContext("2d").drawImage(i,0,0,c.width,c.height);ok(c.toDataURL("image/webp",.7))};i.onerror=no;i.src=URL.createObjectURL(file)});
$("#login").onsubmit=e=>{e.preventDefault();const f=e.target;run(signInWithEmailAndPassword(auth,f.email.value,f.pass.value))};
$("#out").onclick=()=>signOut(auth);
onAuthStateChanged(auth,u=>{$("#login").hidden=!!u;$("#panel").hidden=!u;stop.forEach(x=>x());stop=[];if(u)listen()});
function listen(){
  const fail=e=>alert("لا توجد صلاحية: "+e.code);
  stop=[
  onSnapshot(doc(db,"settings","main"),d=>{for(const [k,v] of Object.entries(d.data()||{})){const el=$("#settings").elements[k];if(el&&el.type!=="file")el.value=v}},fail),
  onSnapshot(collection(db,"categories"),s=>{
    $("#cats").innerHTML=s.docs.map(d=>`<p>${esc(d.data().name)} <button data-rename="${d.id}">تعديل</button><button data-del="categories/${d.id}">حذف</button></p>`).join("");
    $("#product").category.innerHTML=s.docs.map(d=>`<option>${esc(d.data().name)}</option>`).join("")},fail),
  onSnapshot(collection(db,"products"),s=>{products=s.docs.map(d=>({id:d.id,...d.data()}));
    $("#products").innerHTML=products.map(p=>`<div class="card">${esc(p.name)} - ${money(p.price)}<br><button data-edit="${p.id}">تعديل</button><button data-del="products/${p.id}">حذف</button></div>`).join("")},fail),
  onSnapshot(query(collection(db,"orders"),orderBy("createdAt","desc")),s=>{const o=s.docs.map(d=>({id:d.id,...d.data()}));
    $("#stats").textContent=`عدد الطلبات: ${o.length} | المبيعات المكتملة: ${money(o.filter(x=>x.status==="مكتمل").reduce((t,x)=>t+x.total,0))}`;
    $("#orders").innerHTML=o.map(x=>`<div class="card"><b>${esc(x.name)}</b> ${esc(x.phone)}<p>${esc(x.type)} ${esc(x.address)}</p>${x.items.map(i=>`<div>${esc(i.name)} × ${esc(i.qty)} (${money(i.price)})</div>`).join("")}<p>${esc(x.notes)}</p><b>${money(x.total)}</b><select data-order="${x.id}">${STATUS.map(v=>`<option ${v===x.status?"selected":""}>${v}</option>`).join("")}</select></div>`).join("")},fail)];
}
$("#settings").onsubmit=async e=>{e.preventDefault();const data={};
  for(const el of e.target.elements){if(!el.name)continue;if(el.type!=="file")data[el.name]=el.value.trim();else if(el.files[0])data[el.name]=await image(el.files[0])}
  if(await run(setDoc(doc(db,"settings","main"),data,{merge:true})))alert("تم الحفظ")};
$("#product").onsubmit=async e=>{e.preventDefault();const f=e.target;
  const data={name:f.elements.name.value.trim(),desc:f.desc.value,category:f.category.value,price:+f.price.value,sale:+f.sale.value,
    extras:f.extras.value.split(/[,،]/).map(x=>x.split(":")).filter(x=>x[1]).map(([n,p])=>({name:n.trim(),price:+p||0})),
    tags:f.tags.value.split(/[,،]/).map(x=>x.trim()).filter(Boolean)};
  if(f.image.files[0])data.image=await image(f.image.files[0]);
  if(await run(editing?updateDoc(doc(db,"products",editing),data):addDoc(collection(db,"products"),data)))f.reset()};
$("#product").onreset=()=>editing=null;
$("#seed").onclick=()=>"البرغر,البيتزا,الشاورما,الدجاج المقلي,المشويات,الوجبات السريعة,المقبلات,الحلويات,العصائر الطبيعية,المشروبات الباردة,المشروبات الساخنة".split(",").forEach(n=>run(setDoc(doc(db,"categories",n),{name:n})));
$("#newCat").onclick=()=>{const name=prompt("اسم القسم")?.trim();if(name)run(addDoc(collection(db,"categories"),{name}))};
document.onclick=e=>{const d=e.target.dataset;
  if(d.del&&confirm("تأكيد الحذف؟"))run(deleteDoc(doc(db,d.del)));
  if(d.rename){const name=prompt("الاسم الجديد (غيّر قسم المنتجات التابعة له أيضاً)")?.trim();if(name)run(updateDoc(doc(db,"categories",d.rename),{name}))}
  if(d.edit){const p=products.find(x=>x.id===d.edit),f=$("#product");f.reset();editing=p.id;
    f.elements.name.value=p.name;for(const k of ["desc","category","price","sale"])f[k].value=p[k];
    f.extras.value=(p.extras||[]).map(x=>`${x.name}:${x.price}`).join(", ");f.tags.value=(p.tags||[]).join(", ");f.scrollIntoView()}
};
document.onchange=e=>{const id=e.target.dataset.order;if(id)run(updateDoc(doc(db,"orders",id),{status:e.target.value}))};
