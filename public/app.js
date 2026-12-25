import {db,$,esc,money,doc,collection,onSnapshot,addDoc,serverTimestamp,STATUS} from "./common.js";
let products=[],cats=[],S={},filter="",cart=[];
try{cart=JSON.parse(localStorage.cart||"[]")}catch{}
const price=p=>p.sale>0?p.sale:p.price;
const fee=()=>$("#form").type.value==="توصيل"?Number(S.fee||0):0;
const sum=()=>cart.reduce((t,i)=>t+i.price*i.qty,0);
const fail=()=>alert("تعذر الاتصال بقاعدة البيانات");
onSnapshot(doc(db,"settings","main"),d=>{S=d.data()||{};
  $("#name").textContent=S.name||"SMART MENU";
  for(const k of ["logo","hero"]) if(S[k]){$("#"+k).src=S[k];$("#"+k).hidden=false}
  if(S.color) document.documentElement.style.setProperty("--gold",S.color);
  $("#info").textContent=[S.hours,S.address,S.phone].filter(Boolean).join(" | ");
  $("#contact").innerHTML=(S.phone?`<a class="btn" href="tel:${esc(S.phone)}">اتصل بنا</a>`:"")+(S.whatsapp?`<a class="btn" href="https://wa.me/${esc(S.whatsapp)}">واتساب</a>`:"");
  drawCart()},fail);
onSnapshot(collection(db,"categories"),s=>{cats=s.docs.map(d=>d.data().name);draw()},fail);
onSnapshot(collection(db,"products"),s=>{products=s.docs.map(d=>({id:d.id,...d.data()}));draw()},fail);
function draw(){
  const tags=["العروض","الأكثر مبيعاً","الجديد","المميزة"];
  $("#cats").innerHTML=["الكل",...tags,...cats].map(c=>`<button data-c="${esc(c)}">${esc(c)}</button>`).join("");
  const q=$("#search").value.trim();
  const match=p=>!filter||filter==="الكل"||p.category===filter||(filter==="العروض"&&p.sale>0)||(p.tags||[]).includes(filter);
  $("#list").innerHTML=products.filter(p=>match(p)&&p.name.includes(q)).map(p=>`<div class="card" data-id="${p.id}">
  ${p.image?`<img src="${esc(p.image)}" alt="" loading="lazy">`:""}<h3>${esc(p.name)}</h3>
  <details><summary>عرض التفاصيل</summary>${esc(p.desc)}</details>
  <p>${p.sale>0?`<s>${money(p.price)}</s> `:""}<b>${money(price(p))}</b></p>
  ${(p.extras||[]).map((e,i)=>`<label><input type="checkbox" value="${i}"> ${esc(e.name)} (+${money(e.price)})</label><br>`).join("")}
  <input type="number" value="1" min="1" max="50"><button class="add">أضف للسلة</button></div>`).join("")||"<p>لا توجد منتجات بعد</p>";
}
function drawCart(){
  try{localStorage.cart=JSON.stringify(cart)}catch{}
  $("#cartBtn").textContent=`السلة (${cart.reduce((t,i)=>t+i.qty,0)})`;
  $("#items").innerHTML=cart.map((i,n)=>`<p>${esc(i.name)} × ${i.qty} = ${money(i.price*i.qty)}
  <button data-n="${n}" data-d="1">+</button><button data-n="${n}" data-d="-1">−</button><button data-n="${n}" data-d="0">حذف</button></p>`).join("")||"<p>السلة فارغة</p>";
  $("#total").textContent=`التوصيل: ${money(fee())} | المجموع: ${money(sum()+fee())}`;
}
$("#search").oninput=draw;
$("#form").type.onchange=drawCart;
$("#cartBtn").onclick=$("#order").onclick=()=>$("#cart").showModal();
document.onclick=e=>{const t=e.target;
  if(t.dataset.c){filter=t.dataset.c;draw()}
  if(t.classList.contains("add")){
    const card=t.closest(".card"),p=products.find(x=>x.id===card.dataset.id);
    const ex=[...card.querySelectorAll("input:checked")].map(c=>p.extras[c.value]);
    const name=p.name+(ex.length?` (${ex.map(x=>x.name).join("، ")})`:"");
    const qty=Math.min(50,Math.max(1,parseInt(card.querySelector("input[type=number]").value)||1));
    const old=cart.find(i=>i.name===name);
    if(old)old.qty+=qty;else cart.push({name,qty,price:price(p)+ex.reduce((a,x)=>a+x.price,0)});
    drawCart();t.textContent="تمت الإضافة ✓";
  }
  if(t.dataset.n){const i=cart[t.dataset.n],d=+t.dataset.d;i.qty+=d;if(!d||i.qty<1)cart.splice(t.dataset.n,1);drawCart()}
};
$("#form").onsubmit=async e=>{e.preventDefault();
  const f=Object.fromEntries(new FormData(e.target)),b=e.submitter;
  if(!cart.length)return alert("السلة فارغة");
  if(f.type==="توصيل"&&!f.address.trim())return alert("اكتب عنوان التوصيل");
  b.disabled=true;
  const order={...f,items:cart,total:sum()+fee(),status:STATUS[0],createdAt:serverTimestamp()};
  try{await addDoc(collection(db,"orders"),order)}catch{b.disabled=false;return alert("لم يُرسل الطلب، حاول مرة ثانية")}
  const msg=`طلب جديد\n${f.name} - ${f.phone}\n${f.type} ${f.address}\n${cart.map(i=>`${i.name} × ${i.qty}`).join("\n")}\nالمجموع: ${money(order.total)}\n${f.notes}`;
  cart=[];drawCart();b.disabled=false;alert("تم تسجيل طلبك");
  if(S.whatsapp)location.href=`https://wa.me/${S.whatsapp}?text=${encodeURIComponent(msg)}`;
};
