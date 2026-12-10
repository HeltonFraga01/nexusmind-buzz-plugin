const Ru="127.0.0.1",Ku=`http://${Ru}:4199`,Wu="~/.buzz/.scratch/router-telemetry.jsonl";function Ct(a){if(!a)return null;try{return JSON.parse(a)}catch{return null}}async function ht(a,t){var e;if(!((e=a?.host)!=null&&e.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(t)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await a.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function Ho(a){try{const{stdout:t}=await ht(a,["--health-json"]),e=Ct(t),o=e?.body;return e!=null&&e.ok&&e?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},quarantined_models:o.quarantined_models||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},quarantined_models:{},tierFallbackGroups:{},error:e?.error||"Roteador local offline na porta 4199"}}catch(t){return{online:!1,open_circuits:{},open_provider_circuits:{},quarantined_models:{},tierFallbackGroups:{},error:t?.message||"Roteador local offline na porta 4199"}}}async function yo(a){var t;try{const{stdout:e}=await ht(a,["--metrics-json"]),o=Ct(e),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},quarantined_models:n.quarantined_models||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const e of[Wu,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await a.host.readFile(e);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(d=>d.trim().length>0).slice(-300),r=[];for(const d of n){const g=Ct(d);g&&r.push(g)}const i=r.filter(d=>Number(d.status)===200).length,l=r.filter(d=>Number(d.status)===200&&Number(d.hop)>0).length,u=r.map(d=>Number(d.latency_ms||0)).filter(d=>d>0).sort((d,g)=>d-g),s=u.length>0?u[Math.floor(u.length/2)]:0,c={},p={},m={};for(const d of r){const g=String(d.requested_model||"unknown");if(c[g]=(c[g]||0)+1,d.actual_model){const y=`${d.actual_model} (${d.provider||"nexusmind"})`;p[y]=(p[y]||0)+1}for(const y of d.failed_attempts||[]){const v=`${y.model} HTTP ${y.status}`;m[v]=(m[v]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:l,p50_latency_ms:s,by_tier:c,by_model:p,absorbed_errors:m,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}function Zn(a){const t=Math.max(0,Math.round(Number(a)||0));if(t<60)return`${t}s`;const e=Math.floor(t/60),o=t%60;if(e<60)return o>0?`${e}m ${o}s`:`${e}m`;const n=Math.floor(e/60),r=e%60;return r>0?`${n}h ${r}m`:`${n}h`}async function Zi(a,t,e="manual_error_quarantine"){if(!Array.isArray(t)||t.length===0)return{ok:!1,count:0,message:"Nenhum modelo informado para quarentena."};try{const o=JSON.stringify({models:t,reason:e}),{stdout:n}=await ht(a,["--quarantine-models",o]),r=Ct(n),i=r?.body;if(r!=null&&r.ok&&r?.status===200&&i!=null&&i.ok){const l=Number(i.count??(Array.isArray(i.quarantined)?i.quarantined.length:t.length));return{ok:!0,count:l,quarantined_models:i.quarantined_models||{},offlineFallback:!!r.offline_fallback,message:`${l} modelo(s) colocado(s) em quarentena tempor\xE1ria (reavalia\xE7\xE3o autom\xE1tica a cada 5 min).`}}return{ok:!1,count:0,message:r?.error||"Falha ao colocar modelos em quarentena."}}catch(o){return{ok:!1,count:0,message:o?.message||"Roteador local n\xE3o respondeu."}}}async function er(a,t){const e=String(t||"").trim();if(!e)return{ok:!1,released:!1,message:"Modelo n\xE3o informado."};try{const{stdout:o}=await ht(a,["--release-quarantine",e]),n=Ct(o),r=n?.body;return n!=null&&n.ok&&n?.status===200&&r!=null&&r.ok?{ok:!0,released:!!r.released,quarantined_models:r.quarantined_models||{},message:`Modelo ${e} liberado da quarentena.`}:{ok:!1,released:!1,message:n?.error||`Falha ao soltar ${e} da quarentena.`}}catch(o){return{ok:!1,released:!1,message:o?.message||"Roteador local n\xE3o respondeu."}}}async function es(a){try{const{stdout:t}=await ht(a,["--reset-circuits"]),e=Ct(t),o=e?.body;return e!=null&&e.ok&&e?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:e?.error||"Falha ao limpar circuitos."}}catch(t){return{ok:!1,message:t?.message||"Roteador local n\xE3o respondeu."}}}async function Gu(a){try{const{code:t}=await ht(a,["--start-daemon"]);if(t!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${t}).`};await new Promise(o=>setTimeout(o,900));const e=await Ho(a);return e.online?{ok:!0,message:`Roteador Local v${e.version||"2.0"} ativo na porta 4199 (PID ${e.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(t){return{ok:!1,message:`Erro ao iniciar roteador: ${t?.message||String(t)}`}}}async function Vu(a){try{const{code:t}=await ht(a,["--stop-daemon"]);return t===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao parar roteador: ${t?.message||String(t)}`}}}async function ts(a){try{const{code:t,stdout:e}=await ht(a,["--register-provider"]);return t===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${t}): ${e.slice(0,140)}`}}catch(t){return{ok:!1,message:`Erro ao registrar provedor: ${t?.message||String(t)}`}}}function tr(a){if(!a||typeof a!="object")return null;const t=(Array.isArray(a.apis)?a.apis:[]).filter(o=>o?.error==="tls");if(!(a.error==="tls"||Number(a.tlsErrorCount||0)>0||t.length>0))return null;if(typeof a.errorMessage=="string"&&a.errorMessage.trim())return a.errorMessage.trim();const e=t.map(o=>o?.platform||o?.provider).filter(Boolean);return`Falha de certificado TLS ao consultar o gateway NexusMind${e.length>0?` (${e.join(", ")})`:""}. Verifique certifi ou /etc/ssl/cert.pem no macOS.`}async function as(a,t={}){try{const e=["--discover-and-eval","--max-models",String(t.maxModels??80)];t.force&&e.push("--force");const{code:o,stdout:n}=await ht(a,e),r=Ct(n),i=tr(r);return i?{ok:!1,report:r,message:i}:o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,report:r||void 0,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${e?.message||String(e)}`}}}async function Ju(a){try{const{code:t,stdout:e}=await ht(a,["--install-launchagent"]),o=Ct(e);return t===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${t?.message||String(t)}`}}}async function os(a,t){const e=Date.now();try{const{stdout:o}=await ht(a,["--probe-tier",t]),n=Ct(o),r=n?.headers||{};return{tier:t,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-e),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:t,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-e,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function Qu(a,t){const e=Date.now(),{stdout:o}=await ht(a,["--probe-quality-tier",t]),n=Ct(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-e,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-e),error:n.error?String(n.error):void 0}}async function ns(a,t,e){try{const{code:o,stdout:n}=await ht(a,["--set-tier-ladder",t,JSON.stringify(e)]),r=Ct(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${t} (${e.length} modelo${e.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function Hu(a,t){try{const{code:e,stdout:o}=await ht(a,["--clear-tier-ladder",t]),n=Ct(o);return e===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${t} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao restaurar tier: ${e?.message||String(e)}`}}}async function Xu(a,t,e){try{const{code:o,stdout:n}=await ht(a,["--qualify-model",t,e]),r=Ct(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||t),provider:String(r.provider||e),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:t,provider:e,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:t,provider:e,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const rs={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},is=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],ss="nexusmind_vip_policy_v1",Yu="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",ar=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],Xo=["OrgFy Iris","OrgFy Bento","Conselho *"],or=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],nr={version:1,vipModels:[...ar],blockedModels:[],vipAgentPatterns:[...Xo],vipFallbackChain:[...or],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function Mt(a){return String(a||"").trim().toLowerCase()}function ct(a){const t=new Set,e=[];for(const o of a){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();t.has(r)||(t.add(r),e.push(n))}return e}function Zu(a,t){const e=Mt(a);return e?t==="nexusmind_anthropic"?!0:e==="gpt-6.1-terra"||e.startsWith("claude-opus")||e.startsWith("claude-sonnet-5")||e==="claude-sonnet-4-6"||e.startsWith("gpt-6")||e.startsWith("gpt-5"):!1}function da(){var a,t,e,o;try{const n=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,ss);if(!n){const i=[];try{const l=(o=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:o.call(e,"nexusmind_routing_policy");if(l){const u=JSON.parse(l);Array.isArray(u?.autoAssignBlocked)&&i.push(...u.autoAssignBlocked.map(String))}}catch{}return{...nr,blockedModels:ct(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?ct(r.vipModels):[...ar],blockedModels:Array.isArray(r?.blockedModels)?ct(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?ct([...r.vipAgentPatterns,"OrgFy Bento"]):[...Xo],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?ct(r.vipFallbackChain):[...or],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?ct(r.explicitAutoOverrides):[]}}catch{return{...nr}}}async function bo(a,t,e){var o,n,r,i;const l={version:1,vipModels:ct(t.vipModels||[]),blockedModels:ct(t.blockedModels||[]),vipAgentPatterns:ct(t.vipAgentPatterns||Xo),vipFallbackChain:ct(t.vipFallbackChain||or),autoProtectAnthropic:t.autoProtectAnthropic!==!1,explicitAutoOverrides:ct(t.explicitAutoOverrides||[])};let u=Array.isArray(e)?ct(e):[];if(!Array.isArray(e))try{const d=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(d){const g=JSON.parse(d);Array.isArray(g)&&(u=ct(g.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,ss,JSON.stringify(l))}catch{}const s={updatedAt:new Date().toISOString(),vipModels:l.vipModels,blockedModels:ct([...l.blockedModels,...u]),disabledModels:u,vipPolicy:l},c=JSON.stringify(s,null,2)+`
`,p=a?.host;let m=!1;if(typeof p?.writeFile=="function")try{await p.writeFile(Yu,c),m=!0}catch{}if(!m&&typeof p?.spawn=="function")try{const d=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await p.spawn("python",{args:[d]})).exited}catch{}}function ua(a,t=nr){const e=Mt(a);if(!e)return!1;for(const o of t.vipAgentPatterns||Xo){const n=Mt(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(e.startsWith(r)||e.includes(r)))return!0}else if(e===n||e.includes(n))return!0}}return!1}function Ra(a,t,e,o){const n=Mt(a);return!n||(o||[]).some(r=>Mt(r)===n)||(e.blockedModels||[]).some(r=>Mt(r)===n)?"blocked":(e.explicitAutoOverrides||[]).some(r=>Mt(r)===n)?"auto":(e.vipModels||[]).some(r=>Mt(r)===n)||e.autoProtectAnthropic&&t==="nexusmind_anthropic"?"vip":"auto"}function Yo(a,t,e){const o=Mt(t),n=u=>(u||[]).filter(s=>Mt(s)!==o),r=n(a.vipModels),i=n(a.blockedModels),l=n(a.explicitAutoOverrides);return e==="vip"?r.push(t):e==="blocked"?i.push(t):l.push(t),{...a,vipModels:ct(r),blockedModels:ct(i),explicitAutoOverrides:ct(l)}}function rr(a,t){let e={...a,autoProtectAnthropic:!0,vipModels:ct([...a.vipModels,...ar])};for(const o of t||[])Zu(o.id,o.primaryGroup)&&(e=Yo(e,o.id,"vip"));return e}function Zo(a,t){const e=String(t||"").trim();if(!e)return a;const o=Mt(e);return(a.vipAgentPatterns||[]).some(n=>Mt(n)===o)?{...a,vipAgentPatterns:a.vipAgentPatterns.filter(n=>Mt(n)!==o)}:{...a,vipAgentPatterns:ct([...a.vipAgentPatterns,e])}}function en(a){if(!Array.isArray(a))return[];const t=new Set,e=[];for(const o of a){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;t.has(i)||(t.add(i),e.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return e}function ls(a){const t=(a&&typeof a=="object"?a.tierFallbackGroups:null)||{};return{"tier/vip-iris":en(t["group/vip-iris"]),"tier/diretoria":en(t["group/vip-leadership"]),manualTierGroups:Array.isArray(a?.manualTierGroups)?a.manualTierGroups.map(String):[],updatedAt:typeof a?.updatedAt=="string"?a.updatedAt:void 0}}function ds(a,t,e){const o=a&&typeof a=="object"?{...a}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=en(e).map(l=>({...l,manual:!0}));n[t]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(t),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function us(a,t){const e=String(a||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of e){let i=r,l="";const u=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(u)i=u[1].trim(),l=u[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,p]=r.split("@",2);i=c.trim(),l=p.trim()}if(!i)continue;l||(l=String(t(i)||"nexusmind_openai").trim()),l.startsWith("nexusmind_")||(l=`nexusmind_${l}`);const s=i.toLowerCase();o.has(s)||(o.add(s),n.push({model:i,provider:l,manual:!0}))}return n}async function cs(a){const t=a?.host;if(typeof t?.readFile=="function")for(const e of is)try{const o=await t.readFile(e);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof t?.spawn=="function")try{const e=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await t.spawn("python",{args:[e],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function ps(a){const t=await cs(a);return t?ls(t):null}async function ms(a,t,e){const o=rs[t],n=en(e).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${t}.`,groupKey:o};const r=a?.host;if(typeof r?.spawn=="function"){const i=await ns(a,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await cs(a)||{},l=ds(i,o,n);return await r.writeFile(is[1],JSON.stringify(l,null,2)+`
`),{ok:!0,message:`Escada ${t} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const tn=48e3;function gs(a,t=tn){const e=String(a??""),o=Math.max(256,Math.floor(Number(t)||tn));if(e.length<=o)return e;const n=m=>`

[... ${m} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(e.length),i=Math.max(64,o-r.length),l=Math.floor(i*.4),u=i-l,s=Math.max(0,e.length-l-u),c=n(s),p=e.slice(0,l)+c+e.slice(e.length-u);return p.length<=o?p:p.slice(0,o)}function Wt(a){const t=String(a||"").trim().toLowerCase();return t.includes(":free")||t.includes("-free")||t.includes("/free")||t.endsWith("free")||t.startsWith("pol/")||t.startsWith("pollinations/")}function ft(a){const t=String(a||"").trim().toLowerCase();return t?t==="haiku"||t==="flash"||t==="nex-n2-pro"||t==="grok-4.5"||t==="grok-4.5-latest"||t.startsWith("pol/")||t.startsWith("pollinations/")||t.includes("pol/community/")||t.includes("pollinations/community/")||t.includes("gemini-3.8-flash-medium")||t.includes("gemini-4-hydrogen-medium")||t.includes("mistral-large-4-1t-a52b")||t.includes("gemini-3-pro-low")||t.includes("gemini-3-pro-high")||t.includes("claude-sonnet-5-5")||t.includes("claude-opus-5-5")||t.includes("minimax-m3.1-flash")||t.startsWith("auto/")||t.includes("tab_flash")||t.includes("tab_jump")||t.includes("autocomplete")||t.includes("fim-")||t.includes("embedding")||t.includes("rerank")||t.includes("whisper")||t.includes("tts")||t.includes("imagen")||t.includes("-image")||t.includes("dall-e")||t.includes("moderation")||t.includes("safety-guard")||t.endsWith(":batch"):!0}function an(a,t){const e=String(a||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(e)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(e)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(e)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(e)&&(o=58),t==="decision"||t==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(e)?n=95:/(sonnet|mistral-large)/.test(e)?n=70:/(opus|thinking|r1)/.test(e)&&(n=35):t==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(e)?n=95:/(pro|opus|flash)/.test(e)&&(n=75):t==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(e)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(e)?n=82:/(nano|tiny|mini|lite)/.test(e)&&(n=25):t==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(e)?n=98:/(sonnet|pro|grok-4)/.test(e)&&(n=75)),{capability:o,tierMatch:n}}function ec(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,"nexusmind_disabled_models");if(!e)return new Set;const o=JSON.parse(e);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function fs(a,t,e){const o=a?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=e.platformKey==="anthropic"||e.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":e.defaultKey,Authorization:`Bearer ${e.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${e.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},l=Date.now();try{const u=n?{model:t,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:t,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},s=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(u),timeoutMs:9e3}),c=Date.now()-l;return s?.status>=200&&s?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${s?.status??"err"}`}}catch(u){return{online:!1,latencyMs:Date.now()-l,error:String(u?.message||u).slice(0,100)}}}async function xo(a,t,e={}){var o,n;const r=e.tier||"tier2_balanced";let i={};try{const h=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");h&&(i=JSON.parse(h)||{})}catch{}const l=!!e.is_vip,u=l?!1:e.prefer_free!==void 0?!!e.prefer_free:!!i.forceFree,s=l?!0:e.avoid_free!==!1&&!u,c=Math.max(1,Math.min(8,Number(e.max_probes||5))),p=ec(),m=new Set((i.autoAssignBlocked||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean)),d=new Set([...(e.exclude_models||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean),...m]),g=a?.host,y=new Map;if(typeof g?.request=="function"&&await Promise.all(Object.values(t).filter(h=>!!h.defaultKey).map(async h=>{try{const N=await g.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${h.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(N?.status>=200&&N?.status<300&&N!=null&&N.body){const x=JSON.parse(N.body);for(const M of Array.isArray(x?.data)?x.data:[]){const k=String(M?.id||"").trim();!k||ft(k)||p.has(k)||d.has(k.toLowerCase())||y.has(k)||y.set(k,{id:k,group:h})}}}catch{}})),y.size===0)for(const h of Object.values(t))!p.has(h.defaultModel)&&!d.has(h.defaultModel.toLowerCase())&&y.set(h.defaultModel,{id:h.defaultModel,group:h});let v=Array.from(y.values());if(u){const h=v.filter(N=>Wt(N.id));h.length>0&&(v=h)}else if(s){const h=v.filter(N=>!Wt(N.id));h.length>0&&(v=h)}const f=v.map(h=>{const{capability:N,tierMatch:x}=an(h.id,r),M=x*.65+N*.35;return{...h,capability:N,tierMatch:x,preScore:M}}).sort((h,N)=>N.preScore-h.preScore).slice(0,c),b=await Promise.all(f.map(async h=>{const N=await fs(a,h.id,h.group),x=r==="decision"||r==="tier1_fast"?8:3.5,M=N.latencyMs!==null?Math.min(35,N.latencyMs/1e3*x):35,k=N.online?Number((h.preScore-M).toFixed(2)):-1;return{model:h.id,group:h.group.id,platform:h.group.platformKey,tierMatch:h.tierMatch,capabilityScore:h.capability,latencyMs:N.latencyMs,combinedScore:k,online:N.online,isFree:Wt(h.id),error:N.error}}));b.sort((h,N)=>h.online!==N.online?h.online?-1:1:N.combinedScore!==h.combinedScore?N.combinedScore-h.combinedScore:(h.latencyMs??999999)-(N.latencyMs??999999));const S=b.find(h=>h.online)||null;return{ok:!!S,tier:r,selectedModel:S?.model||null,selectedGroup:S?.group||null,selectedPlatform:S?.platform||null,selectedLatencyMs:S?.latencyMs??null,selectedScore:S?.combinedScore??null,candidatesTested:b.length,ranking:b,message:S?`Melhor modelo para '${r}': ${S.model} (${S.group}, ${S.latencyMs}ms, score ${S.combinedScore}).`:`Nenhum dos ${b.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function vs(a,t,e){var o,n,r,i;const l=e.is_vip??ua(e.agente,da()),u=await xo(a,t,{...e,is_vip:l});if(!u.ok||!u.selectedModel)return{...u,applied:!1,agentKey:null,previousModel:null};const s=a?.agents,c=((o=s?.snapshot)==null?void 0:o.call(s))||{},p=[...c.running||[],...c.agents||[]],m=String(e.agente||"").trim().toLowerCase(),d=p.find(v=>String(v?.key||"").toLowerCase()===m||String(v?.name||"").toLowerCase()===m||String(v?.name||"").toLowerCase().includes(m));if(!d||typeof s?.save!="function")return{...u,applied:!1,agentKey:d?.key||null,previousModel:((n=d?.config)==null?void 0:n.model)||null,message:`${u.message} (Agente '${e.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const g=((r=d?.config)==null?void 0:r.model)||null,y={...d.config&&typeof d.config=="object"?d.config:{},model:u.selectedModel,provider:u.selectedGroup||((i=Object.values(t)[0])==null?void 0:i.id)||"nexusmind_openai"};return await s.save(d.key,{config:y}),{...u,applied:!0,agentKey:d.key,previousModel:g,message:`Agente '${d.name||d.key}' atualizado de '${g||"padr\xE3o"}' para '${u.selectedModel}' (${u.selectedGroup}, ${u.selectedLatencyMs}ms).`}}const hs="nexusmind_decisions_config_v1",tc="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function ir(a){var t,e;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,hs);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),l=i&&!ft(i)?i:o.primaryModel,u=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(p=>String(p||"").trim()).filter(p=>!!p&&!ft(p)&&p!=="gpt-6.1-terra"&&p!=="grok-4.1-fast"):[],s=u.length>0?u:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:l,fallbackModels:s,autoRankFallback:c}}catch{return o}}function ac(a,t){var e,o;try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,hs,JSON.stringify(t))}catch{}try{const n=a?.host;typeof n?.writeFile=="function"&&n.writeFile(tc,JSON.stringify(t,null,2))}catch{}}function ys(a,t,e){const o=String(a||"").toLowerCase(),n=Object.values(t),r=l=>n.find(u=>u.platformKey===l&&u.defaultKey)||n.find(u=>u.platformKey===l);if(o.includes("grok")){const l=r("grok");if(l)return l}if(o.includes("claude")){const l=r("anthropic");if(l)return l}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const l=r("antigravity");if(l)return l}if(o.includes("gemini")){const l=r("gemini")||r("antigravity");if(l)return l}return r("openai")||n.find(l=>!!l.defaultKey)||e}function oc(a){var t,e,o,n;const r=new Set;for(const i of Object.values(a))i!=null&&i.defaultModel&&!ft(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_model_ranking");if(i){const l=JSON.parse(i);for(const u of Array.isArray(l?.models)?l.models:[])u!=null&&u.model&&!ft(u.model)&&u?.online!==!1&&!(u!=null&&u.isDisabled)&&!Wt(u.model)&&r.add(String(u.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const l=JSON.parse(i);for(const u of Array.isArray(l)?l:[])u!=null&&u.id&&!ft(u.id)&&!Wt(u.id)&&r.add(String(u.id))}}catch{}return Array.from(r)}function nc(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,"nexusmind_model_ranking");if(!e)return[];const o=JSON.parse(e);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Wt(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function bs(a,t){const e=Object.values(t),o=e.find(s=>s.platformKey==="gemini"&&s.defaultKey)||e.find(s=>s.platformKey==="antigravity"&&s.defaultKey)||e.find(s=>!!s.defaultKey)||e[0],n=o?.defaultModel||"gemini-3.8-flash-medium",r=new Set,i=()=>{for(const s of Array.from(r))try{s()}catch{}},l=a?.react,u=l!=null&&l.createElement?function(){const s=l.createElement,[c,p]=l.useState(()=>ir()),[m,d]=l.useState(()=>ir().fallbackModels.join(", ")),[g,y]=l.useState(""),[v,f]=l.useState({busy:!1,text:""}),b=l.useMemo(()=>oc(t),[]),S=(k,A)=>{p(k),d(k.fallbackModels.join(", ")),ac(a,k),i(),y(A)},h=()=>{const k=String(c.primaryModel||"").trim()||n,A=m.split(/[,\n]+/).map(T=>T.trim()).filter(T=>!!T&&T.toLowerCase()!==k.toLowerCase());S({primaryModel:k,fallbackModels:Array.from(new Set(A)),autoRankFallback:c.autoRankFallback},`Salvo: ${k} (+ ${A.length} fallback${A.length===1?"":"s"})`)},N=async()=>{f({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const k=await xo(a,t,{tier:"decision",max_probes:5});if(k.ok&&k.selectedModel){const A=k.ranking.filter(w=>w.online&&w.model!==k.selectedModel).map(w=>w.model),T=Array.from(new Set([...A,...c.fallbackModels])).filter(w=>w!==k.selectedModel);S({primaryModel:k.selectedModel,fallbackModels:T.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${k.selectedModel} (${k.selectedLatencyMs}ms)`),f({busy:!1,ok:!0,text:`Online: ${k.selectedModel} (${k.selectedLatencyMs}ms)`})}else f({busy:!1,ok:!1,text:k.message})}catch(k){f({busy:!1,ok:!1,text:`Erro ao testar: ${k?.message||k}`})}},x=async()=>{const k=String(c.primaryModel||"").trim()||n,A=ys(k,t,o);f({busy:!0,text:`Pingando ${k} via ${A.id}...`});const T=await fs(a,k,A);f({busy:!1,ok:T.online,text:T.online?`OK \xB7 ${k} respondeu em ${T.latencyMs}ms (${A.id})`:`FALHA \xB7 ${k} (${T.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},M={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return s("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},s("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},s("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),s("input",{type:"text",value:c.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:k=>{y(""),p({...c,primaryModel:k.target.value})},style:M}),s("select",{value:b.includes(c.primaryModel)?c.primaryModel:"",onChange:k=>{k.target.value&&(y(""),p({...c,primaryModel:k.target.value}))},style:{...M,cursor:"pointer"}},s("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...b.map(k=>s("option",{key:k,value:k},k)))),s("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},s("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),s("input",{type:"text",value:m,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:k=>{y(""),d(k.target.value)},style:M})),s("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},s("input",{type:"checkbox",checked:c.autoRankFallback,onChange:k=>{y(""),p({...c,autoRankFallback:!!k.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),s("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},s("button",{type:"button",onClick:h,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),s("button",{type:"button",onClick:x,disabled:v.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:v.busy?"wait":"pointer"}},v.busy?"Testando...":"Testar Modelo"),s("button",{type:"button",onClick:N,disabled:v.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:v.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),g&&s("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},g),v.text&&s("div",{style:{fontSize:"11px",color:v.ok===!1?"#fca5a5":v.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},v.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>o!=null&&o.defaultKey?"ready":"needs-setup",subscribe:s=>(r.add(s),()=>{r.delete(s)}),...u?{Settings:u}:{},decide:async(s,c)=>{var p;const m=a?.host;if(typeof m?.request!="function")return{outcome:"failed",reason:"unavailable"};const d=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(s.questions||{}).map(([b,S])=>{var h;return S.type==="yes_no"?`- "${b}" (yes_no): ${S.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:S.type==="choice"?`- "${b}" (choice): ${S.instructions} | opcoes: ${JSON.stringify(S.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${b}" (score): ${S.instructions} | niveis 0..${(((h=S.levels)==null?void 0:h.length)||2)-1}: ${JSON.stringify(S.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",gs(s.state,tn)].join(`
`),g=async(b,S)=>{var h,N,x,M,k,A,T,w,E;if((h=c?.signal)!=null&&h.aborted)return{outcome:"failed",reason:"timeout"};const D=b.platformKey==="anthropic"||b.id==="nexusmind_anthropic",z=D?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",I=D?{"x-api-key":b.defaultKey,Authorization:`Bearer ${b.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${b.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},F=D?{model:S,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:d}]}:{model:S,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:d}]},_=await m.request({url:z,method:"POST",headers:I,body:JSON.stringify(F),timeoutMs:Math.min(5500,Math.max(2e3,Number(s.timeoutMs||5500)))});if(!_||_.status<200||_.status>=300||!_.body)return null;const U=JSON.parse(_.body),q=(D?String(((M=(x=(N=U?.content)==null?void 0:N.find)==null?void 0:x.call(N,V=>V?.type==="text"))==null?void 0:M.text)||((A=(k=U?.content)==null?void 0:k[0])==null?void 0:A.text)||"").trim():String(((E=(w=(T=U?.choices)==null?void 0:T[0])==null?void 0:w.message)==null?void 0:E.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),X=q.indexOf("{"),C=q.lastIndexOf("}"),L=X>=0&&C>X?q.slice(X,C+1):q,J=JSON.parse(L);if(!J||typeof J!="object")return null;const ne={};for(const[V,j]of Object.entries(s.questions||{})){const te=J[V];if(!te||typeof te!="object")return null;if(j.type==="yes_no"){const se=Math.max(0,Math.min(1,Number(te.probability??(te.answer?1:0))));ne[V]={type:"yes_no",probability:Number.isFinite(se)?se:.5}}else if(j.type==="choice"){const se=Object.keys(j.options||{}),ie=se.includes(String(te.choice))?String(te.choice):se[0],pe=Number(te.confidence??.8),fe=Number.isFinite(pe)?Math.max(0,Math.min(1,pe)):.8,R={};if(te.probabilities&&typeof te.probabilities=="object"){for(const[P,H]of Object.entries(te.probabilities))if(se.includes(P)){const G=Number(H);Number.isFinite(G)&&(R[P]=Math.max(0,Math.min(1,G)))}}Object.keys(R).length===0&&ie&&(R[ie]=fe),ne[V]={type:"choice",choice:ie,confidence:fe,probabilities:R}}else if(j.type==="score"){const se=Array.isArray(j.levels)?j.levels.map(String):[],ie=Math.max(1,se.length-1),pe=Number(te.score??0),fe=Number.isFinite(pe)?Math.max(0,Math.min(ie,pe)):0,R=Number(te.confidence??.8),P=Number.isFinite(R)?Math.max(0,Math.min(1,R)):.8,H={};if(te.probabilities&&typeof te.probabilities=="object")for(const[G,ae]of Object.entries(te.probabilities)){const de=Number(ae);if(!Number.isFinite(de))continue;const ye=Math.max(0,Math.min(1,de));if(/^\d+$/.test(G)&&Number(G)>=0&&Number(G)<=ie)H[G]=ye;else{const be=se.findIndex(he=>he.toLowerCase()===G.toLowerCase());be>=0&&(H[String(be)]=ye)}}Object.keys(H).length===0&&(H[String(Math.round(fe))]=P),ne[V]={type:"score",score:fe,confidence:P,probabilities:H}}}return{outcome:"answered",model:S,answers:ne}},y=ir(),v=[y.primaryModel,...y.fallbackModels,...y.autoRankFallback?nc():[],...Object.values(t).map(b=>b.defaultModel)].map(b=>String(b||"").trim()).filter(Boolean),f=Array.from(new Set(v)).slice(0,6);try{for(const b of f){if((p=c?.signal)!=null&&p.aborted)return{outcome:"failed",reason:"timeout"};const S=ys(b,t,o);try{const h=await g(S,b);if(h)return h}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const on="https://nexusmind.digital/api/v1",rc=`${on}/mcp`,sr="nm_api_cache_v2:";function nn(a){if(!a)return!1;const t=a.trim();return t.startsWith("mcp_at_")||t.startsWith("mcp_")}function oa(a){if(!a)return"";const t=[];for(const[e,o]of Object.entries(a))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;t.push(`${encodeURIComponent(e)}=${encodeURIComponent(n.map(String).join(","))}`)}else t.push(`${encodeURIComponent(e)}=${encodeURIComponent(String(o))}`);return t.length>0?`?${t.join("&")}`:""}function xs(a,t){let e;try{e=a?JSON.parse(a):null}catch{return{ok:!1,error:{http_status:t,message:t>=200&&t<300?"Resposta JSON inv\xE1lida da API":`HTTP ${t}`}}}if(t<200||t>=300){const o=e&&typeof e.message=="string"&&e.message||e?.error&&typeof e.error.message=="string"&&e.error.message||`HTTP ${t}`;return{ok:!1,error:{http_status:t,message:o,code:typeof e?.code=="number"?e.code:void 0}}}if(e&&typeof e=="object"&&"code"in e){const o=Number(e.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:t,code:o,message:typeof e.message=="string"&&e.message?e.message:`Erro da API (code ${o})`}};if("data"in e)return{ok:!0,data:e.data}}return{ok:!0,data:e}}function ic(a,t){var e,o,n,r,i,l,u;if(t<200||t>=300)return{ok:!1,error:{http_status:t,message:`MCP HTTP ${t}`}};let s=a.trim();if(s.startsWith("event:")||s.startsWith("data:")){const m=s.split(/\r?\n/).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(Boolean);m.length>0&&(s=m[m.length-1])}let c;try{c=JSON.parse(s)}catch{return{ok:!1,error:{http_status:t,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:t,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((e=c?.result)!=null&&e.isError){const m=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:t,message:String(m)}}}const p=(u=(l=(i=c?.result)==null?void 0:i.content)==null?void 0:l[0])==null?void 0:u.text;if(typeof p=="string"&&p.trim())try{const m=JSON.parse(p);if(m&&typeof m=="object")return"result"in m&&m.result&&typeof m.result=="object"&&"data"in m.result?{ok:!0,data:m.result.data}:"code"in m&&Number(m.code)!==0?{ok:!1,error:{http_status:t,code:Number(m.code),message:m.message||`MCP erro code ${m.code}`}}:"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}catch{return{ok:!1,error:{http_status:t,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const m=c.result.structuredContent;return m&&typeof m=="object"&&"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}return{ok:!1,error:{http_status:t,message:"Resposta MCP sem payload"}}}function rn(a,t=Date.now()){if(!a)return"sem data";const e=Date.parse(a);if(!Number.isFinite(e))return"sem data";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function lr(a,t=Date.now()){var e,o,n;if(a.status==="live"){const r=rn(a.fetched_at,t),i=a.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(a.status==="stale"){const r=rn(a.fetched_at,t),i=(e=a.error)!=null&&e.http_status?` \xB7 HTTP ${a.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(a.status==="empty"){const r=rn(a.fetched_at,t);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=a.error)!=null&&o.http_status?`erro HTTP ${a.error.http_status}`:(n=a.error)!=null&&n.message?`erro: ${a.error.message}`:"indispon\xEDvel"}function dr(a,t,e){const o=ks(e);if(t&&o){const n=ws(o,t);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:a}}return{status:"empty",data:null,fetched_at:null,source:"none",route:a}}function ks(a){if(a!==void 0)return a;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function ws(a,t){if(!a)return null;try{const e=a.getItem(`${sr}${t}`);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function sc(a,t,e){if(a)try{a.setItem(`${sr}${t}`,JSON.stringify(e))}catch{}}function ca(a,t){const e=(t.baseUrl||on).replace(/\/+$/,""),o=t.mcpUrl||`${e}/mcp`,n=t.timeoutMs??1e4,r=t.now||(()=>new Date),i=t.userAgent||"BuzzDesktop/NexusMindPlugin-v2",l=ks(t.storage);async function u(s){var c;const p=oa(s.query),m=`${s.path}${p}`,d=`${e}${m}`,g=s.skipCache?null:ws(l,s.cacheKey),y=x=>g?{status:"stale",data:g.data,fetched_at:g.fetched_at,source:"cache",route:m,error:x}:{status:"error",data:null,fetched_at:null,source:"none",route:m,error:x},v=(x,M)=>{const k=r().toISOString();if(!s.skipCache){const A=s.sanitizeForCache?s.sanitizeForCache(x):x;sc(l,s.cacheKey,{data:A,fetched_at:k,source:M})}return{status:x==null||s.isEmpty&&s.isEmpty(x)?"empty":"live",data:x,fetched_at:k,source:M,route:m}};if(!((c=a?.host)!=null&&c.request))return y({http_status:null,message:"ctx.host.request indispon\xEDvel"});const f=await t.getToken(),b=typeof f=="string"?f.trim():"";if(!b)return y({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const S={Authorization:`Bearer ${b}`,Accept:"application/json","User-Agent":i};let h;s.method==="POST"&&s.body!==void 0&&(S["Content-Type"]="application/json",h=JSON.stringify(s.body));let N=null;try{const x=await a.host.request({url:d,method:s.method,headers:S,body:h,timeoutMs:n}),M=xs(x.body,x.status);if(M.ok)return v(M.data,"rest");N=M.error}catch(x){N={http_status:null,message:x!=null&&x.message?String(x.message):"Erro de rede ao consultar NexusMind"}}if(s.mcpFallback&&(N.http_status===401||N.http_status===403)&&nn(b)&&s.mcpFallback)try{const x=s.mcpFallback.buildArguments?s.mcpFallback.buildArguments():{},M=await a.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${b}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:s.mcpFallback.toolName,arguments:x}}),timeoutMs:n}),k=ic(M.body,M.status);return k.ok?v(k.data,"mcp"):y(k.error)}catch(x){return y({http_status:N.http_status,message:x!=null&&x.message?String(x.message):N.message})}return y(N)}return{getUserProfile(){return u({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return u({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return u({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:s=>!Array.isArray(s?.platform_quotas)||s.platform_quotas.length===0})},getDashboardSnapshotV2(s){const c=oa(s);return u({method:"GET",path:"/usage/dashboard/snapshot-v2",query:s,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return u({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(s){const c=oa(s);return u({method:"GET",path:"/usage/dashboard/trend",query:s,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.trend)||p.trend.length===0})},getDashboardModels(s){const c=oa(s);return u({method:"GET",path:"/usage/dashboard/models",query:s,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.models)||p.models.length===0})},getUsageStats(s){const c=oa(s);return u({method:"GET",path:"/usage/stats",query:s,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>s?{query:s}:{}}})},listUsage(s){const c=oa(s);return u({method:"GET",path:"/usage",query:s,cacheKey:`usage_list:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>s?{query:s}:{}}})},listUsageErrors(s){const c=oa(s);return u({method:"GET",path:"/usage/errors",query:s,cacheKey:`usage_errors:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},listApiKeys(s){const c=oa(s);return u({method:"GET",path:"/keys",query:s,cacheKey:`api_keys:${c||"default"}`,sanitizeForCache:p=>({...p,items:Array.isArray(p?.items)?p.items.map(({key:m,...d})=>d):[]}),isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},createApiKey(s){return u({method:"POST",path:"/keys",body:s,cacheKey:"api_keys_create",skipCache:!0})},listAvailableGroups(){return u({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getUserGroupRates(){return u({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:s=>!s||typeof s!="object"||Object.keys(s).length===0})},getApiKeysUsage(s){const c=[...s].sort((p,m)=>p-m);return u({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:s},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:p=>!(p!=null&&p.stats)||Object.keys(p.stats).length===0})},listAvailableChannels(){return u({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getSubscriptionsSummary(){return u({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:s=>!Array.isArray(s?.subscriptions)||s.subscriptions.length===0})},getChannelMonitorV2Snapshot(s){const c=oa(s);return u({method:"GET",path:"/channel-monitor-v2/snapshot",query:s,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const Ka="buzz-agent:",pa="n\xE3o atribu\xEDdo";function ur(a){if(typeof a!="string")return pa;const t=a.trim();if(!t||!t.toLowerCase().startsWith(Ka))return pa;const e=t.slice(Ka.length),o=e.indexOf(":");return(o===-1?e:e.slice(0,o)).trim().toLowerCase()||pa}function ko(a,t){if(!Array.isArray(a)||a.length===0)return null;const e=[...a].sort((i,l)=>i-l),o=e.length,n=Math.max(0,Math.min(o-1,Math.ceil(t/100*o)-1)),r=e[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function sn(a){if(typeof a=="boolean"||a==null)return 0;const t=Number(a);return!Number.isFinite(t)||t<=0?0:Math.trunc(t)}function _s(a){if(typeof a=="boolean"||a==null)return 0;const t=Number(a);return!Number.isFinite(t)||t<=0?0:t}function Ss(a){if(typeof a=="boolean"||a==null)return null;const t=Number(a);return!Number.isFinite(t)||t<0?null:t}function cr(a){return Math.round(a*1e6)/1e6}function Ns(a){if(!a||typeof a!="object")return!1;if(a.is_error===!0||typeof a.error=="string"&&a.error.trim().length>0||a.error&&typeof a.error=="object"&&Object.keys(a.error).length>0)return!0;const t=String(a.status||"").trim().toLowerCase();if(t==="error"||t==="failed"||t==="failure")return!0;for(const e of[a.status_code,a.http_status])if(typeof e=="number"&&Number.isFinite(e)&&e>=400)return!0;return!1}function Cs(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function Ms(a,t){a.requests+=1,Ns(t)&&(a.errorCount+=1),a.inputTokens+=sn(t.input_tokens),a.outputTokens+=sn(t.output_tokens),a.cacheCreationTokens+=sn(t.cache_creation_tokens),a.cacheReadTokens+=sn(t.cache_read_tokens),a.actualCost+=_s(t.actual_cost),a.totalCost+=_s(t.total_cost);const e=Ss(t.duration_ms);e!==null&&a.durations.push(e);const o=Ss(t.first_token_ms);o!==null&&a.firstTokens.push(o)}function As(a){const t=a.requests,e=a.errorCount,o=a.cacheCreationTokens+a.cacheReadTokens,n=a.inputTokens+a.outputTokens+o;return{requests:t,error_count:e,error_rate:t>0?cr(e/t):0,tokens:{input:a.inputTokens,output:a.outputTokens,cache_creation:a.cacheCreationTokens,cache_read:a.cacheReadTokens,cache:o,total:n},actual_cost:cr(a.actualCost),total_cost:cr(a.totalCost),duration_ms:{p50:ko(a.durations,50),p95:ko(a.durations,95)},first_token_ms:{p50:ko(a.firstTokens,50),p95:ko(a.firstTokens,95)}}}function wo(a){const t=new Map,e=Cs();let o=0,n=0;for(const l of a||[]){if(!l||typeof l!="object")continue;const u=ur(l.session_id);u===pa?n+=1:o+=1;let s=t.get(u);s||(s=Cs(),t.set(u,s)),Ms(s,l),Ms(e,l)}const r=Array.from(t.entries()).map(([l,u])=>({agent:l,...As(u)}));r.sort((l,u)=>u.actual_cost!==l.actual_cost?u.actual_cost-l.actual_cost:u.requests!==l.requests?u.requests-l.requests:l.agent<u.agent?-1:l.agent>u.agent?1:0);const i=As(e);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const pr="http://127.0.0.1:4199";function ln(a,t){const e=String(a||"").trim().toLowerCase(),o=String(t||"").trim().toLowerCase();return e.startsWith("tier/")||o==="nexusmind_router"}function Ts(a,t){if(ln(a,t?.id))return{url:`${pr}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const e=t?.id==="nexusmind_anthropic";return{url:e?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:e,groupId:t?.id||"nexusmind_openai"}}function _o(a,t){if(typeof t=="number"&&Number.isFinite(t)&&t>0)return t;const e=String(a||""),o=e.match(/\bHTTP\s*(\d{3})\b/i)||e.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function mr(a,t,e){const o=_o(t,e),n=String(t||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(a!=="unknown"&&a!=="ok"){const i=o?`HTTP ${o} (${a})`:a;return!n||n.toLowerCase()===a?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function lc(a,t,e){const o=String(a||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(t)&&!Number.isFinite(e))return null;const n=Math.max(0,Number(t||0)),r=Math.max(0,Number(e||0));if(n===0&&r===0)return null;let i=1,l=3;return o.includes("opus")?(i=15,l=75):o.includes("sonnet")?(i=3,l=15):o.includes("haiku")?(i=.8,l=4):o.includes("flash")?(i=.15,l=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,l=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,l=10):o.includes("grok")&&(i=.5,l=1.5),Number((n/1e6*i+r/1e6*l).toFixed(6))}const zs="nexusmind_quality_bench_v1",dc="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",uc="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function Is(a,t,e){const o=a?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(t,e),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(e))),r=`import base64, os; p=${JSON.stringify(t)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function cc(a){const t=Object.values(a).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),e=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of t){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",l=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",u=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";e.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${l} | ${u} |`)}return e.join(`
`)+`
`}async function gr(a,t){if(!t||Object.keys(t).length===0)return!1;const e=cc(t);return Is(a,uc,e)}function Ta(a,t){const e=String(a||"").toLowerCase();return e.includes("weekly limit")||e.includes("limit")&&e.includes("resets")?"weekly_limit":e.includes("malformed_function_call")||e.includes("malformed function")||e.includes("invalid tool")||e.includes("tool_use")&&e.includes("invalid")?"malformed_tool":e.includes("stream ended")||e.includes("upstream response stream")||e.includes("unexpected eof")||e.includes("premature close")?"stream_cut":t===404||e.includes("resource not found")||e.includes("(404)")||e.includes("model not found")?"not_found":t===429||e.includes("429")||e.includes("rate limit")||e.includes("too many requests")||e.includes("quota")?"rate_limit":t===401||t===403||e.includes("unauthorized")||e.includes("invalid api key")||e.includes("forbidden")?"auth_error":e.includes("timeout")||e.includes("timed out")||e.includes("aborted")||e.includes("etimedout")?"timeout":typeof t=="number"&&t>=500||/\b50[0234]\b/.test(e)||e.includes("server error")||e.includes("bad gateway")?"server_error":"unknown"}function Wa(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,zs);if(!e)return{};const o=JSON.parse(e);return o&&typeof o=="object"?o:{}}catch{return{}}}async function fr(a,t){var e,o;try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,zs,JSON.stringify(t))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(t).length,results:t},null,2);await Is(a,dc,n)}async function vr(a,t,e){var o,n,r,i;const l=new Date().toISOString(),u=a?.host,s=Ts(t,e),{url:c,isLocalRouter:p,isAnthropic:m,groupId:d}=s;if(p&&typeof u?.spawn!="function"&&typeof u?.request!="function")return{model:t,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!p&&typeof u?.request!="function")return{model:t,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const g=String(e?.defaultKey||"").trim(),y=p?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:m?{"x-api-key":e.defaultKey,Authorization:`Bearer ${e.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${e.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},v=m?{model:t,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:t,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},f=Date.now();try{let b=0,S="",h=null,N=0,x=null,M=null;if(p&&typeof u?.spawn=="function"){const F=await Qu(a,t);b=F.status,N=F.latencyMs,x=((o=F.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,M=((n=F.headers)==null?void 0:n["x-nexusmind-provider"])||null,F.body&&typeof F.body=="object"?(h=F.body,S=JSON.stringify(F.body)):typeof F.body=="string"?S=F.body:F.error&&(S=F.error)}else{const F=await u.request({url:c,method:"POST",headers:y,body:JSON.stringify(v),timeoutMs:p?25e3:14e3});N=Date.now()-f,b=Number(F?.status||0),S=String(F?.body||"");const _=F?.headers||{};x=_["x-nexusmind-actual-model"]||_["X-NexusMind-Actual-Model"]||null,M=_["x-nexusmind-provider"]||_["X-NexusMind-Provider"]||null}if(!b||b<200||b>=300){const F=Ta(S,b||void 0),_=!p&&(!g||/api_key_required/i.test(S))&&(b===401||F==="auth_error");return{model:t,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:b||void 0,endpoint:c,resolvedModel:x,resolvedProvider:M,errorKind:_?"auth_error":F,errorMsg:_?"Chave local ausente para este grupo (cole a chave na aba Modelos)":`HTTP ${b||"err"} \xB7 ${S.slice(0,140)}`}}if(!h)try{h=JSON.parse(S)}catch{return{model:t,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:b,endpoint:c,resolvedModel:x,resolvedProvider:M,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(h!=null&&h.error){const F=typeof h.error=="string"?h.error:JSON.stringify(h.error),_=Ta(F,b);return{model:t,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:b,endpoint:c,resolvedModel:x,resolvedProvider:M,errorKind:_,errorMsg:F.slice(0,140)}}let k=!1,A=!1;if(m){const F=Array.isArray(h?.content)?h.content:[],_=F.find(U=>U?.type==="tool_use"&&U?.name==="check_status");_&&_.input&&typeof _.input=="object"?(k=!0,A=!0):F.some(U=>U?.type==="text"&&String(U?.text||"").trim().length>0)&&(A=!0)}else{const F=(i=(r=h?.choices)==null?void 0:r[0])==null?void 0:i.message,_=(Array.isArray(F?.tool_calls)?F.tool_calls:[]).find(U=>{var q;return((q=U?.function)==null?void 0:q.name)==="check_status"});if(_)try{const U=typeof _.function.arguments=="string"?JSON.parse(_.function.arguments):_.function.arguments;U&&typeof U=="object"&&(k=!0,A=!0)}catch{k=!1,A=!0}else typeof F?.content=="string"&&F.content.trim().length>0&&(A=!0)}const T=Math.max(0,Math.min(25,Math.round(25-N/1e3*2.5))),w=(k?45:0)+(A?30:0)+T,E=h?.usage||{},D=Number(E.input_tokens??E.prompt_tokens??0)||0,z=Number(E.output_tokens??E.completion_tokens??0)||0,I=lc(x||t,D,z);return{model:t,group:d,testedAt:l,online:!0,toolCallOk:k,streamOk:A,latencyMs:N,qualityScore:w,inputTokens:D,outputTokens:z,estimatedCostUsd:I,httpStatus:b,endpoint:c,resolvedModel:x,resolvedProvider:M,errorKind:"ok",...k?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(b){const S=Date.now()-f,h=String(b?.message||b),N=_o(h);return{model:t,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:S,qualityScore:0,httpStatus:N,endpoint:c,errorKind:Ta(h,N),errorMsg:h.slice(0,140)}}}async function So(a,t,e){const o={...Wa()},n=t.length;let r=0;const i=[...t],l=async()=>{for(;i.length>0;){const u=i.shift();if(!u)break;const s=await vr(a,u.model,u.group);o[u.model]=s,r+=1;try{e?.(r,n,s)}catch{}}};return await Promise.all([l(),l()]),await fr(a,o),o}const $s="https://nexusmind.digital/api/v1/mcp/oauth/token",Fs=90,Es=600,ma="Sess\xE3o expirada. Clique em Conectar conta",Ps="Conta NexusMind",hr=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function No(a){if(!a||typeof a!="object")return null;const t=a.account&&typeof a.account=="object"?a.account:a,e=typeof t.id=="number"&&Number.isFinite(t.id)?t.id:void 0,o=typeof t.username=="string"&&t.username.trim().length>0?t.username.trim():void 0,n=typeof t.email=="string"&&t.email.trim().length>0?t.email.trim():void 0,r=typeof t.updated_at=="number"&&Number.isFinite(t.updated_at)?t.updated_at:void 0;return e===void 0&&!o&&!n?null:{...e!==void 0?{id:e}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function yr(a,t){const e=[a?.username,a?.email,t?.username,t?.email];for(const o of e)if(typeof o=="string"&&o.trim().length>0)return o.trim();return Ps}async function br(a){var t;if(!((t=a?.host)!=null&&t.readFile))return null;for(const e of hr)try{const o=await a.host.readFile(e);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:e,data:r}}catch{}return null}async function dn(a,t){var e,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(t,null,2);if((e=a?.host)!=null&&e.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await a.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of hr)try{if((o=a?.host)!=null&&o.writeFile)return await a.host.writeFile(r,n),!0}catch{}return!1}function pc(a){var t;const e=a?.access_token||a?.token||((t=a?.token_data)==null?void 0:t.access_token);return typeof e=="string"?e.trim():""}function un(a){var t;const e=((t=a?.token_data)==null?void 0:t.refresh_token)||a?.refresh_token;return typeof e=="string"?e.trim():""}function mc(a){var t;const e=a?.client_id||((t=a?.token_data)==null?void 0:t.client_id);return typeof e=="string"?e.trim():""}function xr(a){var t;const e=[(t=a?.token_data)==null?void 0:t.updated_at,a?.updated_at,a?.started_at];for(const o of e){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function Os(a){var t;const e=((t=a?.token_data)==null?void 0:t.expires_in)??a?.expires_in,o=Number(e);return Number.isFinite(o)&&o>0?o:Es}function gc(a,t){if(a!==400&&a!==401)return!1;const e=String(t||"").trim();if(!e)return!1;try{const o=JSON.parse(e),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return e.toLowerCase().includes("invalid_grant")}function kr(a,t={}){const e=t.tokenUrl||$s,o=t.proactiveMarginSec??Fs,n=t.timeoutMs??15e3,r=t.userAgent??"BuzzDesktop/NexusMindPlugin",i=t.now??(()=>Date.now());let l=null,u=null,s=!1,c=null;const p=new Set;async function m(){const x=await br(a),M=x?.data??null;if(M&&u){const k=xr(M),A=xr(u),T=un(M),w=un(u);return(k>A||T&&T!==w&&!p.has(T))&&(u=M),u}return M?(u=M,M):u}function d(x){if(!s||!x)return;const M=un(x);M&&M!==c&&!p.has(M)&&(s=!1,c=null)}async function g(x,M,k){var A,T;const w=No(x);if(!((A=a?.host)!=null&&A.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:w};const E=new URLSearchParams({grant_type:"refresh_token",refresh_token:M,client_id:k}).toString();try{const D=await a.host.request({url:e,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:E,timeoutMs:n});if(D.status>=200&&D.status<300&&D.body){let z=null;try{z=JSON.parse(D.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:D.status,refreshed:!1,account:w}}const I=typeof z?.access_token=="string"?z.access_token.trim():"";if(!I)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:D.status,refreshed:!1,account:w};const F=typeof z?.refresh_token=="string"&&z.refresh_token.trim().length>0?z.refresh_token.trim():M,_=typeof z?.expires_in=="number"&&z.expires_in>0?z.expires_in:Os(x),U=Math.floor(i()/1e3);F!==M&&p.add(M);const q={...x,status:"authorized",client_id:k,access_token:I,token:I,updated_at:U,token_data:{...x.token_data&&typeof x.token_data=="object"?x.token_data:{},access_token:I,refresh_token:F,expires_in:_,token_type:z?.token_type||((T=x?.token_data)==null?void 0:T.token_type)||"Bearer",updated_at:U},...w?{account:w}:{}};return await dn(a,q),u=q,s=!1,c=null,{token:I,expired:!1,error:null,transientError:!1,httpStatus:D.status,refreshed:!0,account:w}}return gc(D.status,D.body)?(p.add(M),s=!0,c=M,{token:null,expired:!0,error:ma,transientError:!1,httpStatus:D.status,refreshed:!1,account:w}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${D.status})`,transientError:!0,httpStatus:D.status,refreshed:!1,account:w}}catch(D){return{token:null,expired:!1,error:D!=null&&D.message?String(D.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:w}}}async function y(x={}){if(l)return l;const M=await m();d(M);const k=No(M);if(s)return{token:null,expired:!0,error:ma,transientError:!1,httpStatus:401,refreshed:!1,account:k};if(!M)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const A=pc(M),T=un(M),w=mc(M),E=xr(M),D=Os(M),z=Math.floor(i()/1e3),I=D-(z-E),F=typeof x.failedToken=="string"?x.failedToken.trim():"";if(x.force&&F&&A&&A!==F&&I>=o)return{token:A,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:k};const _=!!(T&&w),U=_&&I<o;if(!(x.force||U))return{token:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:k};if(!_)return{token:x.force?null:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:k};if(p.has(T))return{token:null,expired:s,error:s?ma:"Refresh token j\xE1 utilizado",transientError:!s,httpStatus:s?401:null,refreshed:!1,account:k};if(l)return l;const q=g(M,T,w).finally(()=>{l===q&&(l=null)});return l=q,q}async function v(x={}){return(await y(x)).token}async function f(x){if(!x||typeof x!="object")return!1;const M=typeof x.id=="number"&&Number.isFinite(x.id)?x.id:void 0,k=typeof x.username=="string"&&x.username.trim().length>0?x.username.trim():void 0,A=typeof x.email=="string"&&x.email.trim().length>0?x.email.trim():void 0;if(M===void 0&&!k&&!A)return!1;if(l)try{await l}catch{}const T=await m();if(!T||typeof T!="object")return!1;const w=No(T),E={...w?.id!==void 0?{id:w.id}:{},...w!=null&&w.username?{username:w.username}:{},...w!=null&&w.email?{email:w.email}:{},...M!==void 0?{id:M}:{},...k?{username:k}:{},...A?{email:A}:{},updated_at:Math.floor(i()/1e3)};if(w&&w.id===E.id&&w.username===E.username&&w.email===E.email)return!0;const D={...T,account:E},z=await dn(a,D);return z&&(u=D),z}async function b(){const x=await m();return No(x)}async function S(x){var M;if(l)try{await l}catch{}const k=((M=await br(a))==null?void 0:M.data)||{},A=Math.floor(i()/1e3),T={...k.token_data&&typeof k.token_data=="object"?k.token_data:{},access_token:x.access_token,...x.refresh_token?{refresh_token:x.refresh_token}:{},...x.expires_in?{expires_in:x.expires_in}:{},updated_at:A},w={...k,status:"authorized",access_token:x.access_token,token:x.access_token,...x.client_id?{client_id:x.client_id}:{},...x.source?{source:x.source}:{},updated_at:A,token_data:T};s=!1,c=null,p.clear();const E=await dn(a,w);return u=w,E}function h(){l=null,u=null,s=!1,c=null,p.clear()}function N(){return{expired:s,error:s?ma:null,inFlight:!!l}}return{getAccessToken:v,getAccessTokenResult:y,saveAccountIdentity:f,getSavedAccount:b,syncAuthorizedSession:S,reset:h,getState:N}}const cn=new WeakMap;function Ut(a,t){if(a&&(typeof a=="object"||typeof a=="function")){let e=cn.get(a);return e||(e=kr(a,t),cn.set(a,e)),e}return kr(a,t)}function Ds(a){if(a&&(typeof a=="object"||typeof a=="function")){const t=cn.get(a);t&&t.reset(),cn.delete(a)}}async function ga(a){return Ut(a).getAccessToken()}const qs="https://api.nexusmind.digital/api/v1/mcp",Co="nm_mcp_v1:",fc="nm_mcp_day_v1:",At="Sess\xE3o expirada. Clique em Conectar conta",vc="Sem medi\xE7\xE3o de sa\xFAde ainda",wr=6,hc=5,pn=100;function Mo(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Ga(a,t){if(!a)return null;try{const e=a.getItem(t);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function mn(a,t,e){if(a)try{a.setItem(t,JSON.stringify(e))}catch{}}function Us(a,t){const e=String(t||"").trim(),o=e.toLowerCase();return a===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?At:a===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":a&&a>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${a}).`:e||(a?`Falha na consulta MCP (HTTP ${a}).`:"Falha ao consultar NexusMind via MCP.")}function za(a,t){if(a===401)return!0;const e=String(t||"").toLowerCase();return e.includes("invalid token")||e.includes("unauthorized")||e.includes("token expired")||e.includes("expired token")||e.includes("invalid_token")}function _r(a,t){if(a===404||a===501)return!0;const e=String(t||"").toLowerCase();return e.includes("unknown tool")||e.includes("tool not found")||e.includes("method not found")||e.includes("not found: user_get_model_catalog")||e.includes("not found: user_reveal_api_key")||e.includes("user_reveal_api_key")&&e.includes("not found")||e.includes("unrecognized tool")||e.includes("unsupported tool")}function $t(a,t){return typeof t=="boolean"?t:nn(a)}function Sr(a){var t,e;const o=String(a||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const l=o.split(/\r?\n/).map(u=>u.trim()).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(u=>u.length>0&&u!=="[DONE]");for(let u=l.length-1;u>=0;u--)try{n=JSON.parse(l[u]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const l=String(((t=n.error)==null?void 0:t.message)||"Erro JSON-RPC no servidor MCP"),u=Number((e=n.error)==null?void 0:e.code)===401||za(null,l);return{ok:!1,message:u?At:l,isUnauthorized:u}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const l=(Array.isArray(r.content)?r.content.map(s=>s?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),u=za(null,l);return{ok:!1,message:u?At:l,isUnauthorized:u}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const l=r.content.find(u=>typeof u?.text=="string"&&u.text.trim().length>0);if(l)try{i=JSON.parse(l.text)}catch{i=l.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const l=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),u=i.code===401||za(null,l);return{ok:!1,message:u?At:l,isUnauthorized:u}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function Nr(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim());if(!e||!o)return[];const n=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],l=864e5,u=366;for(let s=n,c=0;s<=r&&c<u;s+=l,c++){const p=new Date(s),m=p.getUTCFullYear(),d=String(p.getUTCMonth()+1).padStart(2,"0"),g=String(p.getUTCDate()).padStart(2,"0");i.push(`${m}-${d}-${g}`)}return i}function Gt(a=Date.now()){const t=new Date(a);return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`}function Cr(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a)return a}catch{}return"UTC"}function gn(a,t={}){const e=Cr(),o=t.timezone&&t.timezone!==e?t.timezone:"",n=[t.api_key_id?`k${t.api_key_id}`:"",t.group_id?`g${t.group_id}`:"",t.model?`m${t.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${fc}${n?`${n}:`:""}${a}`}function Ls(a,t){const e=a!==void 0?a:Mo();if(!e)return null;const o=Nr(t.start_date,t.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const l=gn(i,t),u=Ga(e,l);u!=null&&u.data&&(n.push(u.data),(!r||u.fetched_at>r)&&(r=u.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function Mr(a,t,e={},o=new Date().toISOString(),n="shared:daily_curve"){const r=a!==void 0?a:Mo();if(!(!r||!Array.isArray(t)))for(const i of t){const l=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(l))continue;const u=gn(l,e);mn(r,u,{fetched_at:o,data:{...i,date:l},route:n})}}function js(a,t){const e=a!==void 0?a:Mo();return e?Ga(e,`${Co}${t}`):null}function Ar(a,t,e,o=new Date().toISOString(),n="shared:cache"){const r=a!==void 0?a:Mo();r&&mn(r,`${Co}${t}`,{fetched_at:o,data:e,route:n})}async function fn(a,t,e){const o=Math.max(1,Math.floor(t||1)),n=new Array(a.length);let r=0;const i=Array.from({length:Math.min(o,a.length)},async()=>{for(;;){const l=r++;if(l>=a.length)break;n[l]=await e(a[l],l)}});return await Promise.all(i),n}function ge(a,t=0){const e=Number(a);return Number.isFinite(e)?e:t}function Bs(a){const t=new Map;for(const e of a||[]){const o=String(e?.model||"").trim()||"desconhecido";let n=t.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},t.set(o,n));const r=ge(e?.input_tokens),i=ge(e?.output_tokens),l=ge(e?.cache_read_tokens),u=ge(e?.cache_creation_tokens),s=ge(e?.total_tokens,r+i+l+u),c=ge(e?.total_cost??e?.cost),p=ge(e?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=u,n.cache_read_tokens+=l,n.total_tokens+=s,n.cost+=c,n.actual_cost+=p}return Array.from(t.values()).sort((e,o)=>o.actual_cost!==e.actual_cost?o.actual_cost-e.actual_cost:o.requests!==e.requests?o.requests-e.requests:e.model.localeCompare(o.model))}function Rs(a,t={}){var e;const o=new Map;for(const n of a||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,l=String(n?.group_name||((e=n?.group)==null?void 0:e.name)||"").trim()||(i!==null&&t[i]?t[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),u=i!==null?`id:${i}`:`name:${l.toLowerCase()}`;let s=o.get(u);s||(s={group_id:i,group_name:l,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(u,s));const c=ge(n?.input_tokens),p=ge(n?.output_tokens),m=ge(n?.cache_read_tokens),d=ge(n?.cache_creation_tokens),g=ge(n?.total_tokens,c+p+m+d),y=ge(n?.total_cost??n?.cost),v=ge(n?.actual_cost,y);s.requests+=1,s.total_tokens+=g,s.cost+=y,s.actual_cost+=v}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function Ks(a,t=Gt()){const e={};for(const o of a||[]){const n=Number(o?.api_key_id);if(!Number.isFinite(n)||n<=0)continue;e[n]||(e[n]={requests:0,tokens:0,cost:0,actual_cost:0,today_requests:0,today_actual_cost:0});const r=ge(o?.input_tokens),i=ge(o?.output_tokens),l=ge(o?.total_tokens,r+i),u=ge(o?.total_cost??o?.cost),s=ge(o?.actual_cost,u);e[n].requests+=1,e[n].tokens+=l,e[n].cost+=u,e[n].actual_cost+=s;const c=String(o?.created_at||"").trim();if(c&&t){const p=Date.parse(c);(Number.isFinite(p)?Gt(p):c.slice(0,10))===t&&(e[n].today_requests+=1,e[n].today_actual_cost+=s)}}return e}function Ws(a){return`amostra das \xFAltimas ${Math.max(0,Math.floor(a))} requisi\xE7\xF5es`}function fa(a){const t={};for(const[e,o]of Object.entries(a))o==null||o===""||(t[e]=o);return t}function Ft(a,t){const e=(t.mcpUrl||qs).replace(/\/+$/,""),o=t.storage!==void 0?t.storage:Mo(),n=t.timeoutMs??15e3,r=t.userAgent??"BuzzDesktop/2.3",i=t.now??(()=>Date.now()),l=t.sessionManager??Ut(a);let u=1;const s=async()=>{var p;const m=await t.getToken();if(typeof m=="string"&&m.trim().length>0)return m.trim();if((p=a?.host)!=null&&p.readFile){const d=await l.getAccessToken().catch(()=>null);if(typeof d=="string"&&d.trim().length>0)return d.trim()}return""};async function c(p,m={},d={}){var g,y;const v=`mcp:${p}`,f=d.cacheKey?`${Co}${d.cacheKey}`:null,b=f&&!d.bypassCache?Ga(o,f):null,S=(x,M)=>{const k=Us(x,M),A=za(x,M);return!A&&b?{status:"stale",data:b.data,fetched_at:b.fetched_at,source:"cache",route:v,error:{http_status:x,message:k}}:{status:"error",data:null,fetched_at:null,source:"none",route:v,error:{http_status:A?401:x,message:k}}};if(!((g=a?.host)!=null&&g.request))return S(null,"ctx.host.request indispon\xEDvel neste runtime");const h=async x=>{const M=u++;return a.host.request({url:e,method:"POST",headers:{Authorization:`Bearer ${x}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:M,method:"tools/call",params:{name:p,arguments:m}}),timeoutMs:n})};let N=await s();if(!N)return S(401,At);try{let x=!1,M=await h(N);if((w=>{if(w.status===401)return!0;if(w.status>=200&&w.status<300){const E=Sr(w.body);if(!E.ok&&E.isUnauthorized)return!0}return!1})(M)&&!x)if(x=!0,t.refreshToken){const w=await t.refreshToken(N).catch(()=>null);if(typeof w=="string"&&w.trim().length>0&&w.trim()!==N)N=w.trim(),M=await h(N);else return S(401,At)}else{const w=await l.getAccessTokenResult({force:!0,failedToken:N}).catch(()=>null);if(w!=null&&w.expired)return S(401,At);if(w!=null&&w.transientError)return S(w.httpStatus,w.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(w!=null&&w.token&&w.token!==N)N=w.token,M=await h(N);else return S(401,At)}if(M.status===401)return S(401,At);if(M.status<200||M.status>=300){let w=`HTTP ${M.status}`;try{const E=M.body?JSON.parse(M.body):null;w=((y=E?.error)==null?void 0:y.message)||E?.message||E?.error||w}catch{}return S(M.status,String(w))}const k=Sr(M.body);if(!k.ok)return S(k.isUnauthorized?401:M.status,k.message);const A=d.transform?d.transform(k.data):k.data,T=new Date(i()).toISOString();return f&&mn(o,f,{fetched_at:T,data:A,route:v}),d.isEmpty&&d.isEmpty(A)?{status:"empty",data:A,fetched_at:T,source:"mcp",route:v}:{status:"live",data:A,fetched_at:T,source:"mcp",route:v}}catch(x){return S(null,x!=null&&x.message?String(x.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:e,callTool:c,getProfile:async p=>{const m=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:p?.bypassCache,transform:d=>{const g=d!=null&&d.user&&typeof d.user=="object"?d.user:d||{};return{id:typeof g.id=="number"?g.id:void 0,username:g.username||g.name||void 0,email:g.email||void 0,balance:typeof g.balance=="number"?g.balance:void 0,role:g.role||void 0,status:g.status||void 0,allowed_groups:Array.isArray(g.allowed_groups)?g.allowed_groups:void 0,concurrency:typeof g.concurrency=="number"?g.concurrency:void 0}}});return m.status==="live"&&m.data&&l.saveAccountIdentity(m.data).catch(()=>{}),m},getDashboard:p=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:p?.bypassCache,transform:m=>{const d=m&&typeof m=="object"?m:{};return{total_api_keys:ge(d.total_api_keys),active_api_keys:ge(d.active_api_keys),total_requests:ge(d.total_requests),total_input_tokens:ge(d.total_input_tokens),total_output_tokens:ge(d.total_output_tokens),total_cache_creation_tokens:ge(d.total_cache_creation_tokens),total_cache_read_tokens:ge(d.total_cache_read_tokens),total_cache_tokens:ge(d.total_cache_tokens),total_tokens:ge(d.total_tokens),total_cost:ge(d.total_cost),total_actual_cost:ge(d.total_actual_cost,ge(d.total_cost)),today_requests:ge(d.today_requests),today_input_tokens:ge(d.today_input_tokens),today_output_tokens:ge(d.today_output_tokens),today_cache_creation_tokens:ge(d.today_cache_creation_tokens),today_cache_read_tokens:ge(d.today_cache_read_tokens),today_cache_tokens:ge(d.today_cache_tokens),today_tokens:ge(d.today_tokens),today_cost:ge(d.today_cost),today_actual_cost:ge(d.today_actual_cost,ge(d.today_cost)),average_duration_ms:ge(d.average_duration_ms),rpm:ge(d.rpm),tpm:ge(d.tpm)}}}),getUsageStats:async(p={},m)=>{const d=fa({api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream}),g=Cr(),y=fa({...d,timezone:p.timezone&&p.timezone!==g?p.timezone:void 0}),v=`usage_stats:${JSON.stringify(y)}`,f=p.todayDateKey||Gt(i());if(p.end_date&&p.end_date<f&&!(m!=null&&m.bypassCache)){const b=Ga(o,`${Co}${v}`);if(b!=null&&b.data){const S=b.data;return{status:ge(S.total_requests)===0&&ge(S.total_tokens)===0&&ge(S.total_actual_cost)===0?"empty":"live",data:S,fetched_at:b.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(d).length>0?{query:d}:{},{cacheKey:v,bypassCache:m?.bypassCache,transform:b=>{const S=b&&typeof b=="object"?b:{},h=ge(S.total_cost??S.cost),N=ge(S.total_actual_cost??S.actual_cost,h);return{...S,total_requests:ge(S.total_requests??S.requests),total_input_tokens:ge(S.total_input_tokens??S.input_tokens),total_output_tokens:ge(S.total_output_tokens??S.output_tokens),total_cache_tokens:ge(S.total_cache_tokens??S.cache_tokens),total_tokens:ge(S.total_tokens??S.tokens),total_cost:h,total_actual_cost:N,average_duration_ms:ge(S.average_duration_ms??S.avg_duration_ms)}},isEmpty:b=>ge(b.total_requests)===0&&ge(b.total_tokens)===0&&ge(b.total_actual_cost)===0})},listUsage:(p={},m)=>{const d=Math.min(pn,Math.max(1,Number(p.page_size||100))),g=fa({page:p.page??1,page_size:d,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream});return c("user_list_usage",{query:g},{cacheKey:`usage_list:${JSON.stringify(g)}`,bypassCache:m?.bypassCache,transform:y=>{const v=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.data)?y.data:[],f=ge(y?.total,v.length),b=ge(y?.page_size,d)||d;return{items:v,total:f,page:ge(y?.page,Number(p.page||1)),page_size:b,pages:y?.pages!==void 0?ge(y.pages):Math.max(1,Math.ceil(f/b))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listApiKeys:(p={},m)=>{const d=Math.min(pn,Math.max(1,Number(p.page_size||100))),g=fa({page:p.page??1,page_size:d,search:p.search,status:p.status,group_id:p.group_id});return c("user_list_api_keys",{query:g},{cacheKey:`api_keys:${JSON.stringify(g)}`,bypassCache:m?.bypassCache,transform:y=>{const v=(Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.keys)?y.keys:Array.isArray(y?.data)?y.data:[]).map(S=>{if(!S||typeof S!="object")return S;const{key:h,...N}=S;return N}),f=ge(y?.total,v.length),b=ge(y?.page_size,d)||d;return{items:v,total:f,page:ge(y?.page,Number(p.page||1)),page_size:b,pages:y?.pages!==void 0?ge(y.pages):Math.max(1,Math.ceil(f/b))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},revealApiKey:p=>{const m=Math.floor(Number(p));return c("user_reveal_api_key",{id:m},{bypassCache:!0})},createApiKey:(p,m)=>{const d=typeof p.group_id=="number"?`g${p.group_id}`:"g0",g=Math.random().toString(36).slice(2,10),y=m?.idempotencyKey&&m.idempotencyKey.trim()||`buzz-key-${d}-${i()}-${g}`,v=fa({name:p.name,group_id:p.group_id,quota:p.quota,expires_in_days:p.expires_in_days,ip_whitelist:p.ip_whitelist,ip_blacklist:p.ip_blacklist});return c("user_create_api_key",{idempotency_key:y,body:v},{bypassCache:!0})},listGroups:p=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:p?.bypassCache,transform:m=>Array.isArray(m)?m:Array.isArray(m?.groups)?m.groups:Array.isArray(m?.items)?m.items:Array.isArray(m?.data)?m.data:[],isEmpty:m=>!Array.isArray(m)||m.length===0}),getPlatformQuotas:p=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:p?.bypassCache,transform:m=>{if(Array.isArray(m))return{platform_quotas:m,quotas:m};const d=m&&typeof m=="object"?m:{},g=Array.isArray(d.platform_quotas)?d.platform_quotas:Array.isArray(d.quotas)?d.quotas:Array.isArray(d.items)?d.items:[];return{...d,platform_quotas:g}}}),getModelCatalog:(p={},m)=>{const d=fa({if_none_match:p.if_none_match});return c("user_get_model_catalog",Object.keys(d).length>0?{query:d}:{},{bypassCache:m?.bypassCache??!0})},fetchDailyUsageCurve:async p=>{const m="mcp:user_get_usage_stats(daily_curve)",d=Nr(p.start_date,p.end_date);if(d.length===0)return{status:"empty",data:{trend:[],start_date:p.start_date,end_date:p.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:m};const g=p.todayDateKey||Gt(i()),y=Math.min(wr,Math.max(1,Number(p.concurrency??wr)));let v=null,f=!1,b=!1,S=null,h=null;const N=await fn(d,y,async w=>{var E,D;const z=w<g,I=gn(w,p);if(z&&!p.bypassCache){const C=Ga(o,I);if(C!=null&&C.data)return b=!0,(!h||C.fetched_at>h)&&(h=C.fetched_at),{ok:!0,point:C.data}}if(v)return{ok:!1,error:v};const F=fa({start_date:w,end_date:w,timezone:p.timezone,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model}),_=await c("user_get_usage_stats",{query:F},{bypassCache:!0});if(_.status==="error"){if(((E=_.error)==null?void 0:E.http_status)===401?v=_.error:!S&&_.error&&(S=_.error),((D=_.error)==null?void 0:D.http_status)!==401){const C=Ga(o,I);if(C!=null&&C.data)return b=!0,{ok:!0,point:C.data}}return{ok:!1,error:_.error||{http_status:null,message:"Erro ao consultar dia"}}}const U=_.data||{},q={date:w,requests:ge(U.total_requests),input_tokens:ge(U.total_input_tokens),output_tokens:ge(U.total_output_tokens),cache_creation_tokens:ge(U.total_cache_creation_tokens),cache_read_tokens:ge(U.total_cache_read_tokens,ge(U.total_cache_tokens)),total_tokens:ge(U.total_tokens),cost:ge(U.total_cost),actual_cost:ge(U.total_actual_cost,ge(U.total_cost))},X=_.fetched_at||new Date(i()).toISOString();return f=!0,(!h||X>h)&&(h=X),mn(o,I,{fetched_at:X,data:q,route:m}),{ok:!0,point:q}});if(v)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:v};const x=[];let M=0;for(const w of N)w.ok?x.push(w.point):M+=1;if(x.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:S||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const k={trend:x,start_date:p.start_date,end_date:p.end_date,granularity:"day"},A=x.some(w=>w.requests>0||w.total_tokens>0||w.actual_cost>0),T=h||new Date(i()).toISOString();return M>0&&!f?{status:"stale",data:k,fetched_at:T,source:"cache",route:m,error:S||void 0}:{status:A?"live":"empty",data:k,fetched_at:T,source:f?"mcp":b?"cache":"mcp",route:m,...S&&M>0?{error:S}:{}}},fetchPaginatedUsageLogs:async(p={},m={})=>{var d,g,y,v,f,b;const S="mcp:user_list_usage(paginated)",h=Math.min(pn,Math.max(1,Number(p.pageSize??pn))),N=Math.max(1,Number(p.maxPages??hc)),x=q=>c("user_list_usage",{query:fa({page:q,page_size:h,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,stream:p.stream})},{cacheKey:`usage_list_p${q}_${h}_${p.start_date||""}_${p.end_date||""}_${p.model||""}_${p.api_key_id||""}_${p.group_id||""}`,bypassCache:p.bypassCache,transform:X=>{const C=Array.isArray(X)?X:Array.isArray(X?.items)?X.items:Array.isArray(X?.data)?X.data:[],L=ge(X?.total,C.length),J=ge(X?.page_size,h)||h;return{items:C,total:L,page:ge(X?.page,q),page_size:J,pages:X?.pages!==void 0?ge(X.pages):Math.max(1,Math.ceil(L/J))}}}),M=[];let k=0,A=0,T=!1,w=null,E=!1;const D=await x(1);if(D.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:S,error:D.error};D.status==="stale"&&(E=!0),D.fetched_at&&(w=D.fetched_at);const z=Array.isArray((d=D.data)==null?void 0:d.items)?D.data.items:[];M.push(...z),A=1,typeof((g=D.data)==null?void 0:g.total)=="number"&&D.data.total>k&&(k=D.data.total);const I=typeof((y=D.data)==null?void 0:y.pages)=="number"&&D.data.pages>0?D.data.pages:k>0?Math.ceil(k/h):null;if(z.length>=h&&N>1&&(I===null||I>1)){const q=I!==null?Math.min(N,I):N,X=[];for(let C=2;C<=q;C++)X.push(C);if(X.length>0){const C=await fn(X,wr,L=>x(L));for(let L=0;L<C.length;L++){const J=C[L];if(J.status==="error"){if(((v=J.error)==null?void 0:v.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:S,error:J.error};T=!0;break}J.status==="stale"&&(E=!0),J.fetched_at&&(!w||J.fetched_at>w)&&(w=J.fetched_at);const ne=Array.isArray((f=J.data)==null?void 0:f.items)?J.data.items:[];if(M.push(...ne),A+=1,typeof((b=J.data)==null?void 0:b.total)=="number"&&J.data.total>k&&(k=J.data.total),ne.length<h)break}}}(k>M.length||I!==null&&I>N||A===N&&M.length>=N*h)&&(T=!0);const F=Math.max(k,M.length);F>M.length&&(T=!0);const _={items:M,total:F,pagesFetched:A,maxPages:N,pageSize:h,truncated:T,sampleSize:M.length,notice:T&&M.length>0?Ws(M.length):null,byModel:Bs(M),byGroup:Rs(M,m),byApiKey:Ks(M,Gt(i())),byAgent:wo(M)},U=w||new Date(i()).toISOString();return M.length===0?{status:"empty",data:_,fetched_at:U,source:E?"cache":"mcp",route:S}:{status:E?"stale":"live",data:_,fetched_at:U,source:E?"cache":"mcp",route:S}}}}function Gs(a){const t=String(a||"").trim().toLowerCase();return t?t.includes("openai")?"OpenAI":t.includes("anthropic")||t.includes("claude")?"Claude":t.includes("antigravity")?"Antigravity":t.includes("gemini")?"Gemini":t.includes("grok")?"Grok":a.replace(/^nexusmind_/,""):"Roteador local"}function yc(a){if(a.length===0)return null;const t=[...a].sort((e,o)=>e-o);return t[Math.floor(t.length/2)]}async function Vs(a,t={}){const e=t.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const l=await yo(a),u=Array.isArray(l?.recent_events)?l.recent_events:[];for(const s of u){const c=String(s.provider||"nexusmind_router").trim()||"nexusmind_router";let p=n.get(c);p||(p={id:c,label:Gs(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,p)),p.total+=1,Number(s.status)>=200&&Number(s.status)<300&&(p.ok+=1);const m=Number(s.latency_ms);Number.isFinite(m)&&m>0&&p.latencies.push(m)}}catch{}try{const l=t.qualityBench??Wa();for(const u of Object.values(l||{})){if(!u||typeof u!="object")continue;const s=String(u.group||"quality_bench").trim()||"quality_bench";let c=n.get(s);c||(c={id:s,label:Gs(s),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(s,c)),c.total+=1,u.online&&u.toolCallOk!==!1&&(c.ok+=1),typeof u.latencyMs=="number"&&Number.isFinite(u.latencyMs)&&u.latencyMs>0&&c.latencies.push(u.latencyMs)}}catch{}const r=Array.from(n.values()).filter(l=>l.total>0).map(l=>({id:l.id,label:l.label,availabilityPct:Math.round(l.ok/l.total*1e3)/10,p50Ms:yc(l.latencies),requests:l.total,source:l.source})).sort((l,u)=>u.requests-l.requests),i=new Date(e()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function na(a){if(typeof a!="string")return!1;const t=a.trim();return!(t.length<8||t.includes("***")||t.includes("...")||t.includes("\u2022\u2022"))}function bc(){try{const a=new URL(on),t=a.hostname.startsWith("api.")?a.hostname:`api.${a.hostname}`;return`${a.protocol}//${t}`}catch{return"https://api.nexusmind.digital"}}const vt=bc(),dt=`${vt}/v1`,Va=`${vt}/v1beta`,Js=`${vt}/antigravity/v1beta`;function Ja(a){return`${a}_API_KEY`}const Tr=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:dt,piApi:"openai-responses",piBaseUrl:dt,apiKeyEnv:Ja("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:vt,piApi:"anthropic-messages",piBaseUrl:vt,apiKeyEnv:Ja("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:dt,nativeBaseUrl:Va,piApi:"google-generative-ai",piBaseUrl:Va,apiKeyEnv:Ja("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:dt,nativeBaseUrl:Js,piApi:"google-generative-ai",piBaseUrl:Js,apiKeyEnv:Ja("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:dt,piApi:"openai-completions",piBaseUrl:dt,apiKeyEnv:Ja("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),xc=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function Lt(a,t){const e=String(a||"").trim().toLowerCase();if(e==="claude")return"anthropic";if(e==="xai")return"grok";if(e==="google"||e==="google-ai"||e==="vertex-gemini")return"gemini";if(e)return e;const o=String(t||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function zr(a){return String(a||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function Ia(a,t){const e=Lt(a,t),o=Tr[e];if(o)return o;const n=e==="custom"?String(t||"").trim()||"Grupo":e.charAt(0).toUpperCase()+e.slice(1),r=zr(e==="custom"?t||"custom":e).toUpperCase();return{platformKey:e,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:dt,piApi:"openai-completions",piBaseUrl:dt,apiKeyEnv:Ja(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function Ao(a,t){const e=Lt(a.platform,a.name),o=xc[e];if(o&&!t.has(o))return t.add(o),o;const n=zr(a.name||e),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!t.has(r))return t.add(r),r;const i=`${r}_${a.id}`;return t.add(i),i}function kc(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"1x":`${Number(a.toFixed(2))}x`}function Qs(a){const t=Array.isArray(a.keys)?a.keys:[],e=a.rates&&typeof a.rates=="object"?a.rates:{},o=a.localKeys&&typeof a.localKeys=="object"?a.localKeys:{},n=new Map;for(const p of t)!p||typeof p.group_id!="number"||String(p.status||"active").toLowerCase()!=="active"||n.has(p.group_id)||n.set(p.group_id,p);const r=!!a.onlyKeyedGroups&&n.size>0,i=new Map;for(const p of Array.isArray(a.groups)?a.groups:[])if(p&&typeof p.id=="number"){if(r&&!n.has(p.id))continue;i.set(p.id,p)}for(const p of t)if(p!=null&&p.group&&typeof p.group.id=="number"){if(r&&!n.has(p.group.id))continue;i.has(p.group.id)||i.set(p.group.id,p.group)}const l={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},u=Array.from(i.values()).sort((p,m)=>{const d=l[Lt(p.platform,p.name)]??99,g=l[Lt(m.platform,m.name)]??99;return d!==g?d-g:String(p.name||"").localeCompare(String(m.name||""))}),s=new Set,c=[];for(const p of u){const m=Ao(p,s),d=Ia(p.platform,p.name),g=n.get(p.id)||null,y=typeof o[m]=="string"?o[m].trim():"",v=typeof g?.key=="string"?g.key.trim():"",f=na(v)?v:na(y)?y:"",b=!!f,S=!!(g||b),h=String(p.name||d.label).trim()||d.label,N=S&&!b?`chave ${h} sem segredo neste computador`:null,x=String(p.status||"active").toLowerCase(),M=x==="active",k=M&&S;let A=null;M?S?N&&(A=N):A="Sem chave ativa vinculada a este grupo":A=`Grupo inativo na conta (${x})`;const T=e[String(p.id)],w=typeof T=="number"&&Number.isFinite(T)&&T>0?T:typeof p.rate_multiplier=="number"&&Number.isFinite(p.rate_multiplier)&&p.rate_multiplier>0?p.rate_multiplier:1,E=h.toLowerCase().startsWith("nexusmind")?h:`NexusMind ${h}`;c.push({id:m,groupId:p.id,platformKey:d.platformKey,platformLabel:d.label,groupName:h,displayName:E,description:String(p.description||"").trim()||`Grupo ${h} (${d.label}) via NexusMind Gateway`,logoKey:d.logoKey,accentToken:d.accentToken,accentSoftToken:d.accentSoftToken,accentBorderToken:d.accentBorderToken,rateMultiplier:w,subscriptionType:String(p.subscription_type||"standard"),isExclusive:!!p.is_exclusive,status:x,hasActiveKey:S,hasLocalSecret:b,missingSecretWarning:N,enabled:k,disabledReason:A,activeKeyId:g?.id??null,activeKeyName:g?.name??null,defaultKey:f,defaultModel:d.defaultModel,defaultCtx:d.defaultCtx,defaultOut:d.defaultOut,engine:d.engine,baseUrl:d.baseUrl,nativeBaseUrl:d.nativeBaseUrl,piApi:d.piApi,piBaseUrl:d.piBaseUrl,apiKeyEnv:d.apiKeyEnv,isGenericPlatform:d.isGeneric,isOfflineFallback:!1})}return c}function Qa(a={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(t=>{const e=Ia(t.platform,t.name),o=typeof a[t.id]=="string"?a[t.id].trim():"",n=na(o);return{id:t.id,groupId:null,platformKey:e.platformKey,platformLabel:e.label,groupName:t.name,displayName:`NexusMind ${t.name}`,description:`${t.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:e.logoKey,accentToken:e.accentToken,accentSoftToken:e.accentSoftToken,accentBorderToken:e.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,hasLocalSecret:n,missingSecretWarning:n?null:`chave ${t.name} sem segredo neste computador`,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:n?o:"",defaultModel:e.defaultModel,defaultCtx:e.defaultCtx,defaultOut:e.defaultOut,engine:e.engine,baseUrl:e.baseUrl,nativeBaseUrl:e.nativeBaseUrl,piApi:e.piApi,piBaseUrl:e.piBaseUrl,apiKeyEnv:e.apiKeyEnv,isGenericPlatform:e.isGeneric,isOfflineFallback:!0}})}function To(a){const t={};for(const e of a)e!=null&&e.id&&(t[e.id]=e);return t}async function Ir(a,t){var e;const o=await t.getToken(),n=$t(o,t.preferMcp);let r,i,l=null;if(n){const g=Ft(a,{mcpUrl:t.mcpUrl,getToken:()=>o,storage:t.storage,timeoutMs:t.timeoutMs,now:t.now?()=>t.now().getTime():void 0}),[y,v]=await Promise.all([g.listGroups(),g.listApiKeys({page:1,page_size:100})]);r=y,i=v}else{const g=ca(a,{baseUrl:t.baseUrl,getToken:()=>o,storage:t.storage,timeoutMs:t.timeoutMs,now:t.now}),[y,v,f]=await Promise.all([g.listAvailableGroups(),g.listApiKeys({page:1,page_size:100}),g.getUserGroupRates()]);r=y,i=v,l=f}const u=Array.isArray(r.data)?r.data:[],s=Array.isArray((e=i.data)==null?void 0:e.items)?i.data.items:[],c=l!=null&&l.data&&typeof l.data=="object"?l.data:null;if((r.status==="error"||r.status==="empty")&&u.length===0&&s.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_api_keys":"/groups/available",error:r.error||i.error};const p=t.onlyKeyedGroups!==void 0?t.onlyKeyedGroups:s.length>0,m=Qs({groups:u,keys:s,rates:c,localKeys:t.localKeys,onlyKeyedGroups:p}),d=r.status==="stale"||i.status==="stale";return{status:m.length===0?"empty":d?"stale":"live",data:m,fetched_at:r.fetched_at||i.fetched_at||(t.now?t.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_api_keys":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function Hs(a){const t={};for(const e of a)e!=null&&e.id&&(t[e.id]={id:e.id,groupName:e.groupName,platform:e.platformKey,engine:e.engine,api_key_env:e.apiKeyEnv,base_url:e.baseUrl,...e.nativeBaseUrl?{native_base_url:e.nativeBaseUrl}:{},display_name:e.displayName,description:e.description,default_ctx:e.defaultCtx,default_out:e.defaultOut,default_model:e.defaultModel,pi_api:e.piApi,pi_baseUrl:e.piBaseUrl,rate_multiplier:e.rateMultiplier,enabled:e.enabled,has_active_key:e.hasActiveKey,has_local_secret:e.hasLocalSecret,missing_secret_warning:e.missingSecretWarning});return t}const Xs="O servidor NexusMind ainda n\xE3o suporta leitura autom\xE1tica de chaves existentes (user_reveal_api_key); novas chaves foram criadas apenas para grupos sem chave local.",Ys=`
import json, os, stat, sys

raw = sys.argv[1] if len(sys.argv) > 1 else "{}"
updates = json.loads(raw)
if not isinstance(updates, dict) or not updates:
    sys.exit(0)

# Preced\xEAncia documentada: PI_CODING_AGENT_DIR|~/.pi/agent/auth.json > ORGFY_BUZZ_DIR|~/.buzz/.pi/auth.json > legado
explicit = os.environ.get("NEXUSMIND_AUTH_JSON_PATH")
if explicit:
    raw_paths = [p.strip() for p in explicit.split(os.pathsep) if p.strip()]
    auth_paths = list(dict.fromkeys(os.path.expanduser(p) for p in raw_paths))
    read_paths = list(auth_paths)
else:
    pi_dir = os.path.expanduser(os.environ.get("PI_CODING_AGENT_DIR") or "~/.pi/agent")
    buzz_dir = os.path.expanduser(os.environ.get("ORGFY_BUZZ_DIR") or "~/.buzz")
    auth_paths = list(dict.fromkeys([
        os.path.join(pi_dir, "auth.json"),
        os.path.join(buzz_dir, ".pi", "auth.json"),
    ]))
    legacy = os.path.join(buzz_dir, ".pi", "agent", "auth.json")
    read_paths = list(auth_paths) + ([legacy] if os.path.exists(legacy) and legacy not in auth_paths else [])

clean = {}
for provider_id, secret in updates.items():
    pid = str(provider_id or "").strip()
    sec = str(secret or "").strip()
    if pid and sec:
        clean[pid] = sec

if not clean:
    sys.exit(0)

def _load(p):
    if not os.path.exists(p):
        return {}
    try:
        with open(p, "r", encoding="utf-8") as f:
            parsed = json.load(f)
            return parsed if isinstance(parsed, dict) else {}
    except Exception:
        return {}

# Uni\xE3o das chaves nexusmind_* existentes (preced\xEAncia definida) + updates
canonical_nm = {}
for rp in read_paths:
    for k, v in _load(rp).items():
        ks = str(k or "").strip()
        if not ks.startswith("nexusmind_") or ks in canonical_nm:
            continue
        if isinstance(v, dict) and isinstance(v.get("key"), str) and v.get("key").strip():
            canonical_nm[ks] = {"type": "api_key", "key": v["key"].strip()}

for pid, sec in clean.items():
    canonical_nm[pid] = {"type": "api_key", "key": sec}

for auth_path in auth_paths:
    parent = os.path.dirname(auth_path) or "."
    os.makedirs(parent, exist_ok=True)
    existing = _load(auth_path)
    merged = {k: v for k, v in existing.items() if not str(k or "").strip().startswith("nexusmind_")}
    for ks in sorted(canonical_nm.keys()):
        merged[ks] = dict(canonical_nm[ks])
    tmp_path = os.path.join(parent, f".{os.path.basename(auth_path)}.{os.getpid()}.tmp")
    fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(merged, f, indent=2, ensure_ascii=False)
        f.write("\\n")
    os.chmod(tmp_path, 0o600)
    os.replace(tmp_path, auth_path)
    os.chmod(auth_path, 0o600)

# Verifica\xE7\xE3o p\xF3s-escrita: 0600 e igualdade nas entradas nexusmind_*
for auth_path in auth_paths:
    if stat.S_IMODE(os.stat(auth_path).st_mode) != 0o600:
        sys.exit(1)
    reloaded = _load(auth_path)
    reloaded_nm = {k: v for k, v in reloaded.items() if str(k or "").strip().startswith("nexusmind_") and isinstance(v, dict)}
    if reloaded_nm != canonical_nm:
        sys.exit(1)
`;function Zs(a,t){if(a===410)return!0;const e=String(t||"").toLowerCase();return e.includes("not active")||e.includes("revoked")||e.includes("inactive")||e.includes("expired")||e.includes("disabled")||e.includes("410")}function el(a,t){const e={};if(!Array.isArray(a)||!Array.isArray(t))return e;const o=new Map;for(const n of t)if(n&&typeof n.id=="number"&&Number.isFinite(n.id)&&typeof n.provider_id=="string"){const r=n.provider_id.trim();r&&o.set(n.id,r)}for(const n of a){if(!n||typeof n!="object"||String(n.status??"active").trim().toLowerCase()!=="active")continue;const r=typeof n.group_id=="number"&&Number.isFinite(n.group_id)?n.group_id:null;if(r===null)continue;const i=o.get(r);if(!i)continue;const l=typeof n.key=="string"?n.key.trim():"";l&&(e[i]||(e[i]=l))}return e}function vn(a,t){const e={};if(!t)return e;const o=a||{};for(const[n,r]of Object.entries(t)){const i=typeof r=="string"?r.trim():"";!n||!i||o[n]!==i&&(e[n]=i)}return e}async function Ha(a,t){var e;const o={};for(const[i,l]of Object.entries(t||{})){const u=String(i||"").trim(),s=typeof l=="string"?l.trim():"";u&&s&&(o[u]=s)}const n=Object.keys(o);if(n.length===0)return{written:0,providers:[]};if(!((e=a?.host)!=null&&e.spawn))throw new Error("ctx.host.spawn indispon\xEDvel para gravar segredos locais com 0600");const r=await a.host.spawn("python",{args:[Ys,JSON.stringify(o)]});return r&&r.exited&&await r.exited,{written:n.length,providers:n}}function tl(a){const t=String(a.name||"").trim();return t?`Buzz ${t}`:`Buzz Grupo ${a.id}`}async function al(a){var t,e,o,n,r,i,l,u,s;const{mcpClient:c,groups:p,existingLocalKeys:m,saveLocalKeys:d,ctx:g,knownAccountKeys:y}=a,v=[],f=[],b=[],S=[];if(!Array.isArray(p)||p.length===0)return{secrets:{},revealedProviders:v,createdProviders:f,skippedProviders:b,revealUnsupported:!1,warning:null,errors:S};let h=[];if(Array.isArray(y))h=[...y];else{const w=await c.listApiKeys({page:1,page_size:100},{bypassCache:!0}).catch(()=>null);if(!w||w.status==="error")return{secrets:{},revealedProviders:v,createdProviders:f,skippedProviders:b,revealUnsupported:!1,warning:null,errors:[{groupId:0,providerId:"",message:((t=w?.error)==null?void 0:t.message)||"Falha ao listar chaves da conta via MCP"}]};h=Array.isArray((e=w.data)==null?void 0:e.items)?w.data.items:[]}const N=new Map;for(const w of h){if(!w||typeof w!="object"||String(w.status??"active").trim().toLowerCase()!=="active")continue;const E=typeof w.group_id=="number"&&Number.isFinite(w.group_id)?w.group_id:null;if(E===null)continue;const D=N.get(E)||[];D.push(w),N.set(E,D)}for(const[w,E]of N.entries())E.sort((D,z)=>{const I=String(D?.name||"").trim().toLowerCase().startsWith("buzz ")?0:1,F=String(z?.name||"").trim().toLowerCase().startsWith("buzz ")?0:1;return I!==F?I-F:Number(D?.id??0)-Number(z?.id??0)}),N.set(w,E);const x=m||{},M={};let k=typeof c.revealApiKey!="function";const A=async w=>{var E;if(typeof c.createApiKey!="function"){S.push({groupId:w.id,providerId:w.provider_id,message:"Cliente MCP n\xE3o suporta user_create_api_key"});return}const D=await c.createApiKey({name:tl(w),group_id:w.id}).catch(()=>null);if(D&&D.status==="live"&&D.data&&typeof D.data.key=="string"&&D.data.key.trim()){M[w.provider_id]=D.data.key.trim(),f.push(w.provider_id);return}S.push({groupId:w.id,providerId:w.provider_id,message:((E=D?.error)==null?void 0:E.message)||`Falha ao criar chave para ${w.name}`})};for(const w of p){if(!w||typeof w.id!="number"||!Number.isFinite(w.id)||!((o=w.provider_id)!=null&&o.trim()))continue;const E=w.provider_id.trim(),D=!!(typeof x[E]=="string"&&x[E].trim()),z=N.get(w.id)||[];if(z.length===0){await A(w);continue}const I=z.find(F=>typeof F.key=="string"&&F.key.trim().length>0);if(I&&typeof I.key=="string"){M[E]=I.key.trim(),v.push(E);continue}if(!k&&typeof c.revealApiKey=="function"){let F=!1,_=!0,U=!1;for(const q of z){const X=Number(q.id);if(!Number.isFinite(X)||X<=0)continue;const C=await c.revealApiKey(X).catch(()=>null);if(C&&C.status==="live"&&C.data&&typeof C.data.key=="string"&&C.data.key.trim()){M[E]=C.data.key.trim(),v.push(E),F=!0,_=!1;break}if(C&&_r((n=C.error)==null?void 0:n.http_status,(r=C.error)==null?void 0:r.message)){k=!0,_=!1;break}if(!(C&&Zs((i=C.error)==null?void 0:i.http_status,(l=C.error)==null?void 0:l.message))){_=!1,U=!0,S.push({groupId:w.id,providerId:E,message:((u=C?.error)==null?void 0:u.message)||`Falha ao revelar chave do grupo ${w.name}`});break}}if(F||U)continue;if(_){await A(w);continue}}k&&(D?b.push(E):await A(w))}const T=vn(x,M);return Object.keys(T).length>0&&(d?await d(T):(s=g?.host)!=null&&s.spawn&&await Ha(g,T)),{secrets:T,revealedProviders:v,createdProviders:f,skippedProviders:b,revealUnsupported:k,warning:k?Xs:null,errors:S}}async function $r(a){var t;const{mcpClient:e,apiClient:o,group:n,saveLocalKeys:r}=a,i=e||o,l=String(a.keyName||tl(n)).trim()||`Buzz Grupo ${n.id}`;if(!i||typeof i.createApiKey!="function")return{ok:!1,providerId:n.provider_id,groupId:n.id,error:`Cliente indispon\xEDvel para criar chave de ${n.name}`};const u=await i.createApiKey({name:l,group_id:n.id});if(u.status!=="live"||!u.data)return{ok:!1,providerId:n.provider_id,groupId:n.id,error:((t=u.error)==null?void 0:t.message)||`Falha ao criar chave para ${n.name}`};const s=typeof u.data.key=="string"?u.data.key.trim():"";return s?(await r({[n.provider_id]:s}),{ok:!0,keyId:u.data.id,keyName:u.data.name||l,providerId:n.provider_id,groupId:n.id}):{ok:!1,providerId:n.provider_id,groupId:n.id,error:"A API criou a chave, mas n\xE3o retornou o segredo."}}const Fr="nm_model_catalog_snapshot_v1",ol=5*60*1e3,nl=10*60*1e3,$a="chave sem segredo neste computador",Er="as mudan\xE7as nos modelos entram em vigor depois de reiniciar o Buzz";let Pr=null;function zo(a){Pr=a}function Or(){return Pr}const wc=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function _c(a){if(typeof TextEncoder<"u")return new TextEncoder().encode(a);const t=[];for(let e=0;e<a.length;e++){let o=a.charCodeAt(e);o<128?t.push(o):o<2048?t.push(192|o>>6,128|o&63):t.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(t)}function Sc(a){const t=_c(a),e=t.length*8,o=Math.ceil((t.length+9)/64)*64,n=new Uint8Array(o);n.set(t),n[t.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(e/4294967296),!1),r.setUint32(o-4,e>>>0,!1);let i=1779033703,l=3144134277,u=1013904242,s=2773480762,c=1359893119,p=2600822924,m=528734635,d=1541459225;const g=new Uint32Array(64);for(let y=0;y<o;y+=64){for(let k=0;k<16;k++)g[k]=r.getUint32(y+k*4,!1);for(let k=16;k<64;k++){const A=(g[k-15]>>>7|g[k-15]<<25)^(g[k-15]>>>18|g[k-15]<<14)^g[k-15]>>>3,T=(g[k-2]>>>17|g[k-2]<<15)^(g[k-2]>>>19|g[k-2]<<13)^g[k-2]>>>10;g[k]=g[k-16]+A+g[k-7]+T>>>0}let v=i,f=l,b=u,S=s,h=c,N=p,x=m,M=d;for(let k=0;k<64;k++){const A=(h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7),T=h&N^~h&x,w=M+A+T+wc[k]+g[k]>>>0,E=(v>>>2|v<<30)^(v>>>13|v<<19)^(v>>>22|v<<10),D=v&f^v&b^f&b,z=E+D>>>0;M=x,x=N,N=h,h=S+w>>>0,S=b,b=f,f=v,v=w+z>>>0}i=i+v>>>0,l=l+f>>>0,u=u+b>>>0,s=s+S>>>0,c=c+h>>>0,p=p+N>>>0,m=m+x>>>0,d=d+M>>>0}return[i,l,u,s,c,p,m,d].map(y=>y.toString(16).padStart(8,"0")).join("")}function Dr(a){if(a===null||typeof a!="object")return JSON.stringify(a);if(Array.isArray(a))return`[${a.map(e=>Dr(e)).join(",")}]`;const t=a;return`{${Object.keys(t).sort().map(e=>`${JSON.stringify(e)}:${Dr(t[e])}`).join(",")}}`}function qr(a){const t={keys:[...a.keys].sort((e,o)=>e.id-o.id).map(e=>({id:e.id,name:e.name,status:e.status,group_id:e.group_id,expires_at:e.expires_at})),groups:[...a.groups].sort((e,o)=>e.id-o.id||e.provider_id.localeCompare(o.provider_id)).map(e=>({id:e.id,provider_id:e.provider_id,name:e.name,platform:e.platform,rate_multiplier:e.rate_multiplier,has_key:e.has_key,has_local_secret:e.has_local_secret,accounts:e.accounts,models:[...e.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return Sc(Dr(t))}function va(a){if(a==null||a==="")return null;const t=Number(a);return Number.isFinite(t)?t:null}function Ur(a,t=1){const e=Number(a);return Number.isFinite(e)&&e>0?e:t}function Nc(a){const t=String(a||"").trim().toLowerCase();return t==="litellm"||t==="models.dev"||t==="openrouter"||t==="override"||t==="channel"||t==="none"?t:"none"}function Cc(a,t){if(!a||typeof a!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:t};const e=Nc(a.source),o=va(a.input_per_mtok),n=va(a.output_per_mtok),r=va(a.cache_read_per_mtok),i=va(a.cache_write_per_mtok),l=Ur(a.effective_multiplier,t);return e==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:l}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:e,effective_multiplier:l}}function Mc(a,t){const e=String(typeof a=="string"?a:a?.id||"").trim();if(!e)return null;const o=typeof a=="object"&&a!==null?a:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:e,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:Cc(o.price,t),context_window:va(o.context_window??o.contextWindow),max_output:va(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function rl(a){const t=new Map,e=new Map,o=new Map;if(!a)return{byProviderId:t,byGroupId:e,byKeyId:o};if(Array.isArray(a)){for(const n of a){const r=String(n?.secret||"").trim();r&&(n.providerId&&t.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&e.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:t,byGroupId:e,byKeyId:o}}for(const[n,r]of Object.entries(a)){const i=String(r||"").trim();i&&t.set(n.trim(),i)}return{byProviderId:t,byGroupId:e,byKeyId:o}}function il(a,t){if(t&&String(t).trim())return String(t).trim();const e=String(a||"").trim();return e?e.length<=10?`${e.slice(0,3)}\u2026`:`${e.slice(0,6)}\u2026${e.slice(-4)}`:""}function Lr(a,t={}){const e=t.nowIso||new Date().toISOString(),o=rl(t.localKeys),n=Array.isArray(a?.keys)?a.keys:[],r=Array.isArray(a?.groups)?a.groups:[],i=new Set,l=new Map,u=[...r].sort((d,g)=>Number(d?.id??0)-Number(g?.id??0));for(const d of u){const g=Number(d?.id);if(!Number.isFinite(g))continue;const y=typeof d?.provider_id=="string"&&d.provider_id.trim()?d.provider_id.trim():null;if(y&&!i.has(y))i.add(y),l.set(g,y);else{const v=Ao({id:g,name:String(d?.name||""),platform:String(d?.platform||"")},i);l.set(g,v)}}const s=n.filter(d=>d&&typeof d=="object").map(d=>{const g=Number(d.id),y=typeof d.group_id=="number"&&Number.isFinite(d.group_id)?d.group_id:null,v=y!==null?l.get(y):void 0,f=!!(o.byKeyId.has(g)||y!==null&&o.byGroupId.has(y)||v&&o.byProviderId.has(v));return{id:Number.isFinite(g)?g:0,name:String(d.name||"").trim()||`Chave #${g}`,status:String(d.status||"active").trim().toLowerCase(),key_hint:il(null,d.key_hint),group_id:y,expires_at:typeof d.expires_at=="string"?d.expires_at:null,has_local_secret:f}}),c=new Map;for(const d of s){if(d.group_id===null)continue;const g=c.get(d.group_id)||[];g.push(d),c.set(d.group_id,g)}const p=u.filter(d=>d&&typeof d=="object").map(d=>{const g=Number(d.id),y=String(d.name||"").trim()||`Grupo #${g}`,v=Lt(d.platform,y),f=l.get(g)||Ao({id:g,name:y,platform:v},i),b=Ur(d.rate_multiplier,1),S=c.get(g)||[],h=S.some(I=>I.status==="active"),N=typeof d.has_key=="boolean"?d.has_key:h,x=!!(o.byProviderId.has(f)||o.byGroupId.has(g)||S.some(I=>I.has_local_secret)),M=N&&!x,k=M?$a:null,A=Array.isArray(d.models)?d.models:[],T=new Map;for(const I of A){const F=Mc(I,b);F&&!T.has(F.id)&&T.set(F.id,F)}const w=d.endpoints&&typeof d.endpoints=="object"?d.endpoints:{},E={openai:typeof w.openai=="string"&&w.openai.trim()?w.openai.trim():dt,anthropic:typeof w.anthropic=="string"&&w.anthropic.trim()?w.anthropic.trim():vt,...typeof w.gemini=="string"&&w.gemini.trim()?{gemini:w.gemini.trim()}:v==="gemini"?{gemini:Va}:{}},D=d.accounts&&typeof d.accounts=="object"?d.accounts:null,z=D?{active:Math.max(0,Number(D.active)||0),rate_limited:Math.max(0,Number(D.rate_limited)||0),error:Math.max(0,Number(D.error)||0)}:null;return{id:Number.isFinite(g)?g:0,provider_id:f,name:y,platform:v,rate_multiplier:b,has_key:N,has_local_secret:x,warning:k,needs_key_paste:M,endpoints:E,accounts:z,models:Array.from(T.values()).sort((I,F)=>I.id.localeCompare(F.id)),keys:S}}),m=(typeof a?.hash=="string"&&a.hash.trim()?a.hash.trim():"")||qr({keys:s,groups:p});return{generated_at:typeof a?.generated_at=="string"&&a.generated_at.trim()?a.generated_at.trim():e,synced_at:e,hash:m,source:t.source??"mcp",keys:s,groups:p}}function Xa(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function Ac(a,t){return a.input_per_mtok!==t.input_per_mtok||a.output_per_mtok!==t.output_per_mtok||a.cache_read_per_mtok!==t.cache_read_per_mtok||a.cache_write_per_mtok!==t.cache_write_per_mtok||a.source!==t.source}function sl(a,t){if(!a){const f=t.groups.map(N=>({id:N.id,providerId:N.provider_id,name:N.name,modelCount:N.models.length})),b=t.keys.map(N=>({id:N.id,name:N.name,groupId:N.group_id})),S=t.groups.reduce((N,x)=>N+x.models.length,0),h=t.groups.reduce((N,x)=>N+x.models.filter(M=>!M.available).length,0);return{hasChanges:f.length>0||b.length>0||S>0,affectsPi:S>0||f.length>0,groupsAdded:f,groupsRemoved:[],keysAdded:b,keysRemoved:[],groupDiffs:[],totalModelsAdded:S,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:h}}const e=new Map;for(const f of a.groups)e.set(f.id,f);const o=new Map;for(const f of t.groups)o.set(f.id,f);const n=new Map;for(const f of a.keys)n.set(f.id,f);const r=new Map;for(const f of t.keys)r.set(f.id,f);const i=[],l=[],u=[],s=[],c=[];for(const f of t.keys)n.has(f.id)||u.push({id:f.id,name:f.name,groupId:f.group_id});for(const f of a.keys)r.has(f.id)||s.push({id:f.id,name:f.name,groupId:f.group_id});let p=0,m=0,d=0,g=0;for(const f of t.groups){const b=e.get(f.id);if(!b){i.push({id:f.id,providerId:f.provider_id,name:f.name,modelCount:f.models.length}),p+=f.models.length,g+=f.models.filter(T=>!T.available).length;continue}const S=new Map;for(const T of b.models)S.set(T.id,T);const h=new Map;for(const T of f.models)h.set(T.id,T);const N=[],x=[],M=[],k=[],A=[];for(const T of f.models){const w=S.get(T.id);w?(Ac(w.price,T.price)&&M.push({modelId:T.id,beforeInput:w.price.input_per_mtok,afterInput:T.price.input_per_mtok,beforeOutput:w.price.output_per_mtok,afterOutput:T.price.output_per_mtok}),w.available&&!T.available?k.push(T.id):!w.available&&T.available&&A.push(T.id)):(N.push(T.id),T.available||k.push(T.id))}for(const T of b.models)h.has(T.id)||x.push(T.id);(N.length>0||x.length>0||M.length>0||k.length>0||A.length>0)&&(c.push({groupId:f.id,providerId:f.provider_id,groupName:f.name,modelsAdded:N,modelsRemoved:x,priceChanges:M,becameUnavailable:k,becameAvailable:A}),p+=N.length,m+=x.length,d+=M.length,g+=k.length)}for(const f of a.groups)o.has(f.id)||(l.push({id:f.id,providerId:f.provider_id,name:f.name}),m+=f.models.length);const y=i.length>0||l.length>0||u.length>0||s.length>0||c.length>0,v=i.length>0||l.length>0||p>0||m>0||d>0||c.some(f=>f.becameUnavailable.length>0||f.becameAvailable.length>0);return{hasChanges:y,affectsPi:v,groupsAdded:i,groupsRemoved:l,keysAdded:u,keysRemoved:s,groupDiffs:c,totalModelsAdded:p,totalModelsRemoved:m,totalPriceChanges:d,totalUnavailable:g}}function ll(a){if(!a.hasChanges)return null;const t=[];for(const o of a.groupsAdded)t.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of a.groupsRemoved)t.push(`-grupo ${o.name}`);for(const o of a.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&t.push(`${o.groupName}: ${n.join(", ")}`)}if(t.length===0&&(a.keysAdded.length>0&&t.push(`+${a.keysAdded.length} ${a.keysAdded.length===1?"chave":"chaves"}`),a.keysRemoved.length>0&&t.push(`-${a.keysRemoved.length} ${a.keysRemoved.length===1?"chave":"chaves"}`)),t.length===0)return null;const e=t.join(" \xB7 ");return a.affectsPi?`${e} \u2014 ${Er}`:e}function jr(a,t={}){const e=[];for(const o of a.groups){if(!o.models||o.models.length===0)continue;const n=Lt(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||vt:o.endpoints.openai||dt,l=o.models.filter(s=>s.available!==!1).map(s=>{const c={id:s.id,name:s.name||s.id};return typeof s.context_window=="number"&&Number.isFinite(s.context_window)&&s.context_window>0&&(c.contextWindow=s.context_window),typeof s.max_output=="number"&&Number.isFinite(s.max_output)&&s.max_output>0&&(c.maxTokens=s.max_output),typeof s.reasoning=="boolean"&&(c.reasoning=s.reasoning),Array.isArray(s.thinking_levels)&&s.thinking_levels.length>0&&(c.thinkingLevels=[...s.thinking_levels]),Array.isArray(s.input)&&s.input.length>0&&(c.input=[...s.input]),s.price.source!=="none"&&s.price.input_per_mtok!==null&&s.price.output_per_mtok!==null&&(c.cost={input:s.price.input_per_mtok,output:s.price.output_per_mtok,...s.price.cache_read_per_mtok!==null?{cacheRead:s.price.cache_read_per_mtok}:{},...s.price.cache_write_per_mtok!==null?{cacheWrite:s.price.cache_write_per_mtok}:{}}),typeof s.tier=="string"&&s.tier.trim()&&(c.tier=s.tier.trim()),c});if(l.length===0)continue;const u=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;e.push({id:o.provider_id,name:u,api:r,baseUrl:i,models:l})}return{version:1,generatedAt:a.generated_at,source:t.sourceVersion||"nexusmind-buzz-plugin",providers:e}}function dl(a){const t={};for(const e of a.groups){if(!e.models||e.models.length===0)continue;const o=Ia(e.platform,e.name),n=o.engine,r=n==="anthropic"?e.endpoints.anthropic||vt:e.endpoints.openai||dt,i=e.models.filter(u=>u.available!==!1).map(u=>{const s={name:u.id};return typeof u.context_window=="number"&&Number.isFinite(u.context_window)&&u.context_window>0&&(s.context_limit=u.context_window),u.price.source!=="none"&&u.price.input_per_mtok!==null&&u.price.output_per_mtok!==null&&(s.input_token_cost=u.price.input_per_mtok/1e6,s.output_token_cost=u.price.output_per_mtok/1e6),s});if(i.length===0)continue;const l=e.name.toLowerCase().startsWith("nexusmind")?e.name:`NexusMind ${e.name}`;t[`custom_${e.provider_id}`]={name:`custom_${e.provider_id}`,engine:n,display_name:l,description:`Grupo ${e.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return t}function ul(a,t={}){return async({piCatalog:e,gooseProviders:o})=>{var n;if(!((n=a?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(t.piAgentDir||"~/.pi/agent/packages/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=t.gooseConfigDir||"~/.config/goose/custom_providers";let l=!1,u=!1;const s=[];try{await a.host.writeFile(r,`${JSON.stringify(e,null,2)}
`),l=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,p]of Object.entries(o)){const m=`${i.replace(/\/+$/,"")}/${c}.json`;await a.host.writeFile(m,`${JSON.stringify(p,null,2)}
`),s.push(m)}u=s.length>0}catch(c){return{piWritten:l,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:l,gooseWritten:u,piPath:r,goosePaths:s}}}function Tc(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function zc(a){if(!a)return null;try{const t=a.getItem(Fr);if(!t)return null;const e=JSON.parse(t);if(e&&typeof e=="object"&&typeof e.hash=="string"&&Array.isArray(e.groups))return e}catch{}return null}function Br(a,t){if(a)try{a.setItem(Fr,JSON.stringify(t))}catch{}}async function Ic(a,t,e,o){var n,r,i,l;const[u,s]=await Promise.all([t.listApiKeys({page:1,page_size:100},{bypassCache:!0}),t.listGroups({bypassCache:!0})]),c=Array.isArray((n=u.data)==null?void 0:n.items)?u.data.items:[],p=Array.isArray(s.data)?s.data:[];if(u.status==="error"&&s.status==="error"&&c.length===0&&p.length===0)return{ok:!1,error:((r=u.error)==null?void 0:r.message)||((i=s.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const m=new Map;for(const h of p)h&&typeof h.id=="number"&&m.set(h.id,h);for(const h of c)h!=null&&h.group&&typeof h.group.id=="number"&&!m.has(h.group.id)?m.set(h.group.id,h.group):typeof h?.group_id=="number"&&!m.has(h.group_id)&&m.set(h.group_id,{id:h.group_id,name:h.name||`Grupo #${h.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const d=rl(e),g=new Set,y=Array.from(m.values()).sort((h,N)=>h.id-N.id),v=[],f=[],b={};for(const h of y){const N=Lt(h.platform,h.name),x=Ao(h,g),M=Ur(h.rate_multiplier,1),k=c.filter(F=>F&&F.group_id===h.id);let A=d.byProviderId.get(x)||d.byGroupId.get(h.id)||"";const T=k.map(F=>{const _=String(F.status||"active").toLowerCase()==="active"&&typeof F.key=="string"&&F.key.trim()?F.key.trim():"",U=d.byKeyId.get(F.id)||_||A;_&&!b[x]&&(b[x]=_),!A&&U&&(A=U);const q={id:F.id,name:String(F.name||`Chave #${F.id}`),status:String(F.status||"active").toLowerCase(),key_hint:il(F.key,F.key_hint),group_id:h.id,expires_at:typeof F.expires_at=="string"?F.expires_at:null,has_local_secret:!!U};return v.push(q),q}),w=T.some(F=>F.status==="active")||!!A,E=!!A,D=w&&!E,z=D?$a:null;let I=[];if(E&&(l=a?.host)!=null&&l.request)try{const F=await a.host.request({url:`${dt}/models`,method:"GET",headers:{Authorization:`Bearer ${A}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if(F.status>=200&&F.status<300&&F.body){const _=JSON.parse(F.body),U=Array.isArray(_?.data)?_.data:Array.isArray(_)?_:[],q=new Set;for(const X of U){const C=String(typeof X=="string"?X:X?.id||"").trim();!C||q.has(C)||(q.add(C),I.push({id:C,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:M},context_window:va(X?.context_window??X?.context_length),max_output:va(X?.max_output??X?.max_completion_tokens),input:Array.isArray(X?.input)?X.input:[],reasoning:typeof X?.reasoning=="boolean"?X.reasoning:null,available:!0}))}I.sort((X,C)=>X.id.localeCompare(C.id))}}catch{}f.push({id:h.id,provider_id:x,name:String(h.name||`Grupo #${h.id}`).trim(),platform:N,rate_multiplier:M,has_key:w,has_local_secret:E,warning:z,needs_key_paste:D,endpoints:{openai:dt,anthropic:vt,...N==="gemini"?{gemini:Va}:{}},accounts:null,models:I,keys:T})}const S=qr({keys:v,groups:f});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:S,source:"fallback",keys:v,groups:f},discoveredSecrets:b}}function ra(a){const t=a!==void 0?a:Pr;return!t||!Array.isArray(t.groups)?[]:t.groups}function Ya(a,t){const e=ra(t).find(o=>{if(typeof a=="number")return o.id===a;const n=String(a||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return e?e.models:[]}function Rr(a,t,e){const o=String(a||"").trim();if(!o)return null;if(t!=null&&t!==""){const n=Ya(t,e).find(r=>r.id===o);return n?n.price:null}for(const n of ra(e)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function Io(a,t={}){return(a||[]).map(e=>{var o,n,r;const i=Ia(e.platform,e.name),l=e.keys.find(m=>m.status==="active")||e.keys[0]||null,u=typeof t[e.provider_id]=="string"?t[e.provider_id].trim():"",s=e.has_key,c=e.has_key?e.warning||null:"Sem chave ativa vinculada a este grupo",p=e.name.toLowerCase().startsWith("nexusmind")?e.name:`NexusMind ${e.name}`;return{id:e.provider_id,groupId:e.id,platformKey:i.platformKey,platformLabel:i.label,groupName:e.name,displayName:p,description:`Grupo ${e.name} (${i.label}) \xB7 ${e.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:e.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:e.has_key,enabled:s,disabledReason:c,activeKeyId:l?.id??null,activeKeyName:l?.name??null,defaultKey:u,defaultModel:((o=e.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=e.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=e.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:e.endpoints.openai||i.baseUrl,nativeBaseUrl:e.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?e.endpoints.anthropic||i.piBaseUrl:e.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1,hasLocalSecret:!!u,missingSecretWarning:e.needs_key_paste?e.warning||`chave ${e.name} sem segredo neste computador`:null}})}function cl(a,t={}){const e=t.storage!==void 0?t.storage:Tc(),o=t.staleMs??ol,n=t.pollIntervalMs??nl,r=t.now??(()=>Date.now()),i=t.targetWriter??ul(a,{piAgentDir:t.piAgentDir,gooseConfigDir:t.gooseConfigDir}),l=t.mcpClient??Ft(a,{mcpUrl:t.mcpUrl,getToken:t.getToken??(()=>null),storage:e,now:r});let u=zc(e);u&&zo(u);let s=null,c=null;const p=new Set,m=h=>{for(const N of p)try{N(h)}catch{}},d=()=>{if(!(u!=null&&u.synced_at))return!0;const h=Date.parse(u.synced_at);return Number.isFinite(h)?r()-h>=o:!0};async function g(h={}){var N,x,M;const k=!!h.force,A=h.reason??(k?"manual":"open");if(A==="open"&&!k&&u&&!d())return{status:"fresh",reason:A,source:"cache",unchanged:!0,filesWritten:!1,snapshot:u,diff:Xa(),banner:null,writeResult:null};const T=new Date(r()).toISOString(),w=t.getLocalKeys?await Promise.resolve(t.getLocalKeys()).catch(()=>({})):{},E=Array.isArray(w)?Object.fromEntries(w.filter(j=>j?.providerId&&j?.secret).map(j=>[String(j.providerId).trim(),String(j.secret).trim()])):{...w||{}},D=async j=>{var te;const se=vn(E,j);if(Object.keys(se).length===0)return E;try{t.saveLocalKeys?await t.saveLocalKeys(se):(te=a?.host)!=null&&te.spawn&&await Ha(a,se),Object.assign(E,se)}catch{}return E};let z=null;const I=async j=>{if(!Array.isArray(j)||j.length===0)return!1;let te=!1;if(t.syncGroupKeysViaMcp&&typeof l?.listApiKeys=="function"){const se=j.map(pe=>({id:pe.id,provider_id:pe.provider_id,name:pe.name||pe.provider_id})),ie=await al({mcpClient:l,groups:se,existingLocalKeys:E,saveLocalKeys:D,ctx:a}).catch(()=>null);ie&&(ie.warning&&(z=ie.warning),Object.keys(ie.secrets).length>0&&(te=!0))}if(t.fetchAccountKeys){const se=await t.fetchAccountKeys().catch(()=>null);if(Array.isArray(se)&&se.length>0){const ie=el(se,j);Object.keys(vn(E,ie)).length>0&&(await D(ie),te=!0)}}return te},F=u,_=!k&&F!=null&&F.hash?F.hash:void 0;let U=null,q=!1;if(t.forceFallback)q=!0;else{const j=await l.getModelCatalog(_?{if_none_match:_}:{},{bypassCache:!0});if(j.status==="live"&&j.data){const te=j.data;if(te&&typeof te=="object"&&te.unchanged===!0&&F){const ie=await I(F.groups)?F.groups.map(P=>{const H=P.has_local_secret||!!E[P.provider_id],G=P.has_key||H,ae=G&&!H;return{...P,has_key:G,has_local_secret:H,needs_key_paste:ae,warning:ae?$a:null}}):F.groups,pe={...F,groups:ie,synced_at:T};u=pe,zo(pe),Br(e,pe);let fe=!1;if(typeof t.verifyPackageIntegrity=="function")try{const P=await t.verifyPackageIntegrity(pe);fe=P===!0||!!(P&&typeof P=="object"&&P.repaired)}catch{}const R={status:"unchanged",reason:A,source:"mcp",unchanged:!0,filesWritten:fe,snapshot:pe,diff:Xa(),banner:null,...z?{keySyncWarning:z}:{},writeResult:null};return m(R),R}const se=Lr(te,{localKeys:w,nowIso:T,source:"mcp"});if(await I(se.groups)){const ie=Lr(te,{localKeys:E,nowIso:T,source:"mcp"});U={...ie,groups:ie.groups.map(pe=>{const fe=pe.has_local_secret||!!E[pe.provider_id],R=pe.has_key||fe,P=R&&!fe;return{...pe,has_key:R,has_local_secret:fe,needs_key_paste:P,warning:P?$a:null}})}}else U=se}else if(j.status==="error"&&_r((N=j.error)==null?void 0:N.http_status,(x=j.error)==null?void 0:x.message))q=!0;else{const te={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:F,diff:Xa(),banner:null,writeResult:null,error:((M=j.error)==null?void 0:M.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return m(te),te}}if(q){const j=await Ic(a,l,w,T);if(!j.ok){const te={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:F,diff:Xa(),banner:null,writeResult:null,error:j.error};return m(te),te}await D(j.discoveredSecrets),await I(j.snapshot.groups)||Object.keys(j.discoveredSecrets).length>0?U={...j.snapshot,groups:j.snapshot.groups.map(te=>{const se=te.has_local_secret||!!E[te.provider_id],ie=te.has_key&&!se;return{...te,has_local_secret:se,needs_key_paste:ie,warning:ie?$a:null}})}:U=j.snapshot}if(!U){const j={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:F,diff:Xa(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return m(j),j}if(F&&F.hash===U.hash){const j={...F,synced_at:T};u=j,zo(j),Br(e,j);let te=!1;if(typeof t.verifyPackageIntegrity=="function")try{const ie=await t.verifyPackageIntegrity(j);te=ie===!0||!!(ie&&typeof ie=="object"&&ie.repaired)}catch{}const se={status:"unchanged",reason:A,source:U.source,unchanged:!0,filesWritten:te,snapshot:j,diff:Xa(),banner:null,...z?{keySyncWarning:z}:{},writeResult:null};return m(se),se}const X=sl(F,U),C=jr(U,{sourceVersion:t.sourceVersion}),L=dl(U),J=await i({snapshot:U,piCatalog:C,gooseProviders:L});u=U,zo(U),Br(e,U);const ne=ll(X),V={status:"updated",reason:A,source:U.source,unchanged:!1,filesWritten:!!(J!=null&&J.piWritten||J!=null&&J.gooseWritten),snapshot:U,diff:X,banner:ne,...z?{keySyncWarning:z}:{},writeResult:J,...J!=null&&J.error?{error:J.error}:{}};return m(V),V}function y(h={}){return s||(s=g(h).finally(()=>{s=null}),s)}function v(){return f(),y({force:!1,reason:"open"}),c=setInterval(()=>{y({force:!1,reason:"interval"})},n),()=>f()}function f(){c!==null&&(clearInterval(c),c=null)}function b(){return y({force:!0,reason:"key_change"})}function S(h){return p.add(h),()=>{p.delete(h)}}return{sync:y,startAutoRefresh:v,stopAutoRefresh:f,notifyKeyChanged:b,subscribe:S,isStale:d,getSnapshot:()=>u,groupsWithModels:()=>ra(u),modelsByGroup:h=>Ya(h,u),priceOf:(h,N)=>Rr(h,N,u)}}const pl="https://nexusmind.digital/api/v1",ml="nexusmind_channel_monitor_v2_cache:",gl=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Za(a,t){const e=new URLSearchParams;if(a!=null&&a.range&&e.set("range",a.range),a!=null&&a.platforms&&a.platforms.length>0){const n=a.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&e.set("platform",n.join(","))}if(a!=null&&a.models&&a.models.length>0){const n=a.models.map(r=>r.trim()).filter(Boolean);n.length>0&&e.set("model",n.join(","))}if(a!=null&&a.group_ids&&a.group_ids.length>0){const n=a.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&e.set("group_id",n.join(","))}t&&e.set("group_by",t);const o=e.toString();return o?`?${o}`:""}function $c(a){var t,e;try{const o=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,a);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function Fc(a,t,e){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,a,JSON.stringify({data:t,fetched_at:e}))}catch{}}function Ec(a){if(!a||!a.trim())return{ok:!1,error:"Resposta vazia do gateway"};let t;try{t=JSON.parse(a)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(t&&typeof t=="object"&&"code"in t){if(t.code!==0){const e=t.message||t.reason||`Erro API (code=${t.code})`;return{ok:!1,error:String(e)}}return{ok:!0,data:t.data}}return{ok:!0,data:t}}async function $o(a,t,e,o,n,r){var i;const l=(r!=null&&r.now?r.now():new Date).toISOString(),u=`${(r?.baseUrl||pl).replace(/\/+$/,"")}/channel-monitor-v2/${e}${o}`,s=r?.useCache!==!1,c=`${ml}${e}${o}`,p=(g,y)=>{if(s){const v=$c(c);if(v&&v.data!==null&&v.data!==void 0)return{status:"stale",data:v.data,fetched_at:v.fetched_at,http_status:y,error:g,source:"cache"}}return{status:"error",data:null,fetched_at:l,http_status:y,error:g,source:"none"}},m=String(t||"").trim();if(!m)return p("Token de autentica\xE7\xE3o ausente");const d=a?.host;if(!d||typeof d.request!="function")return p("ctx.host.request indispon\xEDvel neste runtime");try{const g=await d.request({url:u,method:"GET",headers:{Authorization:`Bearer ${m}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),y=Number(g?.status||0),v=typeof g?.body=="string"?g.body:"";if(y<200||y>=300){let S=`HTTP ${y||"ERR"}`;try{const h=v?JSON.parse(v):null,N=h?.message||((i=h?.error)==null?void 0:i.message)||h?.reason;N&&(S=`HTTP ${y}: ${String(N)}`)}catch{}return p(S,y||void 0)}const f=Ec(v);if(!f.ok)return p(f.error,y);const b=f.data;return b==null||n(b)?{status:"empty",data:b??null,fetched_at:l,http_status:y,source:"channel-monitor-v2"}:(s&&Fc(c,b,l),{status:"live",data:b,fetched_at:l,http_status:y,source:"channel-monitor-v2"})}catch(g){const y=g!=null&&g.message?String(g.message):String(g||"Falha de rede");return p(y)}}function Pc(a){var t,e,o,n,r,i;if(!a||typeof a!="object")return!0;const l=Array.isArray(a.trend)&&a.trend.length>0,u=a.metrics,s=typeof u?.success_rate=="number"&&(u.success_rate>0||typeof u.error_rate=="number"&&u.error_rate>0),c=((t=u?.ttft)==null?void 0:t.p50_ms)!==null&&((e=u?.ttft)==null?void 0:e.p50_ms)!==void 0||((o=u?.duration)==null?void 0:o.p50_ms)!==null&&((n=u?.duration)==null?void 0:n.p50_ms)!==void 0,p=((r=a.health)==null?void 0:r.score)!==null&&((i=a.health)==null?void 0:i.score)!==void 0;return!l&&!s&&!c&&!p}async function fl(a,t,e,o){const n=Za(e);return $o(a,t,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function vl(a,t,e,o){const n=Za(e);return $o(a,t,"snapshot",n,Pc,o)}async function Kr(a,t,e,o){const n=Za(e);return $o(a,t,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function hl(a,t,e,o="platform_model",n){const r=Za(e,o);return $o(a,t,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function yl(a,t,e,o){const n=Za(e);return $o(a,t,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Wr(a,t,e,o="platform_model",n){if(nn(t)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,l,u,s]=await Promise.all([fl(a,t,e,n),vl(a,t,e,n),Kr(a,t,e,n),hl(a,t,e,o,n),yl(a,t,e,n)]);return{dimensions:r,snapshot:i,models:l,matrix:u,errors:s}}function ha(a){if(typeof a!="number"||!Number.isFinite(a))return null;const t=a<=1&&a>=0?a*100:a;return Math.max(0,Math.min(100,t))}function Gr(a){const t=ha(a);return t===null?"\u2014":`${t.toFixed(1)}%`}function Vr(a){const t=ha(a);return t===null?"\u2014":`${t.toFixed(2)}%`}function yt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toFixed(2)}s`:`${Math.round(a)}ms`}function hn(a,t=Date.now()){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function bl(a,t){var e,o,n,r,i,l;const u=t||{},s=new Map;for(const[m,d]of Object.entries(u))d&&d.model&&(s.set(m.toLowerCase(),d),s.set(d.model.toLowerCase(),d));const c=new Set,p=[];for(const m of a||[]){if(!(m!=null&&m.model))continue;const d=u[m.model]||s.get(m.model.toLowerCase())||null;d!=null&&d.model&&c.add(d.model.toLowerCase());const g=m.metrics,y=typeof g?.success_rate=="number"&&(g.success_rate>0||typeof g.error_rate=="number"&&g.error_rate>0||g.request_count>0);p.push({key:`${m.platform||"unknown"}::${m.model}`,platform:m.platform||"\u2014",model:m.model,availabilityPct:y?ha(g.success_rate):null,errorRatePct:y?ha(g.error_rate):null,ttftP50Ms:typeof((e=g?.ttft)==null?void 0:e.p50_ms)=="number"?g.ttft.p50_ms:null,ttftP95Ms:typeof((o=g?.ttft)==null?void 0:o.p95_ms)=="number"?g.ttft.p95_ms:null,durationP50Ms:typeof((n=g?.duration)==null?void 0:n.p50_ms)=="number"?g.duration.p50_ms:null,durationP95Ms:typeof((r=g?.duration)==null?void 0:r.p95_ms)=="number"?g.duration.p95_ms:null,healthBand:((i=m.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((l=m.health)==null?void 0:l.score)=="number"?m.health.score:null,hasGatewayData:!0,bench:d})}for(const m of Object.values(u))m!=null&&m.model&&(c.has(m.model.toLowerCase())||p.push({key:`bench::${m.model}`,platform:m.group?m.group.replace(/^nexusmind_/,""):"local",model:m.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:m}));return p}function xl(a){const t=a.platform||"unknown";return a.group_name?`${t} \xB7 ${a.group_name}`:a.group_id?`${t} #${a.group_id}`:t}function kl(a){const t=new Set,e=new Set,o={};for(const n of a?.items||[]){const r=xl(n),i=n.model||"(todos)";t.add(r),e.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(t).sort((n,r)=>n.localeCompare(r)),models:Array.from(e).sort((n,r)=>n.localeCompare(r)),cells:o}}const wl="overview_snapshot_v1";function _l(a){const t=js(a,wl);return t!=null&&t.data?{snapshot:t.data,fetched_at:t.fetched_at}:null}function Jr(a,t){Ar(a,wl,t,t.generatedAt,"overview:snapshot")}const Oc=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],Dc=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function Ge(a){if(typeof a=="number"&&Number.isFinite(a))return a;if(typeof a=="string"&&a.trim()!==""){const t=Number(a);if(Number.isFinite(t))return t}return null}function Fa(a){const t=Ge(a);if(t===null)return"\u2014";const e=Math.abs(t),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e);return t<0?`-US$ ${o}`:`US$ ${o}`}function ia(a){const t=Ge(a);return t===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(t))}function yn(a){const t=Ge(a);if(t===null)return"\u2014";const e=Math.abs(t),o=t<0?"-":"";return e>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(e/1e6)}M`:e>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(e/1e3)}k`:ia(t)}function bn(a){const t=Ge(a);return t===null||t<0?"\u2014":t>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(t/1e3)} s`:`${Math.round(t)} ms`}function Fo(a,t=1){const e=Ge(a);return e===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t}).format(e)}%`}function Qr(a){const t=a.getUTCDate(),e=Oc[a.getUTCMonth()]??"";return`${t} de ${e}`}function qc(a){const t=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(a||"").trim());if(!t)return String(a||"");const e=Number(t[3]),o=Number(t[2])-1,n=Dc[o]??t[2];return`${e} ${n}`}function Sl(a){const t=new Date(a),e=t.getUTCFullYear(),o=String(t.getUTCMonth()+1).padStart(2,"0"),n=String(t.getUTCDate()).padStart(2,"0");return`${e}-${o}-${n}`}function Uc(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(a);if(!e)return a;const o=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3]));return Sl(o+t*864e5)}function Ea(a,t){const e=t?.http_status??null,o=String(t?.message||"").trim();return za(e,o)||o===At?At:e===403?`N\xE3o foi poss\xEDvel carregar ${a}: sem permiss\xE3o (HTTP 403).`:typeof e=="number"&&e>0?`N\xE3o foi poss\xEDvel carregar ${a}: HTTP ${e}.`:o?`N\xE3o foi poss\xEDvel carregar ${a}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${a}.`}function Hr(a,t){if(!Array.isArray(a)||a.length===0)return[];const e=new Map;for(const o of a){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>t)continue;const r=Math.max(0,Ge(o.actual_cost)??Ge(o.cost)??0),i=Math.max(0,Ge(o.total_tokens)??(Ge(o.input_tokens)??0)+(Ge(o.output_tokens)??0)),l=Math.max(0,Ge(o.requests)??0),u=e.get(n);u?(u.cost+=r,u.tokens+=i,u.requests+=l):e.set(n,{date:n,labelShort:qc(n),cost:r,tokens:i,requests:l,isPartialToday:n===t})}return Array.from(e.values()).sort((o,n)=>o.date.localeCompare(n.date))}function Xr(a,t,e=7){const o=a.filter(m=>!m.isPartialToday&&m.date<t).sort((m,d)=>m.date.localeCompare(d.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,e)),r=n.length,i=n.reduce((m,d)=>m+d.cost,0),l=n.reduce((m,d)=>m+d.tokens,0),u=n.reduce((m,d)=>m+d.requests,0),s=i/r,c=l/r,p=u/r;return{avgDailyCost:s,avgDailyTokens:c,avgDailyRequests:p,completeDaysUsed:r,hasHistory:s>0}}function Yr(a,t,e=Date.now()){if(a===null||!Number.isFinite(a))return{days:null,avgDailyCost:t,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(t===null||!Number.isFinite(t)||t<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,a)/t,n=Math.floor(o),r=Fa(t);if(n<=0)return{days:0,avgDailyCost:t,estimatedDateLabel:Qr(new Date(e)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(e+n*864e5),l=Qr(i),u=n===1?"dia":"dias";return{days:n,avgDailyCost:t,estimatedDateLabel:l,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${ia(n)} ${u} \u2014 at\xE9 ${l}.`,hasHistory:!0}}const Lc=2*60*60*1e3,jc=24*60*60*1e3;function Pa(a,t,e=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<Lc)return{pct:null,label:"",tone:"neutral"};if(a===null||t===null||!Number.isFinite(a)||!Number.isFinite(t)||t<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/jc),l=t*i;if(l<=0)return{pct:null,label:"",tone:"neutral"};const u=(a-l)/l*100,s=Math.round(u),c=`${s>0?"+":s<0?"\u2212":""}${Math.abs(s)}% contra o mesmo hor\xE1rio`;let p="neutral";return e?p=s<=0?"ok":"warn":p=s>=0?"ok":"warn",{pct:u,label:c,tone:p}}function Zr(a){var t,e,o;const n=new Map,r=(d,g)=>{const y=String(g||d).trim()||d,v=y.toLowerCase();let f=n.get(v);return f||(f={id:d,name:y,costUsd:0,requests:0,tokens:0},n.set(v,f)),f};if(Array.isArray(a.snapshotGroups)&&a.snapshotGroups.length>0)for(const d of a.snapshotGroups){const g=String(d.group_name||(d.group_id?`Grupo #${d.group_id}`:"Sem grupo")).trim(),y=r(String(d.group_id??g),g);y.costUsd+=Math.max(0,Ge(d.actual_cost)??Ge(d.cost)??0),y.requests+=Math.max(0,Ge(d.requests)??0),y.tokens+=Math.max(0,Ge(d.total_tokens)??0)}else if(Array.isArray(a.apiKeys)&&a.apiKeys.length>0&&(t=a.apiKeysUsage)!=null&&t.stats)for(const d of a.apiKeys){const g=String(((e=d.group)==null?void 0:e.name)||(d.group_id?`Grupo #${d.group_id}`:d.name||`Chave #${d.id}`)),y=r(String(d.group_id??d.id),g),v=a.apiKeysUsage.stats[String(d.id)];v&&(y.costUsd+=Math.max(0,Ge(v.total_actual_cost)??0))}if(Array.isArray(a.catalogGroups))for(const d of a.catalogGroups){const g=String(d?.name||"").trim();g&&r(String(d.id??d.provider_id??g),g)}if(Array.isArray(a.apiKeys))for(const d of a.apiKeys)(o=d.group)!=null&&o.name&&r(String(d.group_id??d.group.id??d.group.name),d.group.name);if(Array.isArray(a.availableChannels))for(const d of a.availableChannels){const g=String(d.name||d.platform||"").trim();g&&r(String(d.id??g),g)}const i=Array.from(n.values()).sort((d,g)=>g.costUsd!==d.costUsd?g.costUsd-d.costUsd:d.name.localeCompare(g.name)),l=i.reduce((d,g)=>d+g.costUsd,0),u=i.map(d=>{const g=d.costUsd<=0&&d.requests<=0,y=l>0?d.costUsd/l*100:0;return{id:d.id,name:d.name,costUsd:d.costUsd,requests:d.requests,tokens:d.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":d.requests>0?`${ia(d.requests)} ${d.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),s=new Map;if(Array.isArray(a.snapshotModels))for(const d of a.snapshotModels){const g=String(d.model||"").trim();if(!g)continue;const y=g.toLowerCase();let v=s.get(y);v||(v={id:g,name:g,costUsd:0,requests:0,tokens:0},s.set(y,v)),v.costUsd+=Math.max(0,Ge(d.actual_cost)??Ge(d.cost)??0),v.requests+=Math.max(0,Ge(d.requests)??0),v.tokens+=Math.max(0,Ge(d.total_tokens)??0)}const c=Array.from(s.values()).sort((d,g)=>g.costUsd!==d.costUsd?g.costUsd-d.costUsd:d.name.localeCompare(g.name)),p=c.reduce((d,g)=>d+g.costUsd,0),m=c.map(d=>{const g=d.costUsd<=0&&d.requests<=0,y=p>0?d.costUsd/p*100:0;return{id:d.id,name:d.name,costUsd:d.costUsd,requests:d.requests,tokens:d.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":d.requests>0?`${ia(d.requests)} ${d.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:u,models:m,totalGroupCostUsd:l,totalModelCostUsd:p}}function Bc(a,t){const e=String(a||"").toLowerCase();return e==="critical"||e==="error"?"err":e==="warning"||e==="degraded"?"warn":e==="healthy"||e==="ok"?"ok":typeof t=="number"?t<95?"err":t<99?"warn":"ok":"ok"}function Nl(a){return a==="err"?"Cr\xEDtico":a==="warn"?"Inst\xE1vel":"Est\xE1vel"}function Rc(a,t,e,o){const n=a.toLowerCase();if(Array.isArray(t)&&t.length>0){for(const i of t){if(i.ignored)continue;const l=(i.details||[]).find(u=>u.platform&&u.platform.toLowerCase()===n);if(l){const u=l.status_code?`HTTP ${l.status_code}`:"",s=i.category||"erro upstream";return u?`${s} (${u})`:s}}const r=t.find(i=>!i.ignored);if(r&&e!==null&&e>0)return`${r.category} (${Fo(ha(r.rate),1)})`}return e!==null&&e>=1?`Taxa de erro elevada (${Fo(e,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${bn(o)})`:null}function Cl(a){var t,e,o,n,r,i,l,u,s,c,p,m,d,g,y,v,f,b;if(!a)return[];const S=((e=(t=a.errors)==null?void 0:t.data)==null?void 0:e.items)||[],h=((n=(o=a.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],N=((i=(r=a.models)==null?void 0:r.data)==null?void 0:i.items)||[],x=new Map,M={ok:0,warn:1,err:2},k=(A,T,w,E,D,z,I,F)=>{const _=T.toLowerCase(),U=Math.max(1,E||1),q=ha(D),X=ha(z),C=Bc(F,q);let L=x.get(_);L||(L={id:A,name:T,platform:w,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:C},x.set(_,L)),L.weightSum+=U,q!==null&&(L.successWeighted+=q*U),X!==null&&(L.errorWeighted+=X*U),typeof I=="number"&&Number.isFinite(I)&&L.ttftValues.push(I),M[C]>M[L.worstTone]&&(L.worstTone=C)};if(h.length>0)for(const A of h){const T=A.group_name||A.platform||"Grupo";k(String(A.group_id??A.platform??T),T,A.platform||T,((l=A.metrics)==null?void 0:l.request_count)||0,(u=A.metrics)==null?void 0:u.success_rate,(s=A.metrics)==null?void 0:s.error_rate,(p=(c=A.metrics)==null?void 0:c.ttft)==null?void 0:p.p50_ms,(m=A.health)==null?void 0:m.overall)}else if(N.length>0)for(const A of N){const T=A.platform||"Gateway";k(T,T,T,((d=A.metrics)==null?void 0:d.request_count)||0,(g=A.metrics)==null?void 0:g.success_rate,(y=A.metrics)==null?void 0:y.error_rate,(f=(v=A.metrics)==null?void 0:v.ttft)==null?void 0:f.p50_ms,(b=A.health)==null?void 0:b.overall)}return Array.from(x.values()).map(A=>{const T=A.weightSum>0?A.successWeighted/A.weightSum:null,w=A.weightSum>0?A.errorWeighted/A.weightSum:null,E=A.ttftValues.length>0?A.ttftValues.reduce((z,I)=>z+I,0)/A.ttftValues.length:null,D=A.worstTone!=="ok"?Rc(A.platform,S,w,E):null;return{id:A.id,name:A.name,tone:A.worstTone,statusLabel:Nl(A.worstTone),availabilityPct:T,ttftP50Ms:E,errorRatePct:w,cause:D}}).sort((A,T)=>M[T.tone]!==M[A.tone]?M[T.tone]-M[A.tone]:A.name.localeCompare(T.name))}function ei(a){if(!a||typeof a!="object")return a;const t=a.host;return!t||typeof t.request!="function"?a:{...a,host:{...t,request:e=>t.request(e)}}}function bt(a,t){const e=t instanceof Error?t.message:String(t||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:a,error:{http_status:null,message:e}}}function ti(a,t){return{status:a.status,data:a.data?t(a.data):null,fetched_at:a.fetched_at,source:a.source,route:a.route,error:a.error}}function Kc(a){return a.map(t=>{const e=t.availabilityPct,o=e===null?"ok":e<95?"err":e<99?"warn":"ok",n=e!==null?Math.max(0,Math.round((100-e)*10)/10):null;return{id:t.id,name:t.label,tone:o,statusLabel:Nl(o),availabilityPct:e,ttftP50Ms:t.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${Fo(n,1)}`:null}})}async function Wc(a,t,e,o,n,r){var i,l,u,s;const c=Ft(a,{mcpUrl:t.mcpUrl,getToken:()=>r,storage:t.storage,now:()=>e,userAgent:"BuzzDesktop/3.0"}),p=Cr(),[m,d,g,y,v,f,b]=await Promise.all([c.getProfile().catch(j=>bt("mcp:user_get_profile",j)),c.getDashboard().catch(j=>bt("mcp:user_get_dashboard",j)),c.fetchDailyUsageCurve({start_date:n,end_date:o,timezone:p,todayDateKey:o}).catch(j=>bt("mcp:user_get_usage_stats",j)),c.listGroups().catch(j=>bt("mcp:user_list_groups",j)),c.listApiKeys({page:1,page_size:100}).catch(j=>bt("mcp:user_list_api_keys",j)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,timezone:p,maxPages:t.usageMaxPages??5,pageSize:100}).catch(j=>bt("mcp:user_list_usage",j)),Vs(a,{now:()=>e}).catch(j=>bt("local:router-telemetry",j))]),S=Ge((i=m.data)==null?void 0:i.balance),h=S!==null&&m.data?ti(m,j=>{var te;return{balanceUsd:S,username:j.username??null,email:j.email??null,activeApiKeys:Ge(((te=d.data)==null?void 0:te.active_api_keys)??j.active_api_keys)}}):m.status==="error"?{status:"error",data:null,fetched_at:m.fetched_at,source:m.source,route:m.route,error:m.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:m.fetched_at,source:m.source,route:"mcp:user_get_profile"},N=Hr((l=g.data)==null?void 0:l.trend,o),x=Xr(N,o,7),M=Yr(((u=h.data)==null?void 0:u.balanceUsd)??null,x.avgDailyCost,e),k=g.status==="error"&&N.length===0?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:N.length===0&&g.status==="live"?"empty":g.status,data:{points:N,average7d:x,runway:M},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error},A=N.find(j=>j.isPartialToday)??null,T=d.status==="error"&&!A?{status:"error",data:null,fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error}:(()=>{const j=d.data,te=Ge(j?.today_actual_cost)??Ge(j?.today_cost)??(A?A.cost:null),se=Ge(j?.today_tokens)??(A?A.tokens:null),ie=Ge(j?.today_requests)??(A?A.requests:null),pe=Ge(j?.average_duration_ms);return{status:d.status==="error"?"stale":d.status,data:{costUsd:te,tokens:se,requests:ie,ttftMs:pe,costDelta:Pa(te,x.avgDailyCost,!0,e),tokensDelta:Pa(se,x.avgDailyTokens,!0,e),requestsDelta:Pa(ie,x.avgDailyRequests,!0,e)},fetched_at:d.fetched_at??k.fetched_at,source:d.source,route:d.route,error:d.error}})(),w=ra(t.catalogSnapshot??Or()),E={},D=[];for(const j of w)typeof j.id=="number"&&j.name&&(E[j.id]=j.name);for(const j of Array.isArray(y.data)?y.data:[])j&&typeof j.id=="number"&&j.name&&!E[j.id]&&(E[j.id]=String(j.name)),j&&(j.name||j.platform)&&D.push({name:String(j.name||j.platform),description:String(j.description||""),platforms:[]});const z=Array.isArray((s=v.data)==null?void 0:s.items)?v.data.items:[],I=f.data,F=(I?.byGroup||[]).map(j=>({group_id:j.group_id??0,group_name:j.group_id&&E[j.group_id]||j.group_name,requests:j.requests,total_tokens:j.total_tokens,cost:j.cost,actual_cost:j.actual_cost})),_=I?.byModel||[],U={...Zr({snapshotGroups:F,snapshotModels:_,apiKeys:z,availableChannels:D,catalogGroups:w}),sampleNotice:I?.notice??null},q=U.groups.length>0||U.models.length>0,X=f.status==="error"&&!q?{status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error}:{status:q?f.status==="error"?"stale":f.status:"empty",data:U,fetched_at:f.fetched_at??y.fetched_at,source:f.source!=="none"?f.source:y.source,route:"mcp:user_list_usage",error:f.error},C=Array.isArray(b.data)?b.data:[],L=Kc(C),J={status:L.length>0?"live":"empty",data:L,fetched_at:b.fetched_at,source:L.length>0?"mcp":"none",route:"local:router-telemetry"};let ne;if(f.status==="error"&&!I)ne={status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error};else{const j=I?.byAgent??wo([]),te=j.totals.attributed_requests>0;ne={status:te?f.status==="stale"?"stale":"live":"empty",data:{report:j,hasAttributedAgents:te,sampleNotice:I?.notice??null},fetched_at:f.fetched_at,source:f.source,route:"mcp:user_list_usage",error:f.error}}const V={generatedAt:new Date(e).toISOString(),todayDateKey:o,balance:h,trend:k,today:T,money:X,health:J,agents:ne};return Jr(t.storage,V),V}async function Ml(a,t){var e,o,n,r,i,l,u,s,c,p,m,d,g,y;const v=t.nowMs??Date.now(),f=Sl(v),b=Uc(f,-29),S=String(t.token||"").trim();if(!t.client&&$t(S,t.preferMcp))return Wc(a,t,v,f,b,S);const h=t.client??ca(a,{getToken:()=>S,baseUrl:t.baseUrl,storage:t.storage,now:()=>new Date(v),userAgent:"BuzzDesktop/3.0"}),N=ei(a),x=t.channelMonitorFetcher??Wr,[M,k,A,T,w,E,D,z]=await Promise.all([h.getUserProfile().catch(G=>bt("/user/profile",G)),h.getWalletBalance().catch(G=>bt("/wallet/balance",G)),h.getDashboardStats().catch(G=>bt("/usage/dashboard/stats",G)),h.getDashboardSnapshotV2({start_date:b,end_date:f,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(G=>bt("/usage/dashboard/snapshot-v2",G)),h.listApiKeys({page:1,page_size:100}).catch(G=>bt("/keys",G)),h.listAvailableChannels().catch(G=>bt("/groups/available",G)),h.listUsage({start_date:b,end_date:f,page:1,page_size:200}).catch(G=>bt("/usage",G)),x(N,S,{range:"24h"},"platform_group_model").catch(G=>({__error:G}))]);let I=null;(T.status==="error"||!T.data||!Array.isArray(T.data.trend))&&(I=await h.getDashboardTrend({start_date:b,end_date:f,granularity:"day"}).catch(()=>null));const F=Array.isArray((e=w.data)==null?void 0:e.items)?w.data.items:[];let _=null;if((!((o=T.data)!=null&&o.groups)||T.data.groups.length===0)&&F.length>0){const G=F.map(ae=>ae.id).filter(ae=>typeof ae=="number"&&ae>0).slice(0,100);if(G.length>0){const ae=await h.getApiKeysUsage(G).catch(()=>null);ae!=null&&ae.data&&(_=ae.data)}}let U;const q=Ge((n=M.data)==null?void 0:n.balance),X=Ge((r=k.data)==null?void 0:r.balance_usd);q!==null&&M.data?U=ti(M,G=>({balanceUsd:q,username:G.username??null,email:G.email??null,activeApiKeys:Ge(G.active_api_keys)})):X!==null&&k.data?U=ti(k,()=>{var G,ae,de;return{balanceUsd:X,username:((G=M.data)==null?void 0:G.username)??null,email:((ae=M.data)==null?void 0:ae.email)??null,activeApiKeys:Ge((de=M.data)==null?void 0:de.active_api_keys)}}):M.status==="error"?U={status:"error",data:null,fetched_at:M.fetched_at,source:M.source,route:M.route,error:M.error}:k.status==="error"?U={status:"error",data:null,fetched_at:k.fetched_at,source:k.source,route:k.route,error:k.error}:U={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:M.fetched_at??k.fetched_at,source:M.source,route:"/user/profile"};const C=(i=T.data)!=null&&i.trend&&T.data.trend.length>0?T.data.trend:((l=I?.data)==null?void 0:l.trend)??null,L=(u=T.data)!=null&&u.trend&&T.data.trend.length>0?T:I??T;Array.isArray(C)&&C.length>0&&Mr(t.storage,C,{},L.fetched_at||new Date(v).toISOString(),L.route);const J=Hr(C,f),ne=Xr(J,f,7),V=Yr(((s=U.data)==null?void 0:s.balanceUsd)??null,ne.avgDailyCost,v),j=L.status==="error"&&J.length===0?{status:"error",data:null,fetched_at:L.fetched_at,source:L.source,route:L.route,error:L.error}:{status:J.length===0&&L.status==="live"?"empty":L.status,data:{points:J,average7d:ne,runway:V},fetched_at:L.fetched_at,source:L.source,route:L.route,error:L.error},te=J.find(G=>G.isPartialToday)??null,se=A.status==="error"&&!te?{status:"error",data:null,fetched_at:A.fetched_at,source:A.source,route:A.route,error:A.error}:(()=>{var G,ae,de,ye;const be=A.data,he=Ge(be?.today_actual_cost)??Ge(be?.today_cost)??(te?te.cost:null),Ne=Ge(be?.today_tokens)??(te?te.tokens:null),De=Ge(be?.today_requests)??(te?te.requests:null),W=(z&&!z.__error?Ge((ye=(de=(ae=(G=z.snapshot)==null?void 0:G.data)==null?void 0:ae.metrics)==null?void 0:de.ttft)==null?void 0:ye.p50_ms):null)??Ge(be?.average_duration_ms);return{status:A.status==="error"?"stale":A.status,data:{costUsd:he,tokens:Ne,requests:De,ttftMs:W,costDelta:Pa(he,ne.avgDailyCost,!0,v),tokensDelta:Pa(Ne,ne.avgDailyTokens,!0,v),requestsDelta:Pa(De,ne.avgDailyRequests,!0,v)},fetched_at:A.fetched_at??j.fetched_at,source:A.source,route:A.route,error:A.error}})(),ie=Zr({snapshotGroups:(c=T.data)==null?void 0:c.groups,snapshotModels:(p=T.data)==null?void 0:p.models,apiKeys:F,apiKeysUsage:_,availableChannels:E.data??void 0}),pe=ie.groups.length>0||ie.models.length>0,fe=T.status==="error"&&!pe?{status:"error",data:null,fetched_at:T.fetched_at,source:T.source,route:T.route,error:T.error}:{status:pe?T.status:"empty",data:ie,fetched_at:T.fetched_at??w.fetched_at,source:T.source,route:T.route,error:T.error};let R;if(z&&z.__error)R=bt("/channel-monitor-v2/matrix",z.__error);else{const G=z,ae=Cl(G),de=((m=G.matrix)==null?void 0:m.status)!=="empty"?G.matrix:G.models,ye=((d=G.matrix)==null?void 0:d.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";ae.length===0&&de?.status==="error"?R={status:"error",data:null,fetched_at:de.fetched_at,source:"none",route:ye,error:{http_status:de.http_status??null,message:de.error||"Falha ao carregar sa\xFAde dos grupos"}}:R={status:ae.length===0?"empty":de?.status==="stale"?"stale":"live",data:ae,fetched_at:de?.fetched_at??((g=G.snapshot)==null?void 0:g.fetched_at)??null,source:de?.status==="stale"?"cache":"channel-monitor-v2",route:ye,error:de!=null&&de.error?{http_status:de.http_status??null,message:de.error}:void 0}}let P;if(D.status==="error"&&!D.data)P={status:"error",data:null,fetched_at:D.fetched_at,source:D.source,route:D.route,error:D.error};else{const G=Array.isArray((y=D.data)==null?void 0:y.items)?D.data.items:[],ae=wo(G),de=ae.totals.attributed_requests>0;P={status:de?D.status==="stale"?"stale":"live":"empty",data:{report:ae,hasAttributedAgents:de},fetched_at:D.fetched_at,source:D.source,route:D.route,error:D.error}}const H={generatedAt:new Date(v).toISOString(),todayDateKey:f,balance:U,trend:j,today:se,money:fe,health:R,agents:P};return Jr(t.storage,H),H}const ai={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},Al="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",Gc=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],Vc=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],Jc="nexusmind_model_ranking",Tl="nexusmind_routing_policy";function Oa(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Tl);if(!e)return{...ai};const o=JSON.parse(e);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...ai}}}function Qc(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,Tl,JSON.stringify(a))}catch{}}function zl(a){return typeof a=="string"?a:a instanceof Uint8Array?new TextDecoder("utf-8").decode(a):a instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(a)):ArrayBuffer.isView(a)?new TextDecoder("utf-8").decode(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)):String(a??"")}function xn(a){const t=String(a||"").trim();if(!t)return"";const e=t.split("/").filter(n=>n.length>0);if(e.length<=1)return t;const o=[];for(const n of e){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function it(a){const t=xn(a).toLowerCase();if(!t)return"";const e=t.split("/").filter(Boolean);return e.length<=1?t:e[0]==="tier"||e[0]==="vip"||e[0]==="group"?e.join("/"):e[e.length-1]||t}function oi(a,t){const e=it(a);if(!e)return"";const o=String(t||"").trim().toLowerCase();return o?`${o}::${e}`:e}function Tt(a,t){const e=String(a||"").toLowerCase(),o=Object.values(t),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(e.includes("grok")){const r=t.nexusmind_grok||n("grok");if(r)return r}if(e.includes("/")||e.includes(":free")){const r=t.nexusmind_openai||n("openai");if(r)return r}if(e.includes("antigravity")||e.includes("thinking")||e.includes("-high")||e.includes("-medium")||e.includes("-low")){const r=t.nexusmind_antigravity||n("antigravity");if(r)return r}if(e.includes("gemini")){const r=t.nexusmind_gemini||n("gemini")||t.nexusmind_antigravity||n("antigravity");if(r)return r}if(e.includes("claude")){const r=t.nexusmind_anthropic||n("anthropic");if(r)return r}return t.nexusmind_openai?t.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function ya(a){var t,e,o,n;try{const i=_l(),l=(o=(e=(t=i?.snapshot)==null?void 0:t.money)==null?void 0:e.data)==null?void 0:o.models;if(Array.isArray(l)&&l.length>0){const u={};let s=0;for(const c of l){const p=String(c?.id||c?.name||"").trim(),m=Number(c?.requests||0),d=Number(c?.costUsd||0);if(!p||m<=0)continue;s+=m;const g=u[p];if(g){const y=g.calls+m,v=g.totalCostUsd+d;g.calls=y,g.totalCostUsd=Number(v.toFixed(4)),g.avgCostUsd=y>0?Number((v/y).toFixed(6)):0}else u[p]={calls:m,avgDurationMs:null,avgFirstTokenMs:null,totalCostUsd:Number(d.toFixed(4)),avgCostUsd:m>0?Number((d/m).toFixed(6)):0,cacheHitPct:null,lastSeenAt:i?.fetched_at||null}}if(s>0)return{sampleSize:s,byModel:u,source:"overview_30d"}}}catch{}const r=a?.host;if(typeof r?.readFile!="function")return{sampleSize:0,byModel:{}};for(const i of Gc)try{const l=await r.readFile(i);if(!l)continue;const u=JSON.parse(zl(l));if(u&&typeof u.byModel=="object"&&u.sampleSize>0)return{sampleSize:Number(u.sampleSize||0),byModel:u.byModel,source:"summary"}}catch{}for(const i of Vc)try{const l=await r.readFile(i);if(!l||(typeof l=="string"?l.length:l?.byteLength??0)>12e6)continue;const u=JSON.parse(zl(l)),s=Array.isArray((n=u?.data)==null?void 0:n.items)?u.data.items:Array.isArray(u?.items)?u.items:Array.isArray(u)?u:[];if(s.length===0)continue;const c=new Map;for(const m of s){const d=String(m?.model||"").trim();if(!d)continue;let g=c.get(d);g||(g={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},c.set(d,g)),g.calls+=1;const y=Number(m?.actual_cost??m?.total_cost??0);Number.isFinite(y)&&y>=0&&(g.cost+=y);const v=Number(m?.duration_ms);Number.isFinite(v)&&v>0&&v<6e5&&(g.durSum+=v,g.durN+=1);const f=Number(m?.first_token_ms);Number.isFinite(f)&&f>0&&f<12e4&&(g.ttftSum+=f,g.ttftN+=1);const b=Number(m?.input_tokens??0),S=Number(m?.cache_read_tokens??0);Number.isFinite(b)&&b>0&&(g.inputTok+=b),Number.isFinite(S)&&S>0&&(g.cacheReadTok+=S),typeof m?.created_at=="string"&&(!g.lastSeen||m.created_at>g.lastSeen)&&(g.lastSeen=m.created_at)}const p={};for(const[m,d]of c.entries()){const g=d.inputTok+d.cacheReadTok;p[m]={calls:d.calls,avgDurationMs:d.durN>0?Math.round(d.durSum/d.durN):null,avgFirstTokenMs:d.ttftN>0?Math.round(d.ttftSum/d.ttftN):null,totalCostUsd:Number(d.cost.toFixed(4)),avgCostUsd:d.calls>0?Number((d.cost/d.calls).toFixed(6)):0,cacheHitPct:g>0?Number((d.cacheReadTok/g*100).toFixed(1)):null,lastSeenAt:d.lastSeen}}return{sampleSize:s.length,byModel:p}}catch{}return{sampleSize:0,byModel:{}}}function Hc(a,t,e,o,n){const r=t==="geral"?"tier2_balanced":t,{capability:i,tierMatch:l}=an(a,r),u=e?.calls??0,s=u>0?Math.min(100,Math.round(Math.log10(u+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):e!=null&&e.avgFirstTokenMs&&e.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-e.avgFirstTokenMs/1e3*8))):e!=null&&e.avgDurationMs&&e.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-e.avgDurationMs/1e3*1.4))));const p=e?.avgCostUsd??0,m=p<=0?100:Math.max(10,Math.round(100-Math.min(90,p*1800)));let d;n.strategy==="speed"||t==="tier1_fast"||t==="decision"?d=c*.4+l*.3+s*.15+i*.15:n.strategy==="quality"||t==="tier3_frontier"||t==="reasoning"?d=i*.48+l*.32+s*.1+c*.1:n.strategy==="cost"?d=m*.4+l*.25+s*.2+i*.15:d=i*.32+l*.28+s*.22+c*.18,e!=null&&e.cacheHitPct&&e.cacheHitPct>=50&&(d+=Math.min(5,(e.cacheHitPct-40)/12));const g=Wt(a);return n.forceFree?d+=g?18:-25:g&&(d-=20),o?.status==="ok"?d+=8:o?.status==="error"&&(d-=60),{score:Number(Math.max(0,Math.min(100,d)).toFixed(1)),capabilityScore:i,tierMatchScore:l,adoptionScore:s,speedScore:c}}const Xc=["group/frontier","group/reasoning","group/code","group/fast"],Yc={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function Zc(a){const{modelId:t,targetTier:e,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:l}=a,u=t.toLowerCase(),s=l,c=[];if(s&&typeof s=="object")for(const p of Xc){const m=s[p];Array.isArray(m)&&m.some(d=>String(d?.model||"").trim().toLowerCase()===u)&&c.push(p)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const p=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${p}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const p=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${p}`}}if(r.online===!1){const p=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${p}`}}if(s&&typeof s=="object"){const p=Yc[e];if(p?c.includes(p):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const m=c.map(d=>d.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${m})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function ba(a){var t,e,o,n;const r=a.tier||"geral",i={...ai,...a.policy||{},forceFree:((t=a.policy)==null?void 0:t.forceFree)??a.avoidFree===!1,autoAssignBlocked:Array.isArray((e=a.policy)==null?void 0:e.autoAssignBlocked)?a.policy.autoAssignBlocked:[],tierPins:(o=a.policy)!=null&&o.tierPins?{...a.policy.tierPins}:{}},l=new Set(a.disabledModels||[]),u=new Set((a.disabledModels||[]).map(z=>it(z)).filter(Boolean)),s=new Set(i.autoAssignBlocked.map(z=>z.toLowerCase())),c=new Set(i.autoAssignBlocked.map(z=>it(z)).filter(Boolean)),p=a.liveProbes||{},m=a.qualityBench||{},d=a.quarantines||{},g=(z,I)=>{if(!z)return{...I};const F=!!(z.quarantined||I.quarantined||z.quarantineReason||I.quarantineReason),_=z.quarantineReason||I.quarantineReason,U=z.policyState==="blocked"||I.policyState==="blocked"?"blocked":z.policyState==="vip"||I.policyState==="vip"?"vip":z.policyState||I.policyState,q=F?!1:z.online===!0||I.online===!0?!0:z.online??I.online,X=F?!1:z.evalApproved===!0||I.evalApproved===!0?!0:z.evalApproved??I.evalApproved,C=z.toolCallOk===!0||I.toolCallOk===!0?!0:z.toolCallOk===!1||I.toolCallOk===!1?!1:z.toolCallOk??I.toolCallOk,L=typeof z.evalScore=="number"&&typeof I.evalScore=="number"?Math.max(z.evalScore,I.evalScore):z.evalScore??I.evalScore,J=typeof z.qualityScore=="number"&&typeof I.qualityScore=="number"?Math.max(z.qualityScore,I.qualityScore):z.qualityScore??I.qualityScore,ne=typeof z.latencyMs=="number"&&typeof I.latencyMs=="number"?Math.min(z.latencyMs,I.latencyMs):z.latencyMs??I.latencyMs,V=Math.max(Number(z.calls||0),Number(I.calls||0)),j=typeof z.avgCostUsd=="number"&&z.avgCostUsd>0?z.avgCostUsd:I.avgCostUsd;return{...z,...I,model:z.model||I.model,provider:z.provider||I.provider,online:q,evalApproved:X,evalScore:L,qualityScore:J,toolCallOk:C,latencyMs:ne,calls:V,avgCostUsd:j,policyState:U,quarantined:F,quarantineReason:_,tierScores:{...z.tierScores||{},...I.tierScores||{}}}},y=new Map,v=new Map,f=new Map,b=(z,I)=>{if(!z||ft(z))return;const F=it(z);if(!F)return;const _=oi(z,I?.id),U=f.get(_);if(U){U.aliases.add(z),U.aliases.add(xn(z));return}const q=new Set([z,xn(z)]);f.set(_,{id:z,canonicalKey:_,slug:F,aliases:q,group:I})};for(const z of a.controlPlaneModels||[]){const I=String(z?.model||"").trim();if(!I||ft(I))continue;const F=z.provider&&a.groups[z.provider]||Tt(I,a.groups),_=oi(I,F?.id),U=it(I);y.set(_,g(y.get(_),z)),U&&v.set(U,g(v.get(U),z)),b(I,F)}if(a.catalogSnapshot){const z=ra(a.catalogSnapshot);for(const I of z){const F=Io([I])[0],_=a.groups[I.provider_id]||{id:I.provider_id,platformKey:F?.platformKey||I.platform||"openai",groupName:F?.groupName||I.name,displayName:F?.displayName||I.name,defaultKey:F?.defaultKey||"",defaultModel:((n=I.models[0])==null?void 0:n.id)||"",defaultCtx:F?.defaultCtx||128e3,defaultOut:F?.defaultOut||8192};for(const U of Ya(I.provider_id,a.catalogSnapshot)){const q=String(U?.id||"").trim();b(q,_)}}}for(const z of a.catalogModels||[]){const I=String(z?.id||"").trim();if(!I||ft(I))continue;const F=z.primaryGroup&&a.groups[z.primaryGroup]||Array.isArray(z.groups)&&z.groups[0]&&a.groups[z.groups[0]]||Tt(I,a.groups);b(I,F)}for(const z of Object.keys(a.usageByModel||{}))ft(z)||b(z,Tt(z,a.groups));for(const z of Object.values(a.groups))z.defaultModel&&!ft(z.defaultModel)&&b(z.defaultModel,z);const S=new Map;for(const[z,I]of Object.entries(a.usageByModel||{})){if(!I)continue;const F=it(z);if(!F)continue;const _=S.get(F);if(!_)S.set(F,{...I});else{const U=(_.calls||0)+(I.calls||0),q=Number(((_.totalCostUsd||0)+(I.totalCostUsd||0)).toFixed(4));S.set(F,{calls:U,avgDurationMs:_.avgDurationMs??I.avgDurationMs??null,avgFirstTokenMs:_.avgFirstTokenMs??I.avgFirstTokenMs??null,totalCostUsd:q,avgCostUsd:U>0?Number((q/U).toFixed(6)):_.avgCostUsd||I.avgCostUsd||0,cacheHitPct:_.cacheHitPct??I.cacheHitPct??null,lastSeenAt:_.lastSeenAt&&I.lastSeenAt?_.lastSeenAt>I.lastSeenAt?_.lastSeenAt:I.lastSeenAt:_.lastSeenAt??I.lastSeenAt??null})}}const h=new Map;for(const[z,I]of Object.entries(p)){if(!I)continue;const F=it(z);if(!F)continue;const _=h.get(F);(!_||I.status==="testing"||_.status!=="ok")&&h.set(F,I)}const N=new Map;for(const[z,I]of Object.entries(m)){if(!I)continue;const F=it(z);F&&(N.has(F)||N.set(F,I))}const x=new Map;for(const[z,I]of Object.entries(d)){if(!I)continue;const F=it(z);F&&(x.has(F)||x.set(F,I))}const M=z=>{var I,F;const _=i.tierPins[z],U=_?it(_):"",q=[];for(const C of f.values()){const L=((I=a.usageByModel)==null?void 0:I[C.id])??S.get(C.slug),J=p[C.id]??h.get(C.slug),ne=m[C.id]??N.get(C.slug),V=y.get(C.canonicalKey)??v.get(C.slug),j=d[C.id]??x.get(C.slug),te=l.has(C.id)||u.has(C.slug),se=ft(C.id);if(se)continue;const ie=V?.policyState==="blocked",pe=s.has(C.id.toLowerCase())||c.has(C.slug),fe=a.vipPolicy?Ra(C.id,C.group.id,a.vipPolicy,a.disabledModels):te||ie||pe?"blocked":V?.policyState==="vip"?"vip":"auto",R=se||ie||pe||fe!=="auto",P=!!(V!=null&&V.quarantined)||!!(V!=null&&V.quarantineReason),H=!!j||P,G=V?.quarantineReason||j?.reason,ae=Zc({modelId:C.id,targetTier:z,isDisabled:te,accessMode:fe,cpRow:V,qEntry:j,controlPlaneTierLadders:a.controlPlaneTierLadders}),de=Wt(C.id),ye=L?.avgCostUsd??V?.avgCostUsd??0,be=i.maxCostPerReqUsd!==null&&ye>0&&ye>i.maxCostPerReqUsd,he=i.forceFree?!de:!1,Ne=J?.status==="ok"?!0:J?.status==="error"?!1:typeof V?.online=="boolean"?V.online:ne?ne.online:null,De=typeof V?.toolCallOk=="boolean"?V.toolCallOk:ne?ne.toolCallOk:null,W=!te&&!R&&!H&&Ne!==!1&&De!==!1&&!be&&!he,me=Hc(C.id,z,L,J,i);let ze=me.score;if(V&&typeof V.evalScore=="number"){const Ze=(F=V.tierScores)==null?void 0:F[z];ze=Number(Math.max(0,Math.min(100,typeof Ze=="number"?Ze:V.evalScore)).toFixed(1))}else ne&&(ze=ne.online?Number(Math.max(0,Math.min(100,me.score*.55+ne.qualityScore*.45+(ne.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((me.score-50).toFixed(1))));H&&(ze=Math.max(0,Number((ze-45).toFixed(1)))),fe==="blocked"&&(ze=0),q.push({rank:0,model:C.id,canonicalKey:C.canonicalKey,group:C.group.id,platform:C.group.platformKey,isFree:de,isDisabled:te,autoAssignBlocked:R,accessMode:fe,quarantined:H,quarantineReason:G,inLadder:ae.inLadder,ladderTiers:ae.ladderTiers,ladderExclusionReason:ae.ladderExclusionReason,qualityScore:typeof V?.qualityScore=="number"?V.qualityScore:ne?ne.qualityScore:null,toolCallOk:De,eligibleForAuto:W,score:te?-1:ze,capabilityScore:me.capabilityScore,tierMatchScore:me.tierMatchScore,adoptionScore:me.adoptionScore,speedScore:me.speedScore,online:Ne,probeStatus:J?.status??null,pingLatencyMs:typeof J?.latency=="number"?J.latency:V?.latencyMs??ne?.latencyMs??null,pingError:J?.errorMsg||(ne!=null&&ne.online||ne==null?void 0:ne.errorMsg),calls:L?.calls??V?.calls??0,avgDurationMs:L?.avgDurationMs??null,avgFirstTokenMs:L?.avgFirstTokenMs??null,cacheHitPct:L?.cacheHitPct??null,avgCostUsd:ye,totalCostUsd:L?.totalCostUsd??0})}const X=C=>C.isDisabled?6:C.accessMode==="blocked"?5:U&&it(C.model)===U&&!C.autoAssignBlocked&&C.online!==!1&&!C.quarantined?0:C.eligibleForAuto?1:C.accessMode==="vip"&&!C.quarantined&&C.online!==!1?2:!C.quarantined&&C.online!==!1?3:4;return q.sort((C,L)=>{const J=X(C),ne=X(L);if(J!==ne)return J-ne;const V=C.toolCallOk===!0,j=L.toolCallOk===!0;return V!==j?V?-1:1:L.score!==C.score?L.score-C.score:L.calls!==C.calls?L.calls-C.calls:(C.pingLatencyMs??999999)-(L.pingLatencyMs??999999)}),q.forEach((C,L)=>{C.rank=L+1}),q},k=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],A={};let T=[];for(const z of k){const I=M(z);z===r&&(T=I);const F=i.tierPins[z],_=F?it(F):"",U=_?I.find(X=>it(X.model)===_&&!X.isDisabled&&!X.autoAssignBlocked&&!X.quarantined&&X.online!==!1):void 0,q=U||I.find(X=>X.eligibleForAuto)||I.find(X=>!X.isDisabled&&!X.autoAssignBlocked&&!X.quarantined&&X.online!==!1)||null;A[z]=q?{model:q.model,group:q.group,platform:q.platform,score:q.score,pingLatencyMs:q.pingLatencyMs,calls:q.calls,online:q.online,avgCostUsd:q.avgCostUsd,cacheHitPct:q.cacheHitPct,pinned:!!U}:null}const w=a.usageSampleSize>0,E=Object.values(p).some(z=>z.status==="ok"||z.status==="error"),D=w&&E?"gateway_usage+live_probe":w?"gateway_usage":E?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:D,usageSampleSize:a.usageSampleSize,tier:r,policy:i,bestByTier:A,models:T}}async function ni(a,t){var e,o;const n=JSON.stringify({...t,models:t.models.slice(0,80)},null,2);try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Jc,n)}catch{}const r=a?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(Al,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),l=`import base64, os; p=${JSON.stringify(Al)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[l]})).exited,!0}catch{}return!1}const ep=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let Il=!1;function eo(a,t){if(!(!a||typeof a!="object"&&typeof a!="function"))try{return a[t]}catch{return}}function to(a){var t,e;const o={foundNames:[]};if(!a||typeof a!="object")return o;const n=[];try{const l=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("icons"):null;l&&typeof l=="object"&&n.push(l)}catch{}try{const l=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("ui"):null;if(l&&typeof l=="object"){n.push(l);const u=eo(l,"icons");u&&typeof u=="object"&&n.push(u)}}catch{}const r=eo(a,"ui");if(r&&typeof r=="object"){n.push(r);const l=eo(r,"icons");l&&typeof l=="object"&&n.push(l)}const i=eo(a,"icons");i&&typeof i=="object"&&n.push(i),!r&&!eo(a,"reflect")&&!i&&n.push(a);for(const{brand:l,keys:u}of ep)for(const s of n){let c=!1;for(const p of u){const m=eo(s,p);if(typeof m=="function"){o[l]=m,o.foundNames.includes(p)||o.foundNames.push(p),c=!0;break}}if(c)break}if(!Il&&n.length>0){Il=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function Da(a){const t=String(a.model||"").trim().toLowerCase(),e=String(a.platform||"").trim().toLowerCase(),o=String(a.groupId||"").trim().toLowerCase(),n=String(a.groupLabel||"").trim().toLowerCase();if(t){if(t.includes("claude")||t.startsWith("anthropic/"))return"claude";if(t.startsWith("gpt-")||t.includes("/gpt-")||/^o[134]($|[-_])/.test(t)||t.includes("codex")||t.startsWith("openai/")||t.includes("chatgpt"))return"openai";if(t.includes("gemma"))return"google";if(t.includes("gemini")||t.includes("imagen"))return"gemini";if(t.startsWith("google/"))return"google";if(t.includes("antigravity"))return"antigravity";if(t.includes("grok")||t.startsWith("xai/")||t.startsWith("x-ai/"))return"grok";if(t.includes("nemotron")||t.startsWith("nvidia/")||t.includes("nvidia-"))return"nvidia";if(t.includes("deepseek"))return"deepseek";if(t.includes("glm")||t.includes("zhipu")||t.startsWith("zai/")||t.startsWith("z-ai/"))return"glm";if(t.includes("kimi")||t.includes("moonshot"))return"kimi";if(t.includes("qwen")||t.includes("qwq"))return"qwen";if(t.includes("minimax"))return"minimax";if(t.includes("mistral")||t.includes("mixtral")||t.includes("codestral")||t.includes("magistral")||t.includes("pixtral"))return"mistral";if(t.includes("llama")||t.startsWith("meta-llama/")||t.startsWith("meta/"))return"llama"}const r=`${e} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const Vt=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),tp=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),zt="#",ap="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",op="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",ri={claude:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:ap,width:32,height:32})),openai:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${zt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),a("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${zt}2D2D2D`,stroke:`${zt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),a("path",{fill:`${zt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),a("polygon",{fill:`${zt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),a("path",{fill:`${zt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:op,width:48,height:48})),goose:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("rect",{width:800,height:800,rx:120,fill:`${zt}09090b`}),a("path",{fill:`${zt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),a("path",{fill:`${zt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${zt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),a("path",{fill:`${zt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),a("path",{fill:`${zt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),a("path",{fill:`${zt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function np(a,t,e,o){const n=t!=="unknown"?tp[t]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return a("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${e}px`,height:`${e}px`,fontSize:`${Math.max(10,Math.round(e*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const $l=new WeakMap;function Fl(a,t,e){const o=ri[t];if(typeof o!="function")return null;if(typeof a!="function")return o(a,e);let n=$l.get(a);n||(n=new Map,$l.set(a,n));const r=`${t}:${e}`;if(n.has(r))return n.get(r);const i=o(a,e);return n.set(r,i),i}function st(a,t){const e=a.createElement,o=t.brand||Da({model:t.model,platform:t.platform,groupId:t.groupId,groupLabel:t.groupLabel}),n=typeof t.size=="number"&&Number.isFinite(t.size)?t.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=t.title||Vt[o]||"Modelo",l=t.hostIcons||(t.hostUI?to(t.hostUI):null),u=l&&(o==="claude"?l.claude:o==="openai"?l.openai:o==="grok"?l.grok:o==="deepseek"?l.deepseek:o==="glm"?l.glm:o==="kimi"?l.kimi:o==="goose"?l.goose:o==="pi"?l.pi:null),s=ri[o],c=typeof u=="function"?e(u,{size:r}):typeof s=="function"?Fl(e,o,r):np(e,o,r,String(t.model||t.groupLabel||i));return e("span",{className:t.className?`nm-brand-logo ${t.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof u=="function"?"true":"false","data-official-artwork":typeof s=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const kn=`
[data-nexusmind-root="true"] .nm-icon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--nm-fg-secondary);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease, opacity 0.12s ease;
}

[data-nexusmind-root="true"] .nm-icon-action:hover:not(:disabled) {
  background: var(--nm-surface);
  border-color: var(--nm-border);
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-icon-action[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
}

[data-nexusmind-root="true"] .nm-icon-action[data-destructive="true"]:hover:not(:disabled) {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-icon-action[data-destructive="true"][data-active="true"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-icon-action:focus-visible {
  outline: 2px solid var(--nm-primary, var(--affordance-accent-prominent));
  outline-offset: 2px;
}

[data-nexusmind-root="true"] .nm-icon-action:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-icon-action-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 9px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-icon-action-group .nm-icon-action {
  width: 28px;
  height: 28px;
  border-radius: 7px;
}

[data-nexusmind-root="true"] .nm-icon-action-bar {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex-wrap: nowrap;
  flex-shrink: 0;
}
`;function rp(a,t,e=16){const o=a.createElement,n={viewBox:"0 0 24 24",width:e,height:e,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(t){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function mt(a,t){var e,o;const n=a.createElement,r=t["aria-label"],i=t.title||r,l=rp(a,t.kind,16),u=(e=t.hostUI)==null?void 0:e.IconButton,s=(o=t.hostUI)==null?void 0:o.Tooltip;let c;if(typeof u=="function"){const p=t.destructive?"destructive-quiet":t.active?"tint":"bare";c=n(u,{"aria-label":r,"aria-pressed":t.active!==void 0?t.active?"true":"false":void 0,icon:l,variant:p,size:"xs",shape:"control",disabled:!!(t.disabled||t.busy),title:i,onClick:t.onClick,...t.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":t.active!==void 0?t.active?"true":"false":void 0,"data-active":t.active?"true":"false","data-destructive":t.destructive?"true":void 0,"data-busy":t.busy?"true":void 0,"data-icon-action":t.kind,title:i,disabled:!!(t.disabled||t.busy),onClick:t.onClick,...t.dataAttrs||{}},l);return typeof s=="function"&&i?n(s,{content:i},c):c}function ii(a,t,e){const o=a.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":t},...e)}const El={live:"ao vivo",stale:"desatualizado",error:"erro"};function Eo(a){if(a==null)return null;if(a instanceof Date){const t=a.getTime();return Number.isFinite(t)?t:null}if(typeof a=="number")return Number.isFinite(a)?a<1e12?a*1e3:a:null;if(typeof a=="string"&&a.trim()){const t=Date.parse(a);return Number.isFinite(t)?t:null}return null}function wn(a,t=Date.now()){const e=Eo(a);if(e===null)return"sem leitura";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function si(a,t){var e;const o=a.createElement,n=t.state??"live",r=Eo(t.updatedAt),i=(e=t.hostUI)==null?void 0:e.RelativeTime;let l;return typeof i=="function"&&r!==null?l=o(i,{timestamp:r}):l=t.label??wn(t.updatedAt,t.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":t.source,title:`${t.source} \xB7 ${El[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},El[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,t.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},l))}const li=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function _n(a){var t;if(!a||typeof a!="object")return null;try{const e=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("ui"):null;if(e&&typeof e=="object")return e}catch{}return a.ui&&typeof a.ui=="object"?a.ui:null}function ip(a){return a?Object.keys(a).filter(t=>typeof a[t]=="function"):[]}const Pl="nexusmind_routing_control_plane_cache_v1",Ol="nexusmind_routing_usage_cache_v1",qa=80,sp=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],lp=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],dp=[25,50];function nt(a){const t=String(a||"").trim();if(!t)return"";const e=t.split("/").filter(n=>n.length>0);if(e.length<=1)return t;const o=[];for(const n of e){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function Sn(a){const t=String(a||"").trim().replace(/^nexusmind_/i,"");if(!t)return"Provedor";const e=Da({platform:t,groupId:a});return e!=="unknown"&&Vt[e]?Vt[e]:t.charAt(0).toUpperCase()+t.slice(1)}function up(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Pl);if(!e)return null;const o=JSON.parse(e);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function cp(a,t){var e,o;if(!(!a||!Array.isArray(a.models)))try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Pl,JSON.stringify({data:a,cachedAt:t||a.updatedAt||new Date().toISOString()}))}catch{}}function pp(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Ol);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function mp(a,t,e){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Ol,JSON.stringify({sampleSize:a,byModel:t,cachedAt:e||new Date().toISOString()}))}catch{}}function Jt(a){return typeof a=="number"&&Number.isFinite(a)?Math.max(0,Math.round(a)):null}function gp(a){if(!a||typeof a!="object")return"0 auto, 0 VIP, 0 bloq.";const t=Jt(a.autoEligibleCount),e=Jt(a.vipCount),o=Jt(a.blockedCount),n=[];return t!==null&&n.push(`${t} auto`),e!==null&&n.push(`${e} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function Ua(a){return a==null||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(a)} ms`}function Po(a){return a==null||!Number.isFinite(a)||a<0?"\u2014":a.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function di(a,t){return`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t})}`}function Dl(a,t){return t!=null&&t.isFree?"Gr\xE1tis":Number.isFinite(a)&&a>0?a<.001?`${di(a*1e3,2)}/1k`:di(a,4):typeof t?.estimatedProbeUsd=="number"&&t.estimatedProbeUsd>0?`~${di(t.estimatedProbeUsd,4)}`:"\u2014"}function Oo(a){return a.avgFirstTokenMs??a.avgDurationMs??a.pingLatencyMs??null}function fp(a,t,e){const o=e==="asc"?1:-1;return[...a].sort((n,r)=>{let i=0;switch(t){case"model":i=nt(n.model).localeCompare(nt(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const l=Oo(n),u=Oo(r);if(l===null&&u===null)i=0;else{if(l===null)return 1;if(u===null)return-1;i=l-u}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const l=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,u=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=l-u;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function vp(a,t,e){const o=a.length,n=e===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(t)||1)),l=(i-1)*n,u=a.slice(l,l+n);return{items:u,page:i,totalPages:r,startIdx:o===0?0:l+1,endIdx:l+u.length,total:o}}const ql=`
${kn}

[data-routing-ranking="true"] {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.4;
  color: var(--nm-fg);
}

[data-routing-ranking="true"] .nm-btn,
[data-routing-ranking="true"] .nm-select,
[data-routing-ranking="true"] .nm-input {
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  height: 30px;
}

[data-routing-ranking="true"] .nm-seg-btn {
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  height: 28px;
}

[data-routing-ranking="true"] * {
  box-sizing: border-box;
}

/* \u2500\u2500 Faixa de KPIs unificada (espelha OverviewTab .ov-today) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-kpi-wrap {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.rt-kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 11px 16px 9px;
  border-bottom: 1px solid var(--nm-border);
}

.rt-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--nm-fg);
  letter-spacing: -0.01em;
}

.rt-section-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
}

.rt-meta-age {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
  display: inline-block;
  background: var(--nm-muted);
}
.rt-dot[data-tone="ok"] { background: var(--nm-ok); }
.rt-dot[data-tone="warn"] { background: var(--nm-warn); }
.rt-dot[data-tone="danger"] { background: var(--nm-danger); }

.rt-kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.rt-kpi-cell {
  padding: 13px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--nm-border);
}

.rt-kpi-cell:last-child {
  border-right: none;
}

.rt-kpi-label {
  font-size: 12px;
  color: var(--nm-muted);
  font-weight: 500;
}

.rt-kpi-val {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-kpi-val[data-tone="ok"] { color: var(--nm-ok); }
.rt-kpi-val[data-tone="warn"] { color: var(--nm-warn); }

.rt-kpi-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* \u2500\u2500 Gr\xE1ficos modernos (espelha OverviewTab .ov-grid2 e .ov-card) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

.rt-chart-card {
  position: relative;
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.rt-chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.rt-chart-tooltip {
  position: absolute;
  top: 12px;
  right: 14px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border-strong);
  border-radius: 10px;
  padding: 7px 10px;
  font-size: 11.5px;
  color: var(--nm-fg);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 3;
  max-width: 240px;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 4px 14px color-mix(in srgb, currentColor 12%, transparent);
}

.rt-chart-tooltip-title {
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-chart-tooltip-sub {
  font-size: 11px;
  color: var(--nm-fg-secondary);
}

/* Gr\xE1fico 1: Melhores modelos */
.rt-bar-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.rt-model-bar-row {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(80px, 1.45fr) 44px 56px;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  margin: 0 -6px;
  border-radius: 8px;
  cursor: default;
  transition: background 0.12s ease;
  min-width: 0;
}

.rt-model-bar-row:hover,
.rt-model-bar-row[data-hovered="true"] {
  background: var(--nm-surface);
}

.rt-model-bar-id {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.rt-model-bar-name {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.rt-track-wrap {
  position: relative;
  height: 9px;
  border-radius: 999px;
  background: var(--nm-inset);
  overflow: hidden;
  min-width: 0;
}

.rt-track-approved-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 80%;
  right: 0;
  background: color-mix(in srgb, var(--nm-ok) 12%, transparent);
  pointer-events: none;
}

.rt-track-threshold {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 80%;
  width: 1.5px;
  background: var(--nm-fg-secondary);
  opacity: 0.65;
  pointer-events: none;
  z-index: 2;
}

.rt-track-fill {
  position: relative;
  height: 100%;
  border-radius: 999px;
  background: var(--nm-ok);
  transition: width 0.2s ease;
  z-index: 1;
}

.rt-track-fill[data-tone="accent"] { background: var(--nm-primary); }
.rt-track-fill[data-tone="warn"] { background: var(--nm-warn); }
.rt-track-fill[data-tone="danger"] { background: var(--nm-danger); }

.rt-bar-score {
  font-size: 12px;
  font-weight: 600;
  text-align: right;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-bar-lat {
  font-size: 11.5px;
  text-align: right;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rt-threshold-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px solid var(--nm-border);
  font-size: 11px;
  color: var(--nm-muted);
}

/* Gr\xE1fico 2: Sa\xFAde por provedor */
.rt-prov-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 6px;
  margin: 0 -6px;
  border-radius: 8px;
  transition: background 0.12s ease;
  min-width: 0;
}

.rt-prov-row:hover,
.rt-prov-row[data-hovered="true"] {
  background: var(--nm-surface);
}

.rt-prov-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.rt-prov-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.rt-prov-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rt-prov-metrics {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  white-space: nowrap;
}

.rt-prov-approved {
  color: var(--nm-fg);
  font-weight: 600;
}

/* \u2500\u2500 FilterBar local (contrato T171) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-filter-bar {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.rt-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-provider-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  color: var(--nm-fg-secondary);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

.rt-chip:hover {
  border-color: var(--nm-border-strong);
  color: var(--nm-fg);
}

.rt-chip[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

.rt-chip-count {
  font-size: 11px;
  opacity: 0.78;
  font-variant-numeric: tabular-nums;
}

.rt-filter-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--nm-border);
  align-items: center;
  min-width: 0;
}

.rt-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.rt-field-label {
  font-size: 12px;
  color: var(--nm-muted);
  font-weight: 500;
}

.rt-field select,
.rt-field input {
  width: 100%;
  min-width: 0;
}

.rt-toggles {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-toggle-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  padding: 0 10px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.rt-toggle-pill[data-active="true"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
  font-weight: 600;
}

/* \u2500\u2500 Faixa do Modelo #1 eleito \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-winner-bar {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  padding: 11px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;
}

.rt-winner-bar[data-has-winner="true"] {
  border-color: var(--nm-primary-border);
}

.rt-winner-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
  flex: 1 1 240px;
}

.rt-winner-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.rt-winner-apply {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.rt-winner-agent-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.rt-winner-agent-label {
  font-size: 11.5px;
  color: var(--nm-muted);
  white-space: nowrap;
}

.rt-winner-agent-brand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.rt-winner-apply select {
  max-width: 200px;
  min-width: 0;
}

/* \u2500\u2500 Tabela sem rolagem horizontal (table-layout: fixed + cards < 720px) \u2500\u2500\u2500 */
.rt-table-card {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.rt-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}

.rt-table col.rt-col-rank { width: 32px; }
.rt-table col.rt-col-model { width: auto; }
.rt-table col.rt-col-score { width: 56px; }
.rt-table col.rt-col-lat { width: 96px; }
.rt-table col.rt-col-calls { width: 78px; }
.rt-table col.rt-col-cost { width: 102px; }
.rt-table col.rt-col-mode { width: 112px; }
.rt-table col.rt-col-actions { width: 114px; }

.rt-table td[data-col="mode"],
.rt-table td[data-col="actions"] {
  overflow: visible;
}

.rt-table thead tr {
  border-bottom: 1px solid var(--nm-border);
}

.rt-table th {
  padding: 9px 6px;
  text-align: left;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--nm-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rt-table th:first-child { padding-left: 12px; }
.rt-table th:last-child { padding-right: 12px; text-align: right; }
.rt-table th[data-align="right"] { text-align: right; }

.rt-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  padding: 0;
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
  cursor: pointer;
  max-width: 100%;
}

.rt-sort-btn:hover,
.rt-sort-btn[data-active="true"] {
  color: var(--nm-fg);
  font-weight: 600;
}

.rt-table td {
  padding: 9px 6px;
  border-bottom: 1px solid var(--nm-border);
  vertical-align: middle;
  min-width: 0;
}

.rt-table td:first-child { padding-left: 12px; }
.rt-table td:last-child { padding-right: 12px; }

.rt-table tbody tr:last-child td {
  border-bottom: none;
}

.rt-table tbody tr:hover {
  background: var(--nm-surface);
}

.rt-table tbody tr[data-blocked="true"] {
  opacity: 0.65;
}

.rt-cell-num {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rt-cell-score {
  font-weight: 600;
  color: var(--nm-fg);
}

.rt-cell-muted {
  color: var(--nm-fg-secondary);
}

.rt-model-cell {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.rt-model-icon {
  margin-top: 2px;
  flex-shrink: 0;
}

.rt-model-layers {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.rt-model-top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.rt-model-name {
  font-weight: 600;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.rt-model-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--nm-muted);
  min-width: 0;
}

.rt-status-inline {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.rt-status-inline[data-tone="ok"] { color: var(--nm-ok); }
.rt-status-inline[data-tone="danger"] { color: var(--nm-danger); }
.rt-status-inline[data-tone="warn"] { color: var(--nm-warn); }

.rt-tc-badge {
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  border: 1px solid var(--nm-ok-border);
  background: var(--nm-ok-soft);
  color: var(--nm-ok);
  white-space: nowrap;
}

.rt-tc-badge[data-ok="false"] {
  border-color: var(--nm-danger-border);
  background: var(--nm-danger-soft);
  color: var(--nm-danger);
}

.rt-mini-tag {
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 500;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.rt-mini-tag[data-tone="accent"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
}

.rt-test-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.rt-test-badge[data-tone="ok"] {
  border-color: var(--nm-ok-border);
  background: var(--nm-ok-soft);
  color: var(--nm-ok);
}

.rt-test-badge[data-tone="danger"] {
  border-color: var(--nm-danger-border);
  background: var(--nm-danger-soft);
  color: var(--nm-danger);
}

.rt-test-badge[data-tone="info"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
}

.rt-cell-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  flex-wrap: nowrap;
}

/* \u2500\u2500 Pagina\xE7\xE3o 25/50 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 12px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.rt-page-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* \u2500\u2500 Responsivo <= 760px: gr\xE1ficos e KPIs em coluna \xFAnica / 2x2 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
@media (max-width: 760px) {
  .rt-charts-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .rt-kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .rt-kpi-cell {
    border-right: none;
    border-bottom: 1px solid var(--nm-border);
  }
  .rt-kpi-cell:nth-child(odd) {
    border-right: 1px solid var(--nm-border);
  }
  .rt-kpi-cell:nth-last-child(-n+2) {
    border-bottom: none;
  }
}

/* \u2500\u2500 Abaixo de 720px: tabela vira lista de cart\xF5es sem rolagem horizontal \u2500\u2500 */
@media (max-width: 719px) {
  .rt-table,
  .rt-table thead,
  .rt-table tbody,
  .rt-table tr,
  .rt-table td {
    display: block;
    width: 100%;
  }

  .rt-table colgroup,
  .rt-table thead {
    display: none;
  }

  .rt-table tbody {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    padding: 10px;
  }

  .rt-table tbody tr {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    padding: 12px;
    border-radius: 12px;
    border: 1px solid var(--nm-border);
    background: var(--nm-inset);
  }

  .rt-table tbody tr.rt-empty-row {
    display: block;
    border: none;
    background: transparent;
  }

  .rt-table td {
    padding: 0;
    border-bottom: none;
  }

  .rt-table td:first-child {
    padding-left: 0;
    display: none;
  }

  .rt-table td:last-child {
    padding-right: 0;
  }

  .rt-table td[data-col="model"] {
    grid-column: 1 / -1;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--nm-border);
  }

  .rt-table td[data-col="score"],
  .rt-table td[data-col="latency"],
  .rt-table td[data-col="calls"],
  .rt-table td[data-col="cost"] {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
    gap: 2px;
  }

  .rt-table td[data-col="score"]::before,
  .rt-table td[data-col="latency"]::before,
  .rt-table td[data-col="calls"]::before,
  .rt-table td[data-col="cost"]::before {
    content: attr(data-label);
    font-size: 10.5px;
    font-weight: 500;
    color: var(--nm-muted);
  }

  .rt-table td[data-col="mode"],
  .rt-table td[data-col="actions"] {
    padding-top: 6px;
    border-top: 1px solid var(--nm-border);
    display: flex;
    align-items: center;
  }

  .rt-table td[data-col="actions"] {
    justify-content: flex-end;
  }

  .rt-model-bar-row {
    grid-template-columns: minmax(0, 1fr) 42px 52px;
  }

  .rt-model-bar-row .rt-track-wrap {
    grid-column: 1 / -1;
    order: 4;
  }
}
`;function Ul(a,t,e,o){const n=a.createElement,r=Eo(e),i=t?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):wn(e,o)}function Ll(a,t){const e=a.react,o=e.createElement,n=_n(a);return function({models:r,disabledModels:i,modelTests:l,onTestSingleModel:u,onNotify:s,vipPolicy:c,onSetModelAccessMode:p,onQuickProtectVips:m,qualityBench:d,onUpdateQualityBench:g,quarantines:y,initialControlPlane:v,catalogSnapshot:f,hostUI:b,nowMs:S}){var h,N;const x=b!==void 0?b:n,M=e.useMemo(()=>to(a),[]),k=S??Date.now(),A=e.useMemo(()=>{if(v)return{data:v,status:"live",fetchedAt:typeof v.updatedAt=="string"?v.updatedAt:new Date(k).toISOString()};const $=up();return $?{data:$.data,status:"stale",fetchedAt:$.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[v]),T=e.useMemo(()=>pp(),[]),[w,E]=e.useState("geral"),[D,z]=e.useState("all"),[I,F]=e.useState(()=>Oa()),[_,U]=e.useState(()=>T?.byModel||{}),[q,X]=e.useState(()=>T?.sampleSize||0),[C,L]=e.useState(!1),[J,ne]=e.useState(!1),[V,j]=e.useState(null),[te,se]=e.useState(""),[ie,pe]=e.useState(null),[fe,R]=e.useState(!1),[P,H]=e.useState(""),[G,ae]=e.useState("rank"),[de,ye]=e.useState("asc"),[be,he]=e.useState(25),[Ne,De]=e.useState(1),[W,me]=e.useState(null),[ze,Ze]=e.useState(null),[Fe,O]=e.useState(()=>A.data),[ve,xe]=e.useState(()=>A.status),[we,Ve]=e.useState(()=>A.fetchedAt),_e=e.useCallback(async()=>{const $=a?.host;if(typeof $?.readFile=="function")for(const oe of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const Z=await $.readFile(oe);if(!Z)continue;const ke=typeof Z=="string"?Z:new TextDecoder("utf-8").decode(Z instanceof Uint8Array?Z:new Uint8Array(Z)),Ee=JSON.parse(ke);if(Ee&&Array.isArray(Ee.models)){const Me=typeof Ee.updatedAt=="string"?Ee.updatedAt:new Date().toISOString();O(Ee),xe("live"),Ve(Me),cp(Ee,Me);return}}catch{}},[]);e.useEffect(()=>{v||_e()},[_e,v]);const Le=$=>{F(oe=>{const Z=$(oe);return Qc(Z),Z})},Je=e.useMemo(()=>{var $,oe;try{const Z=((oe=($=a?.agents)==null?void 0:$.snapshot)==null?void 0:oe.call($))||{},ke=[],Ee=new Set;for(const Me of[Z.running,Z.agents])if(Array.isArray(Me))for(const ot of Me)!(ot!=null&&ot.key)||Ee.has(ot.key)||(Ee.add(ot.key),ke.push(ot));return ke.sort((Me,ot)=>String(Me.name||Me.key).localeCompare(String(ot.name||ot.key)))}catch{return[]}},[r.length,ie]);e.useEffect(()=>{!te&&Je.length>0&&se(Je[0].key)},[Je,te]);const He=e.useCallback(async()=>{const $=await ya(a);($.sampleSize>0||Object.keys($.byModel).length>0)&&(U($.byModel),X($.sampleSize),mp($.sampleSize,$.byModel))},[]);e.useEffect(()=>{He()},[He]);const Xe=e.useMemo(()=>ba({catalogModels:r,groups:t,usageByModel:_,usageSampleSize:q,liveProbes:l,disabledModels:i,tier:w,policy:I,vipPolicy:c,qualityBench:d,quarantines:y,controlPlaneModels:Array.isArray(Fe?.models)?Fe.models:void 0,controlPlaneTierLadders:Fe!=null&&Fe.tierFallbackGroups&&typeof Fe.tierFallbackGroups=="object"?Fe.tierFallbackGroups:void 0,catalogSnapshot:f}),[r,_,q,l,i,w,I,c,d,y,Fe,f]);e.useEffect(()=>{Xe.models.length!==0&&ni(a,Xe)},[Xe]);const ee=e.useMemo(()=>{const $=new Map;let oe=0;for(const Z of Xe.models){if(Z.isDisabled)continue;oe+=1;const ke=Z.group||"nexusmind_openai",Ee=$.get(ke);if(Ee)Ee.count+=1;else{const Me=t[ke],ot=Sn(Me?.groupName||ke),_t=Da({platform:Z.platform||Me?.platformKey,groupId:ke,groupLabel:ot});$.set(ke,{id:ke,label:ot,brand:_t,count:1})}}return{totalActive:oe,providers:Array.from($.values()).sort((Z,ke)=>ke.count-Z.count||Z.label.localeCompare(ke.label))}},[Xe.models,t]),[K,ue]=e.useState({}),ce=e.useRef(null);e.useEffect(()=>{ce.current=null},[w,D,G,de,P,fe,I.forceFree]);const Ce=e.useMemo(()=>{const $=P.trim().toLowerCase();return Xe.models.filter(oe=>{if(oe.isDisabled||D!=="all"&&oe.group!==D||I.forceFree&&!oe.isFree)return!1;const Z=it(oe.model),ke=!!K[Z];if(fe&&!oe.eligibleForAuto&&!ke)return!1;if($){const Ee=nt(oe.model).toLowerCase();if(!oe.model.toLowerCase().includes($)&&!Ee.includes($))return!1}return!0})},[Xe.models,D,I.forceFree,fe,P,K]),Pe=e.useMemo(()=>{const $=fp(Ce,G,de);if(G==="rank"&&Array.isArray(ce.current)&&ce.current.length>0){const oe=new Map;return ce.current.forEach((Z,ke)=>oe.set(Z,ke)),[...$].sort((Z,ke)=>{const Ee=Z.canonicalKey||it(Z.model),Me=ke.canonicalKey||it(ke.model),ot=oe.has(Ee)?oe.get(Ee):Number.MAX_SAFE_INTEGER,_t=oe.has(Me)?oe.get(Me):Number.MAX_SAFE_INTEGER;return ot!==_t?ot-_t:(Z.rank??0)-(ke.rank??0)})}return $},[Ce,G,de]),lt=async $=>{G==="rank"&&!ce.current&&(ce.current=Pe.map(Z=>Z.canonicalKey||it(Z.model)));const oe=it($.model);ue(Z=>Z[oe]?Z:{...Z,[oe]:!0}),await u($.model)},Qe=e.useMemo(()=>vp(Pe,Ne,be),[Pe,Ne,be]);e.useEffect(()=>{Ne>Qe.totalPages&&De(Qe.totalPages)},[Ne,Qe.totalPages]);const Ke=$=>{ce.current=null,G===$?ye(oe=>oe==="asc"?"desc":"asc"):(ae($),ye($==="model"||$==="latency"||$==="cost"||$==="rank"?"asc":"desc")),De(1)},$e=Xe.bestByTier[w]||null,ea=I.tierPins[w]||null,jt=$=>{Le(oe=>{const Z=$.toLowerCase(),ke=oe.autoAssignBlocked.some(Ee=>Ee.toLowerCase()===Z)?oe.autoAssignBlocked.filter(Ee=>Ee.toLowerCase()!==Z):[...oe.autoAssignBlocked,$];return{...oe,autoAssignBlocked:ke}})},ta=$=>{Le(oe=>{const Z={...oe.tierPins};return Z[w]===$?delete Z[w]:Z[w]=$,{...oe,tierPins:Z}})},Dt=async()=>{const $=Qe.items.slice(0,6);if($.length!==0){L(!0),s({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${$.length} modelos...`});try{await Promise.all($.map(oe=>u(oe.model))),await He(),s({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{L(!1)}}},Na=async()=>{const $=Qe.items.slice(0,8);if($.length!==0){ne(!0),j(`Eval 0/${$.length}`),s({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${$.length} modelos...`});try{const oe=$.map(Me=>({model:Me.model,group:t[Me.group]||Tt(Me.model,t)})),Z=await So(a,oe,(Me,ot)=>{j(`Eval ${Me}/${ot}`)});g?.(Z),await gr(a,Z),await He();const ke=$.map(Me=>Z[Me.model]).filter(Boolean),Ee=ke.filter(Me=>Me.online&&Me.toolCallOk).length;s({type:"success",text:`Eval conclu\xEDdo: ${Ee}/${ke.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(oe){s({type:"error",text:`Erro no eval manual: ${oe?.message||oe}`})}finally{ne(!1),j(null)}}},aa=async($,oe)=>{const Z=a?.agents,ke=Je.find(Ee=>Ee.key===te);if(!ke||typeof Z?.save!="function"){s({type:"error",text:"Selecione um agente para aplicar o modelo."});return}pe($);try{const Ee={...ke.config&&typeof ke.config=="object"?ke.config:{},model:$,provider:oe};await Z.save(ke.key,{config:Ee}),s({type:"success",text:`${ke.name||ke.key} atualizado para ${nt($)}.`})}catch(Ee){s({type:"error",text:`Falha ao aplicar: ${Ee?.message||Ee}`})}finally{pe(null)}},ut=Fe?.summary||null,Bt=Array.isArray(Fe?.models)?Fe.models:[],at=Array.isArray(Fe?.providerHealth)?Fe.providerHealth:[],Rt=typeof((h=a?.decisions)==null?void 0:h.decide)=="function",xt=Bt.filter($=>$.evalApproved),Ca=xt.length>0?Math.round(xt.reduce(($,oe)=>$+Number(oe.latencyMs||0),0)/xt.length):null,sa=e.useMemo(()=>{if(Bt.length>0){const $=[],oe=new Set;for(const Z of Bt){const ke=it(String(Z?.model||""));if(!(!ke||oe.has(ke))&&(oe.add(ke),$.push(Z),$.length>=8))break}return $.map(Z=>{var ke;return{model:String(Z.model||""),displayName:nt(String(Z.model||"")),provider:String(Z.provider||""),score:Math.max(0,Math.min(100,Number(Z.evalScore??0))),latencyMs:typeof Z.latencyMs=="number"?Z.latencyMs:null,online:Z.online!==!1,evalApproved:!!Z.evalApproved,policyState:String(Z.policyState||"auto"),prodSuccessPct:typeof((ke=Z.prod24h)==null?void 0:ke.successRate24hPct)=="number"?Z.prod24h.successRate24hPct:null}})}return Xe.models.filter($=>!$.isDisabled).slice(0,8).map($=>({model:$.model,displayName:nt($.model),provider:$.group,score:Math.max(0,Math.min(100,Number($.score??0))),latencyMs:Oo($),online:$.online!==!1,evalApproved:$.score>=qa&&$.toolCallOk!==!1,policyState:$.accessMode,prodSuccessPct:null}))},[Bt,Xe.models]),Ma=e.useMemo(()=>{if(at.length>0)return at.map(oe=>{const Z=Jt(oe.total)??0,ke=Jt(oe.approved)??0,Ee=Jt(oe.online)??0,Me=Z>0?Math.round(ke/Z*100):Math.max(0,Math.min(100,Number(oe.healthPct??0)));return{provider:String(oe.provider||""),displayName:Sn(String(oe.provider||"")),approved:ke,total:Z,online:Ee,healthPct:Me,avgLatencyMs:typeof oe.avgLatencyMs=="number"?oe.avgLatencyMs:null}});const $=new Map;for(const oe of Xe.models){if(oe.isDisabled)continue;const Z=oe.group||"nexusmind_openai",ke=$.get(Z)||{total:0,approved:0,online:0,latSum:0,latN:0};ke.total+=1,oe.score>=qa&&oe.toolCallOk!==!1&&(ke.approved+=1),oe.online===!0&&(ke.online+=1);const Ee=Oo(oe);typeof Ee=="number"&&Ee>0&&(ke.latSum+=Ee,ke.latN+=1),$.set(Z,ke)}return Array.from($.entries()).map(([oe,Z])=>({provider:oe,displayName:Sn(oe),approved:Z.approved,total:Z.total,online:Z.online,healthPct:Z.total>0?Math.round(Z.approved/Z.total*100):0,avgLatencyMs:Z.latN>0?Math.round(Z.latSum/Z.latN):null}))},[at,Xe.models]),Y=ve==="live"?"Ao vivo":ve==="stale"?"Em cache":"Atualizando",Oe=ve==="live"?"ok":ve==="stale"?"warn":"neutral",qe=($,oe,Z,ke)=>{const Ee=G===oe,Me=Ee?de==="asc"?"ascending":"descending":"none",ot=Ee?de==="asc"?"\u2191":"\u2193":"";return o("th",{key:oe,"aria-sort":Me,"data-align":Z,"data-sort-col":oe},o("button",{type:"button",className:"rt-sort-btn","data-active":Ee?"true":"false",onClick:()=>Ke(oe),title:ke||`Ordenar por ${$}`},o("span",null,$),ot?o("span",{"aria-hidden":"true"},ot):null))},Ue=sa.length>0||Ma.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},ql),ut&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},Fe!=null&&Fe.evalVersion?`Eval ${Fe.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":ve},o("span",{className:"rt-dot","data-tone":Oe,"aria-hidden":"true"}),o("span",null,Y),we?o("span",{"data-snapshot-age":"true"},Ul(e,x,we,k)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Jt(ut.approvedCount)??0}/${Jt(ut.totalEvaluated)??0}`,sub:gp(ut),tone:"ok"},{label:"Sucesso real em 24h",val:typeof ut.prodSuccessRate24hPct=="number"&&Number.isFinite(ut.prodSuccessRate24hPct)?`${ut.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Jt(ut.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Jt(ut.prodErrors24h)??0} erros`,tone:(ut.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:Ua(Ca),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:Rt?"Decision API":"Eval-First",sub:I.forceFree?"Modo :free ativo":`Auto #1: ${$e?nt($e.model):(N=Fe?.bestByTier)!=null&&N.geral?nt(String(Fe.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map($=>o("div",{key:$.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},$.label),o("span",{className:"rt-kpi-val","data-tone":$.tone},$.val),o("span",{className:"rt-kpi-sub",title:$.sub},$.sub))))),Ue&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>me(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!ut&&o("span",{className:"rt-meta-age","data-snapshot-status":ve},o("span",{className:"rt-dot","data-tone":Oe,"aria-hidden":"true"}),o("span",null,Y),we?o("span",{"data-snapshot-age":"true"},Ul(e,x,we,k)):null)),W&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},W.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${Po(W.score)} / 100 (${W.score>=qa?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${Ua(W.latencyMs)}${typeof W.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(W.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},sa.map($=>{const oe=$.online?$.policyState==="blocked"?"warn":$.policyState==="vip"?"accent":$.score>=qa?"ok":"warn":"danger",Z=W?.model===$.model;return o("div",{key:$.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":Z?"true":"false","data-chart-model-row":$.model,onMouseEnter:()=>me($),onFocus:()=>me($),onBlur:()=>me(null)},o("div",{className:"rt-model-bar-id",title:$.model},st(e,{model:$.model,groupId:$.provider,size:16,hostIcons:M}),o("span",{className:"rt-model-bar-name"},$.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${Po($.score)} (limiar de aprova\xE7\xE3o: ${qa})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(qa),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":oe,style:{width:`${Math.max(3,Math.min(100,$.score))}%`}})),o("span",{className:"rt-bar-score"},Po($.score)),o("span",{className:"rt-bar-lat"},Ua($.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${qa} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>Ze(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${Ma.length} provedores`)),ze&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},ze.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${ze.approved}/${ze.total} aprovados (${ze.healthPct}%), ${ze.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${Ua(ze.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},Ma.map($=>{const oe=Math.max(0,Math.min(100,$.healthPct)),Z=$.online>0&&oe>=70?"ok":$.online>0||oe>=40?"warn":"danger",ke=oe>=70?"ok":oe>=40?"warn":"danger",Ee=ze?.provider===$.provider;return o("div",{key:$.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":Ee?"true":"false","data-chart-provider-row":$.provider,onMouseEnter:()=>Ze($),onFocus:()=>Ze($),onBlur:()=>Ze(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},st(e,{platform:$.provider,groupId:$.provider,groupLabel:$.displayName,size:16,hostIcons:M}),o("span",{className:"rt-prov-name"},$.displayName),o("span",{className:"nm-led","data-tone":Z,"data-provider-led":$.provider,title:`${$.online} online`,"aria-label":`${$.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${$.approved}/${$.total} aprov.`),o("span",null,Ua($.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${$.approved} de ${$.total} aprovados (${oe}%)`},o("div",{className:"rt-track-fill","data-tone":ke,style:{width:`${Math.max(oe>0?4:0,oe)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},Fe?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":D==="all"?"true":"false",onClick:()=>{z("all"),De(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(ee.totalActive))),ee.providers.map($=>o("button",{key:$.id,type:"button",className:"rt-chip","data-provider-chip":$.id,"data-active":D===$.id?"true":"false",onClick:()=>{z($.id),De(1)}},st(e,{brand:$.brand,groupId:$.id,groupLabel:$.label,size:14,hostIcons:M}),o("span",null,$.label),o("span",{className:"rt-chip-count"},String($.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},m&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:m},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:Na,disabled:J||C||Qe.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},J?V||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Dt,disabled:C||J},C?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:w,onChange:$=>{E($.target.value),De(1)}},sp.map($=>o("option",{key:$.id,value:$.id},$.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:I.strategy,onChange:$=>{Le(oe=>({...oe,strategy:$.target.value})),De(1)}},lp.map($=>o("option",{key:$.id,value:$.id},$.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:I.maxCostPerReqUsd===null?"":String(I.maxCostPerReqUsd),onChange:$=>{const oe=$.target.value?Number($.target.value):null;Le(Z=>({...Z,maxCostPerReqUsd:oe})),De(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:P,onChange:$=>{H($.target.value),De(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":fe?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:fe,onChange:$=>{R(!!$.target.checked),De(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":I.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:I.forceFree,onChange:$=>{Le(oe=>({...oe,forceFree:!!$.target.checked})),De(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":$e?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},$e!=null&&$e.pinned?"Fixado":"Auto #1"),$e&&st(e,{model:$e.model,platform:$e.platform,groupId:$e.group,size:16,hostIcons:M}),o("span",{className:"rt-winner-name",title:$e?$e.model:void 0},$e?nt($e.model):"Nenhum eleg\xEDvel"),$e&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${Po($e.score)}, ${$e.calls.toLocaleString("pt-BR")} reqs, ${Dl($e.avgCostUsd)}`)),Je.length>0&&(()=>{var $,oe;const Z=Je.find(Me=>Me.key===te)||Je[0],ke=String((($=Z?.config)==null?void 0:$.model)||"").trim(),Ee=String(((oe=Z?.config)==null?void 0:oe.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-label"},"Agente:"),o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:ke?`Modelo atual do agente: ${ke}`:"Modelo padr\xE3o do agente"},st(e,{model:ke||void 0,groupId:Ee||void 0,size:15,hostIcons:M})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:te,onChange:Me=>se(Me.target.value)},Je.map(Me=>o("option",{key:Me.key,value:Me.key},Me.name||Me.key)))),$e&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>aa($e.model,$e.group),disabled:ie!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),qe("Modelo","model"),qe("Nota","score","right"),qe("Lat\xEAncia p50","latency","right"),qe("Chamadas","calls","right","Chamadas nos \xFAltimos 30 dias (alinhado \xE0 Vis\xE3o geral)"),qe("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,Qe.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):Qe.items.map(($,oe)=>{var Z,ke;const Ee=(Qe.page-1)*be+oe+1,Me=nt($.model),ot=ea===$.model,_t=$.quarantined?"danger":$.online===!0?"ok":$.online===!1?"danger":"idle",Rn=$.quarantined?"Quarentena":$.online===!0?"Online":$.online===!1?"Erro":"Sem teste",Aa=Sn($.group),Ji=Oo($),ja=it($.model),St=l[$.model]||((Z=Object.entries(l||{}).find(([Ba])=>it(Ba)===ja))==null?void 0:Z[1])||null,po=Dl($.avgCostUsd,{isFree:$.isFree,estimatedProbeUsd:((ke=d?.[$.model])==null?void 0:ke.estimatedCostUsd)??null}),Jo=p?ii(e,`Modo de acesso de ${Me}`,[mt(e,{kind:"auto","aria-label":`Auto para ${Me}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:$.accessMode==="auto",hostUI:x,onClick:()=>p($.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":$.model}}),mt(e,{kind:"vip","aria-label":`VIP para ${Me}`,title:"VIP: reservado para Iris e Conselho",active:$.accessMode==="vip",hostUI:x,onClick:()=>p($.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":$.model}}),mt(e,{kind:"block","aria-label":`Bloquear ${Me}`,title:"Bloqueado para roteamento autom\xE1tico",active:$.accessMode==="blocked",destructive:!0,hostUI:x,onClick:()=>p($.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":$.model}})]):mt(e,{kind:$.autoAssignBlocked?"block":"auto","aria-label":$.autoAssignBlocked?`Desbloquear ${Me}`:`Bloquear ${Me} para auto`,title:$.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!$.autoAssignBlocked,destructive:$.autoAssignBlocked,hostUI:x,onClick:()=>jt($.model)});return o("tr",{key:$.model,"data-ranking-row":$.model,"data-blocked":$.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String(Ee)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},st(e,{model:$.model,platform:$.platform,groupId:$.group,size:16,hostIcons:M})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:$.model,"data-model-display":"true"},Me),ot&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),$.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,Aa),$.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":$.toolCallOk?"true":"false",title:$.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},$.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":_t==="idle"?void 0:_t,title:$.inLadder?`Ativo na escada${$.ladderTiers.length?` (${$.ladderTiers.join(", ")})`:""}`:$.ladderExclusionReason||Rn},o("span",{className:"nm-led","data-tone":_t==="idle"?void 0:_t}),Rn),St?.status==="testing"&&o("span",{className:"rt-test-badge","data-tone":"info","data-row-test-status":"testing"},"Testando..."),St?.status==="ok"&&o("span",{className:"rt-test-badge","data-tone":"ok","data-row-test-status":"ok"},typeof St.latency=="number"?`Teste OK (${Ua(St.latency)})`:"Teste OK"),St?.status==="error"&&o("span",{className:"rt-test-badge","data-tone":"danger","data-row-test-status":"error",title:St.errorMsg||"Falha no teste de sa\xFAde"},"Falha no teste"))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},Po($.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},Ua(Ji)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},$.calls>0?$.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},po),o("td",{"data-col":"mode"},Jo),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},mt(e,{kind:"pin","aria-label":ot?`Desafixar ${Me}`:`Fixar ${Me} neste tier`,title:ot?"Desafixar deste tier":`Fixar como padr\xE3o para ${w}`,active:ot,hostUI:x,onClick:()=>ta($.model),dataAttrs:{"data-row-action":"pin","data-model":$.model}}),mt(e,{kind:"test","aria-label":`Testar ${Me}`,title:"Testar lat\xEAncia e resposta HTTP 200",busy:St?.status==="testing",hostUI:x,onClick:()=>void lt($),dataAttrs:{"data-row-action":"test","data-model":$.model}}),mt(e,{kind:"apply","aria-label":`Aplicar ${Me} no agente`,title:Je.length===0?"Nenhum agente selecionado":$.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:Je.length===0||$.accessMode==="blocked"||ie===$.model,busy:ie===$.model,hostUI:x,onClick:()=>void aa($.model,$.group),dataAttrs:{"data-row-action":"apply","data-model":$.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,Qe.total===0?"0 modelos":`Mostrando ${Qe.startIdx}\u2013${Qe.endIdx} de ${Qe.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},dp.map($=>o("button",{key:$,type:"button",className:"nm-seg-btn","data-page-size":String($),"data-active":be===$?"true":"false",onClick:()=>{he($),De(1)}},`${$}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:Qe.page<=1,onClick:()=>De($=>Math.max(1,$-1))},"Anterior"),o("span",{className:"nm-num"},`${Qe.page}/${Qe.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:Qe.page>=Qe.totalPages,onClick:()=>De($=>Math.min(Qe.totalPages,$+1))},"Pr\xF3xima")))))}}function hp(a,t){var e,o;if(!t)return null;try{const n=a?.agents,r=Array.isArray((o=(e=n?.snapshot)==null?void 0:e.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(t.pubkey||"").trim().toLowerCase(),l=String(t.agentKey||"").trim(),u=String(t.name||"").trim().toLowerCase(),s=(l?r.find(d=>String(d?.key||"")===l):null)||(i?r.find(d=>String(d?.pubkey||"").toLowerCase()===i):null)||(u?r.find(d=>String(d?.name||"").toLowerCase()===u):null)||null;if(!s)return null;const c=(typeof n?.types=="function"?n.types():[]).find(d=>String(d?.key||"")===String(s.type||"")),p=Array.isArray(c?.tabs)?c.tabs:[],m=p.find(d=>d?.role==="activity"&&typeof d?.component=="function")||p.find(d=>typeof d?.component=="function"&&/activity|transcript/i.test(String(d?.id||d?.title||"")))||null;return m!=null&&m.component?{rawAgent:s,ActivityTabComponent:m.component}:null}catch{return null}}function yp(a){const t=a.react,e=t.createElement,o=typeof t?.Component=="function"?class extends t.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?e("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),e("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,l;t.useEffect(()=>{if(!n)return;const b=S=>{S.key==="Escape"&&r()};return window.addEventListener("keydown",b),()=>window.removeEventListener("keydown",b)},[n,r]);const u=t.useMemo(()=>hp(a,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),s=t.useCallback(()=>{},[]),c=t.useCallback(async()=>{},[]),p=t.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),m=t.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:s}},[n?.channelId,n?.opening,s]);if(!n)return null;const d=u?.rawAgent||null,g=u?.ActivityTabComponent||null,y=d?.name||n.name||n.agentKey||"Agente",v=(i=d?.config)!=null&&i.model?`${((l=d?.config)==null?void 0:l.provider)||"goose"} / ${d.config.model}`:"",f=`${d?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return e("div",{"data-nm-activity-drawer":"true",onClick:b=>{b.target===b.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},e("aside",{role:"complementary","aria-label":`Atividade de ${y}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},e("style",null,`
            [data-nm-activity-body="true"] > div { min-height: 100%; }
            [data-nm-activity-body="true"] section[aria-label] {
              position: absolute;
              inset: 0;
              z-index: 5;
              display: flex;
              flex-direction: column;
              min-height: 0;
              height: 100%;
              overflow: hidden;
              background: var(--nm-card);
            }
          `),e("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},d!=null&&d.picture?e("img",{src:d.picture,alt:y,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):e("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},y.slice(0,2).toUpperCase()),e("div",{style:{flex:1,minWidth:0}},e("div",{title:`Atividade de ${y}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${y}`),v&&e("div",{title:v,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},v)),e("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),e("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},g&&d?e(o,{resetKey:f},e(g,{key:`${d.key}:${n.channelId||""}:${n.rootId||""}`,agent:d,conversation:p,initialTranscript:m,close:r,save:c})):e("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${y} neste dispositivo.`))))}}const bp=`
[data-agents-tab="true"] {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  container-type: inline-size;
  container-name: nm-agents;
  --nm-seg-font-size: var(--text-size-sm, 12px);
  --nm-seg-font-size-compact: var(--text-size-xs, 11.5px);
  --nm-seg-font-weight: 500;
  --nm-seg-font-weight-active: 600;
}

[data-agents-tab="true"] .nm-segmented {
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-control, 10px);
  padding: 2px;
  gap: 2px;
}

[data-agents-tab="true"] .nm-segmented .nm-seg-btn {
  padding: 5px 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-size: var(--nm-seg-font-size);
  font-weight: var(--nm-seg-font-weight);
  line-height: 1.25;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

[data-agents-tab="true"] .nm-segmented .nm-seg-btn:hover {
  color: var(--nm-fg);
}

[data-agents-tab="true"] .nm-segmented .nm-seg-btn[data-active="true"] {
  background: var(--nm-selected);
  color: var(--nm-fg);
  font-weight: var(--nm-seg-font-weight-active);
}

[data-agents-tab="true"] .nm-agents-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 14px;
  font-size: 12.5px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agents-summary-stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-width: 0;
  color: var(--text-secondary, var(--nm-fg-secondary));
}

[data-agents-tab="true"] .nm-agents-summary-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agents-top1-pill {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-agents-tab="true"] .nm-agents-filterbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 14px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agents-filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agents-search {
  flex: 1 1 180px;
  min-width: 0;
  width: 100%;
  max-width: 100%;
}

[data-agents-tab="true"] .nm-agents-sort {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
}

[data-agents-tab="true"] .nm-agents-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: var(--nm-radius-pill, 9999px);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.2;
  cursor: pointer;
  white-space: nowrap;
  max-width: 100%;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

[data-agents-tab="true"] .nm-filter-chip:hover {
  background: var(--nm-surface-hover);
  border-color: var(--nm-border-strong);
  color: var(--nm-fg);
}

[data-agents-tab="true"] .nm-filter-chip[data-active="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

[data-agents-tab="true"] .nm-filter-chip:focus-visible {
  outline: 2px solid var(--nm-primary);
  outline-offset: 2px;
}

[data-agents-tab="true"] .nm-filter-chip-count {
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}

[data-agents-tab="true"] .nm-filter-chip[data-active="true"] .nm-filter-chip-count {
  color: inherit;
  opacity: 0.85;
}

[data-agents-tab="true"] .nm-agents-list {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agent-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(168px, 210px) auto;
  grid-template-areas: "main picker actions";
  align-items: center;
  gap: 10px 12px;
  padding: 10px 14px;
  border-top: 1px solid var(--border-primary, var(--nm-border));
  min-width: 0;
  transition: background 0.12s ease;
}

[data-agents-tab="true"] .nm-agent-row:first-child {
  border-top: none;
}

[data-agents-tab="true"] .nm-agent-row:hover {
  background: var(--nm-surface);
}

[data-agents-tab="true"] .nm-agent-main {
  grid-area: main;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agent-layers {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1 1 auto;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agent-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: nowrap;
}

[data-agents-tab="true"] .nm-agent-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary, var(--nm-fg));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

[data-agents-tab="true"] .nm-agent-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--text-secondary, var(--nm-muted));
  white-space: nowrap;
  flex-shrink: 0;
}

[data-agents-tab="true"] .nm-agent-bottom {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px 10px;
  min-width: 0;
  font-size: 12px;
  color: var(--text-secondary, var(--nm-fg-secondary));
}

[data-agents-tab="true"] .nm-agent-model {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  flex: 0 1 auto;
  overflow: hidden;
}

[data-agents-tab="true"] .nm-agent-model-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  color: var(--text-primary, var(--nm-fg));
}

[data-agents-tab="true"] .nm-agent-metrics {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  white-space: nowrap;
}

[data-agents-tab="true"] .nm-agent-picker-wrap {
  grid-area: picker;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  width: 100%;
}

[data-agents-tab="true"] .nm-agent-model-picker {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  padding: 0 8px;
  height: 30px;
  border-radius: 8px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  transition: border-color 0.12s ease;
}

[data-agents-tab="true"] .nm-agent-model-picker:focus-within {
  border-color: var(--nm-primary-border);
}

[data-agents-tab="true"] .nm-agent-model-picker select {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--nm-fg);
  font-size: 12px;
  padding: 4px 0;
  outline: none;
  text-overflow: ellipsis;
  cursor: pointer;
}

[data-agents-tab="true"] .nm-agent-actions-wrap {
  grid-area: actions;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

@container nm-agents (max-width: 720px) {
  [data-agents-tab="true"] .nm-agent-row {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "main actions"
      "picker picker";
    align-items: start;
    gap: 8px 8px;
    padding: 11px 12px;
  }

  [data-agents-tab="true"] .nm-agent-picker-wrap {
    width: 100%;
  }

  [data-agents-tab="true"] .nm-agents-summary {
    padding: 10px 12px;
  }

  [data-agents-tab="true"] .nm-agents-filterbar {
    padding: 10px 12px;
  }
}

@media (max-width: 720px) {
  [data-agents-tab="true"] .nm-agent-row {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "main actions"
      "picker picker";
    align-items: start;
    gap: 8px 8px;
    padding: 11px 12px;
  }

  [data-agents-tab="true"] .nm-agent-picker-wrap {
    width: 100%;
  }

  [data-agents-tab="true"] .nm-agents-summary {
    padding: 10px 12px;
  }

  [data-agents-tab="true"] .nm-agents-filterbar {
    padding: 10px 12px;
  }
}

@container nm-agents (max-width: 420px) {
  [data-agents-tab="true"] .nm-segmented .nm-seg-btn {
    padding: 5px 8px;
    font-size: var(--nm-seg-font-size-compact);
  }
}

@media (max-width: 420px) {
  [data-agents-tab="true"] .nm-segmented .nm-seg-btn {
    padding: 5px 8px;
    font-size: var(--nm-seg-font-size-compact);
  }
}
`;function ui(a){const t=String(a||"").toLowerCase();return t.includes(":free")||t.includes("-free")||t.endsWith("free")}function Nn(a){return String(a||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function jl(a){const t=new Date(a);return`${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,"0")}-${String(t.getUTCDate()).padStart(2,"0")}`}function xp(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);if(!e)return a;const o=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3]));return jl(o+t*864e5)}const kp=5*60*1e3;function wp(a,t,e,o,n,r,i){var l,u;if(!a)return null;const s=[];for(let c=1;c<=n;c++){const p=`${Co}usage_list_p${c}_${o}_${t}_${e}___`;let m=null;try{m=a.getItem(p)}catch{return null}if(!m)return c===1?null:s;try{const d=JSON.parse(m),g=Date.parse(d?.fetched_at||"");if(!Number.isFinite(g)||Math.abs(r-g)>i)return null;const y=Array.isArray((l=d?.data)==null?void 0:l.items)?d.data.items:[];s.push(...y);const v=typeof((u=d?.data)==null?void 0:u.pages)=="number"?d.data.pages:null;if(y.length<o||v!==null&&c>=v)break}catch{return null}}return s}async function Bl(a,t){var e;const o=String(t.token||"").trim();if(!o||o==="connected")return{};if(!$t(o,t.preferMcp))return{};try{const n=t.nowMs??Date.now(),r=jl(n),i=xp(r,-29),l=t.maxPages??5,u=100,s=t.storage!==void 0?t.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=wp(s,i,r,u,l,n,t.cacheTtlMs??kp);if(c!==null)return c.length>0?Kl(c):{};const p=await Ft(a,{getToken:()=>o,storage:s,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:l,pageSize:u}),m=Array.isArray((e=p.data)==null?void 0:e.items)?p.data.items:[];return m.length>0?Kl(m):{}}catch{return{}}}function _p(a){const t=String(a||"").trim();if(!t)return"AG";const e=t.split(/\s+/).filter(Boolean);return e.length>=2?`${e[0].charAt(0)}${e[1].charAt(0)}`.toUpperCase():t.slice(0,2).toUpperCase()}function Rl(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function Sp(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":Math.trunc(a).toLocaleString("pt-BR")}function Np(a,t=Date.now()){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function ci(a){const t=String(a||"").trim();return t?t.replace(/\s*\([^)]*\)\s*$/g,"").trim()||t:"padr\xE3o"}function pi(a,t){return String(a||"").trim().toLowerCase().startsWith("tier/")?"unknown":Da({model:a,groupId:t})}function mi(a,t,e){const o=String(t||"").trim().toLowerCase(),n=String(e||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":Vt[a]||"Outros"}function Kl(a){const t={};for(const e of a||[]){if(!e||typeof e!="object")continue;const o=ur(e.session_id);if(!o||o===pa)continue;const n=Nn(o);if(!n)continue;t[n]||(t[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=t[n];r.requests30d+=1;const i=e.actual_cost??e.total_cost,l=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=l,typeof e.created_at=="string"&&e.created_at.trim()){const u=Date.parse(e.created_at),s=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(u)&&(!Number.isFinite(s)||u>s)&&(r.lastUsedAt=e.created_at)}}return t}function Cp(a,t){if(!t||typeof t!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const e=new Set,o=Nn(a.key),n=Nn(a.name);a.key&&e.add(a.key),o&&e.add(o),n&&e.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&e.add(r.slice(6)),r.startsWith("agent-")&&e.add(r.slice(6)));for(const r of e){const i=t[r];if(i)return i}for(const[r,i]of Object.entries(t)){const l=Nn(r);if(l&&e.has(l))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function Do(a){var t,e;try{const o=((e=(t=a?.agents)==null?void 0:t.snapshot)==null?void 0:e.call(t))||{},n=new Set(Array.isArray(o.running)?o.running.map(l=>String(l?.key||"")):[]),r=new Set,i=[];for(const l of[o.agents,o.running])if(Array.isArray(l))for(const u of l){const s=String(u?.key||"").trim();if(!s||r.has(s))continue;r.add(s);const c=u!=null&&u.config&&typeof u.config=="object"?u.config:{},p=String(u?.name||c?.name||s).trim()||s,m=typeof u?.picture=="string"&&u.picture.trim()?u.picture.trim():void 0;i.push({key:s,pubkey:typeof u?.pubkey=="string"?u.pubkey:void 0,name:p,picture:m,running:n.has(s)||u?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((l,u)=>l.running!==u.running?l.running?-1:1:l.name.localeCompare(u.name,"pt-BR"))}catch{return[]}}function Cn(a){return Do(a).length}function Mp(a,t){const e=a.createElement;return e("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},e("div",{className:"nm-agents-filter-row"},e("input",{type:"search",className:"nm-input nm-agents-search",placeholder:t.searchPlaceholder,"aria-label":t.searchPlaceholder,"data-agent-search":"true",value:t.search,onChange:o=>t.onSearchChange(o.target.value)}),e("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${t.totalCount})`},{id:"online",label:`Online (${t.onlineCount})`},{id:"inactive",label:`Inativo (${t.inactiveCount})`}].map(o=>e("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":t.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":t.statusFilter===o.id?"true":"false",onClick:()=>t.onStatusFilterChange(o.id)},o.label))),e("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:t.sortBy,onChange:o=>t.onSortChange(o.target.value)},e("option",{value:"spend"},"Ordenar: gasto 30 d"),e("option",{value:"name"},"Ordenar: nome"),e("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),e("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},t.chips.map(o=>e("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,e("span",null,o.label),typeof o.count=="number"&&e("span",{className:"nm-filter-chip-count"},`${o.count}`))),t.hasActiveFilters&&e("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:t.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function Wl(a,t){const e=a.react,o=e.createElement,n=yp(a);return function({models:r,disabledModels:i,modelTests:l,onNotify:u,vipPolicy:s,onToggleVipAgent:c,onFailoverAgent:p,agentUsageBySlug:m,renderModelMark:d,hostUI:g,nowMs:y}){const[v,f]=e.useState(()=>Do(a)),[b,S]=e.useState(""),[h,N]=e.useState("all"),[x,M]=e.useState(!1),[k,A]=e.useState("all"),[T,w]=e.useState(!1),[E,D]=e.useState("spend"),[z,I]=e.useState(null),[F,_]=e.useState({}),[U,q]=e.useState(null),[X,C]=e.useState(null),[L,J]=e.useState(!1),ne=e.useCallback(()=>{f(Do(a))},[]);e.useEffect(()=>{ne();const ee=a?.agents;if(typeof ee?.subscribe=="function")try{const K=ee.subscribe(()=>{ne()});return()=>{typeof K=="function"&&K()}}catch{}},[ne]),e.useEffect(()=>{let ee=!0;return ya(a).then(K=>{if(!ee)return;const ue=Oa(),ce=ba({catalogModels:r,groups:t,usageByModel:K.byModel,usageSampleSize:K.sampleSize,liveProbes:l,disabledModels:i,tier:"tier2_balanced",policy:ue}),Ce=ce.bestByTier.tier2_balanced||ce.bestByTier.geral;Ce!=null&&Ce.model&&Ce!=null&&Ce.group&&q({model:Ce.model,group:Ce.group})}).catch(()=>{}),()=>{ee=!1}},[r,i,l]);const V=e.useMemo(()=>{const ee=to(a);return ee.foundNames.length>0||!g?ee:to(g)},[g]),j=e.useMemo(()=>{if(!g||typeof g!="object")return null;const ee=(ce,Ce)=>{try{return ce[Ce]}catch{return}},K=ee(g,"IconButton"),ue=ee(g,"Tooltip");return typeof K!="function"&&typeof ue!="function"?null:{IconButton:typeof K=="function"?K:void 0,Tooltip:typeof ue=="function"?ue:void 0}},[g]),te=m??{},se=e.useMemo(()=>{const ee=new Set(i||[]),K=(r||[]).filter(ue=>ue?.id&&!ee.has(ue.id)).map(ue=>({id:String(ue.id),group:String(ue.primaryGroup||Array.isArray(ue.groups)&&ue.groups[0]||"")}));return K.length>0?K:Object.values(t||{}).map(ue=>({id:ue.defaultModel,group:ue.id}))},[r,i]),ie=e.useMemo(()=>v.map(ee=>{const K=Cp(ee,te),ue=K.cost30dUsd>0||K.requests30d>0||!!K.lastUsedAt,ce=pi(ee.model,ee.provider),Ce=ee.model.toLowerCase().startsWith("tier/")||ee.provider.toLowerCase()==="nexusmind_router"?"router":ce,Pe=mi(ce,ee.model,ee.provider),lt=K.lastUsedAt?Date.parse(K.lastUsedAt):NaN;return{agent:ee,usage:K,hasUsage:ue,brand:ce,providerBucket:Ce,providerLabel:Pe,lastUsedMs:Number.isFinite(lt)?lt:0}}),[v,te]),pe=e.useMemo(()=>{const ee=new Map;for(const K of ie){const ue=ee.get(K.providerBucket);ue?ue.count+=1:ee.set(K.providerBucket,{key:K.providerBucket,brand:K.brand,label:K.providerLabel,count:1,sampleModel:K.agent.model})}return Array.from(ee.values()).sort((K,ue)=>ue.count!==K.count?ue.count-K.count:K.label.localeCompare(ue.label,"pt-BR"))},[ie]),fe=e.useMemo(()=>{const ee=b.trim().toLowerCase();return ie.filter(K=>{const{agent:ue,hasUsage:ce,providerBucket:Ce,providerLabel:Pe}=K;return!(h==="online"&&!ue.running||h==="inactive"&&ue.running||x&&!ce||k!=="all"&&Ce!==k||T&&!ui(ue.model)||ee&&!ue.name.toLowerCase().includes(ee)&&!ue.model.toLowerCase().includes(ee)&&!ue.provider.toLowerCase().includes(ee)&&!Pe.toLowerCase().includes(ee))}).sort((K,ue)=>E==="name"?K.agent.name.localeCompare(ue.agent.name,"pt-BR"):E==="last_used"?ue.lastUsedMs!==K.lastUsedMs?ue.lastUsedMs-K.lastUsedMs:ue.usage.cost30dUsd!==K.usage.cost30dUsd?ue.usage.cost30dUsd-K.usage.cost30dUsd:K.agent.name.localeCompare(ue.agent.name,"pt-BR"):ue.usage.cost30dUsd!==K.usage.cost30dUsd?ue.usage.cost30dUsd-K.usage.cost30dUsd:ue.usage.requests30d!==K.usage.requests30d?ue.usage.requests30d-K.usage.requests30d:K.agent.running!==ue.agent.running?K.agent.running?-1:1:K.agent.name.localeCompare(ue.agent.name,"pt-BR"))},[ie,b,h,x,k,T,E]),R=b.trim().length>0||h!=="all"||x||k!=="all"||T,P=e.useMemo(()=>fe.filter(ee=>ee.hasUsage),[fe]),H=e.useMemo(()=>fe.filter(ee=>!ee.hasUsage),[fe]),G=!R&&E==="spend"&&P.length>0&&H.length>0,ae=G?P:fe,de=G?H:[],ye=L,be=e.useMemo(()=>v.filter(ee=>ui(ee.model)).length,[v]),he=e.useMemo(()=>v.filter(ee=>ee.running).length,[v]),Ne=Math.max(0,v.length-he),De=e.useMemo(()=>ie.filter(ee=>ee.hasUsage).length,[ie]),W=e.useMemo(()=>ie.reduce((ee,K)=>ee+K.usage.cost30dUsd,0),[ie]),me=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],ze=ee=>{const K=String(ee||"").toLowerCase();return/\biris\b/.test(K)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(K)&&!/arquit/.test(K)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(K)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(K)?"tier/fast":"tier/code"},Ze=(ee,K,ue)=>{if(String(ee||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const ce=se.find(Ce=>Ce.id===ee);if(ce!=null&&ce.group)return ce.group;if(K&&ee===K&&ue)return ue},Fe=ee=>{const K=Object.values(t||{}),ue=K.find(ce=>ce?.platformKey===ee&&ce?.defaultKey)||K.find(ce=>ce?.platformKey===ee);return ue?.id||null},O=ee=>{const K=String(ee||"").toLowerCase();if(K.startsWith("tier/"))return"nexusmind_router";const ue=se.find(ce=>ce.id===ee);return ue!=null&&ue.group?ue.group:K.includes("grok")?Fe("grok")||"nexusmind_openai":K.includes("gemini")?Fe("gemini")||Fe("antigravity")||"nexusmind_openai":K.includes("thinking")||K.includes("antigravity")?Fe("antigravity")||"nexusmind_openai":K.includes("claude")?Fe("anthropic")||"nexusmind_openai":Fe("openai")||Object.keys(t||{})[0]||"nexusmind_openai"},[ve,xe]=e.useState(!1),we=async()=>{const ee=a?.agents;if(typeof ee?.save!="function"){u({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}xe(!0);let K=0;try{const ue=Do(a);for(const ce of ue){const Ce=ze(ce.name);if(ce.provider.toLowerCase()==="nexusmind_router"&&ce.model.toLowerCase()===Ce)continue;const Pe={...ce.config&&typeof ce.config=="object"?ce.config:{},provider:"nexusmind_router",model:Ce};try{await ee.save(ce.key,{config:Pe}),K+=1}catch{}}ne(),u({type:"success",text:K>0?`${K} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{xe(!1)}},Ve=async(ee,K,ue)=>{var ce,Ce;const Pe=a?.agents;if(typeof Pe?.save!="function"){u({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const lt=ue||O(K);I(ee.key);try{const Qe=Do(a).find($e=>$e.key===ee.key)||ee,Ke={...Qe.config&&typeof Qe.config=="object"?Qe.config:{},provider:lt,model:K};await Pe.save(ee.key,{config:Ke}),ne(),u({type:"success",text:`${ee.name} atualizado para ${K} (${lt.replace("nexusmind_","")}).`});try{(Ce=(ce=a?.notifications)==null?void 0:ce.notify)==null||Ce.call(ce,{title:"NexusMind Gateway",body:`${ee.name} \u2192 ${K}`})}catch{}}catch(Qe){u({type:"error",text:`Falha ao atualizar ${ee.name}: ${Qe?.message||Qe}`})}finally{I(null)}},_e=()=>{var ee,K;try{(K=(ee=a?.navigation)==null?void 0:ee.open)==null||K.call(ee,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},Le=(ee,K,ue=16)=>{if(ue===16&&typeof d=="function")return d(ee,K);const ce=pi(ee,K),Ce=mi(ce,ee,K),Pe=String(ee||"").toLowerCase().startsWith("tier/")||String(K||"").toLowerCase()==="nexusmind_router";return st(e,{brand:ce,model:Pe?Ce:ee,groupId:K,groupLabel:Ce,size:ue,hostIcons:V,title:Ce})},Je=ee=>{const{agent:K,usage:ue}=ee,ce=z===K.key,Ce=ui(K.model),Pe=F[K.key]??K.model,lt=Ze(Pe,K.model,K.provider),Qe=!!(Pe&&Pe!==K.model),Ke=!!(s&&ua(K.name,s)),$e=!!(U&&!Ke&&K.model!==U.model),ea=Le(K.model,K.provider,16),jt=pi(Pe,lt),ta=mi(jt,Pe,lt),Dt=String(Pe||"").toLowerCase().startsWith("tier/")||String(lt||"").toLowerCase()==="nexusmind_router",Na=st(e,{brand:jt,model:Dt?ta:Pe,groupId:lt,groupLabel:ta,size:16,hostIcons:V,title:ta}),aa=Rl(ue.cost30dUsd),ut=Sp(ue.requests30d),Bt=Np(ue.lastUsedAt,y);return o("div",{key:K.key,className:"nm-agent-row",role:"listitem","data-agent-row":K.key},o("div",{className:"nm-agent-main"},K.picture?o("img",{src:K.picture,alt:K.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},_p(K.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:K.name},K.name),Ke&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":K.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:K.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),K.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},ea?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},ea):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":K.key,title:K.model},K.model),Ce&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":K.key,title:ue.requests30d>0?`${aa} em 30 d (${ut} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ue.cost30dUsd>0?600:400,color:ue.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},aa),o("span",{className:"nm-num","data-agent-last-used":K.key,title:ue.lastUsedAt?`\xDAltimo uso: ${ue.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},Bt))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":K.key,"data-agent-picker-brand":jt},o("span",{"data-agent-picker-mark":K.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Na),o("select",{"data-agent-model-select":K.key,"aria-label":`Modelo de ${K.name}`,title:Pe,value:Pe,onChange:at=>_(Rt=>({...Rt,[K.key]:at.target.value}))},!me.some(at=>at.id===K.model)&&!se.some(at=>at.id===K.model)&&o("option",{key:"__current",value:K.model},ci(K.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},me.map(at=>o("option",{key:at.id,value:at.id},ci(at.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},se.slice(0,80).map(at=>o("option",{key:at.id,value:at.id},ci(at.id)))))),Qe&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":K.key,onClick:()=>Ve(K,Pe),disabled:ce,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},ce?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":K.key},mt(e,{kind:"test","aria-label":`Atividade de ${K.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${K.name}`,hostUI:j,onClick:()=>{C({agentKey:K.key,pubkey:K.pubkey,name:K.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":K.key}}),c&&s&&mt(e,{kind:"vip","aria-label":Ke?`Remover prote\xE7\xE3o VIP de ${K.name}`:`Proteger ${K.name} como VIP`,title:Ke?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:Ke,hostUI:j,onClick:()=>c(K.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":K.key}}),p&&mt(e,{kind:"power","aria-label":`Failover de ${K.name}`,title:`Failover \u2014 trocar modelo de ${K.name} respeitando isolamento VIP`,disabled:ce,busy:ce,hostUI:j,onClick:async()=>{I(K.key);try{await p(K.key),ne()}finally{I(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":K.key}}),$e&&mt(e,{kind:"qualify","aria-label":`Usar modelo #1 em ${K.name}`,title:`Usar #1 (${U.model})`,disabled:ce,busy:ce,hostUI:j,onClick:()=>Ve(K,U.model,U.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":K.key}}))))},He=[{id:"used-30d",label:"Com uso em 30 d",count:De,active:x,onClick:()=>M(ee=>!ee),dataAttrs:{"data-agent-filter-used30d":"true"}},...be>0?[{id:"only-free",label:"S\xF3 :free",count:be,active:T,onClick:()=>w(ee=>!ee),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...pe.map(ee=>({id:`prov:${ee.key}`,label:ee.label,count:ee.count,icon:st(e,{brand:ee.brand,model:ee.key==="router"?ee.label:ee.sampleModel,groupLabel:ee.label,size:14,hostIcons:V,title:ee.label}),active:k===ee.key,onClick:()=>A(K=>K===ee.key?"all":ee.key),dataAttrs:{"data-agent-provider-chip":ee.key}}))],Xe=()=>{S(""),N("all"),M(!1),A("all"),w(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},kn),o("style",{"data-nm-agents-v5":"true"},bp),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${v.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${he} online`),W>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},Rl(W))):v.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),be>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${be} usando :free`),U&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${U.model}`},`#1 ${U.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:ve,onClick:we,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},ve?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:ne,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:_e,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),Mp(e,{search:b,onSearchChange:S,searchPlaceholder:"Buscar agente ou modelo",statusFilter:h,onStatusFilterChange:N,totalCount:v.length,onlineCount:he,inactiveCount:Ne,sortBy:E,onSortChange:D,chips:He,hasActiveFilters:R,onClearFilters:Xe}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},ae.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},v.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):ae.map(Je)),de.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":ye?"true":"false",onClick:()=>J(ee=>!ee),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${de.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},ye?"Ocultar":"Mostrar")),ye&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},de.map(Je)))),o(n,{target:X,onClose:()=>C(null)}))}}function gi(a){const t=a.errorCause||a.reason||"",e=_o(t,a.httpStatus),o=a.errorCause?a.errorCause:mr(a.errorKind,a.reason,e);return a.errorKind!=="unknown"&&a.errorKind!=="ok"?{badge:e?`HTTP ${e} \xB7 ${a.errorKind}`:a.errorKind,detail:o}:e?{badge:`HTTP ${e}`,detail:o}:/manual/i.test(t)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const Gl={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},Vl={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},Jl="nexusmind_quarantine_v1",Ql="nexusmind_failover_log_v1",Hl="nexusmind_autopilot_cfg_v1",Ap="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function Mn(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Hl);if(!e)return{...Gl};const o=JSON.parse(e);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...Gl}}}function Tp(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,Hl,JSON.stringify(a))}catch{}}function Qt(a=Date.now()){var t,e;try{const o=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Jl);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,l]of Object.entries(n)){const u=Date.parse(l?.expiresAt||"");Number.isFinite(u)&&u>a&&(r[i]=l)}return r}catch{return{}}}function fi(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,Jl,JSON.stringify(a))}catch{}}function Xl(a,t,e,o,n,r=Date.now()){const i=Ta(e,o),l=Vl[i]||Vl.unknown,u=Qt(r),s=u[a],c={model:a,group:t,reason:String(e||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+l).toISOString(),hitCount:(s?.hitCount||0)+1,lastAgent:n||s?.lastAgent};return u[a]=c,fi(u),c}function vi(a){if(!a)return fi({}),{};const t=Qt();return delete t[a],fi(t),t}function qo(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Ql);if(!e)return[];const o=JSON.parse(e);return Array.isArray(o)?o:[]}catch{return[]}}async function Yl(a,t){var e,o;const n=qo(),r=[t,...n].slice(0,60);try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Ql,JSON.stringify(r))}catch{}const i=a?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(Ap,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function Zl(a){var t,e,o,n,r;const i=a.vipPolicy||da(),l=a.qualityBench||Wa(),u=a.quarantines||Qt(),s=a.disabledModels||[],c=ua(a.agentName,i),p=String(a.currentModel||"").trim().toLowerCase(),m=h=>!!u[h],d=h=>{const N=l[h];return!!(N&&!N.online)};if(c){const h=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(k=>{if(!k||ft(k)||k.toLowerCase()===p)return!1;const A=Tt(k,a.groups);return!(Ra(k,A?.id,i,s)==="blocked"||m(k)||d(k))}),N=k=>k.sort((A,T)=>{const w=l[A],E=l[T],D=(w!=null&&w.toolCallOk?50:0)+(w?.qualityScore??0);return(E!=null&&E.toolCallOk?50:0)+(E?.qualityScore??0)-D}),x=h.filter(k=>!Wt(k));if(x.length>0){N(x);const k=x[0],A=Tt(k,a.groups);return{ok:!0,isVip:!0,model:k,group:A?.id||"nexusmind_anthropic",score:((t=l[k])==null?void 0:t.qualityScore)??95,reason:`Failover VIP pago para ${a.agentName}: ${k} (${A?.id||"vip"}).`}}const M=(((e=a.rankingSnapshot)==null?void 0:e.models)||[]).filter(k=>{var A;const T=String(k?.model||"").trim();if(!T||T.toLowerCase()===p||ft(T)||Wt(T)||k.isDisabled||k.online===!1||m(T)||d(T))return!1;const w=k.group||((A=Tt(T,a.groups))==null?void 0:A.id);if(Ra(T,w,i,s)==="blocked")return!1;const E=l[T];return!!(k.evalApproved===!0||k.toolCallOk===!0||E&&E.online&&E.toolCallOk===!0)}).sort((k,A)=>(A.score||0)-(k.score||0));if(M.length>0){const k=M[0];return{ok:!0,isVip:!0,model:k.model,group:k.group||((o=Tt(k.model,a.groups))==null?void 0:o.id)||"nexusmind_openai",score:k.score??90,reason:`Failover VIP (pago alternativo) para ${a.agentName}: ${k.model}.`}}if(h.length>0){N(h);const k=h[0],A=Tt(k,a.groups);return{ok:!0,isVip:!0,model:k,group:A?.id||"nexusmind_openai",score:((n=l[k])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${a.agentName}: ${k}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${a.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const g=[],y=new Set,v=(h,N,x,M)=>{var k;const A=String(h||"").trim();if(!A||y.has(A.toLowerCase())||A.toLowerCase()===p||ft(A))return;y.add(A.toLowerCase());const T=N||((k=Tt(A,a.groups))==null?void 0:k.id)||"nexusmind_openai";if(Ra(A,T,i,s)!=="auto"||m(A)||d(A))return;const w=l[A],E=!!(M===!0||w&&w.online&&w.toolCallOk===!0);if(w&&w.toolCallOk===!1)return;const D=E?40:0,z=w?w.qualityScore*.65+x*.35:x;g.push({model:A,group:T,score:Number((z+D).toFixed(1)),toolCallOk:w?w.toolCallOk:E?!0:null,evalApproved:E})};for(const h of((r=a.rankingSnapshot)==null?void 0:r.models)||[])h.isDisabled||h.online===!1||v(h.model,h.group,h.score,!!(h.evalApproved??h.toolCallOk));const f=g.some(h=>h.evalApproved);if(!f)for(const h of Object.values(a.groups))h!=null&&h.defaultModel&&v(h.defaultModel,h.id,65,!1);const b=f?g.filter(h=>h.evalApproved):g;b.sort((h,N)=>h.evalApproved!==N.evalApproved?h.evalApproved?-1:1:h.toolCallOk===!0!=(N.toolCallOk===!0)?h.toolCallOk===!0?-1:1:N.score-h.score);const S=b[0];return S?{ok:!0,isVip:!1,model:S.model,group:S.group,score:S.score,reason:`Failover Eval-First para ${a.agentName}: ${S.model} (${S.group}, score ${S.score}${S.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${a.agentName}.`}}async function zp(a,t,e,o,n){if(!o.ok||!o.model)return o;const r=a?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(l=>!l.isDisabled&&l.online!==!1&&(l.evalApproved===!0||l.toolCallOk===!0)).filter(l=>e?l.accessMode!=="blocked":l.accessMode==="auto"||!l.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const l=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${t} (${e?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),u=String(l?.choice||l?.decision||l?.option||"").toLowerCase(),s=i.find(c=>u.includes(String(c.model||"").toLowerCase()));if(s&&s.model!==o.model)return{...o,model:s.model,group:s.group,score:s.score,reason:`${o.reason} [Decision API \u2192 ${s.model}]`}}catch{}return o}async function Uo(a,t,e){var o,n,r,i,l;const u=a?.agents,s=((o=u?.snapshot)==null?void 0:o.call(u))||{},c=[...s.running||[],...s.agents||[]],p=String(e.agentKeyOrName||"").trim().toLowerCase(),m=c.find(w=>String(w?.key||"").toLowerCase()===p||String(w?.name||"").toLowerCase()===p||String(w?.name||"").toLowerCase().includes(p)),d=m?.name||e.agentKeyOrName,g=m?.key||e.agentKeyOrName,y=((n=m?.config)==null?void 0:n.model)||null,v=((r=m?.config)==null?void 0:r.provider)||((i=Tt(y||"",t))==null?void 0:i.id)||"nexusmind_openai",f=e.vipPolicy||da(),b=ua(d,f),S=_o(e.errorText,e.httpStatus),h=e.errorText?Ta(e.errorText,S):"unknown",N=mr(h,e.errorText||"Failover acionado manualmente",S);if(String(v).toLowerCase()==="nexusmind_router"||String(y||"").toLowerCase().startsWith("tier/")){const w={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:d,isVip:b,fromModel:y,toModel:y,toGroup:"nexusmind_router",reason:e.errorText||"Roteador local ativo",httpStatus:S,errorKind:h,errorCause:N,trigger:e.trigger,applied:!1,wokeAgent:!1,note:`${d} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${y}); failover tratado in-flight.`};return await Yl(a,w),w}y&&e.errorText&&Xl(y,v,e.errorText,e.httpStatus,d);let x=Zl({agentName:d,currentModel:y,rankingSnapshot:e.rankingSnapshot,vipPolicy:f,qualityBench:e.qualityBench,disabledModels:e.disabledModels,groups:t});x=await zp(a,d,b,x,e.rankingSnapshot);let M=!1,k=!1,A=x.reason;if(x.ok&&x.model&&m&&typeof u?.save=="function")try{const w={...m.config&&typeof m.config=="object"?m.config:{},model:x.model,provider:x.group||"nexusmind_openai"};if(await u.save(m.key,{config:w}),M=!0,e.wakeAfter&&typeof u?.wake=="function")try{await u.wake(m.key),k=!0}catch{}if(e.notify&&typeof((l=a?.notifications)==null?void 0:l.send)=="function")try{a.notifications.send({title:b?`Failover VIP \xB7 ${d}`:`Failover Autom\xE1tico \xB7 ${d}`,body:`${y||"anterior"} \u2192 ${x.model} (${h})`})}catch{}}catch(w){A=`Falha ao salvar agente: ${w?.message||w}`}else m||(A=`Agente '${e.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const T={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:d,isVip:b,fromModel:y,toModel:x.model,toGroup:x.group,reason:e.errorText||"Failover acionado manualmente",httpStatus:S,errorKind:h,errorCause:N,trigger:e.trigger,applied:M,wokeAgent:k,note:A};await Yl(a,T);try{const w=globalThis;typeof w?.dispatchEvent=="function"&&typeof w?.CustomEvent=="function"&&w.dispatchEvent(new w.CustomEvent("nexusmind.failover.completed",{detail:T}))}catch{}return T}function ed(a){var t,e,o,n,r;const i=[],l=(e=(t=a?.relay)==null?void 0:t.snapshot)==null?void 0:e.call(t),u=(o=l?.session)==null?void 0:o.agentActivity;if(!u||typeof u!="object")return i;const s=((r=(n=a?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...s.running||[],...s.agents||[]],p=new Map;for(const d of c)d!=null&&d.pubkey&&p.set(String(d.pubkey).toLowerCase(),d),d!=null&&d.key&&p.set(String(d.key).toLowerCase(),d);const m=u instanceof Map?Array.from(u.entries()):Object.entries(u);for(const[d,g]of m){const y=Array.isArray(g)?g:g&&typeof g=="object"?[g]:[];for(const v of y){const f=String(v?.error||v?.statusText||v?.message||"");if(!(v?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(f))||!f)continue;const b=Ta(f);if(b==="ok"||b==="unknown")continue;const S=String(v?.agentPubkey||v?.pubkey||d||"").toLowerCase(),h=p.get(S),N=h?.key||d,x=h?.name||v?.agentName||d,M=String(v?.turnId||v?.id||v?.updatedAt||""),k=`${N}:${b}:${M||f.slice(0,48)}`;i.push({agentKey:N,agentName:x,errorText:f.slice(0,220),errorKind:b,signature:k})}}return i}function td(a={}){const t=String(a.monitorHealth||"").trim().toLowerCase(),e=a.routerHealth,o=a.profileStatus,n=a.dashboardStatus,r=Number(a.modelsCount||0);return t==="critical"||t==="down"||t==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:e&&e.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||a.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:t==="warning"||t==="degraded"||e&&typeof e.openCircuits=="number"&&e.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||a.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:t==="healthy"||t==="ok"||e?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function ad(a,t){const e=a.createElement;return e("span",{className:"nm-health-pill","data-health":t.state,"data-tone":t.tone,title:t.title||t.label},e("i",{className:"nm-led","data-tone":t.tone,"aria-hidden":"true"}),e("span",null,t.label))}function od(a,t){var e,o;const n=a.createElement,r=(e=t.hostUI)==null?void 0:e.PanelHeader,i=(o=t.hostUI)==null?void 0:o.Tabs,l=t.tabVariant??"segmented",u=typeof i=="function"&&t.tabsStyle!=="v3",s=t.tabs.map(g=>({value:g.id,label:g.count!==void 0&&g.count!==null&&g.count!==""?`${g.label} (${g.count})`:g.label,disabled:g.disabled})),c=u?n(i,{value:t.activeTab,items:s,label:t.navLabel??t.title,onValueChange:t.onTabChange,variant:l}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":t.navLabel??t.title,"data-variant":l},t.tabs.map(g=>{const y=t.activeTab===g.id,v=g.count!==void 0&&g.count!==null&&g.count!=="";return n("button",{key:g.id,type:"button",role:"tab","aria-selected":y?"true":"false",className:"nm-tab","data-active":y?"true":"false",disabled:!!g.disabled,onClick:()=>t.onTabChange(g.id)},g.label,v?n("span",{className:"nm-tab-count nm-num"},String(g.count)):null)})),p=n("span",{className:"nm-brand"},t.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},t.icon):null,n("span",{className:"nm-shell-title"},t.title),t.statusBadge??null),m=typeof r=="function"?n(r,{title:p,actions:t.actions,variant:t.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},t.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},t.icon):null,n("h1",{className:"nm-shell-title"},t.title),t.statusBadge??null),t.actions?n("div",{className:"nm-shell-actions"},t.actions):null),d=u?n("div",{className:"nm-shell-nav-wrap"},c):c;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":u?"true":"false"},m,d,t.banner??null,n("div",{className:"nm-shell-body"},t.children))}const Ip="https://nexusmind.digital",An=`${Ip}/redeem`,nd="overview";function hi(a){const t=Number.isFinite(a)?a:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(t).replace(/\u00a0/g," ")}function rd(a={}){const t=Number(a.activeModelsCount||0),e=Number(a.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:t>0?t:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:e>0?e:void 0},...a.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function id(a,t){const e=a.createElement;return e("div",{className:"nm-status-border","data-status":t.status,"data-pulse":t.pulse?"true":"false",role:t.ariaLabel?"region":void 0,"aria-label":t.ariaLabel,style:t.padding?{padding:t.padding}:void 0},t.children)}function ao(a,t){const e=a.createElement,o=t.kind??"custom",n=t.tone??"neutral";return e("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:t.title??`${t.label}: ${t.value}`},e("span",{className:"nm-metric-chip-label"},t.label),e("span",{className:"nm-metric-chip-val"},t.value))}function yi(a="accent"){switch(a){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function sd(a,t){const e=a.createElement,o=Math.max(40,t.width??112),n=Math.max(16,t.height??28),r=2,i=(t.values||[]).filter(f=>typeof f=="number"&&Number.isFinite(f)),l=yi(t.tone);if(i.length===0)return e("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":t.ariaLabel??"Sem dados"},e("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const u=Math.min(...i),s=Math.max(...i)-u||1,c=o-r*2,p=n-r*2,m=i.map((f,b)=>{const S=i.length===1?o/2:r+b/(i.length-1)*c,h=r+(1-(f-u)/s)*p;return[Number(S.toFixed(2)),Number(h.toFixed(2))]}),d=m.map(([f,b],S)=>`${S===0?"M":"L"}${f} ${b}`).join(" "),g=m[m.length-1],y=m[0],v=m.length>1?`${d} L${g[0]} ${n-r} L${y[0]} ${n-r} Z`:"";return e("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":t.ariaLabel??"Tend\xEAncia"},v&&e("path",{d:v,fill:l,fillOpacity:.14}),m.length>1&&e("path",{d,fill:"none",stroke:l,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),e("circle",{cx:g[0],cy:g[1],r:2.3,fill:l}))}let $p=0;function ld(a,t){const e=a.createElement,o=Math.max(120,t.width??360),n=Math.max(64,t.height??110),r=6,i=8,l=(t.points||[]).filter(x=>x&&typeof x.value=="number"&&Number.isFinite(x.value)),u=yi(t.tone),s=t.formatValue??(x=>String(x));if(l.length===0)return e("div",{className:"nm-area-chart","data-empty":"true"},e("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=l.map(x=>x.value),p=Math.min(...c),m=Math.max(...c),d=m-p||1,g=o-r*2,y=n-i*2,v=l.map((x,M)=>{const k=l.length===1?o/2:r+M/(l.length-1)*g,A=i+(1-(x.value-p)/d)*y;return[Number(k.toFixed(2)),Number(A.toFixed(2)),x]}),f=v.map(([x,M],k)=>`${k===0?"M":"L"}${x} ${M}`).join(" "),b=v[0],S=v[v.length-1],h=v.length>1?`${f} L${S[0]} ${n-i} L${b[0]} ${n-i} Z`:"",N=`nm-area-grad-${++$p}`;return e("div",{className:"nm-area-chart"},e("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":t.ariaLabel??"Gr\xE1fico de \xE1rea"},e("defs",null,e("linearGradient",{id:N,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",style:{stopColor:u,stopOpacity:.24}}),e("stop",{offset:"100%",style:{stopColor:u,stopOpacity:0}}))),[0,.5,1].map((x,M)=>e("line",{key:M,x1:r,y1:Number((i+x*y).toFixed(2)),x2:o-r,y2:Number((i+x*y).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),h&&e("path",{d:h,fill:`url(#${N})`}),v.length>1&&e("path",{d:f,fill:"none",stroke:u,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),v.map(([x,M,k],A)=>e("circle",{key:`${k.label}-${A}`,cx:x,cy:M,r:A===v.length-1?3.5:2,fill:A===v.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":u,stroke:A===v.length-1?u:void 0,style:A===v.length-1?{strokeWidth:2}:void 0}))),e("div",{className:"nm-area-chart-axis"},e("span",null,l[0].label),e("span",null,`m\xEDn ${s(p)} \xB7 m\xE1x ${s(m)}`),e("span",null,l[l.length-1].label)))}function Tn(a,t){const e=a.createElement,o=t.items||[];if(o.length===0)return e("div",{className:"nm-bar-list","data-empty":"true"},e("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(t.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return e("div",{className:"nm-bar-list",role:"list","aria-label":t.ariaLabel??"Lista de barras"},o.map((r,i)=>{const l=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),u=yi(r.tone);return e("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},e("div",{className:"nm-bar-list-head"},e("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,e("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),e("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},e("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?e("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),e("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},e("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),e("rect",{x:0,y:0,width:Number(l.toFixed(2)),height:6,rx:3,fill:u})))}))}let bi=0;function oo(a){bi+=1;const t=String(a||"").replace(/[^a-zA-Z0-9_-]/g,"");return t?`nm-trend-grad-${t}-${bi}`:`nm-trend-grad-${bi}`}function Fp(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":a==="danger"?"var(--nm-danger)":a==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function xi(a){const t=a.createElement;return function(e){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=typeof a.useMemo=="function"?a.useMemo(()=>oo(r),[]):oo(r),[l,u]=a.useState(null),s=(e.points||[]).filter(P=>P&&typeof P.value=="number"&&Number.isFinite(P.value));if(s.length===0)return t("div",{className:"ov-chart-empty",...e.wrapperAttr||{}},e.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,e.width??680),p=Math.max(80,e.height??160),m=6,d=6,g=18,y=18,v=c-m-d,f=p-g-y,b=e.accentColor||Fp(e.tone),S=e.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",h=e.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",N=e.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",x=e.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",M=e.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",k=s.map(P=>P.value),A=typeof e.avgValue=="number"&&Number.isFinite(e.avgValue)&&e.avgValue>0?e.avgValue:null,T=Math.max(...k,A??0,.01),w=s.map((P,H)=>{const G=s.length===1?m+v/2:m+H/(s.length-1)*v,ae=g+f-P.value/T*f;return{x:G,y:ae,pt:P}}),E=w[w.length-1],D=!!(E!=null&&E.pt.isPartialToday&&w.length>=2),z=D?w.slice(0,-1):w,I=D?w[w.length-2]:null,F=D?E:null,_=z.map((P,H)=>`${H===0?"M":"L"}${P.x.toFixed(1)},${P.y.toFixed(1)}`).join(" "),U=z.length>0?z:w,q=(g+f).toFixed(1),X=U.length>=2?`${U.map((P,H)=>`${H===0?"M":"L"}${P.x.toFixed(1)},${P.y.toFixed(1)}`).join(" ")} L${U[U.length-1].x.toFixed(1)},${q} L${U[0].x.toFixed(1)},${q} Z`:"",C=A!==null?g+f-A/T*f:null,L=l!==null&&l>=0&&l<w.length?l:null,J=L!==null?w[L]:null,ne=w.length-1,V=L!==null?L:ne,j=w[V],te="var(--ov-fg, var(--nm-fg, var(--text-primary)))",se=P=>H=>{const G=H?.key;G==="ArrowLeft"?(typeof H?.preventDefault=="function"&&H.preventDefault(),u(Math.max(0,P-1))):G==="ArrowRight"?(typeof H?.preventDefault=="function"&&H.preventDefault(),u(Math.min(w.length-1,P+1))):G==="Home"?(typeof H?.preventDefault=="function"&&H.preventDefault(),u(0)):G==="End"?(typeof H?.preventDefault=="function"&&H.preventDefault(),u(w.length-1)):G==="Escape"&&(typeof H?.preventDefault=="function"&&H.preventDefault(),u(null))},ie=((o=s[0])==null?void 0:o.label)||"",pe=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",fe=E!=null&&E.pt.isPartialToday?"hoje, parcial":E?.pt.label||"",R=s.length>1?v/(s.length-1):v;return t("div",{className:"ov-chart-wrap","data-active-index":L!==null?String(L):"",style:{position:"relative",display:"flex",flexDirection:"column",gap:e.fixedReadout?"10px":"0px",width:"100%",minWidth:0},onMouseLeave:()=>u(null),...e.wrapperAttr||{}},e.fixedReadout&&j&&t("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":L!==null?"hover":"default","data-readout-index":String(V),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:M,border:`1px solid ${x}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},t("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:te,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},j.pt.tooltipTitle||(j.pt.isPartialToday?`${j.pt.label} (hoje, parcial)`:j.pt.label)),t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},t("span",{"data-sync-metric":e.readoutMetricId||"value",style:{display:"inline-flex",alignItems:"center",gap:"6px",color:te,whiteSpace:"nowrap"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:b,display:"inline-block",flexShrink:0}}),e.readoutMetricLabel?t("span",{style:{color:N}},e.readoutMetricLabel):null,t("strong",{"data-sync-metric-value":e.readoutMetricId||"value",style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},j.pt.tooltipValue||String(j.pt.value))))),!e.fixedReadout&&J&&t("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:M,border:`1px solid ${x}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},t("div",{style:{fontWeight:600}},J.pt.tooltipTitle||(J.pt.isPartialToday?`${J.pt.label} (hoje, parcial)`:J.pt.label)),J.pt.tooltipValue&&t("div",null,J.pt.tooltipValue),J.pt.tooltipSub&&t("div",{style:{color:N,fontSize:"11px"}},J.pt.tooltipSub)),t("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${p}`,role:"img","aria-label":e.ariaLabel||"Gr\xE1fico de tend\xEAncia"},t("defs",null,t("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:b,stopOpacity:.22}}),t("stop",{offset:"100%",stopOpacity:0,style:{stopColor:b,stopOpacity:0}}))),t("line",{x1:m,y1:g+f,x2:c-d,y2:g+f,stroke:h,style:{strokeWidth:1}}),X&&t("path",{d:X,fill:`url(#${i})`}),C!==null&&t("g",{"data-avg-line":"true"},t("line",{x1:m,y1:C.toFixed(1),x2:c-d,y2:C.toFixed(1),stroke:N,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),e.avgLabel&&t("text",{x:(c-d-6).toFixed(1),y:Math.max(12,C-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:N}},e.avgLabel)),_&&t("path",{d:_,fill:"none",stroke:b,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),I&&F&&t("g",{"data-partial-today-segment":"true"},t("line",{x1:I.x.toFixed(1),y1:I.y.toFixed(1),x2:F.x.toFixed(1),y2:F.y.toFixed(1),stroke:b,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),t("circle",{cx:F.x.toFixed(1),cy:F.y.toFixed(1),r:"4",fill:S,stroke:b,style:{strokeWidth:2}})),!D&&E&&t("circle",{cx:E.x.toFixed(1),cy:E.y.toFixed(1),r:"4",fill:S,stroke:b,style:{strokeWidth:2}}),J&&t("g",null,t("line",{x1:J.x.toFixed(1),y1:g,x2:J.x.toFixed(1),y2:g+f,stroke:x,style:{strokeWidth:1,strokeDasharray:"2 2"}}),t("circle",{cx:J.x.toFixed(1),cy:J.y.toFixed(1),r:"4.5",fill:b,stroke:S,style:{strokeWidth:2}})),w.map((P,H)=>t("rect",{key:P.pt.id||`${P.pt.label}-${H}`,"data-area-hit-index":String(H),x:Math.max(0,P.x-R/2).toFixed(1),y:0,width:Math.max(10,R).toFixed(1),height:p,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>u(H),onFocus:()=>u(H),onKeyDown:se(H),tabIndex:0,"aria-label":P.pt.tooltipValue?`${P.pt.tooltipTitle||P.pt.label}: ${P.pt.tooltipValue}`:P.pt.label}))),t("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:N,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},t("span",null,ie),pe?t("span",null,pe):null,t("span",{style:E!=null&&E.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},fe)))}}function dd(a){if(a.accentColor)return a.accentColor;switch(a.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function Ep(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function ud(a){const t=a.createElement;return function(e){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=(e.series||[]).filter(Boolean),l=(e.points||[]).filter(Boolean),u=typeof a.useMemo=="function"?a.useMemo(()=>{const C={};for(const L of i)C[L.id]=oo(`${r}-${L.id}`);return C},[i.map(C=>C.id).join("|")]):(()=>{const C={};for(const L of i)C[L.id]=oo(`${r}-${L.id}`);return C})(),[s,c]=a.useState(null),p=e.activeIndex!==void 0?e.activeIndex:s,m=C=>{e.onActiveIndexChange&&e.onActiveIndexChange(C),e.activeIndex===void 0&&c(C)};if(i.length===0||l.length===0)return t("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...e.wrapperAttr||{}},e.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const d=Math.max(160,e.width??680),g=Math.max(56,e.rowHeight??74),y=6,v=6,f=10,b=10,S=d-y-v,h=g-f-b,N="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",x="var(--ov-border, var(--nm-border, var(--border-primary)))",M="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",k="var(--ov-fg, var(--nm-fg, var(--text-primary)))",A="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",T="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",w=p!==null&&p>=0&&p<l.length?p:null,E=l.length-1,D=w!==null?w:E,z=l[D],I=C=>L=>{const J=L?.key;J==="ArrowLeft"?(typeof L?.preventDefault=="function"&&L.preventDefault(),m(Math.max(0,C-1))):J==="ArrowRight"?(typeof L?.preventDefault=="function"&&L.preventDefault(),m(Math.min(l.length-1,C+1))):J==="Home"?(typeof L?.preventDefault=="function"&&L.preventDefault(),m(0)):J==="End"?(typeof L?.preventDefault=="function"&&L.preventDefault(),m(l.length-1)):J==="Escape"&&(typeof L?.preventDefault=="function"&&L.preventDefault(),m(null))},F=((o=l[0])==null?void 0:o.label)||"",_=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",U=l[l.length-1],q=U!=null&&U.isPartialToday?"hoje, parcial":U?.label||"",X=l.length>1?S/(l.length-1):S;return t("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":w!==null?String(w):"",role:"group","aria-label":e.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>m(null),...e.wrapperAttr||{}},t("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":w!==null?"hover":"default","data-readout-index":String(D),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:T,border:`1px solid ${A}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},t("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:k,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},z.tooltipTitle||(z.isPartialToday?`${z.label} (hoje, parcial)`:z.label)),t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(C=>{var L,J;const ne=Number(((L=z.values)==null?void 0:L[C.id])??0),V=((J=z.formattedValues)==null?void 0:J[C.id])??C.formatValue(Number.isFinite(ne)?ne:0),j=dd(C);return t("span",{key:C.id,"data-sync-metric":C.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:k,whiteSpace:"nowrap"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:j,display:"inline-block",flexShrink:0}}),t("span",{style:{color:M}},C.label),t("strong",{"data-sync-metric-value":C.id,style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},V))}))),i.map((C,L)=>{const J=dd(C),ne=u[C.id]||oo(C.id),V=l.map(ye=>{var be;const he=Number(((be=ye.values)==null?void 0:be[C.id])??0);return Number.isFinite(he)?Math.max(0,he):0}),j=Math.max(...V,.01),te=l.map((ye,be)=>{const he=l.length===1?y+S/2:y+be/(l.length-1)*S,Ne=f+h-V[be]/j*h;return{x:he,y:Ne,value:V[be],pt:ye}}),se=te[te.length-1],ie=!!(se!=null&&se.pt.isPartialToday&&te.length>=2),pe=ie?te.slice(0,-1):te,fe=ie?te[te.length-2]:null,R=ie?se:null,P=pe.map((ye,be)=>`${be===0?"M":"L"}${ye.x.toFixed(1)},${ye.y.toFixed(1)}`).join(" "),H=pe.length>0?pe:te,G=(f+h).toFixed(1),ae=H.length>=2?`${H.map((ye,be)=>`${be===0?"M":"L"}${ye.x.toFixed(1)},${ye.y.toFixed(1)}`).join(" ")} L${H[H.length-1].x.toFixed(1)},${G} L${H[0].x.toFixed(1)},${G} Z`:"",de=p!==null&&te[p]?te[p]:null;return t("div",{key:C.id,className:"nm-trend-multiple-row","data-multiple-series":C.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:L>0?"8px":"0px",borderTop:L>0?`1px solid ${x}`:"none",minWidth:0}},t("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},t("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:J,display:"inline-block"}}),t("span",{style:{fontSize:"12.5px",fontWeight:600,color:k}},C.label)),t("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},t("span",{"data-multiple-total":C.id,style:{fontSize:"14px",fontWeight:600,color:k}},C.totalLabel),C.deltaLabel&&t("span",{"data-multiple-delta":C.id,style:{fontSize:"11.5px",fontWeight:500,color:Ep(C.deltaTone)}},C.deltaLabel))),t("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${d} ${g}`,role:"img","aria-label":`${C.label}: ${C.totalLabel}`},t("defs",null,t("linearGradient",{id:ne,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:J,stopOpacity:.22}}),t("stop",{offset:"100%",stopOpacity:0,style:{stopColor:J,stopOpacity:0}}))),t("line",{x1:y,y1:f+h,x2:d-v,y2:f+h,stroke:x,style:{strokeWidth:1}}),ae&&t("path",{d:ae,fill:`url(#${ne})`}),P&&t("path",{d:P,fill:"none",stroke:J,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),fe&&R&&t("g",{"data-partial-today-segment":"true"},t("line",{x1:fe.x.toFixed(1),y1:fe.y.toFixed(1),x2:R.x.toFixed(1),y2:R.y.toFixed(1),stroke:J,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),t("circle",{cx:R.x.toFixed(1),cy:R.y.toFixed(1),r:"3.5",fill:N,stroke:J,style:{strokeWidth:2}})),!ie&&se&&t("circle",{cx:se.x.toFixed(1),cy:se.y.toFixed(1),r:"3.5",fill:N,stroke:J,style:{strokeWidth:2}}),de&&t("g",{"data-sync-cursor":"true"},t("line",{x1:de.x.toFixed(1),y1:f,x2:de.x.toFixed(1),y2:f+h,stroke:A,style:{strokeWidth:1,strokeDasharray:"2 2"}}),t("circle",{cx:de.x.toFixed(1),cy:de.y.toFixed(1),r:"4",fill:J,stroke:N,style:{strokeWidth:2}})),te.map((ye,be)=>{var he;return t("rect",{key:`${C.id}-${ye.pt.id}-${be}`,"data-multiple-hit-index":String(be),x:Math.max(0,ye.x-X/2).toFixed(1),y:0,width:Math.max(10,X).toFixed(1),height:g,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>m(be),onFocus:()=>m(be),onKeyDown:I(be),tabIndex:L===0?0:-1,"aria-label":`${C.label} em ${ye.pt.tooltipTitle||ye.pt.label}: ${((he=ye.pt.formattedValues)==null?void 0:he[C.id])??C.formatValue(ye.value)}`})})))}),t("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:M,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},t("span",null,F),_?t("span",null,_):null,t("span",{style:U!=null&&U.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},q)))}}function zn(a,t){const e=a.createElement,o=t.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return e("div",{className:o,"data-status":t.status},e("div",{className:"nm-kpi-head"},e("span",{className:"nm-kpi-label"},t.label),t.delta&&e("span",{className:"nm-kpi-delta","data-tone":t.deltaTone??"neutral"},t.delta)),e("div",{className:"nm-kpi-val-row"},e("div",{className:"nm-kpi-val"},t.value),t.sparkline?sd(a,t.sparkline):null),t.subtitle?e("div",{className:"nm-kpi-sub"},t.subtitle):null,t.dataAge?si(a,{...t.dataAge,hostUI:t.hostUI}):null)}function Et(a,t){var e;const o=a.createElement,n=(e=t.hostUI)==null?void 0:e.EmptyState;if(typeof n=="function")return o(n,{icon:t.icon,title:t.title,description:t.description,action:t.action,level:t.level??3});const r=t.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},t.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},t.icon):null,o(r,{className:"nm-empty-title"},t.title),t.description?o("p",{className:"nm-empty-desc"},t.description):null,t.action?o("div",null,t.action):null)}function xa(a,t={}){const e=a.createElement,o=Math.max(1,Math.floor(t.count??1)),n=t.width??"100%",r=t.height??14,i=t.radius??8,l=u=>e("span",{key:u,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?e("span",{className:"nm-skeleton",role:"status","aria-label":t.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):e("div",{role:"status","aria-label":t.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${t.gap??8}px`,width:"100%"}},Array.from({length:o},(u,s)=>l(s)))}const Pp="nexusmind_dev_showcase";function cd(a){var t,e,o,n;const r=a??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((t=r.location)==null?void 0:t.search)||""),l=String(((e=r.location)==null?void 0:e.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(l))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,Pp))==="1")return!0}catch{}return!1}const Op=Object.freeze([180,210,195,160,172,154,148]),Dp=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),qp=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function pd(a){const t=a.createElement;return function(e){const[o,n]=a.useState("live"),[r,i]=a.useState("ok"),[l,u]=a.useState(!1),s=e.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,p=s-c,m=ip(e.hostUI??null);return t("div",{className:"nm-shell-body","data-dev-showcase":"true"},t("div",{className:"nm-showcase-banner",role:"note"},t("div",null,t("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),t("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(d=>t("button",{key:d,type:"button",className:"nm-btn","data-variant":o===d?"primary":void 0,onClick:()=>n(d)},`DataAge: ${d}`)),t("button",{type:"button",className:"nm-btn","data-variant":l?"soft":void 0,onClick:()=>u(d=>!d)},l?"Mostrar conte\xFAdo":"Simular Skeleton"))),l?t("div",{className:"nm-kpi-grid"},[0,1,2].map(d=>t("div",{key:d,className:"ui-card-pad"},xa(a,{count:3,height:14,gap:10})))):t("div",{className:"nm-kpi-grid"},zn(a,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:Op,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"ok",hostUI:e.hostUI}),zn(a,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"degraded",hostUI:e.hostUI}),zn(a,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"failover",hostUI:e.hostUI})),t("div",{className:"nm-showcase-grid"},id(a,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:t("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},t("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),t("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(d=>t("button",{key:d,type:"button",className:"nm-seg-btn","data-active":r===d?"true":"false",onClick:()=>i(d)},d)))),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},ao(a,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),ao(a,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),ao(a,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),ao(a,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),si(a,{source:"vitrine-exemplo",updatedAt:p,state:o,nowMs:s,hostUI:e.hostUI}))}),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},t("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),ld(a,{points:Dp,tone:"accent",formatValue:d=>`${d} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},t("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),Tn(a,{items:qp,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),t("div",{className:"nm-showcase-grid"},Et(a,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:t("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:e.hostUI}),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},t("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),t("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${li.packageVersion} \xB7 ctx.ui em runtime: ${m.length>0?m.join(", "):"ausente (usando fallback nativo)"}`),t("div",{className:"nm-kpi-sub"},`Design System no pacote (${li.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const md=150,ki=25,gd=Object.freeze([25,50,100]);function fd(a,t,e){const o=Number.isFinite(a)?Math.max(0,Math.floor(a)):0,n=Number.isFinite(e)&&e>0?Math.floor(e):ki,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(t)?Math.floor(t):1,l=Math.min(r,Math.max(1,i)),u=o===0?0:(l-1)*n,s=o===0?0:Math.min(o,u+n),c=o===0?0:u+1,p=s,m=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${p} de ${o}`;return{page:l,pageSize:n,totalItems:o,totalPages:r,startIndex:u,endIndex:s,startDisplay:c,endDisplay:p,summaryText:m}}function vd(a,t){if(t<=7){const r=[];for(let i=1;i<=t;i++)r.push(i);return r}const e=[1],o=Math.max(2,a-1),n=Math.min(t-1,a+1);o>2&&e.push("ellipsis");for(let r=o;r<=n;r++)e.push(r);return n<t-1&&e.push("ellipsis"),e.push(t),e}function hd(a,t,e,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...t};const r=n.getItem(a);if(!r)return{...t};const i=JSON.parse(r);return!i||typeof i!="object"?{...t}:e(i,t)}catch{return{...t}}}function yd(a,t,e){try{const o=e??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(a,JSON.stringify(t))}catch{}}const bd=`
[data-nexusmind-root="true"] .nm-filterbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-search {
  flex: 1 1 200px;
  min-width: 140px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-search::placeholder {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-filterbar-search:focus {
  border-color: var(--nm-primary-border);
}

[data-nexusmind-root="true"] .nm-filterbar-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 11px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-btn:hover {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-filterbar-btn[aria-expanded="true"] {
  border-color: var(--nm-primary-border);
  background: var(--nm-surface);
}

[data-nexusmind-root="true"] .nm-filterbar-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--nm-primary-soft);
  color: var(--nm-primary-text);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-select-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  border-radius: 10px;
  padding: 0 8px 0 10px;
  height: 33px;
  flex-shrink: 0;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-select-wrap[data-active="true"] {
  border-color: var(--nm-primary-border);
}

[data-nexusmind-root="true"] .nm-filterbar-select-label {
  font-size: 12px;
  color: var(--nm-muted);
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-filterbar-select {
  border: 0;
  background: transparent;
  color: var(--nm-fg);
  font-size: 12.5px;
  font-weight: 500;
  outline: none;
  cursor: pointer;
  padding: 4px 2px;
  font-variant-numeric: tabular-nums;
  max-width: 170px;
}

[data-nexusmind-root="true"] .nm-filterbar-summary {
  font-size: 12.5px;
  color: var(--nm-muted);
  white-space: nowrap;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-clear {
  border: 0;
  background: transparent;
  color: var(--nm-primary-text);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 8px;
  white-space: nowrap;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-clear:hover {
  background: var(--nm-surface);
  text-decoration: underline;
}

[data-nexusmind-root="true"] .nm-filterbar-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
  min-width: 0;
  padding-bottom: 1px;
}

[data-nexusmind-root="true"] .nm-filterbar-strip::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-filterbar-strip-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg-secondary);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-filterbar-chip:hover:not(:disabled) {
  color: var(--nm-fg);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-filterbar-chip[aria-pressed="true"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-fg);
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-filterbar-chip:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-filterbar-chip-count {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-filterbar-chip[aria-pressed="true"] .nm-filterbar-chip-count {
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-filterbar-facets {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-facets[hidden] {
  display: none;
}

[data-nexusmind-root="true"] .nm-filterbar-facets-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-filterbar-facets-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-pagination-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

[data-nexusmind-root="true"] .nm-pagination-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-pagination-btn:hover:not(:disabled) {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-pagination-btn[aria-current="page"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-pagination-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-pagination-ellipsis {
  padding: 0 4px;
  color: var(--nm-muted);
}

@media (max-width: 600px) {
  [data-nexusmind-root="true"] .nm-filterbar-row {
    flex-wrap: wrap;
  }
  [data-nexusmind-root="true"] .nm-filterbar-search {
    flex: 1 1 100%;
  }
  [data-nexusmind-root="true"] .nm-filterbar-facets {
    padding: 8px 10px;
  }
}
`;function xd(a,t){const e=a.createElement,o=new Set(t.selectedProviders||[]),n=t.itemNoun||"modelos",r=`${t.matchedCount} de ${t.totalCount} ${n}`,i=Array.isArray(t.facets)&&t.facets.length>0,l=Array.isArray(t.providerChips)&&t.providerChips.length>0,u=Array.isArray(t.groupTabs)&&t.groupTabs.length>0;return e("div",{className:"nm-filterbar","data-filterbar":t.dataFilterBarId||"true"},e("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},e("input",{type:"search",className:"nm-filterbar-search",placeholder:t.searchPlaceholder||"Buscar modelo ou ID","aria-label":t.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:t.searchValue,onChange:s=>{var c;return t.onSearchChange(String(((c=s?.target)==null?void 0:c.value)??""))}}),(i||u)&&t.onToggleFiltersOpen&&e("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":t.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:t.onToggleFiltersOpen},e("span",null,"Filtros"),typeof t.activeFacetCount=="number"&&t.activeFacetCount>0?e("span",{className:"nm-filterbar-badge","data-active-facets":String(t.activeFacetCount)},String(t.activeFacetCount)):null,e("span",{"aria-hidden":"true"},t.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(t.sortOptions)&&t.sortOptions.length>0&&t.onSortChange&&e("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},e("span",{className:"nm-filterbar-select-label"},"Ordenar"),e("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:t.sortValue||t.sortOptions[0].value,onChange:s=>{var c,p;return(p=t.onSortChange)==null?void 0:p.call(t,String(((c=s?.target)==null?void 0:c.value)??""))}},t.sortOptions.map(s=>e("option",{key:s.value,value:s.value,disabled:!!s.disabled},s.label)))),e("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),t.hasActiveFilters&&e("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:t.onClearFilters},"Limpar filtros"),t.trailingActions||null),l&&e("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},e("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),t.providerChips.map(s=>{const c=o.has(s.value);return e("button",{key:s.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var p;s.disabled||(p=t.onToggleProvider)==null||p.call(t,s.value)}},s.brand?st(a,{brand:s.brand,hostIcons:t.hostIcons,size:14}):null,e("span",null,s.label),e("span",{className:"nm-filterbar-chip-count"},String(s.count)))})),(u||i)&&e("div",{className:"nm-filterbar-facets",hidden:!t.filtersOpen,"data-filter-facets-panel":t.filtersOpen?"open":"closed"},u&&e("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},e("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),e("div",{className:"nm-models-seg-scroll"},e("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},t.groupTabs.map(s=>{const c=t.selectedGroup===s.value;return e("button",{key:s.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var p;s.disabled||(p=t.onSelectGroup)==null||p.call(t,s.value)}},s.brand?st(a,{brand:s.brand,hostIcons:t.hostIcons,size:15}):null,e("span",null,s.label),e("span",{className:"nm-models-seg-count"},String(s.count)))})))),i&&t.filtersOpen&&e("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},t.facets.map(s=>{const c=s.value!==s.defaultValue;return e("label",{key:s.id,className:"nm-filterbar-select-wrap","data-filter-facet":s.id,"data-active":c?"true":"false"},e("span",{className:"nm-filterbar-select-label"},s.label),e("select",{className:"nm-filterbar-select","aria-label":s.ariaLabel||s.label,"data-filter-select":s.id,value:s.value,onChange:p=>{var m;return s.onChange(String(((m=p?.target)==null?void 0:m.value)??""))}},s.options.map(p=>e("option",{key:p.value,value:p.value,disabled:!!p.disabled},typeof p.count=="number"?`${p.label} (${p.count})`:p.label))))}))))}function kd(a,t){const e=a.createElement,{pagination:o}=t;if(o.totalItems===0)return null;const n=vd(o.page,o.totalPages),r=t.pageSizeOptions||gd;return e("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},e("span",{"data-pagination-summary":"true"},o.summaryText),e("div",{className:"nm-pagination-controls"},e("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},e("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),e("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var l;const u=Number((l=i?.target)==null?void 0:l.value);(u===25||u===50||u===100)&&t.onPageSizeChange(u)}},r.map(i=>e("option",{key:String(i),value:String(i)},String(i))))),e("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>t.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,l)=>i==="ellipsis"?e("span",{key:`el-${l}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):e("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>t.onPageChange(i)},String(i))),e("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>t.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const Up=`
.nm-ap-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.nm-ap-root *, .nm-ap-root *::before, .nm-ap-root *::after {
  box-sizing: border-box;
}
.nm-ap-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 12px;
}
.nm-ap-table th {
  padding: 7px 8px;
  text-align: left;
  font-weight: 500;
  color: var(--nm-muted);
  border-bottom: 1px solid var(--nm-border);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nm-ap-table td {
  padding: 7px 8px;
  border-bottom: 1px solid var(--nm-border);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}
.nm-ap-table th.nm-ap-num,
.nm-ap-table td.nm-ap-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.nm-ap-cards {
  display: none;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
}
.nm-ap-card {
  border: 1px solid var(--nm-border);
  border-radius: 8px;
  padding: 10px 12px;
  background: var(--surface-inset, var(--nm-inset));
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.nm-ap-ladder-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}
.nm-ap-ladder-input {
  flex: 1 1 180px;
  min-width: 0;
  max-width: 100%;
}
@media (max-width: 720px) {
  .nm-ap-table-wrap { display: none; }
  .nm-ap-cards { display: flex; }
}
`;function Lp(a){const t=Date.parse(a)-Date.now();if(!Number.isFinite(t)||t<=0)return"expirando";const e=Math.ceil(t/6e4);return e>=60?`${Math.floor(e/60)}h ${e%60}m`:`${e}m`}function wd(a){try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a}}function wi(a){const t=String(a||"").trim();if(!t)return!1;const e=t.toLowerCase();return e!=="padr\xE3o"&&e!=="padrao"&&e!=="default"&&e!=="none"&&e!=="null"}function ka(a){return String(a||"").trim().toLowerCase()}function In(a){const t=new Set,e=[];for(const o of a){if(!wi(o))continue;const n=o.trim(),r=n.toLowerCase();t.has(r)||(t.add(r),e.push(n))}return e}function _d(a,t){const e=a.react,o=e.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:l,autopilotCfg:u,onUpdateAutopilotCfg:s,quarantines:c,onRefreshQuarantines:p,qualityBench:m,onUpdateQualityBench:d,failoverLog:g,onRefreshFailoverLog:y,rankingSnapshot:v,onNotify:f,hostUI:b}){const[S,h]=e.useState(!1),[N,x]=e.useState(null),[M,k]=e.useState(""),[A,T]=e.useState(null),[w,E]=e.useState("all"),[D,z]=e.useState(null),[I,F]=e.useState(null),[_,U]=e.useState(()=>(i.vipFallbackChain||[]).join(", ")),[q,X]=e.useState(()=>(i.vipFallbackChain||[]).join(", ")),[C,L]=e.useState(null),J=e.useCallback(async()=>{const O=await ps(a);if(!O)return;F(O);const ve=O["tier/vip-iris"].map(we=>we.model),xe=O["tier/diretoria"].map(we=>we.model);ve.length>0&&U(ve.join(", ")),xe.length>0&&X(xe.join(", "))},[]);e.useEffect(()=>{J()},[J]);const ne=e.useMemo(()=>{var O,ve;try{const xe=((ve=(O=a?.agents)==null?void 0:O.snapshot)==null?void 0:ve.call(O))||{},we=new Set,Ve=[];for(const _e of[xe.running,xe.agents])if(Array.isArray(_e))for(const Le of _e)!(Le!=null&&Le.key)||we.has(Le.key)||(we.add(Le.key),Ve.push(Le));return Ve.sort((_e,Le)=>String(_e.name||_e.key).localeCompare(String(Le.name||Le.key)))}catch{return[]}},[g.length,D]),V=ne.filter(O=>ua(O.name||O.key,i)),j=ne.filter(O=>!ua(O.name||O.key,i)),te=e.useMemo(()=>{var O,ve;const xe=new Map;for(const we of n||[]){const Ve=String(we?.id||"").trim(),_e=we?.primaryGroup||(Array.isArray(we?.groups)?we.groups[0]:void 0);Ve&&_e&&t[_e]&&xe.set(Ve.toLowerCase(),_e)}for(const we of ne){const Ve=String(((O=we?.config)==null?void 0:O.model)||"").trim(),_e=String(((ve=we?.config)==null?void 0:ve.provider)||"").trim();wi(Ve)&&_e&&t[_e]&&!xe.has(Ve.toLowerCase())&&xe.set(Ve.toLowerCase(),_e)}return xe},[n,ne]),se=O=>{if(ln(O))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:O,defaultCtx:131072,defaultOut:8192};const ve=te.get(O.toLowerCase());return ve&&t[ve]?t[ve]:(O.includes("/")||O.toLowerCase().includes(":free"))&&t.nexusmind_openai?t.nexusmind_openai:Tt(O,t)},ie=e.useMemo(()=>In(V.map(O=>{var ve;return String(((ve=O?.config)==null?void 0:ve.model)||"")})),[V]),pe=e.useMemo(()=>In(ne.map(O=>{var ve;return String(((ve=O?.config)==null?void 0:ve.model)||"")})),[ne]),fe=e.useMemo(()=>{const O=(I?.["tier/vip-iris"]||[]).map(we=>we.model),ve=(I?.["tier/diretoria"]||[]).map(we=>we.model),xe=[...O,...ve];return In([...ie,...xe.length>0?xe:i.vipFallbackChain||[],...i.vipModels||[]])},[ie,I,i.vipModels,i.vipFallbackChain]),R=e.useMemo(()=>new Set(fe.map(ka)),[fe]),P=e.useMemo(()=>new Set(pe.map(ka)),[pe]),H=O=>{if(!wi(O))return null;const ve=m[O.trim()];if(ve)return ve;const xe=O.trim().toLowerCase(),we=String(O.split("/").pop()||O).trim().toLowerCase();for(const[Ve,_e]of Object.entries(m||{})){const Le=Ve.toLowerCase();if(Le===xe||Le===we||String(Ve.split("/").pop()||Ve).toLowerCase()===we)return _e}return null},G=Object.values(c||{}),ae=Object.values(m||{}).sort((O,ve)=>O.online!==ve.online?O.online?-1:1:O.toolCallOk!==ve.toolCallOk?O.toolCallOk?-1:1:ve.qualityScore-O.qualityScore),de=ae.filter(O=>O.online&&O.toolCallOk).length,ye=ae.filter(O=>!O.online||!O.toolCallOk).length,be=ae.filter(O=>R.has(ka(O.model))).length,he=ae.filter(O=>P.has(ka(O.model))).length,Ne=e.useMemo(()=>ae.filter(O=>w==="vip"?R.has(ka(O.model)):w==="in_use"?P.has(ka(O.model)):w==="ok"?O.online&&O.toolCallOk:w==="issues"?!O.online||!O.toolCallOk:!0),[ae,w,R,P]),De=async O=>{h(!0),x(O);try{let ve=[],xe="";if(O==="vip_all")ve=fe,xe="VIPs (agentes VIP + marcados + cadeia)";else if(O==="in_use")ve=pe,xe="modelos em uso nos agentes";else{const He=(v?.models||[]).filter(Xe=>Xe.accessMode==="auto"&&!Xe.isDisabled).slice(0,8).map(Xe=>Xe.model);ve=He.length>0?He:Object.values(t).filter(Xe=>Xe.id!=="nexusmind_anthropic").map(Xe=>Xe.defaultModel),xe="Pool Auto (Top 8)"}if(ve.length===0){f({type:"info",text:`Nenhum modelo encontrado para testar em ${xe}.`});return}const we=ve.map(He=>({model:He,group:se(He)}));E(O==="vip_all"?"vip":O==="in_use"?"in_use":"all"),k(`Testando 0/${we.length} (${xe})...`);const Ve=await So(a,we,(He,Xe,ee)=>{k(`${He}/${Xe} \u2014 ${ee.model} (${ee.online?ee.toolCallOk?`TC OK (${ee.qualityScore})`:`Sem TC (${ee.qualityScore})`:ee.errorKind})`)});d(Ve),await gr(a,Ve);const _e=ve.map(He=>Ve[He]).filter(Boolean),Le=_e.filter(He=>He.online&&He.toolCallOk).length,Je=_e.filter(He=>!He.online||!He.toolCallOk).length;f({type:Je>0?"info":"success",text:`Bench ${xe}: ${Le}/${_e.length} OK em Tool-Calling${Je>0?`, ${Je} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{h(!1),x(null),k("")}},W=async O=>{T(O);try{const ve=se(O),xe=await vr(a,O,ve),we={...m||{},[O]:xe};await fr(a,we),await gr(a,we),d(we),f({type:xe.online&&xe.toolCallOk?"success":"error",text:xe.online&&xe.toolCallOk?`${O}: OK (Tool-Calling, ${xe.latencyMs} ms, ${xe.qualityScore}/100).`:`${O}: ${xe.errorMsg||xe.errorKind} (${xe.qualityScore}/100).`})}finally{T(null)}},me=async()=>{await fr(a,{}),d({}),f({type:"info",text:"Hist\xF3rico do benchmark limpo."})},ze=async O=>{z(O.key);try{const ve=await Uo(a,t,{agentKeyOrName:O.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:v,vipPolicy:i,qualityBench:m,disabledModels:r,wakeAfter:u.wakeOnFailover,notify:u.notifyOnFailover});p(),y(),f({type:ve.applied?"success":"error",text:ve.applied?`${ve.agentName}: ${ve.fromModel||"anterior"} \u2192 ${ve.toModel}`:ve.note||`N\xE3o foi poss\xEDvel trocar ${ve.agentName}.`})}finally{z(null)}},Ze=async(O,ve)=>{const xe=us(ve,we=>se(we).id);if(xe.length===0){f({type:"error",text:`Informe ao menos 1 modelo para ${O}.`});return}L(O);try{const we=await ms(a,O,xe);if(!we.ok){f({type:"error",text:we.message});return}const Ve={"tier/vip-iris":O==="tier/vip-iris"?xe:I?.["tier/vip-iris"]||[],"tier/diretoria":O==="tier/diretoria"?xe:I?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...I?.manualTierGroups||[],we.groupKey])),updatedAt:new Date().toISOString()};F(Ve);const _e=In([...Ve["tier/vip-iris"].map(Le=>Le.model),...Ve["tier/diretoria"].map(Le=>Le.model)]);_e.length>0&&l({...i,vipFallbackChain:_e}),f({type:"success",text:we.message})}finally{L(null)}},Fe=()=>{const O=rr(i,n);l(O),f({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},Up),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":u.enabled?"ok":"warn"},u.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},u.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${u.pollIntervalSec}s, ${g.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${V.length} VIP / ${j.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${fe.length} modelos VIP (${ie.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:G.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${G.length} isolado${G.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},G.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},ae.length>0?`${de}/${ae.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},M||(ye>0?`${ye} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:u.enabled,onChange:O=>s({...u,enabled:!!O.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:u.wakeOnFailover,onChange:O=>s({...u,wakeOnFailover:!!O.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:O=>l({...i,autoProtectAnthropic:!!O.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Fe},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:S||fe.length===0,onClick:()=>De("vip_all"),title:`Testa todos os ${fe.length} modelos VIP`},S&&N==="vip_all"?"Testando VIPs...":`Testar VIPs (${fe.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:S||pe.length===0,onClick:()=>De("in_use"),title:`Testa todos os ${pe.length} modelos distintos configurados nos agentes do Buzz agora`},S&&N==="in_use"?"Testando em uso...":`Testar em Uso (${pe.length})`),o("button",{type:"button",className:"nm-btn",disabled:S,onClick:()=>De("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},S&&N==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),G.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${G.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{vi(),p(),f({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),G.map(O=>o("div",{key:O.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},st(e,{model:O.model,size:14,hostUI:b}),o("span",{style:{fontSize:"12px",fontWeight:600},title:O.model},nt(O.model)),o("span",{className:"nm-pill","data-tone":"danger"},O.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${Lp(O.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${O.reason}${O.lastAgent?` (${O.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{vi(O.model),p()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},I?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:_,onChange:O=>U(O.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:C==="tier/vip-iris",onClick:()=>Ze("tier/vip-iris",_)},C==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:q,onChange:O=>X(O.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:C==="tier/diretoria",onClick:()=>Ze("tier/diretoria",q)},C==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),fe.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${fe.length})": `),o("span",{className:"nm-mono"},fe.join(", "))),ne.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},ne.map(O=>{var ve;const xe=ua(O.name||O.key,i),we=String(((ve=O.config)==null?void 0:ve.model)||"padr\xE3o"),Ve=nt(we),_e=H(we),Le=_e?_e.online?_e.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,Je=_e?_e.online?_e.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${_e.latencyMs??"?"} ms, ${_e.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${_e.qualityScore}/100)`:`Falha no Bench: ${_e.errorMsg||_e.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:O.key,className:"nm-surface",title:Je,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:_e&&(!_e.online||!_e.toolCallOk)?"var(--nm-danger)":xe?"var(--nm-warn-border)":"var(--nm-border)"}},Le&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:Le,flexShrink:0}}),o("span",{style:{fontWeight:600}},O.name||O.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Ve),o("button",{type:"button",className:"nm-pill","data-tone":xe?"warn":"info",onClick:()=>l(Zo(i,O.name||O.key)),title:xe?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},xe?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:D===O.key,onClick:()=>ze(O),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},D===O.key?"...":"Trocar"))}))),ae.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${Ne.length}/${ae.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${ae.length})`},{id:"vip",label:`VIPs (${be})`},{id:"in_use",label:`Em uso (${he})`},{id:"ok",label:`TC OK (${de})`},{id:"issues",label:`Com problema (${ye})`}].map(O=>o("button",{key:O.id,type:"button",className:"nm-seg-btn","data-active":w===O.id?"true":"false",onClick:()=>E(O.id),style:{fontSize:"10.5px",padding:"3px 7px"}},O.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:me,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,Ne.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):Ne.slice(0,30).map(O=>{const ve=R.has(ka(O.model)),xe=P.has(ka(O.model)),we=A===O.model;return o("tr",{key:O.model},o("td",{title:O.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},st(e,{model:O.model,groupId:O.group,size:14,hostUI:b}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},nt(O.model)))),o("td",null,ve?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):xe?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:O.qualityScore>=75?"var(--nm-ok)":O.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${O.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":O.toolCallOk?"ok":"danger"},O.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},O.latencyMs!==null?`${O.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:O.online?"var(--nm-muted)":"var(--nm-danger)"},title:O.errorMsg||"Saud\xE1vel"},O.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:we||S,onClick:()=>W(O.model),style:{padding:"3px 7px",fontSize:"10px"}},we?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},Ne.slice(0,30).map(O=>{const ve=A===O.model;return o("div",{key:`bcard-${O.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},st(e,{model:O.model,groupId:O.group,size:14,hostUI:b}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:O.model},nt(O.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${O.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${O.toolCallOk?"TC OK":"Sem TC"} / ${O.latencyMs!==null?`${O.latencyMs}ms`:"\u2014"} / ${O.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:ve||S,onClick:()=>W(O.model),style:{padding:"2px 7px",fontSize:"10px"}},ve?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${g.length})`),g.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(e.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(O=>o("th",{key:O},O)))),o("tbody",null,g.slice(0,15).map(O=>{const ve=gi(O),xe=`${O.fromModel?nt(O.fromModel):"\u2014"} \u2192 ${O.toModel?nt(O.toModel):"bloqueado"}`;return o("tr",{key:O.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},wd(O.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},O.agentName),O.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${O.fromModel||"\u2014"} \u2192 ${O.toModel||"bloqueado"}`},xe),o("td",{title:ve.detail},o("span",{className:"nm-pill","data-tone":ve.badge==="manual"?"info":"danger"},ve.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},O.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":O.applied?"ok":"warn"},O.applied?O.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},g.slice(0,15).map(O=>{const ve=gi(O);return o("div",{key:`fcard-${O.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},O.agentName),o("span",{className:"nm-pill","data-tone":O.applied?"ok":"warn",style:{fontSize:"10px"}},O.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${O.fromModel?nt(O.fromModel):"\u2014"} \u2192 ${O.toModel?nt(O.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${wd(O.timestamp)} / ${ve.badge} / ${O.trigger}`))})))))}}const jp=`
.nm-lr-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.nm-lr-root *, .nm-lr-root *::before, .nm-lr-root *::after {
  box-sizing: border-box;
}
.nm-lr-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 12px;
}
.nm-lr-table th {
  padding: 6px 8px;
  font-weight: 500;
  text-align: left;
  color: var(--nm-muted);
  border-bottom: 1px solid var(--border-primary, var(--nm-border));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nm-lr-table td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--border-primary, var(--nm-border));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}
.nm-lr-table th.nm-lr-num,
.nm-lr-table td.nm-lr-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.nm-lr-cards {
  display: none;
  flex-direction: column;
  gap: 8px;
}
.nm-lr-card {
  border: 1px solid var(--border-primary, var(--nm-border));
  border-radius: 8px;
  padding: 10px 12px;
  background: var(--surface-inset, var(--nm-inset));
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.nm-lr-pill-model {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  min-width: 0;
}
.nm-lr-pill-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
@media (max-width: 720px) {
  .nm-lr-table-wrap { display: none; }
  .nm-lr-cards { display: flex; }
}
`,Bp=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}];function Rp(a,t){const e=Array.isArray(a)&&a.length>0?a:Qa(),o=new Map;for(const n of e){if(!(n!=null&&n.id))continue;const r=Ia(n.platformKey);o.set(n.id,{id:n.id,shortLabel:n.groupName||r.label,label:`${n.displayName||n.groupName||r.label} (${n.id})`,platformKey:n.platformKey})}for(const n of t||[]){const r=String(n?.provider||"").trim();if(!r||o.has(r))continue;const i=Ia(n?.platform||r.replace(/^nexusmind_/,""));o.set(r,{id:r,shortLabel:i.label,label:`${i.label} (${r})`,platformKey:i.platformKey})}return Array.from(o.values())}function _i(a,t){const e=(t||[]).find(o=>o.id===a);return e?e.shortLabel:String(a||"OpenAI").replace(/^nexusmind_/,"")}function Kp(a){if(!a||a<0)return"\u2014";if(a<60)return`${Math.round(a)}s`;if(a<3600)return`${Math.floor(a/60)}m ${Math.round(a%60)}s`;const t=Math.floor(a/3600),e=Math.floor(a%3600/60);return`${t}h ${e}m`}function Si(a){if(!a)return"\u2014";try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a.slice(11,19)||"\u2014"}}function Sd(a){const t=a.react,e=t.createElement;return function(o){var n;const[r,i]=t.useState(null),[l,u]=t.useState(null),[s,c]=t.useState(null),[p,m]=t.useState({}),[d,g]=t.useState(null),y=t.useMemo(()=>{var R;return Rp(o.activeGroups,(R=r?.discovery_report)==null?void 0:R.apis)},[o.activeGroups,(n=r?.discovery_report)==null?void 0:n.apis]),[v,f]=t.useState(null),[b,S]=t.useState(()=>{var R;return((R=y[0])==null?void 0:R.id)||"nexusmind_anthropic"}),[h,N]=t.useState(""),[x,M]=t.useState(""),[k,A]=t.useState("0"),[T,w]=t.useState(null),E=t.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const R=localStorage.getItem("nexusmind_cached_models");return R?JSON.parse(R):[]}catch{return[]}},[o.models]),D=t.useMemo(()=>{const R=E.filter(ae=>(Array.isArray(ae?.groups)?ae.groups:ae!=null&&ae.primaryGroup?[ae.primaryGroup]:[]).includes(b)).map(ae=>String(ae?.id||"").trim()).filter(Boolean),P=Array.from(new Set(R)).sort((ae,de)=>ae.localeCompare(de));if(P.length>0)return P;const H=y.find(ae=>ae.id===b),G=H?.platformKey||b.replace(/^nexusmind_/,"");return G==="anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:G==="gemini"||G==="antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:G==="grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[E,b,y]);t.useEffect(()=>{D.includes(h)||N(D[0]||"")},[D,h]);const z=t.useCallback(async()=>{const[R,P]=await Promise.all([Ho(a),yo(a)]);i(R),u(P)},[]);t.useEffect(()=>{z();const R=setInterval(()=>{z()},8e3);return()=>clearInterval(R)},[z]);const I=async(R,P)=>{var H;c(R);try{const G=await P();(H=o.onNotify)==null||H.call(o,{type:G.ok?"success":"error",text:G.message}),await z()}finally{c(null)}},F=async R=>{var P;g(R);try{const H=await os(a,R);m(G=>({...G,[R]:H})),(P=o.onNotify)==null||P.call(o,{type:H.ok?"success":"error",text:H.ok?`${R} \u2192 ${H.actualModel||"OK"} (${H.provider||"router"}, hop ${H.hop}, ${H.latencyMs}ms)`:`${R} falhou: ${H.error||`HTTP ${H.status}`}`}),await z()}finally{g(null)}},_=async(R,P)=>{var H;w(R);try{const G=await ns(a,R,P);(H=o.onNotify)==null||H.call(o,{type:G.ok?"success":"error",text:G.message}),await z()}finally{w(null)}},U=async(R,P,H,G)=>{const ae=H+G;if(ae<0||ae>=P.length)return;const de=P.map(be=>({model:be.model,provider:be.provider})),[ye]=de.splice(H,1);de.splice(ae,0,ye),await _(R,de)},q=async(R,P,H)=>{var G;if(P.length<=1){(G=o.onNotify)==null||G.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const ae=P.filter((de,ye)=>ye!==H).map(de=>({model:de.model,provider:de.provider}));await _(R,ae)},X=async(R,P)=>{var H;const G=x.trim()||h.trim();if(!G){(H=o.onNotify)==null||H.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const ae=P.filter(ye=>!(ye.model.toLowerCase()===G.toLowerCase()&&ye.provider.toLowerCase()===b.toLowerCase())).map(ye=>({model:ye.model,provider:ye.provider})),de={model:G,provider:b};if(k==="last")ae.push(de);else{const ye=Math.max(0,Math.min(ae.length,Number(k)||0));ae.splice(ye,0,de)}M(""),await _(R,ae)},C=async R=>{var P;w(R);try{const H=await Hu(a,R);(P=o.onNotify)==null||P.call(o,{type:H.ok?"success":"error",text:H.message}),await z()}finally{w(null)}},L=!!(r!=null&&r.online),J=r?.open_circuits||{},ne=r?.open_provider_circuits||{},V=r?.quarantined_models||{},j=Object.entries(V),te=new Set(r?.manualTierGroups||[]),se=Object.keys(J).length+Object.keys(ne).length,ie=Object.entries(l?.absorbed_errors||{}),pe=ie.reduce((R,[,P])=>R+Number(P||0),0),fe=(l?.recent_events||[]).slice(0,15);return e("div",{className:"nm-lr-root"},e("style",{"data-local-router-style":"true"},jp),e("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},e("span",{className:"nm-pill","data-tone":L?"ok":"err",style:{fontSize:"11px",fontWeight:600}},L?"Online":"Offline"),e("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},Ku),L&&e("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${r?.version||"2.0"}, PID ${r?.pid||"\u2014"}, uptime ${Kp(r?.uptime_sec)}`)),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},e("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:s!==null,onClick:()=>I("start",()=>Gu(a))},s==="start"?"Iniciando...":L?"Reiniciar":"Iniciar Roteador"),L&&e("button",{type:"button",className:"nm-btn",disabled:s!==null,onClick:()=>I("stop",()=>Vu(a))},s==="stop"?"Parando...":"Parar"),e("button",{type:"button",className:"nm-btn",disabled:s!==null||!L,onClick:()=>I("reset",()=>es(a))},s==="reset"?"Limpando...":"Resetar Circuitos"),e("button",{type:"button",className:"nm-btn",disabled:s!==null,onClick:()=>I("register",()=>ts(a))},s==="register"?"Registrando...":"Registrar Goose e Pi"),e("button",{type:"button",className:"nm-btn",disabled:s!==null,onClick:()=>I("discover",()=>as(a,{maxModels:80}))},s==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),e("button",{type:"button",className:"nm-btn",disabled:s!==null,onClick:()=>I("launchagent",()=>Ju(a))},s==="launchagent"?"Instalando...":"Auto-Start macOS"),e("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void z()},"Atualizar"))),e("div",{className:"nm-kpi-grid"},e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Taxa de sucesso"),e("div",{className:"nm-kpi-val nm-num"},`${(l?.success_rate_pct??100).toFixed(1)}%`),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${l?.ok_count??0}/${l?.window_size??0} HTTP 200, ${l?.failed_count??0} falhas`)),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),e("div",{className:"nm-kpi-val nm-num"},String(l?.hops_recovered??0)),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${pe} erro(s) upstream absorvidos`)),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),e("div",{className:"nm-kpi-val nm-num"},l!=null&&l.p50_latency_ms?`${(l.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Circuitos abertos"),e("div",{className:"nm-kpi-val nm-num"},String(se)),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(J).length} modelo(s), ${Object.keys(ne).length} provedor(es)`))),se>0&&e("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),e("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(ne).map(([R,P])=>e("span",{key:`prov-${R}`,className:"nm-pill nm-num","data-tone":"err",title:P.reason},`Provedor ${R} (${Math.round(P.remaining_sec)}s)`)),...Object.entries(J).map(([R,P])=>e("span",{key:`mod-${R}`,className:"nm-pill nm-num","data-tone":"warn",title:P.reason},`${nt(R)} (${Math.round(P.remaining_sec)}s)`)))),(()=>{const R=tr(r?.discovery_report);return R?e("div",{className:"nm-surface","data-tls-error-banner":"true",style:{padding:"12px 14px",borderColor:"var(--nm-danger)",display:"flex",flexDirection:"column",gap:"4px"}},e("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},"Erro de certificado TLS na descoberta"),e("div",{style:{fontSize:"11.5px",color:"var(--nm-fg)"}},R)):null})(),j.length>0&&e("div",{className:"nm-surface","data-router-quarantines-panel":"true",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},`Modelos em quarentena (${j.length})`),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Reavalia\xE7\xE3o autom\xE1tica a cada 5 min \u2014 desativa\xE7\xE3o permanente fica separada")),e("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},...j.map(([R,P])=>{const H=P?.model||R,G=s===`release:${H}`;return e("div",{key:R,"data-router-quarantine-row":H,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"6px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:"1px solid var(--border-primary, var(--nm-border))"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},nt(H)),e("span",{className:"nm-pill nm-num","data-tone":"warn","data-quarantine-remaining":H,style:{fontSize:"10.5px"}},`Restam ${Zn(P?.remaining_sec??0)}`),P?.strikes>0&&e("span",{className:"nm-pill nm-num",style:{fontSize:"10px"}},`${P.strikes}x`)),P?.reason&&e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},P.reason)),e("button",{type:"button",className:"nm-btn","data-release-quarantine":H,disabled:!!s,onClick:()=>void I(`release:${H}`,()=>er(a,H)),style:{fontSize:"11px",padding:"4px 10px",flexShrink:0}},G?"Soltando...":"Soltar agora"))}))),r?.discovery_report&&e("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(r.discovery_report.apis||[]).map(R=>{const P=R.error==="tls";return e("span",{key:R.provider,className:"nm-pill nm-num","data-tone":P?"err":(R.approvedCount||0)>0?"ok":R.online?void 0:"err",title:P?R.errorDetail||"Falha de certificado TLS":void 0,style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},st(t,{platform:R.platform,groupId:R.provider,size:12,hostUI:o.hostUI}),P?`${R.platform}: Erro TLS`:`${R.platform}: ${R.approvedCount??0} aprov. / ${R.rawCount} cat.`)})),e("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${r.discovery_report.autoApprovedCount??0} auto, ${r.discovery_report.vipApprovedCount??0} VIP (${Si(r.discovery_report.updatedAt)})`)),e("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),e("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},Bp.map(R=>{var P;const H=((P=r?.tierFallbackGroups)==null?void 0:P[R.groupKey])||[],G=p[R.alias],ae=d===R.alias,de=v===R.groupKey,ye=te.has(R.groupKey),be=T===R.groupKey;return e("div",{key:R.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${de?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},R.alias),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},R.label),R.badge&&e("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},R.badge),ye&&e("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},H.length===0?e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):H.slice(0,8).map((he,Ne)=>{const De=!!J[he.model.toLowerCase()],W=!!ne[he.provider.toLowerCase()],me=De||W?"warn":Ne===0?"ok":void 0,ze=nt(he.model);return e("span",{key:`${R.alias}-${he.provider}-${he.model}-${Ne}`,className:"nm-pill nm-lr-pill-model","data-tone":me,style:{fontSize:"10.5px",padding:de?"2px 6px":void 0},title:`${he.model} (${he.provider})${De?" \u2014 circuito modelo aberto":W?" \u2014 circuito provedor aberto":""}`},st(t,{model:he.model,groupId:he.provider,size:12,hostUI:o.hostUI}),e("span",{className:"nm-lr-pill-text"},`#${Ne+1} ${ze}`),e("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${_i(he.provider,y)})`),de&&e("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},e("button",{type:"button",disabled:be||Ne===0,onClick:()=>void U(R.groupKey,H,Ne,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:Ne===0?"default":"pointer",opacity:Ne===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),e("button",{type:"button",disabled:be||Ne===H.length-1,onClick:()=>void U(R.groupKey,H,Ne,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:Ne===H.length-1?"default":"pointer",opacity:Ne===H.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),e("button",{type:"button",disabled:be,onClick:()=>void q(R.groupKey,H,Ne),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),e("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},G&&e("span",{className:"nm-pill nm-num","data-tone":G.ok?"ok":"err",style:{fontSize:"10.5px"}},G.ok?`${nt(G.actualModel||"OK")} (hop ${G.hop}, ${G.latencyMs}ms)`:`HTTP ${G.status||"erro"}`),ye&&e("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:be,onClick:()=>void C(R.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),e("button",{type:"button",className:"nm-btn","data-variant":de?"primary":void 0,onClick:()=>f(de?null:R.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},de?"Concluir":"Editar"),e("button",{type:"button",className:"nm-btn",disabled:!L||ae,onClick:()=>void F(R.alias),style:{fontSize:"11px",padding:"4px 10px"}},ae?"Testando...":"Testar"))),de&&e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},e("select",{className:"nm-select",value:b,onChange:he=>S(String(he.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},y.map(he=>e("option",{key:he.id,value:he.id},he.label))),e("select",{className:"nm-select",value:h,onChange:he=>N(String(he.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},D.map(he=>e("option",{key:he,value:he},he))),e("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:x,onChange:he=>M(String(he.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),e("select",{className:"nm-select",value:k,onChange:he=>A(String(he.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,H.length)},(he,Ne)=>({v:String(Ne+1),label:`#${Ne+2}`})),{v:"last",label:"\xDAltimo"}].map(he=>e("option",{key:he.v,value:he.v},he.label))),e("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:be,onClick:()=>void X(R.groupKey,H),style:{fontSize:"11px",padding:"5px 12px"}},be?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),e("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),ie.length>0&&e("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${ie.slice(0,3).map(([R,P])=>`${R} (${P}\xD7)`).join(", ")}`)),fe.length===0?e("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):e(t.Fragment,null,e("div",{className:"nm-lr-table-wrap"},e("table",{className:"nm-lr-table"},e("colgroup",null,e("col",{style:{width:"11%"}}),e("col",{style:{width:"17%"}}),e("col",{style:{width:"30%"}}),e("col",{style:{width:"14%"}}),e("col",{style:{width:"10%"}}),e("col",{style:{width:"8%"}}),e("col",{style:{width:"10%"}})),e("thead",null,e("tr",null,e("th",null,"Hora"),e("th",null,"Tier"),e("th",null,"Modelo real"),e("th",null,"Provedor"),e("th",null,"Hop"),e("th",null,"Estado"),e("th",{className:"nm-lr-num"},"Lat\xEAncia"))),e("tbody",null,fe.map((R,P)=>e("tr",{key:`${R.ts}-${P}`},e("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},Si(R.ts)),e("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:R.requested_model},R.requested_model),e("td",{title:R.actual_model||"\u2014"},e("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},R.actual_model&&st(t,{model:R.actual_model,groupId:R.provider||void 0,size:13,hostUI:o.hostUI}),e("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},R.actual_model?nt(R.actual_model):"\u2014"))),e("td",{style:{color:"var(--nm-muted)"}},_i(R.provider,y)),e("td",null,e("span",{className:"nm-pill nm-num","data-tone":R.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},R.sticky_attempt&&R.sticky_attempt>0?`sticky #${R.sticky_attempt}`:`hop ${R.hop}`)),e("td",null,e("span",{className:"nm-pill nm-num","data-tone":R.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(R.status))),e("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${R.latency_ms}ms`)))))),e("div",{className:"nm-lr-cards"},fe.map((R,P)=>e("div",{key:`card-${R.ts}-${P}`,className:"nm-lr-card"},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},R.actual_model&&st(t,{model:R.actual_model,groupId:R.provider||void 0,size:14,hostUI:o.hostUI}),e("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:R.actual_model||R.requested_model},R.actual_model?nt(R.actual_model):R.requested_model)),e("span",{className:"nm-pill nm-num","data-tone":R.status===200?"ok":"err",style:{fontSize:"10px"}},String(R.status))),e("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},e("span",{className:"nm-mono"},R.requested_model),e("span",{className:"nm-num"},`${_i(R.provider,y)} / hop ${R.hop} / ${R.latency_ms}ms / ${Si(R.ts)}`))))))))}}const Ht={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function no(a){const t=String(a||"").toLowerCase();return t==="healthy"||t==="ok"?"ok":t==="warning"||t==="degraded"?"warn":t==="critical"||t==="error"?"error":"neutral"}function Ni(a){const t=String(a||"").toLowerCase();return t==="healthy"||t==="ok"?"Saud\xE1vel":t==="warning"||t==="degraded"?"Alerta":t==="critical"||t==="error"?"Cr\xEDtico":"Sem amostra"}function Wp(a){return a==="live"||a==="local_bench"?"ok":a==="stale"?"warn":a==="error"?"error":"neutral"}function Gp(a){return a==="live"?"Ao vivo":a==="local_bench"?"Benchmark local":a==="stale"?"Em cache":a==="error"?"Erro":"Sem dados"}function Lo(a){return a==="ok"?Ht.ok:a==="warn"?Ht.warn:a==="error"?Ht.error:"var(--text-secondary)"}const jo={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},La={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function Nd(a,t){const e=t&&typeof t=="object"?Object.values(t).filter(Boolean):[];let o=null,n=0;for(const s of e)if(s!=null&&s.testedAt){const c=Date.parse(s.testedAt);Number.isFinite(c)&&c>n&&(n=c,o=s.testedAt)}if(!a)return e.length>0?{status:"local_bench",fetched_at:o}:{status:"empty",fetched_at:null};const r=[a.models,a.snapshot,a.matrix,a.errors],i=r.find(s=>s.status==="live");if(i)return{status:"live",fetched_at:i.fetched_at,http_status:i.http_status};const l=r.find(s=>s.status==="stale");if(l)return{status:"stale",fetched_at:l.fetched_at,error:l.error,http_status:l.http_status};const u=r.find(s=>s.status==="error");return u?{status:"error",fetched_at:u.fetched_at,error:u.error,http_status:u.http_status}:e.length>0?{status:"local_bench",fetched_at:o||a.models.fetched_at||a.snapshot.fetched_at}:{status:"empty",fetched_at:a.models.fetched_at||a.snapshot.fetched_at}}function Cd(a){const t=a.react,e=t.createElement;function o(s){const c=Lo(s.tone);return e("span",{title:s.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${s.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",...La}},e("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),s.label)}function n(s){const{aggStatus:c}=s,p=Wp(c.status);return e("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...jo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),e(o,{tone:p,label:Gp(c.status),title:c.error||(c.status==="local_bench"?"Fonte: benchmark local de tool-calling (channel-monitor-v2 indispon\xEDvel via token MCP)":"Fonte: /api/v1/channel-monitor-v2")}),e("span",{"data-quality-summary-meta":"true",title:c.status==="local_bench"?"Fonte: benchmark local de tool-calling":"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",...La}},`${s.measuredCount} ${s.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${s.lastMeasuredIso?hn(s.lastMeasuredIso):"nunca"}, ${s.approvedCount} aprovados e ${s.rejectedCount} reprovados`)),e("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},gl.map(m=>{const d=s.range===m.value;return e("button",{key:m.value,type:"button","data-range":m.value,"data-active":d?"true":"false",onClick:()=>s.onChangeRange(m.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:d?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:d?"var(--affordance-selected)":"transparent",color:d?"var(--text-primary)":"var(--text-secondary)"}},m.label)})),s.platforms.length>0&&e("select",{"aria-label":"Filtrar plataforma",value:s.platform,onChange:m=>s.onChangePlatform(String(m.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},e("option",{value:"all"},"Todas plataformas"),s.platforms.map(m=>e("option",{key:m.value,value:m.value},m.label||m.value))),e("button",{type:"button","data-quality-measure-now":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer",opacity:s.measuring?.65:1,whiteSpace:"nowrap"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora"),e("button",{type:"button",disabled:s.loading||s.measuring,onClick:s.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:s.loading||s.measuring?"not-allowed":"pointer"}},s.loading?"Atualizando...":"Atualizar"))),c.error&&e("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Ht.warn:Ht.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Ht.warn:Ht.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${hn(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(s){var c,p,m,d,g,y,v,f,b;const S=(c=s.snapshot)==null?void 0:c.data,h=S?.metrics,N=S?.health,x=!!h&&typeof h?.success_rate=="number"&&(h.success_rate>0||typeof h.error_rate=="number"&&h.error_rate>0||h.request_count>0),M=Object.values(s.qualityBench||{}).filter(Boolean),k=!x&&M.length>0,A=M.filter(_=>_.online&&_.toolCallOk).length,T=M.length>0?A/M.length*100:null,w=M.map(_=>_.latencyMs).filter(_=>typeof _=="number"&&Number.isFinite(_)&&_>0).sort((_,U)=>_-U),E=w.length>0?w[Math.floor(w.length*.5)]:null,D=w.length>0?w[Math.min(w.length-1,Math.floor(w.length*.95))]:null,z=M.length>0?Math.round(M.reduce((_,U)=>_+(Number(U.qualityScore)||0),0)/M.length):null,I=T===null?"neutral":T>=80?"ok":T>=50?"warn":"error",F=[{label:"Disponibilidade",value:x?Gr(h?.success_rate):k&&T!==null?`${T.toFixed(1)}%`:"\u2014",sub:x?`Erro: ${Vr(h?.error_rate)}`:k?`${A}/${M.length} aprovados (benchmark local)`:"Sem amostras no per\xEDodo",tone:x?no(N?.error_rate):I},{label:"TTFT p50 / p95",value:h?`${yt((p=h.ttft)==null?void 0:p.p50_ms)} / ${yt((m=h.ttft)==null?void 0:m.p95_ms)}`:"\u2014",sub:((d=h?.ttft)==null?void 0:d.avg_ms)!==null&&((g=h?.ttft)==null?void 0:g.avg_ms)!==void 0?`M\xE9dia: ${yt(h.ttft.avg_ms)}`:k?"Indispon\xEDvel via token MCP":"Primeiro token",tone:no(N?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:h?`${yt((y=h.duration)==null?void 0:y.p50_ms)} / ${yt((v=h.duration)==null?void 0:v.p95_ms)}`:k&&E!==null?`${yt(E)} / ${yt(D)}`:"\u2014",sub:((f=h?.duration)==null?void 0:f.avg_ms)!==null&&((b=h?.duration)==null?void 0:b.avg_ms)!==void 0?`M\xE9dia: ${yt(h.duration.avg_ms)}`:k?"Lat\xEAncia do benchmark local":"Resposta completa"},{label:"Sa\xFAde geral",value:typeof N?.score=="number"?`${Math.round(N.score)}/100`:k&&z!==null?`${z}/100`:Ni(N?.overall),sub:S!=null&&S.coverage&&typeof S.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${S.coverage.aggregation_lag_seconds}s`:k?"Score m\xE9dio (benchmark local)":"Monitor de canais",tone:x?no(N?.overall):I}];return e("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},F.map(_=>e("div",{key:_.label,className:"ui-card",style:{...jo,borderLeft:_.tone&&_.tone!=="neutral"?`3px solid ${Lo(_.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},e("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},_.tone&&_.tone!=="neutral"?e("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:Lo(_.tone),flexShrink:0}}):null,_.label),e("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",...La}},_.value),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)",...La}},_.sub))))}function i(s){return e("div",{"data-quality-models-table":"true",className:"ui-card",style:{...jo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${s.rows.length})`),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),s.rows.length===0?e("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},e("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),e("button",{type:"button","data-quality-empty-measure":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora")):e("div",{style:{overflowX:"auto"}},e("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",...La}},e("thead",null,e("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>e("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),e("tbody",null,s.rows.map(c=>{const p=no(c.healthBand),m=c.bench,d=m?m.toolCallOk&&m.online?"ok":m.online||m.errorKind==="auth_error"?"warn":"error":"neutral",g=m?m.errorKind==="auth_error"?"Sem chave local":m.toolCallOk?`OK (${m.qualityScore}/100)`:`Falha (${m.qualityScore}/100)`:"Sem bench",y=typeof m?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(m.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,v=y===null?"neutral":y>=80?"ok":y>=50?"warn":"error";return e("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},e("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),e("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),e("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},e("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},y!==null&&e("div",{style:{width:`${Math.max(4,y)}%`,height:"100%",borderRadius:"999px",backgroundColor:Lo(v)}})),e("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},y!==null?`${y}`:"\u2014"))),e("td",{style:{padding:"8px",whiteSpace:"nowrap"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},e("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&e(o,{tone:p,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:Ni(c.healthBand)}))),e("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${yt(c.ttftP50Ms)} / ${yt(c.ttftP95Ms)}`),e("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.durationP50Ms!==null||c.durationP95Ms!==null?`${yt(c.durationP50Ms)} / ${yt(c.durationP95Ms)}`:typeof m?.latencyMs=="number"&&m.latencyMs>0?`${yt(m.latencyMs)} (bench)`:"\u2014"),e("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Ht.error:c.errorRatePct!==null&&c.errorRatePct>0?Ht.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),e("td",{style:{padding:"8px",whiteSpace:"nowrap"}},e(o,{tone:d,label:g,title:m?`${m.errorMsg||"Tool-calling verificado"} (${hn(m.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function l(s){var c;const p=kl((c=s.matrixState)==null?void 0:c.data);return e("div",{"data-quality-matrix":"true",className:"ui-card",style:{...jo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),e("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(m=>{const d=s.groupBy===m.id;return e("button",{key:m.id,type:"button",onClick:()=>s.onChangeGroupBy(m.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:d?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:d?"var(--affordance-selected)":"transparent",color:d?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},m.label)}))),p.channels.length===0||p.models.length===0?e("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):e("div",{style:{overflowX:"auto"}},e("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",...La}},e("thead",null,e("tr",null,e("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),p.models.map(m=>e("th",{key:m,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},m)))),e("tbody",null,p.channels.map(m=>e("tr",{key:m},e("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},m),p.models.map(d=>{var g,y,v,f,b,S,h,N;const x=(g=p.cells[m])==null?void 0:g[d];if(!x)return e("td",{key:`${m}::${d}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const M=no((y=x.health)==null?void 0:y.overall),k=M==="neutral"?"var(--border-primary)":Lo(M);return e("td",{key:`${m}::${d}`,title:`${m} / ${d} \u2014 Sa\xFAde: ${Ni((v=x.health)==null?void 0:v.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${k}`,whiteSpace:"nowrap"}},e("div",{style:{fontWeight:600,color:"var(--text-primary)"}},Gr((f=x.metrics)==null?void 0:f.success_rate)),e("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${yt(((S=(b=x.metrics)==null?void 0:b.ttft)==null?void 0:S.p50_ms)??((N=(h=x.metrics)==null?void 0:h.duration)==null?void 0:N.p50_ms))}`))})))))))}function u(s){var c,p;const m=((p=(c=s.errorsState)==null?void 0:c.data)==null?void 0:p.items)||[];return e("div",{"data-quality-errors":"true",className:"ui-card",style:{...jo,display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${m.length})`),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),m.length===0?e("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):e("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},m.map(d=>e("div",{key:d.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:d.ignored?.65:1,...La}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},d.category),d.ignored&&e(o,{tone:"neutral",label:"Ignorado no score"}),d.details&&d.details.length>0&&e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},d.details.slice(0,2).map(g=>[g.platform,g.model,g.status_code?`HTTP ${g.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),e("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},d.count>0&&e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${d.count}\xD7`),e("span",{style:{fontSize:"12px",fontWeight:600,color:d.ignored?"var(--text-secondary)":Ht.error}},Vr(d.rate)))))))}return function(s){const[c,p]=t.useState("24h"),[m,d]=t.useState("all"),[g,y]=t.useState("platform_model"),[v,f]=t.useState(!1),[b,S]=t.useState(!1),[h,N]=t.useState(null),[x,M]=t.useState(()=>s.initialBundle??null),k=t.useCallback(async()=>{if(!(s.initialBundle&&!s.token&&!s.loadToken)){f(!0);try{let z=String(s.token||"").trim();!z&&typeof s.loadToken=="function"&&(z=String(await s.loadToken()||"").trim());const I={range:c,...m!=="all"?{platforms:[m]}:{}},F=await Wr(a,z,I,g);M(F)}finally{f(!1)}}},[c,m,g,s.token]),A=t.useCallback(async()=>{var z,I;if(!b){S(!0),N("Medindo...");try{typeof s.onMeasureNow=="function"?await s.onMeasureNow(F=>N(F)):(z=s.onNotify)==null||z.call(s,{type:"info",text:"Medi\xE7\xE3o local indispon\xEDvel neste contexto."}),await k()}catch(F){(I=s.onNotify)==null||I.call(s,{type:"error",text:`Erro ao medir modelos: ${F?.message||"falha inesperada"}`})}finally{S(!1),N(null)}}},[b,s.onMeasureNow,s.onNotify,k]);t.useEffect(()=>{s.initialBundle||k()},[k,s.initialBundle]);const T=t.useMemo(()=>{var z,I,F,_;const U=((I=(z=x?.dimensions)==null?void 0:z.data)==null?void 0:I.platforms)||[];return U.length>0?U.map(q=>({value:q.value,label:q.label||q.value})):Array.from(new Set((((_=(F=x?.models)==null?void 0:F.data)==null?void 0:_.items)||[]).map(q=>q.platform).filter(Boolean))).map(q=>({value:q,label:q}))},[x]),w=t.useMemo(()=>{var z,I;return bl((I=(z=x?.models)==null?void 0:z.data)==null?void 0:I.items,s.qualityBench)},[x,s.qualityBench]),E=t.useMemo(()=>Nd(x,s.qualityBench),[x,s.qualityBench]),D=t.useMemo(()=>{let z=0,I=0,F=0,_=E.fetched_at||null;if(_){const U=Date.parse(_);Number.isFinite(U)&&(F=U)}for(const U of w){const q=U.bench;if(q!=null&&q.testedAt){const X=Date.parse(q.testedAt);Number.isFinite(X)&&X>F&&(F=X,_=q.testedAt)}if(q)q.online&&q.toolCallOk?z+=1:I+=1;else{const X=no(U.healthBand);X==="ok"?z+=1:X==="error"&&(I+=1)}}return{measuredCount:w.length,approvedCount:z,rejectedCount:I,lastMeasuredIso:_}},[w,E.fetched_at]);return e("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},e(n,{range:c,onChangeRange:p,platform:m,platforms:T,onChangePlatform:d,loading:v,measuring:b,measureProgress:h,onMeasureNow:()=>void A(),onRefresh:()=>void k(),aggStatus:E,measuredCount:D.measuredCount,approvedCount:D.approvedCount,rejectedCount:D.rejectedCount,lastMeasuredIso:D.lastMeasuredIso}),e(r,{snapshot:x?.snapshot??null,qualityBench:s.qualityBench}),e(i,{rows:w,modelsState:x?.models??null,measuring:b,measureProgress:h,onMeasureNow:()=>void A()}),e(l,{matrixState:x?.matrix??null,groupBy:g,onChangeGroupBy:y}),e(u,{errorsState:x?.errors??null}))}}const $n=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function Md(a,t){var e;const o=a.createElement,n=(e=t.hostUI)==null?void 0:e.Tabs,r=Number(t.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,l=$n.map(s=>({value:s.id,label:s.id==="autopilot"&&i>0?`${s.label} (${i})`:s.label})),u={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:u},o(n,{value:t.active,items:l,label:"Subse\xE7\xF5es de Roteamento",onValueChange:t.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:u},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},l.map(s=>{const c=t.active===s.value;return o("button",{key:s.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>t.onChange(s.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},s.label)})))}function Ad(a){const t=a.react,e=t.createElement;return function(o){const[n,r]=t.useState(o.initialSubsection??"ranking"),i=$n.find(u=>u.id===n)??$n[0],l=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return e("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},Md(t,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),e("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),e("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),l)}}const Xt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),Td=`
[data-overview-tab] {
  --ov-ok: var(--green-11, ${Xt.dark.ok});
  --ov-warn: var(--amber-11, ${Xt.dark.warn});
  --ov-err: var(--red-11, ${Xt.dark.err});
  --ov-bg-panel: var(--bg-panel, var(--surface-panel, Canvas));
  --ov-surface-inset: var(--surface-inset, var(--bg-app, Canvas));
  --ov-border: var(--border-primary, var(--border-standard, currentColor));
  --ov-border-strong: var(--border-prominent, var(--border-control, currentColor));
  --ov-fg: var(--text-primary, CanvasText);
  --ov-fg-sec: var(--text-secondary, CanvasText);
  --ov-fg-ter: var(--text-tertiary, GrayText);
  --ov-accent: var(--affordance-accent-prominent, var(--accent-9, AccentColor));
  --ov-accent-soft: var(--accent-3, color-mix(in srgb, var(--ov-accent) 14%, transparent));
  --ov-accent-border: var(--accent-7, color-mix(in srgb, var(--ov-accent) 42%, transparent));
  --ov-on-accent: var(--text-on-accent, Canvas);
  --ov-subtle: var(--affordance-subtle, color-mix(in srgb, currentColor 6%, transparent));
  --ov-selected: var(--affordance-selected, color-mix(in srgb, currentColor 12%, transparent));

  display: flex;
  flex-direction: column;
  gap: 14px;
  font-family: inherit;
  color: var(--ov-fg);
  min-width: 0;
}

@media (prefers-color-scheme: light) {
  [data-overview-tab]:not([data-theme="dark"]) {
    --ov-ok: var(--green-11, ${Xt.light.ok});
    --ov-warn: var(--amber-11, ${Xt.light.warn});
    --ov-err: var(--red-11, ${Xt.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${Xt.light.ok});
  --ov-warn: var(--amber-11, ${Xt.light.warn});
  --ov-err: var(--red-11, ${Xt.light.err});
}

[data-overview-tab] * {
  box-sizing: border-box;
}

[data-overview-tab] button {
  font-family: inherit;
}

.ov-num {
  font-variant-numeric: tabular-nums;
}

.ov-card {
  background: var(--ov-bg-panel);
  border: 1px solid var(--ov-border);
  border-radius: 16px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.ov-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ov-fg);
  letter-spacing: -0.01em;
}

.ov-meta-line {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--ov-fg-ter);
  font-variant-numeric: tabular-nums;
}

.ov-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
  display: inline-block;
}

.ov-dot[data-tone="ok"] { background: var(--ov-ok); }
.ov-dot[data-tone="warn"] { background: var(--ov-warn); }
.ov-dot[data-tone="err"] { background: var(--ov-err); }
.ov-dot[data-tone="neutral"] { background: var(--ov-fg-ter); }

/* \u2500\u2500 Hero de autonomia \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ov-hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.ov-hero-balance-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.ov-hero-kicker {
  font-size: 12.5px;
  color: var(--ov-fg-sec);
  font-weight: 500;
}

.ov-hero-balance {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--ov-fg);
  font-variant-numeric: tabular-nums;
}

.ov-hero-sentence {
  margin: 4px 0 0;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--ov-fg-sec);
}

.ov-controls-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ov-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 10px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-border);
}

.ov-seg-btn {
  border: none;
  background: transparent;
  color: var(--ov-fg-ter);
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

.ov-seg-btn:hover {
  color: var(--ov-fg);
}

.ov-seg-btn[data-active="true"] {
  background: var(--ov-selected);
  color: var(--ov-fg);
  font-weight: 600;
}

.ov-refresh-btn {
  border: 1px solid var(--ov-border);
  background: var(--ov-subtle);
  color: var(--ov-fg-sec);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 9px;
  cursor: pointer;
}

.ov-refresh-btn:hover:not(:disabled) {
  border-color: var(--ov-border-strong);
  color: var(--ov-fg);
}

.ov-refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* \u2500\u2500 Gr\xE1fico SVG de \xE1rea \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ov-chart-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}

.ov-chart-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}

.ov-chart-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ov-fg-ter);
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.ov-chart-tooltip {
  position: absolute;
  top: 6px;
  right: 8px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-border-strong);
  border-radius: 10px;
  padding: 7px 10px;
  font-size: 11.5px;
  color: var(--ov-fg);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 2;
  font-variant-numeric: tabular-nums;
}

.ov-hero-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ov-border);
}

/* \u2500\u2500 Faixa "Hoje" (1 faixa horizontal com divis\xF3rias, n\xE3o 4 cards) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ov-today-wrap {
  background: var(--ov-bg-panel);
  border: 1px solid var(--ov-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.ov-today-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px 10px;
  border-bottom: 1px solid var(--ov-border);
  gap: 8px;
  flex-wrap: wrap;
}

.ov-today {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.ov-today-cell {
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--ov-border);
}

.ov-today-cell:last-child {
  border-right: none;
}

.ov-today-label {
  font-size: 12px;
  color: var(--ov-fg-ter);
  font-weight: 500;
}

.ov-today-val {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--ov-fg);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.ov-today-delta {
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ov-today-delta[data-tone="ok"] { color: var(--ov-ok); }
.ov-today-delta[data-tone="warn"] { color: var(--ov-warn); }
.ov-today-delta[data-tone="neutral"] { color: var(--ov-fg-ter); }

/* \u2500\u2500 Grid 2 colunas (Dinheiro + Sa\xFAde) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ov-grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

/* \u2500\u2500 Barras horizontais ("Para onde vai o dinheiro") \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ov-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ov-bar-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.ov-bar-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  min-width: 0;
}

.ov-bar-name {
  color: var(--ov-fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ov-bar-name[data-unused="true"] {
  color: var(--ov-fg-ter);
}

.ov-bar-right {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.ov-bar-cost {
  font-weight: 600;
  color: var(--ov-fg);
}

.ov-bar-sub {
  font-size: 11.5px;
  color: var(--ov-fg-ter);
}

.ov-bar-track {
  height: 6px;
  border-radius: 999px;
  background: var(--ov-surface-inset);
  overflow: hidden;
}

.ov-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--ov-accent);
  transition: width 0.2s ease;
}

/* \u2500\u2500 Sa\xFAde dos grupos \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ov-health-list {
  display: flex;
  flex-direction: column;
}

.ov-health-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ov-border);
}

.ov-health-row:first-child { padding-top: 2px; }
.ov-health-row:last-child { border-bottom: none; padding-bottom: 2px; }

.ov-health-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-health-name-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ov-health-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--ov-fg);
}

.ov-health-metrics {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--ov-fg-sec);
  font-variant-numeric: tabular-nums;
}

.ov-health-cause {
  font-size: 11.5px;
  padding-left: 15px;
  color: var(--ov-warn);
}

.ov-health-cause[data-tone="err"] {
  color: var(--ov-err);
}

/* \u2500\u2500 Gasto por agente \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ov-root {
  padding-bottom: 36px;
  overflow: visible;
}

.ov-card {
  overflow: visible;
}

.ov-meta-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ov-empty-agents {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--ov-surface-inset);
}

.ov-empty-agents p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ov-fg-sec);
  max-width: 62ch;
}

.ov-empty-agents p strong {
  color: var(--ov-fg);
  font-weight: 600;
}

.ov-empty-agents-cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.ov-btn-disabled {
  border: 1px solid var(--ov-border);
  background: var(--ov-subtle);
  color: var(--ov-fg-ter);
  font-size: 12.5px;
  font-weight: 500;
  padding: 7px 14px;
  border-radius: 9px;
  cursor: not-allowed;
  opacity: 0.65;
}

.ov-hint {
  font-size: 11.5px;
  color: var(--ov-fg-ter);
}

/* \u2500\u2500 Erros isolados por bloco e Skeleton \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ov-block-error {
  padding: 11px 13px;
  border-radius: 10px;
  background: var(--ov-surface-inset);
  border: 1px solid var(--ov-err);
  color: var(--ov-err);
  font-size: 12px;
  line-height: 1.45;
}

.ov-stale-note {
  font-size: 11.5px;
  color: var(--ov-warn);
}

@keyframes ov-pulse {
  0% { opacity: 0.45; }
  50% { opacity: 0.85; }
  100% { opacity: 0.45; }
}

.ov-skel {
  display: block;
  background: var(--ov-subtle);
  border-radius: 8px;
  animation: ov-pulse 1.3s ease-in-out infinite;
}

/* \u2500\u2500 Responsividade (420px / <= 760px) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
@media (max-width: 760px) {
  .ov-grid2 {
    grid-template-columns: 1fr;
  }
  .ov-today {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ov-today-cell {
    border-right: none;
    border-bottom: 1px solid var(--ov-border);
  }
  .ov-today-cell:nth-child(odd) {
    border-right: 1px solid var(--ov-border);
  }
  .ov-today-cell:nth-last-child(-n+2) {
    border-bottom: none;
  }
  .ov-card {
    padding: 14px 14px;
  }
  .ov-hero-balance {
    font-size: 27px;
  }
}
`;function Vp(a,t,e,o){const n=a.createElement,r=Eo(e),i=t?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):wn(e,o)}function zd(a,t){return t==="tokens"?a.tokens:t==="requests"?a.requests:a.cost}function Id(a,t){return t==="tokens"?yn(a):t==="requests"?ia(a):Fa(a)}function Jp(a,t){var e;const o=(e=a?.trend.data)==null?void 0:e.average7d;return o?t==="tokens"?o.avgDailyTokens:t==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function $d(a){const t=a.react,e=t.createElement,o=_n(a);function n(l){var u,s,c,p;const m=((u=l.block)==null?void 0:u.status)??"empty",d=((s=l.block)==null?void 0:s.source)==="cache"&&(m==="live"||m==="empty")?"stale":m,g=d==="live"?"ok":d==="stale"?"warn":d==="error"?"err":"neutral",y=d==="live"?"Ao vivo":d==="stale"?"Em cache":d==="error"?"Erro":"Sem leitura";return e("span",{className:"ov-meta-line","data-block-status":d,"data-block-source":((c=l.block)==null?void 0:c.source)??"none",title:l.sourceLabel},e("span",{className:"ov-meta-status"},e("span",{className:"ov-dot","data-tone":g,"aria-hidden":"true"}),e("span",null,y)),((p=l.block)==null?void 0:p.fetched_at)&&e("span",{className:"ov-num"},Vp(t,o,l.block.fetched_at,l.nowMs)))}const r=xi(t);function i(l){const u=t.useMemo(()=>l.points.length<=l.range?l.points:l.points.slice(-l.range),[l.points,l.range]).map(c=>({id:c.date,label:c.labelShort,value:zd(c,l.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:Id(zd(c,l.metric),l.metric),tooltipSub:`${yn(c.tokens)} tokens, ${ia(c.requests)} requisi\xE7\xF5es`})),s=l.avgValue!==null&&Number.isFinite(l.avgValue)&&l.avgValue>0?`m\xE9dia 7d ${Id(l.avgValue,l.metric)}`:void 0;return e(r,{points:u,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:l.avgValue,avgLabel:s,ariaLabel:`Curva de ${l.metric} dos \xFAltimos ${l.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(l){var u,s,c,p,m,d,g,y;const[v,f]=t.useState(()=>l.initialSnapshot??null),[b,S]=t.useState(()=>l.initialLoading??(!l.initialSnapshot&&!!(l.token||l.loadToken))),[h,N]=t.useState("cost"),[x,M]=t.useState(30),[k,A]=t.useState("group"),T=l.nowMs??Date.now(),w=t.useCallback(async()=>{if(!(l.initialSnapshot&&!l.token&&!l.loadToken)){S(!0);try{let P=String(l.token||"").trim();!P&&typeof l.loadToken=="function"&&(P=String(await l.loadToken()||"").trim());const H=await Ml(a,{token:P,nowMs:l.nowMs,catalogSnapshot:l.catalogSnapshot});f(H),typeof l.onRefresh=="function"&&l.onRefresh()}finally{S(!1)}}},[l.token,l.loadToken,l.initialSnapshot,l.nowMs,l.catalogSnapshot]);t.useEffect(()=>{if(l.initialSnapshot){f(l.initialSnapshot),S(!!l.initialLoading);return}!l.token&&!l.loadToken||w()},[l.initialSnapshot,l.initialLoading,l.token,w]);const E=b&&!v,D=v?.balance??null,z=v?.trend??null,I=Jp(v,h),F=((u=z?.data)==null?void 0:u.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",_=e("section",{className:"ov-card","data-overview-block":"autonomy"},E?e(t.Fragment,null,e("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),e("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),e("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),e("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):e(t.Fragment,null,e("div",{className:"ov-hero-top"},e("div",{className:"ov-hero-balance-wrap"},e("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),D?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"balance"},Ea("o saldo",D.error)):e("div",{className:"ov-hero-balance","data-overview-balance":"true"},Fa(((s=D?.data)==null?void 0:s.balanceUsd)??null)),e("p",{className:"ov-hero-sentence","data-overview-runway":"true"},F)),e("div",{className:"ov-controls-row"},e("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(P=>e("button",{key:P.id,type:"button",className:"ov-seg-btn","data-metric":P.id,"data-active":h===P.id?"true":"false",onClick:()=>N(P.id)},P.label))),e("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(P=>e("button",{key:P.id,type:"button",className:"ov-seg-btn","data-range":String(P.id),"data-active":x===P.id?"true":"false",onClick:()=>M(P.id)},P.label))),e("button",{type:"button",className:"ov-refresh-btn",disabled:b,onClick:()=>void w()},b?"Atualizando...":"Atualizar"))),z?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"trend"},Ea("a curva de gasto",z.error)):e(i,{points:((c=z?.data)==null?void 0:c.points)||[],metric:h,range:x,avgValue:I}),e("div",{className:"ov-hero-foot"},e(n,{block:z??D,sourceLabel:"NexusMind API",nowMs:T}),((m=(p=z?.data)==null?void 0:p.average7d)==null?void 0:m.hasHistory)&&e("span",{className:"ov-hint"},"M\xE9dia de 7 dias completos (exclui hoje parcial)"),(D?.status==="stale"||z?.status==="stale")&&e("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),U=v?.today??null,q=U?.data??null,X=e("section",{className:"ov-today-wrap","data-overview-block":"today"},e("div",{className:"ov-today-head"},e("div",{style:{display:"flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap"}},e("h2",{className:"ov-section-title"},"Hoje"),e("span",{className:"ov-hint"},"Total real do servidor (hoje, parcial)")),e(n,{block:U,sourceLabel:"dashboard/stats",nowMs:T})),E?e("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(P=>e("span",{key:P,className:"ov-skel",style:{height:"54px"}}))):U?.status==="error"?e("div",{style:{padding:"14px 18px"}},e("div",{className:"ov-block-error","data-block-error":"today"},Ea("os dados de hoje",U.error))):e("div",{className:"ov-today"},e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),e("span",{className:"ov-today-val"},Fa(q?.costUsd??null)),q!=null&&q.costDelta.label?e("span",{className:"ov-today-delta","data-tone":q.costDelta.tone},q.costDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Tokens"),e("span",{className:"ov-today-val"},yn(q?.tokens??null)),q!=null&&q.tokensDelta.label?e("span",{className:"ov-today-delta","data-tone":q.tokensDelta.tone},q.tokensDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),e("span",{className:"ov-today-val"},ia(q?.requests??null)),q!=null&&q.requestsDelta.label?e("span",{className:"ov-today-delta","data-tone":q.requestsDelta.tone},q.requestsDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),e("span",{className:"ov-today-val"},bn(q?.ttftMs??null)),e("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),C=v?.money??null,L=k==="group"?((d=C?.data)==null?void 0:d.groups)||[]:((g=C?.data)==null?void 0:g.models)||[],J=L.reduce((P,H)=>Math.max(P,H.costUsd),0),ne=e("section",{className:"ov-card","data-overview-block":"money"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),e("span",{className:"ov-hint"},(y=C?.data)!=null&&y.sampleNotice?`\xDAltimos 30 dias (${C.data.sampleNotice})`:"\xDAltimos 30 dias")),e("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(P=>e("button",{key:P.id,type:"button",className:"ov-seg-btn","data-money-mode":P.id,"data-active":k===P.id?"true":"false",onClick:()=>A(P.id)},P.label)))),E?e("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(P=>e("span",{key:P,className:"ov-skel",style:{height:"28px"}}))):C?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"money"},Ea("a distribui\xE7\xE3o de gasto",C.error)):L.length===0?e("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):e("div",{className:"ov-bars"},L.slice(0,8).map(P=>{const H=J>0&&P.costUsd>0?Math.max(3,Math.min(100,P.costUsd/J*100)):0;return e("div",{key:P.id,className:"ov-bar-row","data-money-item":P.name},e("div",{className:"ov-bar-head"},e("span",{className:"ov-bar-name","data-unused":P.unused?"true":"false"},P.name),e("span",{className:"ov-bar-right"},!P.unused&&e("span",{className:"ov-bar-cost"},Fa(P.costUsd)),e("span",{className:"ov-bar-sub"},P.subtitle))),e("div",{className:"ov-bar-track"},e("div",{className:"ov-bar-fill",style:{width:`${H.toFixed(1)}%`}})))}))),V=v?.health??null,j=V?.data||[],te=e("section",{className:"ov-card","data-overview-block":"health"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),e("span",{className:"ov-hint"},"\xDAltimas 24 horas")),e(n,{block:V,sourceLabel:"channel-monitor-v2",nowMs:T})),E?e("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(P=>e("span",{key:P,className:"ov-skel",style:{height:"30px"}}))):V?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"health"},Ea("a sa\xFAde dos grupos",V.error)):j.length===0?e("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):e("div",{className:"ov-health-list"},j.map(P=>e("div",{key:P.id,className:"ov-health-row","data-health-group":P.name},e("div",{className:"ov-health-main"},e("span",{className:"ov-health-name-wrap"},e("span",{className:"ov-dot","data-tone":P.tone,"aria-hidden":"true"}),e("span",{className:"ov-health-name"},P.name)),e("span",{className:"ov-health-metrics"},e("span",null,Fo(P.availabilityPct,1)),e("span",{style:{color:"var(--ov-fg-ter)"}},bn(P.ttftP50Ms)))),P.cause&&e("div",{className:"ov-health-cause","data-tone":P.tone},P.cause))))),se=v?.agents??null,ie=se?.data??null,pe=(ie?.report.agents||[]).filter(P=>P.agent!==pa),fe=pe.reduce((P,H)=>Math.max(P,H.actual_cost),0),R=e("section",{className:"ov-card","data-overview-block":"agents"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Gasto por agente"),e("span",{className:"ov-hint"},ie!=null&&ie.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${ie.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),e(n,{block:se,sourceLabel:"usage",nowMs:T})),E?e("span",{className:"ov-skel",style:{height:"72px"}}):se?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"agents"},Ea("o gasto por agente",se.error)):!(ie!=null&&ie.hasAttributedAgents)||pe.length===0?e("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},e("p",null,e("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),e("div",{className:"ov-empty-agents-cta"},e("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),e("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):e("div",{className:"ov-bars"},pe.map(P=>{const H=fe>0&&P.actual_cost>0?Math.max(3,Math.min(100,P.actual_cost/fe*100)):0;return e("div",{key:P.agent,className:"ov-bar-row","data-agent-row":P.agent},e("div",{className:"ov-bar-head"},e("span",{className:"ov-bar-name"},P.agent),e("span",{className:"ov-bar-right"},e("span",{className:"ov-bar-cost"},Fa(P.actual_cost)),e("span",{className:"ov-bar-sub"},`${ia(P.requests)} ${P.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),e("div",{className:"ov-bar-track"},e("div",{className:"ov-bar-fill",style:{width:`${H.toFixed(1)}%`}})))})));return e("div",{className:"ov-root","data-overview-tab":"true"},e("style",{"data-overview-tab-css":"true"},Td),_,X,e("div",{className:"ov-grid2"},ne,te),R)}}const Fd="nexusmind.models.filters.v1",Ed=5*60*1e3,Fn=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:ki}),Qp=new Set(["active","disabled","all"]),Hp=new Set(["all","auto","vip","blocked"]),Xp=new Set(["all","approved","rejected","unmeasured"]),Yp=new Set(["all","free","up_to_1","up_to_5","above_5"]),Zp=new Set(["most_used_30d","name","cost","latency","score"]),em=new Set([25,50,100]);function Pd(a,t={...Fn,providers:[]}){const e=Array.isArray(a.providers)?Array.from(new Set(a.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in Vt))):[...t.providers],o=Qp.has(a.state)?a.state:t.state,n=Hp.has(a.designation)?a.designation:t.designation,r=Xp.has(a.quality)?a.quality:t.quality,i=Yp.has(a.cost)?a.cost:t.cost,l=Zp.has(a.sort)?a.sort:t.sort,u=Number(a.pageSize),s=em.has(u)?u:t.pageSize;return{search:typeof a.search=="string"?a.search:t.search,providers:e,group:typeof a.group=="string"&&a.group.trim()?a.group.trim():t.group,state:o,designation:n,quality:r,cost:i,sort:l,pageSize:s}}function Od(a){return a.search.trim()!==""||a.providers.length>0||a.group!=="all"||a.state!=="active"||a.designation!=="all"||a.quality!=="all"||a.cost!=="all"||a.sort!=="most_used_30d"}function Ci(a){let t=0;return a.group!=="all"&&(t+=1),a.state!=="active"&&(t+=1),a.designation!=="all"&&(t+=1),a.quality!=="all"&&(t+=1),a.cost!=="all"&&(t+=1),t}const En=new Map;function Dd(a){const t=a.trim();return t?`${t.slice(0,12)}:${t.length}`:""}function Mi(a,t=Date.now()){const e=Dd(a);if(!e)return null;const o=En.get(e);return o?t-o.fetchedAt>Ed?(En.delete(e),null):o:null}function qd(a,t,e=Date.now()){const o=Dd(a);o&&En.set(o,{...t,fetchedAt:e})}function tm(){En.clear()}const Ai=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados (permanente)",destructive:!0,confirmTitle:"Desativar modelos filtrados permanentemente?",confirmDescription:"Desativa\xE7\xE3o manual permanente: os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo at\xE9 voc\xEA reativ\xE1-los manualmente."},{id:"disable_free",label:"Desativar modelos :free (permanente)",destructive:!0,confirmTitle:"Desativar modelos :free permanentemente?",confirmDescription:"Desativa\xE7\xE3o manual permanente: os modelos gratuitos (:free) ficar\xE3o ocultos at\xE9 voc\xEA reativ\xE1-los manualmente."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Quarentenar modelos com erro",destructive:!0,confirmTitle:"Colocar modelos com erro em quarentena tempor\xE1ria?",confirmDescription:"Modelos com falha nos testes recentes entram em quarentena com prazo no roteador local (sem desativa\xE7\xE3o permanente) e s\xE3o reavaliados automaticamente a cada 5 minutos."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),Ud=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function Ld(a){const t=Number.isFinite(a)?Math.max(0,Math.floor(a)):0;return t===0?"Ainda n\xE3o usado":t===1?"Usado por 1 agente":`Usado por ${t} agentes`}function jd(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":hi(a)}function Bd(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a===0?"Gr\xE1tis":`${hi(a)}/M`}function Rd(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":a<1e3?`${Math.round(a)} ms`:`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function Kd(a,t){const e=Math.max(0,Math.floor(a));return t?{text:e===1?"1 modelo desativado exibido ao final da lista.":`${e} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:e===1?"1 modelo desativado est\xE1 oculto.":`${e} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function Pn(a){var t,e;const o={};try{const n=((e=(t=a?.agents)==null?void 0:t.snapshot)==null?void 0:e.call(t))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const l of i){const u=String(l?.key||"");if(!u||r.has(u))continue;r.add(u);const s=l!=null&&l.config&&typeof l.config=="object"?l.config:{},c=String(s?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function Wd(a,t,e,o){var n;const r=String(a?.id||"").trim().toLowerCase();if(r.includes(":free")||r.endsWith("-free")||r.endsWith("/free"))return 0;if(e){const l=Rr(a.id,o||a.primaryGroup,e);if(l)return l.source==="none"||l.input_per_mtok===null?null:l.output_per_mtok!==null?l.input_per_mtok*.7+l.output_per_mtok*.3:l.input_per_mtok}const i=[a.costPerMillion,a.price_per_m,(n=a.pricing)==null?void 0:n.per_million];for(const l of i){const u=typeof l=="string"?Number(l):l;if(typeof u=="number"&&Number.isFinite(u)&&u>=0)return u}if(a.pricing&&(a.pricing.prompt!==void 0||a.pricing.completion!==void 0)){const l=Number(a.pricing.prompt??0),u=Number(a.pricing.completion??0);if(Number.isFinite(l)&&Number.isFinite(u)&&l>=0&&u>=0){if(l===0&&u===0)return 0;const s=u>0?l*.7+u*.3:l;return s<.01?s*1e6:s}}if(t&&typeof t=="object"){const l=Number(t.costPerMillion??t.cost_per_m);if(Number.isFinite(l)&&l>=0)return l;const u=Number(t.actual_cost??t.cost),s=Number(t.total_tokens??t.tokens);if(Number.isFinite(u)&&Number.isFinite(s)&&s>0&&u>=0)return u/s*1e6}return null}function Gd(a){return a===null||!Number.isFinite(a)?"unknown":a<=0?"free":a<=1?"up_to_1":a<=5?"up_to_5":"above_5"}function Vd(a,t){const e=typeof a?.score=="number"&&Number.isFinite(a.score)?a.score:typeof t?.qualityScore=="number"&&Number.isFinite(t.qualityScore)?t.qualityScore:null;return a?.status==="approved"||t?.toolCallOk===!0?{bucket:"approved",score:e}:a?.status==="rejected"||t?.toolCallOk===!1||t&&t.online===!1?{bucket:"rejected",score:e}:{bucket:"unmeasured",score:e}}function Jd(a){var t,e,o,n,r,i,l,u,s;if(a.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((t=a.testRes)==null?void 0:t.status)==="testing"||((e=a.qualRes)==null?void 0:e.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=a.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=a.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=a.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),p=typeof((i=a.monitor)==null?void 0:i.errorRate)=="number"?a.monitor.errorRate:0,m=(l=a.quarantine)!=null&&l.expiresAt?Date.parse(a.quarantine.expiresAt):NaN,d=!!(a.quarantine&&(!Number.isFinite(m)||m>Date.now())),g=!!(a.qualityBench&&(!a.qualityBench.online||a.qualityBench.toolCallOk===!1));return d||c==="degraded"||c==="warning"||c==="critical"||p>=.05||g?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:d?((u=a.quarantine)==null?void 0:u.reason)||"Modelo em quarentena tempor\xE1ria":p>=.05?`Taxa de erro de ${Math.round(p*100)}% nas \xFAltimas 24 h`:g?((s=a.qualityBench)==null?void 0:s.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function On(a,t){const e=t[a],o=String(e?.groupName||e?.platformLabel||a.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||e?.platformLabel||o||"Geral"}function Qd(a,t,e){switch(e){case"name":return a.id.localeCompare(t.id);case"cost":{const o=a.costPerMillionUsd===null?Number.POSITIVE_INFINITY:a.costPerMillionUsd,n=t.costPerMillionUsd===null?Number.POSITIVE_INFINITY:t.costPerMillionUsd;return o!==n?o-n:a.id.localeCompare(t.id)}case"latency":{const o=a.latencyP50Ms===null?Number.POSITIVE_INFINITY:a.latencyP50Ms,n=t.latencyP50Ms===null?Number.POSITIVE_INFINITY:t.latencyP50Ms;return o!==n?o-n:a.id.localeCompare(t.id)}case"score":{const o=a.qualityScore===null?Number.NEGATIVE_INFINITY:a.qualityScore,n=t.qualityScore===null?Number.NEGATIVE_INFINITY:t.qualityScore;return n!==o?n-o:a.id.localeCompare(t.id)}case"most_used_30d":default:{const o=a.spend30dUsd??0,n=t.spend30dUsd??0;return n!==o?n-o:t.agentCount!==a.agentCount?t.agentCount-a.agentCount:a.id.localeCompare(t.id)}}}function Hd(a,t,e){const o=new Set(t||[]),n=e?ra(e):[],r=new Set;if(n.length>0&&e)for(const l of n)for(const u of Ya(l.provider_id,e)){const s=String(u?.id||"").trim();s&&r.add(s)}else for(const l of a||[]){const u=String(l?.id||"").trim();u&&r.add(u)}let i=0;for(const l of r)o.has(l)||(i+=1);return i}function Xd(a){const t=new Set(a.disabledModels||[]),e=a.spendByModel||{},o=a.monitorByModel||{},n=a.agentCountsByModel||{},r=a.usageByModelCache||{},i=a.modelTests||{},l=a.modelQualifications||{},u=a.qualityBench||{},s=a.quarantines||{},c=String(a.searchQuery||"").trim().toLowerCase(),p=Array.isArray(a.selectedProviders)?a.selectedProviders:[],m=new Set(p),d=a.stateFilter??(a.showDisabled?"all":"active"),g=a.designationFilter??"all",y=a.qualityFilter??"all",v=a.costFilter??"all",f=a.sortBy??"most_used_30d",b=a.catalogSnapshot?ra(a.catalogSnapshot):[],S=b.length>0,h=S?Io(b):a.activeGroups,N=S?Object.fromEntries(h.map(C=>[C.id,C])):a.activeGroupsMap;let x=a.models||[];if(S&&a.catalogSnapshot){const C=new Map;for(const L of b)for(const J of Ya(L.provider_id,a.catalogSnapshot)){const ne=C.get(J.id);if(ne){const V=Array.isArray(ne.groups)?[...ne.groups]:[];V.includes(L.provider_id)||V.push(L.provider_id),ne.groups=V}else C.set(J.id,{id:J.id,name:J.name,primaryGroup:L.provider_id,groups:[L.provider_id]})}x=Array.from(C.values())}const M=[],k={};for(const C of x){const L=String(C?.id||"").trim();if(!L)continue;const J=S&&Array.isArray(C.groups)&&C.groups.length>0?C.groups:a.getModelGroups(C,N),ne=t.has(L),V=(a.selectedGroup!=="all"&&J.includes(a.selectedGroup)?a.selectedGroup:null)||(C.primaryGroup&&N[C.primaryGroup]?C.primaryGroup:null)||J[0]||"nexusmind_openai",j=On(V,N),te=N[V],se=Da({model:L,platform:te?.platformKey,groupId:V,groupLabel:j});k[se]=(k[se]??0)+1;const ie=Number(n[L]??0),pe=r[L],fe=typeof e[L]=="number"?e[L]:typeof pe?.actual_cost=="number"?pe.actual_cost:typeof pe?.cost=="number"?pe.cost:null,R=typeof fe=="number"&&Number.isFinite(fe)&&fe>0?fe:null,P=Wd(C,pe,a.catalogSnapshot,V),H=Gd(P),G=i[L],ae=l[L],de=o[L],ye=u[L],be=typeof de?.p50Ms=="number"&&de.p50Ms>0?de.p50Ms:typeof G?.latency=="number"&&G.latency>0?G.latency:typeof ye?.latencyMs=="number"&&ye.latencyMs>0?ye.latencyMs:typeof pe?.avgLatencyMs=="number"&&pe.avgLatencyMs>0?pe.avgLatencyMs:null,he=Vd(ae,ye),Ne=Jd({isDisabled:ne,testRes:G,qualRes:ae,monitor:de,qualityBench:ye,quarantine:s[L]}),De=a.vipPolicy?Ra(L,V,a.vipPolicy,a.disabledModels):ne?"blocked":"auto";M.push({id:L,item:C,brand:se,isDisabled:ne,groupId:V,groups:J,groupLabel:j,agentCount:ie,usageSubtext:Ld(ie),spend30dUsd:R,costPerMillionUsd:P,costBucket:H,latencyP50Ms:be,qualityBucket:he.bucket,qualityScore:he.score,status:Ne,accessMode:De,testRes:G,qualRes:ae})}const A=C=>!c||C.id.toLowerCase().includes(c)||C.groupLabel.toLowerCase().includes(c)||(Vt[C.brand]||"").toLowerCase().includes(c),T=C=>m.size===0||m.has(C.brand),w=C=>a.selectedGroup==="all"||C.groups.includes(a.selectedGroup),E=C=>d==="all"||(d==="active"?!C.isDisabled:C.isDisabled),D=C=>g==="all"||C.accessMode===g,z=C=>y==="all"||C.qualityBucket===y,I=C=>v==="all"||C.costBucket===v,F={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const C of h)F.groups[C.id]=0;const _=[],U=[];for(const C of M){const L=A(C),J=T(C),ne=w(C),V=E(C),j=D(C),te=z(C),se=I(C);if(L&&ne&&V&&j&&te&&se&&(F.providers[C.brand]=(F.providers[C.brand]??0)+1),L&&J&&V&&j&&te&&se){F.groups.all+=1;for(const ie of C.groups)F.groups[ie]=(F.groups[ie]??0)+1}L&&J&&ne&&j&&te&&se&&(F.state.all+=1,C.isDisabled?F.state.disabled+=1:F.state.active+=1),L&&J&&ne&&V&&te&&se&&(F.designation.all+=1,F.designation[C.accessMode]+=1),L&&J&&ne&&V&&j&&se&&(F.quality.all+=1,F.quality[C.qualityBucket]+=1),L&&J&&ne&&V&&j&&te&&(F.cost.all+=1,C.costBucket!=="unknown"&&(F.cost[C.costBucket]+=1)),L&&J&&ne&&j&&te&&se&&(C.isDisabled?U.push(C):_.push(C))}_.sort((C,L)=>Qd(C,L,f)),U.sort((C,L)=>f==="most_used_30d"?C.id.localeCompare(L.id):Qd(C,L,f));let q;d==="disabled"?q=[...U]:d==="all"?q=[..._,...U]:q=[..._];const X=Object.keys(k).sort((C,L)=>{const J=F.providers[C]??0,ne=F.providers[L]??0;if(ne!==J)return ne-J;const V=k[C]??0,j=k[L]??0;return j!==V?j-V:(Vt[C]||C).localeCompare(Vt[L]||L)});return{visibleRows:q,activeRows:_,disabledRows:U,activeCount:_.length,disabledCount:U.length,totalInScope:_.length+U.length,totalCatalogCount:M.length,groupCounts:F.groups,facetCounts:F,availableProviders:X}}function am(a=new Date){const t=new Date(a.getTime()),e=new Date(a.getTime());e.setDate(e.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(e),end_date:o(t)}}const Yd=`
[data-nexusmind-root="true"] .nm-models-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-seg-scroll {
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  flex-shrink: 1;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-seg-scroll::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-models-seg {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  background: var(--nm-inset);
  border-radius: 10px;
  padding: 3px;
  gap: 2px;
  max-width: 100%;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}

[data-nexusmind-root="true"] .nm-models-seg::-webkit-scrollbar {
  display: none;
}

[data-nexusmind-root="true"] .nm-models-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  padding: 5px 10px;
  border-radius: 8px;
  color: var(--nm-fg-secondary);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-seg-count {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

[data-nexusmind-root="true"] .nm-models-seg-btn[aria-pressed="true"] .nm-models-seg-count {
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-models-seg-btn:hover:not(:disabled) {
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-seg-btn[aria-pressed="true"] {
  background: var(--nm-card);
  color: var(--nm-fg);
  font-weight: 600;
  box-shadow: 0 0 0 1px var(--nm-border);
}

[data-nexusmind-root="true"] .nm-models-seg-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-models-actions-anchor {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  color: var(--nm-fg);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease;
}

[data-nexusmind-root="true"] .nm-models-menu-trigger:hover {
  background: var(--nm-surface);
  border-color: var(--nm-border-strong);
}

[data-nexusmind-root="true"] .nm-models-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 30;
  min-width: 220px;
  padding: 6px;
  border-radius: 12px;
  background: var(--nm-card);
  border: 1px solid var(--nm-border-strong);
  box-shadow: 0 10px 28px color-mix(in srgb, CanvasText 18%, transparent);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-nexusmind-root="true"] .nm-models-menu-item {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--nm-fg);
  text-align: left;
  padding: 7px 10px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

[data-nexusmind-root="true"] .nm-models-menu-item:hover:not(:disabled) {
  background: var(--nm-surface);
}

[data-nexusmind-root="true"] .nm-models-menu-item[data-destructive="true"] {
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-models-menu-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

[data-nexusmind-root="true"] .nm-models-menu-sep {
  height: 1px;
  background: var(--nm-border);
  margin: 4px 4px;
}

[data-nexusmind-root="true"] .nm-models-confirm {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--nm-danger-soft);
  border: 1px solid var(--nm-danger-border);
  color: var(--nm-fg);
  font-size: 13px;
}

[data-nexusmind-root="true"] .nm-models-confirm-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-confirm-title {
  font-weight: 600;
  color: var(--nm-danger);
}

[data-nexusmind-root="true"] .nm-models-confirm-desc {
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
}

[data-nexusmind-root="true"] .nm-models-confirm-btns {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-panel {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: visible;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem 12.5rem;
  gap: 10px;
  align-items: center;
  padding: 10px 14px;
  border-top: 1px solid var(--nm-border);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-row.is-head {
  font-size: 12px;
  color: var(--nm-muted);
  border-top: 0;
  padding-top: 12px;
  padding-bottom: 10px;
}

[data-nexusmind-root="true"] .nm-models-head-actions {
  text-align: right;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled {
  opacity: 0.62;
}

[data-nexusmind-root="true"] .nm-models-name-wrap {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

[data-nexusmind-root="true"] .nm-models-name-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-nexusmind-root="true"] .nm-models-name-line {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

[data-nexusmind-root="true"] .nm-models-name {
  font-weight: 550;
  color: var(--nm-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled .nm-models-name {
  color: var(--nm-fg-secondary);
  text-decoration: none;
}

[data-nexusmind-root="true"] .nm-models-sub {
  font-size: 12px;
  color: var(--nm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-cell-muted {
  color: var(--nm-fg-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--nm-fg);
  white-space: nowrap;
}

[data-nexusmind-root="true"] .nm-models-row.is-disabled .nm-models-status {
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-row-actions {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

[data-nexusmind-root="true"] .nm-models-row-confirm {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 6px;
  border-radius: 8px;
  background: var(--nm-danger-soft);
  border: 1px solid var(--nm-danger-border);
  font-size: 12px;
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--nm-border);
  font-size: 13px;
  color: var(--nm-fg-secondary);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

[data-nexusmind-root="true"] .nm-models-linkbtn {
  border: 0;
  background: none;
  color: var(--nm-primary-text);
  cursor: pointer;
  padding: 0;
  font-size: 13px;
  font-weight: 600;
}

[data-nexusmind-root="true"] .nm-models-linkbtn:hover {
  text-decoration: underline;
}

[data-nexusmind-root="true"] .nm-models-empty {
  padding: 28px 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--nm-fg-secondary);
  font-size: 13.5px;
}

[data-nexusmind-root="true"] .nm-models-empty-title {
  font-weight: 600;
  color: var(--nm-fg);
}

[data-nexusmind-root="true"] .nm-models-source-note {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  font-size: 12px;
  color: var(--nm-muted);
}

[data-nexusmind-root="true"] .nm-models-skel-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem 6.2rem 5rem 6.8rem 12.5rem;
  gap: 10px;
  align-items: center;
  padding: 13px 14px;
  border-top: 1px solid var(--nm-border);
}

[data-nexusmind-root="true"] .nm-models-mobile-meta {
  display: none;
}

@media (max-width: 760px) {
  [data-nexusmind-root="true"] .nm-models-row.is-head {
    display: none;
  }
  [data-nexusmind-root="true"] .nm-models-row {
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: 6px;
    padding: 12px 14px;
  }
  [data-nexusmind-root="true"] .nm-models-col-group,
  [data-nexusmind-root="true"] .nm-models-col-spend,
  [data-nexusmind-root="true"] .nm-models-col-latency,
  [data-nexusmind-root="true"] .nm-models-col-status {
    display: none;
  }
  [data-nexusmind-root="true"] .nm-models-mobile-meta {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    font-size: 12.5px;
    color: var(--nm-fg-secondary);
  }
  [data-nexusmind-root="true"] .nm-models-skel-row {
    grid-template-columns: 1fr 4.5rem;
  }
  [data-nexusmind-root="true"] .nm-models-skel-row > :nth-child(n+3) {
    display: none;
  }
}
`+bd+kn;function om(a,t){if(a.confirmAction!==t.confirmAction||a.hostUI!==t.hostUI||a.hostIcons!==t.hostIcons)return!1;const e=a.row,o=t.row;return e.id===o.id&&e.brand===o.brand&&e.isDisabled===o.isDisabled&&e.groupLabel===o.groupLabel&&e.agentCount===o.agentCount&&e.spend30dUsd===o.spend30dUsd&&e.costPerMillionUsd===o.costPerMillionUsd&&e.latencyP50Ms===o.latencyP50Ms&&e.status.state===o.status.state&&e.status.label===o.status.label&&e.status.tone===o.status.tone&&e.status.detail===o.status.detail&&e.accessMode===o.accessMode&&e.testRes===o.testRes&&e.qualRes===o.qualRes}function Zd(a){const t=a.react,e=t.createElement;function o(i){var l,u,s,c,p,m,d,g,y,v;const{row:f,confirmAction:b,hostIcons:S,hostUI:h}=i,N=jd(f.spend30dUsd),x=Rd(f.latencyP50Ms),M=f.status.tone==="ok"?"ok":f.status.tone==="warn"?"warn":f.status.tone==="danger"?"danger":void 0;return e("div",{key:f.id,className:`nm-models-row nm-num${f.isDisabled?" is-disabled":""}`,"data-model-row":f.id,"data-model-disabled":f.isDisabled?"true":"false","data-model-state":f.status.state,"data-model-brand":f.brand,"data-model-price":Bd(f.costPerMillionUsd)},e("div",{className:"nm-models-name-wrap"},st(t,{brand:f.brand,model:f.id,platform:f.groupLabel,hostIcons:S,size:18}),e("div",{className:"nm-models-name-col"},e("div",{className:"nm-models-name-line"},e("span",{className:"nm-models-name",title:f.id},f.id),f.accessMode==="vip"&&!f.isDisabled&&e("span",{className:"nm-pill","data-tone":"warn"},"VIP")),e("span",{className:"nm-models-sub"},f.usageSubtext))),e("span",{className:"nm-models-col-group nm-models-cell-muted",title:f.groupLabel},f.groupLabel),e("span",{className:"nm-models-col-spend"},N),e("span",{className:"nm-models-col-latency nm-models-cell-muted"},x),e("span",{className:"nm-models-col-status nm-models-status",title:f.status.detail||f.status.label},e("i",{className:"nm-led","data-tone":M,"aria-hidden":"true"}),e("span",null,f.status.label)),e("div",{className:"nm-models-row-actions"},b?e("div",{className:"nm-models-row-confirm","data-row-confirm":f.id},e("span",null,b==="block"?"Bloquear?":"Desativar?"),e("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),e("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":b,onClick:()=>i.onAcceptConfirm(f.id,b)},"Confirmar")):e(t.Fragment,null,mt(t,{kind:"test","aria-label":((l=f.testRes)==null?void 0:l.status)==="testing"?"Testando modelo":"Testar modelo",title:((u=f.testRes)==null?void 0:u.status)==="ok"&&typeof f.testRes.latency=="number"?`Testado (${f.testRes.latency} ms)`:((s=f.testRes)==null?void 0:s.status)==="error"?f.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=f.testRes)==null?void 0:c.status)==="ok",busy:((p=f.testRes)==null?void 0:p.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"test","data-model-id":f.id},onClick:()=>i.onTest(f.id)}),mt(t,{kind:"qualify","aria-label":((m=f.qualRes)==null?void 0:m.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((d=f.qualRes)==null?void 0:d.status)==="approved"?`Qualificado (${f.qualRes.score??100} pts)`:((g=f.qualRes)==null?void 0:g.status)==="rejected"?f.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((y=f.qualRes)==null?void 0:y.status)==="approved",busy:((v=f.qualRes)==null?void 0:v.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"qualify","data-model-id":f.id},onClick:()=>i.onQualify(f.id)}),ii(t,`Modo de acesso de ${f.id}`,[mt(t,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:f.accessMode==="auto",hostUI:h,dataAttrs:{"data-row-mode":"auto","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"auto")}),mt(t,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:f.accessMode==="vip",hostUI:h,dataAttrs:{"data-row-mode":"vip","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"vip")}),mt(t,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:f.accessMode==="blocked",destructive:!0,hostUI:h,dataAttrs:{"data-row-mode":"blocked","data-model-id":f.id},onClick:()=>{f.accessMode!=="blocked"&&i.onRequestConfirm(f.id,"block")}})]),mt(t,{kind:"power","aria-label":f.isDisabled?"Ativar modelo":"Desativar modelo permanentemente",title:f.isDisabled?"Ativar modelo":"Desativar modelo permanentemente (manual)",active:!f.isDisabled,destructive:!f.isDisabled,hostUI:h,dataAttrs:{"data-row-action":"toggle","data-model-id":f.id},onClick:()=>{f.isDisabled?i.onToggleEnable(f.id):i.onRequestConfirm(f.id,"toggle")}}))),e("div",{className:"nm-models-mobile-meta"},e("span",null,f.groupLabel),e("span",null,N),e("span",null,x),e("span",{className:"nm-models-status"},e("i",{className:"nm-led","data-tone":M,"aria-hidden":"true"}),e("span",null,f.status.label))))}const n=typeof t.memo=="function",r=n?t.memo(o,om):o;return function(i){const l=i.storageKey||Fd,u=i.persistFilters!==!1,[s,c]=t.useState(()=>{const W={...Fn,providers:[],state:i.initialShowDisabled?"all":"active"},me=u?hd(l,W,Pd):W;return typeof i.initialShowDisabled=="boolean"&&(me.state=i.initialShowDisabled?"all":"active"),me}),[p,m]=t.useState(s.search),[d,g]=t.useState(1),[y,v]=t.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:Ci(s)>0),[f,b]=t.useState(!!i.initialBulkMenuOpen),[S,h]=t.useState(null),[N,x]=t.useState(i.initialPendingConfirmAction??null),M=t.useMemo(()=>to(a),[]);t.useEffect(()=>{if(p===s.search)return;const W=setTimeout(()=>{c(me=>me.search===p?me:{...me,search:p}),g(1)},md);return()=>clearTimeout(W)},[p,s.search]),t.useEffect(()=>{u&&yd(l,s)},[u,l,s]);const k=!i.initialSpendByModel&&i.token?Mi(i.token):null,[A,T]=t.useState(()=>i.initialSpendByModel||k?.spendByModel||{}),[w,E]=t.useState(()=>i.initialMonitorByModel||k?.monitorByModel||{}),[D,z]=t.useState(()=>k?.telemetryNote??null),[I,F]=t.useState(()=>i.initialAgentCountsByModel||Pn(a));t.useEffect(()=>{if(i.initialAgentCountsByModel)return;F(Pn(a));const W=a?.agents;if(typeof W?.subscribe=="function")try{const me=W.subscribe(()=>{F(Pn(a))});return()=>{typeof me=="function"&&me()}}catch{}},[i.initialAgentCountsByModel]),t.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let W=!1;return(async()=>{var me,ze,Ze,Fe,O,ve;let xe=String(i.token||"").trim();if(!xe&&typeof i.loadToken=="function")try{xe=String(await i.loadToken()||"").trim()}catch{}if(!xe||W)return;const we=Mi(xe);if(we){T(we.spendByModel),E(we.monitorByModel),z(we.telemetryNote);return}const{start_date:Ve,end_date:_e}=am();let Le={},Je={},He=null;if($t(xe)){const Xe=Ft(a,{getToken:()=>xe}),[ee,K]=await Promise.all([Xe.fetchPaginatedUsageLogs({start_date:Ve,end_date:_e,pageSize:100,maxPages:5}).catch(()=>null),yo(a).catch(()=>null)]);if(W)return;if(ee!=null&&ee.data&&Array.isArray(ee.data.byModel)){for(const ce of ee.data.byModel){if(!(ce!=null&&ce.model))continue;const Ce=typeof ce.actual_cost=="number"?ce.actual_cost:ce.cost;typeof Ce=="number"&&Number.isFinite(Ce)&&(Le[ce.model]=Ce)}ee.data.notice?He=`Gasto de 30 dias (${ee.data.notice})`:ee.status==="stale"&&(He="Gasto de 30 dias em cache local")}const ue=K?.by_model;if(ue&&typeof ue=="object")for(const[ce,Ce]of Object.entries(ue)){const Pe=typeof Ce?.p50_latency_ms=="number"?Ce.p50_latency_ms:null,lt=typeof Ce?.total=="number"?Ce.total:0,Qe=typeof Ce?.ok=="number"?Ce.ok:lt,Ke=lt>0?Math.max(0,(lt-Qe)/lt):null;Je[ce]={p50Ms:Pe,health:Ke!==null&&Ke>=.05?"degraded":"healthy",errorRate:Ke}}}else{const Xe=ca(a,{getToken:()=>xe}),ee=ei(a),[K,ue]=await Promise.all([Xe.getDashboardModels({start_date:Ve,end_date:_e}).catch(()=>null),Kr(ee,xe,{range:"24h"}).catch(()=>null)]);if(W)return;if(K!=null&&K.data&&Array.isArray(K.data.models)){for(const ce of K.data.models){if(!(ce!=null&&ce.model))continue;const Ce=typeof ce.actual_cost=="number"?ce.actual_cost:ce.cost;typeof Ce=="number"&&Number.isFinite(Ce)&&(Le[ce.model]=Ce)}K.status==="stale"&&(He="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(ue!=null&&ue.data&&Array.isArray(ue.data.items))for(const ce of ue.data.items){const Ce=String(ce?.model||"").trim();if(!Ce)continue;const Pe=typeof((ze=(me=ce?.metrics)==null?void 0:me.ttft)==null?void 0:ze.p50_ms)=="number"?ce.metrics.ttft.p50_ms:typeof((Fe=(Ze=ce?.metrics)==null?void 0:Ze.duration)==null?void 0:Fe.p50_ms)=="number"?ce.metrics.duration.p50_ms:null;Je[Ce]={p50Ms:Pe,health:((O=ce?.health)==null?void 0:O.overall)??null,errorRate:typeof((ve=ce?.metrics)==null?void 0:ve.error_rate)=="number"?ce.metrics.error_rate:null}}}qd(xe,{spendByModel:Le,monitorByModel:Je,telemetryNote:He}),T(Le),E(Je),z(He)})(),()=>{W=!0}},[i.token]);const[_,U]=t.useState({}),q=t.useMemo(()=>i.catalogSnapshot?ra(i.catalogSnapshot):[],[i.catalogSnapshot]),X=t.useMemo(()=>q.filter(W=>W.needs_key_paste),[q]),C=t.useMemo(()=>q.filter(W=>!W.has_key),[q]),L=t.useMemo(()=>new Set(X.map(W=>W.provider_id)),[X]),J=t.useMemo(()=>q.length>0?Io(q):i.activeGroups,[q,i.activeGroups]),ne=t.useMemo(()=>{if(q.length===0)return i.activeGroupsMap;const W={};for(const me of J)W[me.id]=me;return W},[q.length,J,i.activeGroupsMap]),V=t.useMemo(()=>Xd({models:i.models,disabledModels:i.disabledModels,activeGroups:J,activeGroupsMap:ne,getModelGroups:i.getModelGroups,selectedGroup:s.group,searchQuery:s.search,showDisabled:s.state==="all",selectedProviders:s.providers,stateFilter:s.state,designationFilter:s.designation,qualityFilter:s.quality,costFilter:s.cost,sortBy:s.sort,spendByModel:A,monitorByModel:w,agentCountsByModel:I,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy,catalogSnapshot:i.catalogSnapshot}),[i.models,i.disabledModels,J,ne,i.getModelGroups,s,A,w,I,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy,i.catalogSnapshot]),j=t.useMemo(()=>fd(V.visibleRows.length,d,s.pageSize),[V.visibleRows.length,d,s.pageSize]),te=t.useMemo(()=>V.visibleRows.slice(j.startIndex,j.endIndex),[V.visibleRows,j.startIndex,j.endIndex]),se=t.useRef(i);se.current=i;const ie=t.useMemo(()=>({onTest:W=>void se.current.onTestSingleModel(W),onQualify:W=>void se.current.onQualifySingleModel(W),onSetAccessMode:(W,me)=>{h(null),se.current.onSetModelAccessMode(W,me)},onRequestConfirm:(W,me)=>{b(!1),h({modelId:W,action:me})},onCancelConfirm:()=>h(null),onAcceptConfirm:(W,me)=>{h(null),me==="block"?se.current.onSetModelAccessMode(W,"blocked"):se.current.onToggleModel(W)},onToggleEnable:W=>{b(!1),se.current.onToggleModel(W)}}),[]),pe=(W,me)=>{c(ze=>({...ze,[W]:me})),g(1)},fe=W=>{const me=W;c(ze=>{const Ze=ze.providers.includes(me)?ze.providers.filter(Fe=>Fe!==me):[...ze.providers,me];return{...ze,providers:Ze}}),g(1)},R=()=>{m(""),c(W=>({...Fn,providers:[],pageSize:W.pageSize})),g(1)},P=W=>{const me=[...V.activeRows,...V.disabledRows].map(Ze=>Ze.id),ze=V.activeRows.map(Ze=>Ze.id);switch(b(!1),x(null),W){case"enable_filtered":i.onEnableFilteredBulk(me);break;case"disable_filtered":i.onDisableFilteredBulk(ze.length>0?ze:me);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(ze);break;case"qualify_visible":i.onBatchQualifyVisible(ze);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},H=W=>{if(b(!1),W.destructive){x(W.id);return}P(W.id)},G=V.availableProviders.map(W=>({value:W,label:Vt[W]||W,brand:W,count:V.facetCounts.providers[W]??0})),ae=[{value:"all",label:"Todos",count:V.facetCounts.groups.all??0},...J.map(W=>{const me=L.has(W.id);return{value:W.id,label:On(W.id,ne),brand:Da({platform:W.platformKey,groupId:W.id,groupLabel:W.groupName}),count:V.facetCounts.groups[W.id]??0,disabled:!W.enabled&&!me,title:!W.enabled&&W.disabledReason?W.disabledReason:On(W.id,ne)}})],de=[{id:"state",label:"Estado",value:s.state,defaultValue:"active",onChange:W=>pe("state",W),options:[{value:"active",label:"Ativos",count:V.facetCounts.state.active},{value:"disabled",label:"Desativados",count:V.facetCounts.state.disabled},{value:"all",label:"Todos",count:V.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:s.designation,defaultValue:"all",onChange:W=>pe("designation",W),options:[{value:"all",label:"Todas",count:V.facetCounts.designation.all},{value:"auto",label:"Auto",count:V.facetCounts.designation.auto},{value:"vip",label:"VIP",count:V.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:V.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:s.quality,defaultValue:"all",onChange:W=>pe("quality",W),options:[{value:"all",label:"Todas",count:V.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:V.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:V.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:V.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:s.cost,defaultValue:"all",onChange:W=>pe("cost",W),options:[{value:"all",label:"Todos",count:V.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:V.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:V.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:V.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:V.facetCounts.cost.above_5}]}],ye=p.trim()!==""||Od(s),be=e(t.Fragment,null,i.isOfflineGroups&&e("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),e("div",{className:"nm-models-actions-anchor"},e("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":f?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{h(null),b(W=>!W)}},"A\xE7\xF5es \u25BE"),f&&e("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},Ai.map((W,me)=>e(t.Fragment,{key:W.id},me===3||me===6?e("div",{className:"nm-models-menu-sep"}):null,e("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":W.id,"data-destructive":W.destructive?"true":void 0,onClick:()=>H(W)},W.label)))))),he=N&&Ai.find(W=>W.id===N)||null,Ne=V.disabledCount>0&&s.state!=="disabled",De=Kd(V.disabledCount,s.state==="all");return e("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},e("style",{"data-models-tab-css":"true"},Yd),xd(t,{dataFilterBarId:"models",searchValue:p,onSearchChange:W=>m(W),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:G,selectedProviders:s.providers,onToggleProvider:fe,groupTabs:ae,selectedGroup:s.group,onSelectGroup:W=>pe("group",W),facets:de,filtersOpen:y,onToggleFiltersOpen:()=>v(W=>!W),activeFacetCount:Ci(s),sortValue:s.sort,sortOptions:Ud,onSortChange:W=>pe("sort",W),matchedCount:V.visibleRows.length,totalCount:V.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:ye,onClearFilters:R,trailingActions:be,hostIcons:M}),i.isConnected&&C.length>0&&e("div",{className:"nm-keyless-groups-list","data-keyless-groups-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...C.map(W=>{const me=i.creatingKeyGroup===W.provider_id;return e("div",{key:`keyless-${W.provider_id}`,className:"nm-status-banner","data-tone":"info","data-keyless-group":W.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},e("strong",{style:{fontSize:"13px"}},W.name),e("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},"Este grupo ainda n\xE3o tem uma chave ativa na sua conta.")),e("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":W.provider_id,disabled:me,onClick:()=>{i.onCreateGroupKey&&i.onCreateGroupKey(W)}},me?"Criando chave...":`Criar chave para ${W.name}`))})),!i.isConnected&&X.length>0&&e("div",{className:"nm-missing-secrets-list","data-missing-secrets-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...X.map(W=>{const me=_[W.provider_id]||"",ze=i.savingLocalSecretGroup===W.provider_id;return e("div",{key:W.provider_id,className:"nm-status-banner","data-tone":"warn","data-missing-secret-group":W.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},e("strong",{style:{fontSize:"13px"}},W.name),e("span",{style:{fontSize:"12px",opacity:.9}},`${W.warning||$a} \xB7 ${W.models.length} modelos no cat\xE1logo`)),e("details",{"data-manual-key-fallback":W.provider_id},e("summary",{style:{cursor:"pointer",fontSize:"12.5px",fontWeight:500,color:"var(--nm-fg)",userSelect:"none"}},"Usar outra chave"),e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",marginTop:"8px"}},e("input",{type:"password",className:"nm-input","data-paste-secret-input":W.provider_id,"aria-label":`Colar chave do grupo ${W.name}`,placeholder:"Chave de API",value:me,onChange:Ze=>U(Fe=>{var O;return{...Fe,[W.provider_id]:String(((O=Ze?.target)==null?void 0:O.value)??"")}}),style:{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}),e("button",{type:"button",className:"nm-btn","data-variant":"primary","data-save-secret-btn":W.provider_id,disabled:ze||!me.trim(),onClick:()=>{i.onSaveGroupLocalSecret&&me.trim()&&i.onSaveGroupLocalSecret(W.provider_id,me.trim())}},ze?"Salvando...":"Salvar chave"))))})),i.routerQuarantines&&Object.keys(i.routerQuarantines).length>0&&e("div",{className:"nm-surface","data-models-quarantine-panel":"true",style:{padding:"10px 12px",marginBottom:"10px",display:"flex",flexDirection:"column",gap:"8px",border:"1px solid var(--nm-warn, var(--nm-border))",borderRadius:"var(--radius-md, 8px)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"12.5px",fontWeight:600,color:"var(--nm-warn, var(--nm-fg))"}},`Modelos em quarentena tempor\xE1ria (${Object.keys(i.routerQuarantines).length})`),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Reavalia\xE7\xE3o autom\xE1tica a cada 5 min \u2014 n\xE3o altera desativa\xE7\xE3o permanente")),e("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},...Object.entries(i.routerQuarantines).map(([W,me])=>{const ze=me?.model||W,Ze=Zn(me?.remaining_sec??0);return e("div",{key:W,"data-quarantined-model-row":ze,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"6px 8px",borderRadius:"6px",background:"var(--nm-inset, transparent)",border:"1px solid var(--nm-border)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},ze),e("span",{className:"nm-pill nm-num","data-tone":"warn","data-quarantine-remaining":ze,style:{fontSize:"10.5px"}},`Restam ${Ze}`)),me?.reason&&e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},me.reason)),i.onReleaseRouterQuarantine&&e("button",{type:"button",className:"nm-btn","data-release-quarantine":ze,onClick:()=>{var Fe;return void((Fe=i.onReleaseRouterQuarantine)==null?void 0:Fe.call(i,ze))},style:{fontSize:"11px",padding:"4px 10px",flexShrink:0}},"Soltar agora"))}))),he&&e("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":he.confirmTitle||he.label,"data-models-confirm-dialog":he.id},e("div",{className:"nm-models-confirm-text"},e("span",{className:"nm-models-confirm-title"},he.confirmTitle||he.label),e("span",{className:"nm-models-confirm-desc"},he.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),e("div",{className:"nm-models-confirm-btns"},e("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>x(null)},"Cancelar"),e("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":he.id,onClick:()=>P(he.id)},"Confirmar"))),e("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},e("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},e("span",null,"Modelo"),e("span",null,"Grupo"),e("span",null,"Gasto 30 d"),e("span",null,"Lat\xEAncia"),e("span",null,"Estado"),e("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&V.totalCatalogCount===0?[0,1,2,3,4].map(W=>e("div",{key:`skel-${W}`,className:"nm-models-skel-row"},e("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),e("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):te.length===0?e("div",{className:"nm-models-empty","data-models-empty":"true"},e("span",{className:"nm-models-empty-title"},V.totalCatalogCount===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),e("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},ye&&e("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:R},"Limpar filtros"),V.disabledCount>0&&s.state==="active"&&e("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>pe("state","all")},"Mostrar desativados"),V.totalCatalogCount===0&&i.onPullModels&&e("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var W;return void((W=i.onPullModels)==null?void 0:W.call(i))}},"Atualizar cat\xE1logo"))):te.map(W=>{const me={row:W,confirmAction:S&&S.modelId===W.id?S.action:null,hostIcons:M,hostUI:i.hostUI,onTest:ie.onTest,onQualify:ie.onQualify,onSetAccessMode:ie.onSetAccessMode,onRequestConfirm:ie.onRequestConfirm,onCancelConfirm:ie.onCancelConfirm,onAcceptConfirm:ie.onAcceptConfirm,onToggleEnable:ie.onToggleEnable};return n?e(r,{key:W.id,...me}):o(me)}),kd(t,{pagination:j,onPageChange:W=>g(W),onPageSizeChange:W=>pe("pageSize",W)}),Ne&&e("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},e("span",{className:"nm-num"},De.text),e("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>pe("state",s.state==="all"?"active":"all")},De.actionLabel))),D&&e("div",{className:"nm-models-source-note"},D))}}const nm=`
[data-usage-tab="true"] {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 36px;
  font-family: inherit;
  min-width: 0;
}

.ut-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.ut-meta-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ut-dot {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  flex-shrink: 0;
  display: inline-block;
  background: var(--nm-muted);
}

.ut-dot[data-tone="ok"] { background: var(--nm-ok); }
.ut-dot[data-tone="warn"] { background: var(--nm-warn); }
.ut-dot[data-tone="danger"] { background: var(--nm-danger); }

.ut-summary {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: 16px;
  overflow: hidden;
  min-width: 0;
}

.ut-summary-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--nm-border);
}

.ut-summary-kicker {
  font-size: 12.5px;
  color: var(--nm-fg-secondary);
  font-weight: 500;
}

.ut-summary-cost {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  margin-top: 4px;
}

.ut-summary-sub {
  font-size: 12.5px;
  color: var(--nm-muted);
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

.ut-summary-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.ut-strip-cell {
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  border-right: 1px solid var(--nm-border);
}

.ut-strip-cell:last-child {
  border-right: none;
}

.ut-strip-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
}

.ut-strip-val {
  font-size: 19px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--nm-fg);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.ut-strip-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.ut-grid2 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 14px;
  min-width: 0;
}

.ut-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.ut-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--nm-fg);
}

.ut-metric-chips {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.ut-below-fold {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

@media (max-width: 760px) {
  .ut-grid2 {
    grid-template-columns: 1fr;
  }
  .ut-summary-strip {
    grid-template-columns: 1fr;
  }
  .ut-strip-cell {
    border-right: none;
    border-bottom: 1px solid var(--nm-border);
    padding: 12px 16px;
  }
  .ut-strip-cell:last-child {
    border-bottom: none;
  }
}
`,ro=["actual_cost","requests","total_tokens"],Ti=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function zi(a,t,e){if(t==="all")return[...ro];if(!(e!=null&&e.multi))return[t];const o=new Set(a.length>0?a:ro);if(o.has(t)){if(o.size===1)return[t];o.delete(t)}else o.add(t);return ro.filter(n=>o.has(n))}function Dn(a){return a<10?`0${a}`:String(a)}function eu(a){return`${a.getFullYear()}-${Dn(a.getMonth()+1)}-${Dn(a.getDate())}`}function tu(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a&&typeof a=="string")return a}catch{}return"UTC"}function io(a,t=new Date,e=tu()){const o=new Date(t.getTime()),n=new Date(t.getTime());let r="day";return a==="today"?r="hour":a==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:a,start_date:eu(n),end_date:eu(o),granularity:r,timezone:e}}function Ii(a){const t=Un(a.start_date),e=Un(a.end_date);if(!t||!e)return{...a};const o=Date.UTC(t.year,t.month-1,t.day),n=Date.UTC(e.year,e.month-1,e.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,l=i-(r-1)*864e5,u=s=>{const c=new Date(s);return`${c.getUTCFullYear()}-${Dn(c.getUTCMonth()+1)}-${Dn(c.getUTCDate())}`};return{period:a.period,start_date:u(l),end_date:u(i),granularity:a.granularity,timezone:a.timezone}}function qn(a,t,e=!0){if(typeof a!="number"||!Number.isFinite(a)||typeof t!="number"||!Number.isFinite(t)||t<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((a-t)/t*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":e?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const rm=new Intl.PluralRules("pt-BR");function Yt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":Math.round(a).toLocaleString("pt-BR")}function so(a,t,e){const o=typeof a=="number"&&Number.isFinite(a)?Math.abs(Math.round(a)):0;return rm.select(o)==="one"&&o===1?t:e}function lo(a,t,e){return`${Yt(a)} ${so(a,t,e)}`}function Pt(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const t=Math.abs(a),e=a<0?"-":"";return t>=1e9?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e9)}B`:t>=1e6?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e6)}M`:t>=1e3?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(t/1e3)}k`:Yt(a)}function kt(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const t=Math.abs(a),e=t>0&&t<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(t);return a<0?`-US$ ${o}`:`US$ ${o}`}function $i(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a/1e3)} s`:`${Math.round(a)} ms`}function au(a){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";try{return new Date(t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return a.slice(0,16).replace("T"," ")}}const ou=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function Un(a){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim());return t?{year:Number(t[1]),month:Number(t[2]),day:Number(t[3])}:null}function Bo(a,t){const e=Un(a),o=Un(t);if(!e||!o)return a&&t&&a===t?a:`${a} a ${t}`;const n=ou[e.month-1]||String(e.month),r=ou[o.month-1]||String(o.month);return e.year===o.year&&e.month===o.month&&e.day===o.day?`${e.day} de ${n}`:e.year===o.year&&e.month===o.month?`${e.day} a ${o.day} de ${r}`:e.year===o.year?`${e.day} de ${n} a ${o.day} de ${r}`:`${e.day} de ${n} de ${e.year} a ${o.day} de ${r} de ${o.year}`}function wt(a){var t,e,o,n;return!a||a.status!=="error"?null:za((t=a.error)==null?void 0:t.http_status,(e=a.error)==null?void 0:e.message)?At:(o=a.error)!=null&&o.http_status?`erro: ${a.error.http_status}`:`erro: ${((n=a.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function uo(a){return a?a.status==="error"?"error":a.status==="stale"||a.source==="cache"?"stale":a.status==="live"||a.status==="empty"?"live":"error":"stale"}function Fi(a,t,e){return t>0?Number.isFinite(a)&&a>0?a:0:Number.isFinite(e)&&e>0?e:0}function nu(a){if(!Array.isArray(a)||a.length===0)return[];const t=new Map;for(const e of a){const o=typeof e?.status_code=="number"&&Number.isFinite(e.status_code)?e.status_code:0;let n=t.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},t.set(o,n)),n.count+=1;const r=(e?.category||e?.error_type||e?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,e!=null&&e.created_at&&(!n.latest_at||e.created_at>n.latest_at)&&(n.latest_at=e.created_at),!n.sample_message&&e!=null&&e.message&&e.message.trim()&&(n.sample_message=e.message.trim())}return Array.from(t.values()).sort((e,o)=>o.count-e.count||o.status_code-e.status_code)}function ru(a,t){if(!Array.isArray(a)||a.length===0)return[];const e=t&&typeof t=="object"?t:null;return a.map(o=>{var n;const r=e?e[String(o.id)]:void 0,i=typeof o.usage_1d=="number"&&Number.isFinite(o.usage_1d)?Number(o.usage_1d):null,l=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,u=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null,s=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:i,c=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:u!==null&&u>0?u:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:s,total_cost:c,quota:l,quota_used:u,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const l=o.today_cost??-1,u=n.today_cost??-1;return u!==l?u-l:o.name.localeCompare(n.name)})}function iu(a){var t,e,o;if(!a)return[];const n=(t=a.snapshot.data)==null?void 0:t.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(e=a.trendFallback)==null?void 0:e.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function su(a){var t;const e=(t=a?.snapshot.data)==null?void 0:t.models;return!Array.isArray(e)||e.length===0?[]:[...e].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function lu(a,t){if(!a)return"";if(t==="hour"){const o=a.match(/(\d{2}:\d{2})/);return o?o[1]:a.slice(-5)}const e=a.match(/(\d{4})-(\d{2})-(\d{2})/);return e?`${e[3]}/${e[2]}`:a}function du(a){return a>=500?"danger":a===429||a>=400?"warn":"info"}function im(a){const t=a.toLowerCase();return t==="active"?"ok":t==="inactive"||t==="disabled"?"warn":t==="revoked"||t==="expired"?"danger":"neutral"}function Ro(a,t){var e;const o=t.state==="live"?"ok":t.state==="stale"?"warn":"danger",n=t.label||(t.state==="live"?"Ao vivo":t.state==="stale"?t.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=Eo(t.updatedAt),i=(e=t.hostUI)==null?void 0:e.RelativeTime,l=t.updatedAt&&typeof i=="function"&&r!==null?a.createElement(i,{timestamp:r}):t.updatedAt?`atualizado ${wn(t.updatedAt)}`:null;return a.createElement("span",{className:"ut-meta","data-state":t.state,title:t.source},a.createElement("span",{className:"ut-meta-status"},a.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),a.createElement("span",null,n)),l?a.createElement("span",{className:"nm-num"},l):null)}function Ei(a,t,e){return`usage_above_fold_v1:${a}:${t}:${e}`}function wa(a,t){return{status:"empty",data:t,fetched_at:null,source:"none",route:a}}function sm(a){let t=0,e=0,o=0,n=0,r=0,i=0,l=0,u=0,s=0;for(const c of a){const p=Number(c.cache_creation_tokens||0),m=Number(c.cache_read_tokens||0);t+=Number(c.requests||0),e+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=p,r+=m,i+=p+m,l+=Number(c.total_tokens||0),u+=Number(c.cost||0),s+=Number(c.actual_cost??c.cost??0)}return{total_requests:t,total_input_tokens:e,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:l,total_cost:u,total_actual_cost:s,average_duration_ms:0}}function Pi(a,t,e){var o,n,r;const i=e?.now||new Date,l=io(t,i,e?.timezone),u=e?.granularity||l.granularity,s=Ls(a,{start_date:l.start_date,end_date:l.end_date,timezone:l.timezone}),c=js(a,Ei(t,l.start_date,l.end_date));if(!s&&!(c!=null&&c.data))return null;const p=s?.points||[],m=s?.fetched_at||c?.fetched_at||i.toISOString(),d=((o=c?.data)==null?void 0:o.stats)??(p.length>0?sm(p):null),g=((n=c?.data)==null?void 0:n.previousStats)??null,y=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:t,granularity:u,range:l,stats:{status:d?"stale":"empty",data:d,fetched_at:m,source:"cache",route:"cache:shared"},previousStats:g?{status:"stale",data:g,fetched_at:m,source:"cache",route:"cache:shared"}:null,snapshot:{status:p.length>0||y.length>0?"stale":"empty",data:{generated_at:m,start_date:l.start_date,end_date:l.end_date,granularity:u,trend:p,models:y},fetched_at:m,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:wa("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:wa("lazy:api_keys_usage",{stats:{}}),errors:wa("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:wa("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function Oi(a,t,e){var o;const n=e?.now||new Date,r=io(t,n,e?.timezone),i=Ii(r),l=e?.granularity||r.granularity,u=e?.mcpClient||Ft(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>n.getTime()}),s={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=Gt(n.getTime()),[p,m,d]=await Promise.all([u.getUsageStats({...s,todayDateKey:c}),u.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:e?.maxConcurrency??6,todayDateKey:c}),u.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),g=((o=m.data)==null?void 0:o.trend)||[],y=m.status==="error"?"error":m.status==="stale"?"stale":g.length>0?"live":"empty",v={status:y,data:y==="error"?null:{generated_at:m.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:l,trend:g,models:[]},fetched_at:m.fetched_at||p.fetched_at,source:m.source,route:"mcp:user_get_usage_stats(above_fold)",error:y==="error"?m.error:void 0};return(p.data||d.data)&&Ar(e?.storage,Ei(t,r.start_date,r.end_date),{stats:p.data,previousStats:d.data},p.fetched_at||m.fetched_at||n.toISOString(),"mcp:above_fold"),{period:t,granularity:l,range:r,stats:p,previousStats:d,snapshot:v,trendFallback:null}}async function Di(a,t,e){var o,n,r,i,l,u,s,c;const p=e?.now||new Date,m=e?.mcpClient||Ft(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>p.getTime()}),d={start_date:t.start_date,end_date:t.end_date,timezone:t.timezone},[g,y]=await Promise.all([m.fetchPaginatedUsageLogs({...d,pageSize:100,maxPages:e?.maxLogPages??5}),m.listApiKeys({page:1,page_size:100})]),v=((o=g.data)==null?void 0:o.byModel)||[],f=Gt(p.getTime()),b={},S=((n=g.data)==null?void 0:n.byApiKey)||{},h=Array.isArray((r=y.data)==null?void 0:r.items)?y.data.items:[],N=E=>{if(!E)return!1;const D=Date.parse(E);return Number.isFinite(D)?Gt(D)===f:String(E).slice(0,10)===f},x=h.filter(E=>typeof E.usage_1d=="number"&&Number.isFinite(E.usage_1d)?!1:N(E.last_used_at)||!!S[E.id]).slice(0,12),M=new Map;x.length>0&&typeof m.getUsageStats=="function"&&await fn(x,4,async E=>{try{const D=await m.getUsageStats({api_key_id:E.id,start_date:f,end_date:f,timezone:t.timezone,todayDateKey:f});D.status!=="error"&&D.data&&typeof D.data.total_actual_cost=="number"&&Number.isFinite(D.data.total_actual_cost)&&M.set(E.id,D.data.total_actual_cost)}catch{}});const k=new Set;for(const E of h){k.add(E.id);const D=S[E.id],z=typeof E.usage_1d=="number"&&Number.isFinite(E.usage_1d)?Number(E.usage_1d):null,I=M.has(E.id)?M.get(E.id):null,F=D&&typeof D.today_actual_cost=="number"&&(D.today_requests>0||t.start_date===f)?D.today_actual_cost:null,_=N(E.last_used_at),U=z??I??F??(E.last_used_at&&!_?0:null),q=typeof E.quota_used=="number"&&Number.isFinite(E.quota_used)?E.quota_used:null,X=D&&Number.isFinite(D.actual_cost)?D.actual_cost:null;let C=null;q!==null&&q>0?C=Math.max(q,U??0):X!==null?C=Math.max(X,U??0):U!==null&&(C=U),(U!==null||C!==null)&&(b[String(E.id)]={api_key_id:E.id,today_actual_cost:U??null,total_actual_cost:C??null})}for(const[E,D]of Object.entries(S)){const z=Number(E);k.has(z)||(b[E]={api_key_id:z,today_actual_cost:D.today_requests>0||t.start_date===f?D.today_actual_cost:0,total_actual_cost:D.actual_cost})}const A={status:y.status==="error"?"error":Object.keys(b).length>0?g.status==="stale"?"stale":"live":"empty",data:y.status==="error"?null:{stats:b},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:user_list_usage",error:y.status==="error"?y.error:void 0},T={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:unavailable"},w=g.status==="error"?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:g.status,data:{items:((i=g.data)==null?void 0:i.items)||[],total:((l=g.data)==null?void 0:l.total)||0,page:1,page_size:((u=g.data)==null?void 0:u.pageSize)||100,pages:((s=g.data)==null?void 0:s.pagesFetched)||1},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error};return{models:v,apiKeys:y,apiKeysUsage:A,errors:T,logs:w,logsNotice:((c=g.data)==null?void 0:c.notice)??null,fetchedAt:g.fetched_at||y.fetched_at||p.toISOString()}}async function qi(a,t,e){var o,n,r,i,l;const u=e?.now||new Date,s=io(t,u,e?.timezone),c=Ii(s),p=e?.granularity||s.granularity,m={start_date:s.start_date,end_date:s.end_date,timezone:s.timezone},[d,g,y]=await Promise.all([a.getUsageStats(m),a.getDashboardSnapshotV2({...m,granularity:p,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),a.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let v=null;g.status!=="error"&&(!Array.isArray((o=g.data)==null?void 0:o.trend)||g.data.trend.length===0)&&(v=await a.getDashboardTrend({...m,granularity:p}));const f=(r=(n=g.data)==null?void 0:n.trend)!=null&&r.length?g.data.trend:(i=v?.data)==null?void 0:i.trend;return p==="day"&&Array.isArray(f)&&f.length>0&&Mr(e?.storage,f,{timezone:s.timezone},g.fetched_at||v?.fetched_at||u.toISOString(),g.route),(d.data||y.data)&&Ar(e?.storage,Ei(t,s.start_date,s.end_date),{stats:d.data,previousStats:y.data,models:((l=g.data)==null?void 0:l.models)||[]},d.fetched_at||g.fetched_at||u.toISOString(),"rest:above_fold"),{period:t,granularity:p,range:s,stats:d,previousStats:y,snapshot:g,trendFallback:v}}async function Ui(a,t){var e;const o={start_date:t.start_date,end_date:t.end_date,timezone:t.timezone},[n,r,i]=await Promise.all([a.listApiKeys({page:1,page_size:100}),a.listUsageErrors({...o,page:1,page_size:100}),a.listUsage({...o,page:1,page_size:100})]);let l;const u=Array.isArray((e=n.data)==null?void 0:e.items)?n.data.items.map(s=>s.id).filter(s=>typeof s=="number"&&Number.isFinite(s)):[];return u.length>0?l=await a.getApiKeysUsage(u):l={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:l,errors:r,logs:i,logsNotice:null,fetchedAt:l.fetched_at||i.fetched_at||r.fetched_at}}async function lm(a,t,e){const o=io(t,e?.now,e?.timezone),[n,r]=await Promise.all([qi(a,t,e),Ui(a,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function dm(a,t,e){var o;const n=e?.now||new Date,r=io(t,n,e?.timezone),i=e?.mcpClient||Ft(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>n.getTime()}),[l,u]=await Promise.all([Oi(a,t,{granularity:e?.granularity,now:n,timezone:e?.timezone,mcpClient:i,storage:e?.storage,maxConcurrency:e?.maxConcurrency}),Di(a,r,{now:n,mcpClient:i,storage:e?.storage,maxLogPages:e?.maxLogPages})]),s=((o=l.snapshot.data)==null?void 0:o.trend)||[],c=u.models,p=l.snapshot.status==="error"&&u.logs.status==="error"?"error":l.snapshot.status==="stale"||u.logs.status==="stale"?"stale":s.length>0||c.length>0?"live":"empty",m={status:p,data:p==="error"?null:{generated_at:l.snapshot.fetched_at||u.fetchedAt||n.toISOString(),start_date:l.range.start_date,end_date:l.range.end_date,granularity:l.granularity,trend:s,models:c},fetched_at:l.snapshot.fetched_at||u.fetchedAt||l.stats.fetched_at,source:l.snapshot.source!=="none"?l.snapshot.source:u.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:p==="error"?l.snapshot.error||u.logs.error:void 0};return{period:l.period,granularity:l.granularity,range:l.range,stats:l.stats,previousStats:l.previousStats,snapshot:m,trendFallback:null,apiKeys:u.apiKeys,apiKeysUsage:u.apiKeysUsage,errors:u.errors,logs:u.logs,logsNotice:u.logsNotice,belowFoldLoaded:!0}}function uu(a){const t=a?.react,e=xi(t),o=ud(t);return function(n){var r,i,l,u,s,c,p,m,d,g,y,v,f,b;const{token:S,loadToken:h,hostUI:N=null,apiClient:x,mcpClient:M,storage:k,now:A}=n,T=A||(()=>new Date),[w,E]=t.useState("7d"),[D,z]=t.useState(null),[I,F]=t.useState(()=>[...ro]),[_,U]=t.useState(()=>Pi(k,"7d",{now:T()})),[q,X]=t.useState(!1),[C,L]=t.useState(!1),[J,ne]=t.useState(()=>typeof IntersectionObserver>"u"),V=t.useRef(null),j=t.useRef(0),te=D||(w==="today"?"hour":"day"),se=t.useCallback(async()=>S&&S.trim()?S.trim():h?h():null,[S,h]),ie=t.useRef(null);ie.current?x&&ie.current!==x&&(ie.current=x):ie.current=x||ca(a,{getToken:se,storage:k}),t.useEffect(()=>{if(J)return;if(typeof IntersectionObserver>"u"){ne(!0);return}const Y=V.current;if(!Y)return;const Oe=new IntersectionObserver(qe=>{qe.some(Ue=>Ue.isIntersecting)&&(ne(!0),Oe.disconnect())},{rootMargin:"120px 0px"});return Oe.observe(Y),()=>Oe.disconnect()},[J]);const pe=t.useCallback(async(Y,Oe)=>{L(!0);try{let qe;if(!x&&(M||$t(await se()))){const Ue=M?null:await se();qe=await Di(a,Y,{now:T(),getToken:()=>Ue,mcpClient:M,storage:k})}else if(ie.current)qe=await Ui(ie.current,Y);else return;if(j.current!==Oe)return;U(Ue=>{var $;if(!Ue)return Ue;const oe=(($=Ue.snapshot.data)==null?void 0:$.models)||[],Z=qe.models.length>0?qe.models:oe,ke=Ue.snapshot.data?{...Ue.snapshot.data,models:Z}:Z.length>0?{generated_at:qe.fetchedAt||T().toISOString(),start_date:Ue.range.start_date,end_date:Ue.range.end_date,granularity:Ue.granularity,trend:[],models:Z}:null;return{...Ue,snapshot:{...Ue.snapshot,data:ke},apiKeys:qe.apiKeys,apiKeysUsage:qe.apiKeysUsage,errors:qe.errors,logs:qe.logs,logsNotice:qe.logsNotice,belowFoldLoaded:!0}})}finally{j.current===Oe&&L(!1)}},[x,M,se,k]),fe=t.useCallback(async(Y,Oe)=>{const qe=++j.current,Ue=T(),$=Pi(k,Y,{granularity:Oe,now:Ue});$&&U($),X(!0);try{let oe;if(!x&&(M||$t(await se()))){const Z=M?null:await se();oe=await Oi(a,Y,{granularity:Oe,now:Ue,getToken:()=>Z,mcpClient:M,storage:k})}else if(ie.current)oe=await qi(ie.current,Y,{granularity:Oe,now:Ue,storage:k});else return;if(j.current!==qe)return;U(Z=>({period:oe.period,granularity:oe.granularity,range:oe.range,stats:oe.stats,previousStats:oe.previousStats,snapshot:oe.snapshot,trendFallback:oe.trendFallback,apiKeys:Z!=null&&Z.belowFoldLoaded&&Z.period===oe.period?Z.apiKeys:wa("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:Z!=null&&Z.belowFoldLoaded&&Z.period===oe.period?Z.apiKeysUsage:wa("lazy:api_keys_usage",{stats:{}}),errors:Z!=null&&Z.belowFoldLoaded&&Z.period===oe.period?Z.errors:wa("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:Z!=null&&Z.belowFoldLoaded&&Z.period===oe.period?Z.logs:wa("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:Z!=null&&Z.belowFoldLoaded&&Z.period===oe.period?Z.logsNotice:null,belowFoldLoaded:!1})),J&&pe(oe.range,qe)}finally{j.current===qe&&X(!1)}},[x,M,se,k,J,pe]);t.useEffect(()=>{fe(w,te)},[w,te,fe]),t.useEffect(()=>{!J||!_||_.belowFoldLoaded||C||pe(_.range,j.current)},[J,_?.range.start_date,_?.range.end_date,_?.belowFoldLoaded,C,pe]);const R=Y=>{E(Y==="today"||Y==="30d"?Y:"7d"),z(null)},P=_?.stats||null,H=((r=_?.previousStats)==null?void 0:r.data)||null,G=_?.snapshot||null,ae=P?.data||null,de=iu(_),ye=su(_),be=ru((i=_?.apiKeys.data)==null?void 0:i.items,(l=_?.apiKeysUsage.data)==null?void 0:l.stats),he=nu((u=_?.errors.data)==null?void 0:u.items),Ne=t.useMemo(()=>{var Y;return wo(((Y=_?.logs.data)==null?void 0:Y.items)||[])},[(s=_?.logs.data)==null?void 0:s.items]),De=wt(P)||wt(G),W=De?"error":uo(P||G),me=P?.fetched_at||G?.fetched_at||null,ze=Gt(T().getTime()),Ze=N!=null&&N.Tabs?t.createElement(N.Tabs,{items:Ti.map(Y=>({id:Y.id,label:Y.label})),value:w,onChange:R,variant:"segmented"}):t.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...Ti.map(Y=>t.createElement("button",{key:Y.id,type:"button",role:"tab","aria-selected":w===Y.id,className:"nm-seg-btn","data-active":w===Y.id?"true":"false",onClick:()=>R(Y.id)},Y.label))),Fe=t.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h3",{className:"nm-shell-title"},"Uso"),De?t.createElement("span",{className:"nm-pill","data-tone":"danger"},De):null),Ro(t,{source:"Sub2API",updatedAt:me,state:W,label:De||void 0,revalidating:q&&W==="stale",hostUI:N})),t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},Ze,t.createElement("button",{type:"button",className:"nm-btn",disabled:q,onClick:()=>void fe(w,te)},q?"Atualizando\u2026":"Atualizar"))),O=ae&&typeof ae.total_cache_tokens=="number"?ae.total_cache_tokens:ae&&(typeof ae.total_cache_creation_tokens=="number"||typeof ae.total_cache_read_tokens=="number")?(ae.total_cache_creation_tokens||0)+(ae.total_cache_read_tokens||0):null,ve=q&&!_?xa(t,{count:4,height:76}):t.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},t.createElement("div",{className:"ut-summary-hero"},t.createElement("div",null,t.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),t.createElement("div",{className:"ut-summary-cost"},kt(ae?.total_actual_cost)),t.createElement("div",{className:"ut-summary-sub"},ae&&typeof ae.total_cost=="number"?`Pre\xE7o de tabela: ${kt(ae.total_cost)} (total real do servidor)`:_?`Janela ${Bo(_.range.start_date,_.range.end_date)} (total real do servidor)`:"Sem leitura no per\xEDodo")),_?t.createElement("span",{className:"ut-strip-sub"},_.period==="7d"&&_.range.end_date===ze?`${Bo(_.range.start_date,_.range.end_date)} (6 dias completos + hoje parcial)`:_.period==="today"?`${Bo(_.range.start_date,_.range.end_date)} (hoje, parcial)`:Bo(_.range.start_date,_.range.end_date)):null),t.createElement("div",{className:"ut-summary-strip"},t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),t.createElement("span",{className:"ut-strip-val"},Yt(ae?.total_requests)),t.createElement("span",{className:"ut-strip-sub"},P?.status==="stale"?"Cache local":"Chamadas contabilizadas")),t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Tokens"),t.createElement("span",{className:"ut-strip-val"},Pt(ae?.total_tokens)),t.createElement("span",{className:"ut-strip-sub"},ae?`Entrada ${Pt(ae.total_input_tokens)}, sa\xEDda ${Pt(ae.total_output_tokens)}, cache ${Pt(O)}`:"Entrada, sa\xEDda e cache")),t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),t.createElement("span",{className:"ut-strip-val"},$i(ae?.average_duration_ms)),t.createElement("span",{className:"ut-strip-sub"},P?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),xe=wt(G)||wt(_?.trendFallback),we=I.length===ro.length,Ve=I.length===1,_e=I[0]||"actual_cost",Le=ae&&typeof ae.total_actual_cost=="number"?ae.total_actual_cost:de.reduce((Y,Oe)=>Y+Number(Oe.actual_cost||0),0),Je=ae&&typeof ae.total_requests=="number"?ae.total_requests:de.reduce((Y,Oe)=>Y+Number(Oe.requests||0),0),He=ae&&typeof ae.total_tokens=="number"?ae.total_tokens:de.reduce((Y,Oe)=>Y+Number(Oe.total_tokens||0),0),Xe=qn(Le,H?.total_actual_cost,!0),ee=qn(Je,H?.total_requests,!1),K=qn(He,H?.total_tokens,!1),ue={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:kt(Le),deltaLabel:Xe.label,deltaTone:Xe.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:kt},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Yt(Je),deltaLabel:ee.label,deltaTone:ee.tone,tone:"info",formatValue:Yt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:Pt(He),deltaLabel:K.label,deltaTone:K.tone,tone:"ok",formatValue:Pt}},ce=I.map(Y=>ue[Y]),Ce=de.map(Y=>{const Oe=lu(Y.date,te),qe=te==="day"&&String(Y.date||"").slice(0,10)===ze;return{id:Y.date,label:Oe,tooltipTitle:qe?`${Oe} (hoje, parcial)`:Oe,isPartialToday:qe,values:{actual_cost:Number(Y.actual_cost||0),requests:Number(Y.requests||0),total_tokens:Number(Y.total_tokens||0)},formattedValues:{actual_cost:kt(Y.actual_cost),requests:Yt(Y.requests),total_tokens:Pt(Y.total_tokens)}}}),Pe=Y=>_e==="requests"?Yt(Y):_e==="total_tokens"?Pt(Y):kt(Y),lt=de.map(Y=>{const Oe=lu(Y.date,te),qe=te==="day"&&String(Y.date||"").slice(0,10)===ze,Ue=_e==="requests"?Y.requests:_e==="total_tokens"?Y.total_tokens:Y.actual_cost;return{id:Y.date,label:Oe,value:Ue,isPartialToday:qe,tooltipTitle:qe?`${Oe} (hoje, parcial)`:Oe,tooltipValue:Pe(Ue),tooltipSub:`${Pt(Y.total_tokens)} ${so(Y.total_tokens,"token","tokens")}, ${lo(Y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Qe=t.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":Ve?"single":"multiples","data-selected-metrics":I.join(",")},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),t.createElement("span",{className:"nm-pill"},te==="hour"?"por hora":"por dia"),xe?t.createElement("span",{className:"nm-pill","data-tone":"danger"},xe):null),t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},t.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},t.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":we?"true":"false","aria-pressed":we,onClick:()=>F(Y=>zi(Y,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(Y=>{const Oe=!we&&I.includes(Y.id);return t.createElement("button",{key:Y.id,type:"button",className:"nm-seg-btn","data-metric-chip":Y.id,"data-active":Oe?"true":"false","aria-pressed":Oe,title:`Mostrar s\xF3 ${Y.label} (\u2318 ou Ctrl+clique para combinar)`,onClick:qe=>F(Ue=>zi(Ue,Y.id,{multi:!!(qe!=null&&qe.metaKey||qe!=null&&qe.ctrlKey)}))},Y.label)})),t.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(Y=>t.createElement("button",{key:Y.id,type:"button",className:"nm-seg-btn","data-granularity-btn":Y.id,"data-active":te===Y.id?"true":"false",onClick:()=>z(Y.id)},Y.label))))),xe?Et(t,{title:`Falha ao carregar tend\xEAncia (${xe})`,description:((c=G?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:N}):q&&de.length===0?xa(t,{count:3,height:68}):de.length>0?Ve?t.createElement(e,{points:lt,width:680,height:160,tone:_e==="actual_cost"?"accent":_e==="requests"?"info":"ok",accentColor:_e==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",fixedReadout:!0,readoutMetricId:_e,readoutMetricLabel:ue[_e].label,ariaLabel:`Gr\xE1fico de tend\xEAncia de ${ue[_e].label}`}):t.createElement(o,{series:ce,points:Ce,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Et(t,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:N})),Ke=!J||C&&!(_!=null&&_.belowFoldLoaded),$e=ye.slice(0,12),ea=$e.reduce((Y,Oe)=>Math.max(Y,Number(Oe.actual_cost||0)),0),jt=((p=_?.logs.data)==null?void 0:p.total)??0,ta=((d=(m=_?.logs.data)==null?void 0:m.items)==null?void 0:d.length)??0,Dt=_!=null&&_.logsNotice?jt>ta?`${_.logsNotice} de ${Yt(jt)}`:_.logsNotice:null,Na=$e.reduce((Y,Oe)=>Y+Number(Oe.actual_cost||0),0),aa=t.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),Dt?t.createElement("span",{className:"nm-pill"},Dt):null),Ro(t,{source:_!=null&&_.logsNotice?"mcp:user_list_usage":"snapshot-v2",updatedAt:_?.logs.fetched_at||G?.fetched_at||null,state:uo(_!=null&&_.logsNotice?_?.logs:G),label:wt(G)||void 0,hostUI:N})),Dt&&$e.length>0?t.createElement("div",{className:"ut-strip-sub",style:{marginBottom:"8px"}},`Subtotal na amostra: ${kt(Na)} (n\xE3o inclui requisi\xE7\xF5es mais antigas fora da amostra)`):null,Ke&&ye.length===0?xa(t,{count:4,height:32}):wt(G)?Et(t,{title:`Ranking indispon\xEDvel (${wt(G)})`,description:(g=G?.error)==null?void 0:g.message,hostUI:N}):ye.length===0?Et(t,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:N}):Tn(t,{items:$e.map(Y=>({id:Y.model,label:Y.model,leading:st(t,{model:Y.model,size:16,hostUI:N}),value:Fi(Y.actual_cost,ea,Y.requests),valueLabel:`${kt(Y.actual_cost)} (${lo(Y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Pt(Y.total_tokens)} ${so(Y.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:ea>0?"Ranking de modelos por custo cobrado":"Ranking de modelos por requisi\xE7\xF5es"})),ut=wt(_?.apiKeys)||wt(_?.apiKeysUsage),Bt=t.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},t.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Chaves de API"),ut?t.createElement("span",{className:"nm-pill","data-tone":"danger"},ut):null),Ro(t,{source:"api-keys-usage",updatedAt:_?.apiKeysUsage.fetched_at||_?.apiKeys.fetched_at||null,state:ut?"error":uo(_?.apiKeys),label:ut||void 0,hostUI:N})),Ke&&be.length===0?t.createElement("div",{style:{padding:"0 16px 16px"}},xa(t,{count:3,height:34})):wt(_?.apiKeys)?t.createElement("div",{style:{padding:"0 16px 16px"}},Et(t,{title:`Chaves indispon\xEDveis (${wt(_?.apiKeys)})`,description:(y=_?.apiKeys.error)==null?void 0:y.message,hostUI:N})):be.length===0?t.createElement("div",{style:{padding:"0 16px 16px"}},Et(t,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:N})):t.createElement("div",{style:{width:"100%",overflowX:"auto"}},t.createElement("table",{className:"nm-table"},t.createElement("thead",null,t.createElement("tr",null,t.createElement("th",null,"Chave"),t.createElement("th",null,"Status"),t.createElement("th",null,"Hoje"),t.createElement("th",null,"Acumulado"),t.createElement("th",null,"Cota"),t.createElement("th",null,"\xDAltimo uso"))),t.createElement("tbody",null,...be.map(Y=>{const Oe=Y.quota!==null&&Y.quota>0?`${kt(Y.quota_used)} / ${kt(Y.quota)}`:Y.quota===0?"ilimitada":"\u2014";return t.createElement("tr",{key:Y.id},t.createElement("td",null,t.createElement("div",{style:{fontWeight:600}},Y.name),Y.group_name?t.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},Y.group_name):null),t.createElement("td",null,t.createElement("span",{className:"nm-pill","data-tone":im(Y.status)},Y.status)),t.createElement("td",{className:"nm-num"},kt(Y.today_cost)),t.createElement("td",{className:"nm-num"},kt(Y.total_cost)),t.createElement("td",{className:"nm-num"},Oe),t.createElement("td",{className:"nm-num"},au(Y.last_used_at)))}))))),at=wt(_?.errors),Rt=t.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),at?t.createElement("span",{className:"nm-pill","data-tone":"danger"},at):null),Ro(t,{source:"/usage/errors",updatedAt:_?.errors.fetched_at||null,state:uo(_?.errors),label:at||void 0,hostUI:N})),Ke&&he.length===0?xa(t,{count:3,height:32}):at?Et(t,{title:`Falha ao consultar erros (${at})`,description:((v=_?.errors.error)==null?void 0:v.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(f=_?.errors.error)==null?void 0:f.message,hostUI:N}):he.length===0?Et(t,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:N}):t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...he.map(Y=>{const Oe=Object.entries(Y.categories).sort((qe,Ue)=>Ue[1]-qe[1]).map(([qe,Ue])=>`${qe} (${Ue})`).join(", ");return t.createElement("div",{key:Y.status_code,className:"nm-list-row",style:{padding:"8px 0"}},t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("span",{className:"nm-pill","data-tone":du(Y.status_code)},`HTTP ${Y.status_code}`),t.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},Oe)),Y.sample_message?t.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Y.sample_message):null),ao(t,{kind:"custom",label:so(Y.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Yt(Y.count),tone:du(Y.status_code)}))}))),xt=wt(_?.logs),Ca=Ne.totals.attributed_requests>0,sa=Ne.agents.reduce((Y,Oe)=>Math.max(Y,Number(Oe.actual_cost||0)),0),Ma=t.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Por agente"),t.createElement("span",{className:"nm-pill nm-mono"},`${Ka}<slug>`),Dt?t.createElement("span",{className:"nm-pill"},Dt):null,xt?t.createElement("span",{className:"nm-pill","data-tone":"danger"},xt):null),Ro(t,{source:"/usage",updatedAt:_?.logs.fetched_at||null,state:uo(_?.logs),label:xt||void 0,hostUI:N})),Ke&&!Ca?xa(t,{count:3,height:32}):xt?Et(t,{title:`Logs de uso indispon\xEDveis (${xt})`,description:(b=_?.logs.error)==null?void 0:b.message,hostUI:N}):Ca?t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},Ne.totals.unattributed_requests>0?t.createElement("div",{className:"ut-strip-sub"},`${lo(Ne.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} sem session_id (chamadas diretas ao gateway fora do Roteador Local).`):null,Tn(t,{items:Ne.agents.map(Y=>{const Oe=Y.agent!==pa;return{id:Y.agent,label:Y.agent,value:Fi(Y.actual_cost,sa,Y.requests),valueLabel:`${kt(Y.actual_cost)} (${lo(Y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Pt(Y.tokens.total)} ${so(Y.tokens.total,"token","tokens")}, p50 ${$i(Y.duration_ms.p50)}`,tone:Oe?"accent":"info"}}),ariaLabel:sa>0?"Consumo agrupado por agente":"Requisi\xE7\xF5es agrupadas por agente"})):Et(t,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:Ne.totals.unattributed_requests>0?`${lo(Ne.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${Ne.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${Ka}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${Ka}<slug>" neste per\xEDodo.`,hostUI:N}));return t.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":w},t.createElement("style",{"data-usage-tab-css":"true"},nm),Fe,ve,Qe,t.createElement("div",{ref:V,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":J?"true":"false","data-below-fold-loaded":_!=null&&_.belowFoldLoaded?"true":"false"},t.createElement("div",{className:"ut-grid2"},aa,Rt),Bt,Ma))}}const Ko=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),Li=`
[data-nexusmind-root="true"] {
  /* Superf\xEDcies & texto 100% herdados do Buzz Desktop (sem hex fixos) */
  --nm-bg: var(--bg-app, var(--surface-base, Canvas));
  --nm-fg: var(--text-primary, var(--text-standard, CanvasText));
  --nm-fg-secondary: var(--text-secondary, var(--text-subtle, color-mix(in srgb, currentColor 76%, transparent)));
  --nm-muted: var(--text-tertiary, var(--text-metadata, color-mix(in srgb, currentColor 54%, transparent)));
  --nm-card: var(--bg-panel, var(--surface-panel, var(--nm-bg)));
  --nm-surface: var(--affordance-subtle, var(--surface-inset, color-mix(in srgb, currentColor 6%, transparent)));
  --nm-surface-hover: var(--affordance-subtle-hover, color-mix(in srgb, currentColor 10%, transparent));
  --nm-inset: var(--surface-inset, var(--bg-app, color-mix(in srgb, currentColor 4%, transparent)));
  --nm-selected: var(--affordance-selected, color-mix(in srgb, currentColor 12%, transparent));
  --nm-border: var(--border-primary, var(--border-standard, color-mix(in srgb, currentColor 12%, transparent)));
  --nm-border-strong: var(--border-prominent, var(--border-control, color-mix(in srgb, currentColor 22%, transparent)));

  /* Acento 100% herdado do Buzz Desktop (Bee, Citrus, Cobalt, Iris, Magenta, Mono) */
  --nm-primary: var(--affordance-accent-prominent, var(--accent-9, AccentColor));
  --nm-primary-hover: var(--affordance-accent-prominent-hover, var(--accent-10, var(--nm-primary)));
  --nm-primary-pressed: var(--affordance-accent-prominent-pressed, var(--accent-pressed, var(--nm-primary)));
  --nm-primary-fg: var(--text-on-accent, var(--accent-contrast, Canvas));
  --nm-primary-soft: var(--accent-3, color-mix(in srgb, var(--nm-primary) 14%, transparent));
  --nm-primary-border: var(--accent-7, color-mix(in srgb, var(--nm-primary) 42%, transparent));
  --nm-primary-text: var(--accent-link, var(--accent-11, var(--nm-primary)));

  /* Estados sem\xE2nticos (\xFAnicas cores hex fixas permitidas como fallback) */
  --nm-ok: var(--green-11, ${Ko.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${Ko.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${Ko.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${Ko.info});
  --nm-info-soft: var(--blue-3, color-mix(in srgb, var(--nm-info) 14%, transparent));
  --nm-info-border: var(--blue-7, color-mix(in srgb, var(--nm-info) 38%, transparent));

  /* Geometria & espa\xE7amento nativos do Buzz 1.0.14 */
  --nm-panel-inset: var(--space-panel-inset, 16px);
  --nm-space-2: var(--space-2, 8px);
  --nm-gutter: 12px;
  --nm-radius-card: 16px;
  --nm-radius-control: 10px;
  --nm-radius-pill: 9999px;

  --nm-font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  color: var(--nm-fg);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.4;
  box-sizing: border-box;
  -webkit-font-smoothing: antialiased;
}

[data-nexusmind-root="true"] *,
[data-nexusmind-root="true"] *::before,
[data-nexusmind-root="true"] *::after {
  box-sizing: border-box;
}

:where([data-nexusmind-root="true"]) :where(button, input, select, textarea) {
  font-family: inherit;
  font-size: inherit;
}

/* \u2500\u2500 Workspace & AppShell \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-workspace {
  width: 100%;
  height: 100%;
  min-height: 100%;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  background: transparent;
}

.nm-container {
  width: 100%;
  max-width: 1180px;
  min-width: 0;
  margin: 0 auto;
  padding: var(--nm-panel-inset) var(--nm-panel-inset) 40px;
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
}

.nm-shell {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
}

.nm-shell-header,
.nm-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-gutter);
  flex-wrap: wrap;
  min-width: 0;
}

.nm-brand,
.nm-shell-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-right: auto;
  min-width: 0;
  flex-wrap: wrap;
}

.nm-brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--nm-primary);
  color: var(--nm-primary-fg);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  flex-shrink: 0;
}

.nm-shell-title {
  font-size: 17px;
  font-weight: 600;
  margin: 0;
  color: var(--nm-fg);
  letter-spacing: -0.01em;
  line-height: 1.25;
  white-space: nowrap;
}

.nm-health-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg-secondary);
  padding: 3px 9px 3px 7px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-surface);
  white-space: nowrap;
}

.nm-led {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-muted);
  flex-shrink: 0;
}

.nm-led[data-tone="ok"] {
  background: var(--nm-ok);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-ok) 22%, transparent);
}

.nm-led[data-tone="warn"] {
  background: var(--nm-warn);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-warn) 22%, transparent);
}

.nm-led[data-tone="danger"] {
  background: var(--nm-danger);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--nm-danger) 22%, transparent);
}

.nm-account {
  font-size: 13px;
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.nm-shell-actions {
  display: flex;
  align-items: center;
  gap: var(--nm-space-2);
  flex-wrap: wrap;
  min-width: 0;
}

/* Navega\xE7\xE3o v3: 6 abas curtas numa linha, rolagem horizontal se faltar espa\xE7o */
.nm-tabs {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 2px;
  border-bottom: 1px solid var(--nm-border);
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;
}

.nm-tabs::-webkit-scrollbar {
  display: none;
}

.nm-tab {
  border: 0;
  background: none;
  padding: 9px 12px 11px;
  color: var(--nm-fg-secondary);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: color 0.12s ease;
}

.nm-tab:hover {
  color: var(--nm-fg);
}

.nm-tab[aria-selected="true"] {
  color: var(--nm-fg);
  font-weight: 600;
}

.nm-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: -1px;
  height: 2px;
  border-radius: 2px;
  background: var(--nm-primary);
}

.nm-tab:focus-visible {
  outline: 2px solid var(--nm-primary);
  outline-offset: 2px;
}

.nm-tab-count {
  color: var(--nm-muted);
  font-weight: 400;
  margin-left: 2px;
  font-size: 12.5px;
}

.nm-shell-nav-wrap {
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--nm-border);
}

.nm-shell-nav-wrap::-webkit-scrollbar {
  display: none;
}

.nm-status-banner {
  padding: 8px 12px;
  border-radius: var(--nm-radius-control);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--nm-fg-secondary);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-space-2);
}

.nm-status-banner[data-tone="ok"] {
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-status-banner[data-tone="danger"] {
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-status-banner[data-tone="warn"] {
  border-color: var(--nm-warn-border);
  color: var(--nm-warn);
}

.nm-status-banner[data-tone="info"] {
  border-color: var(--nm-info-border);
  color: var(--nm-info);
}

.nm-status-banner-close {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
  line-height: 1;
  font-size: 13px;
  flex-shrink: 0;
  transition: background 0.12s ease;
}

.nm-status-banner-close:hover {
  background: var(--nm-surface-hover);
}

.nm-status-banner-close:focus-visible {
  outline: 2px solid var(--nm-primary);
  outline-offset: 2px;
}

.nm-routing-subnav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;
  gap: var(--nm-space-2);
}

.nm-routing-subnav::-webkit-scrollbar {
  display: none;
}

.nm-shell-body {
  display: flex;
  flex-direction: column;
  gap: var(--nm-gutter);
  min-width: 0;
}

/* Compatibilidade com cabe\xE7alho anterior */
.nm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--nm-gutter);
  padding-bottom: var(--nm-gutter);
  border-bottom: 1px solid var(--nm-border);
}

.nm-brand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--nm-primary-soft);
  border: 1px solid var(--nm-primary-border);
  color: var(--nm-primary-text);
  flex-shrink: 0;
}

/* \u2500\u2500 Cards nativos (ui-card + 16px radius) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ui-card,
.nm-card {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  overflow: hidden;
  min-width: 0;
}

.ui-card-pad,
.nm-card-pad {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  padding: var(--nm-panel-inset);
  min-width: 0;
}

.nm-surface {
  background: var(--nm-surface);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-control);
}

/* \u2500\u2500 Grid & KpiTile \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: var(--nm-gutter);
}

.nm-kpi-card,
.nm-kpi-tile {
  background: var(--nm-card);
  border: 1px solid var(--nm-border);
  border-radius: var(--nm-radius-card);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: var(--nm-space-2);
  min-width: 0;
  transition: border-color 0.14s ease;
}

.nm-kpi-card:hover,
.nm-kpi-tile:hover {
  border-color: var(--nm-border-strong);
}

.nm-kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nm-space-2);
  min-width: 0;
}

.nm-kpi-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
}

.nm-kpi-val-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--nm-space-2);
  flex-wrap: wrap;
}

.nm-kpi-val {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--nm-fg);
  line-height: 1.15;
}

.nm-kpi-delta {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: var(--nm-radius-pill);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
}

.nm-kpi-delta[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-kpi-delta[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
  color: var(--nm-warn);
}

.nm-kpi-delta[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-kpi-delta[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
  color: var(--nm-info);
}

.nm-kpi-sub {
  font-size: 11.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

/* \u2500\u2500 StatusBorder (borda LED sutil inspirada no Hermes) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-status-border {
  position: relative;
  border-radius: var(--nm-radius-card);
  border: 1px solid var(--nm-border);
  border-left-width: 3px;
  background: var(--nm-card);
  min-width: 0;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.nm-status-border[data-status="ok"] {
  border-left-color: var(--nm-ok);
}

.nm-status-border[data-status="degraded"] {
  border-left-color: var(--nm-warn);
}

.nm-status-border[data-status="failover"] {
  border-left-color: var(--nm-danger);
}

.nm-status-border[data-status="idle"] {
  border-left-color: var(--nm-border-strong);
}

.nm-status-border[data-pulse="true"][data-status="failover"] {
  box-shadow: inset 3px 0 10px -4px var(--nm-danger-soft);
}

/* \u2500\u2500 DataAge (fonte + idade + estado live/stale/error) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-data-age {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nm-data-age-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--nm-radius-pill);
  flex-shrink: 0;
  background: var(--nm-muted);
}

.nm-data-age[data-state="live"] .nm-data-age-dot {
  background: var(--nm-ok);
}

.nm-data-age[data-state="stale"] .nm-data-age-dot {
  background: var(--nm-warn);
}

.nm-data-age[data-state="error"] .nm-data-age-dot {
  background: var(--nm-danger);
}

.nm-data-age-state {
  font-weight: 600;
  font-size: 11px;
}

.nm-data-age[data-state="live"] .nm-data-age-state {
  color: var(--nm-ok);
}

.nm-data-age[data-state="stale"] .nm-data-age-state {
  color: var(--nm-warn);
}

.nm-data-age[data-state="error"] .nm-data-age-state {
  color: var(--nm-danger);
}

/* \u2500\u2500 MetricChip (lat\xEAncia / sucesso / custo) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-metric-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: var(--nm-radius-pill);
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  font-size: 11px;
  line-height: 1.25;
  white-space: nowrap;
}

.nm-metric-chip-label {
  color: var(--nm-muted);
  font-weight: 500;
}

.nm-metric-chip-val {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--nm-fg);
}

.nm-metric-chip[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
}

.nm-metric-chip[data-tone="ok"] .nm-metric-chip-val {
  color: var(--nm-ok);
}

.nm-metric-chip[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
}

.nm-metric-chip[data-tone="warn"] .nm-metric-chip-val {
  color: var(--nm-warn);
}

.nm-metric-chip[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
}

.nm-metric-chip[data-tone="danger"] .nm-metric-chip-val {
  color: var(--nm-danger);
}

.nm-metric-chip[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
}

.nm-metric-chip[data-tone="info"] .nm-metric-chip-val {
  color: var(--nm-info);
}

.nm-metric-chip[data-tone="accent"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
}

.nm-metric-chip[data-tone="accent"] .nm-metric-chip-val {
  color: var(--nm-primary-text);
}

/* \u2500\u2500 Gr\xE1ficos SVG puros (Sparkline, AreaChart, BarList) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-sparkline {
  display: block;
  overflow: visible;
}

.nm-area-chart {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--nm-space-2);
  min-width: 0;
}

.nm-area-chart-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}

.nm-area-chart-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--nm-muted);
  font-variant-numeric: tabular-nums;
}

.nm-bar-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-width: 0;
}

.nm-bar-list-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.nm-bar-list-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--nm-space-2);
  font-size: 12px;
  min-width: 0;
}

.nm-bar-list-label {
  color: var(--nm-fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nm-bar-list-val {
  color: var(--nm-fg-secondary);
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
  font-weight: 600;
  flex-shrink: 0;
}

/* \u2500\u2500 EmptyState & Skeleton \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--nm-space-2);
  padding: 28px 20px;
  border-radius: var(--nm-radius-card);
  border: 1px dashed var(--nm-border-strong);
  background: var(--nm-inset);
}

.nm-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--nm-radius-control);
  background: var(--nm-surface);
  border: 1px solid var(--nm-border);
  color: var(--nm-muted);
}

.nm-empty-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--nm-fg);
}

.nm-empty-desc {
  margin: 0;
  max-width: 380px;
  font-size: 12px;
  line-height: 1.45;
  color: var(--nm-muted);
}

@keyframes nm-shimmer {
  0% { opacity: 0.45; }
  50% { opacity: 0.85; }
  100% { opacity: 0.45; }
}

.nm-skeleton {
  display: block;
  background: var(--nm-surface);
  border-radius: 8px;
  animation: nm-shimmer 1.4s ease-in-out infinite;
}

/* \u2500\u2500 Controles & Tabelas \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-bar-track {
  height: 5px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-surface);
  overflow: hidden;
}

.nm-bar-fill {
  height: 100%;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-primary);
  transition: width 0.25s ease;
}

.nm-segmented {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  gap: 2px;
  padding: 2px;
  border-radius: var(--nm-radius-control);
  border: 1px solid var(--nm-border);
  background: var(--nm-card);
  max-width: 100%;
}

.nm-segmented::-webkit-scrollbar {
  display: none;
}

.nm-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

.nm-seg-btn:hover {
  color: var(--nm-fg);
}

.nm-seg-btn[data-active="true"] {
  background: var(--nm-selected);
  color: var(--nm-fg);
  font-weight: 600;
}

.nm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease, opacity 0.12s ease;
}

.nm-btn:hover:not(:disabled) {
  background: var(--nm-surface-hover);
  border-color: var(--nm-border-strong);
}

.nm-btn[data-variant="primary"] {
  background: var(--nm-primary);
  border-color: var(--nm-primary);
  color: var(--nm-primary-fg);
  font-weight: 600;
}

.nm-btn[data-variant="primary"]:hover:not(:disabled) {
  background: var(--nm-primary-hover);
  border-color: var(--nm-primary-hover);
  color: var(--nm-primary-fg);
}

.nm-btn[data-variant="primary"]:active:not(:disabled) {
  background: var(--nm-primary-pressed);
  border-color: var(--nm-primary-pressed);
  color: var(--nm-primary-fg);
}

.nm-btn[data-variant="soft"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
  font-weight: 600;
}

.nm-btn[data-variant="ghost"] {
  background: transparent;
  border-color: transparent;
  color: var(--nm-muted);
}

.nm-btn[data-variant="ghost"]:hover:not(:disabled) {
  background: var(--nm-surface);
  color: var(--nm-fg);
}

.nm-btn[data-variant="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.nm-input, .nm-select {
  height: 30px;
  border-radius: 8px;
  background: var(--nm-inset);
  border: 1px solid var(--nm-border);
  color: var(--nm-fg);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.2;
  padding: 0 10px;
  outline: none;
  transition: border-color 0.12s ease;
}

.nm-input:focus, .nm-select:focus {
  border-color: var(--nm-primary-border);
}

.nm-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: var(--nm-radius-pill);
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  border: 1px solid var(--nm-border);
  background: var(--nm-surface);
  color: var(--nm-fg-secondary);
  white-space: nowrap;
}

.nm-pill[data-tone="accent"] {
  background: var(--nm-primary-soft);
  border-color: var(--nm-primary-border);
  color: var(--nm-primary-text);
}

.nm-pill[data-tone="ok"] {
  background: var(--nm-ok-soft);
  border-color: var(--nm-ok-border);
  color: var(--nm-ok);
}

.nm-pill[data-tone="warn"] {
  background: var(--nm-warn-soft);
  border-color: var(--nm-warn-border);
  color: var(--nm-warn);
}

.nm-pill[data-tone="danger"] {
  background: var(--nm-danger-soft);
  border-color: var(--nm-danger-border);
  color: var(--nm-danger);
}

.nm-pill[data-tone="info"] {
  background: var(--nm-info-soft);
  border-color: var(--nm-info-border);
  color: var(--nm-info);
}

.nm-list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px;
  border-top: 1px solid var(--nm-border);
  transition: background 0.12s ease;
}

.nm-list-row:first-child {
  border-top: none;
}

.nm-list-row:hover {
  background: var(--nm-surface);
}

.nm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.nm-table th {
  text-align: left;
  padding: 9px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--nm-muted);
  border-bottom: 1px solid var(--nm-border);
}

.nm-table td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--nm-border);
}

.nm-table tbody tr:last-child td {
  border-bottom: none;
}

.nm-table tbody tr:hover {
  background: var(--nm-surface);
}

.nm-check {
  cursor: pointer;
  accent-color: var(--nm-primary);
  width: 14px;
  height: 14px;
}

.nm-mode-group {
  display: inline-flex;
  align-items: center;
  border-radius: 7px;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
  padding: 2px;
  gap: 2px;
}

.nm-mode-btn {
  border: none;
  background: transparent;
  color: var(--nm-muted);
  font-size: 10.5px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 5px;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.nm-mode-btn:hover {
  color: var(--nm-fg);
}

.nm-mode-btn[data-active="auto"] {
  background: var(--nm-ok-soft);
  color: var(--nm-ok);
  font-weight: 600;
}

.nm-mode-btn[data-active="vip"] {
  background: var(--nm-warn-soft);
  color: var(--nm-warn);
  font-weight: 600;
}

.nm-mode-btn[data-active="blocked"] {
  background: var(--nm-danger-soft);
  color: var(--nm-danger);
  font-weight: 600;
}

/* \u2500\u2500 Dev Showcase (Vitrine) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.nm-showcase-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--nm-gutter);
  padding: 12px 16px;
  border-radius: var(--nm-radius-card);
  border: 1px solid var(--nm-warn-border);
  background: var(--nm-warn-soft);
  color: var(--nm-fg);
  font-size: 12px;
}

.nm-showcase-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--nm-gutter);
}

.nm-mono { font-family: var(--nm-font-mono); }
.nm-num { font-variant-numeric: tabular-nums; }

/* \u2500\u2500 Responsividade at\xE9 360px com scroll interno \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
@media (max-width: 640px) {
  .nm-container {
    padding: 12px 12px 32px;
  }
  .nm-shell-header-row {
    align-items: flex-start;
  }
  .nm-kpi-grid,
  .nm-showcase-grid {
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  }
}

@media (max-width: 420px) {
  .nm-container {
    padding: 10px 10px 28px;
    gap: 10px;
  }
  .nm-kpi-grid,
  .nm-showcase-grid {
    grid-template-columns: 1fr;
  }
  .nm-kpi-val {
    font-size: 18px;
  }
  .nm-seg-btn {
    padding: 5px 8px;
    font-size: 11.5px;
  }
}
`,cu="1.1",Ln="nexusmind_router",ji=`${pr.replace(/\/+$/,"")}/v1`,um=new Set(["chat","image","video","audio","embedding","classifier"]),cm=["minimal","low","medium","high"],pm=["xhigh","max"],pu=new Set(["off","minimal","low","medium","high","xhigh","max"]),mm=/(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)/i,gm=/(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)/i,fm=/(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)/i,vm=/(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)/i,hm=/(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)/i,mu=Object.freeze([{id:"tier/vip-iris",tier:"vip-iris",controlPlaneGroup:"group/vip-iris",contextWindow:131072,maxTokens:8192},{id:"tier/diretoria",tier:"diretoria",controlPlaneGroup:"group/vip-leadership",contextWindow:2e5,maxTokens:8192},{id:"tier/frontier",tier:"frontier",controlPlaneGroup:"group/frontier",contextWindow:1048576,maxTokens:65536},{id:"tier/reasoning",tier:"reasoning",controlPlaneGroup:"group/reasoning",contextWindow:1048576,maxTokens:65536},{id:"tier/code",tier:"code",controlPlaneGroup:"group/code",contextWindow:1048576,maxTokens:65536},{id:"tier/fast",tier:"fast",controlPlaneGroup:"group/fast",contextWindow:1048576,maxTokens:65536}]);function gu(a){const t=typeof a=="string"?{id:a}:a;if(typeof t?.type=="string"){const o=t.type.trim().toLowerCase();if(um.has(o))return o}const e=String(t?.id||"").trim().toLowerCase();return e?mm.test(e)?"video":gm.test(e)?"image":fm.test(e)?"audio":vm.test(e)?"embedding":hm.test(e)?"classifier":"chat":"chat"}function jn(a){return a?!a.type||a.type==="chat":!1}function Bi(a,t){const e=String(a||t||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^nexusmind[\s_-]*/i,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").toUpperCase();if(!e)return["NEXUSMIND_API_KEY"];const o=`NEXUSMIND_${e}_API_KEY`;return o==="NEXUSMIND_API_KEY"?[o]:[o,"NEXUSMIND_API_KEY"]}function fu(a,t,e=vt){const o=String(t||"").trim().toLowerCase();let n=String(e||vt).replace(/\/+$/,"");if(n.endsWith("/v1")&&(n=n.slice(0,-3)),o===Ln)return{api:"openai-completions",baseUrl:ji};if(o==="nexusmind_responses"||String(a||"").trim().toLowerCase()==="responses")return{api:"openai-responses",baseUrl:`${n}/v1`};const r=Lt(a,o);return r==="gemini"?{api:"google-generative-ai",baseUrl:`${n}/v1beta`}:r==="antigravity"?{api:"google-generative-ai",baseUrl:`${n}/antigravity/v1beta`}:r==="anthropic"?{api:"anthropic-messages",baseUrl:n}:r==="openai"?{api:"openai-responses",baseUrl:`${n}/v1`}:r==="grok"?{api:"openai-completions",baseUrl:`${n}/v1`}:{api:"openai-completions",baseUrl:`${n}/v1`}}function vu(a,t,e,o=vt){if(Lt(t,e)!=="antigravity")return null;let n=String(o||vt).replace(/\/+$/,"");return n.endsWith("/v1")&&(n=n.slice(0,-3)),String(a||"").trim().toLowerCase().includes("claude")?{api:"anthropic-messages",baseUrl:`${n}/antigravity`}:null}function hu(a){if(a.thinkingLevelMap&&typeof a.thinkingLevelMap=="object"&&!Array.isArray(a.thinkingLevelMap)){const n={};for(const[r,i]of Object.entries(a.thinkingLevelMap)){const l=String(r||"").trim().toLowerCase();pu.has(l)&&(i===null||typeof i=="string")&&(n[l]=i)}return Object.keys(n).length>0?n:void 0}const t=Array.isArray(a.reasoningEfforts)?a.reasoningEfforts:Array.isArray(a.thinkingLevels)?a.thinkingLevels:null;if(!t||t.length===0)return;const e=new Set(t.map(n=>String(n||"").trim().toLowerCase()).filter(n=>pu.has(n)));if(e.size===0)return;const o={};for(const n of cm)o[n]=e.has(n)?n:null;for(const n of pm)e.has(n)&&(o[n]=n);return Object.keys(o).length>0?o:void 0}function yu(a){return Number(a.toFixed(6))}function Bn(a,t){if(typeof a!="number"||!Number.isFinite(a)||a<0)return;const e=typeof t=="number"&&Number.isFinite(t)&&t>0?t:1,o=a>0&&a<.01?a*1e6:a;return yu(o*e)}function bu(a,t){const e=Lt(a,t),o=Tr[e];return o?{ctx:o.defaultCtx,out:o.defaultOut}:{ctx:131072,out:8192}}function xu(a,t){const e=typeof a=="string"?{id:a}:a,o=String(e?.id||"").trim();if(!o)return null;const n=String(e.display_name||e.name||o).trim()||o,r=gu(e),i={id:o,name:n,type:r};if(e.api&&e.baseUrl)i.api=e.api,i.baseUrl=e.baseUrl;else if(t!=null&&t.platform||t!=null&&t.providerId){const m=vu(o,t.platform,t.providerId,t.gatewayOrigin);m&&(i.api=m.api,i.baseUrl=m.baseUrl)}const l=typeof e.contextWindow=="number"?e.contextWindow:e.context_window,u=typeof e.maxTokens=="number"?e.maxTokens:e.max_tokens,s=t?.ensureChatLimits!==!1;if(typeof l=="number"&&Number.isFinite(l)&&l>0)i.contextWindow=Math.floor(l);else if(r==="chat"&&s){const m=bu(t?.platform,t?.providerId),d=typeof t?.defaultCtx=="number"&&t.defaultCtx>0?t.defaultCtx:m.ctx;i.contextWindow=Math.floor(d)}if(typeof u=="number"&&Number.isFinite(u)&&u>0)i.maxTokens=Math.floor(u);else if(r==="chat"&&s){const m=bu(t?.platform,t?.providerId),d=typeof t?.defaultOut=="number"&&t.defaultOut>0?t.defaultOut:m.out;i.maxTokens=Math.floor(d)}typeof e.reasoning=="boolean"?i.reasoning=e.reasoning:typeof e.supportsReasoningEffort=="boolean"&&(i.reasoning=e.supportsReasoningEffort);const c=hu(e);if(c&&(i.thinkingLevelMap=c,i.reasoning===void 0&&(i.reasoning=!0)),Array.isArray(e.input)){const m=e.input.filter(d=>d==="text"||d==="image");m.length>0&&(i.input=Array.from(new Set(m)))}if(e.cost&&typeof e.cost=="object"){const m={};for(const d of["input","output","cacheRead","cacheWrite"]){const g=e.cost[d];typeof g=="number"&&Number.isFinite(g)&&g>=0&&(m[d]=yu(g))}Object.keys(m).length>0&&(i.cost=m)}else if(t!=null&&t.pricing&&typeof t.pricing=="object"){const m=t.pricing,d=t?.rateMultiplier??1,g={},y=Bn(m.input_price,d),v=Bn(m.output_price,d),f=Bn(m.cache_read_price,d),b=Bn(m.cache_write_price,d);y!==void 0&&(g.input=y),v!==void 0&&(g.output=v),f!==void 0&&(g.cacheRead=f),b!==void 0&&(g.cacheWrite=b),Object.keys(g).length>0&&(i.cost=g),typeof m.image_input_price=="number"&&Number.isFinite(m.image_input_price)&&!i.input&&(i.input=["text","image"])}const p=t?.tier||e.tier;return p&&String(p).trim()&&(i.tier=String(p).trim()),i}function ku(a,t){const e=t&&typeof t.manualTierLadders=="object"&&t.manualTierLadders?t.manualTierLadders:{},o=a&&typeof a.tierFallbackGroups=="object"&&a.tierFallbackGroups?a.tierFallbackGroups:{};return mu.map(n=>{const r=Array.isArray(e[n.controlPlaneGroup])?e[n.controlPlaneGroup]:null,i=Array.isArray(o[n.controlPlaneGroup])?o[n.controlPlaneGroup]:null,l=(r&&r.length>0?r:i||[]).find(u=>u&&typeof u.model=="string"&&u.model.trim());return{id:n.id,tier:n.tier,controlPlaneGroup:n.controlPlaneGroup,underlyingModel:l?String(l.model).trim():null,underlyingProvider:l&&l.provider?String(l.provider).trim():null,contextWindow:n.contextWindow,maxTokens:n.maxTokens}})}function wu(a,t=ji){return{id:Ln,name:"NexusMind Local Router",api:"openai-completions",baseUrl:t,authEnvVars:["NEXUSMIND_ROUTER_API_KEY","NEXUSMIND_API_KEY"],models:a.map(e=>({id:e.id,name:e.underlyingModel?`${e.id} (${e.underlyingModel})`:e.id,type:"chat",contextWindow:e.contextWindow,maxTokens:e.maxTokens,tier:e.tier}))}}function _u(a){const t=[];for(const e of a.groups)!e.providerId||e.models.length===0||!e.models.some(o=>jn(o))||t.push({id:e.providerId,name:e.displayName||e.groupName||e.providerId,api:e.api,baseUrl:e.baseUrl,authEnvVars:Array.isArray(e.authEnvVars)&&e.authEnvVars.length>0?[...e.authEnvVars]:Bi(e.groupName,e.providerId),models:e.models.map(o=>({...o}))});return a.includeRouter&&Array.isArray(a.tiers)&&a.tiers.length>0&&t.push(wu(a.tiers,a.routerBaseUrl)),{version:cu,generatedAt:a.generatedAt||new Date().toISOString(),source:`nexusmind-buzz-plugin@${a.sourceVersion||"dev"}`,providers:t}}function ym(a,t={}){const e={};for(const o of a.providers||[]){if(!(o!=null&&o.id)||!Array.isArray(o.models)||o.models.length===0)continue;const n=o.models.filter(s=>jn(s));if(n.length===0)continue;const r=t[o.id]||{},i=r.engine==="anthropic"||o.api==="anthropic-messages"?"anthropic":"openai",l=r.api_key_env||(o.id===Ln?"OPENAI_API_KEY":i==="anthropic"?"ANTHROPIC_API_KEY":"OPENAI_API_KEY"),u=r.base_url||(o.api==="google-generative-ai"?dt:o.baseUrl);e[o.id]={name:o.id,engine:i,display_name:r.display_name||o.name||o.id,description:r.description||`Provedor ${o.name||o.id} via NexusMind`,base_url:u,api_key_env:l,models:n.map(s=>{const c={name:s.id};return typeof s.contextWindow=="number"&&s.contextWindow>0&&(c.context_limit=s.contextWindow),typeof s.maxTokens=="number"&&s.maxTokens>0&&(c.max_tokens=s.maxTokens),c})}}return e}async function Ri(a,t){const e=(t.now?t.now():new Date).toISOString(),o=String(t.gatewayOrigin||vt).replace(/\/+$/,""),n=`${String(t.gatewayOpenAiBaseUrl||`${o}/v1`).replace(/\/+$/,"")}/models`,r=t.localKeys||{},i=t.pricingByModel||{},l=new Set((t.disabledModels||[]).map(v=>String(v||"").trim())),u=t.timeoutMs??14e3,s=[],c={},p=new Map,m=await Promise.all((t.groups||[]).map(async v=>{var f;const{api:b,baseUrl:S}=fu(v.platformKey,v.id,o),h=Bi(v.groupName,v.id),N=(na(v.defaultKey)?v.defaultKey.trim():"")||(na(r[v.id])?r[v.id].trim():"");if(!N){const x=!!v.hasActiveKey,M=x?{code:"missing_local_secret",providerId:v.id,groupName:v.groupName,message:`chave ${v.groupName} sem segredo neste computador`}:{code:"missing_group_key",providerId:v.id,groupName:v.groupName,message:`grupo ${v.groupName} sem chave`};return s.push(M),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:b,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:x?"missing_secret":"missing_key",warning:M,error:null,models:[],rawModelIds:[]}}if(typeof((f=a?.host)==null?void 0:f.request)!="function"){const x={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`host.request indispon\xEDvel ao consultar ${v.groupName}`};return s.push(x),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:b,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:x,error:x.message,models:[],rawModelIds:[]}}try{const x=await a.host.request({url:n,method:"GET",headers:{Authorization:`Bearer ${N}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindCatalog"},timeoutMs:u});if(x.status<200||x.status>=300){const E={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`falha HTTP ${x.status} ao consultar modelos de ${v.groupName}`};return s.push(E),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:b,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:E,error:E.message,models:[],rawModelIds:[]}}const M=x.body?JSON.parse(x.body):{},k=Array.isArray(M?.data)?M.data:[],A=new Set,T=[],w=[];for(const E of k){const D=String(E?.id||"").trim();if(!D||A.has(D)||(A.add(D),w.push(D),l.has(D)))continue;const z=i[D]||i[D.toLowerCase()]||null,I=xu(E,{pricing:z,rateMultiplier:v.rateMultiplier,platform:v.platformKey,providerId:v.id,gatewayOrigin:o,defaultCtx:v.defaultCtx,defaultOut:v.defaultOut});I&&T.push(I);const F=p.get(D);F?F.groups.includes(v.id)||F.groups.push(v.id):p.set(D,{...E,id:D,type:I?.type||"chat",groups:[v.id],primaryGroup:v.id})}return c[v.id]=T.filter(E=>jn(E)).map(E=>E.id),{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:b,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"ok",warning:null,error:null,models:T,rawModelIds:w}}catch(x){const M=x!=null&&x.message?String(x.message):"erro de rede",k={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`erro ao consultar ${v.groupName}: ${M}`};return s.push(k),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:b,baseUrl:S,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:k,error:M,models:[],rawModelIds:[]}}})),d=ku(t.controlPlane,t.routingPolicy),g=_u({groups:m,tiers:d,includeRouter:t.includeRouter!==!1,sourceVersion:t.sourceVersion,generatedAt:e}),y=Array.from(p.values()).sort((v,f)=>String(v.id||"").localeCompare(String(f.id||"")));return{generatedAt:e,groups:m,catalog:g,warnings:s,modelsByProvider:c,flatModels:y,tiers:d}}const Ki=null;function Su(a){var t;const e=a.limit!==void 0?a.limit:Ki,o=typeof e=="number"&&e>0?Math.max(1,e):null,n=a.usageByModel||{},r=a.liveProbes||{},i=Oa(),l=a.groups&&Object.keys(a.groups).length>0?a.groups:It(),u={};for(const[d,g]of Object.entries(r))(g?.status==="ok"||g?.status==="error")&&(u[d]={status:g.status,latency:g.latency,errorMsg:g.errorMsg});const s=ba({catalogModels:a.catalogModels||[],groups:l,usageByModel:n,usageSampleSize:a.usageSampleSize||0,liveProbes:u,tier:"geral",avoidFree:!i.forceFree,policy:i}),c=new Map,p=new Map;for(const d of s.models||[])d!=null&&d.model&&(c.set(d.model,typeof d.score=="number"?d.score:0),p.set(d.model,typeof d.calls=="number"?d.calls:0));const m={};for(const[d,g]of Object.entries(a.groupModelsMap)){const y=Array.from(new Set((g||[]).filter(Boolean))),v=(t=l[d])==null?void 0:t.defaultModel,f=y.map(b=>{var S;const h=b.toLowerCase(),N=u[b],x=p.get(b)??Number(((S=n[b])==null?void 0:S.calls)||0),M=an(b,"tier2_balanced"),k=c.get(b)??M.capability+M.tierMatch,A=h.includes(":free")||h.includes("-free")||h.endsWith("free");let T=k;return v&&b===v&&(T+=80),N?.status==="ok"?T+=200:N?.status==="error"&&(T-=150),x>0&&(T+=Math.min(60,Math.log10(x+1)*20)),A&&!i.forceFree&&(T-=40),{mid:b,priority:T,calls:x}});f.sort((b,S)=>S.priority!==b.priority?S.priority-b.priority:S.calls!==b.calls?S.calls-b.calls:b.mid.localeCompare(S.mid)),m[d]=(o?f.slice(0,o):f).map(b=>b.mid)}return m}const bm=`
def _parse_yaml_scalar(raw_val):
    s = raw_val.strip()
    if not s:
        return ""
    if s[0] == '"':
        out = []
        esc = False
        for ch in s[1:]:
            if esc:
                out.append(ch)
                esc = False
            elif ch == '\\\\':
                esc = True
            elif ch == '"':
                break
            else:
                out.append(ch)
        return "".join(out)
    if s[0] == "'":
        end = s.find("'", 1)
        return s[1:end] if end != -1 else s[1:]
    idx = s.find(" #")
    if idx != -1:
        s = s[:idx].rstrip()
    return s

def _format_yaml_value(val):
    s = str(val)
    needs_quote = any(c in s for c in ["#", ":", "'", '"', "\\n", "\\r"]) or s.startswith((" ", "-", "?", "!", "*", "&", "{", "[")) or s.endswith(" ")
    return json.dumps(s, ensure_ascii=False) if needs_quote else s

def merge_goose_secrets(path, updates):
    try:
        import yaml
        data = {}
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                loaded = yaml.safe_load(f)
            if isinstance(loaded, dict):
                data = loaded
        for k, v in updates.items():
            if v:
                data[k] = v
        dumped = yaml.safe_dump(data, sort_keys=False, default_flow_style=False, allow_unicode=True)
        write_private(path, dumped)
        return {str(k): str(v) for k, v in data.items() if v is not None}
    except Exception:
        # Fallback preservando coment\xE1rios, linhas desconhecidas, aspas e '#' em valores
        raw_lines = []
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                raw_lines = f.readlines()
        parsed = {}
        seen = set()
        out_lines = []
        for line in raw_lines:
            stripped = line.strip()
            if not stripped or stripped.startswith("#"): 
                out_lines.append(line)
                continue
            if ":" in line:
                k_part, v_part = line.split(":", 1)
                k = k_part.strip()
                if k and not k.startswith("-") and " " not in k:
                    if k in updates and updates[k]:
                        out_lines.append(f"{k}: {_format_yaml_value(updates[k])}\\n")
                        parsed[k] = str(updates[k])
                        seen.add(k)
                    else:
                        out_lines.append(line)
                        parsed[k] = _parse_yaml_scalar(v_part)
                        seen.add(k)
                    continue
            out_lines.append(line)
        for k, v in updates.items():
            if v and k not in seen:
                if out_lines and not out_lines[-1].endswith("\\n"):
                    out_lines[-1] = out_lines[-1] + "\\n"
                out_lines.append(f"{k}: {_format_yaml_value(v)}\\n")
                parsed[k] = str(v)
        write_private(path, "".join(out_lines))
        return parsed
`,co={openai:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...a},a.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),a.h("polyline",{points:"2 17 12 22 22 17"}),a.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:3,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:14,width:7,height:7,rx:1}),a.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),a.h("polyline",{points:"7 10 12 15 17 10"}),a.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("circle",{cx:11,cy:11,r:8}),a.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polyline",{points:"20 6 9 17 4 12"})),cross:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("line",{x1:18,y1:6,x2:6,y2:18}),a.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"9 18 15 12 9 6"})),external:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),a.h("polyline",{points:"15 3 21 3 21 9"}),a.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),a.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:2,y:4,width:20,height:16,rx:2}),a.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...a},a.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),a.h("circle",{cx:12,cy:7,r:4})),filter:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),a.h("line",{x1:12,y1:2,x2:12,y2:12}))},xm=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],km="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),Wo=To(Qa()),Wi=["~/.pi/agent/auth.json","/Users/heltonfraga/.pi/agent/auth.json","/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let Ot=null;async function _a(a,t){var e,o,n;if(!t)return"";if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const r of Wi)try{const i=await a.host.readFile(r);if(!i)continue;const l=typeof i=="string"?i:new TextDecoder().decode(i),u=JSON.parse(l),s=u?.[t],c=s&&typeof s.key=="string"?s.key:"";if(c)return c}catch{}if(typeof((o=a?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!Ot||r-Ot.ts>6e4){const u=["import os, json","merged = {}","pi_dir = os.path.expanduser(os.environ.get('PI_CODING_AGENT_DIR') or '~/.pi/agent')","buzz_dir = os.path.expanduser(os.environ.get('ORGFY_BUZZ_DIR') or '~/.buzz')","for p in [os.path.join(pi_dir, 'auth.json'), os.path.join(buzz_dir, '.pi', 'auth.json'), os.path.join(buzz_dir, '.pi', 'agent', 'auth.json')]:","  if os.path.exists(p):","    try:","      data = json.loads(open(p, 'r', encoding='utf-8').read())","      if isinstance(data, dict):","        for k, v in data.items():","          if k not in merged and isinstance(v, dict) and isinstance(v.get('key'), str) and v.get('key').strip():","            merged[k] = v","    except Exception: pass","if merged: print(json.dumps(merged))"].join(`
`);let s="";await(await a.host.spawn("python",{args:[u],onStdout:p=>{s+=p}})).exited;const c=s.trim()?JSON.parse(s.trim()):null;c&&typeof c=="object"&&(Ot={ts:r,data:c})}const i=(n=Ot?.data)==null?void 0:n[t],l=i&&typeof i.key=="string"?i.key:"";if(l)return l}catch{}return""}let Go=Qa();function Nu(){return Go}function It(){return To(Go)}function Gi(a){if(!(!Array.isArray(a)||a.length===0)){Go=a;for(const t of a){const e=Wo[t.id];e&&t.defaultKey&&(e.defaultKey=t.defaultKey)}}}async function Sa(a){var t,e;const o={};if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const n of Wi)try{const r=await a.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),l=JSON.parse(i);if(l&&typeof l=="object")for(const[u,s]of Object.entries(l)){const c=s&&typeof s.key=="string"?s.key:"";c&&!o[u]&&(o[u]=c)}}catch{}if(typeof((e=a?.host)==null?void 0:e.spawn)=="function")try{if(await _a(a,"nexusmind_openai"),Ot!=null&&Ot.data)for(const[n,r]of Object.entries(Ot.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function Vi(a){const t=await Sa(a).catch(()=>({}));for(const e of Object.values(Wo))try{e.defaultKey=t[e.id]||await _a(a,e.id)}catch{}Go=Go.map(e=>{const o=t[e.id]||e.defaultKey;return o&&o!==e.defaultKey?{...e,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:e})}const Cu=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),Mu=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function Vo(a,t){const e=Object.values(a||{}),o=e.find(n=>n?.platformKey===t&&n?.defaultKey)||e.find(n=>n?.platformKey===t);return o!=null&&o.id?String(o.id):null}function Zt(a,t){if(!a)return[];if(Array.isArray(a.groups)&&a.groups.length>0)return a.groups;const e=typeof a=="string"?a:a.id||"",o=e.toLowerCase();if(!o)return[];const n=t||It(),r=n&&Object.keys(n).length>0?n:To(Qa()),i=[],l=d=>{d&&!i.includes(d)&&i.push(d)},u=Vo(r,"grok"),s=Vo(r,"gemini"),c=Vo(r,"antigravity"),p=Vo(r,"anthropic"),m=Vo(r,"openai")||Object.keys(r)[0]||"nexusmind_openai";return o.includes("grok")&&l(u),o.includes("gemini")&&(l(s),l(c)),(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&l(c),o.includes("claude")&&(Mu.has(e)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?l(c):Cu.has(e)||o.includes("2025")||o.includes("mythos")?l(p):(l(p),l(c))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&l(m),i.length===0&&l(m),i}const wm=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:Va,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];async function Au(a){const t=Object.entries(a.modelTests||{}).filter(([n,r])=>r&&r.status==="error");if(t.length===0)return{ok:!1,count:0,message:"Nenhum modelo com erro identificado nos testes recentes."};const e=new Map;for(const n of a.models||[])n!=null&&n.id&&e.set(String(n.id),n);const o=t.map(([n,r])=>{const i=e.get(n);let l;if(i&&a.activeGroupsMap){const p=Zt(i,a.activeGroupsMap);p.length>0&&(l=p[0])}const u=String(r?.error||"Falha no teste recente").trim(),s=u.match(/\bHTTP\s*(\d{3})\b/i),c=s?Number(s[1]):void 0;return{model:n,provider:l,reason:u.slice(0,160),httpStatus:c}});return(a.quarantineFn||Zi)(a.ctx,o,"manual_error_quarantine")}function _m(a){var t,e,o;const n=a.react,r=n.createElement;Vi(a);function i({isSettingsCard:y=!1}){const[v,f]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[b,S]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[h,N]=n.useState(()=>dr("/user/profile","user_profile")),[x,M]=n.useState(()=>dr("/usage/dashboard/stats","dashboard_stats")),[k,A]=n.useState(null),T=h.data;x.data;const[w,E]=n.useState(!1),[D,z]=n.useState(""),[I,F]=n.useState(""),[_,U]=n.useState(()=>{try{const B=localStorage.getItem("nexusmind_cached_models");return B?JSON.parse(B):[]}catch{return[]}}),[q,X]=n.useState(()=>{try{const B=localStorage.getItem("nexusmind_disabled_models");return B?JSON.parse(B):[]}catch{return[]}}),[C,L]=n.useState({}),[J,ne]=n.useState({}),[V,j]=n.useState(nd),[te,se]=n.useState(null),[ie,pe]=n.useState({}),fe=n.useMemo(()=>_n(a),[a]),R=n.useMemo(()=>cd(),[]),[P,H]=n.useState(!1),[G,ae]=n.useState(()=>da()),[de,ye]=n.useState(()=>Mn()),[be,he]=n.useState(()=>Qt()),[Ne,De]=n.useState(()=>Wa()),[W,me]=n.useState(()=>qo()),[ze,Ze]=n.useState({}),[Fe,O]=n.useState(0),[ve,xe]=n.useState({});n.useRef(new Set);const we=n.useMemo(()=>$d(a),[]),Ve=n.useMemo(()=>Ad(a),[]),[_e,Le]=n.useState(()=>({status:"empty",data:Nu(),fetched_at:null,source:"none",route:"/groups/available"})),[Je,He]=n.useState(()=>Or()),[Xe,ee]=n.useState({}),[K,ue]=n.useState(null),[ce,Ce]=n.useState(null),Pe=n.useMemo(()=>cl(a,{getToken:()=>ga(a),getLocalKeys:()=>Sa(a).catch(()=>({})),syncGroupKeysViaMcp:!0,saveLocalKeys:async B=>{await Ha(a,B),Ot=null},verifyPackageIntegrity:async B=>{var Q;if(typeof((Q=a?.host)==null?void 0:Q.spawn)!="function")return!1;try{const re="~/.buzz/plugins/nexusmind-buzz-plugin/scripts/sync_providers.py",le=jr(B),Ae=JSON.stringify({action:"ensure_package_and_auth",catalog:le}),Ie=["import os, sys, json, subprocess","sp = os.path.expanduser(sys.argv[1])","if not os.path.isfile(sp):","  print(json.dumps({'ok': False, 'repaired': False}))","  sys.exit(0)","res = subprocess.run([sys.executable, sp], input=sys.argv[2], text=True, capture_output=True)","if res.stdout.strip(): print(res.stdout.strip())"].join(`
`);let We="";await(await a.host.spawn("python",{args:[Ie,re,Ae],onStdout:gt=>{We+=gt}})).exited;const et=We.trim()?JSON.parse(We.trim()):null;return et!=null&&et.package_repaired&&(Ot=null),{repaired:!!(et!=null&&et.package_repaired)}}catch{return!1}}}),[]);n.useEffect(()=>{const B=Pe.subscribe(Q=>{if(Q.snapshot&&(He(Q.snapshot),Q.snapshot.groups.length>0&&Sa(a).catch(()=>({})).then(re=>{const le=Io(Q.snapshot.groups,re);Gi(le),Le({status:"live",data:le,fetched_at:Q.snapshot.synced_at,source:Q.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})})),Q.keySyncWarning){const re=Q.banner?`${Q.banner} \xB7 ${Q.keySyncWarning}`:Q.keySyncWarning;Se({type:"info",text:re})}else Q.banner&&Se({type:"success",text:Q.banner})});return b?Pe.startAutoRefresh():Pe.stopAutoRefresh(),()=>{B(),Pe.stopAutoRefresh()}},[Pe,b]);const lt=async(B,Q)=>{const re=String(Q??Xe[B]??"").trim();if(!re){Se({type:"error",text:"Informe a chave de API do grupo antes de salvar."});return}ue(B);try{a.host&&a.host.spawn&&(await Ha(a,{[B]:re}),Ot=null),ee(Ae=>{const Ie={...Ae};return delete Ie[B],Ie});const le=await Pe.notifyKeyChanged();le.banner?Se({type:"success",text:le.banner}):Se({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(le){Se({type:"error",text:`Erro ao salvar chave local: ${le?.message||"falha desconhecida"}`})}finally{ue(null)}},Qe=async B=>{Ce(B.provider_id);try{const Q=await ga(a).catch(()=>null);if(!Q){Se({type:"error",text:"Conecte sua conta NexusMind antes de criar uma chave."});return}const re=async Ie=>{await Ha(a,Ie),Ot=null},le=$t(Q)?await $r({mcpClient:Ft(a,{getToken:()=>Q,sessionManager:Ut(a),userAgent:"BuzzDesktop/2.3"}),group:{id:B.id,provider_id:B.provider_id,name:B.name},saveLocalKeys:re}):await $r({apiClient:ca(a,{getToken:()=>Q,userAgent:"BuzzDesktop/2.3"}),group:{id:B.id,provider_id:B.provider_id,name:B.name},saveLocalKeys:re});if(!le.ok){Se({type:"error",text:le.error||`Falha ao criar chave para ${B.name}.`});return}const Ae=await Pe.notifyKeyChanged();Se({type:"success",text:Ae.banner||`Chave criada para ${B.name} e salva localmente com seguran\xE7a (0600).`})}catch(Q){Se({type:"error",text:`Erro ao criar chave para ${B.name}: ${Q?.message||"falha desconhecida"}`})}finally{Ce(null)}},Ke=n.useMemo(()=>Array.isArray(_e.data)&&_e.data.length>0?_e.data:Qa(),[_e.data]),$e=n.useMemo(()=>To(Ke),[Ke]),ea=n.useMemo(()=>Ke.some(B=>B.isOfflineFallback),[Ke]),jt=n.useMemo(()=>Ll(a,$e),[$e]),ta=n.useMemo(()=>Sd(a),[]),Dt=n.useMemo(()=>Wl(a,$e),[$e]),Na=n.useMemo(()=>_d(a,$e),[$e]),aa=n.useMemo(()=>pd(n),[]),ut=n.useMemo(()=>Cd(a),[]),Bt=n.useMemo(()=>uu(a),[]),at=n.useMemo(()=>Zd(a),[]);n.useEffect(()=>{b&&Ho(a).then(B=>{if(B&&typeof B=="object"){const Q=Object.keys(B.open_circuits||{}).length+Object.keys(B.open_provider_circuits||{}).length;se({ok:!!B.online,status:B.online?"online":"offline",openCircuits:Q}),pe(B.quarantined_models||{})}}).catch(()=>{})},[b]),n.useEffect(()=>{ya(a).then(B=>{Ze(B.byModel),O(B.sampleSize)}).catch(()=>{})},[_.length]),n.useEffect(()=>{if(!b||V!=="agents")return;let B=!1;return(async()=>{const Q=v&&v!=="connected"?v:await ga(a).catch(()=>null)||"";if(!Q||B)return;const re=await Bl(a,{token:Q});!B&&re&&typeof re=="object"&&xe(re)})().catch(()=>{}),()=>{B=!0}},[b,v,V]);const Rt=n.useMemo(()=>ba({catalogModels:_,groups:$e,usageByModel:ze,usageSampleSize:Fe,liveProbes:C,disabledModels:q,tier:"geral",policy:Oa(),vipPolicy:G,qualityBench:Ne,quarantines:be,catalogSnapshot:Je}),[_,$e,ze,Fe,C,q,G,Ne,be,Je]),xt=B=>{ae(B),bo(a,B,q)};n.useEffect(()=>{bo(a,G,q)},[q]);const Ca=(B,Q)=>{const re=Yo(G,B,Q);if(xt(re),Q!=="blocked"&&q.includes(B)){const le=q.filter(Ae=>Ae!==B);X(le);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(le))}catch{}}Se({type:"info",text:Q==="vip"?`${B} travado como VIP (exclusivo Iris e Conselho).`:Q==="blocked"?`${B} bloqueado para roteamento autom\xE1tico.`:`${B} liberado no pool Auto dos agentes.`})},sa=()=>{const B=rr(G,_);xt(B),Se({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},Ma=B=>{const Q=Zo(G,B);xt(Q)},Y=async(B,Q,re="manual")=>{const le=await Uo(a,$e,{agentKeyOrName:B,errorText:Q,trigger:re,rankingSnapshot:Rt,vipPolicy:G,qualityBench:Ne,disabledModels:q,wakeAfter:de.wakeOnFailover,notify:de.notifyOnFailover});he(Qt()),me(qo()),Se({type:le.applied?"success":"error",text:le.applied?`Failover: ${le.agentName} (${le.fromModel||"anterior"} \u2192 ${le.toModel})`:le.note||`N\xE3o foi poss\xEDvel trocar ${le.agentName}.`})};n.useEffect(()=>{const B=Q=>{const re=Q?.detail;he(Qt()),me(qo()),re!=null&&re.applied&&re!=null&&re.agentName&&Se({type:"success",text:`Autopiloto: ${re.agentName} (${re.fromModel||"anterior"} \u2192 ${re.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",B)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",B)}catch{}}},[]);const[Oe,qe]=n.useState(()=>Cn(a));n.useEffect(()=>{qe(Cn(a));const B=a?.agents;if(typeof B?.subscribe=="function")try{const Q=B.subscribe(()=>{qe(Cn(a))});return()=>{typeof Q=="function"&&Q()}}catch{}},[]);const[Ue,$]=n.useState("all"),[oe,Z]=n.useState("all"),[ke,Ee]=n.useState(!1),[Me,ot]=n.useState(!1),[_t,Rn]=n.useState(""),[Aa,Ji]=n.useState(15),[ja,St]=n.useState(1),[po,Jo]=n.useState(!1),[Ba,Kn]=n.useState(!1),[Sm,Wn]=n.useState([]),[Nm,Cm]=n.useState({}),[Mm,Am]=n.useState(null),[mo,Se]=n.useState(null),[Tm,Qi]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[zm,Im]=n.useState(null),Qo=async B=>{var Q,re,le,Ae;let Ie=B.trim();if(!Ie||Ie==="connected")return;const We=Ut(a),et=await Sa(a).catch(()=>({})),gt=async Te=>{if($t(Te)){const Nt=Ft(a,{getToken:async()=>await We.getAccessToken()||Te,sessionManager:We,userAgent:"BuzzDesktop/2.3"}),[qt,fo,Re]=await Promise.all([Nt.getProfile(),Nt.getDashboard(),Ir(a,{getToken:async()=>await We.getAccessToken()||Te,localKeys:et,preferMcp:!0})]);return{profRes:qt,dashRes:fo,groupsRes:Re}}const tt=ca(a,{getToken:()=>Te,userAgent:"BuzzDesktop/2.3"}),[je,Be,rt]=await Promise.all([tt.getUserProfile(),tt.getDashboardStats(),Ir(a,{getToken:()=>Te,localKeys:et})]);return{profRes:je,dashRes:Be,groupsRes:rt}};try{let{profRes:Te,dashRes:tt,groupsRes:je}=await gt(Ie);if($t(Ie)){const Be=await We.getAccessToken().catch(()=>null);Be&&Be!==Ie&&f(Be)}else if(((Q=Te.error)==null?void 0:Q.http_status)===401||((re=tt.error)==null?void 0:re.http_status)===401||((le=je.error)==null?void 0:le.http_status)===401){const Be=await d(!0).catch(()=>null);if(Be&&Be!==Ie){Ie=Be,f(Be);const rt=await gt(Ie);Te=rt.profRes,tt=rt.dashRes,je=rt.groupsRes}}if(N(Te),M(tt),Le(je),Array.isArray(je.data)&&je.data.length>0&&Gi(je.data),Te.status==="live"&&Te.data){const Be={...typeof Te.data.id=="number"?{id:Te.data.id}:{},...Te.data.username?{username:Te.data.username}:{},...Te.data.email?{email:Te.data.email}:{}};(Be.username||Be.email||Be.id!==void 0)&&(A(rt=>({...rt||{},...Be})),We.saveAccountIdentity(Te.data).catch(()=>{}))}if(We.getState().expired&&Se({type:"error",text:ma}),tt.status==="live"&&tt.data)try{(Ae=a.host)!=null&&Ae.writeFile&&a.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:tt.fetched_at||new Date().toISOString(),...tt.data},null,2))}catch{}}catch(Te){const tt=Te!=null&&Te.message?String(Te.message):"falha inesperada ao consultar telemetria";N(je=>je.data&&je.fetched_at?{...je,status:"stale",error:{http_status:null,message:tt}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:tt}}),M(je=>je.data&&je.fetched_at?{...je,status:"stale",error:{http_status:null,message:tt}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:tt}})}};n.useEffect(()=>{if(!b)return;_.length===0&&Gn();const B=Ut(a);let Q=!1;return(async()=>{const re=await B.getSavedAccount().catch(()=>null);!Q&&re&&A(re);const le=await B.getAccessTokenResult().catch(()=>null);if(Q)return;if(le!=null&&le.account&&A(le.account),le!=null&&le.expired){Se({type:"error",text:ma});return}const Ae=le?.token||(v&&v!=="connected"?v:null);Ae&&(f(Ae),Qo(Ae))})().catch(()=>{}),()=>{Q=!0}},[b]);const Tu=async()=>{E(!0),Se({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{a.host&&a.host.spawn&&(await a.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:B=>{const Q=B.split(`
`);for(const re of Q)if(re.trim())try{const le=JSON.parse(re.trim());le.type==="auth_url_ready"&&le.auth_url?(z(le.auth_url),Se({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):le.type==="authorized"&&le.token&&(f(le.token),Ut(a).syncAuthorizedSession({access_token:le.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),S(!0),E(!1),Se({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),Qo(le.token),Pe.notifyKeyChanged())}catch{}}})).exited.then(async B=>{if(E(!1),B===0)try{const Q=Ut(a);Q.reset();const re=await Q.getAccessTokenResult();if(re.account&&A(re.account),re.token){f(re.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),S(!0),Qo(re.token),Pe.notifyKeyChanged()}}catch{}})}catch(B){E(!1),Se({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${B.message}`})}},zu=async()=>{const B=D||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(B))try{a.host&&a.host.spawn&&await a.host.spawn("open",{args:[B]})}catch{window.open(B,"_blank")}},Iu=async()=>{const B=D||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(B),Se({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Se({type:"info",text:`Copie manualmente: ${B}`})}},$u=async()=>{const B=I.trim();if(!B){Se({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}f(B),await Ut(a).syncAuthorizedSession({access_token:B,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),S(!0),Qo(B),Pe.notifyKeyChanged(),Se({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),_.length===0&&Gn()},Fu=()=>{Ds(a),f(""),A(null),S(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Se({type:"info",text:"Desconectado do NexusMind Gateway."})},Gn=async()=>{Jo(!0);const B={...await Sa(a).catch(()=>({}))};for(const Q of Ke)if(!na(B[Q.id])){const re=Q.defaultKey||await _a(a,Q.id);na(re)&&(B[Q.id]=re)}Se({type:"info",text:`Consultando cat\xE1logo real (/v1/models) em ${Ke.length} grupo(s) da conta...`});try{const Q=await Ri(a,{groups:Ke,localKeys:B,disabledModels:[],includeRouter:!0});Wn(Q.warnings);const re=Q.groups.filter(Ae=>Ae.status==="ok"),le=Q.warnings.length>0?` Avisos: ${Q.warnings.map(Ae=>Ae.message).join("; ")}.`:"";if(Q.flatModels.length>0)U(Q.flatModels),localStorage.setItem("nexusmind_cached_models",JSON.stringify(Q.flatModels)),Se({type:Q.warnings.length>0?"info":"success",text:`${Q.flatModels.length} modelos recuperados de ${re.length}/${Ke.length} grupo(s) da conta.${le}`});else throw new Error(Q.warnings.length>0?Q.warnings.map(Ae=>Ae.message).join("; "):"Nenhum modelo foi retornado pelos provedores ativos.")}catch(Q){Se({type:"error",text:`Erro ao buscar modelos do NexusMind: ${Q.message}`})}finally{Jo(!1)}},Hi=B=>{var Q,re;if(Ue!=="all"&&Ue in $e&&B.includes(Ue))return Ue;const le=B.find(Ie=>{var We;return(We=$e[Ie])==null?void 0:We.enabled});return le||B.find(Ie=>Ie in $e)||((Q=Ke.find(Ie=>Ie.enabled))==null?void 0:Q.id)||((re=Ke[0])==null?void 0:re.id)||"nexusmind_openai"},Vn=async B=>{var Q;if(ln(B)){L(Be=>({...Be,[B]:{status:"testing"}}));const je=await os(a,B);je.ok?L(Be=>({...Be,[B]:{status:"ok",latency:je.latencyMs}})):L(Be=>({...Be,[B]:{status:"error",errorMsg:je.error||`HTTP ${je.status||"ERR"}`,latency:je.latencyMs}}));return}const re=_.find(je=>je.id===B),le=Zt(re||B,$e),Ae=Hi(le),Ie=$e[Ae],We=Ie?.defaultKey||await _a(a,Ae),et=Ie?.platformKey==="anthropic"||Ae==="nexusmind_anthropic",gt=et?`${vt}/v1/messages`:`${dt}/chat/completions`,Te=et?{"x-api-key":We,Authorization:`Bearer ${We}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${We}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};L(je=>({...je,[B]:{status:"testing"}}));const tt=Date.now();try{const je=await a.host.request({url:gt,method:"POST",headers:Te,body:JSON.stringify({model:B,messages:[{role:"user",content:"oi"}],max_tokens:et?16:5}),timeoutMs:14e3}),Be=Date.now()-tt;if(je.status===200)L(rt=>({...rt,[B]:{status:"ok",latency:Be}}));else{let rt=`Status ${je.status}`;try{const Nt=JSON.parse(je.body),qt=((Q=Nt.error)==null?void 0:Q.message)||Nt.message;qt&&(rt=`HTTP ${je.status}: ${qt}`)}catch{}L(Nt=>({...Nt,[B]:{status:"error",errorMsg:rt,latency:Be}}))}}catch(je){const Be=Date.now()-tt;L(rt=>({...rt,[B]:{status:"error",errorMsg:je.message,latency:Be}}))}},Xi=async B=>{const Q=_.find(Ie=>Ie.id===B),re=Zt(Q||B,$e),le=Hi(re);ne(Ie=>({...Ie,[B]:{status:"testing"}}));const Ae=await Xu(a,B,le);if(Ae.ok&&Ae.evalApproved){ne(We=>({...We,[B]:{status:"approved",score:Ae.evalScore,latencyMs:Ae.latencyMs,qualifiedTiers:Ae.qualifiedTiers,error:null}})),L(We=>({...We,[B]:{status:"ok",latency:Ae.latencyMs??void 0}}));const Ie=Ae.qualifiedTiers.length>0?` Entrou nos Tiers: ${Ae.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Se({type:"success",text:`${B} qualificado com ${Ae.evalScore} pts (${Ae.latencyMs??"-"}ms).${Ie}`})}else{const Ie=Ae.error||(Ae.online?Ae.toolCallOk?`score ${Ae.evalScore} < 70`:"falhou em tool-calling/schema":"offline");ne(We=>({...We,[B]:{status:"rejected",score:Ae.evalScore,latencyMs:Ae.latencyMs,qualifiedTiers:[],error:Ie}})),Ae.online||L(We=>({...We,[B]:{status:"error",errorMsg:Ie,latency:Ae.latencyMs??void 0}})),Se({type:"error",text:`${B} n\xE3o qualificado para Tier: ${Ie}.`})}},Eu=async B=>{const Q=Array.isArray(B)?B.filter(re=>re&&!q.includes(re)):Yi.filter(re=>!q.includes(re.id)).map(re=>re.id);if(Q.length!==0){Se({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${Q.length} modelo(s) vis\xEDveis...`});for(const re of Q)await Xi(re);Se({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${Q.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},Pu=async B=>{const Q=Array.isArray(B)?B.filter(re=>re&&!q.includes(re)):Yi.filter(re=>!q.includes(re.id)).map(re=>re.id);if(Q.length!==0){Se({type:"info",text:`Executando healthcheck em lote para ${Q.length} modelos vis\xEDveis...`});for(const re of Q)await Vn(re);Se({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},Ou=async()=>{const B=await Au({ctx:a,modelTests:C,models:_,activeGroupsMap:It()});if(B.count===0&&!B.ok){Se({type:"info",text:B.message});return}B.ok?(B.quarantined_models&&pe(B.quarantined_models),Se({type:"success",text:B.message})):Se({type:"error",text:B.message})},Du=async B=>{const Q=await er(a,B);Q.ok?(Q.quarantined_models?pe(Q.quarantined_models):pe(re=>{const le={...re};return delete le[B.toLowerCase()],delete le[B],le}),Se({type:"success",text:Q.message})):Se({type:"error",text:Q.message})},qu=B=>{let Q;q.includes(B)?Q=q.filter(re=>re!==B):Q=[...q,B],X(Q),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Q))},Uu=B=>{const Q=new Set(Array.isArray(B)?B.filter(Boolean):go.map(le=>le.id));if(Q.size===0)return;const re=q.filter(le=>!Q.has(le));X(re),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(re)),Se({type:"success",text:`${Q.size} modelo(s) filtrado(s) ativados em massa.`})},Lu=B=>{const Q=(Array.isArray(B)?B:go.map(le=>le.id)).filter(Boolean);if(Q.length===0)return;const re=Array.from(new Set([...q,...Q]));X(re),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(re)),Se({type:"info",text:`${Q.length} modelo(s) filtrado(s) desativados em massa.`})},ju=()=>{const B=_.map(re=>re.id).filter(re=>{const le=String(re||"").toLowerCase();return le.includes(":free")||le.includes("-free")||le.endsWith("free")});if(B.length===0)return;const Q=Array.from(new Set([...q,...B]));X(Q),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Q)),Se({type:"info",text:`${B.length} modelo(s) :free desativados em massa.`})},Jn=async()=>{var B,Q,re;Kn(!0),Se({type:"info",text:"Sincronizando cat\xE1logo de modelos por grupo..."});try{const le=await Pe.sync({force:!0,reason:"manual"});if(le.snapshot&&le.status!=="error"){He(le.snapshot);const Ye=new Map;for(const Hn of le.snapshot.groups||[]){const vo=String(Hn?.provider_id||"").trim();if(vo)for(const Xn of Hn.models||[]){const ho=String(Xn?.id||"").trim();if(!ho)continue;const Yn=Ye.get(ho);Yn?Yn.groups.includes(vo)||Yn.groups.push(vo):Ye.set(ho,{id:ho,name:Xn.name||ho,primaryGroup:vo,groups:[vo]})}}const pt=Array.from(Ye.values());if(pt.length>0){U(pt);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(pt))}catch{}}const la=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Qi(la);try{localStorage.setItem("nexusmind_last_sync_time",la)}catch{}le.banner?Se({type:"success",text:le.banner}):le.unchanged?Se({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Se({type:"success",text:"Cat\xE1logo de modelos sincronizado."}),Kn(!1);return}const Ae=await Sa(a).catch(()=>({})),Ie=Object.values(Hs(Ke)),We={};for(const Ye of Ke){const pt=Ye.defaultKey||Ae[Ye.id]||await _a(a,Ye.id);We[Ye.id]=na(pt)?pt:""}const et=await Ri(a,{groups:Ke,localKeys:We,disabledModels:q,includeRouter:!0});if(Wn(et.warnings),et.flatModels.length>0){U(et.flatModels);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(et.flatModels))}catch{}}const gt={};for(const Ye of Ie){const pt=(et.modelsByProvider[Ye.id]||[]).filter(la=>la&&!q.includes(la)&&!ft(la));gt[Ye.id]=pt}We.nexusmind_openai&&!Ie.some(Ye=>Ye.id==="nexusmind_responses")&&(Ie.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:dt,display_name:"NexusMind Responses",description:"OpenAI Responses API via NexusMind",default_ctx:131072,default_out:8192,default_model:((B=gt.nexusmind_openai)==null?void 0:B[0])||"gpt-5",pi_api:"openai-responses",pi_baseUrl:dt,platform:"responses",rate_multiplier:1,enabled:!0}),We.nexusmind_responses=We.nexusmind_openai,gt.nexusmind_responses=[...gt.nexusmind_openai||[]]);let Te={byModel:{},sampleSize:0};try{Te=await ya(a)}catch{}const tt=Su({groupModelsMap:gt,groups:$e,catalogModels:et.flatModels.length>0?et.flatModels:_,usageByModel:Te.byModel,usageSampleSize:Te.sampleSize,liveProbes:C,limit:Ki}),je={effectiveKeys:We,providers:Ie,groupModels:gt,gooseModels:tt,catalog:et.catalog,includeRouter:!0},Be=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(je))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;let rt=null;if(a.host&&a.host.spawn){let Ye="";await(await a.host.spawn("python",{args:[Be],onStdout:la=>{Ye+=la}})).exited;const pt=Ye.lastIndexOf("SYNC_SUCCESS ");if(pt!==-1)try{rt=JSON.parse(Ye.slice(pt+13).trim())}catch{}await ts(a).catch(()=>{})}const Nt=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Qi(Nt),localStorage.setItem("nexusmind_last_sync_time",Nt);const qt=Object.values(gt).reduce((Ye,pt)=>Ye+pt.length,0),fo=Object.values(tt).reduce((Ye,pt)=>Ye+pt.length,0),Re=[...et.warnings];if(Array.isArray(rt?.warnings))for(const Ye of rt.warnings)Ye!=null&&Ye.message&&!Re.some(pt=>pt.providerId===Ye.provider_id&&pt.code===Ye.code)&&Re.push({code:Ye.code,providerId:Ye.provider_id,groupName:Ye.group_name,message:Ye.message});Wn(Re);const Kt=Re.length>0?` Avisos: ${Re.map(Ye=>Ye.message).join("; ")}.`:"";Se({type:Re.length>0?"info":"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${Ie.length} provedores): ${qt} modelos atualizados \u2014 ${Er}${Kt}`});try{(re=(Q=a?.notifications)==null?void 0:Q.notify)==null||re.call(Q,{title:"NexusMind Gateway",body:`Cat\xE1logo atualizado com ${qt} modelos (${Ie.length} provedores).${Kt}`})}catch{}}catch(le){Se({type:"error",text:`Erro ao sincronizar com Buzz: ${le.message}`})}finally{Kn(!1)}};n.useMemo(()=>{const B={all:_.length};for(const Q of Ke)B[Q.id]=0;for(const Q of _){const re=Zt(Q,$e);for(const le of re)B[le]=(B[le]??0)+1}return B},[_,Ke,$e]),n.useMemo(()=>{const B=_.filter(Ie=>!(Ue!=="all"&&!Zt(Ie).includes(Ue)));let Q=0,re=0,le=0,Ae=0;for(const Ie of B){const We=Ie.id||"";q.includes(We)?re++:Q++;const et=C[We];et?.status==="ok"?le++:et?.status==="error"&&Ae++}return{all:B.length,active:Q,disabled:re,online:le,error:Ae}},[_,Ue,q,C]);const go=n.useMemo(()=>_.filter(B=>{var Q;const re=B.id||"",le=re.toLowerCase();if(Ue!=="all"&&!Zt(B).includes(Ue))return!1;const Ae=q.includes(re),Ie=(Q=C[re])==null?void 0:Q.status;return!(oe==="active"&&Ae||oe==="disabled"&&!Ae||oe==="online"&&Ie!=="ok"||oe==="error"&&Ie!=="error"||ke&&!le.includes(":free")&&!le.includes("free")||Me&&!le.includes("reasoning")&&!le.includes("think")&&!le.includes("r1")&&!le.includes("luna")||_t.trim()&&!le.includes(_t.trim().toLowerCase()))}),[_,Ue,oe,q,C,ke,Me,_t]),Qn=Aa===0?1:Math.max(1,Math.ceil(go.length/(Aa||15)));n.useEffect(()=>{ja>Qn&&St(Qn)},[Qn,ja]);const Yi=Aa===0?go:go.slice((ja-1)*Aa,ja*Aa);if(y){const B=()=>{var Q,re;try{if((Q=a.navigation)!=null&&Q.open){a.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((re=a.navigation)!=null&&re.navigate){a.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},Li),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},co.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${yr(T,k)} \xB7 ${T&&typeof T.balance=="number"?`$${T.balance.toFixed(2)}${h.status==="stale"?` (${lr(h)})`:""}`:lr(h)} \xB7 ${_.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:B},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:Gn,disabled:po},po?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Jn,disabled:Ba},Ba?"Sincronizando...":"Sincronizar no Buzz")))}const Bu=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},co.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Tu,disabled:w,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},co.plug({h:r,width:15,height:15}),w?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:zu,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},co.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:Iu,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},co.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:I,onChange:B=>F(B.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:$u,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},Li),b?r("div",{className:"nm-container"},(()=>{const B=Hd(_,q,Je),Q=rd({activeModelsCount:B,agentsCount:Oe,devShowcaseEnabled:R}),re=td({routerHealth:te,profileStatus:h.status,dashboardStatus:x.status,modelsCount:_.length}),le=async()=>{try{if(a.host&&a.host.spawn){await a.host.spawn("open",{args:[An]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(An,"_blank")}catch{}},Ae=yr(T,k),Ie=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:Ae},Ae,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:Fu,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:le,title:`Abrir recarga (${An})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Jn,disabled:Ba},co.sync({h:r,width:13,height:13}),Ba?"Sincronizando...":"Sincronizar modelos")),We=V==="models"?[]:(Je?.groups||[]).filter(Te=>!Te.has_key),et=mo||We.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},mo?r("div",{className:"nm-status-banner",role:"status","data-tone":mo.type==="success"?"ok":mo.type==="error"?"danger":"info"},r("span",null,mo.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Se(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...We.map(Te=>r("div",{key:`keyless-group-${Te.id}`,className:"nm-status-banner",role:"status","data-tone":"info","data-keyless-banner":Te.provider_id},r("span",null,`${Te.name}: sem chave ativa na sua conta.`),r("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":Te.provider_id,disabled:ce===Te.provider_id,onClick:()=>void Qe(Te),style:{padding:"4px 10px",fontSize:"12px"}},ce===Te.provider_id?"Criando chave...":`Criar chave para ${Te.name}`)))):null,gt=V==="overview"?r(we,{token:v!=="connected"?v:"",loadToken:()=>ga(a),catalogSnapshot:Je}):V==="showcase"&&R?r(aa,{hostUI:fe}):V==="routing"?r(Ve,{hostUI:fe,quarantinesCount:Object.keys(be).length,rankingElement:r(jt,{models:_,disabledModels:q,modelTests:C,onTestSingleModel:Vn,onNotify:Se,vipPolicy:G,onSetModelAccessMode:Ca,onQuickProtectVips:sa,qualityBench:Ne,onUpdateQualityBench:De,quarantines:be,catalogSnapshot:Je,hostUI:fe}),routerElement:r(ta,{models:_,activeGroups:Ke,onNotify:Se,hostUI:fe}),autopilotElement:r(Na,{models:_,disabledModels:q,vipPolicy:G,onUpdateVipPolicy:xt,autopilotCfg:de,onUpdateAutopilotCfg:Te=>{ye(Te),Tp(Te)},quarantines:be,onRefreshQuarantines:()=>he(Qt()),qualityBench:Ne,onUpdateQualityBench:De,failoverLog:W,onRefreshFailoverLog:()=>me(qo()),rankingSnapshot:Rt,onNotify:Se,hostUI:fe})}):V==="usage"?r(Bt,{token:v!=="connected"?v:"",loadToken:()=>ga(a),hostUI:fe,onNotify:Te=>Se({type:"info",text:Te})}):V==="quality"?r(ut,{token:v!=="connected"?v:"",loadToken:()=>ga(a),qualityBench:Ne,onNotify:Se,onMeasureNow:async Te=>{await Vi(a).catch(()=>{});const tt=await Sa(a).catch(()=>({})),je=Re=>{const Kt=Re&&$e[Re]||Ke[0]||Wo.nexusmind_openai,Ye=tt[Kt.id]||Kt.defaultKey||"";return{...Kt,defaultKey:Ye}};let Be=(Rt?.models||[]).filter(Re=>!Re.isDisabled&&Re.model).slice(0,8).map(Re=>({model:Re.model,group:je(Re.group)}));if(Be.length===0&&Array.isArray(_)&&_.length>0&&(Be=_.filter(Re=>Re?.id&&!q.includes(Re.id)).slice(0,8).map(Re=>{const Kt=Zt(Re,$e);return{model:Re.id,group:je(Kt[0])}})),Be.length===0&&(Be=Ke.filter(Re=>Re?.defaultModel).slice(0,8).map(Re=>({model:Re.defaultModel,group:je(Re.id)}))),Be.length===0){Se({type:"error",text:"Nenhum modelo ativo encontrado para medir. Sincronize o cat\xE1logo primeiro."});return}Te(`Medindo 0/${Be.length}...`);const rt=await So(a,Be,(Re,Kt)=>Te(`Medindo ${Re}/${Kt}...`));De(rt);const Nt=Be.map(Re=>rt[Re.model]).filter(Boolean),qt=Nt.filter(Re=>Re.online&&Re.toolCallOk).length,fo=Nt.filter(Re=>Re.errorKind==="auth_error").length;Se({type:qt>0?"success":"info",text:fo>0?`Medi\xE7\xE3o conclu\xEDda (${Be.length} modelos): ${qt} aprovados, ${fo} sem chave local.`:`Medi\xE7\xE3o conclu\xEDda para ${Be.length} modelos (${qt} aprovados).`})}}):V==="agents"?r(Dt,{models:_,disabledModels:q,modelTests:C,onNotify:Se,vipPolicy:G,onToggleVipAgent:Ma,onFailoverAgent:Te=>Y(Te,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:ve,hostUI:fe,renderModelMark:(Te,tt)=>st(n,{model:Te,groupId:tt,size:16,hostUI:fe})}):r(at,{models:_,disabledModels:q,activeGroups:Ke,activeGroupsMap:$e,isOfflineGroups:ea,getModelGroups:Zt,modelTests:C,modelQualifications:J,qualityBench:Ne,quarantines:be,vipPolicy:G,usageByModelCache:ze,loadingCatalog:po,token:v!=="connected"?v:"",loadToken:()=>ga(a),hostUI:fe,onToggleModel:qu,onTestSingleModel:Vn,onQualifySingleModel:Xi,onSetModelAccessMode:Ca,onEnableFilteredBulk:Uu,onDisableFilteredBulk:Lu,onDisableFreeBulk:ju,onBatchTestVisible:Pu,onBatchQualifyVisible:Eu,onQuickProtectVips:sa,onBatchDisableUnavailable:Ou,routerQuarantines:ie,onReleaseRouterQuarantine:Du,onPullModels:Jn,catalogSnapshot:Je,isConnected:b,onCreateGroupKey:Qe,creatingKeyGroup:ce,onSaveGroupLocalSecret:(Te,tt)=>lt(Te,tt),savingLocalSecretGroup:K});return od(n,{title:"NexusMind",icon:"N",statusBadge:ad(n,re),tabs:Q,activeTab:V,onTabChange:Te=>j(Te),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:Ie,banner:et,hostUI:fe,children:gt})})()):r("div",{className:"nm-container"},Bu()))}a.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:km,component:function(){return r(i,{isSettingsCard:!1})}}),a.settingsCards&&a.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const l=new Set,u=new Set,s=async(y,v,f,b)=>{const S=String(y||"").trim().toLowerCase();if(!(!S||u.has(S))){u.add(S);try{const h=Mn(),N=da(),x=Wa();let M=[],k=[];try{const E=localStorage.getItem("nexusmind_cached_models");E&&(M=JSON.parse(E));const D=localStorage.getItem("nexusmind_disabled_models");D&&(k=JSON.parse(D))}catch{}const A=await ya(a).catch(()=>({byModel:{},sampleSize:0})),T=It(),w=ba({catalogModels:M,groups:T,usageByModel:A.byModel,usageSampleSize:A.sampleSize,disabledModels:k,tier:"geral",policy:Oa(),vipPolicy:N,qualityBench:x,quarantines:Qt()});await Uo(a,T,{agentKeyOrName:y,errorText:v,httpStatus:b,trigger:f,rankingSnapshot:w,vipPolicy:N,qualityBench:x,disabledModels:k,wakeAfter:h.wakeOnFailover,notify:h.notifyOnFailover})}catch(h){console.warn("[NEXUSMIND] Falha no failover em background:",h)}finally{u.delete(S)}}},c=y=>{const v=y?.detail||y||{},f=v.agentKey||v.agente||v.agentName||v.agent_pubkey;if(!f)return;const b=Number(v.httpStatus??v.status??v.statusCode),S=Number.isFinite(b)&&b>=100&&b<=599?b:void 0;s(String(f),String(v.error||v.reason||"orgfy.failover.requested"),"orgfy_event",S)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.on=="function"&&y.on("orgfy.failover.requested",c)}catch{}let p=null;(()=>{p&&clearInterval(p);const y=Mn(),v=Math.max(5,y.pollIntervalSec||12)*1e3;p=setInterval(()=>{if(!Mn().enabled)return;const f=ed(a);for(const b of f)l.has(b.signature)||(l.add(b.signature),s(b.agentKey,b.errorText,"watchdog"))},v),typeof p?.unref=="function"&&p.unref()})(),typeof a?.on=="function"&&a.on("dispose",()=>{p&&(clearInterval(p),p=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.off=="function"&&y.off("orgfy.failover.requested",c)}catch{}});const m=async(y,v,f=1e4)=>{var b;if(!((b=a?.host)!=null&&b.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const S=performance.now(),h=await a.host.request({url:y,method:"GET",headers:{Authorization:`Bearer ${v}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:f}),N=Math.round(performance.now()-S);let x=null;try{x=h.body?JSON.parse(h.body):null}catch{x=null}return{status:h.status,body:h.body,json:x,latencyMs:N}},d=async(y=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Ut(a).getAccessToken({force:y})},g=async()=>{const y=Ut(a);let v=await d(!1);if(!v)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:y.getState().expired?ma:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const f=async S=>{var h,N,x;const M=performance.now(),k=$t(S)?await Ft(a,{getToken:()=>S,sessionManager:y,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await ca(a,{getToken:()=>S,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),A=Math.round(performance.now()-M);if(k.status==="live"&&k.data){const T=k.data,w=typeof T.balance=="number"?T.balance:null;return{status:w!==null?"active":"partial",source:k.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:A,balanceUsd:w,currency:"USD",accountHolder:T.username||T.email||null,role:T.role||null}}return{status:((h=k.error)==null?void 0:h.http_status)===401?"unauthorized":"error",httpStatus:((N=k.error)==null?void 0:N.http_status)??null,error:((x=k.error)==null?void 0:x.message)||"Erro ao consultar perfil"}};let b=await f(v);if(!$t(v)&&(!b||b.httpStatus===401)){const S=await d(!0);S&&S!==v&&(v=S,b=await f(v))}return b&&(b.status==="active"||b.status==="partial")?b:{status:"unavailable",source:"live_api_error",httpStatus:b?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:b?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((t=a.decisions)!=null&&t.registerProvider)try{const y=a.decisions.registerProvider(bs(a,It()));a.on&&typeof y=="function"&&a.on("dispose",()=>{try{y()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",y)}if((e=a.agents)!=null&&e.addInstructions)try{a.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",y)}if((o=a.agents)!=null&&o.addTool)try{a.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(y,v,f)=>{const b=f?.group||"all",S=It(),h=Object.entries(S).filter(([w,E])=>b==="all"||w===b||E.platformKey===b),N={},x=new Map;await Promise.all(h.map(async([w,E])=>{var D,z,I,F;const _=performance.now(),U=E.defaultKey||await _a(a,E.id||w);if(!U){N[w]={status:"disabled",reason:E.disabledReason||"Sem chave ativa configurada"};return}try{const q=await m(`${dt}/models`,U,1e4);if(q.status<200||q.status>=300){const C=((z=(D=q.json)==null?void 0:D.error)==null?void 0:z.message)||((I=q.json)==null?void 0:I.message)||`HTTP ${q.status}`;N[w]={status:"error",httpStatus:q.status,error:C,latencyMs:q.latencyMs};return}const X=Array.isArray((F=q.json)==null?void 0:F.data)?q.json.data:[];N[w]={status:"operational",httpStatus:q.status,latencyMs:q.latencyMs,totalModels:X.length};for(const C of X){const L=C?.id;if(!L)continue;const J=x.get(L);J?(J.groups.includes(w)||J.groups.push(w),J.latencyMs=Math.min(J.latencyMs,q.latencyMs)):x.set(L,{id:L,displayName:C.display_name||L,group:w,groups:[w],platform:E.platformKey,baseUrl:dt,status:"active",latencyMs:q.latencyMs,createdAt:C.created_at??C.created??null})}}catch(q){const X=Math.round(performance.now()-_);N[w]={status:"error",httpStatus:null,error:q?.message||String(q),latencyMs:X}}}));const M=Array.from(x.values()).sort((w,E)=>w.id.localeCompare(E.id)),k=Object.values(N),A=k.some(w=>w.status==="error"),T=k.length===0||k.every(w=>w.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:T?"error":A?"degraded":"operational",filter:b,totalGroups:h.length,groups:N,totalModels:M.length,models:M},null,2)}}),a.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(y,v)=>{const f=It(),b={};let S=0,h=0;const[,N]=await Promise.all([Promise.all(Object.entries(f).map(async([A,T])=>{var w,E,D,z;const I=performance.now(),F=T.defaultKey||await _a(a,T.id||A);if(!F){b[A]={groupName:T.groupName,platform:T.platformKey,status:"disabled",reason:T.disabledReason||"Sem chave ativa configurada"};return}try{const _=await m(`${dt}/models`,F,1e4);if(_.status>=200&&_.status<300){const U=Array.isArray((w=_.json)==null?void 0:w.data)?_.json.data.length:0;b[A]={groupName:T.groupName,platform:T.platformKey,status:"operational",httpStatus:_.status,latencyMs:_.latencyMs,activeModels:U,defaultModel:T.defaultModel},S+=_.latencyMs,h++}else{const U=((D=(E=_.json)==null?void 0:E.error)==null?void 0:D.message)||((z=_.json)==null?void 0:z.message)||`HTTP ${_.status}`;b[A]={groupName:T.groupName,platform:T.platformKey,status:"error",httpStatus:_.status,error:U,latencyMs:_.latencyMs}}}catch(_){const U=Math.round(performance.now()-I);b[A]={groupName:T.groupName,platform:T.platformKey,status:"offline",httpStatus:null,error:_?.message||String(_),latencyMs:U}}})),g()]),x=h>0,M=h>0?Math.round(S/h):null,k=h===Object.keys(f).length?"operational":h>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:x,status:k,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:M,activeGroupsCount:`${h}/${Object.keys(f).length}`,groups:b,syncedWithHarness:!0,quota:N},null,2)}}),a.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(y,v,f)=>{const b=await xo(a,It(),{tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free),avoid_free:f?.avoid_free!==!1,max_probes:typeof f?.max_probes=="number"?f.max_probes:void 0});return JSON.stringify(b,null,2)}}),a.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(y,v,f)=>{const b=await vs(a,It(),{agente:String(f?.agente||""),tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free)});return JSON.stringify(b,null,2)}}),a.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(y,v,f)=>{const b=f?.tier||"geral",S=f?.avoid_free!==!1,h=Math.max(1,Math.min(50,Number(f?.limit||15))),N=await ya(a),x={},M=It();if(f!=null&&f.live_probe){const w=await xo(a,M,{tier:b==="geral"?"tier2_balanced":b,avoid_free:S,max_probes:6});for(const E of w.ranking)x[E.model]={status:E.online?"ok":"error",latency:E.latencyMs??void 0,errorMsg:E.error}}let k=[];try{const w=localStorage.getItem("nexusmind_cached_models");w&&(k=JSON.parse(w))}catch{}const A=Oa(),T=ba({catalogModels:k,groups:M,usageByModel:N.byModel,usageSampleSize:N.sampleSize,liveProbes:x,tier:b,avoidFree:A.forceFree?!1:S,policy:A});return await ni(a,T),JSON.stringify({...T,models:T.models.slice(0,h)},null,2)}}),a.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(y,v,f)=>{const b=await ya(a);let S=[];try{const A=localStorage.getItem("nexusmind_cached_models");A&&(S=JSON.parse(A))}catch{}const h=da(),N=Wa(),x=It(),M=ba({catalogModels:S,groups:x,usageByModel:b.byModel,usageSampleSize:b.sampleSize,tier:"geral",policy:Oa(),vipPolicy:h,qualityBench:N,quarantines:Qt()}),k=await Uo(a,x,{agentKeyOrName:String(f?.agente||""),errorText:f!=null&&f.erro?String(f.erro):void 0,trigger:"tool",rankingSnapshot:M,vipPolicy:h,qualityBench:N,wakeAfter:f?.wake!==!1,notify:!0});return JSON.stringify(k,null,2)}}),a.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(y,v,f)=>{const b=It(),S=Object.values(b),h=b.nexusmind_openai||S[0]||Wo.nexusmind_openai,N=(Array.isArray(f?.modelos)&&f.modelos.length>0?f.modelos.map(String):S.filter(M=>M.enabled!==!1).map(M=>M.defaultModel)).slice(0,8).map(M=>({model:M,group:b[Zt(M)[0]]||h})),x=await So(a,N);return JSON.stringify({tested:N.length,results:x},null,2)}}),a.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(y,v,f)=>{let b=da();return f?.action==="set_model_mode"&&f!=null&&f.model&&f!=null&&f.mode?(b=Yo(b,String(f.model),f.mode),await bo(a,b)):f?.action==="toggle_vip_agent"&&f!=null&&f.agent&&(b=Zo(b,String(f.agent)),await bo(a,b)),JSON.stringify(b,null,2)}}),a.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(y,v,f)=>{const b=String(f?.action||"status");if(b==="reset_circuits")return JSON.stringify(await es(a),null,2);if(b==="metrics")return JSON.stringify(await yo(a),null,2);const[S,h]=await Promise.all([Ho(a),yo(a)]);return JSON.stringify({health:S,metrics:h},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",y)}}export{ro as ALL_USAGE_TREND_METRICS,Cu as ANTHROPIC_ONLY_CLAUDE,Mu as ANTIGRAVITY_ONLY_CLAUDE,Vt as BRAND_DISPLAY_NAMES,Wo as CANONICAL_GROUPS,nl as CATALOG_POLL_INTERVAL_MS,cu as CATALOG_SCHEMA_VERSION,ol as CATALOG_STALE_MS,ml as CHANNEL_MONITOR_CACHE_PREFIX,pl as CHANNEL_MONITOR_DEFAULT_BASE_URL,gl as CHANNEL_MONITOR_RANGES,tn as DECISION_CONTEXT_MAX_CHARS,Ps as DEFAULT_ACCOUNT_LABEL,Fn as DEFAULT_MODELS_FILTER_STATE,ki as DEFAULT_PAGE_SIZE,Es as DEFAULT_TOKEN_LIFETIME_SEC,nd as DEFAULT_WORKSPACE_SECTION,bd as FILTER_BAR_CSS,md as FILTER_SEARCH_DEBOUNCE_MS,vt as GATEWAY_ANTHROPIC_BASE_URL,Va as GATEWAY_GEMINI_NATIVE_BASE_URL,dt as GATEWAY_OPENAI_BASE_URL,Ki as GOOSE_MAX_MODELS_PER_GROUP,bm as GOOSE_SECRETS_MERGE_PY,li as HOST_UI_AUDIT,kn as ICON_ACTION_CSS,pr as LOCAL_ROUTER_BASE_URL,ji as LOCAL_ROUTER_DEFAULT_BASE_URL,Ln as LOCAL_ROUTER_PROVIDER_ID,vc as MCP_EMPTY_HEALTH_MESSAGE,At as MCP_SESSION_EXPIRED_MESSAGE,$a as MISSING_LOCAL_SECRET_WARNING,Fd as MODELS_FILTERS_STORAGE_KEY,Ed as MODELS_METRICS_CACHE_TTL_MS,Ud as MODELS_SORT_OPTIONS,Ai as MODELS_TAB_BULK_ACTIONS,Yd as MODELS_TAB_CSS,Fr as MODEL_CATALOG_STORAGE_KEY,on as NEXUSMIND_API_BASE_URL,Wi as NEXUSMIND_AUTH_JSON_PATHS,sr as NEXUSMIND_CACHE_PREFIX,qs as NEXUSMIND_MCP_API_URL,rc as NEXUSMIND_MCP_ENDPOINT,An as NEXUSMIND_RECHARGE_URL,Li as NEXUSMIND_THEME_CSS,$s as OAUTH_TOKEN_URL,ri as OFFICIAL_ARTWORK,wm as OFFICIAL_ENDPOINTS,Xt as OVERVIEW_SEMANTIC_COLORS,Td as OVERVIEW_TAB_CSS,gd as PAGE_SIZE_OPTIONS,Ys as PERSIST_GROUP_SECRETS_PY,Er as PI_RESTART_NOTICE,Tr as PLATFORM_PRESENTATION_MAP,Fs as PROACTIVE_REFRESH_MARGIN_SEC,Xs as REVEAL_UNSUPPORTED_UI_WARNING,ql as ROUTING_RANKING_CSS,$n as ROUTING_SUBSECTIONS,Ko as SEMANTIC_HEX_ALLOWLIST,ma as SESSION_EXPIRED_MESSAGE,hr as SESSION_FILE_PATHS,Ka as SESSION_ID_PREFIX,pa as UNATTRIBUTED_AGENT,Ti as USAGE_PERIOD_OPTIONS,rs as VIP_TIER_GROUP_MAP,mu as VIRTUAL_TIER_SPECS,To as accountGroupsToMap,Zr as aggregateMoneyDistribution,wo as aggregateUsageByAgent,Ks as aggregateUsageLogsByApiKey,Rs as aggregateUsageLogsByGroup,Bs as aggregateUsageLogsByModel,_m as apply,vs as applyBestModelToAgent,rr as applyQuickVipPreset,ds as applyVipLaddersToControlPlane,Qs as buildAccountGroupsFromApi,Bi as buildAuthEnvVars,oi as buildCanonicalModelKey,kl as buildChannelModelMatrixGrid,Za as buildChannelMonitorQuery,gn as buildDailyUsageCacheKey,Hs as buildDynamicSyncProviders,ym as buildGooseProviderConfigs,dl as buildGooseProvidersPayload,Cl as buildGroupHealthRows,ba as buildModelRankingSnapshot,_u as buildPiCatalog,jr as buildPiCatalogJson,xu as buildRealPiCatalogModel,wu as buildRouterCatalogProvider,hu as buildThinkingLevelMapFromMetadata,rd as buildV3ShellTabs,ku as buildVirtualTierEntries,vd as buildVisiblePageNumbers,xn as canonicalizeModelId,Io as catalogGroupsToAccountGroups,Ta as classifyGatewayError,Gd as classifyModelCostBucket,gu as classifyModelType,tm as clearModelsMetricsCache,Xr as computeAverageDailySpend,Yr as computeBalanceRunway,sl as computeCatalogDiff,qr as computeCatalogHash,Fi as computeCostBarValue,fd as computePagination,ko as computePercentile,qn as computePeriodDelta,Pa as computeTodayDeltaVsAverage,Hd as countActiveCatalogModels,Ci as countActiveSecondaryFacets,Pn as countAgentsByModelFromSnapshot,Cn as countBuzzAgentsFromSnapshot,kr as createAccountSessionManager,$r as createAndPersistGroupKey,_d as createAutopilotFailoverTabComponent,ul as createDefaultTargetWriter,pd as createDevShowcaseTabComponent,dr as createInitialResourceState,Sd as createLocalRouterTabComponent,cl as createModelCatalogService,Ll as createModelRankingTabComponent,Zd as createModelsTabComponent,Wl as createNexusMindAgentsTabComponent,ca as createNexusMindApiClient,bs as createNexusMindDecisionProvider,Ft as createNexusMindMcpClient,$d as createOverviewTabComponent,Cd as createQualityTabComponent,Ad as createRoutingTabComponent,xi as createTrendAreaChartComponent,ud as createTrendMultiplesChartComponent,uu as createUsageTabComponent,td as deriveGatewayHealth,Ao as deriveProviderIdForGroup,to as detectHostBrandIcons,vn as diffNewLocalSecrets,Nr as enumerateDateRange,Uo as executeAgentFailover,No as extractAccountIdentity,el as extractActiveGroupSecrets,ur as extractAgentFromSessionId,_o as extractHttpStatusFromText,su as extractModelStats,it as extractNormalizedModelSlug,iu as extractTrendPoints,ls as extractVipLaddersFromControlPlane,Wr as fetchChannelMonitorBundle,fl as fetchChannelMonitorDimensions,yl as fetchChannelMonitorErrors,hl as fetchChannelMonitorMatrix,Kr as fetchChannelMonitorModels,vl as fetchChannelMonitorSnapshot,qi as fetchUsageAboveFold,Oi as fetchUsageAboveFoldViaMcp,Ui as fetchUsageBelowFold,Di as fetchUsageBelowFoldViaMcp,lm as fetchUsageTabBundle,dm as fetchUsageTabBundleViaMcp,Gr as formatAvailabilityPct,Ea as formatBlockErrorMessage,ll as formatCatalogDiffBanner,yn as formatCompactTokensPtBr,Fa as formatCurrencyPtBr,rn as formatDataAge,Qr as formatDayMonthLongPtBr,tr as formatDiscoveryTlsError,Vr as formatErrorRatePct,gi as formatFailoverErrorDisplay,Kd as formatHiddenDisabledNotice,ia as formatIntegerPtBr,yt as formatLatencyMs,bn as formatLatencyPtBr,xl as formatMatrixChannelLabel,Bd as formatModelCostPerMillionPtBr,Rd as formatModelLatencyP50PtBr,jd as formatModelSpend30dPtBr,Ld as formatModelUsageSubtext,Fo as formatPercentPtBr,Zn as formatQuarantineRemaining,kc as formatRateMultiplier,hn as formatRelativeAge,lr as formatResourceStatusLabel,mr as formatTelemetryErrorCause,Ws as formatTruncationNotice,kt as formatUsageCostUsd,lo as formatUsageCountPtBr,au as formatUsageDateTimeShort,$i as formatUsageDurationMs,wt as formatUsageErrorTag,Yt as formatUsageNumber,Bo as formatUsagePeriodLabelPtBr,so as formatUsagePluralWord,Pt as formatUsageTokens,hi as formatUsdPtBr,Ut as getAccountSessionManager,Nu as getActiveAccountGroups,Or as getActiveCatalogSnapshot,It as getActiveGroupsMap,Fl as getCachedOfficialBrandSvg,Ri as getGroupCatalog,Ra as getModelAccessMode,Zt as getModelGroups,Mi as getModelsMetricsCacheEntry,Qa as getOfflineFallbackGroups,Ia as getPlatformPresentation,Gt as getTodayDateKey,nu as groupUsageErrorsByStatus,ra as groupsWithModels,Od as hasActiveModelsFilters,Vi as hydrateCanonicalGroupKeys,Tt as inferCanonicalGroupForModel,xm as inject,jn as isChatCatalogModel,cd as isDevShowcaseEnabled,Zs as isKeyRevokedOrInactiveError,ln as isLocalRouterTierModel,nn as isMcpToken,_r as isMcpToolNotFoundError,za as isMcpUnauthorizedError,na as isUsableApiKeySecret,Ns as isUsageLogError,ua as isVipAgent,Ir as loadAccountGroups,Bl as loadAgentUsage30dFromMcp,ya as loadGatewayUsageByModel,Vs as loadLocalGroupHealth,Ml as loadOverviewData,ga as loadPersistedAccountToken,hd as loadPersistedFilters,Qt as loadQuarantines,ps as loadVipLaddersFromControlPlane,da as loadVipPolicy,uo as mapResourceStateToDataAge,ru as mergeApiKeysWithUsage,bl as mergeModelsWithQualityBench,Ya as modelsByGroup,oo as nextTrendGradientId,Lr as normalizeMcpCatalogPayload,Us as normalizeMcpErrorMessage,Lt as normalizePlatformKey,Hr as normalizeTrendPoints,Sr as parseMcpToolResponse,us as parseVipLadderInput,Ha as persistLocalGroupSecrets,ni as persistModelRankingSnapshot,Zl as pickFailoverCandidate,Xd as prepareModelsList,Rr as priceOf,Au as quarantineFailedModelsFromTests,Xl as quarantineModel,Zi as quarantineRouterModels,ha as rateToPercent,Sa as readAllLocalGroupKeys,Ls as readCachedDailyUsageCurve,_l as readCachedOverviewSnapshot,Pi as readCachedUsageTabBundle,br as readPrivateSessionFile,vi as releaseQuarantine,er as releaseRouterQuarantine,od as renderAppShell,ld as renderAreaChart,Tn as renderBarList,st as renderBrandIcon,si as renderDataAge,Et as renderEmptyState,xd as renderFilterBar,ad as renderGatewayHealthPill,mt as renderIconAction,ii as renderIconActionGroup,zn as renderKpiTile,ao as renderMetricChip,kd as renderPaginationBar,Md as renderRoutingSubnav,xa as renderSkeleton,sd as renderSparkline,id as renderStatusBorder,Ds as resetAccountSessionManager,yr as resolveAccountDisplayLabel,Nd as resolveAggregateStatus,Da as resolveBrandFromModelOrPlatform,_a as resolveGroupKey,_n as resolveHostUI,tu as resolveLocalTimezone,vu as resolveModelApiOverride,Wd as resolveModelCostPerMillionUsd,Vd as resolveModelQualityInfo,Jd as resolveModelRowStatus,fu as resolvePiApiAndBaseUrl,Ii as resolvePreviousUsagePeriodRange,Ts as resolveQualityProbeEndpoint,On as resolveShortGroupLabel,io as resolveUsagePeriodRange,So as runBatchQualityBench,vr as runModelQualityProbe,as as runRouterDiscoveryEval,fn as runWithConcurrencyLimit,nt as sanitizeDisplayModelName,Pd as sanitizeModelsFilterState,yd as savePersistedFilters,ms as saveVipLadderToControlPlane,bo as saveVipPolicy,ed as scanLiveAgentErrors,an as scoreModelForTier,Mr as seedCachedDailyUsageCurve,xo as selectBestModelByTier,Su as selectTopGooseModelsByGroup,Gi as setActiveAccountGroups,zo as setActiveCatalogSnapshot,Yo as setModelAccessMode,qd as setModelsMetricsCacheEntry,$t as shouldUseMcp,gs as sliceDecisionContext,zr as slugifyGroupSegment,al as syncAccountGroupKeysViaMcp,zi as toggleUsageTrendMetric,Zo as toggleVipAgent,xs as unwrapApiEnvelope,ei as wrapHostContextForChannelMonitor,Jr as writeCachedOverviewSnapshot,dn as writePrivateSessionData};
