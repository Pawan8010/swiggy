const deals=[
 {emoji:'🍛',art:'orange',badge:'UNLOCKED',time:'38 min left',name:'Paneer Dum Biryani Combo',place:'Spice Route · 7:15–7:30 PM',price:119,was:169,count:25,max:30,width:83,next:'₹109 at 30'},
 {emoji:'🍕',art:'yellow',badge:'6 MORE NEEDED',time:'52 min left',name:'Farmhouse Pizza Duo',place:'Oven Story · 8:00–8:20 PM',price:139,was:199,count:14,max:20,width:70,next:'₹119 at 20'},
 {emoji:'🥗',art:'green',badge:'NEW CLUSTER',time:'1 hr 14 min',name:'Protein Rice Bowl',place:'Green Fork · 7:30–7:45 PM',price:99,was:149,count:8,max:15,width:53,next:'₹89 at 15'}
];
const signals=[
 {e:'🍛',n:'Biryani',sub:'₹100–₹130 · 7–8 PM',c:25,w:92},{e:'🍕',n:'Pizza',sub:'₹120–₹160 · 8–9 PM',c:18,w:71},{e:'🥗',n:'Healthy dinner',sub:'Under ₹110 · 7–8 PM',c:12,w:48},{e:'🍜',n:'Noodles',sub:'Under ₹100 · 6–7 PM',c:9,w:36}
];
const clusters=[
 ['🍛 Biryani','Veg preferred','25','₹100–₹130','7–8 PM','Very strong'],['🍕 Pizza','Veg majority','18','₹120–₹160','8–9 PM','Strong'],['🥗 Healthy bowls','High protein','12','Under ₹110','7–8 PM','Growing'],['🍜 Noodles','Any dietary','9','Under ₹100','6–7 PM','Emerging']
];

const dealCards=document.getElementById('dealCards');
dealCards.innerHTML=deals.map((d,i)=>`<article class="deal-card"><div class="deal-art ${d.art}"><span>${d.emoji}</span><b class="deal-badge">${d.badge}</b><small class="deal-time">${d.time}</small></div><div class="deal-body"><h3>${d.name}</h3><p>${d.place}</p><div class="deal-meta"><div class="deal-price"><small>ALL-INCLUSIVE</small><strong>₹${d.price}</strong><s>₹${d.was}</s></div><div class="deal-count"><b>${d.count} committed</b><br>of ${d.max} max</div></div><div class="progress-line"><span style="width:${d.width}%"></span></div><div class="thresholds"><span>Current ₹${d.price}</span><b>${d.next}</b></div><div class="deal-action"><button class="secondary-btn details-btn" data-index="${i}">Details</button><button class="join-btn" data-index="${i}">${i===0?'Join at ₹119':'Commit now'}</button></div></div></article>`).join('');

document.getElementById('signalList').innerHTML=signals.map(s=>`<div class="signal"><div class="signal-top"><span class="signal-emoji">${s.e}</span><div class="signal-name"><strong>${s.n}</strong><small>${s.sub}</small></div><div class="signal-count"><b>${s.c}</b><small>students</small></div></div><div class="signal-bar"><span style="width:${s.w}%"></span></div></div>`).join('');

document.getElementById('demandTable').innerHTML=clusters.map((c,i)=>`<tr><td><strong>${c[0]}</strong><small>${c[1]}</small></td><td><strong>${c[2]}</strong></td><td>${c[3]}</td><td>${c[4]}</td><td><span class="signal-chip">${c[5]}</span></td><td><button class="respond-btn" data-cluster="${i}">Respond</button></td></tr>`).join('');

const views={student:'studentView',radar:'radarView',orders:'ordersView',merchant:'merchantView',ops:'opsView'};
function switchView(name){
 document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
 document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.view===name));
 document.getElementById(views[name]).classList.add('active');
 document.querySelector('.sidebar').classList.remove('open'); window.scrollTo(0,0);
}
document.querySelectorAll('.nav-item').forEach(n=>n.addEventListener('click',()=>switchView(n.dataset.view)));
document.querySelectorAll('[data-go]').forEach(n=>n.addEventListener('click',()=>switchView(n.dataset.go)));
document.querySelector('.mobile-menu').addEventListener('click',()=>document.querySelector('.sidebar').classList.toggle('open'));

const modal=document.getElementById('cravingModal'), cravingText=document.getElementById('cravingText');
function openModal(prompt=''){modal.classList.add('open');modal.setAttribute('aria-hidden','false');cravingText.value=prompt;setTimeout(()=>cravingText.focus(),100)}
function closeModal(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true')}
['openCraving','heroCraving','radarCraving'].forEach(id=>document.getElementById(id)?.addEventListener('click',()=>openModal()));
document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>openModal(b.dataset.prompt)));
document.querySelector('.close-modal').addEventListener('click',closeModal);modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});

function toast(title,text){document.getElementById('toastTitle').textContent=title;document.getElementById('toastText').textContent=text;const t=document.getElementById('toast');t.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.remove('show'),3400)}
document.getElementById('findCrowd').addEventListener('click',()=>{const text=cravingText.value.trim()||'Veg biryani under ₹120 at 7 PM';document.getElementById('cravingPlaceholder').textContent=`“${text}”`;closeModal();toast('Craving added to RIT radar','You joined a matching cluster. We’ll alert you when a restaurant responds.');setTimeout(()=>switchView('radar'),700)});
document.querySelectorAll('.join-btn').forEach((b)=>b.addEventListener('click',()=>{const d=deals[+b.dataset.index];b.textContent='Committed ✓';b.style.background='#167a42';toast('Commitment confirmed',`${d.name} · all-inclusive price ₹${d.price}`)}));
document.querySelectorAll('.details-btn').forEach(b=>b.addEventListener('click',()=>switchView('orders')));
document.querySelectorAll('.respond-btn').forEach(b=>b.addEventListener('click',()=>{document.getElementById('newOffer').click()}));
document.getElementById('showCode').addEventListener('click',e=>{e.target.textContent='Pickup code: 7K4P';toast('Pickup code revealed','Show this code at the RIT Main Gate kiosk.')});
function offerAction(){toast('Offer builder ready','Set item, capacity, price tiers, expiry and delivery window.');}
document.getElementById('newOffer').addEventListener('click',offerAction);document.getElementById('editOffer').addEventListener('click',offerAction);
