// Reliable multi-device cloud sync for Kho Nuoc Sao Vang.
(function(){
  if(window.__SV_SYNC_V6__) return;
  window.__SV_SYNC_V6__=true;

  const CLOUD_URL='https://dinqlgaveujdeyisgpty.supabase.co';
  const CLOUD_KEY='sb_publishable_xFCEf-YDU-F8PJfuoxHD-Q_NlFAWl9N';
  const H={apikey:CLOUD_KEY,'Content-Type':'application/json'};
  const TODAY=()=>dayKey();
  const timers=new Map();
  let pollBusy=false;
  let historyRows=[];

  async function cloud(path,opt={}){
    const res=await fetch(`${CLOUD_URL}/rest/v1/${path}`,{
      ...opt,
      cache:'no-store',
      headers:{...H,...(opt.headers||{})}
    });
    const text=await res.text();
    if(!res.ok) throw new Error(text||`Cloud ${res.status}`);
    return text?JSON.parse(text):null;
  }

  function persistLocal(){
    localStorage.setItem(PRODUCT_KEY,JSON.stringify(products));
    localStorage.setItem(DRAFT_KEY+TODAY(),JSON.stringify(counts));
  }

  function productToRow(p,index){
    return {
      id:String(p.id),
      name:String(p.name||'').trim(),
      case_size:Math.max(1,num(p.caseSize)),
      sort_order:index,
      is_active:true,
      updated_at:new Date().toISOString()
    };
  }

  function rowToProduct(r){
    return {id:String(r.id),name:String(r.name||''),caseSize:Math.max(1,num(r.case_size))};
  }

  function countToRow(productId,date=TODAY()){
    const c=get(productId);
    return {
      date_key:date,
      product_id:String(productId),
      fridge:num(c.fridge),
      loose:num(c.loose),
      cases:num(c.cases),
      updated_at:new Date().toISOString()
    };
  }

  async function upsertProducts(list=products){
    if(!list.length) return;
    await cloud('sv_inventory_products?on_conflict=id',{
      method:'POST',
      headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify(list.map((p,i)=>productToRow(p,i)))
    });
  }

  async function upsertCount(productId){
    if(!products.find(p=>String(p.id)===String(productId))) return;
    await cloud('sv_inventory_counts?on_conflict=date_key,product_id',{
      method:'POST',
      headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify(countToRow(productId))
    });
  }

  async function upsertAllCounts(date=TODAY()){
    if(!products.length) return;
    await cloud('sv_inventory_counts?on_conflict=date_key,product_id',{
      method:'POST',
      headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify(products.map(p=>countToRow(p.id,date)))
    });
  }

  function scheduleCount(productId){
    clearTimeout(timers.get(productId));
    timers.set(productId,setTimeout(()=>{
      upsertCount(productId)
        .then(()=>setTimeout(()=>pullShared(false),120))
        .catch(e=>console.error('Không đồng bộ được số lượng',e));
    },140));
  }

  async function seedCloudIfNeeded(){
    let remote=await cloud('sv_inventory_products?select=id,name,case_size,sort_order,is_active&is_active=eq.true&order=sort_order.asc');
    if(remote?.length) return remote;

    // Cloud is empty: the first refreshed device becomes the shared starting state.
    await upsertProducts(products);
    await upsertAllCounts();
    remote=await cloud('sv_inventory_products?select=id,name,case_size,sort_order,is_active&is_active=eq.true&order=sort_order.asc');
    return remote||[];
  }

  async function pullShared(force=false){
    if(pollBusy) return;
    if(!force && document.activeElement?.classList?.contains('num')) return;
    pollBusy=true;
    try{
      const date=TODAY();
      const [remoteProducts,remoteCounts]=await Promise.all([
        cloud('sv_inventory_products?select=id,name,case_size,sort_order,is_active&is_active=eq.true&order=sort_order.asc'),
        cloud(`sv_inventory_counts?select=product_id,fridge,loose,cases,updated_at&date_key=eq.${encodeURIComponent(date)}`)
      ]);

      if(remoteProducts?.length){
        products=remoteProducts.map(rowToProduct);
        const next={};
        (remoteCounts||[]).forEach(r=>{
          next[String(r.product_id)]={fridge:num(r.fridge),loose:num(r.loose),cases:num(r.cases)};
        });
        products.forEach(p=>{
          if(!next[p.id]) next[p.id]={fridge:0,loose:0,cases:0};
        });
        counts=next;
        persistLocal();
        render();
        if($('#manageDialog')?.open) renderManage();
      }
      await refreshCloudHistory();
      document.documentElement.dataset.cloudSync='ready';
    }catch(e){
      document.documentElement.dataset.cloudSync='offline';
      console.error('Không tải được dữ liệu chung',e);
    }finally{
      pollBusy=false;
    }
  }

  async function refreshCloudHistory(){
    try{
      historyRows=await cloud('sv_inventory_days?select=date_key,saved_at,product_count,total_bottles&order=date_key.desc&limit=30')||[];
      renderHistory();
    }catch(e){
      console.error('Không tải được lịch sử chung',e);
    }
  }

  renderHistory=function(){
    const rows=historyRows||[];
    $('#history').innerHTML=rows.length?rows.map(r=>`<div class="row"><div><div class="rowTitle">${pretty(String(r.date_key))}</div><div class="rowMeta">${num(r.product_count)} loại · ${num(r.total_bottles).toLocaleString('vi-VN')} chai</div></div><div class="actions"><button class="mini" data-load="${r.date_key}">Nạp lại</button><button class="mini danger" data-delhist="${r.date_key}">Xóa</button></div></div>`).join(''):'<div class="empty">Chưa có lần kiểm kê nào được lưu.</div>';
  };

  saveToday=async function(){
    try{
      await upsertProducts(products);
      await upsertAllCounts();
      const totalBottles=products.reduce((s,p)=>s+total(p),0);
      await cloud('sv_inventory_days?on_conflict=date_key',{
        method:'POST',
        headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
        body:JSON.stringify({date_key:TODAY(),saved_at:new Date().toISOString(),product_count:products.length,total_bottles:totalBottles})
      });
      persistLocal();
      await pullShared(true);
      toast('Đã lưu và đồng bộ tất cả máy ✓');
    }catch(e){
      console.error(e);
      toast('Chưa đồng bộ được, kiểm tra mạng');
    }
  };

  loadSnap=async function(k){
    try{
      const rows=await cloud(`sv_inventory_counts?select=product_id,fridge,loose,cases&date_key=eq.${encodeURIComponent(k)}`)||[];
      if(!rows.length) return toast('Ngày này không có dữ liệu chi tiết');
      const loaded={};
      rows.forEach(r=>loaded[String(r.product_id)]={fridge:num(r.fridge),loose:num(r.loose),cases:num(r.cases)});
      counts={};
      products.forEach(p=>counts[p.id]=loaded[p.id]||{fridge:0,loose:0,cases:0});
      persistLocal();
      render();
      await upsertAllCounts(TODAY());
      await pullShared(true);
      scrollTo({top:0,behavior:'smooth'});
      toast('Đã nạp '+pretty(k)+' và đồng bộ');
    }catch(e){
      console.error(e);
      toast('Không nạp được bản kiểm kê');
    }
  };

  removeProduct=async function(id){
    const p=products.find(x=>String(x.id)===String(id));
    products=products.filter(x=>String(x.id)!==String(id));
    delete counts[id];
    persistLocal();
    render();
    renderManage();
    try{
      await cloud(`sv_inventory_products?id=eq.${encodeURIComponent(id)}`,{
        method:'PATCH',
        headers:{Prefer:'return=minimal'},
        body:JSON.stringify({is_active:false,updated_at:new Date().toISOString()})
      });
      await pullShared(true);
      toast(p?`Đã xóa ${p.name} trên tất cả máy`:'Đã xóa loại nước');
    }catch(e){
      console.error(e);
      toast('Đã xóa trên máy này nhưng chưa đồng bộ');
    }
  };

  function bindCloudActions(){
    $('#save').onclick=saveToday;

    $('#productForm').onsubmit=async e=>{
      e.preventDefault();
      const id=$('#editingId').value;
      const name=$('#productName').value.trim();
      const caseSize=Math.max(1,num($('#caseSize').value));
      if(!name) return;
      let p;
      if(id){
        p=products.find(x=>String(x.id)===String(id));
        if(p){p.name=name;p.caseSize=caseSize;}
      }else{
        p={id:uuid(),name,caseSize};
        products.push(p);
        counts[p.id]={fridge:0,loose:0,cases:0};
      }
      persistLocal();
      $('#productDialog').close();
      render();
      renderManage();
      try{
        await upsertProducts(products);
        if(p) await upsertCount(p.id);
        await pullShared(true);
        toast(id?'Đã cập nhật trên tất cả máy':'Đã thêm trên tất cả máy');
      }catch(err){
        console.error(err);
        toast('Đã lưu trên máy này nhưng chưa đồng bộ');
      }
    };

    $('#products').onclick=e=>{
      const del=e.target.closest('[data-delete-product]');
      if(del){removeProduct(del.dataset.deleteProduct);return;}
      const b=e.target.closest('[data-step]');
      if(!b) return;
      const c=get(b.dataset.id),k=b.dataset.key;
      c[k]=Math.max(0,num(c[k])+Number(b.dataset.step));
      persistLocal();
      render();
      scheduleCount(b.dataset.id);
    };

    $('#products').oninput=e=>{
      if(!e.target.matches('.num')) return;
      const {id,key}=e.target.dataset;
      get(id)[key]=num(e.target.value);
      persistLocal();
      const p=products.find(x=>String(x.id)===String(id));
      const card=e.target.closest('.card');
      if(p&&card){
        const c=get(id),t=total(p);
        card.querySelector('.total b').textContent=t;
        card.querySelector('.formula').innerHTML=`${num(c.fridge)} trong tủ + ${num(c.loose)} chai lẻ + ${num(c.cases)} thùng × ${p.caseSize} = <b>${t} chai</b>`;
        stats();
      }
      scheduleCount(id);
    };

    $('#manageList').onclick=e=>{
      const ed=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');
      if(ed){
        const p=products.find(x=>String(x.id)===String(ed.dataset.edit));
        $('#manageDialog').close();
        if(p) openProduct(p);
        return;
      }
      if(del) removeProduct(del.dataset.delete);
    };

    $('#history').onclick=async e=>{
      const load=e.target.closest('[data-load]'),del=e.target.closest('[data-delhist]');
      if(load){loadSnap(load.dataset.load);return;}
      if(del&&confirm('Xóa bản kiểm kê ngày này?')){
        const k=del.dataset.delhist;
        try{
          await Promise.all([
            cloud(`sv_inventory_counts?date_key=eq.${encodeURIComponent(k)}`,{method:'DELETE',headers:{Prefer:'return=minimal'}}),
            cloud(`sv_inventory_days?date_key=eq.${encodeURIComponent(k)}`,{method:'DELETE',headers:{Prefer:'return=minimal'}})
          ]);
          await pullShared(true);
          toast('Đã xóa bản kiểm kê trên tất cả máy');
        }catch(err){
          console.error(err);
          toast('Không xóa được bản kiểm kê');
        }
      }
    };
  }

  async function bootCloud(){
    bindCloudActions();
    try{
      const remote=await seedCloudIfNeeded();
      if(remote.length){
        products=remote.map(rowToProduct);
        await pullShared(true);
      }
      document.documentElement.dataset.cloudSync='ready';
      toast('Đã kết nối dữ liệu chung ☁️');
    }catch(e){
      document.documentElement.dataset.cloudSync='offline';
      console.error('Không khởi động được đồng bộ cloud',e);
      toast('Đang dùng tạm dữ liệu trên máy');
    }

    // Always keep a polling fallback. This is intentionally NOT disabled by Realtime.
    setInterval(()=>{
      if(document.visibilityState==='visible') pullShared(false);
    },1800);
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='visible') pullShared(true);
    });
    window.addEventListener('focus',()=>pullShared(true));
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bootCloud);
  else bootCloud();
})();
