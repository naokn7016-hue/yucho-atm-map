const SERVERS=["https://overpass.kumi.systems/api/interpreter","https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter"];
const KNOWN=[["ファミリーマート横須賀三笠通り店内",35.280034,139.669690,"yucho"],["横須賀モアーズシティ1階（土日8〜21時）",35.278642,139.669793,"yucho"],["横須賀郵便局（土9〜21時）",35.281744,139.670888,"post"],["横須賀米が浜通郵便局（土は12:30まで・日祝休）",35.278819,139.674281,"post"]].map(([name,lat,lon,type])=>({name,lat,lon,type}));
let seq=0;
async function search(acc){
  const id=++seq,st=$("st");
  map.setView(pos,16);spots=[];draw();$("list").innerHTML="";
  st.textContent="ATMを検索中…";
  const a=`(around:1500,${pos[0].toFixed(3)},${pos[1].toFixed(3)})`;
  const q=`[out:json][timeout:10];(nwr[amenity~"^(atm|bank|post_office)$"]${a};nwr[shop~"^(convenience|supermarket|mall|department_store)$"]${a};);out center;`;
  let found=null;
  for(const url of SERVERS){
    try{
      const c=new AbortController();setTimeout(()=>c.abort(),12000);
      const r=await fetch(url,{method:"POST",body:new URLSearchParams({data:q}),signal:c.signal});
      const j=await r.json();
      if(!r.ok||(j.remark&&!j.elements.length))throw 0;
      j.elements=j.elements.filter(e=>{const t=e.tags||{};return t.amenity!=="post_office"||/郵便局|日本郵便|Japan Post/i.test([t.name,t.brand,t.operator].join(" "))});j.elements.forEach(e=>{const t=e.tags||{};for(const k of ["operator","brand","name"])if(/^(7-?bank|seven ?bank)$/i.test(t[k]||""))t[k]="セブン銀行"});
      found=classify(j.elements);break;
    }catch(e){if(id!==seq)return}
  }
  if(id!==seq)return;
  const near=KNOWN.filter(k=>dist(pos[0],pos[1],k.lat,k.lon)<3000);
  spots=found&&found.length?found:near;draw();if(!found&&!near.length)$("list").innerHTML="";
  st.textContent=found&&found.length?"更新："+new Date().toLocaleTimeString("ja-JP")+(acc!=null?"（位置の誤差 約"+Math.round(acc)+"m）":"（地図で指定した場所）")
    :near.length?"検索サーバーから取得できないため、確認済みの横須賀中央周辺を表示しています。"
    :found?"周辺にATMが見つかりませんでした。下のGoogleマップでも探せます。":"検索サーバーが混雑しています。少し待ってから地図をタップし直すか、下のGoogleマップを使ってください。";
  $("list").insertAdjacentHTML("beforeend",`<a class="go" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent("ゆうちょATM")}/@${pos[0]},${pos[1]},16z">Googleマップでも探す</a>`);
}
function run(){
  const st=$("st");
  if(!window.L)return;
  const fail=e=>{st.textContent=(e&&e.code===1?"位置情報が許可されていません。":"現在地を取得できませんでした。")+"地図をタップすると、その場所の周辺を検索します。SafariやChromeで開くと現在地を使えることがあります。"};
  if(!navigator.geolocation)return fail();
  const id=++seq;st.textContent="現在地を取得中…（地図をタップして指定もできます）";
  navigator.geolocation.getCurrentPosition(p=>{if(id!==seq)return;pos=[p.coords.latitude,p.coords.longitude];search(p.coords.accuracy)},e=>{if(id===seq)fail(e)},{enableHighAccuracy:true,timeout:15000,maximumAge:0});
}
$("upd").addEventListener("click",run);
if(window.L)map.on("click",e=>{pos=[e.latlng.lat,e.latlng.lng];search()});
