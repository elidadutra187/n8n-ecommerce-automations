function transform(events, expectedKind) {
  const supported = ['orders','whatsapp','inventory','crm','catalog','erp','marketplace','seo','support','reports','errors'];
  if (!supported.includes(expectedKind) || !Array.isArray(events) || events.length > 500) throw new Error('INVALID_BATCH');
  const seen = new Set();
  const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
  const number = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
  return events.map(event => {
    if (!event || !id(event.tenant_id) || !id(event.event_id) || event.kind !== expectedKind || !Number.isSafeInteger(event.version) || event.version < 1 || !event.payload || typeof event.payload !== 'object') throw new Error('INVALID_EVENT');
    const key = [event.tenant_id, expectedKind, event.event_id].join(':');
    const out = {tenant_id:event.tenant_id, idempotency_key:key, version:event.version, dry_run:true};
    if (seen.has(key)) return {...out, action:'skip_duplicate'};
    seen.add(key);
    const p=event.payload;
    if (expectedKind==='orders') {
      if (!id(p.order_id) || !['paid','pending','cancelled'].includes(p.status)) throw new Error('INVALID_ORDER');
      return {...out, action:p.status==='paid'?'review_fulfillment':'record_order_state', order_id:p.order_id, status:p.status};
    }
    if (expectedKind==='whatsapp' || expectedKind==='crm') {
      if (!id(p.contact_id) || typeof p.consent!=='boolean' || typeof p.opt_out!=='boolean') throw new Error('INVALID_CONTACT');
      if (p.opt_out || !p.consent) return {...out, action:'suppress_contact', contact_id:p.contact_id};
      return {...out, action:expectedKind==='whatsapp'?'review_approved_template':'qualify_lead', contact_id:p.contact_id};
    }
    if (['inventory','catalog','marketplace'].includes(expectedKind)) {
      if (!id(p.sku) || !Number.isSafeInteger(p.saved_version) || p.saved_version<0) throw new Error('INVALID_PRODUCT');
      if (event.version<=p.saved_version) return {...out,action:'skip_stale',sku:p.sku};
      if (expectedKind==='inventory') {
        if (!Number.isSafeInteger(p.stock) || p.stock<0 || !Number.isSafeInteger(p.threshold) || p.threshold<0) throw new Error('INVALID_STOCK');
        return {...out,action:p.stock<=p.threshold?'review_reorder':'no_change',sku:p.sku,stock:p.stock};
      }
      if (!['active','archived'].includes(p.status)) throw new Error('INVALID_PRODUCT_STATUS');
      return {...out,action:expectedKind==='catalog'?'review_catalog_update':'review_listing_update',sku:p.sku,status:p.status};
    }
    if (expectedKind==='erp') {
      if (!id(p.order_id) || !Array.isArray(p.items) || !p.items.length || p.items.length>100 || p.items.some(i=>!id(i.sku)||!Number.isSafeInteger(i.quantity)||i.quantity<1)) throw new Error('INVALID_ERP_ORDER');
      return {...out,action:'review_erp_export',order_id:p.order_id,items:p.items.map(i=>({sku:i.sku,quantity:i.quantity}))};
    }
    if (expectedKind==='seo') {
      if (!id(p.sku) || typeof p.title!=='string' || !p.title.trim() || p.title.length>160 || /[<>]/.test(p.title)) throw new Error('INVALID_SEO');
      return {...out,action:'review_seo_draft',sku:p.sku,title:p.title.trim()};
    }
    if (expectedKind==='support') {
      if (!id(p.case_id) || !['catalog','installation','billing','other'].includes(p.category)) throw new Error('INVALID_CASE');
      return {...out,action:'human_handoff',case_id:p.case_id,queue:p.category};
    }
    if (expectedKind==='reports') {
      if (![p.revenue,p.spend,p.orders].every(number) || !Number.isSafeInteger(p.orders)) throw new Error('INVALID_METRICS');
      return {...out,action:'review_daily_report',revenue:p.revenue,spend:p.spend,orders:p.orders,roas:p.spend?p.revenue/p.spend:null};
    }
    if (!id(p.operation_id) || !['TIMEOUT','RATE_LIMIT','UNAUTHORIZED','VALIDATION','UNKNOWN'].includes(p.code)) throw new Error('INVALID_ERROR');
    return {...out,action:p.code==='TIMEOUT'?'reconcile_before_retry':'human_review',operation_id:p.operation_id,code:p.code};
  });
}
module.exports={transform};
