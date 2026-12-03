// DEVKYYY STORE — edit data produk dan kontak admin di bagian konfigurasi.

const ADMIN_WHATSAPP = "6283153748409"; // Ganti dengan nomor WhatsApp admin, format 62...

const products = [
  {id:"panel-basic",name:"Panel Pterodactyl Basic",category:"Panel",price:10000,icon:"▦",desc:"Paket panel untuk kebutuhan server ringan. Detail spesifikasi dikonfirmasi admin."},
  {id:"panel-premium",name:"Panel Pterodactyl Premium",category:"Panel",price:25000,icon:"◈",desc:"Paket panel dengan resource lebih besar sesuai stok dan spesifikasi."},
  {id:"bot-sewa",name:"Sewa Bot WhatsApp",category:"Bot WhatsApp",price:15000,icon:"⌘",desc:"Layanan sewa bot WhatsApp dengan fitur sesuai paket yang tersedia."},
  {id:"bot-custom",name:"Jasa Bot WhatsApp Custom",category:"Bot WhatsApp",price:50000,icon:"✳",desc:"Pembuatan dan konfigurasi bot sesuai kebutuhan yang disepakati."},
  {id:"setup",name:"Jasa Install & Setup",category:"Jasa",price:20000,icon:"⚙",desc:"Bantuan instalasi, konfigurasi server, dan deployment."},
  {id:"maintenance",name:"Maintenance & Recovery",category:"Jasa",price:25000,icon:"⌁",desc:"Pemeriksaan, perawatan, dan pemulihan sistem atau akun milik sendiri."}
];
let cart = [];
let activeVoucher = null;
const rupiah = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const grid=document.getElementById("productGrid"), drawer=document.getElementById("cartDrawer"), overlay=document.getElementById("overlay");
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2500)}
function renderProducts(filter="Semua"){
  grid.innerHTML="";
  products.filter(p=>filter==="Semua"||p.category===filter).forEach(p=>{
    const el=document.createElement("article");el.className="product-card";
    el.innerHTML=`<div class="product-top"><div class="product-icon">${p.icon}</div><span class="product-category">${p.category.toUpperCase()}</span></div><h3>${p.name}</h3><p>${p.desc}</p><div class="product-bottom"><span class="price">${rupiah(p.price)}</span><button class="add-button" data-add="${p.id}">+ Keranjang</button></div>`;
    grid.appendChild(el);
  });
}
function updateCart(){
  document.getElementById("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);
  const subtotal=cart.reduce((s,x)=>s+x.price*x.qty,0);
  const discount=activeVoucher?(activeVoucher.type==="percent"?Math.floor(subtotal*activeVoucher.value/100):Math.min(subtotal,activeVoucher.value)):0;
  document.getElementById("cartTotal").textContent=rupiah(Math.max(0,subtotal-discount));
  const saving=document.getElementById("voucherSaving");if(saving){saving.hidden=!activeVoucher;saving.textContent=activeVoucher?`Potongan: -${rupiah(discount)}`:"";}
  const wrap=document.getElementById("cartItems");
  if(!cart.length){wrap.innerHTML='<div class="empty-cart">Keranjang masih kosong.</div>';return}
  wrap.innerHTML=cart.map(x=>`<div class="cart-row"><div><strong>${x.name} × ${x.qty}</strong><small>${rupiah(x.price*x.qty)}</small></div><button class="remove-item" data-remove="${x.id}">Hapus</button></div>`).join("");
}
function openCart(){drawer.classList.add("show");overlay.classList.add("show")}
function closeCart(){drawer.classList.remove("show");overlay.classList.remove("show")}
grid.addEventListener("click",e=>{const id=e.target.dataset.add;if(!id)return;const p=products.find(x=>x.id===id);const found=cart.find(x=>x.id===id);if(found)found.qty++;else cart.push({...p,qty:1});updateCart();toast("Produk ditambahkan ke keranjang")});
document.getElementById("cartItems").addEventListener("click",e=>{const id=e.target.dataset.remove;if(!id)return;cart=cart.filter(x=>x.id!==id);updateCart()});
document.getElementById("openCart").onclick=openCart;document.getElementById("closeCart").onclick=closeCart;overlay.onclick=closeCart;
document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderProducts(b.dataset.filter)}));
document.getElementById("applyVoucher").addEventListener("click",async()=>{
  const code=document.getElementById("checkoutVoucher").value.trim().toUpperCase();
  const msg=document.getElementById("voucherMessage");
  if(!code){activeVoucher=null;msg.textContent="Masukkan kode voucher.";updateCart();return;}
  if(typeof window.devkyyyValidateVoucher!=="function"){msg.textContent="Sistem voucher belum siap. Coba beberapa saat lagi.";return;}
  const result=await window.devkyyyValidateVoucher(code);
  if(!result.ok){activeVoucher=null;msg.textContent=result.message;updateCart();return;}
  activeVoucher={code,...result.voucher};msg.textContent=`Voucher ${code} berhasil dipakai.`;updateCart();
});
document.getElementById("checkoutForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!cart.length){toast("Keranjang masih kosong");return}
  const name=document.getElementById("customerName").value.trim(),phone=document.getElementById("customerPhone").value.trim();
  const subtotal=cart.reduce((s,x)=>s+x.price*x.qty,0);
  const discount=activeVoucher?(activeVoucher.type==="percent"?Math.floor(subtotal*activeVoucher.value/100):Math.min(subtotal,activeVoucher.value)):0;
  const total=Math.max(0,subtotal-discount);
  const orderId="DVK"+Date.now().toString().slice(-9);
  const order={orderId,name,phone,subtotal,discount,voucherCode:activeVoucher?.code||"",total,items:cart.map(({id,name,price,qty})=>({id,name,price,qty})),createdAt:new Date().toISOString(),status:"Menunggu verifikasi manual"};
  const detail=order.items.map(x=>`${x.name} x${x.qty}`).join(", ");
  const message=`Halo Admin DEVKYYY STORE, pesanan ${orderId}. Nama: ${name}. Produk: ${detail}. Total: ${rupiah(total)}.`;
  const wa=ADMIN_WHATSAPP.includes("x")?"":`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(message)}`;
  cart=[];activeVoucher=null;document.getElementById("checkoutVoucher").value="";document.getElementById("voucherMessage").textContent="Masukkan kode voucher jika punya.";updateCart();closeCart();
  createKipayInvoice(orderId,total,order,message,wa);
});
document.getElementById("contactAdmin").href=ADMIN_WHATSAPP.includes("x")?"#":`https://wa.me/${ADMIN_WHATSAPP}`;
document.getElementById("year").textContent=new Date().getFullYear();
renderProducts();updateCart();
async function createKipayInvoice(orderId,total,order,message,wa){
  toast("Membuat invoice Kipay...");
  try{
    const res=await fetch("/.netlify/functions/create-payment",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount:total,orderId})});
    const data=await res.json();
    if(!res.ok)throw new Error(data.error||"Invoice gagal dibuat");
    const orderWithPayment={...order, trx_id:data.trx_id, payableAmount:data.amount, status:"pending"};
    const local=JSON.parse(localStorage.getItem("devkyyy_orders")||"[]");
    local.push(orderWithPayment);
    localStorage.setItem("devkyyy_orders",JSON.stringify(local));
    window.dispatchEvent(new CustomEvent("devkyyy:checkout",{detail:orderWithPayment}));
    showKipayInvoice(data,wa);
  }catch(e){alert("Gagal membuat invoice: "+e.message+"\nPastikan KIPAY_API_KEY sudah diatur di Netlify dan situs sudah dideploy.");}
}
function showKipayInvoice(data,wa){
  let modal=document.getElementById("kipayInvoice");
  if(!modal){
    modal=document.createElement("div");modal.id="kipayInvoice";modal.className="auth-modal";
    modal.innerHTML=`<div class="auth-card invoice-card"><button class="icon-button auth-close" id="closeInvoice">✕</button><div class="eyebrow">KIPAY QRIS CHECKOUT</div><h2>Scan untuk membayar</h2><p id="invoiceInfo"></p><img id="invoiceQr" alt="QRIS pembayaran" style="width:230px;height:230px;object-fit:contain;background:white;border-radius:12px;padding:8px;display:block;margin:18px auto"><p id="invoiceStatus" style="text-align:center">Menunggu pembayaran...</p><button class="btn btn-primary full" id="checkPayment">Cek status pembayaran</button></div>`;
    document.body.appendChild(modal);
    modal.querySelector("#closeInvoice").onclick=()=>modal.classList.remove("show");
    modal.querySelector("#checkPayment").onclick=async()=>{
      const trx=modal.dataset.trx;
      try{
        const r=await fetch(`/.netlify/functions/payment-status?trx_id=${encodeURIComponent(trx)}`);
        const d=await r.json();if(!r.ok)throw new Error(d.error||"Gagal cek status");
        modal.querySelector("#invoiceStatus").textContent=`Status: ${d.status}`;
        if(d.status==="paid")modal.querySelector("#invoiceStatus").textContent="Pembayaran terverifikasi oleh Kipay. Admin akan memproses pesanan.";
        if(d.status==="expired")modal.querySelector("#invoiceStatus").textContent="Invoice kedaluwarsa. Silakan buat pesanan baru.";
      }catch(e){modal.querySelector("#invoiceStatus").textContent=e.message;}
    };
  }
  modal.dataset.trx=data.trx_id;
  modal.querySelector("#invoiceInfo").textContent=`Invoice ${data.trx_id} • Total bayar ${rupiah(data.amount)} • Berlaku sampai ${data.expires_at||"-"}`;
  const qr=modal.querySelector("#invoiceQr");
  qr.src=data.qr_url||"";
  qr.style.display=data.qr_url?"block":"none";
  if(!data.qr_url)modal.querySelector("#invoiceInfo").textContent+=". QR URL tidak dikembalikan Kipay.";
  modal.querySelector("#invoiceStatus").textContent="Status: pending. Setelah membayar, tekan Cek status pembayaran.";
  modal.classList.add("show");
  if(wa)window.open(wa,"_blank","noopener");
}
