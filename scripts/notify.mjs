// Gửi thông báo kết quả qua Discord webhook (tag @everyone). Dùng: node notify.mjs "nội dung"
const HOOK=process.env.AZOTA_DISCORD_WEBHOOK || '';
// Đặt biến môi trường: export AZOTA_DISCORD_WEBHOOK='https://discord.com/api/webhooks/...'
export async function notify(content){
  if(!HOOK){ return 'no-webhook'; }
  const r=await fetch(HOOK,{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'Mozilla/5.0'},
    body:JSON.stringify({content:'@everyone '+content,allowed_mentions:{parse:['everyone']}})});
  return r.status;
}
if(process.argv[1] && process.argv[1].endsWith('notify.mjs')){
  const msg=process.argv.slice(2).join(' ')||'test';
  console.log('status', await notify(msg));
}
