const Lu="127.0.0.1",Du=`http://${Lu}:4199`,Pu="~/.buzz/.scratch/router-telemetry.jsonl";function Mt(a){if(!a)return null;try{return JSON.parse(a)}catch{return null}}async function vt(a,t){var e;if(!((e=a?.host)!=null&&e.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(t)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await a.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function Vo(a){try{const{stdout:t}=await vt(a,["--health-json"]),e=Mt(t),o=e?.body;return e!=null&&e.ok&&e?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},quarantined_models:o.quarantined_models||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},quarantined_models:{},tierFallbackGroups:{},error:e?.error||"Roteador local offline na porta 4199"}}catch(t){return{online:!1,open_circuits:{},open_provider_circuits:{},quarantined_models:{},tierFallbackGroups:{},error:t?.message||"Roteador local offline na porta 4199"}}}async function fo(a){var t;try{const{stdout:e}=await vt(a,["--metrics-json"]),o=Mt(e),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},quarantined_models:n.quarantined_models||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const e of[Pu,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await a.host.readFile(e);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(u=>u.trim().length>0).slice(-300),r=[];for(const u of n){const g=Mt(u);g&&r.push(g)}const i=r.filter(u=>Number(u.status)===200).length,s=r.filter(u=>Number(u.status)===200&&Number(u.hop)>0).length,d=r.map(u=>Number(u.latency_ms||0)).filter(u=>u>0).sort((u,g)=>u-g),l=d.length>0?d[Math.floor(d.length/2)]:0,c={},m={},p={};for(const u of r){const g=String(u.requested_model||"unknown");if(c[g]=(c[g]||0)+1,u.actual_model){const y=`${u.actual_model} (${u.provider||"nexusmind"})`;m[y]=(m[y]||0)+1}for(const y of u.failed_attempts||[]){const v=`${y.model} HTTP ${y.status}`;p[v]=(p[v]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:s,p50_latency_ms:l,by_tier:c,by_model:m,absorbed_errors:p,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}function Qn(a){const t=Math.max(0,Math.round(Number(a)||0));if(t<60)return`${t}s`;const e=Math.floor(t/60),o=t%60;if(e<60)return o>0?`${e}m ${o}s`:`${e}m`;const n=Math.floor(e/60),r=e%60;return r>0?`${n}h ${r}m`:`${n}h`}async function Hi(a,t,e="manual_error_quarantine"){if(!Array.isArray(t)||t.length===0)return{ok:!1,count:0,message:"Nenhum modelo informado para quarentena."};try{const o=JSON.stringify({models:t,reason:e}),{stdout:n}=await vt(a,["--quarantine-models",o]),r=Mt(n),i=r?.body;if(r!=null&&r.ok&&r?.status===200&&i!=null&&i.ok){const s=Number(i.count??(Array.isArray(i.quarantined)?i.quarantined.length:t.length));return{ok:!0,count:s,quarantined_models:i.quarantined_models||{},offlineFallback:!!r.offline_fallback,message:`${s} modelo(s) colocado(s) em quarentena tempor\xE1ria (reavalia\xE7\xE3o autom\xE1tica a cada 5 min).`}}return{ok:!1,count:0,message:r?.error||"Falha ao colocar modelos em quarentena."}}catch(o){return{ok:!1,count:0,message:o?.message||"Roteador local n\xE3o respondeu."}}}async function Xn(a,t){const e=String(t||"").trim();if(!e)return{ok:!1,released:!1,message:"Modelo n\xE3o informado."};try{const{stdout:o}=await vt(a,["--release-quarantine",e]),n=Mt(o),r=n?.body;return n!=null&&n.ok&&n?.status===200&&r!=null&&r.ok?{ok:!0,released:!!r.released,quarantined_models:r.quarantined_models||{},message:`Modelo ${e} liberado da quarentena.`}:{ok:!1,released:!1,message:n?.error||`Falha ao soltar ${e} da quarentena.`}}catch(o){return{ok:!1,released:!1,message:o?.message||"Roteador local n\xE3o respondeu."}}}async function Qi(a){try{const{stdout:t}=await vt(a,["--reset-circuits"]),e=Mt(t),o=e?.body;return e!=null&&e.ok&&e?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:e?.error||"Falha ao limpar circuitos."}}catch(t){return{ok:!1,message:t?.message||"Roteador local n\xE3o respondeu."}}}async function Uu(a){try{const{code:t}=await vt(a,["--start-daemon"]);if(t!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${t}).`};await new Promise(o=>setTimeout(o,900));const e=await Vo(a);return e.online?{ok:!0,message:`Roteador Local v${e.version||"2.0"} ativo na porta 4199 (PID ${e.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(t){return{ok:!1,message:`Erro ao iniciar roteador: ${t?.message||String(t)}`}}}async function qu(a){try{const{code:t}=await vt(a,["--stop-daemon"]);return t===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao parar roteador: ${t?.message||String(t)}`}}}async function Xi(a){try{const{code:t,stdout:e}=await vt(a,["--register-provider"]);return t===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${t}): ${e.slice(0,140)}`}}catch(t){return{ok:!1,message:`Erro ao registrar provedor: ${t?.message||String(t)}`}}}async function Ru(a,t={}){try{const e=["--discover-and-eval","--max-models",String(t.maxModels??80)];t.force&&e.push("--force");const{code:o,stdout:n}=await vt(a,e),r=Mt(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${e?.message||String(e)}`}}}async function Bu(a){try{const{code:t,stdout:e}=await vt(a,["--install-launchagent"]),o=Mt(e);return t===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${t?.message||String(t)}`}}}async function Ji(a,t){const e=Date.now();try{const{stdout:o}=await vt(a,["--probe-tier",t]),n=Mt(o),r=n?.headers||{};return{tier:t,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-e),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:t,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-e,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function ju(a,t){const e=Date.now(),{stdout:o}=await vt(a,["--probe-quality-tier",t]),n=Mt(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-e,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-e),error:n.error?String(n.error):void 0}}async function Yi(a,t,e){try{const{code:o,stdout:n}=await vt(a,["--set-tier-ladder",t,JSON.stringify(e)]),r=Mt(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${t} (${e.length} modelo${e.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function Ku(a,t){try{const{code:e,stdout:o}=await vt(a,["--clear-tier-ladder",t]),n=Mt(o);return e===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${t} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao restaurar tier: ${e?.message||String(e)}`}}}async function Wu(a,t,e){try{const{code:o,stdout:n}=await vt(a,["--qualify-model",t,e]),r=Mt(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||t),provider:String(r.provider||e),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:t,provider:e,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:t,provider:e,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const Zi={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},es=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],ts="nexusmind_vip_policy_v1",Gu="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",Jn=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],Ho=["OrgFy Iris","OrgFy Bento","Conselho *"],Yn=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],Zn={version:1,vipModels:[...Jn],blockedModels:[],vipAgentPatterns:[...Ho],vipFallbackChain:[...Yn],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function At(a){return String(a||"").trim().toLowerCase()}function ct(a){const t=new Set,e=[];for(const o of a){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();t.has(r)||(t.add(r),e.push(n))}return e}function Vu(a,t){const e=At(a);return e?t==="nexusmind_anthropic"?!0:e==="gpt-6.1-terra"||e.startsWith("claude-opus")||e.startsWith("claude-sonnet-5")||e==="claude-sonnet-4-6"||e.startsWith("gpt-6")||e.startsWith("gpt-5"):!1}function ca(){var a,t,e,o;try{const n=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,ts);if(!n){const i=[];try{const s=(o=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:o.call(e,"nexusmind_routing_policy");if(s){const d=JSON.parse(s);Array.isArray(d?.autoAssignBlocked)&&i.push(...d.autoAssignBlocked.map(String))}}catch{}return{...Zn,blockedModels:ct(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?ct(r.vipModels):[...Jn],blockedModels:Array.isArray(r?.blockedModels)?ct(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?ct([...r.vipAgentPatterns,"OrgFy Bento"]):[...Ho],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?ct(r.vipFallbackChain):[...Yn],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?ct(r.explicitAutoOverrides):[]}}catch{return{...Zn}}}async function vo(a,t,e){var o,n,r,i;const s={version:1,vipModels:ct(t.vipModels||[]),blockedModels:ct(t.blockedModels||[]),vipAgentPatterns:ct(t.vipAgentPatterns||Ho),vipFallbackChain:ct(t.vipFallbackChain||Yn),autoProtectAnthropic:t.autoProtectAnthropic!==!1,explicitAutoOverrides:ct(t.explicitAutoOverrides||[])};let d=Array.isArray(e)?ct(e):[];if(!Array.isArray(e))try{const u=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(u){const g=JSON.parse(u);Array.isArray(g)&&(d=ct(g.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,ts,JSON.stringify(s))}catch{}const l={updatedAt:new Date().toISOString(),vipModels:s.vipModels,blockedModels:ct([...s.blockedModels,...d]),disabledModels:d,vipPolicy:s},c=JSON.stringify(l,null,2)+`
`,m=a?.host;let p=!1;if(typeof m?.writeFile=="function")try{await m.writeFile(Gu,c),p=!0}catch{}if(!p&&typeof m?.spawn=="function")try{const u=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await m.spawn("python",{args:[u]})).exited}catch{}}function pa(a,t=Zn){const e=At(a);if(!e)return!1;for(const o of t.vipAgentPatterns||Ho){const n=At(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(e.startsWith(r)||e.includes(r)))return!0}else if(e===n||e.includes(n))return!0}}return!1}function Ra(a,t,e,o){const n=At(a);return!n||(o||[]).some(r=>At(r)===n)||(e.blockedModels||[]).some(r=>At(r)===n)?"blocked":(e.explicitAutoOverrides||[]).some(r=>At(r)===n)?"auto":(e.vipModels||[]).some(r=>At(r)===n)||e.autoProtectAnthropic&&t==="nexusmind_anthropic"?"vip":"auto"}function Qo(a,t,e){const o=At(t),n=d=>(d||[]).filter(l=>At(l)!==o),r=n(a.vipModels),i=n(a.blockedModels),s=n(a.explicitAutoOverrides);return e==="vip"?r.push(t):e==="blocked"?i.push(t):s.push(t),{...a,vipModels:ct(r),blockedModels:ct(i),explicitAutoOverrides:ct(s)}}function er(a,t){let e={...a,autoProtectAnthropic:!0,vipModels:ct([...a.vipModels,...Jn])};for(const o of t||[])Vu(o.id,o.primaryGroup)&&(e=Qo(e,o.id,"vip"));return e}function Xo(a,t){const e=String(t||"").trim();if(!e)return a;const o=At(e);return(a.vipAgentPatterns||[]).some(n=>At(n)===o)?{...a,vipAgentPatterns:a.vipAgentPatterns.filter(n=>At(n)!==o)}:{...a,vipAgentPatterns:ct([...a.vipAgentPatterns,e])}}function Jo(a){if(!Array.isArray(a))return[];const t=new Set,e=[];for(const o of a){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;t.has(i)||(t.add(i),e.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return e}function as(a){const t=(a&&typeof a=="object"?a.tierFallbackGroups:null)||{};return{"tier/vip-iris":Jo(t["group/vip-iris"]),"tier/diretoria":Jo(t["group/vip-leadership"]),manualTierGroups:Array.isArray(a?.manualTierGroups)?a.manualTierGroups.map(String):[],updatedAt:typeof a?.updatedAt=="string"?a.updatedAt:void 0}}function os(a,t,e){const o=a&&typeof a=="object"?{...a}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Jo(e).map(s=>({...s,manual:!0}));n[t]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(t),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function ns(a,t){const e=String(a||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of e){let i=r,s="";const d=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(d)i=d[1].trim(),s=d[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,m]=r.split("@",2);i=c.trim(),s=m.trim()}if(!i)continue;s||(s=String(t(i)||"nexusmind_openai").trim()),s.startsWith("nexusmind_")||(s=`nexusmind_${s}`);const l=i.toLowerCase();o.has(l)||(o.add(l),n.push({model:i,provider:s,manual:!0}))}return n}async function rs(a){const t=a?.host;if(typeof t?.readFile=="function")for(const e of es)try{const o=await t.readFile(e);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof t?.spawn=="function")try{const e=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await t.spawn("python",{args:[e],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function is(a){const t=await rs(a);return t?as(t):null}async function ss(a,t,e){const o=Zi[t],n=Jo(e).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${t}.`,groupKey:o};const r=a?.host;if(typeof r?.spawn=="function"){const i=await Yi(a,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await rs(a)||{},s=os(i,o,n);return await r.writeFile(es[1],JSON.stringify(s,null,2)+`
`),{ok:!0,message:`Escada ${t} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const Yo=48e3;function ls(a,t=Yo){const e=String(a??""),o=Math.max(256,Math.floor(Number(t)||Yo));if(e.length<=o)return e;const n=p=>`

[... ${p} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(e.length),i=Math.max(64,o-r.length),s=Math.floor(i*.4),d=i-s,l=Math.max(0,e.length-s-d),c=n(l),m=e.slice(0,s)+c+e.slice(e.length-d);return m.length<=o?m:m.slice(0,o)}function Wt(a){const t=String(a||"").trim().toLowerCase();return t.includes(":free")||t.includes("-free")||t.includes("/free")||t.endsWith("free")||t.startsWith("pol/")||t.startsWith("pollinations/")}function gt(a){const t=String(a||"").trim().toLowerCase();return t?t==="haiku"||t==="flash"||t==="nex-n2-pro"||t==="grok-4.5"||t==="grok-4.5-latest"||t.startsWith("pol/")||t.startsWith("pollinations/")||t.includes("pol/community/")||t.includes("pollinations/community/")||t.includes("gemini-3.8-flash-medium")||t.includes("gemini-4-hydrogen-medium")||t.includes("mistral-large-4-1t-a52b")||t.includes("gemini-3-pro-low")||t.includes("gemini-3-pro-high")||t.includes("claude-sonnet-5-5")||t.includes("claude-opus-5-5")||t.includes("minimax-m3.1-flash")||t.startsWith("auto/")||t.includes("tab_flash")||t.includes("tab_jump")||t.includes("autocomplete")||t.includes("fim-")||t.includes("embedding")||t.includes("rerank")||t.includes("whisper")||t.includes("tts")||t.includes("imagen")||t.includes("-image")||t.includes("dall-e")||t.includes("moderation")||t.includes("safety-guard")||t.endsWith(":batch"):!0}function Zo(a,t){const e=String(a||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(e)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(e)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(e)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(e)&&(o=58),t==="decision"||t==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(e)?n=95:/(sonnet|mistral-large)/.test(e)?n=70:/(opus|thinking|r1)/.test(e)&&(n=35):t==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(e)?n=95:/(pro|opus|flash)/.test(e)&&(n=75):t==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(e)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(e)?n=82:/(nano|tiny|mini|lite)/.test(e)&&(n=25):t==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(e)?n=98:/(sonnet|pro|grok-4)/.test(e)&&(n=75)),{capability:o,tierMatch:n}}function Hu(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,"nexusmind_disabled_models");if(!e)return new Set;const o=JSON.parse(e);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function ds(a,t,e){const o=a?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=e.platformKey==="anthropic"||e.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":e.defaultKey,Authorization:`Bearer ${e.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${e.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},s=Date.now();try{const d=n?{model:t,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:t,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},l=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(d),timeoutMs:9e3}),c=Date.now()-s;return l?.status>=200&&l?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${l?.status??"err"}`}}catch(d){return{online:!1,latencyMs:Date.now()-s,error:String(d?.message||d).slice(0,100)}}}async function ho(a,t,e={}){var o,n;const r=e.tier||"tier2_balanced";let i={};try{const h=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");h&&(i=JSON.parse(h)||{})}catch{}const s=!!e.is_vip,d=s?!1:e.prefer_free!==void 0?!!e.prefer_free:!!i.forceFree,l=s?!0:e.avoid_free!==!1&&!d,c=Math.max(1,Math.min(8,Number(e.max_probes||5))),m=Hu(),p=new Set((i.autoAssignBlocked||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean)),u=new Set([...(e.exclude_models||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean),...p]),g=a?.host,y=new Map;if(typeof g?.request=="function"&&await Promise.all(Object.values(t).filter(h=>!!h.defaultKey).map(async h=>{try{const N=await g.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${h.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(N?.status>=200&&N?.status<300&&N!=null&&N.body){const b=JSON.parse(N.body);for(const w of Array.isArray(b?.data)?b.data:[]){const _=String(w?.id||"").trim();!_||gt(_)||m.has(_)||u.has(_.toLowerCase())||y.has(_)||y.set(_,{id:_,group:h})}}}catch{}})),y.size===0)for(const h of Object.values(t))!m.has(h.defaultModel)&&!u.has(h.defaultModel.toLowerCase())&&y.set(h.defaultModel,{id:h.defaultModel,group:h});let v=Array.from(y.values());if(d){const h=v.filter(N=>Wt(N.id));h.length>0&&(v=h)}else if(l){const h=v.filter(N=>!Wt(N.id));h.length>0&&(v=h)}const f=v.map(h=>{const{capability:N,tierMatch:b}=Zo(h.id,r),w=b*.65+N*.35;return{...h,capability:N,tierMatch:b,preScore:w}}).sort((h,N)=>N.preScore-h.preScore).slice(0,c),x=await Promise.all(f.map(async h=>{const N=await ds(a,h.id,h.group),b=r==="decision"||r==="tier1_fast"?8:3.5,w=N.latencyMs!==null?Math.min(35,N.latencyMs/1e3*b):35,_=N.online?Number((h.preScore-w).toFixed(2)):-1;return{model:h.id,group:h.group.id,platform:h.group.platformKey,tierMatch:h.tierMatch,capabilityScore:h.capability,latencyMs:N.latencyMs,combinedScore:_,online:N.online,isFree:Wt(h.id),error:N.error}}));x.sort((h,N)=>h.online!==N.online?h.online?-1:1:N.combinedScore!==h.combinedScore?N.combinedScore-h.combinedScore:(h.latencyMs??999999)-(N.latencyMs??999999));const C=x.find(h=>h.online)||null;return{ok:!!C,tier:r,selectedModel:C?.model||null,selectedGroup:C?.group||null,selectedPlatform:C?.platform||null,selectedLatencyMs:C?.latencyMs??null,selectedScore:C?.combinedScore??null,candidatesTested:x.length,ranking:x,message:C?`Melhor modelo para '${r}': ${C.model} (${C.group}, ${C.latencyMs}ms, score ${C.combinedScore}).`:`Nenhum dos ${x.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function us(a,t,e){var o,n,r;const i=e.is_vip??pa(e.agente,ca()),s=await ho(a,t,{...e,is_vip:i});if(!s.ok||!s.selectedModel)return{...s,applied:!1,agentKey:null,previousModel:null};const d=a?.agents,l=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...l.running||[],...l.agents||[]],m=String(e.agente||"").trim().toLowerCase(),p=c.find(y=>String(y?.key||"").toLowerCase()===m||String(y?.name||"").toLowerCase()===m||String(y?.name||"").toLowerCase().includes(m));if(!p||typeof d?.save!="function")return{...s,applied:!1,agentKey:p?.key||null,previousModel:((n=p?.config)==null?void 0:n.model)||null,message:`${s.message} (Agente '${e.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const u=((r=p?.config)==null?void 0:r.model)||null,g={...p.config&&typeof p.config=="object"?p.config:{},model:s.selectedModel,provider:s.selectedGroup||"nexusmind_antigravity"};return await d.save(p.key,{config:g}),{...s,applied:!0,agentKey:p.key,previousModel:u,message:`Agente '${p.name||p.key}' atualizado de '${u||"padr\xE3o"}' para '${s.selectedModel}' (${s.selectedGroup}, ${s.selectedLatencyMs}ms).`}}const cs="nexusmind_decisions_config_v1",Qu="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function tr(a){var t,e;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,cs);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),s=i&&!gt(i)?i:o.primaryModel,d=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(m=>String(m||"").trim()).filter(m=>!!m&&!gt(m)&&m!=="gpt-6.1-terra"&&m!=="grok-4.1-fast"):[],l=d.length>0?d:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:s,fallbackModels:l,autoRankFallback:c}}catch{return o}}function Xu(a,t){var e,o;try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,cs,JSON.stringify(t))}catch{}try{const n=a?.host;typeof n?.writeFile=="function"&&n.writeFile(Qu,JSON.stringify(t,null,2))}catch{}}function ps(a,t,e){const o=String(a||"").toLowerCase(),n=Object.values(t),r=i=>n.find(s=>s.platformKey===i&&s.defaultKey)||n.find(s=>s.platformKey===i);if(o.includes("grok")){const i=t.nexusmind_grok||r("grok");if(i)return i}if(o.includes("claude")){const i=t.nexusmind_anthropic||r("anthropic");if(i)return i}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const i=t.nexusmind_antigravity||r("antigravity");if(i)return i}if(o.includes("gemini")){const i=t.nexusmind_gemini||r("gemini")||t.nexusmind_antigravity||r("antigravity");if(i)return i}return t.nexusmind_openai?t.nexusmind_openai:n.find(i=>!!i.defaultKey)||e}function Ju(a){var t,e,o,n;const r=new Set;for(const i of Object.values(a))i!=null&&i.defaultModel&&!gt(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_model_ranking");if(i){const s=JSON.parse(i);for(const d of Array.isArray(s?.models)?s.models:[])d!=null&&d.model&&!gt(d.model)&&d?.online!==!1&&!(d!=null&&d.isDisabled)&&!Wt(d.model)&&r.add(String(d.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const s=JSON.parse(i);for(const d of Array.isArray(s)?s:[])d!=null&&d.id&&!gt(d.id)&&!Wt(d.id)&&r.add(String(d.id))}}catch{}return Array.from(r)}function Yu(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,"nexusmind_model_ranking");if(!e)return[];const o=JSON.parse(e);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Wt(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function ms(a,t){const e=t.nexusmind_antigravity||Object.values(t)[0],o=e?.defaultModel||"gemini-3.8-flash-medium",n=new Set,r=()=>{for(const d of Array.from(n))try{d()}catch{}},i=a?.react,s=i!=null&&i.createElement?function(){const d=i.createElement,[l,c]=i.useState(()=>tr()),[m,p]=i.useState(()=>tr().fallbackModels.join(", ")),[u,g]=i.useState(""),[y,v]=i.useState({busy:!1,text:""}),f=i.useMemo(()=>Ju(t),[]),x=(w,_)=>{c(w),p(w.fallbackModels.join(", ")),Xu(a,w),r(),g(_)},C=()=>{const w=String(l.primaryModel||"").trim()||o,_=m.split(/[,\n]+/).map(A=>A.trim()).filter(A=>!!A&&A.toLowerCase()!==w.toLowerCase());x({primaryModel:w,fallbackModels:Array.from(new Set(_)),autoRankFallback:l.autoRankFallback},`Salvo: ${w} (+ ${_.length} fallback${_.length===1?"":"s"})`)},h=async()=>{v({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const w=await ho(a,t,{tier:"decision",max_probes:5});if(w.ok&&w.selectedModel){const _=w.ranking.filter($=>$.online&&$.model!==w.selectedModel).map($=>$.model),A=Array.from(new Set([..._,...l.fallbackModels])).filter($=>$!==w.selectedModel);x({primaryModel:w.selectedModel,fallbackModels:A.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${w.selectedModel} (${w.selectedLatencyMs}ms)`),v({busy:!1,ok:!0,text:`Online: ${w.selectedModel} (${w.selectedLatencyMs}ms)`})}else v({busy:!1,ok:!1,text:w.message})}catch(w){v({busy:!1,ok:!1,text:`Erro ao testar: ${w?.message||w}`})}},N=async()=>{const w=String(l.primaryModel||"").trim()||o,_=ps(w,t,e);v({busy:!0,text:`Pingando ${w} via ${_.id}...`});const A=await ds(a,w,_);v({busy:!1,ok:A.online,text:A.online?`OK \xB7 ${w} respondeu em ${A.latencyMs}ms (${_.id})`:`FALHA \xB7 ${w} (${A.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},b={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return d("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),d("input",{type:"text",value:l.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:w=>{g(""),c({...l,primaryModel:w.target.value})},style:b}),d("select",{value:f.includes(l.primaryModel)?l.primaryModel:"",onChange:w=>{w.target.value&&(g(""),c({...l,primaryModel:w.target.value}))},style:{...b,cursor:"pointer"}},d("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...f.map(w=>d("option",{key:w,value:w},w)))),d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),d("input",{type:"text",value:m,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:w=>{g(""),p(w.target.value)},style:b})),d("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},d("input",{type:"checkbox",checked:l.autoRankFallback,onChange:w=>{g(""),c({...l,autoRankFallback:!!w.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),d("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},d("button",{type:"button",onClick:C,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),d("button",{type:"button",onClick:N,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},y.busy?"Testando...":"Testar Modelo"),d("button",{type:"button",onClick:h,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),u&&d("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},u),y.text&&d("div",{style:{fontSize:"11px",color:y.ok===!1?"#fca5a5":y.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},y.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>e!=null&&e.defaultKey?"ready":"needs-setup",subscribe:d=>(n.add(d),()=>{n.delete(d)}),...s?{Settings:s}:{},decide:async(d,l)=>{var c;const m=a?.host;if(typeof m?.request!="function")return{outcome:"failed",reason:"unavailable"};const p=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(d.questions||{}).map(([f,x])=>{var C;return x.type==="yes_no"?`- "${f}" (yes_no): ${x.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:x.type==="choice"?`- "${f}" (choice): ${x.instructions} | opcoes: ${JSON.stringify(x.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${f}" (score): ${x.instructions} | niveis 0..${(((C=x.levels)==null?void 0:C.length)||2)-1}: ${JSON.stringify(x.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",ls(d.state,Yo)].join(`
`),u=async(f,x)=>{var C,h,N,b,w,_,A,$,S;if((C=l?.signal)!=null&&C.aborted)return{outcome:"failed",reason:"timeout"};const E=f.platformKey==="anthropic"||f.id==="nexusmind_anthropic",U=E?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",I=E?{"x-api-key":f.defaultKey,Authorization:`Bearer ${f.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${f.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},T=E?{model:x,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:p}]}:{model:x,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:p}]},F=await m.request({url:U,method:"POST",headers:I,body:JSON.stringify(T),timeoutMs:Math.min(5500,Math.max(2e3,Number(d.timeoutMs||5500)))});if(!F||F.status<200||F.status>=300||!F.body)return null;const k=JSON.parse(F.body),j=(E?String(((b=(N=(h=k?.content)==null?void 0:h.find)==null?void 0:N.call(h,ae=>ae?.type==="text"))==null?void 0:b.text)||((_=(w=k?.content)==null?void 0:w[0])==null?void 0:_.text)||"").trim():String(((S=($=(A=k?.choices)==null?void 0:A[0])==null?void 0:$.message)==null?void 0:S.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),L=j.indexOf("{"),H=j.lastIndexOf("}"),M=L>=0&&H>L?j.slice(L,H+1):j,D=JSON.parse(M);if(!D||typeof D!="object")return null;const V={};for(const[ae,P]of Object.entries(d.questions||{})){const B=D[ae];if(!B||typeof B!="object")return null;if(P.type==="yes_no"){const re=Math.max(0,Math.min(1,Number(B.probability??(B.answer?1:0))));V[ae]={type:"yes_no",probability:Number.isFinite(re)?re:.5}}else if(P.type==="choice"){const re=Object.keys(P.options||{}),ge=re.includes(String(B.choice))?String(B.choice):re[0],ce=Number(B.confidence??.8),q=Number.isFinite(ce)?Math.max(0,Math.min(1,ce)):.8,ee={};if(B.probabilities&&typeof B.probabilities=="object"){for(const[oe,K]of Object.entries(B.probabilities))if(re.includes(oe)){const le=Number(K);Number.isFinite(le)&&(ee[oe]=Math.max(0,Math.min(1,le)))}}Object.keys(ee).length===0&&ge&&(ee[ge]=q),V[ae]={type:"choice",choice:ge,confidence:q,probabilities:ee}}else if(P.type==="score"){const re=Array.isArray(P.levels)?P.levels.map(String):[],ge=Math.max(1,re.length-1),ce=Number(B.score??0),q=Number.isFinite(ce)?Math.max(0,Math.min(ge,ce)):0,ee=Number(B.confidence??.8),oe=Number.isFinite(ee)?Math.max(0,Math.min(1,ee)):.8,K={};if(B.probabilities&&typeof B.probabilities=="object")for(const[le,X]of Object.entries(B.probabilities)){const ne=Number(X);if(!Number.isFinite(ne))continue;const me=Math.max(0,Math.min(1,ne));if(/^\d+$/.test(le)&&Number(le)>=0&&Number(le)<=ge)K[le]=me;else{const de=re.findIndex(he=>he.toLowerCase()===le.toLowerCase());de>=0&&(K[String(de)]=me)}}Object.keys(K).length===0&&(K[String(Math.round(q))]=oe),V[ae]={type:"score",score:q,confidence:oe,probabilities:K}}}return{outcome:"answered",model:x,answers:V}},g=tr(),y=[g.primaryModel,...g.fallbackModels,...g.autoRankFallback?Yu():[],...Object.values(t).map(f=>f.defaultModel)].map(f=>String(f||"").trim()).filter(Boolean),v=Array.from(new Set(y)).slice(0,6);try{for(const f of v){if((c=l?.signal)!=null&&c.aborted)return{outcome:"failed",reason:"timeout"};const x=ps(f,t,e);try{const C=await u(x,f);if(C)return C}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const en="https://nexusmind.digital/api/v1",Zu=`${en}/mcp`,ar="nm_api_cache_v2:";function tn(a){if(!a)return!1;const t=a.trim();return t.startsWith("mcp_at_")||t.startsWith("mcp_")}function ta(a){if(!a)return"";const t=[];for(const[e,o]of Object.entries(a))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;t.push(`${encodeURIComponent(e)}=${encodeURIComponent(n.map(String).join(","))}`)}else t.push(`${encodeURIComponent(e)}=${encodeURIComponent(String(o))}`);return t.length>0?`?${t.join("&")}`:""}function gs(a,t){let e;try{e=a?JSON.parse(a):null}catch{return{ok:!1,error:{http_status:t,message:t>=200&&t<300?"Resposta JSON inv\xE1lida da API":`HTTP ${t}`}}}if(t<200||t>=300){const o=e&&typeof e.message=="string"&&e.message||e?.error&&typeof e.error.message=="string"&&e.error.message||`HTTP ${t}`;return{ok:!1,error:{http_status:t,message:o,code:typeof e?.code=="number"?e.code:void 0}}}if(e&&typeof e=="object"&&"code"in e){const o=Number(e.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:t,code:o,message:typeof e.message=="string"&&e.message?e.message:`Erro da API (code ${o})`}};if("data"in e)return{ok:!0,data:e.data}}return{ok:!0,data:e}}function ec(a,t){var e,o,n,r,i,s,d;if(t<200||t>=300)return{ok:!1,error:{http_status:t,message:`MCP HTTP ${t}`}};let l=a.trim();if(l.startsWith("event:")||l.startsWith("data:")){const p=l.split(/\r?\n/).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(Boolean);p.length>0&&(l=p[p.length-1])}let c;try{c=JSON.parse(l)}catch{return{ok:!1,error:{http_status:t,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:t,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((e=c?.result)!=null&&e.isError){const p=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:t,message:String(p)}}}const m=(d=(s=(i=c?.result)==null?void 0:i.content)==null?void 0:s[0])==null?void 0:d.text;if(typeof m=="string"&&m.trim())try{const p=JSON.parse(m);if(p&&typeof p=="object")return"result"in p&&p.result&&typeof p.result=="object"&&"data"in p.result?{ok:!0,data:p.result.data}:"code"in p&&Number(p.code)!==0?{ok:!1,error:{http_status:t,code:Number(p.code),message:p.message||`MCP erro code ${p.code}`}}:"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}catch{return{ok:!1,error:{http_status:t,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const p=c.result.structuredContent;return p&&typeof p=="object"&&"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}return{ok:!1,error:{http_status:t,message:"Resposta MCP sem payload"}}}function an(a,t=Date.now()){if(!a)return"sem data";const e=Date.parse(a);if(!Number.isFinite(e))return"sem data";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function or(a,t=Date.now()){var e,o,n;if(a.status==="live"){const r=an(a.fetched_at,t),i=a.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(a.status==="stale"){const r=an(a.fetched_at,t),i=(e=a.error)!=null&&e.http_status?` \xB7 HTTP ${a.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(a.status==="empty"){const r=an(a.fetched_at,t);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=a.error)!=null&&o.http_status?`erro HTTP ${a.error.http_status}`:(n=a.error)!=null&&n.message?`erro: ${a.error.message}`:"indispon\xEDvel"}function nr(a,t,e){const o=fs(e);if(t&&o){const n=vs(o,t);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:a}}return{status:"empty",data:null,fetched_at:null,source:"none",route:a}}function fs(a){if(a!==void 0)return a;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function vs(a,t){if(!a)return null;try{const e=a.getItem(`${ar}${t}`);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function tc(a,t,e){if(a)try{a.setItem(`${ar}${t}`,JSON.stringify(e))}catch{}}function Gt(a,t){const e=(t.baseUrl||en).replace(/\/+$/,""),o=t.mcpUrl||`${e}/mcp`,n=t.timeoutMs??1e4,r=t.now||(()=>new Date),i=t.userAgent||"BuzzDesktop/NexusMindPlugin-v2",s=fs(t.storage);async function d(l){var c;const m=ta(l.query),p=`${l.path}${m}`,u=`${e}${p}`,g=l.skipCache?null:vs(s,l.cacheKey),y=b=>g?{status:"stale",data:g.data,fetched_at:g.fetched_at,source:"cache",route:p,error:b}:{status:"error",data:null,fetched_at:null,source:"none",route:p,error:b},v=(b,w)=>{const _=r().toISOString();if(!l.skipCache){const A=l.sanitizeForCache?l.sanitizeForCache(b):b;tc(s,l.cacheKey,{data:A,fetched_at:_,source:w})}return{status:b==null||l.isEmpty&&l.isEmpty(b)?"empty":"live",data:b,fetched_at:_,source:w,route:p}};if(!((c=a?.host)!=null&&c.request))return y({http_status:null,message:"ctx.host.request indispon\xEDvel"});const f=await t.getToken(),x=typeof f=="string"?f.trim():"";if(!x)return y({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const C={Authorization:`Bearer ${x}`,Accept:"application/json","User-Agent":i};let h;l.method==="POST"&&l.body!==void 0&&(C["Content-Type"]="application/json",h=JSON.stringify(l.body));let N=null;try{const b=await a.host.request({url:u,method:l.method,headers:C,body:h,timeoutMs:n}),w=gs(b.body,b.status);if(w.ok)return v(w.data,"rest");N=w.error}catch(b){N={http_status:null,message:b!=null&&b.message?String(b.message):"Erro de rede ao consultar NexusMind"}}if(l.mcpFallback&&(N.http_status===401||N.http_status===403)&&tn(x)&&l.mcpFallback)try{const b=l.mcpFallback.buildArguments?l.mcpFallback.buildArguments():{},w=await a.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${x}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:l.mcpFallback.toolName,arguments:b}}),timeoutMs:n}),_=ec(w.body,w.status);return _.ok?v(_.data,"mcp"):y(_.error)}catch(b){return y({http_status:N.http_status,message:b!=null&&b.message?String(b.message):N.message})}return y(N)}return{getUserProfile(){return d({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return d({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return d({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:l=>!Array.isArray(l?.platform_quotas)||l.platform_quotas.length===0})},getDashboardSnapshotV2(l){const c=ta(l);return d({method:"GET",path:"/usage/dashboard/snapshot-v2",query:l,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return d({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(l){const c=ta(l);return d({method:"GET",path:"/usage/dashboard/trend",query:l,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.trend)||m.trend.length===0})},getDashboardModels(l){const c=ta(l);return d({method:"GET",path:"/usage/dashboard/models",query:l,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.models)||m.models.length===0})},getUsageStats(l){const c=ta(l);return d({method:"GET",path:"/usage/stats",query:l,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>l?{query:l}:{}}})},listUsage(l){const c=ta(l);return d({method:"GET",path:"/usage",query:l,cacheKey:`usage_list:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>l?{query:l}:{}}})},listUsageErrors(l){const c=ta(l);return d({method:"GET",path:"/usage/errors",query:l,cacheKey:`usage_errors:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},listApiKeys(l){const c=ta(l);return d({method:"GET",path:"/keys",query:l,cacheKey:`api_keys:${c||"default"}`,sanitizeForCache:m=>({...m,items:Array.isArray(m?.items)?m.items.map(({key:p,...u})=>u):[]}),isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},createApiKey(l){return d({method:"POST",path:"/keys",body:l,cacheKey:"api_keys_create",skipCache:!0})},listAvailableGroups(){return d({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:l=>!Array.isArray(l)||l.length===0})},getUserGroupRates(){return d({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:l=>!l||typeof l!="object"||Object.keys(l).length===0})},getApiKeysUsage(l){const c=[...l].sort((m,p)=>m-p);return d({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:l},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:m=>!(m!=null&&m.stats)||Object.keys(m.stats).length===0})},listAvailableChannels(){return d({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:l=>!Array.isArray(l)||l.length===0})},getSubscriptionsSummary(){return d({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:l=>!Array.isArray(l?.subscriptions)||l.subscriptions.length===0})},getChannelMonitorV2Snapshot(l){const c=ta(l);return d({method:"GET",path:"/channel-monitor-v2/snapshot",query:l,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const Ba="buzz-agent:",ma="n\xE3o atribu\xEDdo";function rr(a){if(typeof a!="string")return ma;const t=a.trim();if(!t||!t.toLowerCase().startsWith(Ba))return ma;const e=t.slice(Ba.length),o=e.indexOf(":");return(o===-1?e:e.slice(0,o)).trim().toLowerCase()||ma}function yo(a,t){if(!Array.isArray(a)||a.length===0)return null;const e=[...a].sort((i,s)=>i-s),o=e.length,n=Math.max(0,Math.min(o-1,Math.ceil(t/100*o)-1)),r=e[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function on(a){if(typeof a=="boolean"||a==null)return 0;const t=Number(a);return!Number.isFinite(t)||t<=0?0:Math.trunc(t)}function hs(a){if(typeof a=="boolean"||a==null)return 0;const t=Number(a);return!Number.isFinite(t)||t<=0?0:t}function ys(a){if(typeof a=="boolean"||a==null)return null;const t=Number(a);return!Number.isFinite(t)||t<0?null:t}function ir(a){return Math.round(a*1e6)/1e6}function bs(a){if(!a||typeof a!="object")return!1;if(a.is_error===!0||typeof a.error=="string"&&a.error.trim().length>0||a.error&&typeof a.error=="object"&&Object.keys(a.error).length>0)return!0;const t=String(a.status||"").trim().toLowerCase();if(t==="error"||t==="failed"||t==="failure")return!0;for(const e of[a.status_code,a.http_status])if(typeof e=="number"&&Number.isFinite(e)&&e>=400)return!0;return!1}function xs(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function ks(a,t){a.requests+=1,bs(t)&&(a.errorCount+=1),a.inputTokens+=on(t.input_tokens),a.outputTokens+=on(t.output_tokens),a.cacheCreationTokens+=on(t.cache_creation_tokens),a.cacheReadTokens+=on(t.cache_read_tokens),a.actualCost+=hs(t.actual_cost),a.totalCost+=hs(t.total_cost);const e=ys(t.duration_ms);e!==null&&a.durations.push(e);const o=ys(t.first_token_ms);o!==null&&a.firstTokens.push(o)}function ws(a){const t=a.requests,e=a.errorCount,o=a.cacheCreationTokens+a.cacheReadTokens,n=a.inputTokens+a.outputTokens+o;return{requests:t,error_count:e,error_rate:t>0?ir(e/t):0,tokens:{input:a.inputTokens,output:a.outputTokens,cache_creation:a.cacheCreationTokens,cache_read:a.cacheReadTokens,cache:o,total:n},actual_cost:ir(a.actualCost),total_cost:ir(a.totalCost),duration_ms:{p50:yo(a.durations,50),p95:yo(a.durations,95)},first_token_ms:{p50:yo(a.firstTokens,50),p95:yo(a.firstTokens,95)}}}function bo(a){const t=new Map,e=xs();let o=0,n=0;for(const s of a||[]){if(!s||typeof s!="object")continue;const d=rr(s.session_id);d===ma?n+=1:o+=1;let l=t.get(d);l||(l=xs(),t.set(d,l)),ks(l,s),ks(e,s)}const r=Array.from(t.entries()).map(([s,d])=>({agent:s,...ws(d)}));r.sort((s,d)=>d.actual_cost!==s.actual_cost?d.actual_cost-s.actual_cost:d.requests!==s.requests?d.requests-s.requests:s.agent<d.agent?-1:s.agent>d.agent?1:0);const i=ws(e);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const sr="http://127.0.0.1:4199";function nn(a,t){const e=String(a||"").trim().toLowerCase(),o=String(t||"").trim().toLowerCase();return e.startsWith("tier/")||o==="nexusmind_router"}function _s(a,t){if(nn(a,t?.id))return{url:`${sr}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const e=t?.id==="nexusmind_anthropic";return{url:e?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:e,groupId:t?.id||"nexusmind_openai"}}function xo(a,t){if(typeof t=="number"&&Number.isFinite(t)&&t>0)return t;const e=String(a||""),o=e.match(/\bHTTP\s*(\d{3})\b/i)||e.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function lr(a,t,e){const o=xo(t,e),n=String(t||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(a!=="unknown"&&a!=="ok"){const i=o?`HTTP ${o} (${a})`:a;return!n||n.toLowerCase()===a?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function ac(a,t,e){const o=String(a||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(t)&&!Number.isFinite(e))return null;const n=Math.max(0,Number(t||0)),r=Math.max(0,Number(e||0));if(n===0&&r===0)return null;let i=1,s=3;return o.includes("opus")?(i=15,s=75):o.includes("sonnet")?(i=3,s=15):o.includes("haiku")?(i=.8,s=4):o.includes("flash")?(i=.15,s=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,s=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,s=10):o.includes("grok")&&(i=.5,s=1.5),Number((n/1e6*i+r/1e6*s).toFixed(6))}const Ss="nexusmind_quality_bench_v1",oc="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",nc="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function Cs(a,t,e){const o=a?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(t,e),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(e))),r=`import base64, os; p=${JSON.stringify(t)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function rc(a){const t=Object.values(a).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),e=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of t){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",s=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",d=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";e.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${s} | ${d} |`)}return e.join(`
`)+`
`}async function dr(a,t){if(!t||Object.keys(t).length===0)return!1;const e=rc(t);return Cs(a,nc,e)}function Aa(a,t){const e=String(a||"").toLowerCase();return e.includes("weekly limit")||e.includes("limit")&&e.includes("resets")?"weekly_limit":e.includes("malformed_function_call")||e.includes("malformed function")||e.includes("invalid tool")||e.includes("tool_use")&&e.includes("invalid")?"malformed_tool":e.includes("stream ended")||e.includes("upstream response stream")||e.includes("unexpected eof")||e.includes("premature close")?"stream_cut":t===404||e.includes("resource not found")||e.includes("(404)")||e.includes("model not found")?"not_found":t===429||e.includes("429")||e.includes("rate limit")||e.includes("too many requests")||e.includes("quota")?"rate_limit":t===401||t===403||e.includes("unauthorized")||e.includes("invalid api key")||e.includes("forbidden")?"auth_error":e.includes("timeout")||e.includes("timed out")||e.includes("aborted")||e.includes("etimedout")?"timeout":typeof t=="number"&&t>=500||/\b50[0234]\b/.test(e)||e.includes("server error")||e.includes("bad gateway")?"server_error":"unknown"}function ja(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Ss);if(!e)return{};const o=JSON.parse(e);return o&&typeof o=="object"?o:{}}catch{return{}}}async function ur(a,t){var e,o;try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Ss,JSON.stringify(t))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(t).length,results:t},null,2);await Cs(a,oc,n)}async function cr(a,t,e){var o,n,r,i;const s=new Date().toISOString(),d=a?.host,l=_s(t,e),{url:c,isLocalRouter:m,isAnthropic:p,groupId:u}=l;if(m&&typeof d?.spawn!="function"&&typeof d?.request!="function")return{model:t,group:u,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!m&&typeof d?.request!="function")return{model:t,group:u,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const g=String(e?.defaultKey||"").trim(),y=m?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:p?{"x-api-key":e.defaultKey,Authorization:`Bearer ${e.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${e.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},v=p?{model:t,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:t,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},f=Date.now();try{let x=0,C="",h=null,N=0,b=null,w=null;if(m&&typeof d?.spawn=="function"){const F=await ju(a,t);x=F.status,N=F.latencyMs,b=((o=F.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,w=((n=F.headers)==null?void 0:n["x-nexusmind-provider"])||null,F.body&&typeof F.body=="object"?(h=F.body,C=JSON.stringify(F.body)):typeof F.body=="string"?C=F.body:F.error&&(C=F.error)}else{const F=await d.request({url:c,method:"POST",headers:y,body:JSON.stringify(v),timeoutMs:m?25e3:14e3});N=Date.now()-f,x=Number(F?.status||0),C=String(F?.body||"");const k=F?.headers||{};b=k["x-nexusmind-actual-model"]||k["X-NexusMind-Actual-Model"]||null,w=k["x-nexusmind-provider"]||k["X-NexusMind-Provider"]||null}if(!x||x<200||x>=300){const F=Aa(C,x||void 0),k=!m&&(!g||/api_key_required/i.test(C))&&(x===401||F==="auth_error");return{model:t,group:u,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x||void 0,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:k?"auth_error":F,errorMsg:k?"Chave local ausente para este grupo (cole a chave na aba Modelos)":`HTTP ${x||"err"} \xB7 ${C.slice(0,140)}`}}if(!h)try{h=JSON.parse(C)}catch{return{model:t,group:u,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(h!=null&&h.error){const F=typeof h.error=="string"?h.error:JSON.stringify(h.error),k=Aa(F,x);return{model:t,group:u,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:N,qualityScore:0,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:k,errorMsg:F.slice(0,140)}}let _=!1,A=!1;if(p){const F=Array.isArray(h?.content)?h.content:[],k=F.find(j=>j?.type==="tool_use"&&j?.name==="check_status");k&&k.input&&typeof k.input=="object"?(_=!0,A=!0):F.some(j=>j?.type==="text"&&String(j?.text||"").trim().length>0)&&(A=!0)}else{const F=(i=(r=h?.choices)==null?void 0:r[0])==null?void 0:i.message,k=(Array.isArray(F?.tool_calls)?F.tool_calls:[]).find(j=>{var L;return((L=j?.function)==null?void 0:L.name)==="check_status"});if(k)try{const j=typeof k.function.arguments=="string"?JSON.parse(k.function.arguments):k.function.arguments;j&&typeof j=="object"&&(_=!0,A=!0)}catch{_=!1,A=!0}else typeof F?.content=="string"&&F.content.trim().length>0&&(A=!0)}const $=Math.max(0,Math.min(25,Math.round(25-N/1e3*2.5))),S=(_?45:0)+(A?30:0)+$,E=h?.usage||{},U=Number(E.input_tokens??E.prompt_tokens??0)||0,I=Number(E.output_tokens??E.completion_tokens??0)||0,T=ac(b||t,U,I);return{model:t,group:u,testedAt:s,online:!0,toolCallOk:_,streamOk:A,latencyMs:N,qualityScore:S,inputTokens:U,outputTokens:I,estimatedCostUsd:T,httpStatus:x,endpoint:c,resolvedModel:b,resolvedProvider:w,errorKind:"ok",..._?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(x){const C=Date.now()-f,h=String(x?.message||x),N=xo(h);return{model:t,group:u,testedAt:s,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:C,qualityScore:0,httpStatus:N,endpoint:c,errorKind:Aa(h,N),errorMsg:h.slice(0,140)}}}async function ko(a,t,e){const o={...ja()},n=t.length;let r=0;const i=[...t],s=async()=>{for(;i.length>0;){const d=i.shift();if(!d)break;const l=await cr(a,d.model,d.group);o[d.model]=l,r+=1;try{e?.(r,n,l)}catch{}}};return await Promise.all([s(),s()]),await ur(a,o),o}const Ns="https://nexusmind.digital/api/v1/mcp/oauth/token",Ms=90,As=600,ga="Sess\xE3o expirada. Clique em Conectar conta",Ts="Conta NexusMind",pr=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function wo(a){if(!a||typeof a!="object")return null;const t=a.account&&typeof a.account=="object"?a.account:a,e=typeof t.id=="number"&&Number.isFinite(t.id)?t.id:void 0,o=typeof t.username=="string"&&t.username.trim().length>0?t.username.trim():void 0,n=typeof t.email=="string"&&t.email.trim().length>0?t.email.trim():void 0,r=typeof t.updated_at=="number"&&Number.isFinite(t.updated_at)?t.updated_at:void 0;return e===void 0&&!o&&!n?null:{...e!==void 0?{id:e}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function mr(a,t){const e=[a?.username,a?.email,t?.username,t?.email];for(const o of e)if(typeof o=="string"&&o.trim().length>0)return o.trim();return Ts}async function gr(a){var t;if(!((t=a?.host)!=null&&t.readFile))return null;for(const e of pr)try{const o=await a.host.readFile(e);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:e,data:r}}catch{}return null}async function rn(a,t){var e,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(t,null,2);if((e=a?.host)!=null&&e.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await a.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of pr)try{if((o=a?.host)!=null&&o.writeFile)return await a.host.writeFile(r,n),!0}catch{}return!1}function ic(a){var t;const e=a?.access_token||a?.token||((t=a?.token_data)==null?void 0:t.access_token);return typeof e=="string"?e.trim():""}function sn(a){var t;const e=((t=a?.token_data)==null?void 0:t.refresh_token)||a?.refresh_token;return typeof e=="string"?e.trim():""}function sc(a){var t;const e=a?.client_id||((t=a?.token_data)==null?void 0:t.client_id);return typeof e=="string"?e.trim():""}function fr(a){var t;const e=[(t=a?.token_data)==null?void 0:t.updated_at,a?.updated_at,a?.started_at];for(const o of e){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function $s(a){var t;const e=((t=a?.token_data)==null?void 0:t.expires_in)??a?.expires_in,o=Number(e);return Number.isFinite(o)&&o>0?o:As}function lc(a,t){if(a!==400&&a!==401)return!1;const e=String(t||"").trim();if(!e)return!1;try{const o=JSON.parse(e),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return e.toLowerCase().includes("invalid_grant")}function vr(a,t={}){const e=t.tokenUrl||Ns,o=t.proactiveMarginSec??Ms,n=t.timeoutMs??15e3,r=t.userAgent??"BuzzDesktop/NexusMindPlugin",i=t.now??(()=>Date.now());let s=null,d=null,l=!1,c=null;const m=new Set;async function p(){const b=await gr(a),w=b?.data??null;if(w&&d){const _=fr(w),A=fr(d),$=sn(w),S=sn(d);return(_>A||$&&$!==S&&!m.has($))&&(d=w),d}return w?(d=w,w):d}function u(b){if(!l||!b)return;const w=sn(b);w&&w!==c&&!m.has(w)&&(l=!1,c=null)}async function g(b,w,_){var A,$;const S=wo(b);if(!((A=a?.host)!=null&&A.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:S};const E=new URLSearchParams({grant_type:"refresh_token",refresh_token:w,client_id:_}).toString();try{const U=await a.host.request({url:e,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:E,timeoutMs:n});if(U.status>=200&&U.status<300&&U.body){let I=null;try{I=JSON.parse(U.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:U.status,refreshed:!1,account:S}}const T=typeof I?.access_token=="string"?I.access_token.trim():"";if(!T)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:U.status,refreshed:!1,account:S};const F=typeof I?.refresh_token=="string"&&I.refresh_token.trim().length>0?I.refresh_token.trim():w,k=typeof I?.expires_in=="number"&&I.expires_in>0?I.expires_in:$s(b),j=Math.floor(i()/1e3);F!==w&&m.add(w);const L={...b,status:"authorized",client_id:_,access_token:T,token:T,updated_at:j,token_data:{...b.token_data&&typeof b.token_data=="object"?b.token_data:{},access_token:T,refresh_token:F,expires_in:k,token_type:I?.token_type||(($=b?.token_data)==null?void 0:$.token_type)||"Bearer",updated_at:j},...S?{account:S}:{}};return await rn(a,L),d=L,l=!1,c=null,{token:T,expired:!1,error:null,transientError:!1,httpStatus:U.status,refreshed:!0,account:S}}return lc(U.status,U.body)?(m.add(w),l=!0,c=w,{token:null,expired:!0,error:ga,transientError:!1,httpStatus:U.status,refreshed:!1,account:S}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${U.status})`,transientError:!0,httpStatus:U.status,refreshed:!1,account:S}}catch(U){return{token:null,expired:!1,error:U!=null&&U.message?String(U.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:S}}}async function y(b={}){if(s)return s;const w=await p();u(w);const _=wo(w);if(l)return{token:null,expired:!0,error:ga,transientError:!1,httpStatus:401,refreshed:!1,account:_};if(!w)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const A=ic(w),$=sn(w),S=sc(w),E=fr(w),U=$s(w),I=Math.floor(i()/1e3),T=U-(I-E),F=typeof b.failedToken=="string"?b.failedToken.trim():"";if(b.force&&F&&A&&A!==F&&T>=o)return{token:A,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:_};const k=!!($&&S),j=k&&T<o;if(!(b.force||j))return{token:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:_};if(!k)return{token:b.force?null:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:_};if(m.has($))return{token:null,expired:l,error:l?ga:"Refresh token j\xE1 utilizado",transientError:!l,httpStatus:l?401:null,refreshed:!1,account:_};if(s)return s;const L=g(w,$,S).finally(()=>{s===L&&(s=null)});return s=L,L}async function v(b={}){return(await y(b)).token}async function f(b){if(!b||typeof b!="object")return!1;const w=typeof b.id=="number"&&Number.isFinite(b.id)?b.id:void 0,_=typeof b.username=="string"&&b.username.trim().length>0?b.username.trim():void 0,A=typeof b.email=="string"&&b.email.trim().length>0?b.email.trim():void 0;if(w===void 0&&!_&&!A)return!1;if(s)try{await s}catch{}const $=await p();if(!$||typeof $!="object")return!1;const S=wo($),E={...S?.id!==void 0?{id:S.id}:{},...S!=null&&S.username?{username:S.username}:{},...S!=null&&S.email?{email:S.email}:{},...w!==void 0?{id:w}:{},..._?{username:_}:{},...A?{email:A}:{},updated_at:Math.floor(i()/1e3)};if(S&&S.id===E.id&&S.username===E.username&&S.email===E.email)return!0;const U={...$,account:E},I=await rn(a,U);return I&&(d=U),I}async function x(){const b=await p();return wo(b)}async function C(b){var w;if(s)try{await s}catch{}const _=((w=await gr(a))==null?void 0:w.data)||{},A=Math.floor(i()/1e3),$={..._.token_data&&typeof _.token_data=="object"?_.token_data:{},access_token:b.access_token,...b.refresh_token?{refresh_token:b.refresh_token}:{},...b.expires_in?{expires_in:b.expires_in}:{},updated_at:A},S={..._,status:"authorized",access_token:b.access_token,token:b.access_token,...b.client_id?{client_id:b.client_id}:{},...b.source?{source:b.source}:{},updated_at:A,token_data:$};l=!1,c=null,m.clear();const E=await rn(a,S);return d=S,E}function h(){s=null,d=null,l=!1,c=null,m.clear()}function N(){return{expired:l,error:l?ga:null,inFlight:!!s}}return{getAccessToken:v,getAccessTokenResult:y,saveAccountIdentity:f,getSavedAccount:x,syncAuthorizedSession:C,reset:h,getState:N}}const ln=new WeakMap;function Ut(a,t){if(a&&(typeof a=="object"||typeof a=="function")){let e=ln.get(a);return e||(e=vr(a,t),ln.set(a,e)),e}return vr(a,t)}function zs(a){if(a&&(typeof a=="object"||typeof a=="function")){const t=ln.get(a);t&&t.reset(),ln.delete(a)}}async function aa(a){return Ut(a).getAccessToken()}const Is="https://api.nexusmind.digital/api/v1/mcp",_o="nm_mcp_v1:",dc="nm_mcp_day_v1:",Tt="Sess\xE3o expirada. Clique em Conectar conta",uc="Sem medi\xE7\xE3o de sa\xFAde ainda",hr=6,cc=5,dn=100;function So(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Ka(a,t){if(!a)return null;try{const e=a.getItem(t);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function un(a,t,e){if(a)try{a.setItem(t,JSON.stringify(e))}catch{}}function Fs(a,t){const e=String(t||"").trim(),o=e.toLowerCase();return a===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?Tt:a===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":a&&a>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${a}).`:e||(a?`Falha na consulta MCP (HTTP ${a}).`:"Falha ao consultar NexusMind via MCP.")}function Ta(a,t){if(a===401)return!0;const e=String(t||"").toLowerCase();return e.includes("invalid token")||e.includes("unauthorized")||e.includes("token expired")||e.includes("expired token")||e.includes("invalid_token")}function pc(a,t){if(a===404||a===501)return!0;const e=String(t||"").toLowerCase();return e.includes("unknown tool")||e.includes("tool not found")||e.includes("method not found")||e.includes("not found: user_get_model_catalog")||e.includes("unrecognized tool")||e.includes("unsupported tool")}function Ft(a,t){return typeof t=="boolean"?t:tn(a)}function yr(a){var t,e;const o=String(a||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const s=o.split(/\r?\n/).map(d=>d.trim()).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(d=>d.length>0&&d!=="[DONE]");for(let d=s.length-1;d>=0;d--)try{n=JSON.parse(s[d]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const s=String(((t=n.error)==null?void 0:t.message)||"Erro JSON-RPC no servidor MCP"),d=Number((e=n.error)==null?void 0:e.code)===401||Ta(null,s);return{ok:!1,message:d?Tt:s,isUnauthorized:d}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const s=(Array.isArray(r.content)?r.content.map(l=>l?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),d=Ta(null,s);return{ok:!1,message:d?Tt:s,isUnauthorized:d}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const s=r.content.find(d=>typeof d?.text=="string"&&d.text.trim().length>0);if(s)try{i=JSON.parse(s.text)}catch{i=s.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const s=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),d=i.code===401||Ta(null,s);return{ok:!1,message:d?Tt:s,isUnauthorized:d}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function br(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim());if(!e||!o)return[];const n=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],s=864e5,d=366;for(let l=n,c=0;l<=r&&c<d;l+=s,c++){const m=new Date(l),p=m.getUTCFullYear(),u=String(m.getUTCMonth()+1).padStart(2,"0"),g=String(m.getUTCDate()).padStart(2,"0");i.push(`${p}-${u}-${g}`)}return i}function Vt(a=Date.now()){const t=new Date(a);return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`}function xr(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a)return a}catch{}return"UTC"}function cn(a,t={}){const e=xr(),o=t.timezone&&t.timezone!==e?t.timezone:"",n=[t.api_key_id?`k${t.api_key_id}`:"",t.group_id?`g${t.group_id}`:"",t.model?`m${t.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${dc}${n?`${n}:`:""}${a}`}function Es(a,t){const e=a!==void 0?a:So();if(!e)return null;const o=br(t.start_date,t.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const s=cn(i,t),d=Ka(e,s);d!=null&&d.data&&(n.push(d.data),(!r||d.fetched_at>r)&&(r=d.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function kr(a,t,e={},o=new Date().toISOString(),n="shared:daily_curve"){const r=a!==void 0?a:So();if(!(!r||!Array.isArray(t)))for(const i of t){const s=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))continue;const d=cn(s,e);un(r,d,{fetched_at:o,data:{...i,date:s},route:n})}}function Os(a,t){const e=a!==void 0?a:So();return e?Ka(e,`${_o}${t}`):null}function wr(a,t,e,o=new Date().toISOString(),n="shared:cache"){const r=a!==void 0?a:So();r&&un(r,`${_o}${t}`,{fetched_at:o,data:e,route:n})}async function pn(a,t,e){const o=Math.max(1,Math.floor(t||1)),n=new Array(a.length);let r=0;const i=Array.from({length:Math.min(o,a.length)},async()=>{for(;;){const s=r++;if(s>=a.length)break;n[s]=await e(a[s],s)}});return await Promise.all(i),n}function pe(a,t=0){const e=Number(a);return Number.isFinite(e)?e:t}function Ls(a){const t=new Map;for(const e of a||[]){const o=String(e?.model||"").trim()||"desconhecido";let n=t.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},t.set(o,n));const r=pe(e?.input_tokens),i=pe(e?.output_tokens),s=pe(e?.cache_read_tokens),d=pe(e?.cache_creation_tokens),l=pe(e?.total_tokens,r+i+s+d),c=pe(e?.total_cost??e?.cost),m=pe(e?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=d,n.cache_read_tokens+=s,n.total_tokens+=l,n.cost+=c,n.actual_cost+=m}return Array.from(t.values()).sort((e,o)=>o.actual_cost!==e.actual_cost?o.actual_cost-e.actual_cost:o.requests!==e.requests?o.requests-e.requests:e.model.localeCompare(o.model))}function Ds(a,t={}){var e;const o=new Map;for(const n of a||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,s=String(n?.group_name||((e=n?.group)==null?void 0:e.name)||"").trim()||(i!==null&&t[i]?t[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),d=i!==null?`id:${i}`:`name:${s.toLowerCase()}`;let l=o.get(d);l||(l={group_id:i,group_name:s,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(d,l));const c=pe(n?.input_tokens),m=pe(n?.output_tokens),p=pe(n?.cache_read_tokens),u=pe(n?.cache_creation_tokens),g=pe(n?.total_tokens,c+m+p+u),y=pe(n?.total_cost??n?.cost),v=pe(n?.actual_cost,y);l.requests+=1,l.total_tokens+=g,l.cost+=y,l.actual_cost+=v}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function Ps(a,t=Vt()){const e={};for(const o of a||[]){const n=Number(o?.api_key_id);if(!Number.isFinite(n)||n<=0)continue;e[n]||(e[n]={requests:0,tokens:0,cost:0,actual_cost:0,today_requests:0,today_actual_cost:0});const r=pe(o?.input_tokens),i=pe(o?.output_tokens),s=pe(o?.total_tokens,r+i),d=pe(o?.total_cost??o?.cost),l=pe(o?.actual_cost,d);e[n].requests+=1,e[n].tokens+=s,e[n].cost+=d,e[n].actual_cost+=l;const c=String(o?.created_at||"").trim();if(c&&t){const m=Date.parse(c);(Number.isFinite(m)?Vt(m):c.slice(0,10))===t&&(e[n].today_requests+=1,e[n].today_actual_cost+=l)}}return e}function Us(a){return`amostra das \xFAltimas ${Math.max(0,Math.floor(a))} requisi\xE7\xF5es`}function $a(a){const t={};for(const[e,o]of Object.entries(a))o==null||o===""||(t[e]=o);return t}function Et(a,t){const e=(t.mcpUrl||Is).replace(/\/+$/,""),o=t.storage!==void 0?t.storage:So(),n=t.timeoutMs??15e3,r=t.userAgent??"BuzzDesktop/2.3",i=t.now??(()=>Date.now()),s=t.sessionManager??Ut(a);let d=1;const l=async()=>{var m;const p=await t.getToken();if(typeof p=="string"&&p.trim().length>0)return p.trim();if((m=a?.host)!=null&&m.readFile){const u=await s.getAccessToken().catch(()=>null);if(typeof u=="string"&&u.trim().length>0)return u.trim()}return""};async function c(m,p={},u={}){var g,y;const v=`mcp:${m}`,f=u.cacheKey?`${_o}${u.cacheKey}`:null,x=f&&!u.bypassCache?Ka(o,f):null,C=(b,w)=>{const _=Fs(b,w),A=Ta(b,w);return!A&&x?{status:"stale",data:x.data,fetched_at:x.fetched_at,source:"cache",route:v,error:{http_status:b,message:_}}:{status:"error",data:null,fetched_at:null,source:"none",route:v,error:{http_status:A?401:b,message:_}}};if(!((g=a?.host)!=null&&g.request))return C(null,"ctx.host.request indispon\xEDvel neste runtime");const h=async b=>{const w=d++;return a.host.request({url:e,method:"POST",headers:{Authorization:`Bearer ${b}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:w,method:"tools/call",params:{name:m,arguments:p}}),timeoutMs:n})};let N=await l();if(!N)return C(401,Tt);try{let b=!1,w=await h(N);if((S=>{if(S.status===401)return!0;if(S.status>=200&&S.status<300){const E=yr(S.body);if(!E.ok&&E.isUnauthorized)return!0}return!1})(w)&&!b)if(b=!0,t.refreshToken){const S=await t.refreshToken(N).catch(()=>null);if(typeof S=="string"&&S.trim().length>0&&S.trim()!==N)N=S.trim(),w=await h(N);else return C(401,Tt)}else{const S=await s.getAccessTokenResult({force:!0,failedToken:N}).catch(()=>null);if(S!=null&&S.expired)return C(401,Tt);if(S!=null&&S.transientError)return C(S.httpStatus,S.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(S!=null&&S.token&&S.token!==N)N=S.token,w=await h(N);else return C(401,Tt)}if(w.status===401)return C(401,Tt);if(w.status<200||w.status>=300){let S=`HTTP ${w.status}`;try{const E=w.body?JSON.parse(w.body):null;S=((y=E?.error)==null?void 0:y.message)||E?.message||E?.error||S}catch{}return C(w.status,String(S))}const _=yr(w.body);if(!_.ok)return C(_.isUnauthorized?401:w.status,_.message);const A=u.transform?u.transform(_.data):_.data,$=new Date(i()).toISOString();return f&&un(o,f,{fetched_at:$,data:A,route:v}),u.isEmpty&&u.isEmpty(A)?{status:"empty",data:A,fetched_at:$,source:"mcp",route:v}:{status:"live",data:A,fetched_at:$,source:"mcp",route:v}}catch(b){return C(null,b!=null&&b.message?String(b.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:e,callTool:c,getProfile:async m=>{const p=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:m?.bypassCache,transform:u=>{const g=u!=null&&u.user&&typeof u.user=="object"?u.user:u||{};return{id:typeof g.id=="number"?g.id:void 0,username:g.username||g.name||void 0,email:g.email||void 0,balance:typeof g.balance=="number"?g.balance:void 0,role:g.role||void 0,status:g.status||void 0,allowed_groups:Array.isArray(g.allowed_groups)?g.allowed_groups:void 0,concurrency:typeof g.concurrency=="number"?g.concurrency:void 0}}});return p.status==="live"&&p.data&&s.saveAccountIdentity(p.data).catch(()=>{}),p},getDashboard:m=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:m?.bypassCache,transform:p=>{const u=p&&typeof p=="object"?p:{};return{total_api_keys:pe(u.total_api_keys),active_api_keys:pe(u.active_api_keys),total_requests:pe(u.total_requests),total_input_tokens:pe(u.total_input_tokens),total_output_tokens:pe(u.total_output_tokens),total_cache_creation_tokens:pe(u.total_cache_creation_tokens),total_cache_read_tokens:pe(u.total_cache_read_tokens),total_cache_tokens:pe(u.total_cache_tokens),total_tokens:pe(u.total_tokens),total_cost:pe(u.total_cost),total_actual_cost:pe(u.total_actual_cost,pe(u.total_cost)),today_requests:pe(u.today_requests),today_input_tokens:pe(u.today_input_tokens),today_output_tokens:pe(u.today_output_tokens),today_cache_creation_tokens:pe(u.today_cache_creation_tokens),today_cache_read_tokens:pe(u.today_cache_read_tokens),today_cache_tokens:pe(u.today_cache_tokens),today_tokens:pe(u.today_tokens),today_cost:pe(u.today_cost),today_actual_cost:pe(u.today_actual_cost,pe(u.today_cost)),average_duration_ms:pe(u.average_duration_ms),rpm:pe(u.rpm),tpm:pe(u.tpm)}}}),getUsageStats:async(m={},p)=>{const u=$a({api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream}),g=xr(),y=$a({...u,timezone:m.timezone&&m.timezone!==g?m.timezone:void 0}),v=`usage_stats:${JSON.stringify(y)}`,f=m.todayDateKey||Vt(i());if(m.end_date&&m.end_date<f&&!(p!=null&&p.bypassCache)){const x=Ka(o,`${_o}${v}`);if(x!=null&&x.data){const C=x.data;return{status:pe(C.total_requests)===0&&pe(C.total_tokens)===0&&pe(C.total_actual_cost)===0?"empty":"live",data:C,fetched_at:x.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(u).length>0?{query:u}:{},{cacheKey:v,bypassCache:p?.bypassCache,transform:x=>{const C=x&&typeof x=="object"?x:{},h=pe(C.total_cost??C.cost),N=pe(C.total_actual_cost??C.actual_cost,h);return{...C,total_requests:pe(C.total_requests??C.requests),total_input_tokens:pe(C.total_input_tokens??C.input_tokens),total_output_tokens:pe(C.total_output_tokens??C.output_tokens),total_cache_tokens:pe(C.total_cache_tokens??C.cache_tokens),total_tokens:pe(C.total_tokens??C.tokens),total_cost:h,total_actual_cost:N,average_duration_ms:pe(C.average_duration_ms??C.avg_duration_ms)}},isEmpty:x=>pe(x.total_requests)===0&&pe(x.total_tokens)===0&&pe(x.total_actual_cost)===0})},listUsage:(m={},p)=>{const u=Math.min(dn,Math.max(1,Number(m.page_size||100))),g=$a({page:m.page??1,page_size:u,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream});return c("user_list_usage",{query:g},{cacheKey:`usage_list:${JSON.stringify(g)}`,bypassCache:p?.bypassCache,transform:y=>{const v=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.data)?y.data:[],f=pe(y?.total,v.length),x=pe(y?.page_size,u)||u;return{items:v,total:f,page:pe(y?.page,Number(m.page||1)),page_size:x,pages:y?.pages!==void 0?pe(y.pages):Math.max(1,Math.ceil(f/x))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listApiKeys:(m={},p)=>{const u=Math.min(dn,Math.max(1,Number(m.page_size||100))),g=$a({page:m.page??1,page_size:u,search:m.search,status:m.status,group_id:m.group_id});return c("user_list_api_keys",{query:g},{cacheKey:`api_keys:${JSON.stringify(g)}`,bypassCache:p?.bypassCache,transform:y=>{const v=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.keys)?y.keys:Array.isArray(y?.data)?y.data:[],f=pe(y?.total,v.length),x=pe(y?.page_size,u)||u;return{items:v,total:f,page:pe(y?.page,Number(m.page||1)),page_size:x,pages:y?.pages!==void 0?pe(y.pages):Math.max(1,Math.ceil(f/x))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listGroups:m=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:m?.bypassCache,transform:p=>Array.isArray(p)?p:Array.isArray(p?.groups)?p.groups:Array.isArray(p?.items)?p.items:Array.isArray(p?.data)?p.data:[],isEmpty:p=>!Array.isArray(p)||p.length===0}),getPlatformQuotas:m=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:m?.bypassCache,transform:p=>{if(Array.isArray(p))return{platform_quotas:p,quotas:p};const u=p&&typeof p=="object"?p:{},g=Array.isArray(u.platform_quotas)?u.platform_quotas:Array.isArray(u.quotas)?u.quotas:Array.isArray(u.items)?u.items:[];return{...u,platform_quotas:g}}}),getModelCatalog:(m={},p)=>{const u=$a({if_none_match:m.if_none_match});return c("user_get_model_catalog",Object.keys(u).length>0?{query:u}:{},{bypassCache:p?.bypassCache??!0})},fetchDailyUsageCurve:async m=>{const p="mcp:user_get_usage_stats(daily_curve)",u=br(m.start_date,m.end_date);if(u.length===0)return{status:"empty",data:{trend:[],start_date:m.start_date,end_date:m.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:p};const g=m.todayDateKey||Vt(i()),y=Math.min(hr,Math.max(1,Number(m.concurrency??hr)));let v=null,f=!1,x=!1,C=null,h=null;const N=await pn(u,y,async S=>{var E,U;const I=S<g,T=cn(S,m);if(I&&!m.bypassCache){const M=Ka(o,T);if(M!=null&&M.data)return x=!0,(!h||M.fetched_at>h)&&(h=M.fetched_at),{ok:!0,point:M.data}}if(v)return{ok:!1,error:v};const F=$a({start_date:S,end_date:S,timezone:m.timezone,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model}),k=await c("user_get_usage_stats",{query:F},{bypassCache:!0});if(k.status==="error"){if(((E=k.error)==null?void 0:E.http_status)===401?v=k.error:!C&&k.error&&(C=k.error),((U=k.error)==null?void 0:U.http_status)!==401){const M=Ka(o,T);if(M!=null&&M.data)return x=!0,{ok:!0,point:M.data}}return{ok:!1,error:k.error||{http_status:null,message:"Erro ao consultar dia"}}}const j=k.data||{},L={date:S,requests:pe(j.total_requests),input_tokens:pe(j.total_input_tokens),output_tokens:pe(j.total_output_tokens),cache_creation_tokens:pe(j.total_cache_creation_tokens),cache_read_tokens:pe(j.total_cache_read_tokens,pe(j.total_cache_tokens)),total_tokens:pe(j.total_tokens),cost:pe(j.total_cost),actual_cost:pe(j.total_actual_cost,pe(j.total_cost))},H=k.fetched_at||new Date(i()).toISOString();return f=!0,(!h||H>h)&&(h=H),un(o,T,{fetched_at:H,data:L,route:p}),{ok:!0,point:L}});if(v)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:v};const b=[];let w=0;for(const S of N)S.ok?b.push(S.point):w+=1;if(b.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:C||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const _={trend:b,start_date:m.start_date,end_date:m.end_date,granularity:"day"},A=b.some(S=>S.requests>0||S.total_tokens>0||S.actual_cost>0),$=h||new Date(i()).toISOString();return w>0&&!f?{status:"stale",data:_,fetched_at:$,source:"cache",route:p,error:C||void 0}:{status:A?"live":"empty",data:_,fetched_at:$,source:f?"mcp":x?"cache":"mcp",route:p,...C&&w>0?{error:C}:{}}},fetchPaginatedUsageLogs:async(m={},p={})=>{var u,g,y,v,f,x;const C="mcp:user_list_usage(paginated)",h=Math.min(dn,Math.max(1,Number(m.pageSize??dn))),N=Math.max(1,Number(m.maxPages??cc)),b=L=>c("user_list_usage",{query:$a({page:L,page_size:h,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,stream:m.stream})},{cacheKey:`usage_list_p${L}_${h}_${m.start_date||""}_${m.end_date||""}_${m.model||""}_${m.api_key_id||""}_${m.group_id||""}`,bypassCache:m.bypassCache,transform:H=>{const M=Array.isArray(H)?H:Array.isArray(H?.items)?H.items:Array.isArray(H?.data)?H.data:[],D=pe(H?.total,M.length),V=pe(H?.page_size,h)||h;return{items:M,total:D,page:pe(H?.page,L),page_size:V,pages:H?.pages!==void 0?pe(H.pages):Math.max(1,Math.ceil(D/V))}}}),w=[];let _=0,A=0,$=!1,S=null,E=!1;const U=await b(1);if(U.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:C,error:U.error};U.status==="stale"&&(E=!0),U.fetched_at&&(S=U.fetched_at);const I=Array.isArray((u=U.data)==null?void 0:u.items)?U.data.items:[];w.push(...I),A=1,typeof((g=U.data)==null?void 0:g.total)=="number"&&U.data.total>_&&(_=U.data.total);const T=typeof((y=U.data)==null?void 0:y.pages)=="number"&&U.data.pages>0?U.data.pages:_>0?Math.ceil(_/h):null;if(I.length>=h&&N>1&&(T===null||T>1)){const L=T!==null?Math.min(N,T):N,H=[];for(let M=2;M<=L;M++)H.push(M);if(H.length>0){const M=await pn(H,hr,D=>b(D));for(let D=0;D<M.length;D++){const V=M[D];if(V.status==="error"){if(((v=V.error)==null?void 0:v.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:C,error:V.error};$=!0;break}V.status==="stale"&&(E=!0),V.fetched_at&&(!S||V.fetched_at>S)&&(S=V.fetched_at);const ae=Array.isArray((f=V.data)==null?void 0:f.items)?V.data.items:[];if(w.push(...ae),A+=1,typeof((x=V.data)==null?void 0:x.total)=="number"&&V.data.total>_&&(_=V.data.total),ae.length<h)break}}}(_>w.length||T!==null&&T>N||A===N&&w.length>=N*h)&&($=!0);const F=Math.max(_,w.length);F>w.length&&($=!0);const k={items:w,total:F,pagesFetched:A,maxPages:N,pageSize:h,truncated:$,sampleSize:w.length,notice:$&&w.length>0?Us(w.length):null,byModel:Ls(w),byGroup:Ds(w,p),byApiKey:Ps(w,Vt(i())),byAgent:bo(w)},j=S||new Date(i()).toISOString();return w.length===0?{status:"empty",data:k,fetched_at:j,source:E?"cache":"mcp",route:C}:{status:E?"stale":"live",data:k,fetched_at:j,source:E?"cache":"mcp",route:C}}}}function qs(a){const t=String(a||"").trim().toLowerCase();return t?t.includes("openai")?"OpenAI":t.includes("anthropic")||t.includes("claude")?"Claude":t.includes("antigravity")?"Antigravity":t.includes("gemini")?"Gemini":t.includes("grok")?"Grok":a.replace(/^nexusmind_/,""):"Roteador local"}function mc(a){if(a.length===0)return null;const t=[...a].sort((e,o)=>e-o);return t[Math.floor(t.length/2)]}async function Rs(a,t={}){const e=t.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const s=await fo(a),d=Array.isArray(s?.recent_events)?s.recent_events:[];for(const l of d){const c=String(l.provider||"nexusmind_router").trim()||"nexusmind_router";let m=n.get(c);m||(m={id:c,label:qs(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,m)),m.total+=1,Number(l.status)>=200&&Number(l.status)<300&&(m.ok+=1);const p=Number(l.latency_ms);Number.isFinite(p)&&p>0&&m.latencies.push(p)}}catch{}try{const s=t.qualityBench??ja();for(const d of Object.values(s||{})){if(!d||typeof d!="object")continue;const l=String(d.group||"quality_bench").trim()||"quality_bench";let c=n.get(l);c||(c={id:l,label:qs(l),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(l,c)),c.total+=1,d.online&&d.toolCallOk!==!1&&(c.ok+=1),typeof d.latencyMs=="number"&&Number.isFinite(d.latencyMs)&&d.latencyMs>0&&c.latencies.push(d.latencyMs)}}catch{}const r=Array.from(n.values()).filter(s=>s.total>0).map(s=>({id:s.id,label:s.label,availabilityPct:Math.round(s.ok/s.total*1e3)/10,p50Ms:mc(s.latencies),requests:s.total,source:s.source})).sort((s,d)=>d.requests-s.requests),i=new Date(e()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function oa(a){if(typeof a!="string")return!1;const t=a.trim();return!(t.length<8||t.includes("***")||t.includes("...")||t.includes("\u2022\u2022"))}function gc(){try{const a=new URL(en),t=a.hostname.startsWith("api.")?a.hostname:`api.${a.hostname}`;return`${a.protocol}//${t}`}catch{return"https://api.nexusmind.digital"}}const ft=gc(),lt=`${ft}/v1`,Wa=`${ft}/v1beta`,Bs=`${ft}/antigravity/v1beta`;function Ga(a){return`${a}_API_KEY`}const _r=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-responses",piBaseUrl:lt,apiKeyEnv:Ga("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:ft,piApi:"anthropic-messages",piBaseUrl:ft,apiKeyEnv:Ga("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,nativeBaseUrl:Wa,piApi:"google-generative-ai",piBaseUrl:Wa,apiKeyEnv:Ga("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,nativeBaseUrl:Bs,piApi:"google-generative-ai",piBaseUrl:Bs,apiKeyEnv:Ga("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-completions",piBaseUrl:lt,apiKeyEnv:Ga("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),fc=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function qt(a,t){const e=String(a||"").trim().toLowerCase();if(e==="claude")return"anthropic";if(e==="xai")return"grok";if(e==="google"||e==="google-ai"||e==="vertex-gemini")return"gemini";if(e)return e;const o=String(t||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function Sr(a){return String(a||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function Co(a,t){const e=qt(a,t),o=_r[e];if(o)return o;const n=e==="custom"?String(t||"").trim()||"Grupo":e.charAt(0).toUpperCase()+e.slice(1),r=Sr(e==="custom"?t||"custom":e).toUpperCase();return{platformKey:e,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:lt,piApi:"openai-completions",piBaseUrl:lt,apiKeyEnv:Ga(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function No(a,t){const e=qt(a.platform,a.name),o=fc[e];if(o&&!t.has(o))return t.add(o),o;const n=Sr(a.name||e),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!t.has(r))return t.add(r),r;const i=`${r}_${a.id}`;return t.add(i),i}function vc(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"1x":`${Number(a.toFixed(2))}x`}function js(a){const t=Array.isArray(a.keys)?a.keys:[],e=a.rates&&typeof a.rates=="object"?a.rates:{},o=a.localKeys&&typeof a.localKeys=="object"?a.localKeys:{},n=new Map;for(const m of t)!m||typeof m.group_id!="number"||String(m.status||"active").toLowerCase()!=="active"||n.has(m.group_id)||n.set(m.group_id,m);const r=!!a.onlyKeyedGroups&&n.size>0,i=new Map;for(const m of Array.isArray(a.groups)?a.groups:[])if(m&&typeof m.id=="number"){if(r&&!n.has(m.id))continue;i.set(m.id,m)}for(const m of t)if(m!=null&&m.group&&typeof m.group.id=="number"){if(r&&!n.has(m.group.id))continue;i.has(m.group.id)||i.set(m.group.id,m.group)}const s={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},d=Array.from(i.values()).sort((m,p)=>{const u=s[qt(m.platform,m.name)]??99,g=s[qt(p.platform,p.name)]??99;return u!==g?u-g:String(m.name||"").localeCompare(String(p.name||""))}),l=new Set,c=[];for(const m of d){const p=No(m,l),u=Co(m.platform,m.name),g=n.get(m.id)||null,y=typeof o[p]=="string"?o[p].trim():"",v=typeof g?.key=="string"?g.key.trim():"",f=oa(v)?v:oa(y)?y:"",x=!!f,C=!!(g||x),h=String(m.name||u.label).trim()||u.label,N=C&&!x?`chave ${h} sem segredo neste computador`:null,b=String(m.status||"active").toLowerCase(),w=b==="active",_=w&&C;let A=null;w?C?N&&(A=N):A="Sem chave ativa vinculada a este grupo":A=`Grupo inativo na conta (${b})`;const $=e[String(m.id)],S=typeof $=="number"&&Number.isFinite($)&&$>0?$:typeof m.rate_multiplier=="number"&&Number.isFinite(m.rate_multiplier)&&m.rate_multiplier>0?m.rate_multiplier:1,E=h.toLowerCase().startsWith("nexusmind")?h:`NexusMind ${h}`;c.push({id:p,groupId:m.id,platformKey:u.platformKey,platformLabel:u.label,groupName:h,displayName:E,description:String(m.description||"").trim()||`Grupo ${h} (${u.label}) via NexusMind Gateway`,logoKey:u.logoKey,accentToken:u.accentToken,accentSoftToken:u.accentSoftToken,accentBorderToken:u.accentBorderToken,rateMultiplier:S,subscriptionType:String(m.subscription_type||"standard"),isExclusive:!!m.is_exclusive,status:b,hasActiveKey:C,hasLocalSecret:x,missingSecretWarning:N,enabled:_,disabledReason:A,activeKeyId:g?.id??null,activeKeyName:g?.name??null,defaultKey:f,defaultModel:u.defaultModel,defaultCtx:u.defaultCtx,defaultOut:u.defaultOut,engine:u.engine,baseUrl:u.baseUrl,nativeBaseUrl:u.nativeBaseUrl,piApi:u.piApi,piBaseUrl:u.piBaseUrl,apiKeyEnv:u.apiKeyEnv,isGenericPlatform:u.isGeneric,isOfflineFallback:!1})}return c}function Cr(a={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(t=>{const e=Co(t.platform,t.name),o=typeof a[t.id]=="string"?a[t.id].trim():"",n=oa(o);return{id:t.id,groupId:null,platformKey:e.platformKey,platformLabel:e.label,groupName:t.name,displayName:`NexusMind ${t.name}`,description:`${t.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:e.logoKey,accentToken:e.accentToken,accentSoftToken:e.accentSoftToken,accentBorderToken:e.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,hasLocalSecret:n,missingSecretWarning:n?null:`chave ${t.name} sem segredo neste computador`,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:n?o:"",defaultModel:e.defaultModel,defaultCtx:e.defaultCtx,defaultOut:e.defaultOut,engine:e.engine,baseUrl:e.baseUrl,nativeBaseUrl:e.nativeBaseUrl,piApi:e.piApi,piBaseUrl:e.piBaseUrl,apiKeyEnv:e.apiKeyEnv,isGenericPlatform:e.isGeneric,isOfflineFallback:!0}})}function Nr(a){const t={};for(const e of a)e!=null&&e.id&&(t[e.id]=e);return t}async function Mr(a,t){var e;const o=await t.getToken(),n=Ft(o,t.preferMcp);let r,i,s=null;if(n){const g=Et(a,{mcpUrl:t.mcpUrl,getToken:()=>o,storage:t.storage,timeoutMs:t.timeoutMs,now:t.now?()=>t.now().getTime():void 0}),[y,v]=await Promise.all([g.listGroups(),g.listApiKeys({page:1,page_size:100})]);r=y,i=v}else{const g=Gt(a,{baseUrl:t.baseUrl,getToken:()=>o,storage:t.storage,timeoutMs:t.timeoutMs,now:t.now}),[y,v,f]=await Promise.all([g.listAvailableGroups(),g.listApiKeys({page:1,page_size:100}),g.getUserGroupRates()]);r=y,i=v,s=f}const d=Array.isArray(r.data)?r.data:[],l=Array.isArray((e=i.data)==null?void 0:e.items)?i.data.items:[],c=s!=null&&s.data&&typeof s.data=="object"?s.data:null;if((r.status==="error"||r.status==="empty")&&d.length===0&&l.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_api_keys":"/groups/available",error:r.error||i.error};const m=t.onlyKeyedGroups!==void 0?t.onlyKeyedGroups:l.length>0,p=js({groups:d,keys:l,rates:c,localKeys:t.localKeys,onlyKeyedGroups:m}),u=r.status==="stale"||i.status==="stale";return{status:p.length===0?"empty":u?"stale":"live",data:p,fetched_at:r.fetched_at||i.fetched_at||(t.now?t.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_api_keys":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function Ks(a){const t={};for(const e of a)e!=null&&e.id&&(t[e.id]={id:e.id,groupName:e.groupName,platform:e.platformKey,engine:e.engine,api_key_env:e.apiKeyEnv,base_url:e.baseUrl,...e.nativeBaseUrl?{native_base_url:e.nativeBaseUrl}:{},display_name:e.displayName,description:e.description,default_ctx:e.defaultCtx,default_out:e.defaultOut,default_model:e.defaultModel,pi_api:e.piApi,pi_baseUrl:e.piBaseUrl,rate_multiplier:e.rateMultiplier,enabled:e.enabled,has_active_key:e.hasActiveKey,has_local_secret:e.hasLocalSecret,missing_secret_warning:e.missingSecretWarning});return t}const Ws=`
import json, os, sys

raw = sys.argv[1] if len(sys.argv) > 1 else "{}"
updates = json.loads(raw)
if not isinstance(updates, dict) or not updates:
    sys.exit(0)

explicit = os.environ.get("NEXUSMIND_AUTH_JSON_PATH")
if explicit:
    auth_paths = [explicit]
else:
    pi_dir = os.path.expanduser(os.environ.get("PI_CODING_AGENT_DIR") or "~/.pi/agent")
    auth_paths = list(dict.fromkeys([
        os.path.expanduser("~/.buzz/.pi/auth.json"),
        os.path.join(pi_dir, "auth.json"),
    ]))

clean = {}
for provider_id, secret in updates.items():
    pid = str(provider_id or "").strip()
    sec = str(secret or "").strip()
    if pid and sec:
        clean[pid] = sec

for auth_path in auth_paths:
    os.makedirs(os.path.dirname(auth_path), exist_ok=True)
    data = {}
    if os.path.exists(auth_path):
        try:
            with open(auth_path, "r", encoding="utf-8") as f:
                parsed = json.load(f)
                if isinstance(parsed, dict):
                    data = parsed
        except Exception:
            data = {}
    changed = False
    for pid, sec in clean.items():
        cur = data.get(pid)
        if not isinstance(cur, dict) or cur.get("key") != sec or cur.get("type") != "api_key":
            data[pid] = {"type": "api_key", "key": sec}
            changed = True
    if changed or not os.path.exists(auth_path):
        tmp_path = auth_path + ".tmp"
        fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        os.chmod(tmp_path, 0o600)
        os.replace(tmp_path, auth_path)
        os.chmod(auth_path, 0o600)
`;function Gs(a,t){const e={};if(!Array.isArray(a)||!Array.isArray(t))return e;const o=new Map;for(const n of t)if(n&&typeof n.id=="number"&&Number.isFinite(n.id)&&typeof n.provider_id=="string"){const r=n.provider_id.trim();r&&o.set(n.id,r)}for(const n of a){if(!n||typeof n!="object"||String(n.status??"active").trim().toLowerCase()!=="active")continue;const r=typeof n.group_id=="number"&&Number.isFinite(n.group_id)?n.group_id:null;if(r===null)continue;const i=o.get(r);if(!i)continue;const s=typeof n.key=="string"?n.key.trim():"";s&&(e[i]||(e[i]=s))}return e}function Ar(a,t){const e={};if(!t)return e;const o=a||{};for(const[n,r]of Object.entries(t)){const i=typeof r=="string"?r.trim():"";!n||!i||o[n]!==i&&(e[n]=i)}return e}async function Mo(a,t){var e;const o={};for(const[i,s]of Object.entries(t||{})){const d=String(i||"").trim(),l=typeof s=="string"?s.trim():"";d&&l&&(o[d]=l)}const n=Object.keys(o);if(n.length===0)return{written:0,providers:[]};if(!((e=a?.host)!=null&&e.spawn))throw new Error("ctx.host.spawn indispon\xEDvel para gravar segredos locais com 0600");const r=await a.host.spawn("python",{args:[Ws,JSON.stringify(o)]});return r&&r.exited&&await r.exited,{written:n.length,providers:n}}async function Vs(a){var t;const{apiClient:e,group:o,saveLocalKeys:n}=a,r=String(a.keyName||`Buzz ${o.name}`).trim()||`Buzz Grupo ${o.id}`,i=await e.createApiKey({name:r,group_id:o.id});if(i.status!=="live"||!i.data)return{ok:!1,providerId:o.provider_id,groupId:o.id,error:((t=i.error)==null?void 0:t.message)||`Falha ao criar chave para ${o.name}`};const s=typeof i.data.key=="string"?i.data.key.trim():"";return s?(await n({[o.provider_id]:s}),{ok:!0,keyId:i.data.id,keyName:i.data.name||r,providerId:o.provider_id,groupId:o.id}):{ok:!1,providerId:o.provider_id,groupId:o.id,error:"A API criou a chave, mas n\xE3o retornou o segredo."}}const Tr="nm_model_catalog_snapshot_v1",Hs=5*60*1e3,Qs=10*60*1e3,Va="chave sem segredo neste computador",$r="as mudan\xE7as nos modelos entram em vigor depois de reiniciar o Buzz";let zr=null;function Ao(a){zr=a}function Ir(){return zr}const hc=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function yc(a){if(typeof TextEncoder<"u")return new TextEncoder().encode(a);const t=[];for(let e=0;e<a.length;e++){let o=a.charCodeAt(e);o<128?t.push(o):o<2048?t.push(192|o>>6,128|o&63):t.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(t)}function bc(a){const t=yc(a),e=t.length*8,o=Math.ceil((t.length+9)/64)*64,n=new Uint8Array(o);n.set(t),n[t.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(e/4294967296),!1),r.setUint32(o-4,e>>>0,!1);let i=1779033703,s=3144134277,d=1013904242,l=2773480762,c=1359893119,m=2600822924,p=528734635,u=1541459225;const g=new Uint32Array(64);for(let y=0;y<o;y+=64){for(let _=0;_<16;_++)g[_]=r.getUint32(y+_*4,!1);for(let _=16;_<64;_++){const A=(g[_-15]>>>7|g[_-15]<<25)^(g[_-15]>>>18|g[_-15]<<14)^g[_-15]>>>3,$=(g[_-2]>>>17|g[_-2]<<15)^(g[_-2]>>>19|g[_-2]<<13)^g[_-2]>>>10;g[_]=g[_-16]+A+g[_-7]+$>>>0}let v=i,f=s,x=d,C=l,h=c,N=m,b=p,w=u;for(let _=0;_<64;_++){const A=(h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7),$=h&N^~h&b,S=w+A+$+hc[_]+g[_]>>>0,E=(v>>>2|v<<30)^(v>>>13|v<<19)^(v>>>22|v<<10),U=v&f^v&x^f&x,I=E+U>>>0;w=b,b=N,N=h,h=C+S>>>0,C=x,x=f,f=v,v=S+I>>>0}i=i+v>>>0,s=s+f>>>0,d=d+x>>>0,l=l+C>>>0,c=c+h>>>0,m=m+N>>>0,p=p+b>>>0,u=u+w>>>0}return[i,s,d,l,c,m,p,u].map(y=>y.toString(16).padStart(8,"0")).join("")}function Fr(a){if(a===null||typeof a!="object")return JSON.stringify(a);if(Array.isArray(a))return`[${a.map(e=>Fr(e)).join(",")}]`;const t=a;return`{${Object.keys(t).sort().map(e=>`${JSON.stringify(e)}:${Fr(t[e])}`).join(",")}}`}function Er(a){const t={keys:[...a.keys].sort((e,o)=>e.id-o.id).map(e=>({id:e.id,name:e.name,status:e.status,group_id:e.group_id,expires_at:e.expires_at})),groups:[...a.groups].sort((e,o)=>e.id-o.id||e.provider_id.localeCompare(o.provider_id)).map(e=>({id:e.id,provider_id:e.provider_id,name:e.name,platform:e.platform,rate_multiplier:e.rate_multiplier,has_key:e.has_key,has_local_secret:e.has_local_secret,accounts:e.accounts,models:[...e.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return bc(Fr(t))}function fa(a){if(a==null||a==="")return null;const t=Number(a);return Number.isFinite(t)?t:null}function Or(a,t=1){const e=Number(a);return Number.isFinite(e)&&e>0?e:t}function xc(a){const t=String(a||"").trim().toLowerCase();return t==="litellm"||t==="models.dev"||t==="openrouter"||t==="override"||t==="channel"||t==="none"?t:"none"}function kc(a,t){if(!a||typeof a!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:t};const e=xc(a.source),o=fa(a.input_per_mtok),n=fa(a.output_per_mtok),r=fa(a.cache_read_per_mtok),i=fa(a.cache_write_per_mtok),s=Or(a.effective_multiplier,t);return e==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:s}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:e,effective_multiplier:s}}function wc(a,t){const e=String(typeof a=="string"?a:a?.id||"").trim();if(!e)return null;const o=typeof a=="object"&&a!==null?a:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:e,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:kc(o.price,t),context_window:fa(o.context_window??o.contextWindow),max_output:fa(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function Xs(a){const t=new Map,e=new Map,o=new Map;if(!a)return{byProviderId:t,byGroupId:e,byKeyId:o};if(Array.isArray(a)){for(const n of a){const r=String(n?.secret||"").trim();r&&(n.providerId&&t.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&e.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:t,byGroupId:e,byKeyId:o}}for(const[n,r]of Object.entries(a)){const i=String(r||"").trim();i&&t.set(n.trim(),i)}return{byProviderId:t,byGroupId:e,byKeyId:o}}function Js(a,t){if(t&&String(t).trim())return String(t).trim();const e=String(a||"").trim();return e?e.length<=10?`${e.slice(0,3)}\u2026`:`${e.slice(0,6)}\u2026${e.slice(-4)}`:""}function Lr(a,t={}){const e=t.nowIso||new Date().toISOString(),o=Xs(t.localKeys),n=Array.isArray(a?.keys)?a.keys:[],r=Array.isArray(a?.groups)?a.groups:[],i=new Set,s=new Map,d=[...r].sort((u,g)=>Number(u?.id??0)-Number(g?.id??0));for(const u of d){const g=Number(u?.id);if(!Number.isFinite(g))continue;const y=typeof u?.provider_id=="string"&&u.provider_id.trim()?u.provider_id.trim():null;if(y&&!i.has(y))i.add(y),s.set(g,y);else{const v=No({id:g,name:String(u?.name||""),platform:String(u?.platform||"")},i);s.set(g,v)}}const l=n.filter(u=>u&&typeof u=="object").map(u=>{const g=Number(u.id),y=typeof u.group_id=="number"&&Number.isFinite(u.group_id)?u.group_id:null,v=y!==null?s.get(y):void 0,f=!!(o.byKeyId.has(g)||y!==null&&o.byGroupId.has(y)||v&&o.byProviderId.has(v));return{id:Number.isFinite(g)?g:0,name:String(u.name||"").trim()||`Chave #${g}`,status:String(u.status||"active").trim().toLowerCase(),key_hint:Js(null,u.key_hint),group_id:y,expires_at:typeof u.expires_at=="string"?u.expires_at:null,has_local_secret:f}}),c=new Map;for(const u of l){if(u.group_id===null)continue;const g=c.get(u.group_id)||[];g.push(u),c.set(u.group_id,g)}const m=d.filter(u=>u&&typeof u=="object").map(u=>{const g=Number(u.id),y=String(u.name||"").trim()||`Grupo #${g}`,v=qt(u.platform,y),f=s.get(g)||No({id:g,name:y,platform:v},i),x=Or(u.rate_multiplier,1),C=c.get(g)||[],h=C.some(T=>T.status==="active"),N=typeof u.has_key=="boolean"?u.has_key:h,b=!!(o.byProviderId.has(f)||o.byGroupId.has(g)||C.some(T=>T.has_local_secret)),w=N&&!b,_=w?Va:null,A=Array.isArray(u.models)?u.models:[],$=new Map;for(const T of A){const F=wc(T,x);F&&!$.has(F.id)&&$.set(F.id,F)}const S=u.endpoints&&typeof u.endpoints=="object"?u.endpoints:{},E={openai:typeof S.openai=="string"&&S.openai.trim()?S.openai.trim():lt,anthropic:typeof S.anthropic=="string"&&S.anthropic.trim()?S.anthropic.trim():ft,...typeof S.gemini=="string"&&S.gemini.trim()?{gemini:S.gemini.trim()}:v==="gemini"?{gemini:Wa}:{}},U=u.accounts&&typeof u.accounts=="object"?u.accounts:null,I=U?{active:Math.max(0,Number(U.active)||0),rate_limited:Math.max(0,Number(U.rate_limited)||0),error:Math.max(0,Number(U.error)||0)}:null;return{id:Number.isFinite(g)?g:0,provider_id:f,name:y,platform:v,rate_multiplier:x,has_key:N,has_local_secret:b,warning:_,needs_key_paste:w,endpoints:E,accounts:I,models:Array.from($.values()).sort((T,F)=>T.id.localeCompare(F.id)),keys:C}}),p=(typeof a?.hash=="string"&&a.hash.trim()?a.hash.trim():"")||Er({keys:l,groups:m});return{generated_at:typeof a?.generated_at=="string"&&a.generated_at.trim()?a.generated_at.trim():e,synced_at:e,hash:p,source:t.source??"mcp",keys:l,groups:m}}function Ha(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function _c(a,t){return a.input_per_mtok!==t.input_per_mtok||a.output_per_mtok!==t.output_per_mtok||a.cache_read_per_mtok!==t.cache_read_per_mtok||a.cache_write_per_mtok!==t.cache_write_per_mtok||a.source!==t.source}function Ys(a,t){if(!a){const f=t.groups.map(N=>({id:N.id,providerId:N.provider_id,name:N.name,modelCount:N.models.length})),x=t.keys.map(N=>({id:N.id,name:N.name,groupId:N.group_id})),C=t.groups.reduce((N,b)=>N+b.models.length,0),h=t.groups.reduce((N,b)=>N+b.models.filter(w=>!w.available).length,0);return{hasChanges:f.length>0||x.length>0||C>0,affectsPi:C>0||f.length>0,groupsAdded:f,groupsRemoved:[],keysAdded:x,keysRemoved:[],groupDiffs:[],totalModelsAdded:C,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:h}}const e=new Map;for(const f of a.groups)e.set(f.id,f);const o=new Map;for(const f of t.groups)o.set(f.id,f);const n=new Map;for(const f of a.keys)n.set(f.id,f);const r=new Map;for(const f of t.keys)r.set(f.id,f);const i=[],s=[],d=[],l=[],c=[];for(const f of t.keys)n.has(f.id)||d.push({id:f.id,name:f.name,groupId:f.group_id});for(const f of a.keys)r.has(f.id)||l.push({id:f.id,name:f.name,groupId:f.group_id});let m=0,p=0,u=0,g=0;for(const f of t.groups){const x=e.get(f.id);if(!x){i.push({id:f.id,providerId:f.provider_id,name:f.name,modelCount:f.models.length}),m+=f.models.length,g+=f.models.filter($=>!$.available).length;continue}const C=new Map;for(const $ of x.models)C.set($.id,$);const h=new Map;for(const $ of f.models)h.set($.id,$);const N=[],b=[],w=[],_=[],A=[];for(const $ of f.models){const S=C.get($.id);S?(_c(S.price,$.price)&&w.push({modelId:$.id,beforeInput:S.price.input_per_mtok,afterInput:$.price.input_per_mtok,beforeOutput:S.price.output_per_mtok,afterOutput:$.price.output_per_mtok}),S.available&&!$.available?_.push($.id):!S.available&&$.available&&A.push($.id)):(N.push($.id),$.available||_.push($.id))}for(const $ of x.models)h.has($.id)||b.push($.id);(N.length>0||b.length>0||w.length>0||_.length>0||A.length>0)&&(c.push({groupId:f.id,providerId:f.provider_id,groupName:f.name,modelsAdded:N,modelsRemoved:b,priceChanges:w,becameUnavailable:_,becameAvailable:A}),m+=N.length,p+=b.length,u+=w.length,g+=_.length)}for(const f of a.groups)o.has(f.id)||(s.push({id:f.id,providerId:f.provider_id,name:f.name}),p+=f.models.length);const y=i.length>0||s.length>0||d.length>0||l.length>0||c.length>0,v=i.length>0||s.length>0||m>0||p>0||u>0||c.some(f=>f.becameUnavailable.length>0||f.becameAvailable.length>0);return{hasChanges:y,affectsPi:v,groupsAdded:i,groupsRemoved:s,keysAdded:d,keysRemoved:l,groupDiffs:c,totalModelsAdded:m,totalModelsRemoved:p,totalPriceChanges:u,totalUnavailable:g}}function Zs(a){if(!a.hasChanges)return null;const t=[];for(const o of a.groupsAdded)t.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of a.groupsRemoved)t.push(`-grupo ${o.name}`);for(const o of a.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&t.push(`${o.groupName}: ${n.join(", ")}`)}if(t.length===0&&(a.keysAdded.length>0&&t.push(`+${a.keysAdded.length} ${a.keysAdded.length===1?"chave":"chaves"}`),a.keysRemoved.length>0&&t.push(`-${a.keysRemoved.length} ${a.keysRemoved.length===1?"chave":"chaves"}`)),t.length===0)return null;const e=t.join(" \xB7 ");return a.affectsPi?`${e} \u2014 ${$r}`:e}function el(a,t={}){const e=[];for(const o of a.groups){if(!o.models||o.models.length===0)continue;const n=qt(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||ft:o.endpoints.openai||lt,s=o.models.filter(l=>l.available!==!1).map(l=>{const c={id:l.id,name:l.name||l.id};return typeof l.context_window=="number"&&Number.isFinite(l.context_window)&&l.context_window>0&&(c.contextWindow=l.context_window),typeof l.max_output=="number"&&Number.isFinite(l.max_output)&&l.max_output>0&&(c.maxTokens=l.max_output),typeof l.reasoning=="boolean"&&(c.reasoning=l.reasoning),Array.isArray(l.thinking_levels)&&l.thinking_levels.length>0&&(c.thinkingLevels=[...l.thinking_levels]),Array.isArray(l.input)&&l.input.length>0&&(c.input=[...l.input]),l.price.source!=="none"&&l.price.input_per_mtok!==null&&l.price.output_per_mtok!==null&&(c.cost={input:l.price.input_per_mtok,output:l.price.output_per_mtok,...l.price.cache_read_per_mtok!==null?{cacheRead:l.price.cache_read_per_mtok}:{},...l.price.cache_write_per_mtok!==null?{cacheWrite:l.price.cache_write_per_mtok}:{}}),typeof l.tier=="string"&&l.tier.trim()&&(c.tier=l.tier.trim()),c});if(s.length===0)continue;const d=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;e.push({id:o.provider_id,name:d,api:r,baseUrl:i,models:s})}return{version:1,generatedAt:a.generated_at,source:t.sourceVersion||"nexusmind-buzz-plugin",providers:e}}function tl(a){const t={};for(const e of a.groups){if(!e.models||e.models.length===0)continue;const o=Co(e.platform,e.name),n=o.engine,r=n==="anthropic"?e.endpoints.anthropic||ft:e.endpoints.openai||lt,i=e.models.filter(d=>d.available!==!1).map(d=>{const l={name:d.id};return typeof d.context_window=="number"&&Number.isFinite(d.context_window)&&d.context_window>0&&(l.context_limit=d.context_window),d.price.source!=="none"&&d.price.input_per_mtok!==null&&d.price.output_per_mtok!==null&&(l.input_token_cost=d.price.input_per_mtok/1e6,l.output_token_cost=d.price.output_per_mtok/1e6),l});if(i.length===0)continue;const s=e.name.toLowerCase().startsWith("nexusmind")?e.name:`NexusMind ${e.name}`;t[`custom_${e.provider_id}`]={name:`custom_${e.provider_id}`,engine:n,display_name:s,description:`Grupo ${e.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return t}function al(a,t={}){return async({piCatalog:e,gooseProviders:o})=>{var n;if(!((n=a?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(t.piAgentDir||"~/.pi/agent/packages/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=t.gooseConfigDir||"~/.config/goose/custom_providers";let s=!1,d=!1;const l=[];try{await a.host.writeFile(r,`${JSON.stringify(e,null,2)}
`),s=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:l,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,m]of Object.entries(o)){const p=`${i.replace(/\/+$/,"")}/${c}.json`;await a.host.writeFile(p,`${JSON.stringify(m,null,2)}
`),l.push(p)}d=l.length>0}catch(c){return{piWritten:s,gooseWritten:!1,piPath:r,goosePaths:l,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:s,gooseWritten:d,piPath:r,goosePaths:l}}}function Sc(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Cc(a){if(!a)return null;try{const t=a.getItem(Tr);if(!t)return null;const e=JSON.parse(t);if(e&&typeof e=="object"&&typeof e.hash=="string"&&Array.isArray(e.groups))return e}catch{}return null}function Dr(a,t){if(a)try{a.setItem(Tr,JSON.stringify(t))}catch{}}async function Nc(a,t,e,o){var n,r,i,s;const[d,l]=await Promise.all([t.listApiKeys({page:1,page_size:100},{bypassCache:!0}),t.listGroups({bypassCache:!0})]),c=Array.isArray((n=d.data)==null?void 0:n.items)?d.data.items:[],m=Array.isArray(l.data)?l.data:[];if(d.status==="error"&&l.status==="error"&&c.length===0&&m.length===0)return{ok:!1,error:((r=d.error)==null?void 0:r.message)||((i=l.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const p=new Map;for(const h of m)h&&typeof h.id=="number"&&p.set(h.id,h);for(const h of c)h!=null&&h.group&&typeof h.group.id=="number"&&!p.has(h.group.id)?p.set(h.group.id,h.group):typeof h?.group_id=="number"&&!p.has(h.group_id)&&p.set(h.group_id,{id:h.group_id,name:h.name||`Grupo #${h.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const u=Xs(e),g=new Set,y=Array.from(p.values()).sort((h,N)=>h.id-N.id),v=[],f=[],x={};for(const h of y){const N=qt(h.platform,h.name),b=No(h,g),w=Or(h.rate_multiplier,1),_=c.filter(F=>F&&F.group_id===h.id);let A=u.byProviderId.get(b)||u.byGroupId.get(h.id)||"";const $=_.map(F=>{const k=String(F.status||"active").toLowerCase()==="active"&&typeof F.key=="string"&&F.key.trim()?F.key.trim():"",j=u.byKeyId.get(F.id)||k||A;k&&!x[b]&&(x[b]=k),!A&&j&&(A=j);const L={id:F.id,name:String(F.name||`Chave #${F.id}`),status:String(F.status||"active").toLowerCase(),key_hint:Js(F.key,F.key_hint),group_id:h.id,expires_at:typeof F.expires_at=="string"?F.expires_at:null,has_local_secret:!!j};return v.push(L),L}),S=$.some(F=>F.status==="active")||!!A,E=!!A,U=S&&!E,I=U?Va:null;let T=[];if(E&&(s=a?.host)!=null&&s.request)try{const F=await a.host.request({url:`${lt}/models`,method:"GET",headers:{Authorization:`Bearer ${A}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if(F.status>=200&&F.status<300&&F.body){const k=JSON.parse(F.body),j=Array.isArray(k?.data)?k.data:Array.isArray(k)?k:[],L=new Set;for(const H of j){const M=String(typeof H=="string"?H:H?.id||"").trim();!M||L.has(M)||(L.add(M),T.push({id:M,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:w},context_window:fa(H?.context_window??H?.context_length),max_output:fa(H?.max_output??H?.max_completion_tokens),input:Array.isArray(H?.input)?H.input:[],reasoning:typeof H?.reasoning=="boolean"?H.reasoning:null,available:!0}))}T.sort((H,M)=>H.id.localeCompare(M.id))}}catch{}f.push({id:h.id,provider_id:b,name:String(h.name||`Grupo #${h.id}`).trim(),platform:N,rate_multiplier:w,has_key:S,has_local_secret:E,warning:I,needs_key_paste:U,endpoints:{openai:lt,anthropic:ft,...N==="gemini"?{gemini:Wa}:{}},accounts:null,models:T,keys:$})}const C=Er({keys:v,groups:f});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:C,source:"fallback",keys:v,groups:f},discoveredSecrets:x}}function na(a){const t=a!==void 0?a:zr;return!t||!Array.isArray(t.groups)?[]:t.groups}function Qa(a,t){const e=na(t).find(o=>{if(typeof a=="number")return o.id===a;const n=String(a||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return e?e.models:[]}function Pr(a,t,e){const o=String(a||"").trim();if(!o)return null;if(t!=null&&t!==""){const n=Qa(t,e).find(r=>r.id===o);return n?n.price:null}for(const n of na(e)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function To(a,t={}){return(a||[]).map(e=>{var o,n,r;const i=Co(e.platform,e.name),s=e.keys.find(p=>p.status==="active")||e.keys[0]||null,d=typeof t[e.provider_id]=="string"?t[e.provider_id].trim():"",l=e.has_key,c=e.has_key?e.warning||null:"Sem chave ativa vinculada a este grupo",m=e.name.toLowerCase().startsWith("nexusmind")?e.name:`NexusMind ${e.name}`;return{id:e.provider_id,groupId:e.id,platformKey:i.platformKey,platformLabel:i.label,groupName:e.name,displayName:m,description:`Grupo ${e.name} (${i.label}) \xB7 ${e.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:e.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:e.has_key,enabled:l,disabledReason:c,activeKeyId:s?.id??null,activeKeyName:s?.name??null,defaultKey:d,defaultModel:((o=e.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=e.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=e.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:e.endpoints.openai||i.baseUrl,nativeBaseUrl:e.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?e.endpoints.anthropic||i.piBaseUrl:e.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1,hasLocalSecret:!!d,missingSecretWarning:e.needs_key_paste?e.warning||`chave ${e.name} sem segredo neste computador`:null}})}function ol(a,t={}){const e=t.storage!==void 0?t.storage:Sc(),o=t.staleMs??Hs,n=t.pollIntervalMs??Qs,r=t.now??(()=>Date.now()),i=t.targetWriter??al(a,{piAgentDir:t.piAgentDir,gooseConfigDir:t.gooseConfigDir}),s=t.mcpClient??Et(a,{mcpUrl:t.mcpUrl,getToken:t.getToken??(()=>null),storage:e,now:r});let d=Cc(e);d&&Ao(d);let l=null,c=null;const m=new Set,p=h=>{for(const N of m)try{N(h)}catch{}},u=()=>{if(!(d!=null&&d.synced_at))return!0;const h=Date.parse(d.synced_at);return Number.isFinite(h)?r()-h>=o:!0};async function g(h={}){var N,b,w;const _=!!h.force,A=h.reason??(_?"manual":"open");if(A==="open"&&!_&&d&&!u())return{status:"fresh",reason:A,source:"cache",unchanged:!0,filesWritten:!1,snapshot:d,diff:Ha(),banner:null,writeResult:null};const $=new Date(r()).toISOString(),S=t.getLocalKeys?await Promise.resolve(t.getLocalKeys()).catch(()=>({})):{},E=Array.isArray(S)?Object.fromEntries(S.filter(P=>P?.providerId&&P?.secret).map(P=>[String(P.providerId).trim(),String(P.secret).trim()])):{...S||{}},U=async P=>{var B;const re=Ar(E,P);if(Object.keys(re).length===0)return E;try{t.saveLocalKeys?await t.saveLocalKeys(re):(B=a?.host)!=null&&B.spawn&&await Mo(a,re),Object.assign(E,re)}catch{}return E},I=async P=>{if(!t.fetchAccountKeys||!Array.isArray(P)||P.length===0)return!1;const B=await t.fetchAccountKeys().catch(()=>null);if(!Array.isArray(B)||B.length===0)return!1;const re=Gs(B,P);return Object.keys(Ar(E,re)).length===0?!1:(await U(re),!0)},T=d,F=!_&&T!=null&&T.hash?T.hash:void 0;let k=null,j=!1;if(t.forceFallback)j=!0;else{const P=await s.getModelCatalog(F?{if_none_match:F}:{},{bypassCache:!0});if(P.status==="live"&&P.data){const B=P.data;if(B&&typeof B=="object"&&B.unchanged===!0&&T){const ge=await I(T.groups)?T.groups.map(ee=>{const oe=ee.has_local_secret||!!E[ee.provider_id],K=ee.has_key&&!oe;return{...ee,has_local_secret:oe,needs_key_paste:K,warning:K?Va:null}}):T.groups,ce={...T,groups:ge,synced_at:$};d=ce,Ao(ce),Dr(e,ce);const q={status:"unchanged",reason:A,source:"mcp",unchanged:!0,filesWritten:!1,snapshot:ce,diff:Ha(),banner:null,writeResult:null};return p(q),q}const re=Lr(B,{localKeys:S,nowIso:$,source:"mcp"});k=await I(re.groups)?Lr(B,{localKeys:E,nowIso:$,source:"mcp"}):re}else if(P.status==="error"&&pc((N=P.error)==null?void 0:N.http_status,(b=P.error)==null?void 0:b.message))j=!0;else{const B={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:T,diff:Ha(),banner:null,writeResult:null,error:((w=P.error)==null?void 0:w.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return p(B),B}}if(j){const P=await Nc(a,s,S,$);if(!P.ok){const B={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:T,diff:Ha(),banner:null,writeResult:null,error:P.error};return p(B),B}await U(P.discoveredSecrets),await I(P.snapshot.groups)||Object.keys(P.discoveredSecrets).length>0?k={...P.snapshot,groups:P.snapshot.groups.map(B=>{const re=B.has_local_secret||!!E[B.provider_id],ge=B.has_key&&!re;return{...B,has_local_secret:re,needs_key_paste:ge,warning:ge?Va:null}})}:k=P.snapshot}if(!k){const P={status:"error",reason:A,source:"none",unchanged:!0,filesWritten:!1,snapshot:T,diff:Ha(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return p(P),P}if(T&&T.hash===k.hash){const P={...T,synced_at:$};d=P,Ao(P),Dr(e,P);const B={status:"unchanged",reason:A,source:k.source,unchanged:!0,filesWritten:!1,snapshot:P,diff:Ha(),banner:null,writeResult:null};return p(B),B}const L=Ys(T,k),H=el(k,{sourceVersion:t.sourceVersion}),M=tl(k),D=await i({snapshot:k,piCatalog:H,gooseProviders:M});d=k,Ao(k),Dr(e,k);const V=Zs(L),ae={status:"updated",reason:A,source:k.source,unchanged:!1,filesWritten:!!(D!=null&&D.piWritten||D!=null&&D.gooseWritten),snapshot:k,diff:L,banner:V,writeResult:D,...D!=null&&D.error?{error:D.error}:{}};return p(ae),ae}function y(h={}){return l||(l=g(h).finally(()=>{l=null}),l)}function v(){return f(),y({force:!1,reason:"open"}),c=setInterval(()=>{y({force:!1,reason:"interval"})},n),()=>f()}function f(){c!==null&&(clearInterval(c),c=null)}function x(){return y({force:!0,reason:"key_change"})}function C(h){return m.add(h),()=>{m.delete(h)}}return{sync:y,startAutoRefresh:v,stopAutoRefresh:f,notifyKeyChanged:x,subscribe:C,isStale:u,getSnapshot:()=>d,groupsWithModels:()=>na(d),modelsByGroup:h=>Qa(h,d),priceOf:(h,N)=>Pr(h,N,d)}}const nl="https://nexusmind.digital/api/v1",rl="nexusmind_channel_monitor_v2_cache:",il=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Xa(a,t){const e=new URLSearchParams;if(a!=null&&a.range&&e.set("range",a.range),a!=null&&a.platforms&&a.platforms.length>0){const n=a.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&e.set("platform",n.join(","))}if(a!=null&&a.models&&a.models.length>0){const n=a.models.map(r=>r.trim()).filter(Boolean);n.length>0&&e.set("model",n.join(","))}if(a!=null&&a.group_ids&&a.group_ids.length>0){const n=a.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&e.set("group_id",n.join(","))}t&&e.set("group_by",t);const o=e.toString();return o?`?${o}`:""}function Mc(a){var t,e;try{const o=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,a);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function Ac(a,t,e){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,a,JSON.stringify({data:t,fetched_at:e}))}catch{}}function Tc(a){if(!a||!a.trim())return{ok:!1,error:"Resposta vazia do gateway"};let t;try{t=JSON.parse(a)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(t&&typeof t=="object"&&"code"in t){if(t.code!==0){const e=t.message||t.reason||`Erro API (code=${t.code})`;return{ok:!1,error:String(e)}}return{ok:!0,data:t.data}}return{ok:!0,data:t}}async function $o(a,t,e,o,n,r){var i;const s=(r!=null&&r.now?r.now():new Date).toISOString(),d=`${(r?.baseUrl||nl).replace(/\/+$/,"")}/channel-monitor-v2/${e}${o}`,l=r?.useCache!==!1,c=`${rl}${e}${o}`,m=(g,y)=>{if(l){const v=Mc(c);if(v&&v.data!==null&&v.data!==void 0)return{status:"stale",data:v.data,fetched_at:v.fetched_at,http_status:y,error:g,source:"cache"}}return{status:"error",data:null,fetched_at:s,http_status:y,error:g,source:"none"}},p=String(t||"").trim();if(!p)return m("Token de autentica\xE7\xE3o ausente");const u=a?.host;if(!u||typeof u.request!="function")return m("ctx.host.request indispon\xEDvel neste runtime");try{const g=await u.request({url:d,method:"GET",headers:{Authorization:`Bearer ${p}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),y=Number(g?.status||0),v=typeof g?.body=="string"?g.body:"";if(y<200||y>=300){let C=`HTTP ${y||"ERR"}`;try{const h=v?JSON.parse(v):null,N=h?.message||((i=h?.error)==null?void 0:i.message)||h?.reason;N&&(C=`HTTP ${y}: ${String(N)}`)}catch{}return m(C,y||void 0)}const f=Tc(v);if(!f.ok)return m(f.error,y);const x=f.data;return x==null||n(x)?{status:"empty",data:x??null,fetched_at:s,http_status:y,source:"channel-monitor-v2"}:(l&&Ac(c,x,s),{status:"live",data:x,fetched_at:s,http_status:y,source:"channel-monitor-v2"})}catch(g){const y=g!=null&&g.message?String(g.message):String(g||"Falha de rede");return m(y)}}function $c(a){var t,e,o,n,r,i;if(!a||typeof a!="object")return!0;const s=Array.isArray(a.trend)&&a.trend.length>0,d=a.metrics,l=typeof d?.success_rate=="number"&&(d.success_rate>0||typeof d.error_rate=="number"&&d.error_rate>0),c=((t=d?.ttft)==null?void 0:t.p50_ms)!==null&&((e=d?.ttft)==null?void 0:e.p50_ms)!==void 0||((o=d?.duration)==null?void 0:o.p50_ms)!==null&&((n=d?.duration)==null?void 0:n.p50_ms)!==void 0,m=((r=a.health)==null?void 0:r.score)!==null&&((i=a.health)==null?void 0:i.score)!==void 0;return!s&&!l&&!c&&!m}async function sl(a,t,e,o){const n=Xa(e);return $o(a,t,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function ll(a,t,e,o){const n=Xa(e);return $o(a,t,"snapshot",n,$c,o)}async function Ur(a,t,e,o){const n=Xa(e);return $o(a,t,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function dl(a,t,e,o="platform_model",n){const r=Xa(e,o);return $o(a,t,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function ul(a,t,e,o){const n=Xa(e);return $o(a,t,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function qr(a,t,e,o="platform_model",n){if(tn(t)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,s,d,l]=await Promise.all([sl(a,t,e,n),ll(a,t,e,n),Ur(a,t,e,n),dl(a,t,e,o,n),ul(a,t,e,n)]);return{dimensions:r,snapshot:i,models:s,matrix:d,errors:l}}function va(a){if(typeof a!="number"||!Number.isFinite(a))return null;const t=a<=1&&a>=0?a*100:a;return Math.max(0,Math.min(100,t))}function Rr(a){const t=va(a);return t===null?"\u2014":`${t.toFixed(1)}%`}function Br(a){const t=va(a);return t===null?"\u2014":`${t.toFixed(2)}%`}function ht(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toFixed(2)}s`:`${Math.round(a)}ms`}function mn(a,t=Date.now()){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function cl(a,t){var e,o,n,r,i,s;const d=t||{},l=new Map;for(const[p,u]of Object.entries(d))u&&u.model&&(l.set(p.toLowerCase(),u),l.set(u.model.toLowerCase(),u));const c=new Set,m=[];for(const p of a||[]){if(!(p!=null&&p.model))continue;const u=d[p.model]||l.get(p.model.toLowerCase())||null;u!=null&&u.model&&c.add(u.model.toLowerCase());const g=p.metrics,y=typeof g?.success_rate=="number"&&(g.success_rate>0||typeof g.error_rate=="number"&&g.error_rate>0||g.request_count>0);m.push({key:`${p.platform||"unknown"}::${p.model}`,platform:p.platform||"\u2014",model:p.model,availabilityPct:y?va(g.success_rate):null,errorRatePct:y?va(g.error_rate):null,ttftP50Ms:typeof((e=g?.ttft)==null?void 0:e.p50_ms)=="number"?g.ttft.p50_ms:null,ttftP95Ms:typeof((o=g?.ttft)==null?void 0:o.p95_ms)=="number"?g.ttft.p95_ms:null,durationP50Ms:typeof((n=g?.duration)==null?void 0:n.p50_ms)=="number"?g.duration.p50_ms:null,durationP95Ms:typeof((r=g?.duration)==null?void 0:r.p95_ms)=="number"?g.duration.p95_ms:null,healthBand:((i=p.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((s=p.health)==null?void 0:s.score)=="number"?p.health.score:null,hasGatewayData:!0,bench:u})}for(const p of Object.values(d))p!=null&&p.model&&(c.has(p.model.toLowerCase())||m.push({key:`bench::${p.model}`,platform:p.group?p.group.replace(/^nexusmind_/,""):"local",model:p.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:p}));return m}function pl(a){const t=a.platform||"unknown";return a.group_name?`${t} \xB7 ${a.group_name}`:a.group_id?`${t} #${a.group_id}`:t}function ml(a){const t=new Set,e=new Set,o={};for(const n of a?.items||[]){const r=pl(n),i=n.model||"(todos)";t.add(r),e.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(t).sort((n,r)=>n.localeCompare(r)),models:Array.from(e).sort((n,r)=>n.localeCompare(r)),cells:o}}const gl="overview_snapshot_v1";function fl(a){const t=Os(a,gl);return t!=null&&t.data?{snapshot:t.data,fetched_at:t.fetched_at}:null}function jr(a,t){wr(a,gl,t,t.generatedAt,"overview:snapshot")}const zc=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],Ic=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function We(a){if(typeof a=="number"&&Number.isFinite(a))return a;if(typeof a=="string"&&a.trim()!==""){const t=Number(a);if(Number.isFinite(t))return t}return null}function za(a){const t=We(a);if(t===null)return"\u2014";const e=Math.abs(t),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e);return t<0?`-US$ ${o}`:`US$ ${o}`}function ra(a){const t=We(a);return t===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(t))}function gn(a){const t=We(a);if(t===null)return"\u2014";const e=Math.abs(t),o=t<0?"-":"";return e>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(e/1e6)}M`:e>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(e/1e3)}k`:ra(t)}function fn(a){const t=We(a);return t===null||t<0?"\u2014":t>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(t/1e3)} s`:`${Math.round(t)} ms`}function zo(a,t=1){const e=We(a);return e===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t}).format(e)}%`}function Kr(a){const t=a.getUTCDate(),e=zc[a.getUTCMonth()]??"";return`${t} de ${e}`}function Fc(a){const t=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(a||"").trim());if(!t)return String(a||"");const e=Number(t[3]),o=Number(t[2])-1,n=Ic[o]??t[2];return`${e} ${n}`}function vl(a){const t=new Date(a),e=t.getUTCFullYear(),o=String(t.getUTCMonth()+1).padStart(2,"0"),n=String(t.getUTCDate()).padStart(2,"0");return`${e}-${o}-${n}`}function Ec(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(a);if(!e)return a;const o=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3]));return vl(o+t*864e5)}function Ia(a,t){const e=t?.http_status??null,o=String(t?.message||"").trim();return Ta(e,o)||o===Tt?Tt:e===403?`N\xE3o foi poss\xEDvel carregar ${a}: sem permiss\xE3o (HTTP 403).`:typeof e=="number"&&e>0?`N\xE3o foi poss\xEDvel carregar ${a}: HTTP ${e}.`:o?`N\xE3o foi poss\xEDvel carregar ${a}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${a}.`}function Wr(a,t){if(!Array.isArray(a)||a.length===0)return[];const e=new Map;for(const o of a){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>t)continue;const r=Math.max(0,We(o.actual_cost)??We(o.cost)??0),i=Math.max(0,We(o.total_tokens)??(We(o.input_tokens)??0)+(We(o.output_tokens)??0)),s=Math.max(0,We(o.requests)??0),d=e.get(n);d?(d.cost+=r,d.tokens+=i,d.requests+=s):e.set(n,{date:n,labelShort:Fc(n),cost:r,tokens:i,requests:s,isPartialToday:n===t})}return Array.from(e.values()).sort((o,n)=>o.date.localeCompare(n.date))}function Gr(a,t,e=7){const o=a.filter(p=>!p.isPartialToday&&p.date<t).sort((p,u)=>p.date.localeCompare(u.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,e)),r=n.length,i=n.reduce((p,u)=>p+u.cost,0),s=n.reduce((p,u)=>p+u.tokens,0),d=n.reduce((p,u)=>p+u.requests,0),l=i/r,c=s/r,m=d/r;return{avgDailyCost:l,avgDailyTokens:c,avgDailyRequests:m,completeDaysUsed:r,hasHistory:l>0}}function Vr(a,t,e=Date.now()){if(a===null||!Number.isFinite(a))return{days:null,avgDailyCost:t,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(t===null||!Number.isFinite(t)||t<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,a)/t,n=Math.floor(o),r=za(t);if(n<=0)return{days:0,avgDailyCost:t,estimatedDateLabel:Kr(new Date(e)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(e+n*864e5),s=Kr(i),d=n===1?"dia":"dias";return{days:n,avgDailyCost:t,estimatedDateLabel:s,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${ra(n)} ${d} \u2014 at\xE9 ${s}.`,hasHistory:!0}}const Oc=2*60*60*1e3,Lc=24*60*60*1e3;function Fa(a,t,e=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<Oc)return{pct:null,label:"",tone:"neutral"};if(a===null||t===null||!Number.isFinite(a)||!Number.isFinite(t)||t<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/Lc),s=t*i;if(s<=0)return{pct:null,label:"",tone:"neutral"};const d=(a-s)/s*100,l=Math.round(d),c=`${l>0?"+":l<0?"\u2212":""}${Math.abs(l)}% contra o mesmo hor\xE1rio`;let m="neutral";return e?m=l<=0?"ok":"warn":m=l>=0?"ok":"warn",{pct:d,label:c,tone:m}}function Hr(a){var t,e,o;const n=new Map,r=(u,g)=>{const y=String(g||u).trim()||u,v=y.toLowerCase();let f=n.get(v);return f||(f={id:u,name:y,costUsd:0,requests:0,tokens:0},n.set(v,f)),f};if(Array.isArray(a.snapshotGroups)&&a.snapshotGroups.length>0)for(const u of a.snapshotGroups){const g=String(u.group_name||(u.group_id?`Grupo #${u.group_id}`:"Sem grupo")).trim(),y=r(String(u.group_id??g),g);y.costUsd+=Math.max(0,We(u.actual_cost)??We(u.cost)??0),y.requests+=Math.max(0,We(u.requests)??0),y.tokens+=Math.max(0,We(u.total_tokens)??0)}else if(Array.isArray(a.apiKeys)&&a.apiKeys.length>0&&(t=a.apiKeysUsage)!=null&&t.stats)for(const u of a.apiKeys){const g=String(((e=u.group)==null?void 0:e.name)||(u.group_id?`Grupo #${u.group_id}`:u.name||`Chave #${u.id}`)),y=r(String(u.group_id??u.id),g),v=a.apiKeysUsage.stats[String(u.id)];v&&(y.costUsd+=Math.max(0,We(v.total_actual_cost)??0))}if(Array.isArray(a.catalogGroups))for(const u of a.catalogGroups){const g=String(u?.name||"").trim();g&&r(String(u.id??u.provider_id??g),g)}if(Array.isArray(a.apiKeys))for(const u of a.apiKeys)(o=u.group)!=null&&o.name&&r(String(u.group_id??u.group.id??u.group.name),u.group.name);if(Array.isArray(a.availableChannels))for(const u of a.availableChannels){const g=String(u.name||u.platform||"").trim();g&&r(String(u.id??g),g)}const i=Array.from(n.values()).sort((u,g)=>g.costUsd!==u.costUsd?g.costUsd-u.costUsd:u.name.localeCompare(g.name)),s=i.reduce((u,g)=>u+g.costUsd,0),d=i.map(u=>{const g=u.costUsd<=0&&u.requests<=0,y=s>0?u.costUsd/s*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":u.requests>0?`${ra(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),l=new Map;if(Array.isArray(a.snapshotModels))for(const u of a.snapshotModels){const g=String(u.model||"").trim();if(!g)continue;const y=g.toLowerCase();let v=l.get(y);v||(v={id:g,name:g,costUsd:0,requests:0,tokens:0},l.set(y,v)),v.costUsd+=Math.max(0,We(u.actual_cost)??We(u.cost)??0),v.requests+=Math.max(0,We(u.requests)??0),v.tokens+=Math.max(0,We(u.total_tokens)??0)}const c=Array.from(l.values()).sort((u,g)=>g.costUsd!==u.costUsd?g.costUsd-u.costUsd:u.name.localeCompare(g.name)),m=c.reduce((u,g)=>u+g.costUsd,0),p=c.map(u=>{const g=u.costUsd<=0&&u.requests<=0,y=m>0?u.costUsd/m*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:y,unused:g,subtitle:g?"sem uso":u.requests>0?`${ra(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:d,models:p,totalGroupCostUsd:s,totalModelCostUsd:m}}function Dc(a,t){const e=String(a||"").toLowerCase();return e==="critical"||e==="error"?"err":e==="warning"||e==="degraded"?"warn":e==="healthy"||e==="ok"?"ok":typeof t=="number"?t<95?"err":t<99?"warn":"ok":"ok"}function hl(a){return a==="err"?"Cr\xEDtico":a==="warn"?"Inst\xE1vel":"Est\xE1vel"}function Pc(a,t,e,o){const n=a.toLowerCase();if(Array.isArray(t)&&t.length>0){for(const i of t){if(i.ignored)continue;const s=(i.details||[]).find(d=>d.platform&&d.platform.toLowerCase()===n);if(s){const d=s.status_code?`HTTP ${s.status_code}`:"",l=i.category||"erro upstream";return d?`${l} (${d})`:l}}const r=t.find(i=>!i.ignored);if(r&&e!==null&&e>0)return`${r.category} (${zo(va(r.rate),1)})`}return e!==null&&e>=1?`Taxa de erro elevada (${zo(e,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${fn(o)})`:null}function yl(a){var t,e,o,n,r,i,s,d,l,c,m,p,u,g,y,v,f,x;if(!a)return[];const C=((e=(t=a.errors)==null?void 0:t.data)==null?void 0:e.items)||[],h=((n=(o=a.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],N=((i=(r=a.models)==null?void 0:r.data)==null?void 0:i.items)||[],b=new Map,w={ok:0,warn:1,err:2},_=(A,$,S,E,U,I,T,F)=>{const k=$.toLowerCase(),j=Math.max(1,E||1),L=va(U),H=va(I),M=Dc(F,L);let D=b.get(k);D||(D={id:A,name:$,platform:S,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:M},b.set(k,D)),D.weightSum+=j,L!==null&&(D.successWeighted+=L*j),H!==null&&(D.errorWeighted+=H*j),typeof T=="number"&&Number.isFinite(T)&&D.ttftValues.push(T),w[M]>w[D.worstTone]&&(D.worstTone=M)};if(h.length>0)for(const A of h){const $=A.group_name||A.platform||"Grupo";_(String(A.group_id??A.platform??$),$,A.platform||$,((s=A.metrics)==null?void 0:s.request_count)||0,(d=A.metrics)==null?void 0:d.success_rate,(l=A.metrics)==null?void 0:l.error_rate,(m=(c=A.metrics)==null?void 0:c.ttft)==null?void 0:m.p50_ms,(p=A.health)==null?void 0:p.overall)}else if(N.length>0)for(const A of N){const $=A.platform||"Gateway";_($,$,$,((u=A.metrics)==null?void 0:u.request_count)||0,(g=A.metrics)==null?void 0:g.success_rate,(y=A.metrics)==null?void 0:y.error_rate,(f=(v=A.metrics)==null?void 0:v.ttft)==null?void 0:f.p50_ms,(x=A.health)==null?void 0:x.overall)}return Array.from(b.values()).map(A=>{const $=A.weightSum>0?A.successWeighted/A.weightSum:null,S=A.weightSum>0?A.errorWeighted/A.weightSum:null,E=A.ttftValues.length>0?A.ttftValues.reduce((I,T)=>I+T,0)/A.ttftValues.length:null,U=A.worstTone!=="ok"?Pc(A.platform,C,S,E):null;return{id:A.id,name:A.name,tone:A.worstTone,statusLabel:hl(A.worstTone),availabilityPct:$,ttftP50Ms:E,errorRatePct:S,cause:U}}).sort((A,$)=>w[$.tone]!==w[A.tone]?w[$.tone]-w[A.tone]:A.name.localeCompare($.name))}function Qr(a){if(!a||typeof a!="object")return a;const t=a.host;return!t||typeof t.request!="function"?a:{...a,host:{...t,request:e=>t.request(e)}}}function yt(a,t){const e=t instanceof Error?t.message:String(t||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:a,error:{http_status:null,message:e}}}function Xr(a,t){return{status:a.status,data:a.data?t(a.data):null,fetched_at:a.fetched_at,source:a.source,route:a.route,error:a.error}}function Uc(a){return a.map(t=>{const e=t.availabilityPct,o=e===null?"ok":e<95?"err":e<99?"warn":"ok",n=e!==null?Math.max(0,Math.round((100-e)*10)/10):null;return{id:t.id,name:t.label,tone:o,statusLabel:hl(o),availabilityPct:e,ttftP50Ms:t.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${zo(n,1)}`:null}})}async function qc(a,t,e,o,n,r){var i,s,d,l;const c=Et(a,{mcpUrl:t.mcpUrl,getToken:()=>r,storage:t.storage,now:()=>e,userAgent:"BuzzDesktop/3.0"}),m=xr(),[p,u,g,y,v,f,x]=await Promise.all([c.getProfile().catch(B=>yt("mcp:user_get_profile",B)),c.getDashboard().catch(B=>yt("mcp:user_get_dashboard",B)),c.fetchDailyUsageCurve({start_date:n,end_date:o,timezone:m,todayDateKey:o}).catch(B=>yt("mcp:user_get_usage_stats",B)),c.listGroups().catch(B=>yt("mcp:user_list_groups",B)),c.listApiKeys({page:1,page_size:100}).catch(B=>yt("mcp:user_list_api_keys",B)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,timezone:m,maxPages:t.usageMaxPages??5,pageSize:100}).catch(B=>yt("mcp:user_list_usage",B)),Rs(a,{now:()=>e}).catch(B=>yt("local:router-telemetry",B))]),C=We((i=p.data)==null?void 0:i.balance),h=C!==null&&p.data?Xr(p,B=>{var re;return{balanceUsd:C,username:B.username??null,email:B.email??null,activeApiKeys:We(((re=u.data)==null?void 0:re.active_api_keys)??B.active_api_keys)}}):p.status==="error"?{status:"error",data:null,fetched_at:p.fetched_at,source:p.source,route:p.route,error:p.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:p.fetched_at,source:p.source,route:"mcp:user_get_profile"},N=Wr((s=g.data)==null?void 0:s.trend,o),b=Gr(N,o,7),w=Vr(((d=h.data)==null?void 0:d.balanceUsd)??null,b.avgDailyCost,e),_=g.status==="error"&&N.length===0?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:N.length===0&&g.status==="live"?"empty":g.status,data:{points:N,average7d:b,runway:w},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error},A=N.find(B=>B.isPartialToday)??null,$=u.status==="error"&&!A?{status:"error",data:null,fetched_at:u.fetched_at,source:u.source,route:u.route,error:u.error}:(()=>{const B=u.data,re=We(B?.today_actual_cost)??We(B?.today_cost)??(A?A.cost:null),ge=We(B?.today_tokens)??(A?A.tokens:null),ce=We(B?.today_requests)??(A?A.requests:null),q=We(B?.average_duration_ms);return{status:u.status==="error"?"stale":u.status,data:{costUsd:re,tokens:ge,requests:ce,ttftMs:q,costDelta:Fa(re,b.avgDailyCost,!0,e),tokensDelta:Fa(ge,b.avgDailyTokens,!0,e),requestsDelta:Fa(ce,b.avgDailyRequests,!0,e)},fetched_at:u.fetched_at??_.fetched_at,source:u.source,route:u.route,error:u.error}})(),S=na(t.catalogSnapshot??Ir()),E={},U=[];for(const B of S)typeof B.id=="number"&&B.name&&(E[B.id]=B.name);for(const B of Array.isArray(y.data)?y.data:[])B&&typeof B.id=="number"&&B.name&&!E[B.id]&&(E[B.id]=String(B.name)),B&&(B.name||B.platform)&&U.push({name:String(B.name||B.platform),description:String(B.description||""),platforms:[]});const I=Array.isArray((l=v.data)==null?void 0:l.items)?v.data.items:[],T=f.data,F=(T?.byGroup||[]).map(B=>({group_id:B.group_id??0,group_name:B.group_id&&E[B.group_id]||B.group_name,requests:B.requests,total_tokens:B.total_tokens,cost:B.cost,actual_cost:B.actual_cost})),k=T?.byModel||[],j={...Hr({snapshotGroups:F,snapshotModels:k,apiKeys:I,availableChannels:U,catalogGroups:S}),sampleNotice:T?.notice??null},L=j.groups.length>0||j.models.length>0,H=f.status==="error"&&!L?{status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error}:{status:L?f.status==="error"?"stale":f.status:"empty",data:j,fetched_at:f.fetched_at??y.fetched_at,source:f.source!=="none"?f.source:y.source,route:"mcp:user_list_usage",error:f.error},M=Array.isArray(x.data)?x.data:[],D=Uc(M),V={status:D.length>0?"live":"empty",data:D,fetched_at:x.fetched_at,source:D.length>0?"mcp":"none",route:"local:router-telemetry"};let ae;if(f.status==="error"&&!T)ae={status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error};else{const B=T?.byAgent??bo([]),re=B.totals.attributed_requests>0;ae={status:re?f.status==="stale"?"stale":"live":"empty",data:{report:B,hasAttributedAgents:re,sampleNotice:T?.notice??null},fetched_at:f.fetched_at,source:f.source,route:"mcp:user_list_usage",error:f.error}}const P={generatedAt:new Date(e).toISOString(),todayDateKey:o,balance:h,trend:_,today:$,money:H,health:V,agents:ae};return jr(t.storage,P),P}async function bl(a,t){var e,o,n,r,i,s,d,l,c,m,p,u,g,y;const v=t.nowMs??Date.now(),f=vl(v),x=Ec(f,-29),C=String(t.token||"").trim();if(!t.client&&Ft(C,t.preferMcp))return qc(a,t,v,f,x,C);const h=t.client??Gt(a,{getToken:()=>C,baseUrl:t.baseUrl,storage:t.storage,now:()=>new Date(v),userAgent:"BuzzDesktop/3.0"}),N=Qr(a),b=t.channelMonitorFetcher??qr,[w,_,A,$,S,E,U,I]=await Promise.all([h.getUserProfile().catch(X=>yt("/user/profile",X)),h.getWalletBalance().catch(X=>yt("/wallet/balance",X)),h.getDashboardStats().catch(X=>yt("/usage/dashboard/stats",X)),h.getDashboardSnapshotV2({start_date:x,end_date:f,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(X=>yt("/usage/dashboard/snapshot-v2",X)),h.listApiKeys({page:1,page_size:100}).catch(X=>yt("/keys",X)),h.listAvailableChannels().catch(X=>yt("/groups/available",X)),h.listUsage({start_date:x,end_date:f,page:1,page_size:200}).catch(X=>yt("/usage",X)),b(N,C,{range:"24h"},"platform_group_model").catch(X=>({__error:X}))]);let T=null;($.status==="error"||!$.data||!Array.isArray($.data.trend))&&(T=await h.getDashboardTrend({start_date:x,end_date:f,granularity:"day"}).catch(()=>null));const F=Array.isArray((e=S.data)==null?void 0:e.items)?S.data.items:[];let k=null;if((!((o=$.data)!=null&&o.groups)||$.data.groups.length===0)&&F.length>0){const X=F.map(ne=>ne.id).filter(ne=>typeof ne=="number"&&ne>0).slice(0,100);if(X.length>0){const ne=await h.getApiKeysUsage(X).catch(()=>null);ne!=null&&ne.data&&(k=ne.data)}}let j;const L=We((n=w.data)==null?void 0:n.balance),H=We((r=_.data)==null?void 0:r.balance_usd);L!==null&&w.data?j=Xr(w,X=>({balanceUsd:L,username:X.username??null,email:X.email??null,activeApiKeys:We(X.active_api_keys)})):H!==null&&_.data?j=Xr(_,()=>{var X,ne,me;return{balanceUsd:H,username:((X=w.data)==null?void 0:X.username)??null,email:((ne=w.data)==null?void 0:ne.email)??null,activeApiKeys:We((me=w.data)==null?void 0:me.active_api_keys)}}):w.status==="error"?j={status:"error",data:null,fetched_at:w.fetched_at,source:w.source,route:w.route,error:w.error}:_.status==="error"?j={status:"error",data:null,fetched_at:_.fetched_at,source:_.source,route:_.route,error:_.error}:j={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:w.fetched_at??_.fetched_at,source:w.source,route:"/user/profile"};const M=(i=$.data)!=null&&i.trend&&$.data.trend.length>0?$.data.trend:((s=T?.data)==null?void 0:s.trend)??null,D=(d=$.data)!=null&&d.trend&&$.data.trend.length>0?$:T??$;Array.isArray(M)&&M.length>0&&kr(t.storage,M,{},D.fetched_at||new Date(v).toISOString(),D.route);const V=Wr(M,f),ae=Gr(V,f,7),P=Vr(((l=j.data)==null?void 0:l.balanceUsd)??null,ae.avgDailyCost,v),B=D.status==="error"&&V.length===0?{status:"error",data:null,fetched_at:D.fetched_at,source:D.source,route:D.route,error:D.error}:{status:V.length===0&&D.status==="live"?"empty":D.status,data:{points:V,average7d:ae,runway:P},fetched_at:D.fetched_at,source:D.source,route:D.route,error:D.error},re=V.find(X=>X.isPartialToday)??null,ge=A.status==="error"&&!re?{status:"error",data:null,fetched_at:A.fetched_at,source:A.source,route:A.route,error:A.error}:(()=>{var X,ne,me,de;const he=A.data,Fe=We(he?.today_actual_cost)??We(he?.today_cost)??(re?re.cost:null),Oe=We(he?.today_tokens)??(re?re.tokens:null),De=We(he?.today_requests)??(re?re.requests:null),G=(I&&!I.__error?We((de=(me=(ne=(X=I.snapshot)==null?void 0:X.data)==null?void 0:ne.metrics)==null?void 0:me.ttft)==null?void 0:de.p50_ms):null)??We(he?.average_duration_ms);return{status:A.status==="error"?"stale":A.status,data:{costUsd:Fe,tokens:Oe,requests:De,ttftMs:G,costDelta:Fa(Fe,ae.avgDailyCost,!0,v),tokensDelta:Fa(Oe,ae.avgDailyTokens,!0,v),requestsDelta:Fa(De,ae.avgDailyRequests,!0,v)},fetched_at:A.fetched_at??B.fetched_at,source:A.source,route:A.route,error:A.error}})(),ce=Hr({snapshotGroups:(c=$.data)==null?void 0:c.groups,snapshotModels:(m=$.data)==null?void 0:m.models,apiKeys:F,apiKeysUsage:k,availableChannels:E.data??void 0}),q=ce.groups.length>0||ce.models.length>0,ee=$.status==="error"&&!q?{status:"error",data:null,fetched_at:$.fetched_at,source:$.source,route:$.route,error:$.error}:{status:q?$.status:"empty",data:ce,fetched_at:$.fetched_at??S.fetched_at,source:$.source,route:$.route,error:$.error};let oe;if(I&&I.__error)oe=yt("/channel-monitor-v2/matrix",I.__error);else{const X=I,ne=yl(X),me=((p=X.matrix)==null?void 0:p.status)!=="empty"?X.matrix:X.models,de=((u=X.matrix)==null?void 0:u.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";ne.length===0&&me?.status==="error"?oe={status:"error",data:null,fetched_at:me.fetched_at,source:"none",route:de,error:{http_status:me.http_status??null,message:me.error||"Falha ao carregar sa\xFAde dos grupos"}}:oe={status:ne.length===0?"empty":me?.status==="stale"?"stale":"live",data:ne,fetched_at:me?.fetched_at??((g=X.snapshot)==null?void 0:g.fetched_at)??null,source:me?.status==="stale"?"cache":"channel-monitor-v2",route:de,error:me!=null&&me.error?{http_status:me.http_status??null,message:me.error}:void 0}}let K;if(U.status==="error"&&!U.data)K={status:"error",data:null,fetched_at:U.fetched_at,source:U.source,route:U.route,error:U.error};else{const X=Array.isArray((y=U.data)==null?void 0:y.items)?U.data.items:[],ne=bo(X),me=ne.totals.attributed_requests>0;K={status:me?U.status==="stale"?"stale":"live":"empty",data:{report:ne,hasAttributedAgents:me},fetched_at:U.fetched_at,source:U.source,route:U.route,error:U.error}}const le={generatedAt:new Date(v).toISOString(),todayDateKey:f,balance:j,trend:B,today:ge,money:ee,health:oe,agents:K};return jr(t.storage,le),le}const Jr={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},xl="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",Rc=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],Bc=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],jc="nexusmind_model_ranking",kl="nexusmind_routing_policy";function Ea(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,kl);if(!e)return{...Jr};const o=JSON.parse(e);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...Jr}}}function Kc(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,kl,JSON.stringify(a))}catch{}}function wl(a){return typeof a=="string"?a:a instanceof Uint8Array?new TextDecoder("utf-8").decode(a):a instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(a)):ArrayBuffer.isView(a)?new TextDecoder("utf-8").decode(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)):String(a??"")}function vn(a){const t=String(a||"").trim();if(!t)return"";const e=t.split("/").filter(n=>n.length>0);if(e.length<=1)return t;const o=[];for(const n of e){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function it(a){const t=vn(a).toLowerCase();if(!t)return"";const e=t.split("/").filter(Boolean);return e.length<=1?t:e[0]==="tier"||e[0]==="vip"||e[0]==="group"?e.join("/"):e[e.length-1]||t}function Yr(a,t){const e=it(a);if(!e)return"";const o=String(t||"").trim().toLowerCase();return o?`${o}::${e}`:e}function $t(a,t){const e=String(a||"").toLowerCase(),o=Object.values(t),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(e.includes("grok")){const r=t.nexusmind_grok||n("grok");if(r)return r}if(e.includes("/")||e.includes(":free")){const r=t.nexusmind_openai||n("openai");if(r)return r}if(e.includes("antigravity")||e.includes("thinking")||e.includes("-high")||e.includes("-medium")||e.includes("-low")){const r=t.nexusmind_antigravity||n("antigravity");if(r)return r}if(e.includes("gemini")){const r=t.nexusmind_gemini||n("gemini")||t.nexusmind_antigravity||n("antigravity");if(r)return r}if(e.includes("claude")){const r=t.nexusmind_anthropic||n("anthropic");if(r)return r}return t.nexusmind_openai?t.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function ha(a){var t,e,o,n;try{const i=fl(),s=(o=(e=(t=i?.snapshot)==null?void 0:t.money)==null?void 0:e.data)==null?void 0:o.models;if(Array.isArray(s)&&s.length>0){const d={};let l=0;for(const c of s){const m=String(c?.id||c?.name||"").trim(),p=Number(c?.requests||0),u=Number(c?.costUsd||0);if(!m||p<=0)continue;l+=p;const g=d[m];if(g){const y=g.calls+p,v=g.totalCostUsd+u;g.calls=y,g.totalCostUsd=Number(v.toFixed(4)),g.avgCostUsd=y>0?Number((v/y).toFixed(6)):0}else d[m]={calls:p,avgDurationMs:null,avgFirstTokenMs:null,totalCostUsd:Number(u.toFixed(4)),avgCostUsd:p>0?Number((u/p).toFixed(6)):0,cacheHitPct:null,lastSeenAt:i?.fetched_at||null}}if(l>0)return{sampleSize:l,byModel:d,source:"overview_30d"}}}catch{}const r=a?.host;if(typeof r?.readFile!="function")return{sampleSize:0,byModel:{}};for(const i of Rc)try{const s=await r.readFile(i);if(!s)continue;const d=JSON.parse(wl(s));if(d&&typeof d.byModel=="object"&&d.sampleSize>0)return{sampleSize:Number(d.sampleSize||0),byModel:d.byModel,source:"summary"}}catch{}for(const i of Bc)try{const s=await r.readFile(i);if(!s||(typeof s=="string"?s.length:s?.byteLength??0)>12e6)continue;const d=JSON.parse(wl(s)),l=Array.isArray((n=d?.data)==null?void 0:n.items)?d.data.items:Array.isArray(d?.items)?d.items:Array.isArray(d)?d:[];if(l.length===0)continue;const c=new Map;for(const p of l){const u=String(p?.model||"").trim();if(!u)continue;let g=c.get(u);g||(g={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},c.set(u,g)),g.calls+=1;const y=Number(p?.actual_cost??p?.total_cost??0);Number.isFinite(y)&&y>=0&&(g.cost+=y);const v=Number(p?.duration_ms);Number.isFinite(v)&&v>0&&v<6e5&&(g.durSum+=v,g.durN+=1);const f=Number(p?.first_token_ms);Number.isFinite(f)&&f>0&&f<12e4&&(g.ttftSum+=f,g.ttftN+=1);const x=Number(p?.input_tokens??0),C=Number(p?.cache_read_tokens??0);Number.isFinite(x)&&x>0&&(g.inputTok+=x),Number.isFinite(C)&&C>0&&(g.cacheReadTok+=C),typeof p?.created_at=="string"&&(!g.lastSeen||p.created_at>g.lastSeen)&&(g.lastSeen=p.created_at)}const m={};for(const[p,u]of c.entries()){const g=u.inputTok+u.cacheReadTok;m[p]={calls:u.calls,avgDurationMs:u.durN>0?Math.round(u.durSum/u.durN):null,avgFirstTokenMs:u.ttftN>0?Math.round(u.ttftSum/u.ttftN):null,totalCostUsd:Number(u.cost.toFixed(4)),avgCostUsd:u.calls>0?Number((u.cost/u.calls).toFixed(6)):0,cacheHitPct:g>0?Number((u.cacheReadTok/g*100).toFixed(1)):null,lastSeenAt:u.lastSeen}}return{sampleSize:l.length,byModel:m}}catch{}return{sampleSize:0,byModel:{}}}function Wc(a,t,e,o,n){const r=t==="geral"?"tier2_balanced":t,{capability:i,tierMatch:s}=Zo(a,r),d=e?.calls??0,l=d>0?Math.min(100,Math.round(Math.log10(d+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):e!=null&&e.avgFirstTokenMs&&e.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-e.avgFirstTokenMs/1e3*8))):e!=null&&e.avgDurationMs&&e.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-e.avgDurationMs/1e3*1.4))));const m=e?.avgCostUsd??0,p=m<=0?100:Math.max(10,Math.round(100-Math.min(90,m*1800)));let u;n.strategy==="speed"||t==="tier1_fast"||t==="decision"?u=c*.4+s*.3+l*.15+i*.15:n.strategy==="quality"||t==="tier3_frontier"||t==="reasoning"?u=i*.48+s*.32+l*.1+c*.1:n.strategy==="cost"?u=p*.4+s*.25+l*.2+i*.15:u=i*.32+s*.28+l*.22+c*.18,e!=null&&e.cacheHitPct&&e.cacheHitPct>=50&&(u+=Math.min(5,(e.cacheHitPct-40)/12));const g=Wt(a);return n.forceFree?u+=g?18:-25:g&&(u-=20),o?.status==="ok"?u+=8:o?.status==="error"&&(u-=60),{score:Number(Math.max(0,Math.min(100,u)).toFixed(1)),capabilityScore:i,tierMatchScore:s,adoptionScore:l,speedScore:c}}const Gc=["group/frontier","group/reasoning","group/code","group/fast"],Vc={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function Hc(a){const{modelId:t,targetTier:e,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:s}=a,d=t.toLowerCase(),l=s,c=[];if(l&&typeof l=="object")for(const m of Gc){const p=l[m];Array.isArray(p)&&p.some(u=>String(u?.model||"").trim().toLowerCase()===d)&&c.push(m)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const m=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${m}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const m=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(r.online===!1){const m=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(l&&typeof l=="object"){const m=Vc[e];if(m?c.includes(m):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const p=c.map(u=>u.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${p})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function ya(a){var t,e,o,n;const r=a.tier||"geral",i={...Jr,...a.policy||{},forceFree:((t=a.policy)==null?void 0:t.forceFree)??a.avoidFree===!1,autoAssignBlocked:Array.isArray((e=a.policy)==null?void 0:e.autoAssignBlocked)?a.policy.autoAssignBlocked:[],tierPins:(o=a.policy)!=null&&o.tierPins?{...a.policy.tierPins}:{}},s=new Set(a.disabledModels||[]),d=new Set((a.disabledModels||[]).map(I=>it(I)).filter(Boolean)),l=new Set(i.autoAssignBlocked.map(I=>I.toLowerCase())),c=new Set(i.autoAssignBlocked.map(I=>it(I)).filter(Boolean)),m=a.liveProbes||{},p=a.qualityBench||{},u=a.quarantines||{},g=(I,T)=>{if(!I)return{...T};const F=!!(I.quarantined||T.quarantined||I.quarantineReason||T.quarantineReason),k=I.quarantineReason||T.quarantineReason,j=I.policyState==="blocked"||T.policyState==="blocked"?"blocked":I.policyState==="vip"||T.policyState==="vip"?"vip":I.policyState||T.policyState,L=F?!1:I.online===!0||T.online===!0?!0:I.online??T.online,H=F?!1:I.evalApproved===!0||T.evalApproved===!0?!0:I.evalApproved??T.evalApproved,M=I.toolCallOk===!0||T.toolCallOk===!0?!0:I.toolCallOk===!1||T.toolCallOk===!1?!1:I.toolCallOk??T.toolCallOk,D=typeof I.evalScore=="number"&&typeof T.evalScore=="number"?Math.max(I.evalScore,T.evalScore):I.evalScore??T.evalScore,V=typeof I.qualityScore=="number"&&typeof T.qualityScore=="number"?Math.max(I.qualityScore,T.qualityScore):I.qualityScore??T.qualityScore,ae=typeof I.latencyMs=="number"&&typeof T.latencyMs=="number"?Math.min(I.latencyMs,T.latencyMs):I.latencyMs??T.latencyMs,P=Math.max(Number(I.calls||0),Number(T.calls||0)),B=typeof I.avgCostUsd=="number"&&I.avgCostUsd>0?I.avgCostUsd:T.avgCostUsd;return{...I,...T,model:I.model||T.model,provider:I.provider||T.provider,online:L,evalApproved:H,evalScore:D,qualityScore:V,toolCallOk:M,latencyMs:ae,calls:P,avgCostUsd:B,policyState:j,quarantined:F,quarantineReason:k,tierScores:{...I.tierScores||{},...T.tierScores||{}}}},y=new Map,v=new Map,f=new Map,x=(I,T)=>{if(!I||gt(I))return;const F=it(I);if(!F)return;const k=Yr(I,T?.id),j=f.get(k);if(j){j.aliases.add(I),j.aliases.add(vn(I));return}const L=new Set([I,vn(I)]);f.set(k,{id:I,canonicalKey:k,slug:F,aliases:L,group:T})};for(const I of a.controlPlaneModels||[]){const T=String(I?.model||"").trim();if(!T||gt(T))continue;const F=I.provider&&a.groups[I.provider]||$t(T,a.groups),k=Yr(T,F?.id),j=it(T);y.set(k,g(y.get(k),I)),j&&v.set(j,g(v.get(j),I)),x(T,F)}if(a.catalogSnapshot){const I=na(a.catalogSnapshot);for(const T of I){const F=To([T])[0],k=a.groups[T.provider_id]||{id:T.provider_id,platformKey:F?.platformKey||T.platform||"openai",groupName:F?.groupName||T.name,displayName:F?.displayName||T.name,defaultKey:F?.defaultKey||"",defaultModel:((n=T.models[0])==null?void 0:n.id)||"",defaultCtx:F?.defaultCtx||128e3,defaultOut:F?.defaultOut||8192};for(const j of Qa(T.provider_id,a.catalogSnapshot)){const L=String(j?.id||"").trim();x(L,k)}}}for(const I of a.catalogModels||[]){const T=String(I?.id||"").trim();if(!T||gt(T))continue;const F=I.primaryGroup&&a.groups[I.primaryGroup]||Array.isArray(I.groups)&&I.groups[0]&&a.groups[I.groups[0]]||$t(T,a.groups);x(T,F)}for(const I of Object.keys(a.usageByModel||{}))gt(I)||x(I,$t(I,a.groups));for(const I of Object.values(a.groups))I.defaultModel&&!gt(I.defaultModel)&&x(I.defaultModel,I);const C=new Map;for(const[I,T]of Object.entries(a.usageByModel||{})){if(!T)continue;const F=it(I);if(!F)continue;const k=C.get(F);if(!k)C.set(F,{...T});else{const j=(k.calls||0)+(T.calls||0),L=Number(((k.totalCostUsd||0)+(T.totalCostUsd||0)).toFixed(4));C.set(F,{calls:j,avgDurationMs:k.avgDurationMs??T.avgDurationMs??null,avgFirstTokenMs:k.avgFirstTokenMs??T.avgFirstTokenMs??null,totalCostUsd:L,avgCostUsd:j>0?Number((L/j).toFixed(6)):k.avgCostUsd||T.avgCostUsd||0,cacheHitPct:k.cacheHitPct??T.cacheHitPct??null,lastSeenAt:k.lastSeenAt&&T.lastSeenAt?k.lastSeenAt>T.lastSeenAt?k.lastSeenAt:T.lastSeenAt:k.lastSeenAt??T.lastSeenAt??null})}}const h=new Map;for(const[I,T]of Object.entries(m)){if(!T)continue;const F=it(I);if(!F)continue;const k=h.get(F);(!k||T.status==="testing"||k.status!=="ok")&&h.set(F,T)}const N=new Map;for(const[I,T]of Object.entries(p)){if(!T)continue;const F=it(I);F&&(N.has(F)||N.set(F,T))}const b=new Map;for(const[I,T]of Object.entries(u)){if(!T)continue;const F=it(I);F&&(b.has(F)||b.set(F,T))}const w=I=>{var T,F;const k=i.tierPins[I],j=k?it(k):"",L=[];for(const M of f.values()){const D=((T=a.usageByModel)==null?void 0:T[M.id])??C.get(M.slug),V=m[M.id]??h.get(M.slug),ae=p[M.id]??N.get(M.slug),P=y.get(M.canonicalKey)??v.get(M.slug),B=u[M.id]??b.get(M.slug),re=s.has(M.id)||d.has(M.slug),ge=gt(M.id);if(ge)continue;const ce=P?.policyState==="blocked",q=l.has(M.id.toLowerCase())||c.has(M.slug),ee=a.vipPolicy?Ra(M.id,M.group.id,a.vipPolicy,a.disabledModels):re||ce||q?"blocked":P?.policyState==="vip"?"vip":"auto",oe=ge||ce||q||ee!=="auto",K=!!(P!=null&&P.quarantined)||!!(P!=null&&P.quarantineReason),le=!!B||K,X=P?.quarantineReason||B?.reason,ne=Hc({modelId:M.id,targetTier:I,isDisabled:re,accessMode:ee,cpRow:P,qEntry:B,controlPlaneTierLadders:a.controlPlaneTierLadders}),me=Wt(M.id),de=D?.avgCostUsd??P?.avgCostUsd??0,he=i.maxCostPerReqUsd!==null&&de>0&&de>i.maxCostPerReqUsd,Fe=i.forceFree?!me:!1,Oe=V?.status==="ok"?!0:V?.status==="error"?!1:typeof P?.online=="boolean"?P.online:ae?ae.online:null,De=typeof P?.toolCallOk=="boolean"?P.toolCallOk:ae?ae.toolCallOk:null,G=!re&&!oe&&!le&&Oe!==!1&&De!==!1&&!he&&!Fe,fe=Wc(M.id,I,D,V,i);let Te=fe.score;if(P&&typeof P.evalScore=="number"){const Ze=(F=P.tierScores)==null?void 0:F[I];Te=Number(Math.max(0,Math.min(100,typeof Ze=="number"?Ze:P.evalScore)).toFixed(1))}else ae&&(Te=ae.online?Number(Math.max(0,Math.min(100,fe.score*.55+ae.qualityScore*.45+(ae.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((fe.score-50).toFixed(1))));le&&(Te=Math.max(0,Number((Te-45).toFixed(1)))),ee==="blocked"&&(Te=0),L.push({rank:0,model:M.id,canonicalKey:M.canonicalKey,group:M.group.id,platform:M.group.platformKey,isFree:me,isDisabled:re,autoAssignBlocked:oe,accessMode:ee,quarantined:le,quarantineReason:X,inLadder:ne.inLadder,ladderTiers:ne.ladderTiers,ladderExclusionReason:ne.ladderExclusionReason,qualityScore:typeof P?.qualityScore=="number"?P.qualityScore:ae?ae.qualityScore:null,toolCallOk:De,eligibleForAuto:G,score:re?-1:Te,capabilityScore:fe.capabilityScore,tierMatchScore:fe.tierMatchScore,adoptionScore:fe.adoptionScore,speedScore:fe.speedScore,online:Oe,probeStatus:V?.status??null,pingLatencyMs:typeof V?.latency=="number"?V.latency:P?.latencyMs??ae?.latencyMs??null,pingError:V?.errorMsg||(ae!=null&&ae.online||ae==null?void 0:ae.errorMsg),calls:D?.calls??P?.calls??0,avgDurationMs:D?.avgDurationMs??null,avgFirstTokenMs:D?.avgFirstTokenMs??null,cacheHitPct:D?.cacheHitPct??null,avgCostUsd:de,totalCostUsd:D?.totalCostUsd??0})}const H=M=>M.isDisabled?6:M.accessMode==="blocked"?5:j&&it(M.model)===j&&!M.autoAssignBlocked&&M.online!==!1&&!M.quarantined?0:M.eligibleForAuto?1:M.accessMode==="vip"&&!M.quarantined&&M.online!==!1?2:!M.quarantined&&M.online!==!1?3:4;return L.sort((M,D)=>{const V=H(M),ae=H(D);if(V!==ae)return V-ae;const P=M.toolCallOk===!0,B=D.toolCallOk===!0;return P!==B?P?-1:1:D.score!==M.score?D.score-M.score:D.calls!==M.calls?D.calls-M.calls:(M.pingLatencyMs??999999)-(D.pingLatencyMs??999999)}),L.forEach((M,D)=>{M.rank=D+1}),L},_=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],A={};let $=[];for(const I of _){const T=w(I);I===r&&($=T);const F=i.tierPins[I],k=F?it(F):"",j=k?T.find(H=>it(H.model)===k&&!H.isDisabled&&!H.autoAssignBlocked&&!H.quarantined&&H.online!==!1):void 0,L=j||T.find(H=>H.eligibleForAuto)||T.find(H=>!H.isDisabled&&!H.autoAssignBlocked&&!H.quarantined&&H.online!==!1)||null;A[I]=L?{model:L.model,group:L.group,platform:L.platform,score:L.score,pingLatencyMs:L.pingLatencyMs,calls:L.calls,online:L.online,avgCostUsd:L.avgCostUsd,cacheHitPct:L.cacheHitPct,pinned:!!j}:null}const S=a.usageSampleSize>0,E=Object.values(m).some(I=>I.status==="ok"||I.status==="error"),U=S&&E?"gateway_usage+live_probe":S?"gateway_usage":E?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:U,usageSampleSize:a.usageSampleSize,tier:r,policy:i,bestByTier:A,models:$}}async function Zr(a,t){var e,o;const n=JSON.stringify({...t,models:t.models.slice(0,80)},null,2);try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,jc,n)}catch{}const r=a?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(xl,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),s=`import base64, os; p=${JSON.stringify(xl)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[s]})).exited,!0}catch{}return!1}const Qc=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let _l=!1;function Ja(a,t){if(!(!a||typeof a!="object"&&typeof a!="function"))try{return a[t]}catch{return}}function Ya(a){var t,e;const o={foundNames:[]};if(!a||typeof a!="object")return o;const n=[];try{const s=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("icons"):null;s&&typeof s=="object"&&n.push(s)}catch{}try{const s=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("ui"):null;if(s&&typeof s=="object"){n.push(s);const d=Ja(s,"icons");d&&typeof d=="object"&&n.push(d)}}catch{}const r=Ja(a,"ui");if(r&&typeof r=="object"){n.push(r);const s=Ja(r,"icons");s&&typeof s=="object"&&n.push(s)}const i=Ja(a,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Ja(a,"reflect")&&!i&&n.push(a);for(const{brand:s,keys:d}of Qc)for(const l of n){let c=!1;for(const m of d){const p=Ja(l,m);if(typeof p=="function"){o[s]=p,o.foundNames.includes(m)||o.foundNames.push(m),c=!0;break}}if(c)break}if(!_l&&n.length>0){_l=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function Oa(a){const t=String(a.model||"").trim().toLowerCase(),e=String(a.platform||"").trim().toLowerCase(),o=String(a.groupId||"").trim().toLowerCase(),n=String(a.groupLabel||"").trim().toLowerCase();if(t){if(t.includes("claude")||t.startsWith("anthropic/"))return"claude";if(t.startsWith("gpt-")||t.includes("/gpt-")||/^o[134]($|[-_])/.test(t)||t.includes("codex")||t.startsWith("openai/")||t.includes("chatgpt"))return"openai";if(t.includes("gemma"))return"google";if(t.includes("gemini")||t.includes("imagen"))return"gemini";if(t.startsWith("google/"))return"google";if(t.includes("antigravity"))return"antigravity";if(t.includes("grok")||t.startsWith("xai/")||t.startsWith("x-ai/"))return"grok";if(t.includes("nemotron")||t.startsWith("nvidia/")||t.includes("nvidia-"))return"nvidia";if(t.includes("deepseek"))return"deepseek";if(t.includes("glm")||t.includes("zhipu")||t.startsWith("zai/")||t.startsWith("z-ai/"))return"glm";if(t.includes("kimi")||t.includes("moonshot"))return"kimi";if(t.includes("qwen")||t.includes("qwq"))return"qwen";if(t.includes("minimax"))return"minimax";if(t.includes("mistral")||t.includes("mixtral")||t.includes("codestral")||t.includes("magistral")||t.includes("pixtral"))return"mistral";if(t.includes("llama")||t.startsWith("meta-llama/")||t.startsWith("meta/"))return"llama"}const r=`${e} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const Ht=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),Xc=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),zt="#",Jc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",Yc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",ei={claude:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:Jc,width:32,height:32})),openai:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${zt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),a("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${zt}2D2D2D`,stroke:`${zt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),a("path",{fill:`${zt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),a("polygon",{fill:`${zt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),a("path",{fill:`${zt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:Yc,width:48,height:48})),goose:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("rect",{width:800,height:800,rx:120,fill:`${zt}09090b`}),a("path",{fill:`${zt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),a("path",{fill:`${zt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(a,t)=>a("svg",{width:t,height:t,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${zt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),a("path",{fill:`${zt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),a("path",{fill:`${zt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),a("path",{fill:`${zt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(a,t)=>a("svg",{width:t,height:t,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function Zc(a,t,e,o){const n=t!=="unknown"?Xc[t]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return a("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${e}px`,height:`${e}px`,fontSize:`${Math.max(10,Math.round(e*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const Sl=new WeakMap;function Cl(a,t,e){const o=ei[t];if(typeof o!="function")return null;if(typeof a!="function")return o(a,e);let n=Sl.get(a);n||(n=new Map,Sl.set(a,n));const r=`${t}:${e}`;if(n.has(r))return n.get(r);const i=o(a,e);return n.set(r,i),i}function st(a,t){const e=a.createElement,o=t.brand||Oa({model:t.model,platform:t.platform,groupId:t.groupId,groupLabel:t.groupLabel}),n=typeof t.size=="number"&&Number.isFinite(t.size)?t.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=t.title||Ht[o]||"Modelo",s=t.hostIcons||(t.hostUI?Ya(t.hostUI):null),d=s&&(o==="claude"?s.claude:o==="openai"?s.openai:o==="grok"?s.grok:o==="deepseek"?s.deepseek:o==="glm"?s.glm:o==="kimi"?s.kimi:o==="goose"?s.goose:o==="pi"?s.pi:null),l=ei[o],c=typeof d=="function"?e(d,{size:r}):typeof l=="function"?Cl(e,o,r):Zc(e,o,r,String(t.model||t.groupLabel||i));return e("span",{className:t.className?`nm-brand-logo ${t.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof d=="function"?"true":"false","data-official-artwork":typeof l=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const hn=`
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
`;function ep(a,t,e=16){const o=a.createElement,n={viewBox:"0 0 24 24",width:e,height:e,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(t){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function mt(a,t){var e,o;const n=a.createElement,r=t["aria-label"],i=t.title||r,s=ep(a,t.kind,16),d=(e=t.hostUI)==null?void 0:e.IconButton,l=(o=t.hostUI)==null?void 0:o.Tooltip;let c;if(typeof d=="function"){const m=t.destructive?"destructive-quiet":t.active?"tint":"bare";c=n(d,{"aria-label":r,"aria-pressed":t.active!==void 0?t.active?"true":"false":void 0,icon:s,variant:m,size:"xs",shape:"control",disabled:!!(t.disabled||t.busy),title:i,onClick:t.onClick,...t.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":t.active!==void 0?t.active?"true":"false":void 0,"data-active":t.active?"true":"false","data-destructive":t.destructive?"true":void 0,"data-busy":t.busy?"true":void 0,"data-icon-action":t.kind,title:i,disabled:!!(t.disabled||t.busy),onClick:t.onClick,...t.dataAttrs||{}},s);return typeof l=="function"&&i?n(l,{content:i},c):c}function ti(a,t,e){const o=a.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":t},...e)}const Nl={live:"ao vivo",stale:"desatualizado",error:"erro"};function Io(a){if(a==null)return null;if(a instanceof Date){const t=a.getTime();return Number.isFinite(t)?t:null}if(typeof a=="number")return Number.isFinite(a)?a<1e12?a*1e3:a:null;if(typeof a=="string"&&a.trim()){const t=Date.parse(a);return Number.isFinite(t)?t:null}return null}function yn(a,t=Date.now()){const e=Io(a);if(e===null)return"sem leitura";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function ai(a,t){var e;const o=a.createElement,n=t.state??"live",r=Io(t.updatedAt),i=(e=t.hostUI)==null?void 0:e.RelativeTime;let s;return typeof i=="function"&&r!==null?s=o(i,{timestamp:r}):s=t.label??yn(t.updatedAt,t.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":t.source,title:`${t.source} \xB7 ${Nl[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},Nl[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,t.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},s))}const oi=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function bn(a){var t;if(!a||typeof a!="object")return null;try{const e=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("ui"):null;if(e&&typeof e=="object")return e}catch{}return a.ui&&typeof a.ui=="object"?a.ui:null}function tp(a){return a?Object.keys(a).filter(t=>typeof a[t]=="function"):[]}const Ml="nexusmind_routing_control_plane_cache_v1",Al="nexusmind_routing_usage_cache_v1",La=80,ap=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],op=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],np=[25,50];function at(a){const t=String(a||"").trim();if(!t)return"";const e=t.split("/").filter(n=>n.length>0);if(e.length<=1)return t;const o=[];for(const n of e){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function xn(a){const t=String(a||"").trim().replace(/^nexusmind_/i,"");if(!t)return"Provedor";const e=Oa({platform:t,groupId:a});return e!=="unknown"&&Ht[e]?Ht[e]:t.charAt(0).toUpperCase()+t.slice(1)}function rp(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Ml);if(!e)return null;const o=JSON.parse(e);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function ip(a,t){var e,o;if(!(!a||!Array.isArray(a.models)))try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Ml,JSON.stringify({data:a,cachedAt:t||a.updatedAt||new Date().toISOString()}))}catch{}}function sp(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Al);if(!e)return null;const o=JSON.parse(e);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function lp(a,t,e){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Al,JSON.stringify({sampleSize:a,byModel:t,cachedAt:e||new Date().toISOString()}))}catch{}}function Qt(a){return typeof a=="number"&&Number.isFinite(a)?Math.max(0,Math.round(a)):null}function dp(a){if(!a||typeof a!="object")return"0 auto, 0 VIP, 0 bloq.";const t=Qt(a.autoEligibleCount),e=Qt(a.vipCount),o=Qt(a.blockedCount),n=[];return t!==null&&n.push(`${t} auto`),e!==null&&n.push(`${e} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function Da(a){return a==null||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(a)} ms`}function Fo(a){return a==null||!Number.isFinite(a)||a<0?"\u2014":a.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function ni(a,t){return`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t})}`}function Tl(a,t){return t!=null&&t.isFree?"Gr\xE1tis":Number.isFinite(a)&&a>0?a<.001?`${ni(a*1e3,2)}/1k`:ni(a,4):typeof t?.estimatedProbeUsd=="number"&&t.estimatedProbeUsd>0?`~${ni(t.estimatedProbeUsd,4)}`:"\u2014"}function Eo(a){return a.avgFirstTokenMs??a.avgDurationMs??a.pingLatencyMs??null}function up(a,t,e){const o=e==="asc"?1:-1;return[...a].sort((n,r)=>{let i=0;switch(t){case"model":i=at(n.model).localeCompare(at(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const s=Eo(n),d=Eo(r);if(s===null&&d===null)i=0;else{if(s===null)return 1;if(d===null)return-1;i=s-d}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const s=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,d=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=s-d;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function cp(a,t,e){const o=a.length,n=e===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(t)||1)),s=(i-1)*n,d=a.slice(s,s+n);return{items:d,page:i,totalPages:r,startIdx:o===0?0:s+1,endIdx:s+d.length,total:o}}const $l=`
${hn}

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
`;function zl(a,t,e,o){const n=a.createElement,r=Io(e),i=t?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):yn(e,o)}function Il(a,t){const e=a.react,o=e.createElement,n=bn(a);return function({models:r,disabledModels:i,modelTests:s,onTestSingleModel:d,onNotify:l,vipPolicy:c,onSetModelAccessMode:m,onQuickProtectVips:p,qualityBench:u,onUpdateQualityBench:g,quarantines:y,initialControlPlane:v,catalogSnapshot:f,hostUI:x,nowMs:C}){var h,N;const b=x!==void 0?x:n,w=e.useMemo(()=>Ya(a),[]),_=C??Date.now(),A=e.useMemo(()=>{if(v)return{data:v,status:"live",fetchedAt:typeof v.updatedAt=="string"?v.updatedAt:new Date(_).toISOString()};const z=rp();return z?{data:z.data,status:"stale",fetchedAt:z.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[v]),$=e.useMemo(()=>sp(),[]),[S,E]=e.useState("geral"),[U,I]=e.useState("all"),[T,F]=e.useState(()=>Ea()),[k,j]=e.useState(()=>$?.byModel||{}),[L,H]=e.useState(()=>$?.sampleSize||0),[M,D]=e.useState(!1),[V,ae]=e.useState(!1),[P,B]=e.useState(null),[re,ge]=e.useState(""),[ce,q]=e.useState(null),[ee,oe]=e.useState(!1),[K,le]=e.useState(""),[X,ne]=e.useState("rank"),[me,de]=e.useState("asc"),[he,Fe]=e.useState(25),[Oe,De]=e.useState(1),[G,fe]=e.useState(null),[Te,Ze]=e.useState(null),[Le,O]=e.useState(()=>A.data),[ve,be]=e.useState(()=>A.status),[ke,Ge]=e.useState(()=>A.fetchedAt),we=e.useCallback(async()=>{const z=a?.host;if(typeof z?.readFile=="function")for(const te of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const Z=await z.readFile(te);if(!Z)continue;const xe=typeof Z=="string"?Z:new TextDecoder("utf-8").decode(Z instanceof Uint8Array?Z:new Uint8Array(Z)),Ie=JSON.parse(xe);if(Ie&&Array.isArray(Ie.models)){const Ne=typeof Ie.updatedAt=="string"?Ie.updatedAt:new Date().toISOString();O(Ie),be("live"),Ge(Ne),ip(Ie,Ne);return}}catch{}},[]);e.useEffect(()=>{v||we()},[we,v]);const Pe=z=>{F(te=>{const Z=z(te);return Kc(Z),Z})},Ve=e.useMemo(()=>{var z,te;try{const Z=((te=(z=a?.agents)==null?void 0:z.snapshot)==null?void 0:te.call(z))||{},xe=[],Ie=new Set;for(const Ne of[Z.running,Z.agents])if(Array.isArray(Ne))for(const tt of Ne)!(tt!=null&&tt.key)||Ie.has(tt.key)||(Ie.add(tt.key),xe.push(tt));return xe.sort((Ne,tt)=>String(Ne.name||Ne.key).localeCompare(String(tt.name||tt.key)))}catch{return[]}},[r.length,ce]);e.useEffect(()=>{!re&&Ve.length>0&&ge(Ve[0].key)},[Ve,re]);const He=e.useCallback(async()=>{const z=await ha(a);(z.sampleSize>0||Object.keys(z.byModel).length>0)&&(j(z.byModel),H(z.sampleSize),lp(z.sampleSize,z.byModel))},[]);e.useEffect(()=>{He()},[He]);const Q=e.useMemo(()=>ya({catalogModels:r,groups:t,usageByModel:k,usageSampleSize:L,liveProbes:s,disabledModels:i,tier:S,policy:T,vipPolicy:c,qualityBench:u,quarantines:y,controlPlaneModels:Array.isArray(Le?.models)?Le.models:void 0,controlPlaneTierLadders:Le!=null&&Le.tierFallbackGroups&&typeof Le.tierFallbackGroups=="object"?Le.tierFallbackGroups:void 0,catalogSnapshot:f}),[r,k,L,s,i,S,T,c,u,y,Le,f]);e.useEffect(()=>{Q.models.length!==0&&Zr(a,Q)},[Q]);const W=e.useMemo(()=>{const z=new Map;let te=0;for(const Z of Q.models){if(Z.isDisabled)continue;te+=1;const xe=Z.group||"nexusmind_openai",Ie=z.get(xe);if(Ie)Ie.count+=1;else{const Ne=t[xe],tt=xn(Ne?.groupName||xe),St=Oa({platform:Z.platform||Ne?.platformKey,groupId:xe,groupLabel:tt});z.set(xe,{id:xe,label:tt,brand:St,count:1})}}return{totalActive:te,providers:Array.from(z.values()).sort((Z,xe)=>xe.count-Z.count||Z.label.localeCompare(xe.label))}},[Q.models,t]),[ue,Se]=e.useState({}),ye=e.useRef(null);e.useEffect(()=>{ye.current=null},[S,U,X,me,K,ee,T.forceFree]);const $e=e.useMemo(()=>{const z=K.trim().toLowerCase();return Q.models.filter(te=>{if(te.isDisabled||U!=="all"&&te.group!==U||T.forceFree&&!te.isFree)return!1;const Z=it(te.model),xe=!!ue[Z];if(ee&&!te.eligibleForAuto&&!xe)return!1;if(z){const Ie=at(te.model).toLowerCase();if(!te.model.toLowerCase().includes(z)&&!Ie.includes(z))return!1}return!0})},[Q.models,U,T.forceFree,ee,K,ue]),Ye=e.useMemo(()=>{const z=up($e,X,me);if(X==="rank"&&Array.isArray(ye.current)&&ye.current.length>0){const te=new Map;return ye.current.forEach((Z,xe)=>te.set(Z,xe)),[...z].sort((Z,xe)=>{const Ie=Z.canonicalKey||it(Z.model),Ne=xe.canonicalKey||it(xe.model),tt=te.has(Ie)?te.get(Ie):Number.MAX_SAFE_INTEGER,St=te.has(Ne)?te.get(Ne):Number.MAX_SAFE_INTEGER;return tt!==St?tt-St:(Z.rank??0)-(xe.rank??0)})}return z},[$e,X,me]),dt=async z=>{X==="rank"&&!ye.current&&(ye.current=Ye.map(Z=>Z.canonicalKey||it(Z.model)));const te=it(z.model);Se(Z=>Z[te]?Z:{...Z,[te]:!0}),await d(z.model)},Qe=e.useMemo(()=>cp(Ye,Oe,he),[Ye,Oe,he]);e.useEffect(()=>{Oe>Qe.totalPages&&De(Qe.totalPages)},[Oe,Qe.totalPages]);const Je=z=>{ye.current=null,X===z?de(te=>te==="asc"?"desc":"asc"):(ne(z),de(z==="model"||z==="latency"||z==="cost"||z==="rank"?"asc":"desc")),De(1)},ze=Q.bestByTier[S]||null,Bt=T.tierPins[S]||null,jt=z=>{Pe(te=>{const Z=z.toLowerCase(),xe=te.autoAssignBlocked.some(Ie=>Ie.toLowerCase()===Z)?te.autoAssignBlocked.filter(Ie=>Ie.toLowerCase()!==Z):[...te.autoAssignBlocked,z];return{...te,autoAssignBlocked:xe}})},Sa=z=>{Pe(te=>{const Z={...te.tierPins};return Z[S]===z?delete Z[S]:Z[S]=z,{...te,tierPins:Z}})},Dt=async()=>{const z=Qe.items.slice(0,6);if(z.length!==0){D(!0),l({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${z.length} modelos...`});try{await Promise.all(z.map(te=>d(te.model))),await He(),l({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{D(!1)}}},ia=async()=>{const z=Qe.items.slice(0,8);if(z.length!==0){ae(!0),B(`Eval 0/${z.length}`),l({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${z.length} modelos...`});try{const te=z.map(Ne=>({model:Ne.model,group:t[Ne.group]||$t(Ne.model,t)})),Z=await ko(a,te,(Ne,tt)=>{B(`Eval ${Ne}/${tt}`)});g?.(Z),await dr(a,Z),await He();const xe=z.map(Ne=>Z[Ne.model]).filter(Boolean),Ie=xe.filter(Ne=>Ne.online&&Ne.toolCallOk).length;l({type:"success",text:`Eval conclu\xEDdo: ${Ie}/${xe.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(te){l({type:"error",text:`Erro no eval manual: ${te?.message||te}`})}finally{ae(!1),B(null)}}},sa=async(z,te)=>{const Z=a?.agents,xe=Ve.find(Ie=>Ie.key===re);if(!xe||typeof Z?.save!="function"){l({type:"error",text:"Selecione um agente para aplicar o modelo."});return}q(z);try{const Ie={...xe.config&&typeof xe.config=="object"?xe.config:{},model:z,provider:te};await Z.save(xe.key,{config:Ie}),l({type:"success",text:`${xe.name||xe.key} atualizado para ${at(z)}.`})}catch(Ie){l({type:"error",text:`Falha ao aplicar: ${Ie?.message||Ie}`})}finally{q(null)}},ut=Le?.summary||null,nt=Array.isArray(Le?.models)?Le.models:[],_t=Array.isArray(Le?.providerHealth)?Le.providerHealth:[],la=typeof((h=a?.decisions)==null?void 0:h.decide)=="function",bt=nt.filter(z=>z.evalApproved),Ca=bt.length>0?Math.round(bt.reduce((z,te)=>z+Number(te.latencyMs||0),0)/bt.length):null,da=e.useMemo(()=>{if(nt.length>0){const z=[],te=new Set;for(const Z of nt){const xe=it(String(Z?.model||""));if(!(!xe||te.has(xe))&&(te.add(xe),z.push(Z),z.length>=8))break}return z.map(Z=>{var xe;return{model:String(Z.model||""),displayName:at(String(Z.model||"")),provider:String(Z.provider||""),score:Math.max(0,Math.min(100,Number(Z.evalScore??0))),latencyMs:typeof Z.latencyMs=="number"?Z.latencyMs:null,online:Z.online!==!1,evalApproved:!!Z.evalApproved,policyState:String(Z.policyState||"auto"),prodSuccessPct:typeof((xe=Z.prod24h)==null?void 0:xe.successRate24hPct)=="number"?Z.prod24h.successRate24hPct:null}})}return Q.models.filter(z=>!z.isDisabled).slice(0,8).map(z=>({model:z.model,displayName:at(z.model),provider:z.group,score:Math.max(0,Math.min(100,Number(z.score??0))),latencyMs:Eo(z),online:z.online!==!1,evalApproved:z.score>=La&&z.toolCallOk!==!1,policyState:z.accessMode,prodSuccessPct:null}))},[nt,Q.models]),Na=e.useMemo(()=>{if(_t.length>0)return _t.map(te=>{const Z=Qt(te.total)??0,xe=Qt(te.approved)??0,Ie=Qt(te.online)??0,Ne=Z>0?Math.round(xe/Z*100):Math.max(0,Math.min(100,Number(te.healthPct??0)));return{provider:String(te.provider||""),displayName:xn(String(te.provider||"")),approved:xe,total:Z,online:Ie,healthPct:Ne,avgLatencyMs:typeof te.avgLatencyMs=="number"?te.avgLatencyMs:null}});const z=new Map;for(const te of Q.models){if(te.isDisabled)continue;const Z=te.group||"nexusmind_openai",xe=z.get(Z)||{total:0,approved:0,online:0,latSum:0,latN:0};xe.total+=1,te.score>=La&&te.toolCallOk!==!1&&(xe.approved+=1),te.online===!0&&(xe.online+=1);const Ie=Eo(te);typeof Ie=="number"&&Ie>0&&(xe.latSum+=Ie,xe.latN+=1),z.set(Z,xe)}return Array.from(z.entries()).map(([te,Z])=>({provider:te,displayName:xn(te),approved:Z.approved,total:Z.total,online:Z.online,healthPct:Z.total>0?Math.round(Z.approved/Z.total*100):0,avgLatencyMs:Z.latN>0?Math.round(Z.latSum/Z.latN):null}))},[_t,Q.models]),J=ve==="live"?"Ao vivo":ve==="stale"?"Em cache":"Atualizando",Ee=ve==="live"?"ok":ve==="stale"?"warn":"neutral",Ue=(z,te,Z,xe)=>{const Ie=X===te,Ne=Ie?me==="asc"?"ascending":"descending":"none",tt=Ie?me==="asc"?"\u2191":"\u2193":"";return o("th",{key:te,"aria-sort":Ne,"data-align":Z,"data-sort-col":te},o("button",{type:"button",className:"rt-sort-btn","data-active":Ie?"true":"false",onClick:()=>Je(te),title:xe||`Ordenar por ${z}`},o("span",null,z),tt?o("span",{"aria-hidden":"true"},tt):null))},qe=da.length>0||Na.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},$l),ut&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},Le!=null&&Le.evalVersion?`Eval ${Le.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":ve},o("span",{className:"rt-dot","data-tone":Ee,"aria-hidden":"true"}),o("span",null,J),ke?o("span",{"data-snapshot-age":"true"},zl(e,b,ke,_)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Qt(ut.approvedCount)??0}/${Qt(ut.totalEvaluated)??0}`,sub:dp(ut),tone:"ok"},{label:"Sucesso real em 24h",val:typeof ut.prodSuccessRate24hPct=="number"&&Number.isFinite(ut.prodSuccessRate24hPct)?`${ut.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Qt(ut.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Qt(ut.prodErrors24h)??0} erros`,tone:(ut.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:Da(Ca),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:la?"Decision API":"Eval-First",sub:T.forceFree?"Modo :free ativo":`Auto #1: ${ze?at(ze.model):(N=Le?.bestByTier)!=null&&N.geral?at(String(Le.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map(z=>o("div",{key:z.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},z.label),o("span",{className:"rt-kpi-val","data-tone":z.tone},z.val),o("span",{className:"rt-kpi-sub",title:z.sub},z.sub))))),qe&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>fe(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!ut&&o("span",{className:"rt-meta-age","data-snapshot-status":ve},o("span",{className:"rt-dot","data-tone":Ee,"aria-hidden":"true"}),o("span",null,J),ke?o("span",{"data-snapshot-age":"true"},zl(e,b,ke,_)):null)),G&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},G.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${Fo(G.score)} / 100 (${G.score>=La?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${Da(G.latencyMs)}${typeof G.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(G.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},da.map(z=>{const te=z.online?z.policyState==="blocked"?"warn":z.policyState==="vip"?"accent":z.score>=La?"ok":"warn":"danger",Z=G?.model===z.model;return o("div",{key:z.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":Z?"true":"false","data-chart-model-row":z.model,onMouseEnter:()=>fe(z),onFocus:()=>fe(z),onBlur:()=>fe(null)},o("div",{className:"rt-model-bar-id",title:z.model},st(e,{model:z.model,groupId:z.provider,size:16,hostIcons:w}),o("span",{className:"rt-model-bar-name"},z.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${Fo(z.score)} (limiar de aprova\xE7\xE3o: ${La})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(La),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":te,style:{width:`${Math.max(3,Math.min(100,z.score))}%`}})),o("span",{className:"rt-bar-score"},Fo(z.score)),o("span",{className:"rt-bar-lat"},Da(z.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${La} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>Ze(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${Na.length} provedores`)),Te&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},Te.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${Te.approved}/${Te.total} aprovados (${Te.healthPct}%), ${Te.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${Da(Te.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},Na.map(z=>{const te=Math.max(0,Math.min(100,z.healthPct)),Z=z.online>0&&te>=70?"ok":z.online>0||te>=40?"warn":"danger",xe=te>=70?"ok":te>=40?"warn":"danger",Ie=Te?.provider===z.provider;return o("div",{key:z.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":Ie?"true":"false","data-chart-provider-row":z.provider,onMouseEnter:()=>Ze(z),onFocus:()=>Ze(z),onBlur:()=>Ze(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},st(e,{platform:z.provider,groupId:z.provider,groupLabel:z.displayName,size:16,hostIcons:w}),o("span",{className:"rt-prov-name"},z.displayName),o("span",{className:"nm-led","data-tone":Z,"data-provider-led":z.provider,title:`${z.online} online`,"aria-label":`${z.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${z.approved}/${z.total} aprov.`),o("span",null,Da(z.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${z.approved} de ${z.total} aprovados (${te}%)`},o("div",{className:"rt-track-fill","data-tone":xe,style:{width:`${Math.max(te>0?4:0,te)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},Le?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":U==="all"?"true":"false",onClick:()=>{I("all"),De(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(W.totalActive))),W.providers.map(z=>o("button",{key:z.id,type:"button",className:"rt-chip","data-provider-chip":z.id,"data-active":U===z.id?"true":"false",onClick:()=>{I(z.id),De(1)}},st(e,{brand:z.brand,groupId:z.id,groupLabel:z.label,size:14,hostIcons:w}),o("span",null,z.label),o("span",{className:"rt-chip-count"},String(z.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},p&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:p},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:ia,disabled:V||M||Qe.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},V?P||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Dt,disabled:M||V},M?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:S,onChange:z=>{E(z.target.value),De(1)}},ap.map(z=>o("option",{key:z.id,value:z.id},z.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:T.strategy,onChange:z=>{Pe(te=>({...te,strategy:z.target.value})),De(1)}},op.map(z=>o("option",{key:z.id,value:z.id},z.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:T.maxCostPerReqUsd===null?"":String(T.maxCostPerReqUsd),onChange:z=>{const te=z.target.value?Number(z.target.value):null;Pe(Z=>({...Z,maxCostPerReqUsd:te})),De(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:K,onChange:z=>{le(z.target.value),De(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":ee?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:ee,onChange:z=>{oe(!!z.target.checked),De(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":T.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:T.forceFree,onChange:z=>{Pe(te=>({...te,forceFree:!!z.target.checked})),De(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":ze?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},ze!=null&&ze.pinned?"Fixado":"Auto #1"),ze&&st(e,{model:ze.model,platform:ze.platform,groupId:ze.group,size:16,hostIcons:w}),o("span",{className:"rt-winner-name",title:ze?ze.model:void 0},ze?at(ze.model):"Nenhum eleg\xEDvel"),ze&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${Fo(ze.score)}, ${ze.calls.toLocaleString("pt-BR")} reqs, ${Tl(ze.avgCostUsd)}`)),Ve.length>0&&(()=>{var z,te;const Z=Ve.find(Ne=>Ne.key===re)||Ve[0],xe=String(((z=Z?.config)==null?void 0:z.model)||"").trim(),Ie=String(((te=Z?.config)==null?void 0:te.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-label"},"Agente:"),o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:xe?`Modelo atual do agente: ${xe}`:"Modelo padr\xE3o do agente"},st(e,{model:xe||void 0,groupId:Ie||void 0,size:15,hostIcons:w})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:re,onChange:Ne=>ge(Ne.target.value)},Ve.map(Ne=>o("option",{key:Ne.key,value:Ne.key},Ne.name||Ne.key)))),ze&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>sa(ze.model,ze.group),disabled:ce!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),Ue("Modelo","model"),Ue("Nota","score","right"),Ue("Lat\xEAncia p50","latency","right"),Ue("Chamadas","calls","right","Chamadas nos \xFAltimos 30 dias (alinhado \xE0 Vis\xE3o geral)"),Ue("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,Qe.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):Qe.items.map((z,te)=>{var Z,xe;const Ie=(Qe.page-1)*he+te+1,Ne=at(z.model),tt=Bt===z.model,St=z.quarantined?"danger":z.online===!0?"ok":z.online===!1?"danger":"idle",Un=z.quarantined?"Quarentena":z.online===!0?"Online":z.online===!1?"Erro":"Sem teste",Ma=xn(z.group),ji=Eo(z),Ua=it(z.model),Ct=s[z.model]||((Z=Object.entries(s||{}).find(([qa])=>it(qa)===Ua))==null?void 0:Z[1])||null,lo=Tl(z.avgCostUsd,{isFree:z.isFree,estimatedProbeUsd:((xe=u?.[z.model])==null?void 0:xe.estimatedCostUsd)??null}),Wo=m?ti(e,`Modo de acesso de ${Ne}`,[mt(e,{kind:"auto","aria-label":`Auto para ${Ne}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:z.accessMode==="auto",hostUI:b,onClick:()=>m(z.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":z.model}}),mt(e,{kind:"vip","aria-label":`VIP para ${Ne}`,title:"VIP: reservado para Iris e Conselho",active:z.accessMode==="vip",hostUI:b,onClick:()=>m(z.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":z.model}}),mt(e,{kind:"block","aria-label":`Bloquear ${Ne}`,title:"Bloqueado para roteamento autom\xE1tico",active:z.accessMode==="blocked",destructive:!0,hostUI:b,onClick:()=>m(z.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":z.model}})]):mt(e,{kind:z.autoAssignBlocked?"block":"auto","aria-label":z.autoAssignBlocked?`Desbloquear ${Ne}`:`Bloquear ${Ne} para auto`,title:z.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!z.autoAssignBlocked,destructive:z.autoAssignBlocked,hostUI:b,onClick:()=>jt(z.model)});return o("tr",{key:z.model,"data-ranking-row":z.model,"data-blocked":z.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String(Ie)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},st(e,{model:z.model,platform:z.platform,groupId:z.group,size:16,hostIcons:w})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:z.model,"data-model-display":"true"},Ne),tt&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),z.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,Ma),z.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":z.toolCallOk?"true":"false",title:z.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},z.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":St==="idle"?void 0:St,title:z.inLadder?`Ativo na escada${z.ladderTiers.length?` (${z.ladderTiers.join(", ")})`:""}`:z.ladderExclusionReason||Un},o("span",{className:"nm-led","data-tone":St==="idle"?void 0:St}),Un),Ct?.status==="testing"&&o("span",{className:"rt-test-badge","data-tone":"info","data-row-test-status":"testing"},"Testando..."),Ct?.status==="ok"&&o("span",{className:"rt-test-badge","data-tone":"ok","data-row-test-status":"ok"},typeof Ct.latency=="number"?`Teste OK (${Da(Ct.latency)})`:"Teste OK"),Ct?.status==="error"&&o("span",{className:"rt-test-badge","data-tone":"danger","data-row-test-status":"error",title:Ct.errorMsg||"Falha no teste de sa\xFAde"},"Falha no teste"))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},Fo(z.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},Da(ji)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},z.calls>0?z.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},lo),o("td",{"data-col":"mode"},Wo),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},mt(e,{kind:"pin","aria-label":tt?`Desafixar ${Ne}`:`Fixar ${Ne} neste tier`,title:tt?"Desafixar deste tier":`Fixar como padr\xE3o para ${S}`,active:tt,hostUI:b,onClick:()=>Sa(z.model),dataAttrs:{"data-row-action":"pin","data-model":z.model}}),mt(e,{kind:"test","aria-label":`Testar ${Ne}`,title:"Testar lat\xEAncia e resposta HTTP 200",busy:Ct?.status==="testing",hostUI:b,onClick:()=>void dt(z),dataAttrs:{"data-row-action":"test","data-model":z.model}}),mt(e,{kind:"apply","aria-label":`Aplicar ${Ne} no agente`,title:Ve.length===0?"Nenhum agente selecionado":z.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:Ve.length===0||z.accessMode==="blocked"||ce===z.model,busy:ce===z.model,hostUI:b,onClick:()=>void sa(z.model,z.group),dataAttrs:{"data-row-action":"apply","data-model":z.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,Qe.total===0?"0 modelos":`Mostrando ${Qe.startIdx}\u2013${Qe.endIdx} de ${Qe.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},np.map(z=>o("button",{key:z,type:"button",className:"nm-seg-btn","data-page-size":String(z),"data-active":he===z?"true":"false",onClick:()=>{Fe(z),De(1)}},`${z}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:Qe.page<=1,onClick:()=>De(z=>Math.max(1,z-1))},"Anterior"),o("span",{className:"nm-num"},`${Qe.page}/${Qe.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:Qe.page>=Qe.totalPages,onClick:()=>De(z=>Math.min(Qe.totalPages,z+1))},"Pr\xF3xima")))))}}function pp(a,t){var e,o;if(!t)return null;try{const n=a?.agents,r=Array.isArray((o=(e=n?.snapshot)==null?void 0:e.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(t.pubkey||"").trim().toLowerCase(),s=String(t.agentKey||"").trim(),d=String(t.name||"").trim().toLowerCase(),l=(s?r.find(u=>String(u?.key||"")===s):null)||(i?r.find(u=>String(u?.pubkey||"").toLowerCase()===i):null)||(d?r.find(u=>String(u?.name||"").toLowerCase()===d):null)||null;if(!l)return null;const c=(typeof n?.types=="function"?n.types():[]).find(u=>String(u?.key||"")===String(l.type||"")),m=Array.isArray(c?.tabs)?c.tabs:[],p=m.find(u=>u?.role==="activity"&&typeof u?.component=="function")||m.find(u=>typeof u?.component=="function"&&/activity|transcript/i.test(String(u?.id||u?.title||"")))||null;return p!=null&&p.component?{rawAgent:l,ActivityTabComponent:p.component}:null}catch{return null}}function mp(a){const t=a.react,e=t.createElement,o=typeof t?.Component=="function"?class extends t.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?e("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),e("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,s;t.useEffect(()=>{if(!n)return;const x=C=>{C.key==="Escape"&&r()};return window.addEventListener("keydown",x),()=>window.removeEventListener("keydown",x)},[n,r]);const d=t.useMemo(()=>pp(a,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),l=t.useCallback(()=>{},[]),c=t.useCallback(async()=>{},[]),m=t.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),p=t.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:l}},[n?.channelId,n?.opening,l]);if(!n)return null;const u=d?.rawAgent||null,g=d?.ActivityTabComponent||null,y=u?.name||n.name||n.agentKey||"Agente",v=(i=u?.config)!=null&&i.model?`${((s=u?.config)==null?void 0:s.provider)||"goose"} / ${u.config.model}`:"",f=`${u?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return e("div",{"data-nm-activity-drawer":"true",onClick:x=>{x.target===x.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},e("aside",{role:"complementary","aria-label":`Atividade de ${y}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},e("style",null,`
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
          `),e("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},u!=null&&u.picture?e("img",{src:u.picture,alt:y,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):e("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},y.slice(0,2).toUpperCase()),e("div",{style:{flex:1,minWidth:0}},e("div",{title:`Atividade de ${y}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${y}`),v&&e("div",{title:v,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},v)),e("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),e("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},g&&u?e(o,{resetKey:f},e(g,{key:`${u.key}:${n.channelId||""}:${n.rootId||""}`,agent:u,conversation:m,initialTranscript:p,close:r,save:c})):e("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${y} neste dispositivo.`))))}}const gp=`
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
`;function ri(a){const t=String(a||"").toLowerCase();return t.includes(":free")||t.includes("-free")||t.endsWith("free")}function kn(a){return String(a||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function Fl(a){const t=new Date(a);return`${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,"0")}-${String(t.getUTCDate()).padStart(2,"0")}`}function fp(a,t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);if(!e)return a;const o=Date.UTC(Number(e[1]),Number(e[2])-1,Number(e[3]));return Fl(o+t*864e5)}const vp=5*60*1e3;function hp(a,t,e,o,n,r,i){var s,d;if(!a)return null;const l=[];for(let c=1;c<=n;c++){const m=`${_o}usage_list_p${c}_${o}_${t}_${e}___`;let p=null;try{p=a.getItem(m)}catch{return null}if(!p)return c===1?null:l;try{const u=JSON.parse(p),g=Date.parse(u?.fetched_at||"");if(!Number.isFinite(g)||Math.abs(r-g)>i)return null;const y=Array.isArray((s=u?.data)==null?void 0:s.items)?u.data.items:[];l.push(...y);const v=typeof((d=u?.data)==null?void 0:d.pages)=="number"?u.data.pages:null;if(y.length<o||v!==null&&c>=v)break}catch{return null}}return l}async function El(a,t){var e;const o=String(t.token||"").trim();if(!o||o==="connected")return{};if(!Ft(o,t.preferMcp))return{};try{const n=t.nowMs??Date.now(),r=Fl(n),i=fp(r,-29),s=t.maxPages??5,d=100,l=t.storage!==void 0?t.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=hp(l,i,r,d,s,n,t.cacheTtlMs??vp);if(c!==null)return c.length>0?Ll(c):{};const m=await Et(a,{getToken:()=>o,storage:l,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:s,pageSize:d}),p=Array.isArray((e=m.data)==null?void 0:e.items)?m.data.items:[];return p.length>0?Ll(p):{}}catch{return{}}}function yp(a){const t=String(a||"").trim();if(!t)return"AG";const e=t.split(/\s+/).filter(Boolean);return e.length>=2?`${e[0].charAt(0)}${e[1].charAt(0)}`.toUpperCase():t.slice(0,2).toUpperCase()}function Ol(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function bp(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":Math.trunc(a).toLocaleString("pt-BR")}function xp(a,t=Date.now()){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";const o=Math.max(0,Math.floor((t-e)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function ii(a){const t=String(a||"").trim();return t?t.replace(/\s*\([^)]*\)\s*$/g,"").trim()||t:"padr\xE3o"}function si(a,t){return String(a||"").trim().toLowerCase().startsWith("tier/")?"unknown":Oa({model:a,groupId:t})}function li(a,t,e){const o=String(t||"").trim().toLowerCase(),n=String(e||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":Ht[a]||"Outros"}function Ll(a){const t={};for(const e of a||[]){if(!e||typeof e!="object")continue;const o=rr(e.session_id);if(!o||o===ma)continue;const n=kn(o);if(!n)continue;t[n]||(t[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=t[n];r.requests30d+=1;const i=e.actual_cost??e.total_cost,s=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=s,typeof e.created_at=="string"&&e.created_at.trim()){const d=Date.parse(e.created_at),l=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(d)&&(!Number.isFinite(l)||d>l)&&(r.lastUsedAt=e.created_at)}}return t}function kp(a,t){if(!t||typeof t!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const e=new Set,o=kn(a.key),n=kn(a.name);a.key&&e.add(a.key),o&&e.add(o),n&&e.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&e.add(r.slice(6)),r.startsWith("agent-")&&e.add(r.slice(6)));for(const r of e){const i=t[r];if(i)return i}for(const[r,i]of Object.entries(t)){const s=kn(r);if(s&&e.has(s))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function Oo(a){var t,e;try{const o=((e=(t=a?.agents)==null?void 0:t.snapshot)==null?void 0:e.call(t))||{},n=new Set(Array.isArray(o.running)?o.running.map(s=>String(s?.key||"")):[]),r=new Set,i=[];for(const s of[o.agents,o.running])if(Array.isArray(s))for(const d of s){const l=String(d?.key||"").trim();if(!l||r.has(l))continue;r.add(l);const c=d!=null&&d.config&&typeof d.config=="object"?d.config:{},m=String(d?.name||c?.name||l).trim()||l,p=typeof d?.picture=="string"&&d.picture.trim()?d.picture.trim():void 0;i.push({key:l,pubkey:typeof d?.pubkey=="string"?d.pubkey:void 0,name:m,picture:p,running:n.has(l)||d?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((s,d)=>s.running!==d.running?s.running?-1:1:s.name.localeCompare(d.name,"pt-BR"))}catch{return[]}}function wn(a){return Oo(a).length}function wp(a,t){const e=a.createElement;return e("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},e("div",{className:"nm-agents-filter-row"},e("input",{type:"search",className:"nm-input nm-agents-search",placeholder:t.searchPlaceholder,"aria-label":t.searchPlaceholder,"data-agent-search":"true",value:t.search,onChange:o=>t.onSearchChange(o.target.value)}),e("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${t.totalCount})`},{id:"online",label:`Online (${t.onlineCount})`},{id:"inactive",label:`Inativo (${t.inactiveCount})`}].map(o=>e("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":t.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":t.statusFilter===o.id?"true":"false",onClick:()=>t.onStatusFilterChange(o.id)},o.label))),e("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:t.sortBy,onChange:o=>t.onSortChange(o.target.value)},e("option",{value:"spend"},"Ordenar: gasto 30 d"),e("option",{value:"name"},"Ordenar: nome"),e("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),e("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},t.chips.map(o=>e("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,e("span",null,o.label),typeof o.count=="number"&&e("span",{className:"nm-filter-chip-count"},`${o.count}`))),t.hasActiveFilters&&e("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:t.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function Dl(a,t){const e=a.react,o=e.createElement,n=mp(a);return function({models:r,disabledModels:i,modelTests:s,onNotify:d,vipPolicy:l,onToggleVipAgent:c,onFailoverAgent:m,agentUsageBySlug:p,renderModelMark:u,hostUI:g,nowMs:y}){const[v,f]=e.useState(()=>Oo(a)),[x,C]=e.useState(""),[h,N]=e.useState("all"),[b,w]=e.useState(!1),[_,A]=e.useState("all"),[$,S]=e.useState(!1),[E,U]=e.useState("spend"),[I,T]=e.useState(null),[F,k]=e.useState({}),[j,L]=e.useState(null),[H,M]=e.useState(null),[D,V]=e.useState(!1),ae=e.useCallback(()=>{f(Oo(a))},[]);e.useEffect(()=>{ae();const Q=a?.agents;if(typeof Q?.subscribe=="function")try{const W=Q.subscribe(()=>{ae()});return()=>{typeof W=="function"&&W()}}catch{}},[ae]),e.useEffect(()=>{let Q=!0;return ha(a).then(W=>{if(!Q)return;const ue=Ea(),Se=ya({catalogModels:r,groups:t,usageByModel:W.byModel,usageSampleSize:W.sampleSize,liveProbes:s,disabledModels:i,tier:"tier2_balanced",policy:ue}),ye=Se.bestByTier.tier2_balanced||Se.bestByTier.geral;ye!=null&&ye.model&&ye!=null&&ye.group&&L({model:ye.model,group:ye.group})}).catch(()=>{}),()=>{Q=!1}},[r,i,s]);const P=e.useMemo(()=>{const Q=Ya(a);return Q.foundNames.length>0||!g?Q:Ya(g)},[g]),B=e.useMemo(()=>{if(!g||typeof g!="object")return null;const Q=(Se,ye)=>{try{return Se[ye]}catch{return}},W=Q(g,"IconButton"),ue=Q(g,"Tooltip");return typeof W!="function"&&typeof ue!="function"?null:{IconButton:typeof W=="function"?W:void 0,Tooltip:typeof ue=="function"?ue:void 0}},[g]),re=p??{},ge=e.useMemo(()=>{const Q=new Set(i||[]),W=(r||[]).filter(ue=>ue?.id&&!Q.has(ue.id)).map(ue=>({id:String(ue.id),group:String(ue.primaryGroup||Array.isArray(ue.groups)&&ue.groups[0]||"")}));return W.length>0?W:Object.values(t||{}).map(ue=>({id:ue.defaultModel,group:ue.id}))},[r,i]),ce=e.useMemo(()=>v.map(Q=>{const W=kp(Q,re),ue=W.cost30dUsd>0||W.requests30d>0||!!W.lastUsedAt,Se=si(Q.model,Q.provider),ye=Q.model.toLowerCase().startsWith("tier/")||Q.provider.toLowerCase()==="nexusmind_router"?"router":Se,$e=li(Se,Q.model,Q.provider),Ye=W.lastUsedAt?Date.parse(W.lastUsedAt):NaN;return{agent:Q,usage:W,hasUsage:ue,brand:Se,providerBucket:ye,providerLabel:$e,lastUsedMs:Number.isFinite(Ye)?Ye:0}}),[v,re]),q=e.useMemo(()=>{const Q=new Map;for(const W of ce){const ue=Q.get(W.providerBucket);ue?ue.count+=1:Q.set(W.providerBucket,{key:W.providerBucket,brand:W.brand,label:W.providerLabel,count:1,sampleModel:W.agent.model})}return Array.from(Q.values()).sort((W,ue)=>ue.count!==W.count?ue.count-W.count:W.label.localeCompare(ue.label,"pt-BR"))},[ce]),ee=e.useMemo(()=>{const Q=x.trim().toLowerCase();return ce.filter(W=>{const{agent:ue,hasUsage:Se,providerBucket:ye,providerLabel:$e}=W;return!(h==="online"&&!ue.running||h==="inactive"&&ue.running||b&&!Se||_!=="all"&&ye!==_||$&&!ri(ue.model)||Q&&!ue.name.toLowerCase().includes(Q)&&!ue.model.toLowerCase().includes(Q)&&!ue.provider.toLowerCase().includes(Q)&&!$e.toLowerCase().includes(Q))}).sort((W,ue)=>E==="name"?W.agent.name.localeCompare(ue.agent.name,"pt-BR"):E==="last_used"?ue.lastUsedMs!==W.lastUsedMs?ue.lastUsedMs-W.lastUsedMs:ue.usage.cost30dUsd!==W.usage.cost30dUsd?ue.usage.cost30dUsd-W.usage.cost30dUsd:W.agent.name.localeCompare(ue.agent.name,"pt-BR"):ue.usage.cost30dUsd!==W.usage.cost30dUsd?ue.usage.cost30dUsd-W.usage.cost30dUsd:ue.usage.requests30d!==W.usage.requests30d?ue.usage.requests30d-W.usage.requests30d:W.agent.running!==ue.agent.running?W.agent.running?-1:1:W.agent.name.localeCompare(ue.agent.name,"pt-BR"))},[ce,x,h,b,_,$,E]),oe=x.trim().length>0||h!=="all"||b||_!=="all"||$,K=e.useMemo(()=>ee.filter(Q=>Q.hasUsage),[ee]),le=e.useMemo(()=>ee.filter(Q=>!Q.hasUsage),[ee]),X=!oe&&E==="spend"&&K.length>0&&le.length>0,ne=X?K:ee,me=X?le:[],de=D,he=e.useMemo(()=>v.filter(Q=>ri(Q.model)).length,[v]),Fe=e.useMemo(()=>v.filter(Q=>Q.running).length,[v]),Oe=Math.max(0,v.length-Fe),De=e.useMemo(()=>ce.filter(Q=>Q.hasUsage).length,[ce]),G=e.useMemo(()=>ce.reduce((Q,W)=>Q+W.usage.cost30dUsd,0),[ce]),fe=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],Te=Q=>{const W=String(Q||"").toLowerCase();return/\biris\b/.test(W)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(W)&&!/arquit/.test(W)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(W)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(W)?"tier/fast":"tier/code"},Ze=(Q,W,ue)=>{if(String(Q||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const Se=ge.find(ye=>ye.id===Q);if(Se!=null&&Se.group)return Se.group;if(W&&Q===W&&ue)return ue},Le=Q=>{const W=String(Q||"").toLowerCase();if(W.startsWith("tier/"))return"nexusmind_router";const ue=ge.find(Se=>Se.id===Q);return ue!=null&&ue.group?ue.group:W.includes("grok")?"nexusmind_grok":W.includes("gemini")||W.includes("thinking")?"nexusmind_antigravity":W.includes("claude")?"nexusmind_anthropic":"nexusmind_openai"},[O,ve]=e.useState(!1),be=async()=>{const Q=a?.agents;if(typeof Q?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}ve(!0);let W=0;try{const ue=Oo(a);for(const Se of ue){const ye=Te(Se.name);if(Se.provider.toLowerCase()==="nexusmind_router"&&Se.model.toLowerCase()===ye)continue;const $e={...Se.config&&typeof Se.config=="object"?Se.config:{},provider:"nexusmind_router",model:ye};try{await Q.save(Se.key,{config:$e}),W+=1}catch{}}ae(),d({type:"success",text:W>0?`${W} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{ve(!1)}},ke=async(Q,W,ue)=>{var Se,ye;const $e=a?.agents;if(typeof $e?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const Ye=ue||Le(W);T(Q.key);try{const dt=Oo(a).find(Je=>Je.key===Q.key)||Q,Qe={...dt.config&&typeof dt.config=="object"?dt.config:{},provider:Ye,model:W};await $e.save(Q.key,{config:Qe}),ae(),d({type:"success",text:`${Q.name} atualizado para ${W} (${Ye.replace("nexusmind_","")}).`});try{(ye=(Se=a?.notifications)==null?void 0:Se.notify)==null||ye.call(Se,{title:"NexusMind Gateway",body:`${Q.name} \u2192 ${W}`})}catch{}}catch(dt){d({type:"error",text:`Falha ao atualizar ${Q.name}: ${dt?.message||dt}`})}finally{T(null)}},Ge=()=>{var Q,W;try{(W=(Q=a?.navigation)==null?void 0:Q.open)==null||W.call(Q,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},we=(Q,W,ue=16)=>{if(ue===16&&typeof u=="function")return u(Q,W);const Se=si(Q,W),ye=li(Se,Q,W),$e=String(Q||"").toLowerCase().startsWith("tier/")||String(W||"").toLowerCase()==="nexusmind_router";return st(e,{brand:Se,model:$e?ye:Q,groupId:W,groupLabel:ye,size:ue,hostIcons:P,title:ye})},Pe=Q=>{const{agent:W,usage:ue}=Q,Se=I===W.key,ye=ri(W.model),$e=F[W.key]??W.model,Ye=Ze($e,W.model,W.provider),dt=!!($e&&$e!==W.model),Qe=!!(l&&pa(W.name,l)),Je=!!(j&&!Qe&&W.model!==j.model),ze=we(W.model,W.provider,16),Bt=si($e,Ye),jt=li(Bt,$e,Ye),Sa=String($e||"").toLowerCase().startsWith("tier/")||String(Ye||"").toLowerCase()==="nexusmind_router",Dt=st(e,{brand:Bt,model:Sa?jt:$e,groupId:Ye,groupLabel:jt,size:16,hostIcons:P,title:jt}),ia=Ol(ue.cost30dUsd),sa=bp(ue.requests30d),ut=xp(ue.lastUsedAt,y);return o("div",{key:W.key,className:"nm-agent-row",role:"listitem","data-agent-row":W.key},o("div",{className:"nm-agent-main"},W.picture?o("img",{src:W.picture,alt:W.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},yp(W.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:W.name},W.name),Qe&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":W.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:W.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),W.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},ze?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},ze):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":W.key,title:W.model},W.model),ye&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":W.key,title:ue.requests30d>0?`${ia} em 30 d (${sa} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ue.cost30dUsd>0?600:400,color:ue.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},ia),o("span",{className:"nm-num","data-agent-last-used":W.key,title:ue.lastUsedAt?`\xDAltimo uso: ${ue.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},ut))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":W.key,"data-agent-picker-brand":Bt},o("span",{"data-agent-picker-mark":W.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Dt),o("select",{"data-agent-model-select":W.key,"aria-label":`Modelo de ${W.name}`,title:$e,value:$e,onChange:nt=>k(_t=>({..._t,[W.key]:nt.target.value}))},!fe.some(nt=>nt.id===W.model)&&!ge.some(nt=>nt.id===W.model)&&o("option",{key:"__current",value:W.model},ii(W.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},fe.map(nt=>o("option",{key:nt.id,value:nt.id},ii(nt.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},ge.slice(0,80).map(nt=>o("option",{key:nt.id,value:nt.id},ii(nt.id)))))),dt&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":W.key,onClick:()=>ke(W,$e),disabled:Se,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},Se?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":W.key},mt(e,{kind:"test","aria-label":`Atividade de ${W.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${W.name}`,hostUI:B,onClick:()=>{M({agentKey:W.key,pubkey:W.pubkey,name:W.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":W.key}}),c&&l&&mt(e,{kind:"vip","aria-label":Qe?`Remover prote\xE7\xE3o VIP de ${W.name}`:`Proteger ${W.name} como VIP`,title:Qe?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:Qe,hostUI:B,onClick:()=>c(W.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":W.key}}),m&&mt(e,{kind:"power","aria-label":`Failover de ${W.name}`,title:`Failover \u2014 trocar modelo de ${W.name} respeitando isolamento VIP`,disabled:Se,busy:Se,hostUI:B,onClick:async()=>{T(W.key);try{await m(W.key),ae()}finally{T(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":W.key}}),Je&&mt(e,{kind:"qualify","aria-label":`Usar modelo #1 em ${W.name}`,title:`Usar #1 (${j.model})`,disabled:Se,busy:Se,hostUI:B,onClick:()=>ke(W,j.model,j.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":W.key}}))))},Ve=[{id:"used-30d",label:"Com uso em 30 d",count:De,active:b,onClick:()=>w(Q=>!Q),dataAttrs:{"data-agent-filter-used30d":"true"}},...he>0?[{id:"only-free",label:"S\xF3 :free",count:he,active:$,onClick:()=>S(Q=>!Q),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...q.map(Q=>({id:`prov:${Q.key}`,label:Q.label,count:Q.count,icon:st(e,{brand:Q.brand,model:Q.key==="router"?Q.label:Q.sampleModel,groupLabel:Q.label,size:14,hostIcons:P,title:Q.label}),active:_===Q.key,onClick:()=>A(W=>W===Q.key?"all":Q.key),dataAttrs:{"data-agent-provider-chip":Q.key}}))],He=()=>{C(""),N("all"),w(!1),A("all"),S(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},hn),o("style",{"data-nm-agents-v5":"true"},gp),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${v.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Fe} online`),G>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},Ol(G))):v.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),he>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${he} usando :free`),j&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${j.model}`},`#1 ${j.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:O,onClick:be,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},O?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:ae,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Ge,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),wp(e,{search:x,onSearchChange:C,searchPlaceholder:"Buscar agente ou modelo",statusFilter:h,onStatusFilterChange:N,totalCount:v.length,onlineCount:Fe,inactiveCount:Oe,sortBy:E,onSortChange:U,chips:Ve,hasActiveFilters:oe,onClearFilters:He}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},ne.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},v.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):ne.map(Pe)),me.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":de?"true":"false",onClick:()=>V(Q=>!Q),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${me.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},de?"Ocultar":"Mostrar")),de&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},me.map(Pe)))),o(n,{target:H,onClose:()=>M(null)}))}}function di(a){const t=a.errorCause||a.reason||"",e=xo(t,a.httpStatus),o=a.errorCause?a.errorCause:lr(a.errorKind,a.reason,e);return a.errorKind!=="unknown"&&a.errorKind!=="ok"?{badge:e?`HTTP ${e} \xB7 ${a.errorKind}`:a.errorKind,detail:o}:e?{badge:`HTTP ${e}`,detail:o}:/manual/i.test(t)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const Pl={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},Ul={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},ql="nexusmind_quarantine_v1",Rl="nexusmind_failover_log_v1",Bl="nexusmind_autopilot_cfg_v1",_p="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function _n(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Bl);if(!e)return{...Pl};const o=JSON.parse(e);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...Pl}}}function Sp(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,Bl,JSON.stringify(a))}catch{}}function Xt(a=Date.now()){var t,e;try{const o=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,ql);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,s]of Object.entries(n)){const d=Date.parse(s?.expiresAt||"");Number.isFinite(d)&&d>a&&(r[i]=s)}return r}catch{return{}}}function ui(a){var t,e;try{(e=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||e.call(t,ql,JSON.stringify(a))}catch{}}function jl(a,t,e,o,n,r=Date.now()){const i=Aa(e,o),s=Ul[i]||Ul.unknown,d=Xt(r),l=d[a],c={model:a,group:t,reason:String(e||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+s).toISOString(),hitCount:(l?.hitCount||0)+1,lastAgent:n||l?.lastAgent};return d[a]=c,ui(d),c}function ci(a){if(!a)return ui({}),{};const t=Xt();return delete t[a],ui(t),t}function Lo(){var a,t;try{const e=(t=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:t.call(a,Rl);if(!e)return[];const o=JSON.parse(e);return Array.isArray(o)?o:[]}catch{return[]}}async function Kl(a,t){var e,o;const n=Lo(),r=[t,...n].slice(0,60);try{(o=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||o.call(e,Rl,JSON.stringify(r))}catch{}const i=a?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(_p,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function Wl(a){var t,e,o,n,r;const i=a.vipPolicy||ca(),s=a.qualityBench||ja(),d=a.quarantines||Xt(),l=a.disabledModels||[],c=pa(a.agentName,i),m=String(a.currentModel||"").trim().toLowerCase(),p=h=>!!d[h],u=h=>{const N=s[h];return!!(N&&!N.online)};if(c){const h=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(_=>{if(!_||gt(_)||_.toLowerCase()===m)return!1;const A=$t(_,a.groups);return!(Ra(_,A?.id,i,l)==="blocked"||p(_)||u(_))}),N=_=>_.sort((A,$)=>{const S=s[A],E=s[$],U=(S!=null&&S.toolCallOk?50:0)+(S?.qualityScore??0);return(E!=null&&E.toolCallOk?50:0)+(E?.qualityScore??0)-U}),b=h.filter(_=>!Wt(_));if(b.length>0){N(b);const _=b[0],A=$t(_,a.groups);return{ok:!0,isVip:!0,model:_,group:A?.id||"nexusmind_anthropic",score:((t=s[_])==null?void 0:t.qualityScore)??95,reason:`Failover VIP pago para ${a.agentName}: ${_} (${A?.id||"vip"}).`}}const w=(((e=a.rankingSnapshot)==null?void 0:e.models)||[]).filter(_=>{var A;const $=String(_?.model||"").trim();if(!$||$.toLowerCase()===m||gt($)||Wt($)||_.isDisabled||_.online===!1||p($)||u($))return!1;const S=_.group||((A=$t($,a.groups))==null?void 0:A.id);if(Ra($,S,i,l)==="blocked")return!1;const E=s[$];return!!(_.evalApproved===!0||_.toolCallOk===!0||E&&E.online&&E.toolCallOk===!0)}).sort((_,A)=>(A.score||0)-(_.score||0));if(w.length>0){const _=w[0];return{ok:!0,isVip:!0,model:_.model,group:_.group||((o=$t(_.model,a.groups))==null?void 0:o.id)||"nexusmind_openai",score:_.score??90,reason:`Failover VIP (pago alternativo) para ${a.agentName}: ${_.model}.`}}if(h.length>0){N(h);const _=h[0],A=$t(_,a.groups);return{ok:!0,isVip:!0,model:_,group:A?.id||"nexusmind_openai",score:((n=s[_])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${a.agentName}: ${_}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${a.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const g=[],y=new Set,v=(h,N,b,w)=>{var _;const A=String(h||"").trim();if(!A||y.has(A.toLowerCase())||A.toLowerCase()===m||gt(A))return;y.add(A.toLowerCase());const $=N||((_=$t(A,a.groups))==null?void 0:_.id)||"nexusmind_openai";if(Ra(A,$,i,l)!=="auto"||p(A)||u(A))return;const S=s[A],E=!!(w===!0||S&&S.online&&S.toolCallOk===!0);if(S&&S.toolCallOk===!1)return;const U=E?40:0,I=S?S.qualityScore*.65+b*.35:b;g.push({model:A,group:$,score:Number((I+U).toFixed(1)),toolCallOk:S?S.toolCallOk:E?!0:null,evalApproved:E})};for(const h of((r=a.rankingSnapshot)==null?void 0:r.models)||[])h.isDisabled||h.online===!1||v(h.model,h.group,h.score,!!(h.evalApproved??h.toolCallOk));const f=g.some(h=>h.evalApproved);if(!f)for(const h of Object.values(a.groups))h!=null&&h.defaultModel&&v(h.defaultModel,h.id,65,!1);const x=f?g.filter(h=>h.evalApproved):g;x.sort((h,N)=>h.evalApproved!==N.evalApproved?h.evalApproved?-1:1:h.toolCallOk===!0!=(N.toolCallOk===!0)?h.toolCallOk===!0?-1:1:N.score-h.score);const C=x[0];return C?{ok:!0,isVip:!1,model:C.model,group:C.group,score:C.score,reason:`Failover Eval-First para ${a.agentName}: ${C.model} (${C.group}, score ${C.score}${C.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${a.agentName}.`}}async function Cp(a,t,e,o,n){if(!o.ok||!o.model)return o;const r=a?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(s=>!s.isDisabled&&s.online!==!1&&(s.evalApproved===!0||s.toolCallOk===!0)).filter(s=>e?s.accessMode!=="blocked":s.accessMode==="auto"||!s.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const s=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${t} (${e?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),d=String(s?.choice||s?.decision||s?.option||"").toLowerCase(),l=i.find(c=>d.includes(String(c.model||"").toLowerCase()));if(l&&l.model!==o.model)return{...o,model:l.model,group:l.group,score:l.score,reason:`${o.reason} [Decision API \u2192 ${l.model}]`}}catch{}return o}async function Do(a,t,e){var o,n,r,i,s;const d=a?.agents,l=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...l.running||[],...l.agents||[]],m=String(e.agentKeyOrName||"").trim().toLowerCase(),p=c.find(S=>String(S?.key||"").toLowerCase()===m||String(S?.name||"").toLowerCase()===m||String(S?.name||"").toLowerCase().includes(m)),u=p?.name||e.agentKeyOrName,g=p?.key||e.agentKeyOrName,y=((n=p?.config)==null?void 0:n.model)||null,v=((r=p?.config)==null?void 0:r.provider)||((i=$t(y||"",t))==null?void 0:i.id)||"nexusmind_openai",f=e.vipPolicy||ca(),x=pa(u,f),C=xo(e.errorText,e.httpStatus),h=e.errorText?Aa(e.errorText,C):"unknown",N=lr(h,e.errorText||"Failover acionado manualmente",C);if(String(v).toLowerCase()==="nexusmind_router"||String(y||"").toLowerCase().startsWith("tier/")){const S={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:u,isVip:x,fromModel:y,toModel:y,toGroup:"nexusmind_router",reason:e.errorText||"Roteador local ativo",httpStatus:C,errorKind:h,errorCause:N,trigger:e.trigger,applied:!1,wokeAgent:!1,note:`${u} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${y}); failover tratado in-flight.`};return await Kl(a,S),S}y&&e.errorText&&jl(y,v,e.errorText,e.httpStatus,u);let b=Wl({agentName:u,currentModel:y,rankingSnapshot:e.rankingSnapshot,vipPolicy:f,qualityBench:e.qualityBench,disabledModels:e.disabledModels,groups:t});b=await Cp(a,u,x,b,e.rankingSnapshot);let w=!1,_=!1,A=b.reason;if(b.ok&&b.model&&p&&typeof d?.save=="function")try{const S={...p.config&&typeof p.config=="object"?p.config:{},model:b.model,provider:b.group||"nexusmind_openai"};if(await d.save(p.key,{config:S}),w=!0,e.wakeAfter&&typeof d?.wake=="function")try{await d.wake(p.key),_=!0}catch{}if(e.notify&&typeof((s=a?.notifications)==null?void 0:s.send)=="function")try{a.notifications.send({title:x?`Failover VIP \xB7 ${u}`:`Failover Autom\xE1tico \xB7 ${u}`,body:`${y||"anterior"} \u2192 ${b.model} (${h})`})}catch{}}catch(S){A=`Falha ao salvar agente: ${S?.message||S}`}else p||(A=`Agente '${e.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const $={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:g,agentName:u,isVip:x,fromModel:y,toModel:b.model,toGroup:b.group,reason:e.errorText||"Failover acionado manualmente",httpStatus:C,errorKind:h,errorCause:N,trigger:e.trigger,applied:w,wokeAgent:_,note:A};await Kl(a,$);try{const S=globalThis;typeof S?.dispatchEvent=="function"&&typeof S?.CustomEvent=="function"&&S.dispatchEvent(new S.CustomEvent("nexusmind.failover.completed",{detail:$}))}catch{}return $}function Gl(a){var t,e,o,n,r;const i=[],s=(e=(t=a?.relay)==null?void 0:t.snapshot)==null?void 0:e.call(t),d=(o=s?.session)==null?void 0:o.agentActivity;if(!d||typeof d!="object")return i;const l=((r=(n=a?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...l.running||[],...l.agents||[]],m=new Map;for(const u of c)u!=null&&u.pubkey&&m.set(String(u.pubkey).toLowerCase(),u),u!=null&&u.key&&m.set(String(u.key).toLowerCase(),u);const p=d instanceof Map?Array.from(d.entries()):Object.entries(d);for(const[u,g]of p){const y=Array.isArray(g)?g:g&&typeof g=="object"?[g]:[];for(const v of y){const f=String(v?.error||v?.statusText||v?.message||"");if(!(v?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(f))||!f)continue;const x=Aa(f);if(x==="ok"||x==="unknown")continue;const C=String(v?.agentPubkey||v?.pubkey||u||"").toLowerCase(),h=m.get(C),N=h?.key||u,b=h?.name||v?.agentName||u,w=String(v?.turnId||v?.id||v?.updatedAt||""),_=`${N}:${x}:${w||f.slice(0,48)}`;i.push({agentKey:N,agentName:b,errorText:f.slice(0,220),errorKind:x,signature:_})}}return i}function Vl(a={}){const t=String(a.monitorHealth||"").trim().toLowerCase(),e=a.routerHealth,o=a.profileStatus,n=a.dashboardStatus,r=Number(a.modelsCount||0);return t==="critical"||t==="down"||t==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:e&&e.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||a.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:t==="warning"||t==="degraded"||e&&typeof e.openCircuits=="number"&&e.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||a.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:t==="healthy"||t==="ok"||e?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function Hl(a,t){const e=a.createElement;return e("span",{className:"nm-health-pill","data-health":t.state,"data-tone":t.tone,title:t.title||t.label},e("i",{className:"nm-led","data-tone":t.tone,"aria-hidden":"true"}),e("span",null,t.label))}function Ql(a,t){var e,o;const n=a.createElement,r=(e=t.hostUI)==null?void 0:e.PanelHeader,i=(o=t.hostUI)==null?void 0:o.Tabs,s=t.tabVariant??"segmented",d=typeof i=="function"&&t.tabsStyle!=="v3",l=t.tabs.map(g=>({value:g.id,label:g.count!==void 0&&g.count!==null&&g.count!==""?`${g.label} (${g.count})`:g.label,disabled:g.disabled})),c=d?n(i,{value:t.activeTab,items:l,label:t.navLabel??t.title,onValueChange:t.onTabChange,variant:s}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":t.navLabel??t.title,"data-variant":s},t.tabs.map(g=>{const y=t.activeTab===g.id,v=g.count!==void 0&&g.count!==null&&g.count!=="";return n("button",{key:g.id,type:"button",role:"tab","aria-selected":y?"true":"false",className:"nm-tab","data-active":y?"true":"false",disabled:!!g.disabled,onClick:()=>t.onTabChange(g.id)},g.label,v?n("span",{className:"nm-tab-count nm-num"},String(g.count)):null)})),m=n("span",{className:"nm-brand"},t.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},t.icon):null,n("span",{className:"nm-shell-title"},t.title),t.statusBadge??null),p=typeof r=="function"?n(r,{title:m,actions:t.actions,variant:t.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},t.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},t.icon):null,n("h1",{className:"nm-shell-title"},t.title),t.statusBadge??null),t.actions?n("div",{className:"nm-shell-actions"},t.actions):null),u=d?n("div",{className:"nm-shell-nav-wrap"},c):c;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":d?"true":"false"},p,u,t.banner??null,n("div",{className:"nm-shell-body"},t.children))}const Np="https://nexusmind.digital",Sn=`${Np}/redeem`,Xl="overview";function pi(a){const t=Number.isFinite(a)?a:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(t).replace(/\u00a0/g," ")}function Jl(a={}){const t=Number(a.activeModelsCount||0),e=Number(a.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:t>0?t:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:e>0?e:void 0},...a.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function Yl(a,t){const e=a.createElement;return e("div",{className:"nm-status-border","data-status":t.status,"data-pulse":t.pulse?"true":"false",role:t.ariaLabel?"region":void 0,"aria-label":t.ariaLabel,style:t.padding?{padding:t.padding}:void 0},t.children)}function Za(a,t){const e=a.createElement,o=t.kind??"custom",n=t.tone??"neutral";return e("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:t.title??`${t.label}: ${t.value}`},e("span",{className:"nm-metric-chip-label"},t.label),e("span",{className:"nm-metric-chip-val"},t.value))}function mi(a="accent"){switch(a){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function Zl(a,t){const e=a.createElement,o=Math.max(40,t.width??112),n=Math.max(16,t.height??28),r=2,i=(t.values||[]).filter(f=>typeof f=="number"&&Number.isFinite(f)),s=mi(t.tone);if(i.length===0)return e("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":t.ariaLabel??"Sem dados"},e("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const d=Math.min(...i),l=Math.max(...i)-d||1,c=o-r*2,m=n-r*2,p=i.map((f,x)=>{const C=i.length===1?o/2:r+x/(i.length-1)*c,h=r+(1-(f-d)/l)*m;return[Number(C.toFixed(2)),Number(h.toFixed(2))]}),u=p.map(([f,x],C)=>`${C===0?"M":"L"}${f} ${x}`).join(" "),g=p[p.length-1],y=p[0],v=p.length>1?`${u} L${g[0]} ${n-r} L${y[0]} ${n-r} Z`:"";return e("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":t.ariaLabel??"Tend\xEAncia"},v&&e("path",{d:v,fill:s,fillOpacity:.14}),p.length>1&&e("path",{d:u,fill:"none",stroke:s,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),e("circle",{cx:g[0],cy:g[1],r:2.3,fill:s}))}let Mp=0;function ed(a,t){const e=a.createElement,o=Math.max(120,t.width??360),n=Math.max(64,t.height??110),r=6,i=8,s=(t.points||[]).filter(b=>b&&typeof b.value=="number"&&Number.isFinite(b.value)),d=mi(t.tone),l=t.formatValue??(b=>String(b));if(s.length===0)return e("div",{className:"nm-area-chart","data-empty":"true"},e("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=s.map(b=>b.value),m=Math.min(...c),p=Math.max(...c),u=p-m||1,g=o-r*2,y=n-i*2,v=s.map((b,w)=>{const _=s.length===1?o/2:r+w/(s.length-1)*g,A=i+(1-(b.value-m)/u)*y;return[Number(_.toFixed(2)),Number(A.toFixed(2)),b]}),f=v.map(([b,w],_)=>`${_===0?"M":"L"}${b} ${w}`).join(" "),x=v[0],C=v[v.length-1],h=v.length>1?`${f} L${C[0]} ${n-i} L${x[0]} ${n-i} Z`:"",N=`nm-area-grad-${++Mp}`;return e("div",{className:"nm-area-chart"},e("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":t.ariaLabel??"Gr\xE1fico de \xE1rea"},e("defs",null,e("linearGradient",{id:N,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",style:{stopColor:d,stopOpacity:.24}}),e("stop",{offset:"100%",style:{stopColor:d,stopOpacity:0}}))),[0,.5,1].map((b,w)=>e("line",{key:w,x1:r,y1:Number((i+b*y).toFixed(2)),x2:o-r,y2:Number((i+b*y).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),h&&e("path",{d:h,fill:`url(#${N})`}),v.length>1&&e("path",{d:f,fill:"none",stroke:d,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),v.map(([b,w,_],A)=>e("circle",{key:`${_.label}-${A}`,cx:b,cy:w,r:A===v.length-1?3.5:2,fill:A===v.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":d,stroke:A===v.length-1?d:void 0,style:A===v.length-1?{strokeWidth:2}:void 0}))),e("div",{className:"nm-area-chart-axis"},e("span",null,s[0].label),e("span",null,`m\xEDn ${l(m)} \xB7 m\xE1x ${l(p)}`),e("span",null,s[s.length-1].label)))}function Cn(a,t){const e=a.createElement,o=t.items||[];if(o.length===0)return e("div",{className:"nm-bar-list","data-empty":"true"},e("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(t.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return e("div",{className:"nm-bar-list",role:"list","aria-label":t.ariaLabel??"Lista de barras"},o.map((r,i)=>{const s=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),d=mi(r.tone);return e("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},e("div",{className:"nm-bar-list-head"},e("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,e("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),e("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},e("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?e("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),e("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},e("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),e("rect",{x:0,y:0,width:Number(s.toFixed(2)),height:6,rx:3,fill:d})))}))}let gi=0;function eo(a){gi+=1;const t=String(a||"").replace(/[^a-zA-Z0-9_-]/g,"");return t?`nm-trend-grad-${t}-${gi}`:`nm-trend-grad-${gi}`}function Ap(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":a==="danger"?"var(--nm-danger)":a==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function fi(a){const t=a.createElement;return function(e){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=typeof a.useMemo=="function"?a.useMemo(()=>eo(r),[]):eo(r),[s,d]=a.useState(null),l=(e.points||[]).filter(K=>K&&typeof K.value=="number"&&Number.isFinite(K.value));if(l.length===0)return t("div",{className:"ov-chart-empty",...e.wrapperAttr||{}},e.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,e.width??680),m=Math.max(80,e.height??160),p=6,u=6,g=18,y=18,v=c-p-u,f=m-g-y,x=e.accentColor||Ap(e.tone),C=e.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",h=e.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",N=e.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",b=e.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",w=e.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",_=l.map(K=>K.value),A=typeof e.avgValue=="number"&&Number.isFinite(e.avgValue)&&e.avgValue>0?e.avgValue:null,$=Math.max(..._,A??0,.01),S=l.map((K,le)=>{const X=l.length===1?p+v/2:p+le/(l.length-1)*v,ne=g+f-K.value/$*f;return{x:X,y:ne,pt:K}}),E=S[S.length-1],U=!!(E!=null&&E.pt.isPartialToday&&S.length>=2),I=U?S.slice(0,-1):S,T=U?S[S.length-2]:null,F=U?E:null,k=I.map((K,le)=>`${le===0?"M":"L"}${K.x.toFixed(1)},${K.y.toFixed(1)}`).join(" "),j=I.length>0?I:S,L=(g+f).toFixed(1),H=j.length>=2?`${j.map((K,le)=>`${le===0?"M":"L"}${K.x.toFixed(1)},${K.y.toFixed(1)}`).join(" ")} L${j[j.length-1].x.toFixed(1)},${L} L${j[0].x.toFixed(1)},${L} Z`:"",M=A!==null?g+f-A/$*f:null,D=s!==null&&s>=0&&s<S.length?s:null,V=D!==null?S[D]:null,ae=S.length-1,P=D!==null?D:ae,B=S[P],re="var(--ov-fg, var(--nm-fg, var(--text-primary)))",ge=K=>le=>{const X=le?.key;X==="ArrowLeft"?(typeof le?.preventDefault=="function"&&le.preventDefault(),d(Math.max(0,K-1))):X==="ArrowRight"?(typeof le?.preventDefault=="function"&&le.preventDefault(),d(Math.min(S.length-1,K+1))):X==="Home"?(typeof le?.preventDefault=="function"&&le.preventDefault(),d(0)):X==="End"?(typeof le?.preventDefault=="function"&&le.preventDefault(),d(S.length-1)):X==="Escape"&&(typeof le?.preventDefault=="function"&&le.preventDefault(),d(null))},ce=((o=l[0])==null?void 0:o.label)||"",q=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",ee=E!=null&&E.pt.isPartialToday?"hoje, parcial":E?.pt.label||"",oe=l.length>1?v/(l.length-1):v;return t("div",{className:"ov-chart-wrap","data-active-index":D!==null?String(D):"",style:{position:"relative",display:"flex",flexDirection:"column",gap:e.fixedReadout?"10px":"0px",width:"100%",minWidth:0},onMouseLeave:()=>d(null),...e.wrapperAttr||{}},e.fixedReadout&&B&&t("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":D!==null?"hover":"default","data-readout-index":String(P),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:w,border:`1px solid ${b}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},t("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:re,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},B.pt.tooltipTitle||(B.pt.isPartialToday?`${B.pt.label} (hoje, parcial)`:B.pt.label)),t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},t("span",{"data-sync-metric":e.readoutMetricId||"value",style:{display:"inline-flex",alignItems:"center",gap:"6px",color:re,whiteSpace:"nowrap"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:x,display:"inline-block",flexShrink:0}}),e.readoutMetricLabel?t("span",{style:{color:N}},e.readoutMetricLabel):null,t("strong",{"data-sync-metric-value":e.readoutMetricId||"value",style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},B.pt.tooltipValue||String(B.pt.value))))),!e.fixedReadout&&V&&t("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:w,border:`1px solid ${b}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},t("div",{style:{fontWeight:600}},V.pt.tooltipTitle||(V.pt.isPartialToday?`${V.pt.label} (hoje, parcial)`:V.pt.label)),V.pt.tooltipValue&&t("div",null,V.pt.tooltipValue),V.pt.tooltipSub&&t("div",{style:{color:N,fontSize:"11px"}},V.pt.tooltipSub)),t("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${m}`,role:"img","aria-label":e.ariaLabel||"Gr\xE1fico de tend\xEAncia"},t("defs",null,t("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:x,stopOpacity:.22}}),t("stop",{offset:"100%",stopOpacity:0,style:{stopColor:x,stopOpacity:0}}))),t("line",{x1:p,y1:g+f,x2:c-u,y2:g+f,stroke:h,style:{strokeWidth:1}}),H&&t("path",{d:H,fill:`url(#${i})`}),M!==null&&t("g",{"data-avg-line":"true"},t("line",{x1:p,y1:M.toFixed(1),x2:c-u,y2:M.toFixed(1),stroke:N,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),e.avgLabel&&t("text",{x:(c-u-6).toFixed(1),y:Math.max(12,M-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:N}},e.avgLabel)),k&&t("path",{d:k,fill:"none",stroke:x,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),T&&F&&t("g",{"data-partial-today-segment":"true"},t("line",{x1:T.x.toFixed(1),y1:T.y.toFixed(1),x2:F.x.toFixed(1),y2:F.y.toFixed(1),stroke:x,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),t("circle",{cx:F.x.toFixed(1),cy:F.y.toFixed(1),r:"4",fill:C,stroke:x,style:{strokeWidth:2}})),!U&&E&&t("circle",{cx:E.x.toFixed(1),cy:E.y.toFixed(1),r:"4",fill:C,stroke:x,style:{strokeWidth:2}}),V&&t("g",null,t("line",{x1:V.x.toFixed(1),y1:g,x2:V.x.toFixed(1),y2:g+f,stroke:b,style:{strokeWidth:1,strokeDasharray:"2 2"}}),t("circle",{cx:V.x.toFixed(1),cy:V.y.toFixed(1),r:"4.5",fill:x,stroke:C,style:{strokeWidth:2}})),S.map((K,le)=>t("rect",{key:K.pt.id||`${K.pt.label}-${le}`,"data-area-hit-index":String(le),x:Math.max(0,K.x-oe/2).toFixed(1),y:0,width:Math.max(10,oe).toFixed(1),height:m,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>d(le),onFocus:()=>d(le),onKeyDown:ge(le),tabIndex:0,"aria-label":K.pt.tooltipValue?`${K.pt.tooltipTitle||K.pt.label}: ${K.pt.tooltipValue}`:K.pt.label}))),t("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:N,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},t("span",null,ce),q?t("span",null,q):null,t("span",{style:E!=null&&E.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},ee)))}}function td(a){if(a.accentColor)return a.accentColor;switch(a.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function Tp(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function ad(a){const t=a.createElement;return function(e){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=(e.series||[]).filter(Boolean),s=(e.points||[]).filter(Boolean),d=typeof a.useMemo=="function"?a.useMemo(()=>{const M={};for(const D of i)M[D.id]=eo(`${r}-${D.id}`);return M},[i.map(M=>M.id).join("|")]):(()=>{const M={};for(const D of i)M[D.id]=eo(`${r}-${D.id}`);return M})(),[l,c]=a.useState(null),m=e.activeIndex!==void 0?e.activeIndex:l,p=M=>{e.onActiveIndexChange&&e.onActiveIndexChange(M),e.activeIndex===void 0&&c(M)};if(i.length===0||s.length===0)return t("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...e.wrapperAttr||{}},e.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const u=Math.max(160,e.width??680),g=Math.max(56,e.rowHeight??74),y=6,v=6,f=10,x=10,C=u-y-v,h=g-f-x,N="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",b="var(--ov-border, var(--nm-border, var(--border-primary)))",w="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",_="var(--ov-fg, var(--nm-fg, var(--text-primary)))",A="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",$="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",S=m!==null&&m>=0&&m<s.length?m:null,E=s.length-1,U=S!==null?S:E,I=s[U],T=M=>D=>{const V=D?.key;V==="ArrowLeft"?(typeof D?.preventDefault=="function"&&D.preventDefault(),p(Math.max(0,M-1))):V==="ArrowRight"?(typeof D?.preventDefault=="function"&&D.preventDefault(),p(Math.min(s.length-1,M+1))):V==="Home"?(typeof D?.preventDefault=="function"&&D.preventDefault(),p(0)):V==="End"?(typeof D?.preventDefault=="function"&&D.preventDefault(),p(s.length-1)):V==="Escape"&&(typeof D?.preventDefault=="function"&&D.preventDefault(),p(null))},F=((o=s[0])==null?void 0:o.label)||"",k=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",j=s[s.length-1],L=j!=null&&j.isPartialToday?"hoje, parcial":j?.label||"",H=s.length>1?C/(s.length-1):C;return t("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":S!==null?String(S):"",role:"group","aria-label":e.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>p(null),...e.wrapperAttr||{}},t("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":S!==null?"hover":"default","data-readout-index":String(U),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:$,border:`1px solid ${A}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},t("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:_,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},I.tooltipTitle||(I.isPartialToday?`${I.label} (hoje, parcial)`:I.label)),t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(M=>{var D,V;const ae=Number(((D=I.values)==null?void 0:D[M.id])??0),P=((V=I.formattedValues)==null?void 0:V[M.id])??M.formatValue(Number.isFinite(ae)?ae:0),B=td(M);return t("span",{key:M.id,"data-sync-metric":M.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:_,whiteSpace:"nowrap"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:B,display:"inline-block",flexShrink:0}}),t("span",{style:{color:w}},M.label),t("strong",{"data-sync-metric-value":M.id,style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},P))}))),i.map((M,D)=>{const V=td(M),ae=d[M.id]||eo(M.id),P=s.map(de=>{var he;const Fe=Number(((he=de.values)==null?void 0:he[M.id])??0);return Number.isFinite(Fe)?Math.max(0,Fe):0}),B=Math.max(...P,.01),re=s.map((de,he)=>{const Fe=s.length===1?y+C/2:y+he/(s.length-1)*C,Oe=f+h-P[he]/B*h;return{x:Fe,y:Oe,value:P[he],pt:de}}),ge=re[re.length-1],ce=!!(ge!=null&&ge.pt.isPartialToday&&re.length>=2),q=ce?re.slice(0,-1):re,ee=ce?re[re.length-2]:null,oe=ce?ge:null,K=q.map((de,he)=>`${he===0?"M":"L"}${de.x.toFixed(1)},${de.y.toFixed(1)}`).join(" "),le=q.length>0?q:re,X=(f+h).toFixed(1),ne=le.length>=2?`${le.map((de,he)=>`${he===0?"M":"L"}${de.x.toFixed(1)},${de.y.toFixed(1)}`).join(" ")} L${le[le.length-1].x.toFixed(1)},${X} L${le[0].x.toFixed(1)},${X} Z`:"",me=m!==null&&re[m]?re[m]:null;return t("div",{key:M.id,className:"nm-trend-multiple-row","data-multiple-series":M.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:D>0?"8px":"0px",borderTop:D>0?`1px solid ${b}`:"none",minWidth:0}},t("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},t("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},t("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:V,display:"inline-block"}}),t("span",{style:{fontSize:"12.5px",fontWeight:600,color:_}},M.label)),t("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},t("span",{"data-multiple-total":M.id,style:{fontSize:"14px",fontWeight:600,color:_}},M.totalLabel),M.deltaLabel&&t("span",{"data-multiple-delta":M.id,style:{fontSize:"11.5px",fontWeight:500,color:Tp(M.deltaTone)}},M.deltaLabel))),t("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${u} ${g}`,role:"img","aria-label":`${M.label}: ${M.totalLabel}`},t("defs",null,t("linearGradient",{id:ae,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:V,stopOpacity:.22}}),t("stop",{offset:"100%",stopOpacity:0,style:{stopColor:V,stopOpacity:0}}))),t("line",{x1:y,y1:f+h,x2:u-v,y2:f+h,stroke:b,style:{strokeWidth:1}}),ne&&t("path",{d:ne,fill:`url(#${ae})`}),K&&t("path",{d:K,fill:"none",stroke:V,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),ee&&oe&&t("g",{"data-partial-today-segment":"true"},t("line",{x1:ee.x.toFixed(1),y1:ee.y.toFixed(1),x2:oe.x.toFixed(1),y2:oe.y.toFixed(1),stroke:V,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),t("circle",{cx:oe.x.toFixed(1),cy:oe.y.toFixed(1),r:"3.5",fill:N,stroke:V,style:{strokeWidth:2}})),!ce&&ge&&t("circle",{cx:ge.x.toFixed(1),cy:ge.y.toFixed(1),r:"3.5",fill:N,stroke:V,style:{strokeWidth:2}}),me&&t("g",{"data-sync-cursor":"true"},t("line",{x1:me.x.toFixed(1),y1:f,x2:me.x.toFixed(1),y2:f+h,stroke:A,style:{strokeWidth:1,strokeDasharray:"2 2"}}),t("circle",{cx:me.x.toFixed(1),cy:me.y.toFixed(1),r:"4",fill:V,stroke:N,style:{strokeWidth:2}})),re.map((de,he)=>{var Fe;return t("rect",{key:`${M.id}-${de.pt.id}-${he}`,"data-multiple-hit-index":String(he),x:Math.max(0,de.x-H/2).toFixed(1),y:0,width:Math.max(10,H).toFixed(1),height:g,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>p(he),onFocus:()=>p(he),onKeyDown:T(he),tabIndex:D===0?0:-1,"aria-label":`${M.label} em ${de.pt.tooltipTitle||de.pt.label}: ${((Fe=de.pt.formattedValues)==null?void 0:Fe[M.id])??M.formatValue(de.value)}`})})))}),t("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:w,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},t("span",null,F),k?t("span",null,k):null,t("span",{style:j!=null&&j.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},L)))}}function Nn(a,t){const e=a.createElement,o=t.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return e("div",{className:o,"data-status":t.status},e("div",{className:"nm-kpi-head"},e("span",{className:"nm-kpi-label"},t.label),t.delta&&e("span",{className:"nm-kpi-delta","data-tone":t.deltaTone??"neutral"},t.delta)),e("div",{className:"nm-kpi-val-row"},e("div",{className:"nm-kpi-val"},t.value),t.sparkline?Zl(a,t.sparkline):null),t.subtitle?e("div",{className:"nm-kpi-sub"},t.subtitle):null,t.dataAge?ai(a,{...t.dataAge,hostUI:t.hostUI}):null)}function Ot(a,t){var e;const o=a.createElement,n=(e=t.hostUI)==null?void 0:e.EmptyState;if(typeof n=="function")return o(n,{icon:t.icon,title:t.title,description:t.description,action:t.action,level:t.level??3});const r=t.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},t.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},t.icon):null,o(r,{className:"nm-empty-title"},t.title),t.description?o("p",{className:"nm-empty-desc"},t.description):null,t.action?o("div",null,t.action):null)}function ba(a,t={}){const e=a.createElement,o=Math.max(1,Math.floor(t.count??1)),n=t.width??"100%",r=t.height??14,i=t.radius??8,s=d=>e("span",{key:d,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?e("span",{className:"nm-skeleton",role:"status","aria-label":t.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):e("div",{role:"status","aria-label":t.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${t.gap??8}px`,width:"100%"}},Array.from({length:o},(d,l)=>s(l)))}const $p="nexusmind_dev_showcase";function od(a){var t,e,o,n;const r=a??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((t=r.location)==null?void 0:t.search)||""),s=String(((e=r.location)==null?void 0:e.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(s))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,$p))==="1")return!0}catch{}return!1}const zp=Object.freeze([180,210,195,160,172,154,148]),Ip=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),Fp=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function nd(a){const t=a.createElement;return function(e){const[o,n]=a.useState("live"),[r,i]=a.useState("ok"),[s,d]=a.useState(!1),l=e.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,m=l-c,p=tp(e.hostUI??null);return t("div",{className:"nm-shell-body","data-dev-showcase":"true"},t("div",{className:"nm-showcase-banner",role:"note"},t("div",null,t("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),t("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(u=>t("button",{key:u,type:"button",className:"nm-btn","data-variant":o===u?"primary":void 0,onClick:()=>n(u)},`DataAge: ${u}`)),t("button",{type:"button",className:"nm-btn","data-variant":s?"soft":void 0,onClick:()=>d(u=>!u)},s?"Mostrar conte\xFAdo":"Simular Skeleton"))),s?t("div",{className:"nm-kpi-grid"},[0,1,2].map(u=>t("div",{key:u,className:"ui-card-pad"},ba(a,{count:3,height:14,gap:10})))):t("div",{className:"nm-kpi-grid"},Nn(a,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:zp,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:l},status:"ok",hostUI:e.hostUI}),Nn(a,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:l},status:"degraded",hostUI:e.hostUI}),Nn(a,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:l},status:"failover",hostUI:e.hostUI})),t("div",{className:"nm-showcase-grid"},Yl(a,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:t("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},t("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),t("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(u=>t("button",{key:u,type:"button",className:"nm-seg-btn","data-active":r===u?"true":"false",onClick:()=>i(u)},u)))),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},Za(a,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),Za(a,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),Za(a,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),Za(a,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),ai(a,{source:"vitrine-exemplo",updatedAt:m,state:o,nowMs:l,hostUI:e.hostUI}))}),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},t("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),ed(a,{points:Ip,tone:"accent",formatValue:u=>`${u} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},t("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),Cn(a,{items:Fp,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),t("div",{className:"nm-showcase-grid"},Ot(a,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:t("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:e.hostUI}),t("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},t("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),t("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${oi.packageVersion} \xB7 ctx.ui em runtime: ${p.length>0?p.join(", "):"ausente (usando fallback nativo)"}`),t("div",{className:"nm-kpi-sub"},`Design System no pacote (${oi.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const rd=150,vi=25,id=Object.freeze([25,50,100]);function sd(a,t,e){const o=Number.isFinite(a)?Math.max(0,Math.floor(a)):0,n=Number.isFinite(e)&&e>0?Math.floor(e):vi,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(t)?Math.floor(t):1,s=Math.min(r,Math.max(1,i)),d=o===0?0:(s-1)*n,l=o===0?0:Math.min(o,d+n),c=o===0?0:d+1,m=l,p=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${m} de ${o}`;return{page:s,pageSize:n,totalItems:o,totalPages:r,startIndex:d,endIndex:l,startDisplay:c,endDisplay:m,summaryText:p}}function ld(a,t){if(t<=7){const r=[];for(let i=1;i<=t;i++)r.push(i);return r}const e=[1],o=Math.max(2,a-1),n=Math.min(t-1,a+1);o>2&&e.push("ellipsis");for(let r=o;r<=n;r++)e.push(r);return n<t-1&&e.push("ellipsis"),e.push(t),e}function dd(a,t,e,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...t};const r=n.getItem(a);if(!r)return{...t};const i=JSON.parse(r);return!i||typeof i!="object"?{...t}:e(i,t)}catch{return{...t}}}function ud(a,t,e){try{const o=e??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(a,JSON.stringify(t))}catch{}}const cd=`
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
`;function pd(a,t){const e=a.createElement,o=new Set(t.selectedProviders||[]),n=t.itemNoun||"modelos",r=`${t.matchedCount} de ${t.totalCount} ${n}`,i=Array.isArray(t.facets)&&t.facets.length>0,s=Array.isArray(t.providerChips)&&t.providerChips.length>0,d=Array.isArray(t.groupTabs)&&t.groupTabs.length>0;return e("div",{className:"nm-filterbar","data-filterbar":t.dataFilterBarId||"true"},e("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},e("input",{type:"search",className:"nm-filterbar-search",placeholder:t.searchPlaceholder||"Buscar modelo ou ID","aria-label":t.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:t.searchValue,onChange:l=>{var c;return t.onSearchChange(String(((c=l?.target)==null?void 0:c.value)??""))}}),(i||d)&&t.onToggleFiltersOpen&&e("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":t.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:t.onToggleFiltersOpen},e("span",null,"Filtros"),typeof t.activeFacetCount=="number"&&t.activeFacetCount>0?e("span",{className:"nm-filterbar-badge","data-active-facets":String(t.activeFacetCount)},String(t.activeFacetCount)):null,e("span",{"aria-hidden":"true"},t.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(t.sortOptions)&&t.sortOptions.length>0&&t.onSortChange&&e("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},e("span",{className:"nm-filterbar-select-label"},"Ordenar"),e("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:t.sortValue||t.sortOptions[0].value,onChange:l=>{var c,m;return(m=t.onSortChange)==null?void 0:m.call(t,String(((c=l?.target)==null?void 0:c.value)??""))}},t.sortOptions.map(l=>e("option",{key:l.value,value:l.value,disabled:!!l.disabled},l.label)))),e("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),t.hasActiveFilters&&e("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:t.onClearFilters},"Limpar filtros"),t.trailingActions||null),s&&e("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},e("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),t.providerChips.map(l=>{const c=o.has(l.value);return e("button",{key:l.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":l.value,disabled:!!l.disabled,title:l.title||l.label,onClick:()=>{var m;l.disabled||(m=t.onToggleProvider)==null||m.call(t,l.value)}},l.brand?st(a,{brand:l.brand,hostIcons:t.hostIcons,size:14}):null,e("span",null,l.label),e("span",{className:"nm-filterbar-chip-count"},String(l.count)))})),(d||i)&&e("div",{className:"nm-filterbar-facets",hidden:!t.filtersOpen,"data-filter-facets-panel":t.filtersOpen?"open":"closed"},d&&e("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},e("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),e("div",{className:"nm-models-seg-scroll"},e("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},t.groupTabs.map(l=>{const c=t.selectedGroup===l.value;return e("button",{key:l.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":l.value,disabled:!!l.disabled,title:l.title||l.label,onClick:()=>{var m;l.disabled||(m=t.onSelectGroup)==null||m.call(t,l.value)}},l.brand?st(a,{brand:l.brand,hostIcons:t.hostIcons,size:15}):null,e("span",null,l.label),e("span",{className:"nm-models-seg-count"},String(l.count)))})))),i&&t.filtersOpen&&e("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},t.facets.map(l=>{const c=l.value!==l.defaultValue;return e("label",{key:l.id,className:"nm-filterbar-select-wrap","data-filter-facet":l.id,"data-active":c?"true":"false"},e("span",{className:"nm-filterbar-select-label"},l.label),e("select",{className:"nm-filterbar-select","aria-label":l.ariaLabel||l.label,"data-filter-select":l.id,value:l.value,onChange:m=>{var p;return l.onChange(String(((p=m?.target)==null?void 0:p.value)??""))}},l.options.map(m=>e("option",{key:m.value,value:m.value,disabled:!!m.disabled},typeof m.count=="number"?`${m.label} (${m.count})`:m.label))))}))))}function md(a,t){const e=a.createElement,{pagination:o}=t;if(o.totalItems===0)return null;const n=ld(o.page,o.totalPages),r=t.pageSizeOptions||id;return e("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},e("span",{"data-pagination-summary":"true"},o.summaryText),e("div",{className:"nm-pagination-controls"},e("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},e("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),e("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var s;const d=Number((s=i?.target)==null?void 0:s.value);(d===25||d===50||d===100)&&t.onPageSizeChange(d)}},r.map(i=>e("option",{key:String(i),value:String(i)},String(i))))),e("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>t.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,s)=>i==="ellipsis"?e("span",{key:`el-${s}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):e("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>t.onPageChange(i)},String(i))),e("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>t.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const Ep=`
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
`;function Op(a){const t=Date.parse(a)-Date.now();if(!Number.isFinite(t)||t<=0)return"expirando";const e=Math.ceil(t/6e4);return e>=60?`${Math.floor(e/60)}h ${e%60}m`:`${e}m`}function gd(a){try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a}}function hi(a){const t=String(a||"").trim();if(!t)return!1;const e=t.toLowerCase();return e!=="padr\xE3o"&&e!=="padrao"&&e!=="default"&&e!=="none"&&e!=="null"}function xa(a){return String(a||"").trim().toLowerCase()}function Mn(a){const t=new Set,e=[];for(const o of a){if(!hi(o))continue;const n=o.trim(),r=n.toLowerCase();t.has(r)||(t.add(r),e.push(n))}return e}function fd(a,t){const e=a.react,o=e.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:s,autopilotCfg:d,onUpdateAutopilotCfg:l,quarantines:c,onRefreshQuarantines:m,qualityBench:p,onUpdateQualityBench:u,failoverLog:g,onRefreshFailoverLog:y,rankingSnapshot:v,onNotify:f,hostUI:x}){const[C,h]=e.useState(!1),[N,b]=e.useState(null),[w,_]=e.useState(""),[A,$]=e.useState(null),[S,E]=e.useState("all"),[U,I]=e.useState(null),[T,F]=e.useState(null),[k,j]=e.useState(()=>(i.vipFallbackChain||[]).join(", ")),[L,H]=e.useState(()=>(i.vipFallbackChain||[]).join(", ")),[M,D]=e.useState(null),V=e.useCallback(async()=>{const O=await is(a);if(!O)return;F(O);const ve=O["tier/vip-iris"].map(ke=>ke.model),be=O["tier/diretoria"].map(ke=>ke.model);ve.length>0&&j(ve.join(", ")),be.length>0&&H(be.join(", "))},[]);e.useEffect(()=>{V()},[V]);const ae=e.useMemo(()=>{var O,ve;try{const be=((ve=(O=a?.agents)==null?void 0:O.snapshot)==null?void 0:ve.call(O))||{},ke=new Set,Ge=[];for(const we of[be.running,be.agents])if(Array.isArray(we))for(const Pe of we)!(Pe!=null&&Pe.key)||ke.has(Pe.key)||(ke.add(Pe.key),Ge.push(Pe));return Ge.sort((we,Pe)=>String(we.name||we.key).localeCompare(String(Pe.name||Pe.key)))}catch{return[]}},[g.length,U]),P=ae.filter(O=>pa(O.name||O.key,i)),B=ae.filter(O=>!pa(O.name||O.key,i)),re=e.useMemo(()=>{var O,ve;const be=new Map;for(const ke of n||[]){const Ge=String(ke?.id||"").trim(),we=ke?.primaryGroup||(Array.isArray(ke?.groups)?ke.groups[0]:void 0);Ge&&we&&t[we]&&be.set(Ge.toLowerCase(),we)}for(const ke of ae){const Ge=String(((O=ke?.config)==null?void 0:O.model)||"").trim(),we=String(((ve=ke?.config)==null?void 0:ve.provider)||"").trim();hi(Ge)&&we&&t[we]&&!be.has(Ge.toLowerCase())&&be.set(Ge.toLowerCase(),we)}return be},[n,ae]),ge=O=>{if(nn(O))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:O,defaultCtx:131072,defaultOut:8192};const ve=re.get(O.toLowerCase());return ve&&t[ve]?t[ve]:(O.includes("/")||O.toLowerCase().includes(":free"))&&t.nexusmind_openai?t.nexusmind_openai:$t(O,t)},ce=e.useMemo(()=>Mn(P.map(O=>{var ve;return String(((ve=O?.config)==null?void 0:ve.model)||"")})),[P]),q=e.useMemo(()=>Mn(ae.map(O=>{var ve;return String(((ve=O?.config)==null?void 0:ve.model)||"")})),[ae]),ee=e.useMemo(()=>{const O=(T?.["tier/vip-iris"]||[]).map(ke=>ke.model),ve=(T?.["tier/diretoria"]||[]).map(ke=>ke.model),be=[...O,...ve];return Mn([...ce,...be.length>0?be:i.vipFallbackChain||[],...i.vipModels||[]])},[ce,T,i.vipModels,i.vipFallbackChain]),oe=e.useMemo(()=>new Set(ee.map(xa)),[ee]),K=e.useMemo(()=>new Set(q.map(xa)),[q]),le=O=>{if(!hi(O))return null;const ve=p[O.trim()];if(ve)return ve;const be=O.trim().toLowerCase(),ke=String(O.split("/").pop()||O).trim().toLowerCase();for(const[Ge,we]of Object.entries(p||{})){const Pe=Ge.toLowerCase();if(Pe===be||Pe===ke||String(Ge.split("/").pop()||Ge).toLowerCase()===ke)return we}return null},X=Object.values(c||{}),ne=Object.values(p||{}).sort((O,ve)=>O.online!==ve.online?O.online?-1:1:O.toolCallOk!==ve.toolCallOk?O.toolCallOk?-1:1:ve.qualityScore-O.qualityScore),me=ne.filter(O=>O.online&&O.toolCallOk).length,de=ne.filter(O=>!O.online||!O.toolCallOk).length,he=ne.filter(O=>oe.has(xa(O.model))).length,Fe=ne.filter(O=>K.has(xa(O.model))).length,Oe=e.useMemo(()=>ne.filter(O=>S==="vip"?oe.has(xa(O.model)):S==="in_use"?K.has(xa(O.model)):S==="ok"?O.online&&O.toolCallOk:S==="issues"?!O.online||!O.toolCallOk:!0),[ne,S,oe,K]),De=async O=>{h(!0),b(O);try{let ve=[],be="";if(O==="vip_all")ve=ee,be="VIPs (agentes VIP + marcados + cadeia)";else if(O==="in_use")ve=q,be="modelos em uso nos agentes";else{const He=(v?.models||[]).filter(Q=>Q.accessMode==="auto"&&!Q.isDisabled).slice(0,8).map(Q=>Q.model);ve=He.length>0?He:Object.values(t).filter(Q=>Q.id!=="nexusmind_anthropic").map(Q=>Q.defaultModel),be="Pool Auto (Top 8)"}if(ve.length===0){f({type:"info",text:`Nenhum modelo encontrado para testar em ${be}.`});return}const ke=ve.map(He=>({model:He,group:ge(He)}));E(O==="vip_all"?"vip":O==="in_use"?"in_use":"all"),_(`Testando 0/${ke.length} (${be})...`);const Ge=await ko(a,ke,(He,Q,W)=>{_(`${He}/${Q} \u2014 ${W.model} (${W.online?W.toolCallOk?`TC OK (${W.qualityScore})`:`Sem TC (${W.qualityScore})`:W.errorKind})`)});u(Ge),await dr(a,Ge);const we=ve.map(He=>Ge[He]).filter(Boolean),Pe=we.filter(He=>He.online&&He.toolCallOk).length,Ve=we.filter(He=>!He.online||!He.toolCallOk).length;f({type:Ve>0?"info":"success",text:`Bench ${be}: ${Pe}/${we.length} OK em Tool-Calling${Ve>0?`, ${Ve} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{h(!1),b(null),_("")}},G=async O=>{$(O);try{const ve=ge(O),be=await cr(a,O,ve),ke={...p||{},[O]:be};await ur(a,ke),await dr(a,ke),u(ke),f({type:be.online&&be.toolCallOk?"success":"error",text:be.online&&be.toolCallOk?`${O}: OK (Tool-Calling, ${be.latencyMs} ms, ${be.qualityScore}/100).`:`${O}: ${be.errorMsg||be.errorKind} (${be.qualityScore}/100).`})}finally{$(null)}},fe=async()=>{await ur(a,{}),u({}),f({type:"info",text:"Hist\xF3rico do benchmark limpo."})},Te=async O=>{I(O.key);try{const ve=await Do(a,t,{agentKeyOrName:O.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:v,vipPolicy:i,qualityBench:p,disabledModels:r,wakeAfter:d.wakeOnFailover,notify:d.notifyOnFailover});m(),y(),f({type:ve.applied?"success":"error",text:ve.applied?`${ve.agentName}: ${ve.fromModel||"anterior"} \u2192 ${ve.toModel}`:ve.note||`N\xE3o foi poss\xEDvel trocar ${ve.agentName}.`})}finally{I(null)}},Ze=async(O,ve)=>{const be=ns(ve,ke=>ge(ke).id);if(be.length===0){f({type:"error",text:`Informe ao menos 1 modelo para ${O}.`});return}D(O);try{const ke=await ss(a,O,be);if(!ke.ok){f({type:"error",text:ke.message});return}const Ge={"tier/vip-iris":O==="tier/vip-iris"?be:T?.["tier/vip-iris"]||[],"tier/diretoria":O==="tier/diretoria"?be:T?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...T?.manualTierGroups||[],ke.groupKey])),updatedAt:new Date().toISOString()};F(Ge);const we=Mn([...Ge["tier/vip-iris"].map(Pe=>Pe.model),...Ge["tier/diretoria"].map(Pe=>Pe.model)]);we.length>0&&s({...i,vipFallbackChain:we}),f({type:"success",text:ke.message})}finally{D(null)}},Le=()=>{const O=er(i,n);s(O),f({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},Ep),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":d.enabled?"ok":"warn"},d.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},d.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${d.pollIntervalSec}s, ${g.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${P.length} VIP / ${B.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${ee.length} modelos VIP (${ce.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:X.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${X.length} isolado${X.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},X.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},ne.length>0?`${me}/${ne.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},w||(de>0?`${de} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.enabled,onChange:O=>l({...d,enabled:!!O.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.wakeOnFailover,onChange:O=>l({...d,wakeOnFailover:!!O.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:O=>s({...i,autoProtectAnthropic:!!O.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Le},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:C||ee.length===0,onClick:()=>De("vip_all"),title:`Testa todos os ${ee.length} modelos VIP`},C&&N==="vip_all"?"Testando VIPs...":`Testar VIPs (${ee.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:C||q.length===0,onClick:()=>De("in_use"),title:`Testa todos os ${q.length} modelos distintos configurados nos agentes do Buzz agora`},C&&N==="in_use"?"Testando em uso...":`Testar em Uso (${q.length})`),o("button",{type:"button",className:"nm-btn",disabled:C,onClick:()=>De("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},C&&N==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),X.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${X.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{ci(),m(),f({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),X.map(O=>o("div",{key:O.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},st(e,{model:O.model,size:14,hostUI:x}),o("span",{style:{fontSize:"12px",fontWeight:600},title:O.model},at(O.model)),o("span",{className:"nm-pill","data-tone":"danger"},O.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${Op(O.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${O.reason}${O.lastAgent?` (${O.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{ci(O.model),m()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},T?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:k,onChange:O=>j(O.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:M==="tier/vip-iris",onClick:()=>Ze("tier/vip-iris",k)},M==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:L,onChange:O=>H(O.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:M==="tier/diretoria",onClick:()=>Ze("tier/diretoria",L)},M==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),ee.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${ee.length})": `),o("span",{className:"nm-mono"},ee.join(", "))),ae.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},ae.map(O=>{var ve;const be=pa(O.name||O.key,i),ke=String(((ve=O.config)==null?void 0:ve.model)||"padr\xE3o"),Ge=at(ke),we=le(ke),Pe=we?we.online?we.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,Ve=we?we.online?we.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${we.latencyMs??"?"} ms, ${we.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${we.qualityScore}/100)`:`Falha no Bench: ${we.errorMsg||we.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:O.key,className:"nm-surface",title:Ve,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:we&&(!we.online||!we.toolCallOk)?"var(--nm-danger)":be?"var(--nm-warn-border)":"var(--nm-border)"}},Pe&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:Pe,flexShrink:0}}),o("span",{style:{fontWeight:600}},O.name||O.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Ge),o("button",{type:"button",className:"nm-pill","data-tone":be?"warn":"info",onClick:()=>s(Xo(i,O.name||O.key)),title:be?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},be?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:U===O.key,onClick:()=>Te(O),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},U===O.key?"...":"Trocar"))}))),ne.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${Oe.length}/${ne.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${ne.length})`},{id:"vip",label:`VIPs (${he})`},{id:"in_use",label:`Em uso (${Fe})`},{id:"ok",label:`TC OK (${me})`},{id:"issues",label:`Com problema (${de})`}].map(O=>o("button",{key:O.id,type:"button",className:"nm-seg-btn","data-active":S===O.id?"true":"false",onClick:()=>E(O.id),style:{fontSize:"10.5px",padding:"3px 7px"}},O.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:fe,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,Oe.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):Oe.slice(0,30).map(O=>{const ve=oe.has(xa(O.model)),be=K.has(xa(O.model)),ke=A===O.model;return o("tr",{key:O.model},o("td",{title:O.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},st(e,{model:O.model,groupId:O.group,size:14,hostUI:x}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},at(O.model)))),o("td",null,ve?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):be?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:O.qualityScore>=75?"var(--nm-ok)":O.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${O.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":O.toolCallOk?"ok":"danger"},O.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},O.latencyMs!==null?`${O.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:O.online?"var(--nm-muted)":"var(--nm-danger)"},title:O.errorMsg||"Saud\xE1vel"},O.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:ke||C,onClick:()=>G(O.model),style:{padding:"3px 7px",fontSize:"10px"}},ke?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},Oe.slice(0,30).map(O=>{const ve=A===O.model;return o("div",{key:`bcard-${O.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},st(e,{model:O.model,groupId:O.group,size:14,hostUI:x}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:O.model},at(O.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${O.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${O.toolCallOk?"TC OK":"Sem TC"} / ${O.latencyMs!==null?`${O.latencyMs}ms`:"\u2014"} / ${O.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:ve||C,onClick:()=>G(O.model),style:{padding:"2px 7px",fontSize:"10px"}},ve?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${g.length})`),g.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(e.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(O=>o("th",{key:O},O)))),o("tbody",null,g.slice(0,15).map(O=>{const ve=di(O),be=`${O.fromModel?at(O.fromModel):"\u2014"} \u2192 ${O.toModel?at(O.toModel):"bloqueado"}`;return o("tr",{key:O.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},gd(O.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},O.agentName),O.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${O.fromModel||"\u2014"} \u2192 ${O.toModel||"bloqueado"}`},be),o("td",{title:ve.detail},o("span",{className:"nm-pill","data-tone":ve.badge==="manual"?"info":"danger"},ve.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},O.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":O.applied?"ok":"warn"},O.applied?O.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},g.slice(0,15).map(O=>{const ve=di(O);return o("div",{key:`fcard-${O.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},O.agentName),o("span",{className:"nm-pill","data-tone":O.applied?"ok":"warn",style:{fontSize:"10px"}},O.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${O.fromModel?at(O.fromModel):"\u2014"} \u2192 ${O.toModel?at(O.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${gd(O.timestamp)} / ${ve.badge} / ${O.trigger}`))})))))}}const Lp=`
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
`,Dp=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}],vd=[{id:"nexusmind_openai",shortLabel:"OpenAI",label:"OpenAI / Nvidia / Mistral (nexusmind_openai)"},{id:"nexusmind_anthropic",shortLabel:"Anthropic",label:"Anthropic Claude (nexusmind_anthropic)"},{id:"nexusmind_antigravity",shortLabel:"Antigravity",label:"Antigravity / Gemini (nexusmind_antigravity)"},{id:"nexusmind_grok",shortLabel:"Grok",label:"xAI Grok (nexusmind_grok)"}];function yi(a){const t=vd.find(e=>e.id===a);return t?t.shortLabel:String(a||"OpenAI").replace(/^nexusmind_/,"")}function Pp(a){if(!a||a<0)return"\u2014";if(a<60)return`${Math.round(a)}s`;if(a<3600)return`${Math.floor(a/60)}m ${Math.round(a%60)}s`;const t=Math.floor(a/3600),e=Math.floor(a%3600/60);return`${t}h ${e}m`}function bi(a){if(!a)return"\u2014";try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a.slice(11,19)||"\u2014"}}function hd(a){const t=a.react,e=t.createElement;return function(o){const[n,r]=t.useState(null),[i,s]=t.useState(null),[d,l]=t.useState(null),[c,m]=t.useState({}),[p,u]=t.useState(null),[g,y]=t.useState(null),[v,f]=t.useState("nexusmind_anthropic"),[x,C]=t.useState(""),[h,N]=t.useState(""),[b,w]=t.useState("0"),[_,A]=t.useState(null),$=t.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const q=localStorage.getItem("nexusmind_cached_models");return q?JSON.parse(q):[]}catch{return[]}},[o.models]),S=t.useMemo(()=>{const q=$.filter(oe=>(Array.isArray(oe?.groups)?oe.groups:oe!=null&&oe.primaryGroup?[oe.primaryGroup]:[]).includes(v)).map(oe=>String(oe?.id||"").trim()).filter(Boolean),ee=Array.from(new Set(q)).sort((oe,K)=>oe.localeCompare(K));return ee.length>0?ee:v==="nexusmind_anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:v==="nexusmind_antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:v==="nexusmind_grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[$,v]);t.useEffect(()=>{S.includes(x)||C(S[0]||"")},[S,x]);const E=t.useCallback(async()=>{const[q,ee]=await Promise.all([Vo(a),fo(a)]);r(q),s(ee)},[]);t.useEffect(()=>{E();const q=setInterval(()=>{E()},8e3);return()=>clearInterval(q)},[E]);const U=async(q,ee)=>{var oe;l(q);try{const K=await ee();(oe=o.onNotify)==null||oe.call(o,{type:K.ok?"success":"error",text:K.message}),await E()}finally{l(null)}},I=async q=>{var ee;u(q);try{const oe=await Ji(a,q);m(K=>({...K,[q]:oe})),(ee=o.onNotify)==null||ee.call(o,{type:oe.ok?"success":"error",text:oe.ok?`${q} \u2192 ${oe.actualModel||"OK"} (${oe.provider||"router"}, hop ${oe.hop}, ${oe.latencyMs}ms)`:`${q} falhou: ${oe.error||`HTTP ${oe.status}`}`}),await E()}finally{u(null)}},T=async(q,ee)=>{var oe;A(q);try{const K=await Yi(a,q,ee);(oe=o.onNotify)==null||oe.call(o,{type:K.ok?"success":"error",text:K.message}),await E()}finally{A(null)}},F=async(q,ee,oe,K)=>{const le=oe+K;if(le<0||le>=ee.length)return;const X=ee.map(me=>({model:me.model,provider:me.provider})),[ne]=X.splice(oe,1);X.splice(le,0,ne),await T(q,X)},k=async(q,ee,oe)=>{var K;if(ee.length<=1){(K=o.onNotify)==null||K.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const le=ee.filter((X,ne)=>ne!==oe).map(X=>({model:X.model,provider:X.provider}));await T(q,le)},j=async(q,ee)=>{var oe;const K=h.trim()||x.trim();if(!K){(oe=o.onNotify)==null||oe.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const le=ee.filter(ne=>!(ne.model.toLowerCase()===K.toLowerCase()&&ne.provider.toLowerCase()===v.toLowerCase())).map(ne=>({model:ne.model,provider:ne.provider})),X={model:K,provider:v};if(b==="last")le.push(X);else{const ne=Math.max(0,Math.min(le.length,Number(b)||0));le.splice(ne,0,X)}N(""),await T(q,le)},L=async q=>{var ee;A(q);try{const oe=await Ku(a,q);(ee=o.onNotify)==null||ee.call(o,{type:oe.ok?"success":"error",text:oe.message}),await E()}finally{A(null)}},H=!!(n!=null&&n.online),M=n?.open_circuits||{},D=n?.open_provider_circuits||{},V=n?.quarantined_models||{},ae=Object.entries(V),P=new Set(n?.manualTierGroups||[]),B=Object.keys(M).length+Object.keys(D).length,re=Object.entries(i?.absorbed_errors||{}),ge=re.reduce((q,[,ee])=>q+Number(ee||0),0),ce=(i?.recent_events||[]).slice(0,15);return e("div",{className:"nm-lr-root"},e("style",{"data-local-router-style":"true"},Lp),e("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},e("span",{className:"nm-pill","data-tone":H?"ok":"err",style:{fontSize:"11px",fontWeight:600}},H?"Online":"Offline"),e("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},Du),H&&e("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${n?.version||"2.0"}, PID ${n?.pid||"\u2014"}, uptime ${Pp(n?.uptime_sec)}`)),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},e("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:d!==null,onClick:()=>U("start",()=>Uu(a))},d==="start"?"Iniciando...":H?"Reiniciar":"Iniciar Roteador"),H&&e("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>U("stop",()=>qu(a))},d==="stop"?"Parando...":"Parar"),e("button",{type:"button",className:"nm-btn",disabled:d!==null||!H,onClick:()=>U("reset",()=>Qi(a))},d==="reset"?"Limpando...":"Resetar Circuitos"),e("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>U("register",()=>Xi(a))},d==="register"?"Registrando...":"Registrar Goose e Pi"),e("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>U("discover",()=>Ru(a,{maxModels:80}))},d==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),e("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>U("launchagent",()=>Bu(a))},d==="launchagent"?"Instalando...":"Auto-Start macOS"),e("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void E()},"Atualizar"))),e("div",{className:"nm-kpi-grid"},e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Taxa de sucesso"),e("div",{className:"nm-kpi-val nm-num"},`${(i?.success_rate_pct??100).toFixed(1)}%`),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${i?.ok_count??0}/${i?.window_size??0} HTTP 200, ${i?.failed_count??0} falhas`)),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),e("div",{className:"nm-kpi-val nm-num"},String(i?.hops_recovered??0)),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${ge} erro(s) upstream absorvidos`)),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),e("div",{className:"nm-kpi-val nm-num"},i!=null&&i.p50_latency_ms?`${(i.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),e("div",{className:"nm-kpi-card"},e("span",{className:"nm-kpi-label"},"Circuitos abertos"),e("div",{className:"nm-kpi-val nm-num"},String(B)),e("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(M).length} modelo(s), ${Object.keys(D).length} provedor(es)`))),B>0&&e("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),e("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(D).map(([q,ee])=>e("span",{key:`prov-${q}`,className:"nm-pill nm-num","data-tone":"err",title:ee.reason},`Provedor ${q} (${Math.round(ee.remaining_sec)}s)`)),...Object.entries(M).map(([q,ee])=>e("span",{key:`mod-${q}`,className:"nm-pill nm-num","data-tone":"warn",title:ee.reason},`${at(q)} (${Math.round(ee.remaining_sec)}s)`)))),ae.length>0&&e("div",{className:"nm-surface","data-router-quarantines-panel":"true",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},`Modelos em quarentena (${ae.length})`),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Reavalia\xE7\xE3o autom\xE1tica a cada 5 min \u2014 desativa\xE7\xE3o permanente fica separada")),e("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},...ae.map(([q,ee])=>{const oe=ee?.model||q,K=d===`release:${oe}`;return e("div",{key:q,"data-router-quarantine-row":oe,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"6px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:"1px solid var(--border-primary, var(--nm-border))"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},at(oe)),e("span",{className:"nm-pill nm-num","data-tone":"warn","data-quarantine-remaining":oe,style:{fontSize:"10.5px"}},`Restam ${Qn(ee?.remaining_sec??0)}`),ee?.strikes>0&&e("span",{className:"nm-pill nm-num",style:{fontSize:"10px"}},`${ee.strikes}x`)),ee?.reason&&e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},ee.reason)),e("button",{type:"button",className:"nm-btn","data-release-quarantine":oe,disabled:!!d,onClick:()=>void U(`release:${oe}`,()=>Xn(a,oe)),style:{fontSize:"11px",padding:"4px 10px",flexShrink:0}},K?"Soltando...":"Soltar agora"))}))),n?.discovery_report&&e("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(n.discovery_report.apis||[]).map(q=>e("span",{key:q.provider,className:"nm-pill nm-num","data-tone":(q.approvedCount||0)>0?"ok":q.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},st(t,{platform:q.platform,groupId:q.provider,size:12,hostUI:o.hostUI}),`${q.platform}: ${q.approvedCount??0} aprov. / ${q.rawCount} cat.`))),e("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${n.discovery_report.autoApprovedCount??0} auto, ${n.discovery_report.vipApprovedCount??0} VIP (${bi(n.discovery_report.updatedAt)})`)),e("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),e("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},Dp.map(q=>{var ee;const oe=((ee=n?.tierFallbackGroups)==null?void 0:ee[q.groupKey])||[],K=c[q.alias],le=p===q.alias,X=g===q.groupKey,ne=P.has(q.groupKey),me=_===q.groupKey;return e("div",{key:q.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${X?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},e("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},q.alias),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},q.label),q.badge&&e("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},q.badge),ne&&e("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},oe.length===0?e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):oe.slice(0,8).map((de,he)=>{const Fe=!!M[de.model.toLowerCase()],Oe=!!D[de.provider.toLowerCase()],De=Fe||Oe?"warn":he===0?"ok":void 0,G=at(de.model);return e("span",{key:`${q.alias}-${de.provider}-${de.model}-${he}`,className:"nm-pill nm-lr-pill-model","data-tone":De,style:{fontSize:"10.5px",padding:X?"2px 6px":void 0},title:`${de.model} (${de.provider})${Fe?" \u2014 circuito modelo aberto":Oe?" \u2014 circuito provedor aberto":""}`},st(t,{model:de.model,groupId:de.provider,size:12,hostUI:o.hostUI}),e("span",{className:"nm-lr-pill-text"},`#${he+1} ${G}`),e("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${yi(de.provider)})`),X&&e("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},e("button",{type:"button",disabled:me||he===0,onClick:()=>void F(q.groupKey,oe,he,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:he===0?"default":"pointer",opacity:he===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),e("button",{type:"button",disabled:me||he===oe.length-1,onClick:()=>void F(q.groupKey,oe,he,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:he===oe.length-1?"default":"pointer",opacity:he===oe.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),e("button",{type:"button",disabled:me,onClick:()=>void k(q.groupKey,oe,he),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),e("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},K&&e("span",{className:"nm-pill nm-num","data-tone":K.ok?"ok":"err",style:{fontSize:"10.5px"}},K.ok?`${at(K.actualModel||"OK")} (hop ${K.hop}, ${K.latencyMs}ms)`:`HTTP ${K.status||"erro"}`),ne&&e("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:me,onClick:()=>void L(q.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),e("button",{type:"button",className:"nm-btn","data-variant":X?"primary":void 0,onClick:()=>y(X?null:q.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},X?"Concluir":"Editar"),e("button",{type:"button",className:"nm-btn",disabled:!H||le,onClick:()=>void I(q.alias),style:{fontSize:"11px",padding:"4px 10px"}},le?"Testando...":"Testar"))),X&&e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},e("select",{className:"nm-select",value:v,onChange:de=>f(String(de.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},vd.map(de=>e("option",{key:de.id,value:de.id},de.label))),e("select",{className:"nm-select",value:x,onChange:de=>C(String(de.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},S.map(de=>e("option",{key:de,value:de},de))),e("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:h,onChange:de=>N(String(de.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),e("select",{className:"nm-select",value:b,onChange:de=>w(String(de.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,oe.length)},(de,he)=>({v:String(he+1),label:`#${he+2}`})),{v:"last",label:"\xDAltimo"}].map(de=>e("option",{key:de.v,value:de.v},de.label))),e("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:me,onClick:()=>void j(q.groupKey,oe),style:{fontSize:"11px",padding:"5px 12px"}},me?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),e("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),re.length>0&&e("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${re.slice(0,3).map(([q,ee])=>`${q} (${ee}\xD7)`).join(", ")}`)),ce.length===0?e("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):e(t.Fragment,null,e("div",{className:"nm-lr-table-wrap"},e("table",{className:"nm-lr-table"},e("colgroup",null,e("col",{style:{width:"11%"}}),e("col",{style:{width:"17%"}}),e("col",{style:{width:"30%"}}),e("col",{style:{width:"14%"}}),e("col",{style:{width:"10%"}}),e("col",{style:{width:"8%"}}),e("col",{style:{width:"10%"}})),e("thead",null,e("tr",null,e("th",null,"Hora"),e("th",null,"Tier"),e("th",null,"Modelo real"),e("th",null,"Provedor"),e("th",null,"Hop"),e("th",null,"Estado"),e("th",{className:"nm-lr-num"},"Lat\xEAncia"))),e("tbody",null,ce.map((q,ee)=>e("tr",{key:`${q.ts}-${ee}`},e("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},bi(q.ts)),e("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:q.requested_model},q.requested_model),e("td",{title:q.actual_model||"\u2014"},e("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},q.actual_model&&st(t,{model:q.actual_model,groupId:q.provider||void 0,size:13,hostUI:o.hostUI}),e("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},q.actual_model?at(q.actual_model):"\u2014"))),e("td",{style:{color:"var(--nm-muted)"}},yi(q.provider)),e("td",null,e("span",{className:"nm-pill nm-num","data-tone":q.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},q.sticky_attempt&&q.sticky_attempt>0?`sticky #${q.sticky_attempt}`:`hop ${q.hop}`)),e("td",null,e("span",{className:"nm-pill nm-num","data-tone":q.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(q.status))),e("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${q.latency_ms}ms`)))))),e("div",{className:"nm-lr-cards"},ce.map((q,ee)=>e("div",{key:`card-${q.ts}-${ee}`,className:"nm-lr-card"},e("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},q.actual_model&&st(t,{model:q.actual_model,groupId:q.provider||void 0,size:14,hostUI:o.hostUI}),e("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:q.actual_model||q.requested_model},q.actual_model?at(q.actual_model):q.requested_model)),e("span",{className:"nm-pill nm-num","data-tone":q.status===200?"ok":"err",style:{fontSize:"10px"}},String(q.status))),e("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},e("span",{className:"nm-mono"},q.requested_model),e("span",{className:"nm-num"},`${yi(q.provider)} / hop ${q.hop} / ${q.latency_ms}ms / ${bi(q.ts)}`))))))))}}const Jt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function to(a){const t=String(a||"").toLowerCase();return t==="healthy"||t==="ok"?"ok":t==="warning"||t==="degraded"?"warn":t==="critical"||t==="error"?"error":"neutral"}function xi(a){const t=String(a||"").toLowerCase();return t==="healthy"||t==="ok"?"Saud\xE1vel":t==="warning"||t==="degraded"?"Alerta":t==="critical"||t==="error"?"Cr\xEDtico":"Sem amostra"}function Up(a){return a==="live"||a==="local_bench"?"ok":a==="stale"?"warn":a==="error"?"error":"neutral"}function qp(a){return a==="live"?"Ao vivo":a==="local_bench"?"Benchmark local":a==="stale"?"Em cache":a==="error"?"Erro":"Sem dados"}function Po(a){return a==="ok"?Jt.ok:a==="warn"?Jt.warn:a==="error"?Jt.error:"var(--text-secondary)"}const Uo={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},Pa={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function yd(a,t){const e=t&&typeof t=="object"?Object.values(t).filter(Boolean):[];let o=null,n=0;for(const l of e)if(l!=null&&l.testedAt){const c=Date.parse(l.testedAt);Number.isFinite(c)&&c>n&&(n=c,o=l.testedAt)}if(!a)return e.length>0?{status:"local_bench",fetched_at:o}:{status:"empty",fetched_at:null};const r=[a.models,a.snapshot,a.matrix,a.errors],i=r.find(l=>l.status==="live");if(i)return{status:"live",fetched_at:i.fetched_at,http_status:i.http_status};const s=r.find(l=>l.status==="stale");if(s)return{status:"stale",fetched_at:s.fetched_at,error:s.error,http_status:s.http_status};const d=r.find(l=>l.status==="error");return d?{status:"error",fetched_at:d.fetched_at,error:d.error,http_status:d.http_status}:e.length>0?{status:"local_bench",fetched_at:o||a.models.fetched_at||a.snapshot.fetched_at}:{status:"empty",fetched_at:a.models.fetched_at||a.snapshot.fetched_at}}function bd(a){const t=a.react,e=t.createElement;function o(l){const c=Po(l.tone);return e("span",{title:l.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${l.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",...Pa}},e("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),l.label)}function n(l){const{aggStatus:c}=l,m=Up(c.status);return e("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...Uo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),e(o,{tone:m,label:qp(c.status),title:c.error||(c.status==="local_bench"?"Fonte: benchmark local de tool-calling (channel-monitor-v2 indispon\xEDvel via token MCP)":"Fonte: /api/v1/channel-monitor-v2")}),e("span",{"data-quality-summary-meta":"true",title:c.status==="local_bench"?"Fonte: benchmark local de tool-calling":"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",...Pa}},`${l.measuredCount} ${l.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${l.lastMeasuredIso?mn(l.lastMeasuredIso):"nunca"}, ${l.approvedCount} aprovados e ${l.rejectedCount} reprovados`)),e("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},il.map(p=>{const u=l.range===p.value;return e("button",{key:p.value,type:"button","data-range":p.value,"data-active":u?"true":"false",onClick:()=>l.onChangeRange(p.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)"}},p.label)})),l.platforms.length>0&&e("select",{"aria-label":"Filtrar plataforma",value:l.platform,onChange:p=>l.onChangePlatform(String(p.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},e("option",{value:"all"},"Todas plataformas"),l.platforms.map(p=>e("option",{key:p.value,value:p.value},p.label||p.value))),e("button",{type:"button","data-quality-measure-now":"true",disabled:l.measuring,onClick:l.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:l.measuring?"not-allowed":"pointer",opacity:l.measuring?.65:1,whiteSpace:"nowrap"}},l.measuring?l.measureProgress||"Medindo...":"Medir agora"),e("button",{type:"button",disabled:l.loading||l.measuring,onClick:l.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:l.loading||l.measuring?"not-allowed":"pointer"}},l.loading?"Atualizando...":"Atualizar"))),c.error&&e("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Jt.warn:Jt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Jt.warn:Jt.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${mn(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(l){var c,m,p,u,g,y,v,f,x;const C=(c=l.snapshot)==null?void 0:c.data,h=C?.metrics,N=C?.health,b=!!h&&typeof h?.success_rate=="number"&&(h.success_rate>0||typeof h.error_rate=="number"&&h.error_rate>0||h.request_count>0),w=Object.values(l.qualityBench||{}).filter(Boolean),_=!b&&w.length>0,A=w.filter(k=>k.online&&k.toolCallOk).length,$=w.length>0?A/w.length*100:null,S=w.map(k=>k.latencyMs).filter(k=>typeof k=="number"&&Number.isFinite(k)&&k>0).sort((k,j)=>k-j),E=S.length>0?S[Math.floor(S.length*.5)]:null,U=S.length>0?S[Math.min(S.length-1,Math.floor(S.length*.95))]:null,I=w.length>0?Math.round(w.reduce((k,j)=>k+(Number(j.qualityScore)||0),0)/w.length):null,T=$===null?"neutral":$>=80?"ok":$>=50?"warn":"error",F=[{label:"Disponibilidade",value:b?Rr(h?.success_rate):_&&$!==null?`${$.toFixed(1)}%`:"\u2014",sub:b?`Erro: ${Br(h?.error_rate)}`:_?`${A}/${w.length} aprovados (benchmark local)`:"Sem amostras no per\xEDodo",tone:b?to(N?.error_rate):T},{label:"TTFT p50 / p95",value:h?`${ht((m=h.ttft)==null?void 0:m.p50_ms)} / ${ht((p=h.ttft)==null?void 0:p.p95_ms)}`:"\u2014",sub:((u=h?.ttft)==null?void 0:u.avg_ms)!==null&&((g=h?.ttft)==null?void 0:g.avg_ms)!==void 0?`M\xE9dia: ${ht(h.ttft.avg_ms)}`:_?"Indispon\xEDvel via token MCP":"Primeiro token",tone:to(N?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:h?`${ht((y=h.duration)==null?void 0:y.p50_ms)} / ${ht((v=h.duration)==null?void 0:v.p95_ms)}`:_&&E!==null?`${ht(E)} / ${ht(U)}`:"\u2014",sub:((f=h?.duration)==null?void 0:f.avg_ms)!==null&&((x=h?.duration)==null?void 0:x.avg_ms)!==void 0?`M\xE9dia: ${ht(h.duration.avg_ms)}`:_?"Lat\xEAncia do benchmark local":"Resposta completa"},{label:"Sa\xFAde geral",value:typeof N?.score=="number"?`${Math.round(N.score)}/100`:_&&I!==null?`${I}/100`:xi(N?.overall),sub:C!=null&&C.coverage&&typeof C.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${C.coverage.aggregation_lag_seconds}s`:_?"Score m\xE9dio (benchmark local)":"Monitor de canais",tone:b?to(N?.overall):T}];return e("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},F.map(k=>e("div",{key:k.label,className:"ui-card",style:{...Uo,borderLeft:k.tone&&k.tone!=="neutral"?`3px solid ${Po(k.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},e("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},k.tone&&k.tone!=="neutral"?e("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:Po(k.tone),flexShrink:0}}):null,k.label),e("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",...Pa}},k.value),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)",...Pa}},k.sub))))}function i(l){return e("div",{"data-quality-models-table":"true",className:"ui-card",style:{...Uo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${l.rows.length})`),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),l.rows.length===0?e("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},e("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),e("button",{type:"button","data-quality-empty-measure":"true",disabled:l.measuring,onClick:l.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:l.measuring?"not-allowed":"pointer"}},l.measuring?l.measureProgress||"Medindo...":"Medir agora")):e("div",{style:{overflowX:"auto"}},e("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",...Pa}},e("thead",null,e("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>e("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),e("tbody",null,l.rows.map(c=>{const m=to(c.healthBand),p=c.bench,u=p?p.toolCallOk&&p.online?"ok":p.online||p.errorKind==="auth_error"?"warn":"error":"neutral",g=p?p.errorKind==="auth_error"?"Sem chave local":p.toolCallOk?`OK (${p.qualityScore}/100)`:`Falha (${p.qualityScore}/100)`:"Sem bench",y=typeof p?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(p.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,v=y===null?"neutral":y>=80?"ok":y>=50?"warn":"error";return e("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},e("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),e("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),e("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},e("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},y!==null&&e("div",{style:{width:`${Math.max(4,y)}%`,height:"100%",borderRadius:"999px",backgroundColor:Po(v)}})),e("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},y!==null?`${y}`:"\u2014"))),e("td",{style:{padding:"8px",whiteSpace:"nowrap"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},e("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&e(o,{tone:m,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:xi(c.healthBand)}))),e("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${ht(c.ttftP50Ms)} / ${ht(c.ttftP95Ms)}`),e("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.durationP50Ms!==null||c.durationP95Ms!==null?`${ht(c.durationP50Ms)} / ${ht(c.durationP95Ms)}`:typeof p?.latencyMs=="number"&&p.latencyMs>0?`${ht(p.latencyMs)} (bench)`:"\u2014"),e("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Jt.error:c.errorRatePct!==null&&c.errorRatePct>0?Jt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),e("td",{style:{padding:"8px",whiteSpace:"nowrap"}},e(o,{tone:u,label:g,title:p?`${p.errorMsg||"Tool-calling verificado"} (${mn(p.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function s(l){var c;const m=ml((c=l.matrixState)==null?void 0:c.data);return e("div",{"data-quality-matrix":"true",className:"ui-card",style:{...Uo,display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),e("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(p=>{const u=l.groupBy===p.id;return e("button",{key:p.id,type:"button",onClick:()=>l.onChangeGroupBy(p.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},p.label)}))),m.channels.length===0||m.models.length===0?e("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):e("div",{style:{overflowX:"auto"}},e("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",...Pa}},e("thead",null,e("tr",null,e("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),m.models.map(p=>e("th",{key:p,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},p)))),e("tbody",null,m.channels.map(p=>e("tr",{key:p},e("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},p),m.models.map(u=>{var g,y,v,f,x,C,h,N;const b=(g=m.cells[p])==null?void 0:g[u];if(!b)return e("td",{key:`${p}::${u}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const w=to((y=b.health)==null?void 0:y.overall),_=w==="neutral"?"var(--border-primary)":Po(w);return e("td",{key:`${p}::${u}`,title:`${p} / ${u} \u2014 Sa\xFAde: ${xi((v=b.health)==null?void 0:v.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${_}`,whiteSpace:"nowrap"}},e("div",{style:{fontWeight:600,color:"var(--text-primary)"}},Rr((f=b.metrics)==null?void 0:f.success_rate)),e("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${ht(((C=(x=b.metrics)==null?void 0:x.ttft)==null?void 0:C.p50_ms)??((N=(h=b.metrics)==null?void 0:h.duration)==null?void 0:N.p50_ms))}`))})))))))}function d(l){var c,m;const p=((m=(c=l.errorsState)==null?void 0:c.data)==null?void 0:m.items)||[];return e("div",{"data-quality-errors":"true",className:"ui-card",style:{...Uo,display:"flex",flexDirection:"column",gap:"8px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${p.length})`),e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),p.length===0?e("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):e("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},p.map(u=>e("div",{key:u.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:u.ignored?.65:1,...Pa}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},u.category),u.ignored&&e(o,{tone:"neutral",label:"Ignorado no score"}),u.details&&u.details.length>0&&e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},u.details.slice(0,2).map(g=>[g.platform,g.model,g.status_code?`HTTP ${g.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),e("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},u.count>0&&e("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${u.count}\xD7`),e("span",{style:{fontSize:"12px",fontWeight:600,color:u.ignored?"var(--text-secondary)":Jt.error}},Br(u.rate)))))))}return function(l){const[c,m]=t.useState("24h"),[p,u]=t.useState("all"),[g,y]=t.useState("platform_model"),[v,f]=t.useState(!1),[x,C]=t.useState(!1),[h,N]=t.useState(null),[b,w]=t.useState(()=>l.initialBundle??null),_=t.useCallback(async()=>{if(!(l.initialBundle&&!l.token&&!l.loadToken)){f(!0);try{let I=String(l.token||"").trim();!I&&typeof l.loadToken=="function"&&(I=String(await l.loadToken()||"").trim());const T={range:c,...p!=="all"?{platforms:[p]}:{}},F=await qr(a,I,T,g);w(F)}finally{f(!1)}}},[c,p,g,l.token]),A=t.useCallback(async()=>{var I,T;if(!x){C(!0),N("Medindo...");try{typeof l.onMeasureNow=="function"?await l.onMeasureNow(F=>N(F)):(I=l.onNotify)==null||I.call(l,{type:"info",text:"Medi\xE7\xE3o local indispon\xEDvel neste contexto."}),await _()}catch(F){(T=l.onNotify)==null||T.call(l,{type:"error",text:`Erro ao medir modelos: ${F?.message||"falha inesperada"}`})}finally{C(!1),N(null)}}},[x,l.onMeasureNow,l.onNotify,_]);t.useEffect(()=>{l.initialBundle||_()},[_,l.initialBundle]);const $=t.useMemo(()=>{var I,T,F,k;const j=((T=(I=b?.dimensions)==null?void 0:I.data)==null?void 0:T.platforms)||[];return j.length>0?j.map(L=>({value:L.value,label:L.label||L.value})):Array.from(new Set((((k=(F=b?.models)==null?void 0:F.data)==null?void 0:k.items)||[]).map(L=>L.platform).filter(Boolean))).map(L=>({value:L,label:L}))},[b]),S=t.useMemo(()=>{var I,T;return cl((T=(I=b?.models)==null?void 0:I.data)==null?void 0:T.items,l.qualityBench)},[b,l.qualityBench]),E=t.useMemo(()=>yd(b,l.qualityBench),[b,l.qualityBench]),U=t.useMemo(()=>{let I=0,T=0,F=0,k=E.fetched_at||null;if(k){const j=Date.parse(k);Number.isFinite(j)&&(F=j)}for(const j of S){const L=j.bench;if(L!=null&&L.testedAt){const H=Date.parse(L.testedAt);Number.isFinite(H)&&H>F&&(F=H,k=L.testedAt)}if(L)L.online&&L.toolCallOk?I+=1:T+=1;else{const H=to(j.healthBand);H==="ok"?I+=1:H==="error"&&(T+=1)}}return{measuredCount:S.length,approvedCount:I,rejectedCount:T,lastMeasuredIso:k}},[S,E.fetched_at]);return e("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},e(n,{range:c,onChangeRange:m,platform:p,platforms:$,onChangePlatform:u,loading:v,measuring:x,measureProgress:h,onMeasureNow:()=>void A(),onRefresh:()=>void _(),aggStatus:E,measuredCount:U.measuredCount,approvedCount:U.approvedCount,rejectedCount:U.rejectedCount,lastMeasuredIso:U.lastMeasuredIso}),e(r,{snapshot:b?.snapshot??null,qualityBench:l.qualityBench}),e(i,{rows:S,modelsState:b?.models??null,measuring:x,measureProgress:h,onMeasureNow:()=>void A()}),e(s,{matrixState:b?.matrix??null,groupBy:g,onChangeGroupBy:y}),e(d,{errorsState:b?.errors??null}))}}const An=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function xd(a,t){var e;const o=a.createElement,n=(e=t.hostUI)==null?void 0:e.Tabs,r=Number(t.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,s=An.map(l=>({value:l.id,label:l.id==="autopilot"&&i>0?`${l.label} (${i})`:l.label})),d={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:d},o(n,{value:t.active,items:s,label:"Subse\xE7\xF5es de Roteamento",onValueChange:t.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:d},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},s.map(l=>{const c=t.active===l.value;return o("button",{key:l.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>t.onChange(l.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},l.label)})))}function kd(a){const t=a.react,e=t.createElement;return function(o){const[n,r]=t.useState(o.initialSubsection??"ranking"),i=An.find(d=>d.id===n)??An[0],s=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return e("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},xd(t,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),e("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),e("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),s)}}const Yt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),wd=`
[data-overview-tab] {
  --ov-ok: var(--green-11, ${Yt.dark.ok});
  --ov-warn: var(--amber-11, ${Yt.dark.warn});
  --ov-err: var(--red-11, ${Yt.dark.err});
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
    --ov-ok: var(--green-11, ${Yt.light.ok});
    --ov-warn: var(--amber-11, ${Yt.light.warn});
    --ov-err: var(--red-11, ${Yt.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${Yt.light.ok});
  --ov-warn: var(--amber-11, ${Yt.light.warn});
  --ov-err: var(--red-11, ${Yt.light.err});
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
`;function Rp(a,t,e,o){const n=a.createElement,r=Io(e),i=t?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):yn(e,o)}function _d(a,t){return t==="tokens"?a.tokens:t==="requests"?a.requests:a.cost}function Sd(a,t){return t==="tokens"?gn(a):t==="requests"?ra(a):za(a)}function Bp(a,t){var e;const o=(e=a?.trend.data)==null?void 0:e.average7d;return o?t==="tokens"?o.avgDailyTokens:t==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function Cd(a){const t=a.react,e=t.createElement,o=bn(a);function n(s){var d,l,c,m;const p=((d=s.block)==null?void 0:d.status)??"empty",u=((l=s.block)==null?void 0:l.source)==="cache"&&(p==="live"||p==="empty")?"stale":p,g=u==="live"?"ok":u==="stale"?"warn":u==="error"?"err":"neutral",y=u==="live"?"Ao vivo":u==="stale"?"Em cache":u==="error"?"Erro":"Sem leitura";return e("span",{className:"ov-meta-line","data-block-status":u,"data-block-source":((c=s.block)==null?void 0:c.source)??"none",title:s.sourceLabel},e("span",{className:"ov-meta-status"},e("span",{className:"ov-dot","data-tone":g,"aria-hidden":"true"}),e("span",null,y)),((m=s.block)==null?void 0:m.fetched_at)&&e("span",{className:"ov-num"},Rp(t,o,s.block.fetched_at,s.nowMs)))}const r=fi(t);function i(s){const d=t.useMemo(()=>s.points.length<=s.range?s.points:s.points.slice(-s.range),[s.points,s.range]).map(c=>({id:c.date,label:c.labelShort,value:_d(c,s.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:Sd(_d(c,s.metric),s.metric),tooltipSub:`${gn(c.tokens)} tokens, ${ra(c.requests)} requisi\xE7\xF5es`})),l=s.avgValue!==null&&Number.isFinite(s.avgValue)&&s.avgValue>0?`m\xE9dia 7d ${Sd(s.avgValue,s.metric)}`:void 0;return e(r,{points:d,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:s.avgValue,avgLabel:l,ariaLabel:`Curva de ${s.metric} dos \xFAltimos ${s.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(s){var d,l,c,m,p,u,g,y;const[v,f]=t.useState(()=>s.initialSnapshot??null),[x,C]=t.useState(()=>s.initialLoading??(!s.initialSnapshot&&!!(s.token||s.loadToken))),[h,N]=t.useState("cost"),[b,w]=t.useState(30),[_,A]=t.useState("group"),$=s.nowMs??Date.now(),S=t.useCallback(async()=>{if(!(s.initialSnapshot&&!s.token&&!s.loadToken)){C(!0);try{let K=String(s.token||"").trim();!K&&typeof s.loadToken=="function"&&(K=String(await s.loadToken()||"").trim());const le=await bl(a,{token:K,nowMs:s.nowMs,catalogSnapshot:s.catalogSnapshot});f(le),typeof s.onRefresh=="function"&&s.onRefresh()}finally{C(!1)}}},[s.token,s.loadToken,s.initialSnapshot,s.nowMs,s.catalogSnapshot]);t.useEffect(()=>{if(s.initialSnapshot){f(s.initialSnapshot),C(!!s.initialLoading);return}!s.token&&!s.loadToken||S()},[s.initialSnapshot,s.initialLoading,s.token,S]);const E=x&&!v,U=v?.balance??null,I=v?.trend??null,T=Bp(v,h),F=((d=I?.data)==null?void 0:d.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",k=e("section",{className:"ov-card","data-overview-block":"autonomy"},E?e(t.Fragment,null,e("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),e("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),e("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),e("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):e(t.Fragment,null,e("div",{className:"ov-hero-top"},e("div",{className:"ov-hero-balance-wrap"},e("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),U?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"balance"},Ia("o saldo",U.error)):e("div",{className:"ov-hero-balance","data-overview-balance":"true"},za(((l=U?.data)==null?void 0:l.balanceUsd)??null)),e("p",{className:"ov-hero-sentence","data-overview-runway":"true"},F)),e("div",{className:"ov-controls-row"},e("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(K=>e("button",{key:K.id,type:"button",className:"ov-seg-btn","data-metric":K.id,"data-active":h===K.id?"true":"false",onClick:()=>N(K.id)},K.label))),e("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(K=>e("button",{key:K.id,type:"button",className:"ov-seg-btn","data-range":String(K.id),"data-active":b===K.id?"true":"false",onClick:()=>w(K.id)},K.label))),e("button",{type:"button",className:"ov-refresh-btn",disabled:x,onClick:()=>void S()},x?"Atualizando...":"Atualizar"))),I?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"trend"},Ia("a curva de gasto",I.error)):e(i,{points:((c=I?.data)==null?void 0:c.points)||[],metric:h,range:b,avgValue:T}),e("div",{className:"ov-hero-foot"},e(n,{block:I??U,sourceLabel:"NexusMind API",nowMs:$}),((p=(m=I?.data)==null?void 0:m.average7d)==null?void 0:p.hasHistory)&&e("span",{className:"ov-hint"},"M\xE9dia de 7 dias completos (exclui hoje parcial)"),(U?.status==="stale"||I?.status==="stale")&&e("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),j=v?.today??null,L=j?.data??null,H=e("section",{className:"ov-today-wrap","data-overview-block":"today"},e("div",{className:"ov-today-head"},e("div",{style:{display:"flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap"}},e("h2",{className:"ov-section-title"},"Hoje"),e("span",{className:"ov-hint"},"Total real do servidor (hoje, parcial)")),e(n,{block:j,sourceLabel:"dashboard/stats",nowMs:$})),E?e("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(K=>e("span",{key:K,className:"ov-skel",style:{height:"54px"}}))):j?.status==="error"?e("div",{style:{padding:"14px 18px"}},e("div",{className:"ov-block-error","data-block-error":"today"},Ia("os dados de hoje",j.error))):e("div",{className:"ov-today"},e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),e("span",{className:"ov-today-val"},za(L?.costUsd??null)),L!=null&&L.costDelta.label?e("span",{className:"ov-today-delta","data-tone":L.costDelta.tone},L.costDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Tokens"),e("span",{className:"ov-today-val"},gn(L?.tokens??null)),L!=null&&L.tokensDelta.label?e("span",{className:"ov-today-delta","data-tone":L.tokensDelta.tone},L.tokensDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),e("span",{className:"ov-today-val"},ra(L?.requests??null)),L!=null&&L.requestsDelta.label?e("span",{className:"ov-today-delta","data-tone":L.requestsDelta.tone},L.requestsDelta.label):null),e("div",{className:"ov-today-cell"},e("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),e("span",{className:"ov-today-val"},fn(L?.ttftMs??null)),e("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),M=v?.money??null,D=_==="group"?((u=M?.data)==null?void 0:u.groups)||[]:((g=M?.data)==null?void 0:g.models)||[],V=D.reduce((K,le)=>Math.max(K,le.costUsd),0),ae=e("section",{className:"ov-card","data-overview-block":"money"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),e("span",{className:"ov-hint"},(y=M?.data)!=null&&y.sampleNotice?`\xDAltimos 30 dias (${M.data.sampleNotice})`:"\xDAltimos 30 dias")),e("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(K=>e("button",{key:K.id,type:"button",className:"ov-seg-btn","data-money-mode":K.id,"data-active":_===K.id?"true":"false",onClick:()=>A(K.id)},K.label)))),E?e("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(K=>e("span",{key:K,className:"ov-skel",style:{height:"28px"}}))):M?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"money"},Ia("a distribui\xE7\xE3o de gasto",M.error)):D.length===0?e("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):e("div",{className:"ov-bars"},D.slice(0,8).map(K=>{const le=V>0&&K.costUsd>0?Math.max(3,Math.min(100,K.costUsd/V*100)):0;return e("div",{key:K.id,className:"ov-bar-row","data-money-item":K.name},e("div",{className:"ov-bar-head"},e("span",{className:"ov-bar-name","data-unused":K.unused?"true":"false"},K.name),e("span",{className:"ov-bar-right"},!K.unused&&e("span",{className:"ov-bar-cost"},za(K.costUsd)),e("span",{className:"ov-bar-sub"},K.subtitle))),e("div",{className:"ov-bar-track"},e("div",{className:"ov-bar-fill",style:{width:`${le.toFixed(1)}%`}})))}))),P=v?.health??null,B=P?.data||[],re=e("section",{className:"ov-card","data-overview-block":"health"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),e("span",{className:"ov-hint"},"\xDAltimas 24 horas")),e(n,{block:P,sourceLabel:"channel-monitor-v2",nowMs:$})),E?e("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(K=>e("span",{key:K,className:"ov-skel",style:{height:"30px"}}))):P?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"health"},Ia("a sa\xFAde dos grupos",P.error)):B.length===0?e("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):e("div",{className:"ov-health-list"},B.map(K=>e("div",{key:K.id,className:"ov-health-row","data-health-group":K.name},e("div",{className:"ov-health-main"},e("span",{className:"ov-health-name-wrap"},e("span",{className:"ov-dot","data-tone":K.tone,"aria-hidden":"true"}),e("span",{className:"ov-health-name"},K.name)),e("span",{className:"ov-health-metrics"},e("span",null,zo(K.availabilityPct,1)),e("span",{style:{color:"var(--ov-fg-ter)"}},fn(K.ttftP50Ms)))),K.cause&&e("div",{className:"ov-health-cause","data-tone":K.tone},K.cause))))),ge=v?.agents??null,ce=ge?.data??null,q=(ce?.report.agents||[]).filter(K=>K.agent!==ma),ee=q.reduce((K,le)=>Math.max(K,le.actual_cost),0),oe=e("section",{className:"ov-card","data-overview-block":"agents"},e("div",{className:"ov-section-head"},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},e("h2",{className:"ov-section-title"},"Gasto por agente"),e("span",{className:"ov-hint"},ce!=null&&ce.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${ce.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),e(n,{block:ge,sourceLabel:"usage",nowMs:$})),E?e("span",{className:"ov-skel",style:{height:"72px"}}):ge?.status==="error"?e("div",{className:"ov-block-error","data-block-error":"agents"},Ia("o gasto por agente",ge.error)):!(ce!=null&&ce.hasAttributedAgents)||q.length===0?e("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},e("p",null,e("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),e("div",{className:"ov-empty-agents-cta"},e("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),e("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):e("div",{className:"ov-bars"},q.map(K=>{const le=ee>0&&K.actual_cost>0?Math.max(3,Math.min(100,K.actual_cost/ee*100)):0;return e("div",{key:K.agent,className:"ov-bar-row","data-agent-row":K.agent},e("div",{className:"ov-bar-head"},e("span",{className:"ov-bar-name"},K.agent),e("span",{className:"ov-bar-right"},e("span",{className:"ov-bar-cost"},za(K.actual_cost)),e("span",{className:"ov-bar-sub"},`${ra(K.requests)} ${K.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),e("div",{className:"ov-bar-track"},e("div",{className:"ov-bar-fill",style:{width:`${le.toFixed(1)}%`}})))})));return e("div",{className:"ov-root","data-overview-tab":"true"},e("style",{"data-overview-tab-css":"true"},wd),k,H,e("div",{className:"ov-grid2"},ae,re),oe)}}const Nd="nexusmind.models.filters.v1",Md=5*60*1e3,Tn=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:vi}),jp=new Set(["active","disabled","all"]),Kp=new Set(["all","auto","vip","blocked"]),Wp=new Set(["all","approved","rejected","unmeasured"]),Gp=new Set(["all","free","up_to_1","up_to_5","above_5"]),Vp=new Set(["most_used_30d","name","cost","latency","score"]),Hp=new Set([25,50,100]);function Ad(a,t={...Tn,providers:[]}){const e=Array.isArray(a.providers)?Array.from(new Set(a.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in Ht))):[...t.providers],o=jp.has(a.state)?a.state:t.state,n=Kp.has(a.designation)?a.designation:t.designation,r=Wp.has(a.quality)?a.quality:t.quality,i=Gp.has(a.cost)?a.cost:t.cost,s=Vp.has(a.sort)?a.sort:t.sort,d=Number(a.pageSize),l=Hp.has(d)?d:t.pageSize;return{search:typeof a.search=="string"?a.search:t.search,providers:e,group:typeof a.group=="string"&&a.group.trim()?a.group.trim():t.group,state:o,designation:n,quality:r,cost:i,sort:s,pageSize:l}}function Td(a){return a.search.trim()!==""||a.providers.length>0||a.group!=="all"||a.state!=="active"||a.designation!=="all"||a.quality!=="all"||a.cost!=="all"||a.sort!=="most_used_30d"}function ki(a){let t=0;return a.group!=="all"&&(t+=1),a.state!=="active"&&(t+=1),a.designation!=="all"&&(t+=1),a.quality!=="all"&&(t+=1),a.cost!=="all"&&(t+=1),t}const $n=new Map;function $d(a){const t=a.trim();return t?`${t.slice(0,12)}:${t.length}`:""}function wi(a,t=Date.now()){const e=$d(a);if(!e)return null;const o=$n.get(e);return o?t-o.fetchedAt>Md?($n.delete(e),null):o:null}function zd(a,t,e=Date.now()){const o=$d(a);o&&$n.set(o,{...t,fetchedAt:e})}function Qp(){$n.clear()}const _i=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados (permanente)",destructive:!0,confirmTitle:"Desativar modelos filtrados permanentemente?",confirmDescription:"Desativa\xE7\xE3o manual permanente: os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo at\xE9 voc\xEA reativ\xE1-los manualmente."},{id:"disable_free",label:"Desativar modelos :free (permanente)",destructive:!0,confirmTitle:"Desativar modelos :free permanentemente?",confirmDescription:"Desativa\xE7\xE3o manual permanente: os modelos gratuitos (:free) ficar\xE3o ocultos at\xE9 voc\xEA reativ\xE1-los manualmente."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Quarentenar modelos com erro",destructive:!0,confirmTitle:"Colocar modelos com erro em quarentena tempor\xE1ria?",confirmDescription:"Modelos com falha nos testes recentes entram em quarentena com prazo no roteador local (sem desativa\xE7\xE3o permanente) e s\xE3o reavaliados automaticamente a cada 5 minutos."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),Id=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function Fd(a){const t=Number.isFinite(a)?Math.max(0,Math.floor(a)):0;return t===0?"Ainda n\xE3o usado":t===1?"Usado por 1 agente":`Usado por ${t} agentes`}function Ed(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":pi(a)}function Od(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a===0?"Gr\xE1tis":`${pi(a)}/M`}function Ld(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":a<1e3?`${Math.round(a)} ms`:`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function Dd(a,t){const e=Math.max(0,Math.floor(a));return t?{text:e===1?"1 modelo desativado exibido ao final da lista.":`${e} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:e===1?"1 modelo desativado est\xE1 oculto.":`${e} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function zn(a){var t,e;const o={};try{const n=((e=(t=a?.agents)==null?void 0:t.snapshot)==null?void 0:e.call(t))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const s of i){const d=String(s?.key||"");if(!d||r.has(d))continue;r.add(d);const l=s!=null&&s.config&&typeof s.config=="object"?s.config:{},c=String(l?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function Pd(a,t,e,o){var n;const r=String(a?.id||"").trim().toLowerCase();if(r.includes(":free")||r.endsWith("-free")||r.endsWith("/free"))return 0;if(e){const s=Pr(a.id,o||a.primaryGroup,e);if(s)return s.source==="none"||s.input_per_mtok===null?null:s.output_per_mtok!==null?s.input_per_mtok*.7+s.output_per_mtok*.3:s.input_per_mtok}const i=[a.costPerMillion,a.price_per_m,(n=a.pricing)==null?void 0:n.per_million];for(const s of i){const d=typeof s=="string"?Number(s):s;if(typeof d=="number"&&Number.isFinite(d)&&d>=0)return d}if(a.pricing&&(a.pricing.prompt!==void 0||a.pricing.completion!==void 0)){const s=Number(a.pricing.prompt??0),d=Number(a.pricing.completion??0);if(Number.isFinite(s)&&Number.isFinite(d)&&s>=0&&d>=0){if(s===0&&d===0)return 0;const l=d>0?s*.7+d*.3:s;return l<.01?l*1e6:l}}if(t&&typeof t=="object"){const s=Number(t.costPerMillion??t.cost_per_m);if(Number.isFinite(s)&&s>=0)return s;const d=Number(t.actual_cost??t.cost),l=Number(t.total_tokens??t.tokens);if(Number.isFinite(d)&&Number.isFinite(l)&&l>0&&d>=0)return d/l*1e6}return null}function Ud(a){return a===null||!Number.isFinite(a)?"unknown":a<=0?"free":a<=1?"up_to_1":a<=5?"up_to_5":"above_5"}function qd(a,t){const e=typeof a?.score=="number"&&Number.isFinite(a.score)?a.score:typeof t?.qualityScore=="number"&&Number.isFinite(t.qualityScore)?t.qualityScore:null;return a?.status==="approved"||t?.toolCallOk===!0?{bucket:"approved",score:e}:a?.status==="rejected"||t?.toolCallOk===!1||t&&t.online===!1?{bucket:"rejected",score:e}:{bucket:"unmeasured",score:e}}function Rd(a){var t,e,o,n,r,i,s,d,l;if(a.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((t=a.testRes)==null?void 0:t.status)==="testing"||((e=a.qualRes)==null?void 0:e.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=a.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=a.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=a.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),m=typeof((i=a.monitor)==null?void 0:i.errorRate)=="number"?a.monitor.errorRate:0,p=(s=a.quarantine)!=null&&s.expiresAt?Date.parse(a.quarantine.expiresAt):NaN,u=!!(a.quarantine&&(!Number.isFinite(p)||p>Date.now())),g=!!(a.qualityBench&&(!a.qualityBench.online||a.qualityBench.toolCallOk===!1));return u||c==="degraded"||c==="warning"||c==="critical"||m>=.05||g?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:u?((d=a.quarantine)==null?void 0:d.reason)||"Modelo em quarentena tempor\xE1ria":m>=.05?`Taxa de erro de ${Math.round(m*100)}% nas \xFAltimas 24 h`:g?((l=a.qualityBench)==null?void 0:l.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function In(a,t){const e=t[a],o=String(e?.groupName||e?.platformLabel||a.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||e?.platformLabel||o||"Geral"}function Bd(a,t,e){switch(e){case"name":return a.id.localeCompare(t.id);case"cost":{const o=a.costPerMillionUsd===null?Number.POSITIVE_INFINITY:a.costPerMillionUsd,n=t.costPerMillionUsd===null?Number.POSITIVE_INFINITY:t.costPerMillionUsd;return o!==n?o-n:a.id.localeCompare(t.id)}case"latency":{const o=a.latencyP50Ms===null?Number.POSITIVE_INFINITY:a.latencyP50Ms,n=t.latencyP50Ms===null?Number.POSITIVE_INFINITY:t.latencyP50Ms;return o!==n?o-n:a.id.localeCompare(t.id)}case"score":{const o=a.qualityScore===null?Number.NEGATIVE_INFINITY:a.qualityScore,n=t.qualityScore===null?Number.NEGATIVE_INFINITY:t.qualityScore;return n!==o?n-o:a.id.localeCompare(t.id)}case"most_used_30d":default:{const o=a.spend30dUsd??0,n=t.spend30dUsd??0;return n!==o?n-o:t.agentCount!==a.agentCount?t.agentCount-a.agentCount:a.id.localeCompare(t.id)}}}function jd(a,t,e){const o=new Set(t||[]),n=e?na(e):[],r=new Set;if(n.length>0&&e)for(const s of n)for(const d of Qa(s.provider_id,e)){const l=String(d?.id||"").trim();l&&r.add(l)}else for(const s of a||[]){const d=String(s?.id||"").trim();d&&r.add(d)}let i=0;for(const s of r)o.has(s)||(i+=1);return i}function Kd(a){const t=new Set(a.disabledModels||[]),e=a.spendByModel||{},o=a.monitorByModel||{},n=a.agentCountsByModel||{},r=a.usageByModelCache||{},i=a.modelTests||{},s=a.modelQualifications||{},d=a.qualityBench||{},l=a.quarantines||{},c=String(a.searchQuery||"").trim().toLowerCase(),m=Array.isArray(a.selectedProviders)?a.selectedProviders:[],p=new Set(m),u=a.stateFilter??(a.showDisabled?"all":"active"),g=a.designationFilter??"all",y=a.qualityFilter??"all",v=a.costFilter??"all",f=a.sortBy??"most_used_30d",x=a.catalogSnapshot?na(a.catalogSnapshot):[],C=x.length>0,h=C?To(x):a.activeGroups,N=C?Object.fromEntries(h.map(M=>[M.id,M])):a.activeGroupsMap;let b=a.models||[];if(C&&a.catalogSnapshot){const M=new Map;for(const D of x)for(const V of Qa(D.provider_id,a.catalogSnapshot)){const ae=M.get(V.id);if(ae){const P=Array.isArray(ae.groups)?[...ae.groups]:[];P.includes(D.provider_id)||P.push(D.provider_id),ae.groups=P}else M.set(V.id,{id:V.id,name:V.name,primaryGroup:D.provider_id,groups:[D.provider_id]})}b=Array.from(M.values())}const w=[],_={};for(const M of b){const D=String(M?.id||"").trim();if(!D)continue;const V=C&&Array.isArray(M.groups)&&M.groups.length>0?M.groups:a.getModelGroups(M,N),ae=t.has(D),P=(a.selectedGroup!=="all"&&V.includes(a.selectedGroup)?a.selectedGroup:null)||(M.primaryGroup&&N[M.primaryGroup]?M.primaryGroup:null)||V[0]||"nexusmind_openai",B=In(P,N),re=N[P],ge=Oa({model:D,platform:re?.platformKey,groupId:P,groupLabel:B});_[ge]=(_[ge]??0)+1;const ce=Number(n[D]??0),q=r[D],ee=typeof e[D]=="number"?e[D]:typeof q?.actual_cost=="number"?q.actual_cost:typeof q?.cost=="number"?q.cost:null,oe=typeof ee=="number"&&Number.isFinite(ee)&&ee>0?ee:null,K=Pd(M,q,a.catalogSnapshot,P),le=Ud(K),X=i[D],ne=s[D],me=o[D],de=d[D],he=typeof me?.p50Ms=="number"&&me.p50Ms>0?me.p50Ms:typeof X?.latency=="number"&&X.latency>0?X.latency:typeof de?.latencyMs=="number"&&de.latencyMs>0?de.latencyMs:typeof q?.avgLatencyMs=="number"&&q.avgLatencyMs>0?q.avgLatencyMs:null,Fe=qd(ne,de),Oe=Rd({isDisabled:ae,testRes:X,qualRes:ne,monitor:me,qualityBench:de,quarantine:l[D]}),De=a.vipPolicy?Ra(D,P,a.vipPolicy,a.disabledModels):ae?"blocked":"auto";w.push({id:D,item:M,brand:ge,isDisabled:ae,groupId:P,groups:V,groupLabel:B,agentCount:ce,usageSubtext:Fd(ce),spend30dUsd:oe,costPerMillionUsd:K,costBucket:le,latencyP50Ms:he,qualityBucket:Fe.bucket,qualityScore:Fe.score,status:Oe,accessMode:De,testRes:X,qualRes:ne})}const A=M=>!c||M.id.toLowerCase().includes(c)||M.groupLabel.toLowerCase().includes(c)||(Ht[M.brand]||"").toLowerCase().includes(c),$=M=>p.size===0||p.has(M.brand),S=M=>a.selectedGroup==="all"||M.groups.includes(a.selectedGroup),E=M=>u==="all"||(u==="active"?!M.isDisabled:M.isDisabled),U=M=>g==="all"||M.accessMode===g,I=M=>y==="all"||M.qualityBucket===y,T=M=>v==="all"||M.costBucket===v,F={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const M of h)F.groups[M.id]=0;const k=[],j=[];for(const M of w){const D=A(M),V=$(M),ae=S(M),P=E(M),B=U(M),re=I(M),ge=T(M);if(D&&ae&&P&&B&&re&&ge&&(F.providers[M.brand]=(F.providers[M.brand]??0)+1),D&&V&&P&&B&&re&&ge){F.groups.all+=1;for(const ce of M.groups)F.groups[ce]=(F.groups[ce]??0)+1}D&&V&&ae&&B&&re&&ge&&(F.state.all+=1,M.isDisabled?F.state.disabled+=1:F.state.active+=1),D&&V&&ae&&P&&re&&ge&&(F.designation.all+=1,F.designation[M.accessMode]+=1),D&&V&&ae&&P&&B&&ge&&(F.quality.all+=1,F.quality[M.qualityBucket]+=1),D&&V&&ae&&P&&B&&re&&(F.cost.all+=1,M.costBucket!=="unknown"&&(F.cost[M.costBucket]+=1)),D&&V&&ae&&B&&re&&ge&&(M.isDisabled?j.push(M):k.push(M))}k.sort((M,D)=>Bd(M,D,f)),j.sort((M,D)=>f==="most_used_30d"?M.id.localeCompare(D.id):Bd(M,D,f));let L;u==="disabled"?L=[...j]:u==="all"?L=[...k,...j]:L=[...k];const H=Object.keys(_).sort((M,D)=>{const V=F.providers[M]??0,ae=F.providers[D]??0;if(ae!==V)return ae-V;const P=_[M]??0,B=_[D]??0;return B!==P?B-P:(Ht[M]||M).localeCompare(Ht[D]||D)});return{visibleRows:L,activeRows:k,disabledRows:j,activeCount:k.length,disabledCount:j.length,totalInScope:k.length+j.length,totalCatalogCount:w.length,groupCounts:F.groups,facetCounts:F,availableProviders:H}}function Xp(a=new Date){const t=new Date(a.getTime()),e=new Date(a.getTime());e.setDate(e.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(e),end_date:o(t)}}const Wd=`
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
`+cd+hn;function Jp(a,t){if(a.confirmAction!==t.confirmAction||a.hostUI!==t.hostUI||a.hostIcons!==t.hostIcons)return!1;const e=a.row,o=t.row;return e.id===o.id&&e.brand===o.brand&&e.isDisabled===o.isDisabled&&e.groupLabel===o.groupLabel&&e.agentCount===o.agentCount&&e.spend30dUsd===o.spend30dUsd&&e.costPerMillionUsd===o.costPerMillionUsd&&e.latencyP50Ms===o.latencyP50Ms&&e.status.state===o.status.state&&e.status.label===o.status.label&&e.status.tone===o.status.tone&&e.status.detail===o.status.detail&&e.accessMode===o.accessMode&&e.testRes===o.testRes&&e.qualRes===o.qualRes}function Gd(a){const t=a.react,e=t.createElement;function o(i){var s,d,l,c,m,p,u,g,y,v;const{row:f,confirmAction:x,hostIcons:C,hostUI:h}=i,N=Ed(f.spend30dUsd),b=Ld(f.latencyP50Ms),w=f.status.tone==="ok"?"ok":f.status.tone==="warn"?"warn":f.status.tone==="danger"?"danger":void 0;return e("div",{key:f.id,className:`nm-models-row nm-num${f.isDisabled?" is-disabled":""}`,"data-model-row":f.id,"data-model-disabled":f.isDisabled?"true":"false","data-model-state":f.status.state,"data-model-brand":f.brand,"data-model-price":Od(f.costPerMillionUsd)},e("div",{className:"nm-models-name-wrap"},st(t,{brand:f.brand,model:f.id,platform:f.groupLabel,hostIcons:C,size:18}),e("div",{className:"nm-models-name-col"},e("div",{className:"nm-models-name-line"},e("span",{className:"nm-models-name",title:f.id},f.id),f.accessMode==="vip"&&!f.isDisabled&&e("span",{className:"nm-pill","data-tone":"warn"},"VIP")),e("span",{className:"nm-models-sub"},f.usageSubtext))),e("span",{className:"nm-models-col-group nm-models-cell-muted",title:f.groupLabel},f.groupLabel),e("span",{className:"nm-models-col-spend"},N),e("span",{className:"nm-models-col-latency nm-models-cell-muted"},b),e("span",{className:"nm-models-col-status nm-models-status",title:f.status.detail||f.status.label},e("i",{className:"nm-led","data-tone":w,"aria-hidden":"true"}),e("span",null,f.status.label)),e("div",{className:"nm-models-row-actions"},x?e("div",{className:"nm-models-row-confirm","data-row-confirm":f.id},e("span",null,x==="block"?"Bloquear?":"Desativar?"),e("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),e("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":x,onClick:()=>i.onAcceptConfirm(f.id,x)},"Confirmar")):e(t.Fragment,null,mt(t,{kind:"test","aria-label":((s=f.testRes)==null?void 0:s.status)==="testing"?"Testando modelo":"Testar modelo",title:((d=f.testRes)==null?void 0:d.status)==="ok"&&typeof f.testRes.latency=="number"?`Testado (${f.testRes.latency} ms)`:((l=f.testRes)==null?void 0:l.status)==="error"?f.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=f.testRes)==null?void 0:c.status)==="ok",busy:((m=f.testRes)==null?void 0:m.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"test","data-model-id":f.id},onClick:()=>i.onTest(f.id)}),mt(t,{kind:"qualify","aria-label":((p=f.qualRes)==null?void 0:p.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((u=f.qualRes)==null?void 0:u.status)==="approved"?`Qualificado (${f.qualRes.score??100} pts)`:((g=f.qualRes)==null?void 0:g.status)==="rejected"?f.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((y=f.qualRes)==null?void 0:y.status)==="approved",busy:((v=f.qualRes)==null?void 0:v.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"qualify","data-model-id":f.id},onClick:()=>i.onQualify(f.id)}),ti(t,`Modo de acesso de ${f.id}`,[mt(t,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:f.accessMode==="auto",hostUI:h,dataAttrs:{"data-row-mode":"auto","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"auto")}),mt(t,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:f.accessMode==="vip",hostUI:h,dataAttrs:{"data-row-mode":"vip","data-model-id":f.id},onClick:()=>i.onSetAccessMode(f.id,"vip")}),mt(t,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:f.accessMode==="blocked",destructive:!0,hostUI:h,dataAttrs:{"data-row-mode":"blocked","data-model-id":f.id},onClick:()=>{f.accessMode!=="blocked"&&i.onRequestConfirm(f.id,"block")}})]),mt(t,{kind:"power","aria-label":f.isDisabled?"Ativar modelo":"Desativar modelo permanentemente",title:f.isDisabled?"Ativar modelo":"Desativar modelo permanentemente (manual)",active:!f.isDisabled,destructive:!f.isDisabled,hostUI:h,dataAttrs:{"data-row-action":"toggle","data-model-id":f.id},onClick:()=>{f.isDisabled?i.onToggleEnable(f.id):i.onRequestConfirm(f.id,"toggle")}}))),e("div",{className:"nm-models-mobile-meta"},e("span",null,f.groupLabel),e("span",null,N),e("span",null,b),e("span",{className:"nm-models-status"},e("i",{className:"nm-led","data-tone":w,"aria-hidden":"true"}),e("span",null,f.status.label))))}const n=typeof t.memo=="function",r=n?t.memo(o,Jp):o;return function(i){const s=i.storageKey||Nd,d=i.persistFilters!==!1,[l,c]=t.useState(()=>{const G={...Tn,providers:[],state:i.initialShowDisabled?"all":"active"},fe=d?dd(s,G,Ad):G;return typeof i.initialShowDisabled=="boolean"&&(fe.state=i.initialShowDisabled?"all":"active"),fe}),[m,p]=t.useState(l.search),[u,g]=t.useState(1),[y,v]=t.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:ki(l)>0),[f,x]=t.useState(!!i.initialBulkMenuOpen),[C,h]=t.useState(null),[N,b]=t.useState(i.initialPendingConfirmAction??null),w=t.useMemo(()=>Ya(a),[]);t.useEffect(()=>{if(m===l.search)return;const G=setTimeout(()=>{c(fe=>fe.search===m?fe:{...fe,search:m}),g(1)},rd);return()=>clearTimeout(G)},[m,l.search]),t.useEffect(()=>{d&&ud(s,l)},[d,s,l]);const _=!i.initialSpendByModel&&i.token?wi(i.token):null,[A,$]=t.useState(()=>i.initialSpendByModel||_?.spendByModel||{}),[S,E]=t.useState(()=>i.initialMonitorByModel||_?.monitorByModel||{}),[U,I]=t.useState(()=>_?.telemetryNote??null),[T,F]=t.useState(()=>i.initialAgentCountsByModel||zn(a));t.useEffect(()=>{if(i.initialAgentCountsByModel)return;F(zn(a));const G=a?.agents;if(typeof G?.subscribe=="function")try{const fe=G.subscribe(()=>{F(zn(a))});return()=>{typeof fe=="function"&&fe()}}catch{}},[i.initialAgentCountsByModel]),t.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let G=!1;return(async()=>{var fe,Te,Ze,Le,O,ve;let be=String(i.token||"").trim();if(!be&&typeof i.loadToken=="function")try{be=String(await i.loadToken()||"").trim()}catch{}if(!be||G)return;const ke=wi(be);if(ke){$(ke.spendByModel),E(ke.monitorByModel),I(ke.telemetryNote);return}const{start_date:Ge,end_date:we}=Xp();let Pe={},Ve={},He=null;if(Ft(be)){const Q=Et(a,{getToken:()=>be}),[W,ue]=await Promise.all([Q.fetchPaginatedUsageLogs({start_date:Ge,end_date:we,pageSize:100,maxPages:5}).catch(()=>null),fo(a).catch(()=>null)]);if(G)return;if(W!=null&&W.data&&Array.isArray(W.data.byModel)){for(const ye of W.data.byModel){if(!(ye!=null&&ye.model))continue;const $e=typeof ye.actual_cost=="number"?ye.actual_cost:ye.cost;typeof $e=="number"&&Number.isFinite($e)&&(Pe[ye.model]=$e)}W.data.notice?He=`Gasto de 30 dias (${W.data.notice})`:W.status==="stale"&&(He="Gasto de 30 dias em cache local")}const Se=ue?.by_model;if(Se&&typeof Se=="object")for(const[ye,$e]of Object.entries(Se)){const Ye=typeof $e?.p50_latency_ms=="number"?$e.p50_latency_ms:null,dt=typeof $e?.total=="number"?$e.total:0,Qe=typeof $e?.ok=="number"?$e.ok:dt,Je=dt>0?Math.max(0,(dt-Qe)/dt):null;Ve[ye]={p50Ms:Ye,health:Je!==null&&Je>=.05?"degraded":"healthy",errorRate:Je}}}else{const Q=Gt(a,{getToken:()=>be}),W=Qr(a),[ue,Se]=await Promise.all([Q.getDashboardModels({start_date:Ge,end_date:we}).catch(()=>null),Ur(W,be,{range:"24h"}).catch(()=>null)]);if(G)return;if(ue!=null&&ue.data&&Array.isArray(ue.data.models)){for(const ye of ue.data.models){if(!(ye!=null&&ye.model))continue;const $e=typeof ye.actual_cost=="number"?ye.actual_cost:ye.cost;typeof $e=="number"&&Number.isFinite($e)&&(Pe[ye.model]=$e)}ue.status==="stale"&&(He="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(Se!=null&&Se.data&&Array.isArray(Se.data.items))for(const ye of Se.data.items){const $e=String(ye?.model||"").trim();if(!$e)continue;const Ye=typeof((Te=(fe=ye?.metrics)==null?void 0:fe.ttft)==null?void 0:Te.p50_ms)=="number"?ye.metrics.ttft.p50_ms:typeof((Le=(Ze=ye?.metrics)==null?void 0:Ze.duration)==null?void 0:Le.p50_ms)=="number"?ye.metrics.duration.p50_ms:null;Ve[$e]={p50Ms:Ye,health:((O=ye?.health)==null?void 0:O.overall)??null,errorRate:typeof((ve=ye?.metrics)==null?void 0:ve.error_rate)=="number"?ye.metrics.error_rate:null}}}zd(be,{spendByModel:Pe,monitorByModel:Ve,telemetryNote:He}),$(Pe),E(Ve),I(He)})(),()=>{G=!0}},[i.token]);const[k,j]=t.useState({}),L=t.useMemo(()=>i.catalogSnapshot?na(i.catalogSnapshot):[],[i.catalogSnapshot]),H=t.useMemo(()=>L.filter(G=>G.needs_key_paste),[L]),M=t.useMemo(()=>L.filter(G=>!G.has_key),[L]),D=t.useMemo(()=>new Set(H.map(G=>G.provider_id)),[H]),V=t.useMemo(()=>L.length>0?To(L):i.activeGroups,[L,i.activeGroups]),ae=t.useMemo(()=>{if(L.length===0)return i.activeGroupsMap;const G={};for(const fe of V)G[fe.id]=fe;return G},[L.length,V,i.activeGroupsMap]),P=t.useMemo(()=>Kd({models:i.models,disabledModels:i.disabledModels,activeGroups:V,activeGroupsMap:ae,getModelGroups:i.getModelGroups,selectedGroup:l.group,searchQuery:l.search,showDisabled:l.state==="all",selectedProviders:l.providers,stateFilter:l.state,designationFilter:l.designation,qualityFilter:l.quality,costFilter:l.cost,sortBy:l.sort,spendByModel:A,monitorByModel:S,agentCountsByModel:T,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy,catalogSnapshot:i.catalogSnapshot}),[i.models,i.disabledModels,V,ae,i.getModelGroups,l,A,S,T,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy,i.catalogSnapshot]),B=t.useMemo(()=>sd(P.visibleRows.length,u,l.pageSize),[P.visibleRows.length,u,l.pageSize]),re=t.useMemo(()=>P.visibleRows.slice(B.startIndex,B.endIndex),[P.visibleRows,B.startIndex,B.endIndex]),ge=t.useRef(i);ge.current=i;const ce=t.useMemo(()=>({onTest:G=>void ge.current.onTestSingleModel(G),onQualify:G=>void ge.current.onQualifySingleModel(G),onSetAccessMode:(G,fe)=>{h(null),ge.current.onSetModelAccessMode(G,fe)},onRequestConfirm:(G,fe)=>{x(!1),h({modelId:G,action:fe})},onCancelConfirm:()=>h(null),onAcceptConfirm:(G,fe)=>{h(null),fe==="block"?ge.current.onSetModelAccessMode(G,"blocked"):ge.current.onToggleModel(G)},onToggleEnable:G=>{x(!1),ge.current.onToggleModel(G)}}),[]),q=(G,fe)=>{c(Te=>({...Te,[G]:fe})),g(1)},ee=G=>{const fe=G;c(Te=>{const Ze=Te.providers.includes(fe)?Te.providers.filter(Le=>Le!==fe):[...Te.providers,fe];return{...Te,providers:Ze}}),g(1)},oe=()=>{p(""),c(G=>({...Tn,providers:[],pageSize:G.pageSize})),g(1)},K=G=>{const fe=[...P.activeRows,...P.disabledRows].map(Ze=>Ze.id),Te=P.activeRows.map(Ze=>Ze.id);switch(x(!1),b(null),G){case"enable_filtered":i.onEnableFilteredBulk(fe);break;case"disable_filtered":i.onDisableFilteredBulk(Te.length>0?Te:fe);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(Te);break;case"qualify_visible":i.onBatchQualifyVisible(Te);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},le=G=>{if(x(!1),G.destructive){b(G.id);return}K(G.id)},X=P.availableProviders.map(G=>({value:G,label:Ht[G]||G,brand:G,count:P.facetCounts.providers[G]??0})),ne=[{value:"all",label:"Todos",count:P.facetCounts.groups.all??0},...V.map(G=>{const fe=D.has(G.id);return{value:G.id,label:In(G.id,ae),brand:Oa({platform:G.platformKey,groupId:G.id,groupLabel:G.groupName}),count:P.facetCounts.groups[G.id]??0,disabled:!G.enabled&&!fe,title:!G.enabled&&G.disabledReason?G.disabledReason:In(G.id,ae)}})],me=[{id:"state",label:"Estado",value:l.state,defaultValue:"active",onChange:G=>q("state",G),options:[{value:"active",label:"Ativos",count:P.facetCounts.state.active},{value:"disabled",label:"Desativados",count:P.facetCounts.state.disabled},{value:"all",label:"Todos",count:P.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:l.designation,defaultValue:"all",onChange:G=>q("designation",G),options:[{value:"all",label:"Todas",count:P.facetCounts.designation.all},{value:"auto",label:"Auto",count:P.facetCounts.designation.auto},{value:"vip",label:"VIP",count:P.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:P.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:l.quality,defaultValue:"all",onChange:G=>q("quality",G),options:[{value:"all",label:"Todas",count:P.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:P.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:P.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:P.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:l.cost,defaultValue:"all",onChange:G=>q("cost",G),options:[{value:"all",label:"Todos",count:P.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:P.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:P.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:P.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:P.facetCounts.cost.above_5}]}],de=m.trim()!==""||Td(l),he=e(t.Fragment,null,i.isOfflineGroups&&e("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),e("div",{className:"nm-models-actions-anchor"},e("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":f?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{h(null),x(G=>!G)}},"A\xE7\xF5es \u25BE"),f&&e("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},_i.map((G,fe)=>e(t.Fragment,{key:G.id},fe===3||fe===6?e("div",{className:"nm-models-menu-sep"}):null,e("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":G.id,"data-destructive":G.destructive?"true":void 0,onClick:()=>le(G)},G.label)))))),Fe=N&&_i.find(G=>G.id===N)||null,Oe=P.disabledCount>0&&l.state!=="disabled",De=Dd(P.disabledCount,l.state==="all");return e("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},e("style",{"data-models-tab-css":"true"},Wd),pd(t,{dataFilterBarId:"models",searchValue:m,onSearchChange:G=>p(G),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:X,selectedProviders:l.providers,onToggleProvider:ee,groupTabs:ne,selectedGroup:l.group,onSelectGroup:G=>q("group",G),facets:me,filtersOpen:y,onToggleFiltersOpen:()=>v(G=>!G),activeFacetCount:ki(l),sortValue:l.sort,sortOptions:Id,onSortChange:G=>q("sort",G),matchedCount:P.visibleRows.length,totalCount:P.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:de,onClearFilters:oe,trailingActions:he,hostIcons:w}),i.isConnected&&M.length>0&&e("div",{className:"nm-keyless-groups-list","data-keyless-groups-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...M.map(G=>{const fe=i.creatingKeyGroup===G.provider_id;return e("div",{key:`keyless-${G.provider_id}`,className:"nm-status-banner","data-tone":"info","data-keyless-group":G.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},e("strong",{style:{fontSize:"13px"}},G.name),e("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},"Este grupo ainda n\xE3o tem uma chave ativa na sua conta.")),e("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":G.provider_id,disabled:fe,onClick:()=>{i.onCreateGroupKey&&i.onCreateGroupKey(G)}},fe?"Criando chave...":`Criar chave para ${G.name}`))})),!i.isConnected&&H.length>0&&e("div",{className:"nm-missing-secrets-list","data-missing-secrets-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...H.map(G=>{const fe=k[G.provider_id]||"",Te=i.savingLocalSecretGroup===G.provider_id;return e("div",{key:G.provider_id,className:"nm-status-banner","data-tone":"warn","data-missing-secret-group":G.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},e("strong",{style:{fontSize:"13px"}},G.name),e("span",{style:{fontSize:"12px",opacity:.9}},`${G.warning||Va} \xB7 ${G.models.length} modelos no cat\xE1logo`)),e("details",{"data-manual-key-fallback":G.provider_id},e("summary",{style:{cursor:"pointer",fontSize:"12.5px",fontWeight:500,color:"var(--nm-fg)",userSelect:"none"}},"Usar outra chave"),e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",marginTop:"8px"}},e("input",{type:"password",className:"nm-input","data-paste-secret-input":G.provider_id,"aria-label":`Colar chave do grupo ${G.name}`,placeholder:"Chave de API",value:fe,onChange:Ze=>j(Le=>{var O;return{...Le,[G.provider_id]:String(((O=Ze?.target)==null?void 0:O.value)??"")}}),style:{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}),e("button",{type:"button",className:"nm-btn","data-variant":"primary","data-save-secret-btn":G.provider_id,disabled:Te||!fe.trim(),onClick:()=>{i.onSaveGroupLocalSecret&&fe.trim()&&i.onSaveGroupLocalSecret(G.provider_id,fe.trim())}},Te?"Salvando...":"Salvar chave"))))})),i.routerQuarantines&&Object.keys(i.routerQuarantines).length>0&&e("div",{className:"nm-surface","data-models-quarantine-panel":"true",style:{padding:"10px 12px",marginBottom:"10px",display:"flex",flexDirection:"column",gap:"8px",border:"1px solid var(--nm-warn, var(--nm-border))",borderRadius:"var(--radius-md, 8px)",background:"var(--nm-surface, transparent)"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},e("span",{style:{fontSize:"12.5px",fontWeight:600,color:"var(--nm-warn, var(--nm-fg))"}},`Modelos em quarentena tempor\xE1ria (${Object.keys(i.routerQuarantines).length})`),e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Reavalia\xE7\xE3o autom\xE1tica a cada 5 min \u2014 n\xE3o altera desativa\xE7\xE3o permanente")),e("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},...Object.entries(i.routerQuarantines).map(([G,fe])=>{const Te=fe?.model||G,Ze=Qn(fe?.remaining_sec??0);return e("div",{key:G,"data-quarantined-model-row":Te,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"6px 8px",borderRadius:"6px",background:"var(--nm-inset, transparent)",border:"1px solid var(--nm-border)"}},e("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},e("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},Te),e("span",{className:"nm-pill nm-num","data-tone":"warn","data-quarantine-remaining":Te,style:{fontSize:"10.5px"}},`Restam ${Ze}`)),fe?.reason&&e("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},fe.reason)),i.onReleaseRouterQuarantine&&e("button",{type:"button",className:"nm-btn","data-release-quarantine":Te,onClick:()=>{var Le;return void((Le=i.onReleaseRouterQuarantine)==null?void 0:Le.call(i,Te))},style:{fontSize:"11px",padding:"4px 10px",flexShrink:0}},"Soltar agora"))}))),Fe&&e("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":Fe.confirmTitle||Fe.label,"data-models-confirm-dialog":Fe.id},e("div",{className:"nm-models-confirm-text"},e("span",{className:"nm-models-confirm-title"},Fe.confirmTitle||Fe.label),e("span",{className:"nm-models-confirm-desc"},Fe.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),e("div",{className:"nm-models-confirm-btns"},e("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>b(null)},"Cancelar"),e("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":Fe.id,onClick:()=>K(Fe.id)},"Confirmar"))),e("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},e("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},e("span",null,"Modelo"),e("span",null,"Grupo"),e("span",null,"Gasto 30 d"),e("span",null,"Lat\xEAncia"),e("span",null,"Estado"),e("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&P.totalCatalogCount===0?[0,1,2,3,4].map(G=>e("div",{key:`skel-${G}`,className:"nm-models-skel-row"},e("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),e("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),e("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):re.length===0?e("div",{className:"nm-models-empty","data-models-empty":"true"},e("span",{className:"nm-models-empty-title"},P.totalCatalogCount===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),e("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},de&&e("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:oe},"Limpar filtros"),P.disabledCount>0&&l.state==="active"&&e("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>q("state","all")},"Mostrar desativados"),P.totalCatalogCount===0&&i.onPullModels&&e("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var G;return void((G=i.onPullModels)==null?void 0:G.call(i))}},"Atualizar cat\xE1logo"))):re.map(G=>{const fe={row:G,confirmAction:C&&C.modelId===G.id?C.action:null,hostIcons:w,hostUI:i.hostUI,onTest:ce.onTest,onQualify:ce.onQualify,onSetAccessMode:ce.onSetAccessMode,onRequestConfirm:ce.onRequestConfirm,onCancelConfirm:ce.onCancelConfirm,onAcceptConfirm:ce.onAcceptConfirm,onToggleEnable:ce.onToggleEnable};return n?e(r,{key:G.id,...fe}):o(fe)}),md(t,{pagination:B,onPageChange:G=>g(G),onPageSizeChange:G=>q("pageSize",G)}),Oe&&e("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},e("span",{className:"nm-num"},De.text),e("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>q("state",l.state==="all"?"active":"all")},De.actionLabel))),U&&e("div",{className:"nm-models-source-note"},U))}}const Yp=`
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
`,ao=["actual_cost","requests","total_tokens"],Si=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function Ci(a,t,e){if(t==="all")return[...ao];if(!(e!=null&&e.multi))return[t];const o=new Set(a.length>0?a:ao);if(o.has(t)){if(o.size===1)return[t];o.delete(t)}else o.add(t);return ao.filter(n=>o.has(n))}function Fn(a){return a<10?`0${a}`:String(a)}function Vd(a){return`${a.getFullYear()}-${Fn(a.getMonth()+1)}-${Fn(a.getDate())}`}function Hd(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a&&typeof a=="string")return a}catch{}return"UTC"}function oo(a,t=new Date,e=Hd()){const o=new Date(t.getTime()),n=new Date(t.getTime());let r="day";return a==="today"?r="hour":a==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:a,start_date:Vd(n),end_date:Vd(o),granularity:r,timezone:e}}function Ni(a){const t=On(a.start_date),e=On(a.end_date);if(!t||!e)return{...a};const o=Date.UTC(t.year,t.month-1,t.day),n=Date.UTC(e.year,e.month-1,e.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,s=i-(r-1)*864e5,d=l=>{const c=new Date(l);return`${c.getUTCFullYear()}-${Fn(c.getUTCMonth()+1)}-${Fn(c.getUTCDate())}`};return{period:a.period,start_date:d(s),end_date:d(i),granularity:a.granularity,timezone:a.timezone}}function En(a,t,e=!0){if(typeof a!="number"||!Number.isFinite(a)||typeof t!="number"||!Number.isFinite(t)||t<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((a-t)/t*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":e?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const Zp=new Intl.PluralRules("pt-BR");function Zt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":Math.round(a).toLocaleString("pt-BR")}function no(a,t,e){const o=typeof a=="number"&&Number.isFinite(a)?Math.abs(Math.round(a)):0;return Zp.select(o)==="one"&&o===1?t:e}function ro(a,t,e){return`${Zt(a)} ${no(a,t,e)}`}function Lt(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const t=Math.abs(a),e=a<0?"-":"";return t>=1e9?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e9)}B`:t>=1e6?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e6)}M`:t>=1e3?`${e}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(t/1e3)}k`:Zt(a)}function kt(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const t=Math.abs(a),e=t>0&&t<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(t);return a<0?`-US$ ${o}`:`US$ ${o}`}function Mi(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a/1e3)} s`:`${Math.round(a)} ms`}function Qd(a){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";try{return new Date(t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return a.slice(0,16).replace("T"," ")}}const Xd=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function On(a){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim());return t?{year:Number(t[1]),month:Number(t[2]),day:Number(t[3])}:null}function qo(a,t){const e=On(a),o=On(t);if(!e||!o)return a&&t&&a===t?a:`${a} a ${t}`;const n=Xd[e.month-1]||String(e.month),r=Xd[o.month-1]||String(o.month);return e.year===o.year&&e.month===o.month&&e.day===o.day?`${e.day} de ${n}`:e.year===o.year&&e.month===o.month?`${e.day} a ${o.day} de ${r}`:e.year===o.year?`${e.day} de ${n} a ${o.day} de ${r}`:`${e.day} de ${n} de ${e.year} a ${o.day} de ${r} de ${o.year}`}function wt(a){var t,e,o,n;return!a||a.status!=="error"?null:Ta((t=a.error)==null?void 0:t.http_status,(e=a.error)==null?void 0:e.message)?Tt:(o=a.error)!=null&&o.http_status?`erro: ${a.error.http_status}`:`erro: ${((n=a.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function io(a){return a?a.status==="error"?"error":a.status==="stale"||a.source==="cache"?"stale":a.status==="live"||a.status==="empty"?"live":"error":"stale"}function Ai(a,t,e){return t>0?Number.isFinite(a)&&a>0?a:0:Number.isFinite(e)&&e>0?e:0}function Jd(a){if(!Array.isArray(a)||a.length===0)return[];const t=new Map;for(const e of a){const o=typeof e?.status_code=="number"&&Number.isFinite(e.status_code)?e.status_code:0;let n=t.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},t.set(o,n)),n.count+=1;const r=(e?.category||e?.error_type||e?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,e!=null&&e.created_at&&(!n.latest_at||e.created_at>n.latest_at)&&(n.latest_at=e.created_at),!n.sample_message&&e!=null&&e.message&&e.message.trim()&&(n.sample_message=e.message.trim())}return Array.from(t.values()).sort((e,o)=>o.count-e.count||o.status_code-e.status_code)}function Yd(a,t){if(!Array.isArray(a)||a.length===0)return[];const e=t&&typeof t=="object"?t:null;return a.map(o=>{var n;const r=e?e[String(o.id)]:void 0,i=typeof o.usage_1d=="number"&&Number.isFinite(o.usage_1d)?Number(o.usage_1d):null,s=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,d=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null,l=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:i,c=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:d!==null&&d>0?d:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:l,total_cost:c,quota:s,quota_used:d,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const s=o.today_cost??-1,d=n.today_cost??-1;return d!==s?d-s:o.name.localeCompare(n.name)})}function Zd(a){var t,e,o;if(!a)return[];const n=(t=a.snapshot.data)==null?void 0:t.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(e=a.trendFallback)==null?void 0:e.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function eu(a){var t;const e=(t=a?.snapshot.data)==null?void 0:t.models;return!Array.isArray(e)||e.length===0?[]:[...e].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function tu(a,t){if(!a)return"";if(t==="hour"){const o=a.match(/(\d{2}:\d{2})/);return o?o[1]:a.slice(-5)}const e=a.match(/(\d{4})-(\d{2})-(\d{2})/);return e?`${e[3]}/${e[2]}`:a}function au(a){return a>=500?"danger":a===429||a>=400?"warn":"info"}function em(a){const t=a.toLowerCase();return t==="active"?"ok":t==="inactive"||t==="disabled"?"warn":t==="revoked"||t==="expired"?"danger":"neutral"}function Ro(a,t){var e;const o=t.state==="live"?"ok":t.state==="stale"?"warn":"danger",n=t.label||(t.state==="live"?"Ao vivo":t.state==="stale"?t.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=Io(t.updatedAt),i=(e=t.hostUI)==null?void 0:e.RelativeTime,s=t.updatedAt&&typeof i=="function"&&r!==null?a.createElement(i,{timestamp:r}):t.updatedAt?`atualizado ${yn(t.updatedAt)}`:null;return a.createElement("span",{className:"ut-meta","data-state":t.state,title:t.source},a.createElement("span",{className:"ut-meta-status"},a.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),a.createElement("span",null,n)),s?a.createElement("span",{className:"nm-num"},s):null)}function Ti(a,t,e){return`usage_above_fold_v1:${a}:${t}:${e}`}function ka(a,t){return{status:"empty",data:t,fetched_at:null,source:"none",route:a}}function tm(a){let t=0,e=0,o=0,n=0,r=0,i=0,s=0,d=0,l=0;for(const c of a){const m=Number(c.cache_creation_tokens||0),p=Number(c.cache_read_tokens||0);t+=Number(c.requests||0),e+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=m,r+=p,i+=m+p,s+=Number(c.total_tokens||0),d+=Number(c.cost||0),l+=Number(c.actual_cost??c.cost??0)}return{total_requests:t,total_input_tokens:e,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:s,total_cost:d,total_actual_cost:l,average_duration_ms:0}}function $i(a,t,e){var o,n,r;const i=e?.now||new Date,s=oo(t,i,e?.timezone),d=e?.granularity||s.granularity,l=Es(a,{start_date:s.start_date,end_date:s.end_date,timezone:s.timezone}),c=Os(a,Ti(t,s.start_date,s.end_date));if(!l&&!(c!=null&&c.data))return null;const m=l?.points||[],p=l?.fetched_at||c?.fetched_at||i.toISOString(),u=((o=c?.data)==null?void 0:o.stats)??(m.length>0?tm(m):null),g=((n=c?.data)==null?void 0:n.previousStats)??null,y=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:t,granularity:d,range:s,stats:{status:u?"stale":"empty",data:u,fetched_at:p,source:"cache",route:"cache:shared"},previousStats:g?{status:"stale",data:g,fetched_at:p,source:"cache",route:"cache:shared"}:null,snapshot:{status:m.length>0||y.length>0?"stale":"empty",data:{generated_at:p,start_date:s.start_date,end_date:s.end_date,granularity:d,trend:m,models:y},fetched_at:p,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:ka("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:ka("lazy:api_keys_usage",{stats:{}}),errors:ka("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:ka("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function zi(a,t,e){var o;const n=e?.now||new Date,r=oo(t,n,e?.timezone),i=Ni(r),s=e?.granularity||r.granularity,d=e?.mcpClient||Et(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>n.getTime()}),l={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=Vt(n.getTime()),[m,p,u]=await Promise.all([d.getUsageStats({...l,todayDateKey:c}),d.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:e?.maxConcurrency??6,todayDateKey:c}),d.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),g=((o=p.data)==null?void 0:o.trend)||[],y=p.status==="error"?"error":p.status==="stale"?"stale":g.length>0?"live":"empty",v={status:y,data:y==="error"?null:{generated_at:p.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:s,trend:g,models:[]},fetched_at:p.fetched_at||m.fetched_at,source:p.source,route:"mcp:user_get_usage_stats(above_fold)",error:y==="error"?p.error:void 0};return(m.data||u.data)&&wr(e?.storage,Ti(t,r.start_date,r.end_date),{stats:m.data,previousStats:u.data},m.fetched_at||p.fetched_at||n.toISOString(),"mcp:above_fold"),{period:t,granularity:s,range:r,stats:m,previousStats:u,snapshot:v,trendFallback:null}}async function Ii(a,t,e){var o,n,r,i,s,d,l,c;const m=e?.now||new Date,p=e?.mcpClient||Et(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>m.getTime()}),u={start_date:t.start_date,end_date:t.end_date,timezone:t.timezone},[g,y]=await Promise.all([p.fetchPaginatedUsageLogs({...u,pageSize:100,maxPages:e?.maxLogPages??5}),p.listApiKeys({page:1,page_size:100})]),v=((o=g.data)==null?void 0:o.byModel)||[],f=Vt(m.getTime()),x={},C=((n=g.data)==null?void 0:n.byApiKey)||{},h=Array.isArray((r=y.data)==null?void 0:r.items)?y.data.items:[],N=E=>{if(!E)return!1;const U=Date.parse(E);return Number.isFinite(U)?Vt(U)===f:String(E).slice(0,10)===f},b=h.filter(E=>typeof E.usage_1d=="number"&&Number.isFinite(E.usage_1d)?!1:N(E.last_used_at)||!!C[E.id]).slice(0,12),w=new Map;b.length>0&&typeof p.getUsageStats=="function"&&await pn(b,4,async E=>{try{const U=await p.getUsageStats({api_key_id:E.id,start_date:f,end_date:f,timezone:t.timezone,todayDateKey:f});U.status!=="error"&&U.data&&typeof U.data.total_actual_cost=="number"&&Number.isFinite(U.data.total_actual_cost)&&w.set(E.id,U.data.total_actual_cost)}catch{}});const _=new Set;for(const E of h){_.add(E.id);const U=C[E.id],I=typeof E.usage_1d=="number"&&Number.isFinite(E.usage_1d)?Number(E.usage_1d):null,T=w.has(E.id)?w.get(E.id):null,F=U&&typeof U.today_actual_cost=="number"&&(U.today_requests>0||t.start_date===f)?U.today_actual_cost:null,k=N(E.last_used_at),j=I??T??F??(E.last_used_at&&!k?0:null),L=typeof E.quota_used=="number"&&Number.isFinite(E.quota_used)?E.quota_used:null,H=U&&Number.isFinite(U.actual_cost)?U.actual_cost:null;let M=null;L!==null&&L>0?M=Math.max(L,j??0):H!==null?M=Math.max(H,j??0):j!==null&&(M=j),(j!==null||M!==null)&&(x[String(E.id)]={api_key_id:E.id,today_actual_cost:j??null,total_actual_cost:M??null})}for(const[E,U]of Object.entries(C)){const I=Number(E);_.has(I)||(x[E]={api_key_id:I,today_actual_cost:U.today_requests>0||t.start_date===f?U.today_actual_cost:0,total_actual_cost:U.actual_cost})}const A={status:y.status==="error"?"error":Object.keys(x).length>0?g.status==="stale"?"stale":"live":"empty",data:y.status==="error"?null:{stats:x},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:user_list_usage",error:y.status==="error"?y.error:void 0},$={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:g.fetched_at||y.fetched_at,source:g.source,route:"mcp:unavailable"},S=g.status==="error"?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:g.status,data:{items:((i=g.data)==null?void 0:i.items)||[],total:((s=g.data)==null?void 0:s.total)||0,page:1,page_size:((d=g.data)==null?void 0:d.pageSize)||100,pages:((l=g.data)==null?void 0:l.pagesFetched)||1},fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error};return{models:v,apiKeys:y,apiKeysUsage:A,errors:$,logs:S,logsNotice:((c=g.data)==null?void 0:c.notice)??null,fetchedAt:g.fetched_at||y.fetched_at||m.toISOString()}}async function Fi(a,t,e){var o,n,r,i,s;const d=e?.now||new Date,l=oo(t,d,e?.timezone),c=Ni(l),m=e?.granularity||l.granularity,p={start_date:l.start_date,end_date:l.end_date,timezone:l.timezone},[u,g,y]=await Promise.all([a.getUsageStats(p),a.getDashboardSnapshotV2({...p,granularity:m,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),a.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let v=null;g.status!=="error"&&(!Array.isArray((o=g.data)==null?void 0:o.trend)||g.data.trend.length===0)&&(v=await a.getDashboardTrend({...p,granularity:m}));const f=(r=(n=g.data)==null?void 0:n.trend)!=null&&r.length?g.data.trend:(i=v?.data)==null?void 0:i.trend;return m==="day"&&Array.isArray(f)&&f.length>0&&kr(e?.storage,f,{timezone:l.timezone},g.fetched_at||v?.fetched_at||d.toISOString(),g.route),(u.data||y.data)&&wr(e?.storage,Ti(t,l.start_date,l.end_date),{stats:u.data,previousStats:y.data,models:((s=g.data)==null?void 0:s.models)||[]},u.fetched_at||g.fetched_at||d.toISOString(),"rest:above_fold"),{period:t,granularity:m,range:l,stats:u,previousStats:y,snapshot:g,trendFallback:v}}async function Ei(a,t){var e;const o={start_date:t.start_date,end_date:t.end_date,timezone:t.timezone},[n,r,i]=await Promise.all([a.listApiKeys({page:1,page_size:100}),a.listUsageErrors({...o,page:1,page_size:100}),a.listUsage({...o,page:1,page_size:100})]);let s;const d=Array.isArray((e=n.data)==null?void 0:e.items)?n.data.items.map(l=>l.id).filter(l=>typeof l=="number"&&Number.isFinite(l)):[];return d.length>0?s=await a.getApiKeysUsage(d):s={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:s,errors:r,logs:i,logsNotice:null,fetchedAt:s.fetched_at||i.fetched_at||r.fetched_at}}async function am(a,t,e){const o=oo(t,e?.now,e?.timezone),[n,r]=await Promise.all([Fi(a,t,e),Ei(a,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function om(a,t,e){var o;const n=e?.now||new Date,r=oo(t,n,e?.timezone),i=e?.mcpClient||Et(a,{getToken:e?.getToken||(()=>null),storage:e?.storage,now:()=>n.getTime()}),[s,d]=await Promise.all([zi(a,t,{granularity:e?.granularity,now:n,timezone:e?.timezone,mcpClient:i,storage:e?.storage,maxConcurrency:e?.maxConcurrency}),Ii(a,r,{now:n,mcpClient:i,storage:e?.storage,maxLogPages:e?.maxLogPages})]),l=((o=s.snapshot.data)==null?void 0:o.trend)||[],c=d.models,m=s.snapshot.status==="error"&&d.logs.status==="error"?"error":s.snapshot.status==="stale"||d.logs.status==="stale"?"stale":l.length>0||c.length>0?"live":"empty",p={status:m,data:m==="error"?null:{generated_at:s.snapshot.fetched_at||d.fetchedAt||n.toISOString(),start_date:s.range.start_date,end_date:s.range.end_date,granularity:s.granularity,trend:l,models:c},fetched_at:s.snapshot.fetched_at||d.fetchedAt||s.stats.fetched_at,source:s.snapshot.source!=="none"?s.snapshot.source:d.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:m==="error"?s.snapshot.error||d.logs.error:void 0};return{period:s.period,granularity:s.granularity,range:s.range,stats:s.stats,previousStats:s.previousStats,snapshot:p,trendFallback:null,apiKeys:d.apiKeys,apiKeysUsage:d.apiKeysUsage,errors:d.errors,logs:d.logs,logsNotice:d.logsNotice,belowFoldLoaded:!0}}function ou(a){const t=a?.react,e=fi(t),o=ad(t);return function(n){var r,i,s,d,l,c,m,p,u,g,y,v,f,x;const{token:C,loadToken:h,hostUI:N=null,apiClient:b,mcpClient:w,storage:_,now:A}=n,$=A||(()=>new Date),[S,E]=t.useState("7d"),[U,I]=t.useState(null),[T,F]=t.useState(()=>[...ao]),[k,j]=t.useState(()=>$i(_,"7d",{now:$()})),[L,H]=t.useState(!1),[M,D]=t.useState(!1),[V,ae]=t.useState(()=>typeof IntersectionObserver>"u"),P=t.useRef(null),B=t.useRef(0),re=U||(S==="today"?"hour":"day"),ge=t.useCallback(async()=>C&&C.trim()?C.trim():h?h():null,[C,h]),ce=t.useRef(null);ce.current?b&&ce.current!==b&&(ce.current=b):ce.current=b||Gt(a,{getToken:ge,storage:_}),t.useEffect(()=>{if(V)return;if(typeof IntersectionObserver>"u"){ae(!0);return}const J=P.current;if(!J)return;const Ee=new IntersectionObserver(Ue=>{Ue.some(qe=>qe.isIntersecting)&&(ae(!0),Ee.disconnect())},{rootMargin:"120px 0px"});return Ee.observe(J),()=>Ee.disconnect()},[V]);const q=t.useCallback(async(J,Ee)=>{D(!0);try{let Ue;if(!b&&(w||Ft(await ge()))){const qe=w?null:await ge();Ue=await Ii(a,J,{now:$(),getToken:()=>qe,mcpClient:w,storage:_})}else if(ce.current)Ue=await Ei(ce.current,J);else return;if(B.current!==Ee)return;j(qe=>{var z;if(!qe)return qe;const te=((z=qe.snapshot.data)==null?void 0:z.models)||[],Z=Ue.models.length>0?Ue.models:te,xe=qe.snapshot.data?{...qe.snapshot.data,models:Z}:Z.length>0?{generated_at:Ue.fetchedAt||$().toISOString(),start_date:qe.range.start_date,end_date:qe.range.end_date,granularity:qe.granularity,trend:[],models:Z}:null;return{...qe,snapshot:{...qe.snapshot,data:xe},apiKeys:Ue.apiKeys,apiKeysUsage:Ue.apiKeysUsage,errors:Ue.errors,logs:Ue.logs,logsNotice:Ue.logsNotice,belowFoldLoaded:!0}})}finally{B.current===Ee&&D(!1)}},[b,w,ge,_]),ee=t.useCallback(async(J,Ee)=>{const Ue=++B.current,qe=$(),z=$i(_,J,{granularity:Ee,now:qe});z&&j(z),H(!0);try{let te;if(!b&&(w||Ft(await ge()))){const Z=w?null:await ge();te=await zi(a,J,{granularity:Ee,now:qe,getToken:()=>Z,mcpClient:w,storage:_})}else if(ce.current)te=await Fi(ce.current,J,{granularity:Ee,now:qe,storage:_});else return;if(B.current!==Ue)return;j(Z=>({period:te.period,granularity:te.granularity,range:te.range,stats:te.stats,previousStats:te.previousStats,snapshot:te.snapshot,trendFallback:te.trendFallback,apiKeys:Z!=null&&Z.belowFoldLoaded&&Z.period===te.period?Z.apiKeys:ka("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:Z!=null&&Z.belowFoldLoaded&&Z.period===te.period?Z.apiKeysUsage:ka("lazy:api_keys_usage",{stats:{}}),errors:Z!=null&&Z.belowFoldLoaded&&Z.period===te.period?Z.errors:ka("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:Z!=null&&Z.belowFoldLoaded&&Z.period===te.period?Z.logs:ka("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:Z!=null&&Z.belowFoldLoaded&&Z.period===te.period?Z.logsNotice:null,belowFoldLoaded:!1})),V&&q(te.range,Ue)}finally{B.current===Ue&&H(!1)}},[b,w,ge,_,V,q]);t.useEffect(()=>{ee(S,re)},[S,re,ee]),t.useEffect(()=>{!V||!k||k.belowFoldLoaded||M||q(k.range,B.current)},[V,k?.range.start_date,k?.range.end_date,k?.belowFoldLoaded,M,q]);const oe=J=>{E(J==="today"||J==="30d"?J:"7d"),I(null)},K=k?.stats||null,le=((r=k?.previousStats)==null?void 0:r.data)||null,X=k?.snapshot||null,ne=K?.data||null,me=Zd(k),de=eu(k),he=Yd((i=k?.apiKeys.data)==null?void 0:i.items,(s=k?.apiKeysUsage.data)==null?void 0:s.stats),Fe=Jd((d=k?.errors.data)==null?void 0:d.items),Oe=t.useMemo(()=>{var J;return bo(((J=k?.logs.data)==null?void 0:J.items)||[])},[(l=k?.logs.data)==null?void 0:l.items]),De=wt(K)||wt(X),G=De?"error":io(K||X),fe=K?.fetched_at||X?.fetched_at||null,Te=Vt($().getTime()),Ze=N!=null&&N.Tabs?t.createElement(N.Tabs,{items:Si.map(J=>({id:J.id,label:J.label})),value:S,onChange:oe,variant:"segmented"}):t.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...Si.map(J=>t.createElement("button",{key:J.id,type:"button",role:"tab","aria-selected":S===J.id,className:"nm-seg-btn","data-active":S===J.id?"true":"false",onClick:()=>oe(J.id)},J.label))),Le=t.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h3",{className:"nm-shell-title"},"Uso"),De?t.createElement("span",{className:"nm-pill","data-tone":"danger"},De):null),Ro(t,{source:"Sub2API",updatedAt:fe,state:G,label:De||void 0,revalidating:L&&G==="stale",hostUI:N})),t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},Ze,t.createElement("button",{type:"button",className:"nm-btn",disabled:L,onClick:()=>void ee(S,re)},L?"Atualizando\u2026":"Atualizar"))),O=ne&&typeof ne.total_cache_tokens=="number"?ne.total_cache_tokens:ne&&(typeof ne.total_cache_creation_tokens=="number"||typeof ne.total_cache_read_tokens=="number")?(ne.total_cache_creation_tokens||0)+(ne.total_cache_read_tokens||0):null,ve=L&&!k?ba(t,{count:4,height:76}):t.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},t.createElement("div",{className:"ut-summary-hero"},t.createElement("div",null,t.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),t.createElement("div",{className:"ut-summary-cost"},kt(ne?.total_actual_cost)),t.createElement("div",{className:"ut-summary-sub"},ne&&typeof ne.total_cost=="number"?`Pre\xE7o de tabela: ${kt(ne.total_cost)} (total real do servidor)`:k?`Janela ${qo(k.range.start_date,k.range.end_date)} (total real do servidor)`:"Sem leitura no per\xEDodo")),k?t.createElement("span",{className:"ut-strip-sub"},k.period==="7d"&&k.range.end_date===Te?`${qo(k.range.start_date,k.range.end_date)} (6 dias completos + hoje parcial)`:k.period==="today"?`${qo(k.range.start_date,k.range.end_date)} (hoje, parcial)`:qo(k.range.start_date,k.range.end_date)):null),t.createElement("div",{className:"ut-summary-strip"},t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),t.createElement("span",{className:"ut-strip-val"},Zt(ne?.total_requests)),t.createElement("span",{className:"ut-strip-sub"},K?.status==="stale"?"Cache local":"Chamadas contabilizadas")),t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Tokens"),t.createElement("span",{className:"ut-strip-val"},Lt(ne?.total_tokens)),t.createElement("span",{className:"ut-strip-sub"},ne?`Entrada ${Lt(ne.total_input_tokens)}, sa\xEDda ${Lt(ne.total_output_tokens)}, cache ${Lt(O)}`:"Entrada, sa\xEDda e cache")),t.createElement("div",{className:"ut-strip-cell"},t.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),t.createElement("span",{className:"ut-strip-val"},Mi(ne?.average_duration_ms)),t.createElement("span",{className:"ut-strip-sub"},K?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),be=wt(X)||wt(k?.trendFallback),ke=T.length===ao.length,Ge=T.length===1,we=T[0]||"actual_cost",Pe=ne&&typeof ne.total_actual_cost=="number"?ne.total_actual_cost:me.reduce((J,Ee)=>J+Number(Ee.actual_cost||0),0),Ve=ne&&typeof ne.total_requests=="number"?ne.total_requests:me.reduce((J,Ee)=>J+Number(Ee.requests||0),0),He=ne&&typeof ne.total_tokens=="number"?ne.total_tokens:me.reduce((J,Ee)=>J+Number(Ee.total_tokens||0),0),Q=En(Pe,le?.total_actual_cost,!0),W=En(Ve,le?.total_requests,!1),ue=En(He,le?.total_tokens,!1),Se={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:kt(Pe),deltaLabel:Q.label,deltaTone:Q.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:kt},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Zt(Ve),deltaLabel:W.label,deltaTone:W.tone,tone:"info",formatValue:Zt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:Lt(He),deltaLabel:ue.label,deltaTone:ue.tone,tone:"ok",formatValue:Lt}},ye=T.map(J=>Se[J]),$e=me.map(J=>{const Ee=tu(J.date,re),Ue=re==="day"&&String(J.date||"").slice(0,10)===Te;return{id:J.date,label:Ee,tooltipTitle:Ue?`${Ee} (hoje, parcial)`:Ee,isPartialToday:Ue,values:{actual_cost:Number(J.actual_cost||0),requests:Number(J.requests||0),total_tokens:Number(J.total_tokens||0)},formattedValues:{actual_cost:kt(J.actual_cost),requests:Zt(J.requests),total_tokens:Lt(J.total_tokens)}}}),Ye=J=>we==="requests"?Zt(J):we==="total_tokens"?Lt(J):kt(J),dt=me.map(J=>{const Ee=tu(J.date,re),Ue=re==="day"&&String(J.date||"").slice(0,10)===Te,qe=we==="requests"?J.requests:we==="total_tokens"?J.total_tokens:J.actual_cost;return{id:J.date,label:Ee,value:qe,isPartialToday:Ue,tooltipTitle:Ue?`${Ee} (hoje, parcial)`:Ee,tooltipValue:Ye(qe),tooltipSub:`${Lt(J.total_tokens)} ${no(J.total_tokens,"token","tokens")}, ${ro(J.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Qe=t.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":Ge?"single":"multiples","data-selected-metrics":T.join(",")},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),t.createElement("span",{className:"nm-pill"},re==="hour"?"por hora":"por dia"),be?t.createElement("span",{className:"nm-pill","data-tone":"danger"},be):null),t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},t.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},t.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":ke?"true":"false","aria-pressed":ke,onClick:()=>F(J=>Ci(J,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(J=>{const Ee=!ke&&T.includes(J.id);return t.createElement("button",{key:J.id,type:"button",className:"nm-seg-btn","data-metric-chip":J.id,"data-active":Ee?"true":"false","aria-pressed":Ee,title:`Mostrar s\xF3 ${J.label} (\u2318 ou Ctrl+clique para combinar)`,onClick:Ue=>F(qe=>Ci(qe,J.id,{multi:!!(Ue!=null&&Ue.metaKey||Ue!=null&&Ue.ctrlKey)}))},J.label)})),t.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(J=>t.createElement("button",{key:J.id,type:"button",className:"nm-seg-btn","data-granularity-btn":J.id,"data-active":re===J.id?"true":"false",onClick:()=>I(J.id)},J.label))))),be?Ot(t,{title:`Falha ao carregar tend\xEAncia (${be})`,description:((c=X?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:N}):L&&me.length===0?ba(t,{count:3,height:68}):me.length>0?Ge?t.createElement(e,{points:dt,width:680,height:160,tone:we==="actual_cost"?"accent":we==="requests"?"info":"ok",accentColor:we==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",fixedReadout:!0,readoutMetricId:we,readoutMetricLabel:Se[we].label,ariaLabel:`Gr\xE1fico de tend\xEAncia de ${Se[we].label}`}):t.createElement(o,{series:ye,points:$e,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Ot(t,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:N})),Je=!V||M&&!(k!=null&&k.belowFoldLoaded),ze=de.slice(0,12),Bt=ze.reduce((J,Ee)=>Math.max(J,Number(Ee.actual_cost||0)),0),jt=((m=k?.logs.data)==null?void 0:m.total)??0,Sa=((u=(p=k?.logs.data)==null?void 0:p.items)==null?void 0:u.length)??0,Dt=k!=null&&k.logsNotice?jt>Sa?`${k.logsNotice} de ${Zt(jt)}`:k.logsNotice:null,ia=ze.reduce((J,Ee)=>J+Number(Ee.actual_cost||0),0),sa=t.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),Dt?t.createElement("span",{className:"nm-pill"},Dt):null),Ro(t,{source:k!=null&&k.logsNotice?"mcp:user_list_usage":"snapshot-v2",updatedAt:k?.logs.fetched_at||X?.fetched_at||null,state:io(k!=null&&k.logsNotice?k?.logs:X),label:wt(X)||void 0,hostUI:N})),Dt&&ze.length>0?t.createElement("div",{className:"ut-strip-sub",style:{marginBottom:"8px"}},`Subtotal na amostra: ${kt(ia)} (n\xE3o inclui requisi\xE7\xF5es mais antigas fora da amostra)`):null,Je&&de.length===0?ba(t,{count:4,height:32}):wt(X)?Ot(t,{title:`Ranking indispon\xEDvel (${wt(X)})`,description:(g=X?.error)==null?void 0:g.message,hostUI:N}):de.length===0?Ot(t,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:N}):Cn(t,{items:ze.map(J=>({id:J.model,label:J.model,leading:st(t,{model:J.model,size:16,hostUI:N}),value:Ai(J.actual_cost,Bt,J.requests),valueLabel:`${kt(J.actual_cost)} (${ro(J.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Lt(J.total_tokens)} ${no(J.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:Bt>0?"Ranking de modelos por custo cobrado":"Ranking de modelos por requisi\xE7\xF5es"})),ut=wt(k?.apiKeys)||wt(k?.apiKeysUsage),nt=t.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},t.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Chaves de API"),ut?t.createElement("span",{className:"nm-pill","data-tone":"danger"},ut):null),Ro(t,{source:"api-keys-usage",updatedAt:k?.apiKeysUsage.fetched_at||k?.apiKeys.fetched_at||null,state:ut?"error":io(k?.apiKeys),label:ut||void 0,hostUI:N})),Je&&he.length===0?t.createElement("div",{style:{padding:"0 16px 16px"}},ba(t,{count:3,height:34})):wt(k?.apiKeys)?t.createElement("div",{style:{padding:"0 16px 16px"}},Ot(t,{title:`Chaves indispon\xEDveis (${wt(k?.apiKeys)})`,description:(y=k?.apiKeys.error)==null?void 0:y.message,hostUI:N})):he.length===0?t.createElement("div",{style:{padding:"0 16px 16px"}},Ot(t,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:N})):t.createElement("div",{style:{width:"100%",overflowX:"auto"}},t.createElement("table",{className:"nm-table"},t.createElement("thead",null,t.createElement("tr",null,t.createElement("th",null,"Chave"),t.createElement("th",null,"Status"),t.createElement("th",null,"Hoje"),t.createElement("th",null,"Acumulado"),t.createElement("th",null,"Cota"),t.createElement("th",null,"\xDAltimo uso"))),t.createElement("tbody",null,...he.map(J=>{const Ee=J.quota!==null&&J.quota>0?`${kt(J.quota_used)} / ${kt(J.quota)}`:J.quota===0?"ilimitada":"\u2014";return t.createElement("tr",{key:J.id},t.createElement("td",null,t.createElement("div",{style:{fontWeight:600}},J.name),J.group_name?t.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},J.group_name):null),t.createElement("td",null,t.createElement("span",{className:"nm-pill","data-tone":em(J.status)},J.status)),t.createElement("td",{className:"nm-num"},kt(J.today_cost)),t.createElement("td",{className:"nm-num"},kt(J.total_cost)),t.createElement("td",{className:"nm-num"},Ee),t.createElement("td",{className:"nm-num"},Qd(J.last_used_at)))}))))),_t=wt(k?.errors),la=t.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),_t?t.createElement("span",{className:"nm-pill","data-tone":"danger"},_t):null),Ro(t,{source:"/usage/errors",updatedAt:k?.errors.fetched_at||null,state:io(k?.errors),label:_t||void 0,hostUI:N})),Je&&Fe.length===0?ba(t,{count:3,height:32}):_t?Ot(t,{title:`Falha ao consultar erros (${_t})`,description:((v=k?.errors.error)==null?void 0:v.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(f=k?.errors.error)==null?void 0:f.message,hostUI:N}):Fe.length===0?Ot(t,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:N}):t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...Fe.map(J=>{const Ee=Object.entries(J.categories).sort((Ue,qe)=>qe[1]-Ue[1]).map(([Ue,qe])=>`${Ue} (${qe})`).join(", ");return t.createElement("div",{key:J.status_code,className:"nm-list-row",style:{padding:"8px 0"}},t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("span",{className:"nm-pill","data-tone":au(J.status_code)},`HTTP ${J.status_code}`),t.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},Ee)),J.sample_message?t.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},J.sample_message):null),Za(t,{kind:"custom",label:no(J.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Zt(J.count),tone:au(J.status_code)}))}))),bt=wt(k?.logs),Ca=Oe.totals.attributed_requests>0,da=Oe.agents.reduce((J,Ee)=>Math.max(J,Number(Ee.actual_cost||0)),0),Na=t.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},t.createElement("div",{className:"ut-section-head"},t.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t.createElement("h4",{className:"ut-section-title"},"Por agente"),t.createElement("span",{className:"nm-pill nm-mono"},`${Ba}<slug>`),Dt?t.createElement("span",{className:"nm-pill"},Dt):null,bt?t.createElement("span",{className:"nm-pill","data-tone":"danger"},bt):null),Ro(t,{source:"/usage",updatedAt:k?.logs.fetched_at||null,state:io(k?.logs),label:bt||void 0,hostUI:N})),Je&&!Ca?ba(t,{count:3,height:32}):bt?Ot(t,{title:`Logs de uso indispon\xEDveis (${bt})`,description:(x=k?.logs.error)==null?void 0:x.message,hostUI:N}):Ca?t.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},Oe.totals.unattributed_requests>0?t.createElement("div",{className:"ut-strip-sub"},`${ro(Oe.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} sem session_id (chamadas diretas ao gateway fora do Roteador Local).`):null,Cn(t,{items:Oe.agents.map(J=>{const Ee=J.agent!==ma;return{id:J.agent,label:J.agent,value:Ai(J.actual_cost,da,J.requests),valueLabel:`${kt(J.actual_cost)} (${ro(J.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Lt(J.tokens.total)} ${no(J.tokens.total,"token","tokens")}, p50 ${Mi(J.duration_ms.p50)}`,tone:Ee?"accent":"info"}}),ariaLabel:da>0?"Consumo agrupado por agente":"Requisi\xE7\xF5es agrupadas por agente"})):Ot(t,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:Oe.totals.unattributed_requests>0?`${ro(Oe.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${Oe.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${Ba}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${Ba}<slug>" neste per\xEDodo.`,hostUI:N}));return t.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":S},t.createElement("style",{"data-usage-tab-css":"true"},Yp),Le,ve,Qe,t.createElement("div",{ref:P,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":V?"true":"false","data-below-fold-loaded":k!=null&&k.belowFoldLoaded?"true":"false"},t.createElement("div",{className:"ut-grid2"},sa,la),nt,Na))}}const Bo=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),Oi=`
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
  --nm-ok: var(--green-11, ${Bo.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${Bo.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${Bo.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${Bo.info});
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
`,nu="1.1",Ln="nexusmind_router",Li=`${sr.replace(/\/+$/,"")}/v1`,nm=new Set(["chat","image","video","audio","embedding","classifier"]),rm=["minimal","low","medium","high"],im=["xhigh","max"],ru=new Set(["off","minimal","low","medium","high","xhigh","max"]),sm=/(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)/i,lm=/(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)/i,dm=/(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)/i,um=/(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)/i,cm=/(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)/i,iu=Object.freeze([{id:"tier/vip-iris",tier:"vip-iris",controlPlaneGroup:"group/vip-iris",contextWindow:131072,maxTokens:8192},{id:"tier/diretoria",tier:"diretoria",controlPlaneGroup:"group/vip-leadership",contextWindow:2e5,maxTokens:8192},{id:"tier/frontier",tier:"frontier",controlPlaneGroup:"group/frontier",contextWindow:1048576,maxTokens:65536},{id:"tier/reasoning",tier:"reasoning",controlPlaneGroup:"group/reasoning",contextWindow:1048576,maxTokens:65536},{id:"tier/code",tier:"code",controlPlaneGroup:"group/code",contextWindow:1048576,maxTokens:65536},{id:"tier/fast",tier:"fast",controlPlaneGroup:"group/fast",contextWindow:1048576,maxTokens:65536}]);function su(a){const t=typeof a=="string"?{id:a}:a;if(typeof t?.type=="string"){const o=t.type.trim().toLowerCase();if(nm.has(o))return o}const e=String(t?.id||"").trim().toLowerCase();return e?sm.test(e)?"video":lm.test(e)?"image":dm.test(e)?"audio":um.test(e)?"embedding":cm.test(e)?"classifier":"chat":"chat"}function Dn(a){return a?!a.type||a.type==="chat":!1}function Di(a,t){const e=String(a||t||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^nexusmind[\s_-]*/i,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").toUpperCase();if(!e)return["NEXUSMIND_API_KEY"];const o=`NEXUSMIND_${e}_API_KEY`;return o==="NEXUSMIND_API_KEY"?[o]:[o,"NEXUSMIND_API_KEY"]}function lu(a,t,e=ft){const o=String(t||"").trim().toLowerCase();let n=String(e||ft).replace(/\/+$/,"");if(n.endsWith("/v1")&&(n=n.slice(0,-3)),o===Ln)return{api:"openai-completions",baseUrl:Li};if(o==="nexusmind_responses"||String(a||"").trim().toLowerCase()==="responses")return{api:"openai-responses",baseUrl:`${n}/v1`};const r=qt(a,o);return r==="gemini"?{api:"google-generative-ai",baseUrl:`${n}/v1beta`}:r==="antigravity"?{api:"google-generative-ai",baseUrl:`${n}/antigravity/v1beta`}:r==="anthropic"?{api:"anthropic-messages",baseUrl:n}:r==="openai"?{api:"openai-responses",baseUrl:`${n}/v1`}:r==="grok"?{api:"openai-completions",baseUrl:`${n}/v1`}:{api:"openai-completions",baseUrl:`${n}/v1`}}function du(a,t,e,o=ft){if(qt(t,e)!=="antigravity")return null;let n=String(o||ft).replace(/\/+$/,"");return n.endsWith("/v1")&&(n=n.slice(0,-3)),String(a||"").trim().toLowerCase().includes("claude")?{api:"anthropic-messages",baseUrl:`${n}/antigravity`}:null}function uu(a){if(a.thinkingLevelMap&&typeof a.thinkingLevelMap=="object"&&!Array.isArray(a.thinkingLevelMap)){const n={};for(const[r,i]of Object.entries(a.thinkingLevelMap)){const s=String(r||"").trim().toLowerCase();ru.has(s)&&(i===null||typeof i=="string")&&(n[s]=i)}return Object.keys(n).length>0?n:void 0}const t=Array.isArray(a.reasoningEfforts)?a.reasoningEfforts:Array.isArray(a.thinkingLevels)?a.thinkingLevels:null;if(!t||t.length===0)return;const e=new Set(t.map(n=>String(n||"").trim().toLowerCase()).filter(n=>ru.has(n)));if(e.size===0)return;const o={};for(const n of rm)o[n]=e.has(n)?n:null;for(const n of im)e.has(n)&&(o[n]=n);return Object.keys(o).length>0?o:void 0}function cu(a){return Number(a.toFixed(6))}function Pn(a,t){if(typeof a!="number"||!Number.isFinite(a)||a<0)return;const e=typeof t=="number"&&Number.isFinite(t)&&t>0?t:1,o=a>0&&a<.01?a*1e6:a;return cu(o*e)}function pu(a,t){const e=qt(a,t),o=_r[e];return o?{ctx:o.defaultCtx,out:o.defaultOut}:{ctx:131072,out:8192}}function mu(a,t){const e=typeof a=="string"?{id:a}:a,o=String(e?.id||"").trim();if(!o)return null;const n=String(e.display_name||e.name||o).trim()||o,r=su(e),i={id:o,name:n,type:r};if(e.api&&e.baseUrl)i.api=e.api,i.baseUrl=e.baseUrl;else if(t!=null&&t.platform||t!=null&&t.providerId){const p=du(o,t.platform,t.providerId,t.gatewayOrigin);p&&(i.api=p.api,i.baseUrl=p.baseUrl)}const s=typeof e.contextWindow=="number"?e.contextWindow:e.context_window,d=typeof e.maxTokens=="number"?e.maxTokens:e.max_tokens,l=t?.ensureChatLimits!==!1;if(typeof s=="number"&&Number.isFinite(s)&&s>0)i.contextWindow=Math.floor(s);else if(r==="chat"&&l){const p=pu(t?.platform,t?.providerId),u=typeof t?.defaultCtx=="number"&&t.defaultCtx>0?t.defaultCtx:p.ctx;i.contextWindow=Math.floor(u)}if(typeof d=="number"&&Number.isFinite(d)&&d>0)i.maxTokens=Math.floor(d);else if(r==="chat"&&l){const p=pu(t?.platform,t?.providerId),u=typeof t?.defaultOut=="number"&&t.defaultOut>0?t.defaultOut:p.out;i.maxTokens=Math.floor(u)}typeof e.reasoning=="boolean"?i.reasoning=e.reasoning:typeof e.supportsReasoningEffort=="boolean"&&(i.reasoning=e.supportsReasoningEffort);const c=uu(e);if(c&&(i.thinkingLevelMap=c,i.reasoning===void 0&&(i.reasoning=!0)),Array.isArray(e.input)){const p=e.input.filter(u=>u==="text"||u==="image");p.length>0&&(i.input=Array.from(new Set(p)))}if(e.cost&&typeof e.cost=="object"){const p={};for(const u of["input","output","cacheRead","cacheWrite"]){const g=e.cost[u];typeof g=="number"&&Number.isFinite(g)&&g>=0&&(p[u]=cu(g))}Object.keys(p).length>0&&(i.cost=p)}else if(t!=null&&t.pricing&&typeof t.pricing=="object"){const p=t.pricing,u=t?.rateMultiplier??1,g={},y=Pn(p.input_price,u),v=Pn(p.output_price,u),f=Pn(p.cache_read_price,u),x=Pn(p.cache_write_price,u);y!==void 0&&(g.input=y),v!==void 0&&(g.output=v),f!==void 0&&(g.cacheRead=f),x!==void 0&&(g.cacheWrite=x),Object.keys(g).length>0&&(i.cost=g),typeof p.image_input_price=="number"&&Number.isFinite(p.image_input_price)&&!i.input&&(i.input=["text","image"])}const m=t?.tier||e.tier;return m&&String(m).trim()&&(i.tier=String(m).trim()),i}function gu(a,t){const e=t&&typeof t.manualTierLadders=="object"&&t.manualTierLadders?t.manualTierLadders:{},o=a&&typeof a.tierFallbackGroups=="object"&&a.tierFallbackGroups?a.tierFallbackGroups:{};return iu.map(n=>{const r=Array.isArray(e[n.controlPlaneGroup])?e[n.controlPlaneGroup]:null,i=Array.isArray(o[n.controlPlaneGroup])?o[n.controlPlaneGroup]:null,s=(r&&r.length>0?r:i||[]).find(d=>d&&typeof d.model=="string"&&d.model.trim());return{id:n.id,tier:n.tier,controlPlaneGroup:n.controlPlaneGroup,underlyingModel:s?String(s.model).trim():null,underlyingProvider:s&&s.provider?String(s.provider).trim():null,contextWindow:n.contextWindow,maxTokens:n.maxTokens}})}function fu(a,t=Li){return{id:Ln,name:"NexusMind Local Router",api:"openai-completions",baseUrl:t,authEnvVars:["NEXUSMIND_ROUTER_API_KEY","NEXUSMIND_API_KEY"],models:a.map(e=>({id:e.id,name:e.underlyingModel?`${e.id} (${e.underlyingModel})`:e.id,type:"chat",contextWindow:e.contextWindow,maxTokens:e.maxTokens,tier:e.tier}))}}function vu(a){const t=[];for(const e of a.groups)!e.providerId||e.models.length===0||!e.models.some(o=>Dn(o))||t.push({id:e.providerId,name:e.displayName||e.groupName||e.providerId,api:e.api,baseUrl:e.baseUrl,authEnvVars:Array.isArray(e.authEnvVars)&&e.authEnvVars.length>0?[...e.authEnvVars]:Di(e.groupName,e.providerId),models:e.models.map(o=>({...o}))});return a.includeRouter&&Array.isArray(a.tiers)&&a.tiers.length>0&&t.push(fu(a.tiers,a.routerBaseUrl)),{version:nu,generatedAt:a.generatedAt||new Date().toISOString(),source:`nexusmind-buzz-plugin@${a.sourceVersion||"dev"}`,providers:t}}function pm(a,t={}){const e={};for(const o of a.providers||[]){if(!(o!=null&&o.id)||!Array.isArray(o.models)||o.models.length===0)continue;const n=o.models.filter(l=>Dn(l));if(n.length===0)continue;const r=t[o.id]||{},i=r.engine==="anthropic"||o.api==="anthropic-messages"?"anthropic":"openai",s=r.api_key_env||(o.id===Ln?"OPENAI_API_KEY":i==="anthropic"?"ANTHROPIC_API_KEY":"OPENAI_API_KEY"),d=r.base_url||(o.api==="google-generative-ai"?lt:o.baseUrl);e[o.id]={name:o.id,engine:i,display_name:r.display_name||o.name||o.id,description:r.description||`Provedor ${o.name||o.id} via NexusMind`,base_url:d,api_key_env:s,models:n.map(l=>{const c={name:l.id};return typeof l.contextWindow=="number"&&l.contextWindow>0&&(c.context_limit=l.contextWindow),typeof l.maxTokens=="number"&&l.maxTokens>0&&(c.max_tokens=l.maxTokens),c})}}return e}async function Pi(a,t){const e=(t.now?t.now():new Date).toISOString(),o=String(t.gatewayOrigin||ft).replace(/\/+$/,""),n=`${String(t.gatewayOpenAiBaseUrl||`${o}/v1`).replace(/\/+$/,"")}/models`,r=t.localKeys||{},i=t.pricingByModel||{},s=new Set((t.disabledModels||[]).map(v=>String(v||"").trim())),d=t.timeoutMs??14e3,l=[],c={},m=new Map,p=await Promise.all((t.groups||[]).map(async v=>{var f;const{api:x,baseUrl:C}=lu(v.platformKey,v.id,o),h=Di(v.groupName,v.id),N=(oa(v.defaultKey)?v.defaultKey.trim():"")||(oa(r[v.id])?r[v.id].trim():"");if(!N){const b=!!v.hasActiveKey,w=b?{code:"missing_local_secret",providerId:v.id,groupName:v.groupName,message:`chave ${v.groupName} sem segredo neste computador`}:{code:"missing_group_key",providerId:v.id,groupName:v.groupName,message:`grupo ${v.groupName} sem chave`};return l.push(w),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:b?"missing_secret":"missing_key",warning:w,error:null,models:[],rawModelIds:[]}}if(typeof((f=a?.host)==null?void 0:f.request)!="function"){const b={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`host.request indispon\xEDvel ao consultar ${v.groupName}`};return l.push(b),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:b,error:b.message,models:[],rawModelIds:[]}}try{const b=await a.host.request({url:n,method:"GET",headers:{Authorization:`Bearer ${N}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindCatalog"},timeoutMs:d});if(b.status<200||b.status>=300){const E={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`falha HTTP ${b.status} ao consultar modelos de ${v.groupName}`};return l.push(E),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:E,error:E.message,models:[],rawModelIds:[]}}const w=b.body?JSON.parse(b.body):{},_=Array.isArray(w?.data)?w.data:[],A=new Set,$=[],S=[];for(const E of _){const U=String(E?.id||"").trim();if(!U||A.has(U)||(A.add(U),S.push(U),s.has(U)))continue;const I=i[U]||i[U.toLowerCase()]||null,T=mu(E,{pricing:I,rateMultiplier:v.rateMultiplier,platform:v.platformKey,providerId:v.id,gatewayOrigin:o,defaultCtx:v.defaultCtx,defaultOut:v.defaultOut});T&&$.push(T);const F=m.get(U);F?F.groups.includes(v.id)||F.groups.push(v.id):m.set(U,{...E,id:U,type:T?.type||"chat",groups:[v.id],primaryGroup:v.id})}return c[v.id]=$.filter(E=>Dn(E)).map(E=>E.id),{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"ok",warning:null,error:null,models:$,rawModelIds:S}}catch(b){const w=b!=null&&b.message?String(b.message):"erro de rede",_={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`erro ao consultar ${v.groupName}: ${w}`};return l.push(_),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:x,baseUrl:C,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:_,error:w,models:[],rawModelIds:[]}}})),u=gu(t.controlPlane,t.routingPolicy),g=vu({groups:p,tiers:u,includeRouter:t.includeRouter!==!1,sourceVersion:t.sourceVersion,generatedAt:e}),y=Array.from(m.values()).sort((v,f)=>String(v.id||"").localeCompare(String(f.id||"")));return{generatedAt:e,groups:p,catalog:g,warnings:l,modelsByProvider:c,flatModels:y,tiers:u}}const Ui=null;function hu(a){var t;const e=a.limit!==void 0?a.limit:Ui,o=typeof e=="number"&&e>0?Math.max(1,e):null,n=a.usageByModel||{},r=a.liveProbes||{},i=Ea(),s=a.groups&&Object.keys(a.groups).length>0?a.groups:It(),d={};for(const[u,g]of Object.entries(r))(g?.status==="ok"||g?.status==="error")&&(d[u]={status:g.status,latency:g.latency,errorMsg:g.errorMsg});const l=ya({catalogModels:a.catalogModels||[],groups:s,usageByModel:n,usageSampleSize:a.usageSampleSize||0,liveProbes:d,tier:"geral",avoidFree:!i.forceFree,policy:i}),c=new Map,m=new Map;for(const u of l.models||[])u!=null&&u.model&&(c.set(u.model,typeof u.score=="number"?u.score:0),m.set(u.model,typeof u.calls=="number"?u.calls:0));const p={};for(const[u,g]of Object.entries(a.groupModelsMap)){const y=Array.from(new Set((g||[]).filter(Boolean))),v=(t=s[u])==null?void 0:t.defaultModel,f=y.map(x=>{var C;const h=x.toLowerCase(),N=d[x],b=m.get(x)??Number(((C=n[x])==null?void 0:C.calls)||0),w=Zo(x,"tier2_balanced"),_=c.get(x)??w.capability+w.tierMatch,A=h.includes(":free")||h.includes("-free")||h.endsWith("free");let $=_;return v&&x===v&&($+=80),N?.status==="ok"?$+=200:N?.status==="error"&&($-=150),b>0&&($+=Math.min(60,Math.log10(b+1)*20)),A&&!i.forceFree&&($-=40),{mid:x,priority:$,calls:b}});f.sort((x,C)=>C.priority!==x.priority?C.priority-x.priority:C.calls!==x.calls?C.calls-x.calls:x.mid.localeCompare(C.mid)),p[u]=(o?f.slice(0,o):f).map(x=>x.mid)}return p}const mm=`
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
`,so={openai:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...a},a.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),a.h("polyline",{points:"2 17 12 22 22 17"}),a.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:3,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:14,width:7,height:7,rx:1}),a.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),a.h("polyline",{points:"7 10 12 15 17 10"}),a.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("circle",{cx:11,cy:11,r:8}),a.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polyline",{points:"20 6 9 17 4 12"})),cross:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("line",{x1:18,y1:6,x2:6,y2:18}),a.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"9 18 15 12 9 6"})),external:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),a.h("polyline",{points:"15 3 21 3 21 9"}),a.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),a.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:2,y:4,width:20,height:16,rx:2}),a.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...a},a.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),a.h("circle",{cx:12,cy:7,r:4})),filter:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),a.h("line",{x1:12,y1:2,x2:12,y2:12}))},gm=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],fm="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),jo={nexusmind_openai:{id:"nexusmind_openai",platformKey:"openai",groupName:"Saldo OpenAI",displayName:"NexusMind OpenAI",defaultKey:"",defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,accentColor:"#10a37f",logoKey:"openai"},nexusmind_anthropic:{id:"nexusmind_anthropic",platformKey:"anthropic",groupName:"Saldo Claude",displayName:"NexusMind Anthropic",defaultKey:"",defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,accentColor:"#d97706",logoKey:"claude"},nexusmind_antigravity:{id:"nexusmind_antigravity",platformKey:"antigravity",groupName:"Antigravity-Saldo",displayName:"NexusMind Anti-Gravity",defaultKey:"",defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,accentColor:"#0284c7",logoKey:"gemini"},nexusmind_grok:{id:"nexusmind_grok",platformKey:"grok",groupName:"Grok",displayName:"NexusMind Grok",defaultKey:"",defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,accentColor:"#a855f7",logoKey:"grok"}},qi=["~/.pi/agent/auth.json","/Users/heltonfraga/.pi/agent/auth.json","/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let Rt=null;async function wa(a,t){var e,o,n;if(!t)return"";if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const r of qi)try{const i=await a.host.readFile(r);if(!i)continue;const s=typeof i=="string"?i:new TextDecoder().decode(i),d=JSON.parse(s),l=d?.[t],c=l&&typeof l.key=="string"?l.key:"";if(c)return c}catch{}if(typeof((o=a?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!Rt||r-Rt.ts>6e4){const d=["import os, json","for p in [os.path.join(os.environ.get('PI_CODING_AGENT_DIR', os.path.expanduser('~/.pi/agent')), 'auth.json'), os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let l="";await(await a.host.spawn("python",{args:[d],onStdout:m=>{l+=m}})).exited;const c=l.trim()?JSON.parse(l.trim()):null;c&&typeof c=="object"&&(Rt={ts:r,data:c})}const i=(n=Rt?.data)==null?void 0:n[t],s=i&&typeof i.key=="string"?i.key:"";if(s)return s}catch{}return""}let Ko=Cr();function yu(){return Ko}function It(){return Nr(Ko)}function Ri(a){if(!(!Array.isArray(a)||a.length===0)){Ko=a;for(const t of a){const e=jo[t.id];e&&t.defaultKey&&(e.defaultKey=t.defaultKey)}}}async function _a(a){var t,e;const o={};if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const n of qi)try{const r=await a.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),s=JSON.parse(i);if(s&&typeof s=="object")for(const[d,l]of Object.entries(s)){const c=l&&typeof l.key=="string"?l.key:"";c&&!o[d]&&(o[d]=c)}}catch{}if(Object.keys(o).length===0&&typeof((e=a?.host)==null?void 0:e.spawn)=="function")try{if(await wa(a,"nexusmind_openai"),Rt!=null&&Rt.data)for(const[n,r]of Object.entries(Rt.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function Bi(a){const t=await _a(a).catch(()=>({}));for(const e of Object.values(jo))try{e.defaultKey=t[e.id]||await wa(a,e.id)}catch{}Ko=Ko.map(e=>{const o=t[e.id]||e.defaultKey;return o&&o!==e.defaultKey?{...e,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:e})}const bu=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),xu=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function ea(a,t){if(!a)return[];if(Array.isArray(a.groups)&&a.groups.length>0)return a.groups;const e=typeof a=="string"?a:a.id||"",o=e.toLowerCase();if(!o)return[];const n=t||It(),r=[];if(o.includes("grok")&&r.push("nexusmind_grok"),o.includes("gemini")){const i=Object.values(n).find(s=>s?.platformKey==="gemini"||s?.id==="nexusmind_gemini");i&&!r.includes(i.id)&&r.push(i.id),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")}return(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&(r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")),o.includes("claude")&&(xu.has(e)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"):bu.has(e)||o.includes("2025")||o.includes("mythos")?r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"):(r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&(r.includes("nexusmind_openai")||r.push("nexusmind_openai")),r.length===0&&r.push("nexusmind_openai"),r}const vm=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:Wa,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];async function ku(a){const t=Object.entries(a.modelTests||{}).filter(([n,r])=>r&&r.status==="error");if(t.length===0)return{ok:!1,count:0,message:"Nenhum modelo com erro identificado nos testes recentes."};const e=new Map;for(const n of a.models||[])n!=null&&n.id&&e.set(String(n.id),n);const o=t.map(([n,r])=>{const i=e.get(n);let s;if(i&&a.activeGroupsMap){const m=ea(i,a.activeGroupsMap);m.length>0&&(s=m[0])}const d=String(r?.error||"Falha no teste recente").trim(),l=d.match(/\bHTTP\s*(\d{3})\b/i),c=l?Number(l[1]):void 0;return{model:n,provider:s,reason:d.slice(0,160),httpStatus:c}});return(a.quarantineFn||Hi)(a.ctx,o,"manual_error_quarantine")}function hm(a){var t,e,o;const n=a.react,r=n.createElement;Bi(a);function i({isSettingsCard:y=!1}){const[v,f]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[x,C]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[h,N]=n.useState(()=>nr("/user/profile","user_profile")),[b,w]=n.useState(()=>nr("/usage/dashboard/stats","dashboard_stats")),[_,A]=n.useState(null),$=h.data;b.data;const[S,E]=n.useState(!1),[U,I]=n.useState(""),[T,F]=n.useState(""),[k,j]=n.useState(()=>{try{const R=localStorage.getItem("nexusmind_cached_models");return R?JSON.parse(R):[]}catch{return[]}}),[L,H]=n.useState(()=>{try{const R=localStorage.getItem("nexusmind_disabled_models");return R?JSON.parse(R):[]}catch{return[]}}),[M,D]=n.useState({}),[V,ae]=n.useState({}),[P,B]=n.useState(Xl),[re,ge]=n.useState(null),[ce,q]=n.useState({}),ee=n.useMemo(()=>bn(a),[a]),oe=n.useMemo(()=>od(),[]),[K,le]=n.useState(!1),[X,ne]=n.useState(()=>ca()),[me,de]=n.useState(()=>_n()),[he,Fe]=n.useState(()=>Xt()),[Oe,De]=n.useState(()=>ja()),[G,fe]=n.useState(()=>Lo()),[Te,Ze]=n.useState({}),[Le,O]=n.useState(0),[ve,be]=n.useState({});n.useRef(new Set);const ke=n.useMemo(()=>Cd(a),[]),Ge=n.useMemo(()=>kd(a),[]),[we,Pe]=n.useState(()=>({status:"empty",data:yu(),fetched_at:null,source:"none",route:"/groups/available"})),[Ve,He]=n.useState(()=>Ir()),[Q,W]=n.useState({}),[ue,Se]=n.useState(null),[ye,$e]=n.useState(null),Ye=n.useMemo(()=>ol(a,{getToken:()=>aa(a),getLocalKeys:()=>_a(a).catch(()=>({})),fetchAccountKeys:async()=>{var R,Y,ie;const se=await aa(a).catch(()=>null);if(!se)return[];if(!Ft(se)){const Re=await Gt(a,{getToken:()=>se,userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100}).catch(()=>null);if((R=Re?.data)!=null&&R.items&&Re.data.items.length>0)return Re.data.items}const _e=await Et(a,{getToken:()=>se,sessionManager:Ut(a),userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100},{bypassCache:!0}).catch(()=>null);if((Y=_e?.data)!=null&&Y.items&&_e.data.items.length>0)return _e.data.items;const Ae=await Gt(a,{getToken:()=>se,userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100}).catch(()=>null);return((ie=Ae?.data)==null?void 0:ie.items)||[]},saveLocalKeys:async R=>{await Mo(a,R),Rt=null}}),[]);n.useEffect(()=>{const R=Ye.subscribe(Y=>{Y.snapshot&&(He(Y.snapshot),Y.snapshot.groups.length>0&&_a(a).catch(()=>({})).then(ie=>{const se=To(Y.snapshot.groups,ie);Ri(se),Pe({status:"live",data:se,fetched_at:Y.snapshot.synced_at,source:Y.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})})),Y.banner&&Ce({type:"success",text:Y.banner})});return x?Ye.startAutoRefresh():Ye.stopAutoRefresh(),()=>{R(),Ye.stopAutoRefresh()}},[Ye,x]);const dt=async(R,Y)=>{const ie=String(Y??Q[R]??"").trim();if(!ie){Ce({type:"error",text:"Informe a chave de API do grupo antes de salvar."});return}Se(R);try{a.host&&a.host.spawn&&(await Mo(a,{[R]:ie}),Rt=null),W(_e=>{const Ae={..._e};return delete Ae[R],Ae});const se=await Ye.notifyKeyChanged();se.banner?Ce({type:"success",text:se.banner}):Ce({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(se){Ce({type:"error",text:`Erro ao salvar chave local: ${se?.message||"falha desconhecida"}`})}finally{Se(null)}},Qe=async R=>{$e(R.provider_id);try{const Y=await aa(a).catch(()=>null);if(!Y){Ce({type:"error",text:"Conecte sua conta NexusMind antes de criar uma chave."});return}const ie=Gt(a,{getToken:()=>Y,userAgent:"BuzzDesktop/2.3"}),se=await Vs({apiClient:ie,group:{id:R.id,provider_id:R.provider_id,name:R.name},saveLocalKeys:async Ae=>{await Mo(a,Ae),Rt=null}});if(!se.ok){Ce({type:"error",text:se.error||`Falha ao criar chave para ${R.name}.`});return}const _e=await Ye.notifyKeyChanged();Ce({type:"success",text:_e.banner||`Chave criada para ${R.name} e salva localmente com seguran\xE7a (0600).`})}catch(Y){Ce({type:"error",text:`Erro ao criar chave para ${R.name}: ${Y?.message||"falha desconhecida"}`})}finally{$e(null)}},Je=n.useMemo(()=>Array.isArray(we.data)&&we.data.length>0?we.data:Cr(),[we.data]),ze=n.useMemo(()=>Nr(Je),[Je]),Bt=n.useMemo(()=>Je.some(R=>R.isOfflineFallback),[Je]),jt=n.useMemo(()=>Il(a,ze),[ze]),Sa=n.useMemo(()=>hd(a),[]),Dt=n.useMemo(()=>Dl(a,ze),[ze]),ia=n.useMemo(()=>fd(a,ze),[ze]),sa=n.useMemo(()=>nd(n),[]),ut=n.useMemo(()=>bd(a),[]),nt=n.useMemo(()=>ou(a),[]),_t=n.useMemo(()=>Gd(a),[]);n.useEffect(()=>{x&&Vo(a).then(R=>{if(R&&typeof R=="object"){const Y=Object.keys(R.open_circuits||{}).length+Object.keys(R.open_provider_circuits||{}).length;ge({ok:!!R.online,status:R.online?"online":"offline",openCircuits:Y}),q(R.quarantined_models||{})}}).catch(()=>{})},[x]),n.useEffect(()=>{ha(a).then(R=>{Ze(R.byModel),O(R.sampleSize)}).catch(()=>{})},[k.length]),n.useEffect(()=>{if(!x||P!=="agents")return;let R=!1;return(async()=>{const Y=v&&v!=="connected"?v:await aa(a).catch(()=>null)||"";if(!Y||R)return;const ie=await El(a,{token:Y});!R&&ie&&typeof ie=="object"&&be(ie)})().catch(()=>{}),()=>{R=!0}},[x,v,P]);const la=n.useMemo(()=>ya({catalogModels:k,groups:ze,usageByModel:Te,usageSampleSize:Le,liveProbes:M,disabledModels:L,tier:"geral",policy:Ea(),vipPolicy:X,qualityBench:Oe,quarantines:he,catalogSnapshot:Ve}),[k,ze,Te,Le,M,L,X,Oe,he,Ve]),bt=R=>{ne(R),vo(a,R,L)};n.useEffect(()=>{vo(a,X,L)},[L]);const Ca=(R,Y)=>{const ie=Qo(X,R,Y);if(bt(ie),Y!=="blocked"&&L.includes(R)){const se=L.filter(_e=>_e!==R);H(se);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(se))}catch{}}Ce({type:"info",text:Y==="vip"?`${R} travado como VIP (exclusivo Iris e Conselho).`:Y==="blocked"?`${R} bloqueado para roteamento autom\xE1tico.`:`${R} liberado no pool Auto dos agentes.`})},da=()=>{const R=er(X,k);bt(R),Ce({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},Na=R=>{const Y=Xo(X,R);bt(Y)},J=async(R,Y,ie="manual")=>{const se=await Do(a,ze,{agentKeyOrName:R,errorText:Y,trigger:ie,rankingSnapshot:la,vipPolicy:X,qualityBench:Oe,disabledModels:L,wakeAfter:me.wakeOnFailover,notify:me.notifyOnFailover});Fe(Xt()),fe(Lo()),Ce({type:se.applied?"success":"error",text:se.applied?`Failover: ${se.agentName} (${se.fromModel||"anterior"} \u2192 ${se.toModel})`:se.note||`N\xE3o foi poss\xEDvel trocar ${se.agentName}.`})};n.useEffect(()=>{const R=Y=>{const ie=Y?.detail;Fe(Xt()),fe(Lo()),ie!=null&&ie.applied&&ie!=null&&ie.agentName&&Ce({type:"success",text:`Autopiloto: ${ie.agentName} (${ie.fromModel||"anterior"} \u2192 ${ie.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",R)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",R)}catch{}}},[]);const[Ee,Ue]=n.useState(()=>wn(a));n.useEffect(()=>{Ue(wn(a));const R=a?.agents;if(typeof R?.subscribe=="function")try{const Y=R.subscribe(()=>{Ue(wn(a))});return()=>{typeof Y=="function"&&Y()}}catch{}},[]);const[qe,z]=n.useState("all"),[te,Z]=n.useState("all"),[xe,Ie]=n.useState(!1),[Ne,tt]=n.useState(!1),[St,Un]=n.useState(""),[Ma,ji]=n.useState(15),[Ua,Ct]=n.useState(1),[lo,Wo]=n.useState(!1),[qa,qn]=n.useState(!1),[ym,Rn]=n.useState([]),[bm,xm]=n.useState({}),[km,wm]=n.useState(null),[uo,Ce]=n.useState(null),[_m,Ki]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[Sm,Cm]=n.useState(null),Go=async R=>{var Y,ie,se,_e;let Ae=R.trim();if(!Ae||Ae==="connected")return;const Re=Ut(a),ot=await _a(a).catch(()=>({})),xt=async Me=>{if(Ft(Me)){const Nt=Et(a,{getToken:async()=>await Re.getAccessToken()||Me,sessionManager:Re,userAgent:"BuzzDesktop/2.3"}),[Pt,po,Ke]=await Promise.all([Nt.getProfile(),Nt.getDashboard(),Mr(a,{getToken:async()=>await Re.getAccessToken()||Me,localKeys:ot,preferMcp:!0})]);return{profRes:Pt,dashRes:po,groupsRes:Ke}}const et=Gt(a,{getToken:()=>Me,userAgent:"BuzzDesktop/2.3"}),[Be,je,rt]=await Promise.all([et.getUserProfile(),et.getDashboardStats(),Mr(a,{getToken:()=>Me,localKeys:ot})]);return{profRes:Be,dashRes:je,groupsRes:rt}};try{let{profRes:Me,dashRes:et,groupsRes:Be}=await xt(Ae);if(Ft(Ae)){const je=await Re.getAccessToken().catch(()=>null);je&&je!==Ae&&f(je)}else if(((Y=Me.error)==null?void 0:Y.http_status)===401||((ie=et.error)==null?void 0:ie.http_status)===401||((se=Be.error)==null?void 0:se.http_status)===401){const je=await u(!0).catch(()=>null);if(je&&je!==Ae){Ae=je,f(je);const rt=await xt(Ae);Me=rt.profRes,et=rt.dashRes,Be=rt.groupsRes}}if(N(Me),w(et),Pe(Be),Array.isArray(Be.data)&&Be.data.length>0&&Ri(Be.data),Me.status==="live"&&Me.data){const je={...typeof Me.data.id=="number"?{id:Me.data.id}:{},...Me.data.username?{username:Me.data.username}:{},...Me.data.email?{email:Me.data.email}:{}};(je.username||je.email||je.id!==void 0)&&(A(rt=>({...rt||{},...je})),Re.saveAccountIdentity(Me.data).catch(()=>{}))}if(Re.getState().expired&&Ce({type:"error",text:ga}),et.status==="live"&&et.data)try{(_e=a.host)!=null&&_e.writeFile&&a.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:et.fetched_at||new Date().toISOString(),...et.data},null,2))}catch{}}catch(Me){const et=Me!=null&&Me.message?String(Me.message):"falha inesperada ao consultar telemetria";N(Be=>Be.data&&Be.fetched_at?{...Be,status:"stale",error:{http_status:null,message:et}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:et}}),w(Be=>Be.data&&Be.fetched_at?{...Be,status:"stale",error:{http_status:null,message:et}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:et}})}};n.useEffect(()=>{if(!x)return;k.length===0&&Bn();const R=Ut(a);let Y=!1;return(async()=>{const ie=await R.getSavedAccount().catch(()=>null);!Y&&ie&&A(ie);const se=await R.getAccessTokenResult().catch(()=>null);if(Y)return;if(se!=null&&se.account&&A(se.account),se!=null&&se.expired){Ce({type:"error",text:ga});return}const _e=se?.token||(v&&v!=="connected"?v:null);_e&&(f(_e),Go(_e))})().catch(()=>{}),()=>{Y=!0}},[x]);const wu=async()=>{E(!0),Ce({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{a.host&&a.host.spawn&&(await a.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:R=>{const Y=R.split(`
`);for(const ie of Y)if(ie.trim())try{const se=JSON.parse(ie.trim());se.type==="auth_url_ready"&&se.auth_url?(I(se.auth_url),Ce({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):se.type==="authorized"&&se.token&&(f(se.token),Ut(a).syncAuthorizedSession({access_token:se.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),C(!0),E(!1),Ce({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),Go(se.token),Ye.notifyKeyChanged())}catch{}}})).exited.then(async R=>{if(E(!1),R===0)try{const Y=Ut(a);Y.reset();const ie=await Y.getAccessTokenResult();if(ie.account&&A(ie.account),ie.token){f(ie.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),C(!0),Go(ie.token),Ye.notifyKeyChanged()}}catch{}})}catch(R){E(!1),Ce({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${R.message}`})}},_u=async()=>{const R=U||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(R))try{a.host&&a.host.spawn&&await a.host.spawn("open",{args:[R]})}catch{window.open(R,"_blank")}},Su=async()=>{const R=U||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(R),Ce({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Ce({type:"info",text:`Copie manualmente: ${R}`})}},Cu=async()=>{const R=T.trim();if(!R){Ce({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}f(R),await Ut(a).syncAuthorizedSession({access_token:R,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),C(!0),Go(R),Ye.notifyKeyChanged(),Ce({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),k.length===0&&Bn()},Nu=()=>{zs(a),f(""),A(null),C(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Ce({type:"info",text:"Desconectado do NexusMind Gateway."})},Bn=async()=>{Wo(!0);const R={...await _a(a).catch(()=>({}))};for(const Y of Je)if(!oa(R[Y.id])){const ie=Y.defaultKey||await wa(a,Y.id);oa(ie)&&(R[Y.id]=ie)}Ce({type:"info",text:`Consultando cat\xE1logo real (/v1/models) em ${Je.length} grupo(s) da conta...`});try{const Y=await Pi(a,{groups:Je,localKeys:R,disabledModels:[],includeRouter:!0});Rn(Y.warnings);const ie=Y.groups.filter(_e=>_e.status==="ok"),se=Y.warnings.length>0?` Avisos: ${Y.warnings.map(_e=>_e.message).join("; ")}.`:"";if(Y.flatModels.length>0)j(Y.flatModels),localStorage.setItem("nexusmind_cached_models",JSON.stringify(Y.flatModels)),Ce({type:Y.warnings.length>0?"info":"success",text:`${Y.flatModels.length} modelos recuperados de ${ie.length}/${Je.length} grupo(s) da conta.${se}`});else throw new Error(Y.warnings.length>0?Y.warnings.map(_e=>_e.message).join("; "):"Nenhum modelo foi retornado pelos provedores ativos.")}catch(Y){Ce({type:"error",text:`Erro ao buscar modelos do NexusMind: ${Y.message}`})}finally{Wo(!1)}},Wi=R=>{var Y,ie;if(qe!=="all"&&qe in ze&&R.includes(qe))return qe;const se=R.find(Ae=>{var Re;return(Re=ze[Ae])==null?void 0:Re.enabled});return se||R.find(Ae=>Ae in ze)||((Y=Je.find(Ae=>Ae.enabled))==null?void 0:Y.id)||((ie=Je[0])==null?void 0:ie.id)||"nexusmind_openai"},jn=async R=>{var Y;if(nn(R)){D(je=>({...je,[R]:{status:"testing"}}));const Be=await Ji(a,R);Be.ok?D(je=>({...je,[R]:{status:"ok",latency:Be.latencyMs}})):D(je=>({...je,[R]:{status:"error",errorMsg:Be.error||`HTTP ${Be.status||"ERR"}`,latency:Be.latencyMs}}));return}const ie=k.find(Be=>Be.id===R),se=ea(ie||R,ze),_e=Wi(se),Ae=ze[_e],Re=Ae?.defaultKey||await wa(a,_e),ot=Ae?.platformKey==="anthropic"||_e==="nexusmind_anthropic",xt=ot?`${ft}/v1/messages`:`${lt}/chat/completions`,Me=ot?{"x-api-key":Re,Authorization:`Bearer ${Re}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${Re}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};D(Be=>({...Be,[R]:{status:"testing"}}));const et=Date.now();try{const Be=await a.host.request({url:xt,method:"POST",headers:Me,body:JSON.stringify({model:R,messages:[{role:"user",content:"oi"}],max_tokens:ot?16:5}),timeoutMs:14e3}),je=Date.now()-et;if(Be.status===200)D(rt=>({...rt,[R]:{status:"ok",latency:je}}));else{let rt=`Status ${Be.status}`;try{const Nt=JSON.parse(Be.body),Pt=((Y=Nt.error)==null?void 0:Y.message)||Nt.message;Pt&&(rt=`HTTP ${Be.status}: ${Pt}`)}catch{}D(Nt=>({...Nt,[R]:{status:"error",errorMsg:rt,latency:je}}))}}catch(Be){const je=Date.now()-et;D(rt=>({...rt,[R]:{status:"error",errorMsg:Be.message,latency:je}}))}},Gi=async R=>{const Y=k.find(Ae=>Ae.id===R),ie=ea(Y||R,ze),se=Wi(ie);ae(Ae=>({...Ae,[R]:{status:"testing"}}));const _e=await Wu(a,R,se);if(_e.ok&&_e.evalApproved){ae(Re=>({...Re,[R]:{status:"approved",score:_e.evalScore,latencyMs:_e.latencyMs,qualifiedTiers:_e.qualifiedTiers,error:null}})),D(Re=>({...Re,[R]:{status:"ok",latency:_e.latencyMs??void 0}}));const Ae=_e.qualifiedTiers.length>0?` Entrou nos Tiers: ${_e.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Ce({type:"success",text:`${R} qualificado com ${_e.evalScore} pts (${_e.latencyMs??"-"}ms).${Ae}`})}else{const Ae=_e.error||(_e.online?_e.toolCallOk?`score ${_e.evalScore} < 70`:"falhou em tool-calling/schema":"offline");ae(Re=>({...Re,[R]:{status:"rejected",score:_e.evalScore,latencyMs:_e.latencyMs,qualifiedTiers:[],error:Ae}})),_e.online||D(Re=>({...Re,[R]:{status:"error",errorMsg:Ae,latency:_e.latencyMs??void 0}})),Ce({type:"error",text:`${R} n\xE3o qualificado para Tier: ${Ae}.`})}},Mu=async R=>{const Y=Array.isArray(R)?R.filter(ie=>ie&&!L.includes(ie)):Vi.filter(ie=>!L.includes(ie.id)).map(ie=>ie.id);if(Y.length!==0){Ce({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${Y.length} modelo(s) vis\xEDveis...`});for(const ie of Y)await Gi(ie);Ce({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${Y.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},Au=async R=>{const Y=Array.isArray(R)?R.filter(ie=>ie&&!L.includes(ie)):Vi.filter(ie=>!L.includes(ie.id)).map(ie=>ie.id);if(Y.length!==0){Ce({type:"info",text:`Executando healthcheck em lote para ${Y.length} modelos vis\xEDveis...`});for(const ie of Y)await jn(ie);Ce({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},Tu=async()=>{const R=await ku({ctx:a,modelTests:M,models:k,activeGroupsMap:It()});if(R.count===0&&!R.ok){Ce({type:"info",text:R.message});return}R.ok?(R.quarantined_models&&q(R.quarantined_models),Ce({type:"success",text:R.message})):Ce({type:"error",text:R.message})},$u=async R=>{const Y=await Xn(a,R);Y.ok?(Y.quarantined_models?q(Y.quarantined_models):q(ie=>{const se={...ie};return delete se[R.toLowerCase()],delete se[R],se}),Ce({type:"success",text:Y.message})):Ce({type:"error",text:Y.message})},zu=R=>{let Y;L.includes(R)?Y=L.filter(ie=>ie!==R):Y=[...L,R],H(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y))},Iu=R=>{const Y=new Set(Array.isArray(R)?R.filter(Boolean):co.map(se=>se.id));if(Y.size===0)return;const ie=L.filter(se=>!Y.has(se));H(ie),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ie)),Ce({type:"success",text:`${Y.size} modelo(s) filtrado(s) ativados em massa.`})},Fu=R=>{const Y=(Array.isArray(R)?R:co.map(se=>se.id)).filter(Boolean);if(Y.length===0)return;const ie=Array.from(new Set([...L,...Y]));H(ie),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ie)),Ce({type:"info",text:`${Y.length} modelo(s) filtrado(s) desativados em massa.`})},Eu=()=>{const R=k.map(ie=>ie.id).filter(ie=>{const se=String(ie||"").toLowerCase();return se.includes(":free")||se.includes("-free")||se.endsWith("free")});if(R.length===0)return;const Y=Array.from(new Set([...L,...R]));H(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y)),Ce({type:"info",text:`${R.length} modelo(s) :free desativados em massa.`})},Kn=async()=>{var R,Y,ie;qn(!0),Ce({type:"info",text:"Sincronizando cat\xE1logo de modelos por grupo..."});try{const se=await Ye.sync({force:!0,reason:"manual"});if(se.snapshot&&se.status!=="error"){He(se.snapshot);const Xe=new Map;for(const Gn of se.snapshot.groups||[]){const mo=String(Gn?.provider_id||"").trim();if(mo)for(const Vn of Gn.models||[]){const go=String(Vn?.id||"").trim();if(!go)continue;const Hn=Xe.get(go);Hn?Hn.groups.includes(mo)||Hn.groups.push(mo):Xe.set(go,{id:go,name:Vn.name||go,primaryGroup:mo,groups:[mo]})}}const pt=Array.from(Xe.values());if(pt.length>0){j(pt);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(pt))}catch{}}const ua=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Ki(ua);try{localStorage.setItem("nexusmind_last_sync_time",ua)}catch{}se.banner?Ce({type:"success",text:se.banner}):se.unchanged?Ce({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Ce({type:"success",text:"Cat\xE1logo de modelos sincronizado."}),qn(!1);return}const _e=await _a(a).catch(()=>({})),Ae=Object.values(Ks(Je)),Re={};for(const Xe of Je){const pt=Xe.defaultKey||_e[Xe.id]||await wa(a,Xe.id);Re[Xe.id]=oa(pt)?pt:""}const ot=await Pi(a,{groups:Je,localKeys:Re,disabledModels:L,includeRouter:!0});if(Rn(ot.warnings),ot.flatModels.length>0){j(ot.flatModels);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(ot.flatModels))}catch{}}const xt={};for(const Xe of Ae){const pt=(ot.modelsByProvider[Xe.id]||[]).filter(ua=>ua&&!L.includes(ua)&&!gt(ua));xt[Xe.id]=pt}Re.nexusmind_openai&&!Ae.some(Xe=>Xe.id==="nexusmind_responses")&&(Ae.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:lt,display_name:"NexusMind Responses",description:"OpenAI Responses API via NexusMind",default_ctx:131072,default_out:8192,default_model:((R=xt.nexusmind_openai)==null?void 0:R[0])||"gpt-5",pi_api:"openai-responses",pi_baseUrl:lt,platform:"responses",rate_multiplier:1,enabled:!0}),Re.nexusmind_responses=Re.nexusmind_openai,xt.nexusmind_responses=[...xt.nexusmind_openai||[]]);let Me={byModel:{},sampleSize:0};try{Me=await ha(a)}catch{}const et=hu({groupModelsMap:xt,groups:ze,catalogModels:ot.flatModels.length>0?ot.flatModels:k,usageByModel:Me.byModel,usageSampleSize:Me.sampleSize,liveProbes:M,limit:Ui}),Be={effectiveKeys:Re,providers:Ae,groupModels:xt,gooseModels:et,catalog:ot.catalog,includeRouter:!0},je=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(Be))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;let rt=null;if(a.host&&a.host.spawn){let Xe="";await(await a.host.spawn("python",{args:[je],onStdout:ua=>{Xe+=ua}})).exited;const pt=Xe.lastIndexOf("SYNC_SUCCESS ");if(pt!==-1)try{rt=JSON.parse(Xe.slice(pt+13).trim())}catch{}await Xi(a).catch(()=>{})}const Nt=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Ki(Nt),localStorage.setItem("nexusmind_last_sync_time",Nt);const Pt=Object.values(xt).reduce((Xe,pt)=>Xe+pt.length,0),po=Object.values(et).reduce((Xe,pt)=>Xe+pt.length,0),Ke=[...ot.warnings];if(Array.isArray(rt?.warnings))for(const Xe of rt.warnings)Xe!=null&&Xe.message&&!Ke.some(pt=>pt.providerId===Xe.provider_id&&pt.code===Xe.code)&&Ke.push({code:Xe.code,providerId:Xe.provider_id,groupName:Xe.group_name,message:Xe.message});Rn(Ke);const Kt=Ke.length>0?` Avisos: ${Ke.map(Xe=>Xe.message).join("; ")}.`:"";Ce({type:Ke.length>0?"info":"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${Ae.length} provedores): ${Pt} modelos atualizados \u2014 ${$r}${Kt}`});try{(ie=(Y=a?.notifications)==null?void 0:Y.notify)==null||ie.call(Y,{title:"NexusMind Gateway",body:`Cat\xE1logo atualizado com ${Pt} modelos (${Ae.length} provedores).${Kt}`})}catch{}}catch(se){Ce({type:"error",text:`Erro ao sincronizar com Buzz: ${se.message}`})}finally{qn(!1)}};n.useMemo(()=>{const R={all:k.length};for(const Y of Je)R[Y.id]=0;for(const Y of k){const ie=ea(Y,ze);for(const se of ie)R[se]=(R[se]??0)+1}return R},[k,Je,ze]),n.useMemo(()=>{const R=k.filter(Ae=>!(qe!=="all"&&!ea(Ae).includes(qe)));let Y=0,ie=0,se=0,_e=0;for(const Ae of R){const Re=Ae.id||"";L.includes(Re)?ie++:Y++;const ot=M[Re];ot?.status==="ok"?se++:ot?.status==="error"&&_e++}return{all:R.length,active:Y,disabled:ie,online:se,error:_e}},[k,qe,L,M]);const co=n.useMemo(()=>k.filter(R=>{var Y;const ie=R.id||"",se=ie.toLowerCase();if(qe!=="all"&&!ea(R).includes(qe))return!1;const _e=L.includes(ie),Ae=(Y=M[ie])==null?void 0:Y.status;return!(te==="active"&&_e||te==="disabled"&&!_e||te==="online"&&Ae!=="ok"||te==="error"&&Ae!=="error"||xe&&!se.includes(":free")&&!se.includes("free")||Ne&&!se.includes("reasoning")&&!se.includes("think")&&!se.includes("r1")&&!se.includes("luna")||St.trim()&&!se.includes(St.trim().toLowerCase()))}),[k,qe,te,L,M,xe,Ne,St]),Wn=Ma===0?1:Math.max(1,Math.ceil(co.length/(Ma||15)));n.useEffect(()=>{Ua>Wn&&Ct(Wn)},[Wn,Ua]);const Vi=Ma===0?co:co.slice((Ua-1)*Ma,Ua*Ma);if(y){const R=()=>{var Y,ie;try{if((Y=a.navigation)!=null&&Y.open){a.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((ie=a.navigation)!=null&&ie.navigate){a.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},Oi),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},so.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${mr($,_)} \xB7 ${$&&typeof $.balance=="number"?`$${$.balance.toFixed(2)}${h.status==="stale"?` (${or(h)})`:""}`:or(h)} \xB7 ${k.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:R},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:Bn,disabled:lo},lo?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Kn,disabled:qa},qa?"Sincronizando...":"Sincronizar no Buzz")))}const Ou=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},so.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:wu,disabled:S,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},so.plug({h:r,width:15,height:15}),S?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:_u,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},so.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:Su,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},so.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:T,onChange:R=>F(R.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Cu,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},Oi),x?r("div",{className:"nm-container"},(()=>{const R=jd(k,L,Ve),Y=Jl({activeModelsCount:R,agentsCount:Ee,devShowcaseEnabled:oe}),ie=Vl({routerHealth:re,profileStatus:h.status,dashboardStatus:b.status,modelsCount:k.length}),se=async()=>{try{if(a.host&&a.host.spawn){await a.host.spawn("open",{args:[Sn]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(Sn,"_blank")}catch{}},_e=mr($,_),Ae=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:_e},_e,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:Nu,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:se,title:`Abrir recarga (${Sn})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Kn,disabled:qa},so.sync({h:r,width:13,height:13}),qa?"Sincronizando...":"Sincronizar modelos")),Re=P==="models"?[]:(Ve?.groups||[]).filter(Me=>!Me.has_key),ot=uo||Re.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},uo?r("div",{className:"nm-status-banner",role:"status","data-tone":uo.type==="success"?"ok":uo.type==="error"?"danger":"info"},r("span",null,uo.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Ce(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...Re.map(Me=>r("div",{key:`keyless-group-${Me.id}`,className:"nm-status-banner",role:"status","data-tone":"info","data-keyless-banner":Me.provider_id},r("span",null,`${Me.name}: sem chave ativa na sua conta.`),r("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":Me.provider_id,disabled:ye===Me.provider_id,onClick:()=>void Qe(Me),style:{padding:"4px 10px",fontSize:"12px"}},ye===Me.provider_id?"Criando chave...":`Criar chave para ${Me.name}`)))):null,xt=P==="overview"?r(ke,{token:v!=="connected"?v:"",loadToken:()=>aa(a),catalogSnapshot:Ve}):P==="showcase"&&oe?r(sa,{hostUI:ee}):P==="routing"?r(Ge,{hostUI:ee,quarantinesCount:Object.keys(he).length,rankingElement:r(jt,{models:k,disabledModels:L,modelTests:M,onTestSingleModel:jn,onNotify:Ce,vipPolicy:X,onSetModelAccessMode:Ca,onQuickProtectVips:da,qualityBench:Oe,onUpdateQualityBench:De,quarantines:he,catalogSnapshot:Ve,hostUI:ee}),routerElement:r(Sa,{models:k,onNotify:Ce,hostUI:ee}),autopilotElement:r(ia,{models:k,disabledModels:L,vipPolicy:X,onUpdateVipPolicy:bt,autopilotCfg:me,onUpdateAutopilotCfg:Me=>{de(Me),Sp(Me)},quarantines:he,onRefreshQuarantines:()=>Fe(Xt()),qualityBench:Oe,onUpdateQualityBench:De,failoverLog:G,onRefreshFailoverLog:()=>fe(Lo()),rankingSnapshot:la,onNotify:Ce,hostUI:ee})}):P==="usage"?r(nt,{token:v!=="connected"?v:"",loadToken:()=>aa(a),hostUI:ee,onNotify:Me=>Ce({type:"info",text:Me})}):P==="quality"?r(ut,{token:v!=="connected"?v:"",loadToken:()=>aa(a),qualityBench:Oe,onNotify:Ce,onMeasureNow:async Me=>{await Bi(a).catch(()=>{});const et=await _a(a).catch(()=>({})),Be=Ke=>{const Kt=Ke&&ze[Ke]||Je[0]||jo.nexusmind_openai,Xe=et[Kt.id]||Kt.defaultKey||"";return{...Kt,defaultKey:Xe}};let je=(la?.models||[]).filter(Ke=>!Ke.isDisabled&&Ke.model).slice(0,8).map(Ke=>({model:Ke.model,group:Be(Ke.group)}));if(je.length===0&&Array.isArray(k)&&k.length>0&&(je=k.filter(Ke=>Ke?.id&&!L.includes(Ke.id)).slice(0,8).map(Ke=>{const Kt=ea(Ke,ze);return{model:Ke.id,group:Be(Kt[0])}})),je.length===0&&(je=Je.filter(Ke=>Ke?.defaultModel).slice(0,8).map(Ke=>({model:Ke.defaultModel,group:Be(Ke.id)}))),je.length===0){Ce({type:"error",text:"Nenhum modelo ativo encontrado para medir. Sincronize o cat\xE1logo primeiro."});return}Me(`Medindo 0/${je.length}...`);const rt=await ko(a,je,(Ke,Kt)=>Me(`Medindo ${Ke}/${Kt}...`));De(rt);const Nt=je.map(Ke=>rt[Ke.model]).filter(Boolean),Pt=Nt.filter(Ke=>Ke.online&&Ke.toolCallOk).length,po=Nt.filter(Ke=>Ke.errorKind==="auth_error").length;Ce({type:Pt>0?"success":"info",text:po>0?`Medi\xE7\xE3o conclu\xEDda (${je.length} modelos): ${Pt} aprovados, ${po} sem chave local.`:`Medi\xE7\xE3o conclu\xEDda para ${je.length} modelos (${Pt} aprovados).`})}}):P==="agents"?r(Dt,{models:k,disabledModels:L,modelTests:M,onNotify:Ce,vipPolicy:X,onToggleVipAgent:Na,onFailoverAgent:Me=>J(Me,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:ve,hostUI:ee,renderModelMark:(Me,et)=>st(n,{model:Me,groupId:et,size:16,hostUI:ee})}):r(_t,{models:k,disabledModels:L,activeGroups:Je,activeGroupsMap:ze,isOfflineGroups:Bt,getModelGroups:ea,modelTests:M,modelQualifications:V,qualityBench:Oe,quarantines:he,vipPolicy:X,usageByModelCache:Te,loadingCatalog:lo,token:v!=="connected"?v:"",loadToken:()=>aa(a),hostUI:ee,onToggleModel:zu,onTestSingleModel:jn,onQualifySingleModel:Gi,onSetModelAccessMode:Ca,onEnableFilteredBulk:Iu,onDisableFilteredBulk:Fu,onDisableFreeBulk:Eu,onBatchTestVisible:Au,onBatchQualifyVisible:Mu,onQuickProtectVips:da,onBatchDisableUnavailable:Tu,routerQuarantines:ce,onReleaseRouterQuarantine:$u,onPullModels:Kn,catalogSnapshot:Ve,isConnected:x,onCreateGroupKey:Qe,creatingKeyGroup:ye,onSaveGroupLocalSecret:(Me,et)=>dt(Me,et),savingLocalSecretGroup:ue});return Ql(n,{title:"NexusMind",icon:"N",statusBadge:Hl(n,ie),tabs:Y,activeTab:P,onTabChange:Me=>B(Me),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:Ae,banner:ot,hostUI:ee,children:xt})})()):r("div",{className:"nm-container"},Ou()))}a.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:fm,component:function(){return r(i,{isSettingsCard:!1})}}),a.settingsCards&&a.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const s=new Set,d=new Set,l=async(y,v,f,x)=>{const C=String(y||"").trim().toLowerCase();if(!(!C||d.has(C))){d.add(C);try{const h=_n(),N=ca(),b=ja();let w=[],_=[];try{const E=localStorage.getItem("nexusmind_cached_models");E&&(w=JSON.parse(E));const U=localStorage.getItem("nexusmind_disabled_models");U&&(_=JSON.parse(U))}catch{}const A=await ha(a).catch(()=>({byModel:{},sampleSize:0})),$=It(),S=ya({catalogModels:w,groups:$,usageByModel:A.byModel,usageSampleSize:A.sampleSize,disabledModels:_,tier:"geral",policy:Ea(),vipPolicy:N,qualityBench:b,quarantines:Xt()});await Do(a,$,{agentKeyOrName:y,errorText:v,httpStatus:x,trigger:f,rankingSnapshot:S,vipPolicy:N,qualityBench:b,disabledModels:_,wakeAfter:h.wakeOnFailover,notify:h.notifyOnFailover})}catch(h){console.warn("[NEXUSMIND] Falha no failover em background:",h)}finally{d.delete(C)}}},c=y=>{const v=y?.detail||y||{},f=v.agentKey||v.agente||v.agentName||v.agent_pubkey;if(!f)return;const x=Number(v.httpStatus??v.status??v.statusCode),C=Number.isFinite(x)&&x>=100&&x<=599?x:void 0;l(String(f),String(v.error||v.reason||"orgfy.failover.requested"),"orgfy_event",C)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.on=="function"&&y.on("orgfy.failover.requested",c)}catch{}let m=null;(()=>{m&&clearInterval(m);const y=_n(),v=Math.max(5,y.pollIntervalSec||12)*1e3;m=setInterval(()=>{if(!_n().enabled)return;const f=Gl(a);for(const x of f)s.has(x.signature)||(s.add(x.signature),l(x.agentKey,x.errorText,"watchdog"))},v),typeof m?.unref=="function"&&m.unref()})(),typeof a?.on=="function"&&a.on("dispose",()=>{m&&(clearInterval(m),m=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.off=="function"&&y.off("orgfy.failover.requested",c)}catch{}});const p=async(y,v,f=1e4)=>{var x;if(!((x=a?.host)!=null&&x.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const C=performance.now(),h=await a.host.request({url:y,method:"GET",headers:{Authorization:`Bearer ${v}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:f}),N=Math.round(performance.now()-C);let b=null;try{b=h.body?JSON.parse(h.body):null}catch{b=null}return{status:h.status,body:h.body,json:b,latencyMs:N}},u=async(y=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Ut(a).getAccessToken({force:y})},g=async()=>{const y=Ut(a);let v=await u(!1);if(!v)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:y.getState().expired?ga:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const f=async C=>{var h,N,b;const w=performance.now(),_=Ft(C)?await Et(a,{getToken:()=>C,sessionManager:y,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await Gt(a,{getToken:()=>C,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),A=Math.round(performance.now()-w);if(_.status==="live"&&_.data){const $=_.data,S=typeof $.balance=="number"?$.balance:null;return{status:S!==null?"active":"partial",source:_.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:A,balanceUsd:S,currency:"USD",accountHolder:$.username||$.email||null,role:$.role||null}}return{status:((h=_.error)==null?void 0:h.http_status)===401?"unauthorized":"error",httpStatus:((N=_.error)==null?void 0:N.http_status)??null,error:((b=_.error)==null?void 0:b.message)||"Erro ao consultar perfil"}};let x=await f(v);if(!Ft(v)&&(!x||x.httpStatus===401)){const C=await u(!0);C&&C!==v&&(v=C,x=await f(v))}return x&&(x.status==="active"||x.status==="partial")?x:{status:"unavailable",source:"live_api_error",httpStatus:x?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:x?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((t=a.decisions)!=null&&t.registerProvider)try{const y=a.decisions.registerProvider(ms(a,It()));a.on&&typeof y=="function"&&a.on("dispose",()=>{try{y()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",y)}if((e=a.agents)!=null&&e.addInstructions)try{a.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",y)}if((o=a.agents)!=null&&o.addTool)try{a.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(y,v,f)=>{const x=f?.group||"all",C=It(),h=Object.entries(C).filter(([S,E])=>x==="all"||S===x||E.platformKey===x),N={},b=new Map;await Promise.all(h.map(async([S,E])=>{var U,I,T,F;const k=performance.now(),j=E.defaultKey||await wa(a,E.id||S);if(!j){N[S]={status:"disabled",reason:E.disabledReason||"Sem chave ativa configurada"};return}try{const L=await p(`${lt}/models`,j,1e4);if(L.status<200||L.status>=300){const M=((I=(U=L.json)==null?void 0:U.error)==null?void 0:I.message)||((T=L.json)==null?void 0:T.message)||`HTTP ${L.status}`;N[S]={status:"error",httpStatus:L.status,error:M,latencyMs:L.latencyMs};return}const H=Array.isArray((F=L.json)==null?void 0:F.data)?L.json.data:[];N[S]={status:"operational",httpStatus:L.status,latencyMs:L.latencyMs,totalModels:H.length};for(const M of H){const D=M?.id;if(!D)continue;const V=b.get(D);V?(V.groups.includes(S)||V.groups.push(S),V.latencyMs=Math.min(V.latencyMs,L.latencyMs)):b.set(D,{id:D,displayName:M.display_name||D,group:S,groups:[S],platform:E.platformKey,baseUrl:lt,status:"active",latencyMs:L.latencyMs,createdAt:M.created_at??M.created??null})}}catch(L){const H=Math.round(performance.now()-k);N[S]={status:"error",httpStatus:null,error:L?.message||String(L),latencyMs:H}}}));const w=Array.from(b.values()).sort((S,E)=>S.id.localeCompare(E.id)),_=Object.values(N),A=_.some(S=>S.status==="error"),$=_.length===0||_.every(S=>S.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:$?"error":A?"degraded":"operational",filter:x,totalGroups:h.length,groups:N,totalModels:w.length,models:w},null,2)}}),a.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(y,v)=>{const f=It(),x={};let C=0,h=0;const[,N]=await Promise.all([Promise.all(Object.entries(f).map(async([A,$])=>{var S,E,U,I;const T=performance.now(),F=$.defaultKey||await wa(a,$.id||A);if(!F){x[A]={groupName:$.groupName,platform:$.platformKey,status:"disabled",reason:$.disabledReason||"Sem chave ativa configurada"};return}try{const k=await p(`${lt}/models`,F,1e4);if(k.status>=200&&k.status<300){const j=Array.isArray((S=k.json)==null?void 0:S.data)?k.json.data.length:0;x[A]={groupName:$.groupName,platform:$.platformKey,status:"operational",httpStatus:k.status,latencyMs:k.latencyMs,activeModels:j,defaultModel:$.defaultModel},C+=k.latencyMs,h++}else{const j=((U=(E=k.json)==null?void 0:E.error)==null?void 0:U.message)||((I=k.json)==null?void 0:I.message)||`HTTP ${k.status}`;x[A]={groupName:$.groupName,platform:$.platformKey,status:"error",httpStatus:k.status,error:j,latencyMs:k.latencyMs}}}catch(k){const j=Math.round(performance.now()-T);x[A]={groupName:$.groupName,platform:$.platformKey,status:"offline",httpStatus:null,error:k?.message||String(k),latencyMs:j}}})),g()]),b=h>0,w=h>0?Math.round(C/h):null,_=h===Object.keys(f).length?"operational":h>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:b,status:_,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:w,activeGroupsCount:`${h}/${Object.keys(f).length}`,groups:x,syncedWithHarness:!0,quota:N},null,2)}}),a.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(y,v,f)=>{const x=await ho(a,It(),{tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free),avoid_free:f?.avoid_free!==!1,max_probes:typeof f?.max_probes=="number"?f.max_probes:void 0});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(y,v,f)=>{const x=await us(a,It(),{agente:String(f?.agente||""),tier:f?.tier,exclude_models:Array.isArray(f?.exclude_models)?f.exclude_models:void 0,prefer_free:!!(f!=null&&f.prefer_free)});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(y,v,f)=>{const x=f?.tier||"geral",C=f?.avoid_free!==!1,h=Math.max(1,Math.min(50,Number(f?.limit||15))),N=await ha(a),b={},w=It();if(f!=null&&f.live_probe){const S=await ho(a,w,{tier:x==="geral"?"tier2_balanced":x,avoid_free:C,max_probes:6});for(const E of S.ranking)b[E.model]={status:E.online?"ok":"error",latency:E.latencyMs??void 0,errorMsg:E.error}}let _=[];try{const S=localStorage.getItem("nexusmind_cached_models");S&&(_=JSON.parse(S))}catch{}const A=Ea(),$=ya({catalogModels:_,groups:w,usageByModel:N.byModel,usageSampleSize:N.sampleSize,liveProbes:b,tier:x,avoidFree:A.forceFree?!1:C,policy:A});return await Zr(a,$),JSON.stringify({...$,models:$.models.slice(0,h)},null,2)}}),a.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(y,v,f)=>{const x=await ha(a);let C=[];try{const A=localStorage.getItem("nexusmind_cached_models");A&&(C=JSON.parse(A))}catch{}const h=ca(),N=ja(),b=It(),w=ya({catalogModels:C,groups:b,usageByModel:x.byModel,usageSampleSize:x.sampleSize,tier:"geral",policy:Ea(),vipPolicy:h,qualityBench:N,quarantines:Xt()}),_=await Do(a,b,{agentKeyOrName:String(f?.agente||""),errorText:f!=null&&f.erro?String(f.erro):void 0,trigger:"tool",rankingSnapshot:w,vipPolicy:h,qualityBench:N,wakeAfter:f?.wake!==!1,notify:!0});return JSON.stringify(_,null,2)}}),a.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(y,v,f)=>{const x=It(),C=Object.values(x),h=x.nexusmind_openai||C[0]||jo.nexusmind_openai,N=(Array.isArray(f?.modelos)&&f.modelos.length>0?f.modelos.map(String):C.filter(w=>w.enabled!==!1).map(w=>w.defaultModel)).slice(0,8).map(w=>({model:w,group:x[ea(w)[0]]||h})),b=await ko(a,N);return JSON.stringify({tested:N.length,results:b},null,2)}}),a.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(y,v,f)=>{let x=ca();return f?.action==="set_model_mode"&&f!=null&&f.model&&f!=null&&f.mode?(x=Qo(x,String(f.model),f.mode),await vo(a,x)):f?.action==="toggle_vip_agent"&&f!=null&&f.agent&&(x=Xo(x,String(f.agent)),await vo(a,x)),JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(y,v,f)=>{const x=String(f?.action||"status");if(x==="reset_circuits")return JSON.stringify(await Qi(a),null,2);if(x==="metrics")return JSON.stringify(await fo(a),null,2);const[C,h]=await Promise.all([Vo(a),fo(a)]);return JSON.stringify({health:C,metrics:h},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",y)}}export{ao as ALL_USAGE_TREND_METRICS,bu as ANTHROPIC_ONLY_CLAUDE,xu as ANTIGRAVITY_ONLY_CLAUDE,Ht as BRAND_DISPLAY_NAMES,jo as CANONICAL_GROUPS,Qs as CATALOG_POLL_INTERVAL_MS,nu as CATALOG_SCHEMA_VERSION,Hs as CATALOG_STALE_MS,rl as CHANNEL_MONITOR_CACHE_PREFIX,nl as CHANNEL_MONITOR_DEFAULT_BASE_URL,il as CHANNEL_MONITOR_RANGES,Yo as DECISION_CONTEXT_MAX_CHARS,Ts as DEFAULT_ACCOUNT_LABEL,Tn as DEFAULT_MODELS_FILTER_STATE,vi as DEFAULT_PAGE_SIZE,As as DEFAULT_TOKEN_LIFETIME_SEC,Xl as DEFAULT_WORKSPACE_SECTION,cd as FILTER_BAR_CSS,rd as FILTER_SEARCH_DEBOUNCE_MS,ft as GATEWAY_ANTHROPIC_BASE_URL,Wa as GATEWAY_GEMINI_NATIVE_BASE_URL,lt as GATEWAY_OPENAI_BASE_URL,Ui as GOOSE_MAX_MODELS_PER_GROUP,mm as GOOSE_SECRETS_MERGE_PY,oi as HOST_UI_AUDIT,hn as ICON_ACTION_CSS,sr as LOCAL_ROUTER_BASE_URL,Li as LOCAL_ROUTER_DEFAULT_BASE_URL,Ln as LOCAL_ROUTER_PROVIDER_ID,uc as MCP_EMPTY_HEALTH_MESSAGE,Tt as MCP_SESSION_EXPIRED_MESSAGE,Va as MISSING_LOCAL_SECRET_WARNING,Nd as MODELS_FILTERS_STORAGE_KEY,Md as MODELS_METRICS_CACHE_TTL_MS,Id as MODELS_SORT_OPTIONS,_i as MODELS_TAB_BULK_ACTIONS,Wd as MODELS_TAB_CSS,Tr as MODEL_CATALOG_STORAGE_KEY,en as NEXUSMIND_API_BASE_URL,qi as NEXUSMIND_AUTH_JSON_PATHS,ar as NEXUSMIND_CACHE_PREFIX,Is as NEXUSMIND_MCP_API_URL,Zu as NEXUSMIND_MCP_ENDPOINT,Sn as NEXUSMIND_RECHARGE_URL,Oi as NEXUSMIND_THEME_CSS,Ns as OAUTH_TOKEN_URL,ei as OFFICIAL_ARTWORK,vm as OFFICIAL_ENDPOINTS,Yt as OVERVIEW_SEMANTIC_COLORS,wd as OVERVIEW_TAB_CSS,id as PAGE_SIZE_OPTIONS,Ws as PERSIST_GROUP_SECRETS_PY,$r as PI_RESTART_NOTICE,_r as PLATFORM_PRESENTATION_MAP,Ms as PROACTIVE_REFRESH_MARGIN_SEC,$l as ROUTING_RANKING_CSS,An as ROUTING_SUBSECTIONS,Bo as SEMANTIC_HEX_ALLOWLIST,ga as SESSION_EXPIRED_MESSAGE,pr as SESSION_FILE_PATHS,Ba as SESSION_ID_PREFIX,ma as UNATTRIBUTED_AGENT,Si as USAGE_PERIOD_OPTIONS,Zi as VIP_TIER_GROUP_MAP,iu as VIRTUAL_TIER_SPECS,Nr as accountGroupsToMap,Hr as aggregateMoneyDistribution,bo as aggregateUsageByAgent,Ps as aggregateUsageLogsByApiKey,Ds as aggregateUsageLogsByGroup,Ls as aggregateUsageLogsByModel,hm as apply,us as applyBestModelToAgent,er as applyQuickVipPreset,os as applyVipLaddersToControlPlane,js as buildAccountGroupsFromApi,Di as buildAuthEnvVars,Yr as buildCanonicalModelKey,ml as buildChannelModelMatrixGrid,Xa as buildChannelMonitorQuery,cn as buildDailyUsageCacheKey,Ks as buildDynamicSyncProviders,pm as buildGooseProviderConfigs,tl as buildGooseProvidersPayload,yl as buildGroupHealthRows,ya as buildModelRankingSnapshot,vu as buildPiCatalog,el as buildPiCatalogJson,mu as buildRealPiCatalogModel,fu as buildRouterCatalogProvider,uu as buildThinkingLevelMapFromMetadata,Jl as buildV3ShellTabs,gu as buildVirtualTierEntries,ld as buildVisiblePageNumbers,vn as canonicalizeModelId,To as catalogGroupsToAccountGroups,Aa as classifyGatewayError,Ud as classifyModelCostBucket,su as classifyModelType,Qp as clearModelsMetricsCache,Gr as computeAverageDailySpend,Vr as computeBalanceRunway,Ys as computeCatalogDiff,Er as computeCatalogHash,Ai as computeCostBarValue,sd as computePagination,yo as computePercentile,En as computePeriodDelta,Fa as computeTodayDeltaVsAverage,jd as countActiveCatalogModels,ki as countActiveSecondaryFacets,zn as countAgentsByModelFromSnapshot,wn as countBuzzAgentsFromSnapshot,vr as createAccountSessionManager,Vs as createAndPersistGroupKey,fd as createAutopilotFailoverTabComponent,al as createDefaultTargetWriter,nd as createDevShowcaseTabComponent,nr as createInitialResourceState,hd as createLocalRouterTabComponent,ol as createModelCatalogService,Il as createModelRankingTabComponent,Gd as createModelsTabComponent,Dl as createNexusMindAgentsTabComponent,Gt as createNexusMindApiClient,ms as createNexusMindDecisionProvider,Et as createNexusMindMcpClient,Cd as createOverviewTabComponent,bd as createQualityTabComponent,kd as createRoutingTabComponent,fi as createTrendAreaChartComponent,ad as createTrendMultiplesChartComponent,ou as createUsageTabComponent,Vl as deriveGatewayHealth,No as deriveProviderIdForGroup,Ya as detectHostBrandIcons,Ar as diffNewLocalSecrets,br as enumerateDateRange,Do as executeAgentFailover,wo as extractAccountIdentity,Gs as extractActiveGroupSecrets,rr as extractAgentFromSessionId,xo as extractHttpStatusFromText,eu as extractModelStats,it as extractNormalizedModelSlug,Zd as extractTrendPoints,as as extractVipLaddersFromControlPlane,qr as fetchChannelMonitorBundle,sl as fetchChannelMonitorDimensions,ul as fetchChannelMonitorErrors,dl as fetchChannelMonitorMatrix,Ur as fetchChannelMonitorModels,ll as fetchChannelMonitorSnapshot,Fi as fetchUsageAboveFold,zi as fetchUsageAboveFoldViaMcp,Ei as fetchUsageBelowFold,Ii as fetchUsageBelowFoldViaMcp,am as fetchUsageTabBundle,om as fetchUsageTabBundleViaMcp,Rr as formatAvailabilityPct,Ia as formatBlockErrorMessage,Zs as formatCatalogDiffBanner,gn as formatCompactTokensPtBr,za as formatCurrencyPtBr,an as formatDataAge,Kr as formatDayMonthLongPtBr,Br as formatErrorRatePct,di as formatFailoverErrorDisplay,Dd as formatHiddenDisabledNotice,ra as formatIntegerPtBr,ht as formatLatencyMs,fn as formatLatencyPtBr,pl as formatMatrixChannelLabel,Od as formatModelCostPerMillionPtBr,Ld as formatModelLatencyP50PtBr,Ed as formatModelSpend30dPtBr,Fd as formatModelUsageSubtext,zo as formatPercentPtBr,Qn as formatQuarantineRemaining,vc as formatRateMultiplier,mn as formatRelativeAge,or as formatResourceStatusLabel,lr as formatTelemetryErrorCause,Us as formatTruncationNotice,kt as formatUsageCostUsd,ro as formatUsageCountPtBr,Qd as formatUsageDateTimeShort,Mi as formatUsageDurationMs,wt as formatUsageErrorTag,Zt as formatUsageNumber,qo as formatUsagePeriodLabelPtBr,no as formatUsagePluralWord,Lt as formatUsageTokens,pi as formatUsdPtBr,Ut as getAccountSessionManager,yu as getActiveAccountGroups,Ir as getActiveCatalogSnapshot,It as getActiveGroupsMap,Cl as getCachedOfficialBrandSvg,Pi as getGroupCatalog,Ra as getModelAccessMode,ea as getModelGroups,wi as getModelsMetricsCacheEntry,Cr as getOfflineFallbackGroups,Co as getPlatformPresentation,Vt as getTodayDateKey,Jd as groupUsageErrorsByStatus,na as groupsWithModels,Td as hasActiveModelsFilters,Bi as hydrateCanonicalGroupKeys,$t as inferCanonicalGroupForModel,gm as inject,Dn as isChatCatalogModel,od as isDevShowcaseEnabled,nn as isLocalRouterTierModel,tn as isMcpToken,Ta as isMcpUnauthorizedError,oa as isUsableApiKeySecret,bs as isUsageLogError,pa as isVipAgent,Mr as loadAccountGroups,El as loadAgentUsage30dFromMcp,ha as loadGatewayUsageByModel,Rs as loadLocalGroupHealth,bl as loadOverviewData,aa as loadPersistedAccountToken,dd as loadPersistedFilters,Xt as loadQuarantines,is as loadVipLaddersFromControlPlane,ca as loadVipPolicy,io as mapResourceStateToDataAge,Yd as mergeApiKeysWithUsage,cl as mergeModelsWithQualityBench,Qa as modelsByGroup,eo as nextTrendGradientId,Lr as normalizeMcpCatalogPayload,Fs as normalizeMcpErrorMessage,qt as normalizePlatformKey,Wr as normalizeTrendPoints,yr as parseMcpToolResponse,ns as parseVipLadderInput,Mo as persistLocalGroupSecrets,Zr as persistModelRankingSnapshot,Wl as pickFailoverCandidate,Kd as prepareModelsList,Pr as priceOf,ku as quarantineFailedModelsFromTests,jl as quarantineModel,Hi as quarantineRouterModels,va as rateToPercent,_a as readAllLocalGroupKeys,Es as readCachedDailyUsageCurve,fl as readCachedOverviewSnapshot,$i as readCachedUsageTabBundle,gr as readPrivateSessionFile,ci as releaseQuarantine,Xn as releaseRouterQuarantine,Ql as renderAppShell,ed as renderAreaChart,Cn as renderBarList,st as renderBrandIcon,ai as renderDataAge,Ot as renderEmptyState,pd as renderFilterBar,Hl as renderGatewayHealthPill,mt as renderIconAction,ti as renderIconActionGroup,Nn as renderKpiTile,Za as renderMetricChip,md as renderPaginationBar,xd as renderRoutingSubnav,ba as renderSkeleton,Zl as renderSparkline,Yl as renderStatusBorder,zs as resetAccountSessionManager,mr as resolveAccountDisplayLabel,yd as resolveAggregateStatus,Oa as resolveBrandFromModelOrPlatform,wa as resolveGroupKey,bn as resolveHostUI,Hd as resolveLocalTimezone,du as resolveModelApiOverride,Pd as resolveModelCostPerMillionUsd,qd as resolveModelQualityInfo,Rd as resolveModelRowStatus,lu as resolvePiApiAndBaseUrl,Ni as resolvePreviousUsagePeriodRange,_s as resolveQualityProbeEndpoint,In as resolveShortGroupLabel,oo as resolveUsagePeriodRange,ko as runBatchQualityBench,cr as runModelQualityProbe,pn as runWithConcurrencyLimit,at as sanitizeDisplayModelName,Ad as sanitizeModelsFilterState,ud as savePersistedFilters,ss as saveVipLadderToControlPlane,vo as saveVipPolicy,Gl as scanLiveAgentErrors,Zo as scoreModelForTier,kr as seedCachedDailyUsageCurve,ho as selectBestModelByTier,hu as selectTopGooseModelsByGroup,Ri as setActiveAccountGroups,Ao as setActiveCatalogSnapshot,Qo as setModelAccessMode,zd as setModelsMetricsCacheEntry,Ft as shouldUseMcp,ls as sliceDecisionContext,Sr as slugifyGroupSegment,Ci as toggleUsageTrendMetric,Xo as toggleVipAgent,gs as unwrapApiEnvelope,Qr as wrapHostContextForChannelMonitor,jr as writeCachedOverviewSnapshot,rn as writePrivateSessionData};
