const vu="127.0.0.1",hu=`http://${vu}:4199`,yu="~/.buzz/.scratch/router-telemetry.jsonl";function Ft(a){if(!a)return null;try{return JSON.parse(a)}catch{return null}}async function yt(a,e){var t;if(!((t=a?.host)!=null&&t.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(e)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await a.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function Do(a){try{const{stdout:e}=await yt(a,["--health-json"]),t=Ft(e),o=t?.body;return t!=null&&t.ok&&t?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:t?.error||"Roteador local offline na porta 4199"}}catch(e){return{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:e?.message||"Roteador local offline na porta 4199"}}}async function oo(a){var e;try{const{stdout:t}=await yt(a,["--metrics-json"]),o=Ft(t),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const t of[yu,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await a.host.readFile(t);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(u=>u.trim().length>0).slice(-300),r=[];for(const u of n){const f=Ft(u);f&&r.push(f)}const i=r.filter(u=>Number(u.status)===200).length,l=r.filter(u=>Number(u.status)===200&&Number(u.hop)>0).length,d=r.map(u=>Number(u.latency_ms||0)).filter(u=>u>0).sort((u,f)=>u-f),s=d.length>0?d[Math.floor(d.length/2)]:0,c={},p={},m={};for(const u of r){const f=String(u.requested_model||"unknown");if(c[f]=(c[f]||0)+1,u.actual_model){const x=`${u.actual_model} (${u.provider||"nexusmind"})`;p[x]=(p[x]||0)+1}for(const x of u.failed_attempts||[]){const v=`${x.model} HTTP ${x.status}`;m[v]=(m[v]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:l,p50_latency_ms:s,by_tier:c,by_model:p,absorbed_errors:m,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}async function Ii(a){try{const{stdout:e}=await yt(a,["--reset-circuits"]),t=Ft(e),o=t?.body;return t!=null&&t.ok&&t?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:t?.error||"Falha ao limpar circuitos."}}catch(e){return{ok:!1,message:e?.message||"Roteador local n\xE3o respondeu."}}}async function bu(a){try{const{code:e}=await yt(a,["--start-daemon"]);if(e!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${e}).`};await new Promise(o=>setTimeout(o,900));const t=await Do(a);return t.online?{ok:!0,message:`Roteador Local v${t.version||"2.0"} ativo na porta 4199 (PID ${t.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(e){return{ok:!1,message:`Erro ao iniciar roteador: ${e?.message||String(e)}`}}}async function xu(a){try{const{code:e}=await yt(a,["--stop-daemon"]);return e===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao parar roteador: ${e?.message||String(e)}`}}}async function zi(a){try{const{code:e,stdout:t}=await yt(a,["--register-provider"]);return e===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${e}): ${t.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao registrar provedor: ${e?.message||String(e)}`}}}async function ku(a,e={}){try{const t=["--discover-and-eval","--max-models",String(e.maxModels??80)];e.force&&t.push("--force");const{code:o,stdout:n}=await yt(a,t),r=Ft(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(t){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${t?.message||String(t)}`}}}async function wu(a){try{const{code:e,stdout:t}=await yt(a,["--install-launchagent"]),o=Ft(t);return e===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${e?.message||String(e)}`}}}async function Fi(a,e){const t=Date.now();try{const{stdout:o}=await yt(a,["--probe-tier",e]),n=Ft(o),r=n?.headers||{};return{tier:e,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-t),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:e,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-t,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function _u(a,e){const t=Date.now(),{stdout:o}=await yt(a,["--probe-quality-tier",e]),n=Ft(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-t,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-t),error:n.error?String(n.error):void 0}}async function Pi(a,e,t){try{const{code:o,stdout:n}=await yt(a,["--set-tier-ladder",e,JSON.stringify(t)]),r=Ft(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${e} (${t.length} modelo${t.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function Su(a,e){try{const{code:t,stdout:o}=await yt(a,["--clear-tier-ladder",e]),n=Ft(o);return t===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${e} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao restaurar tier: ${t?.message||String(t)}`}}}async function Cu(a,e,t){try{const{code:o,stdout:n}=await yt(a,["--qualify-model",e,t]),r=Ft(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||e),provider:String(r.provider||t),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:e,provider:t,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:e,provider:t,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const Li={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},Oi=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],Di="nexusmind_vip_policy_v1",Nu="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",Ln=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],Eo=["OrgFy Iris","OrgFy Bento","Conselho *"],On=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],Dn={version:1,vipModels:[...Ln],blockedModels:[],vipAgentPatterns:[...Eo],vipFallbackChain:[...On],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function bt(a){return String(a||"").trim().toLowerCase()}function ot(a){const e=new Set,t=[];for(const o of a){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();e.has(r)||(e.add(r),t.push(n))}return t}function Mu(a,e){const t=bt(a);return t?e==="nexusmind_anthropic"?!0:t==="gpt-6.1-terra"||t.startsWith("claude-opus")||t.startsWith("claude-sonnet-5")||t==="claude-sonnet-4-6"||t.startsWith("gpt-6")||t.startsWith("gpt-5"):!1}function aa(){var a,e,t,o;try{const n=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Di);if(!n){const i=[];try{const l=(o=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:o.call(t,"nexusmind_routing_policy");if(l){const d=JSON.parse(l);Array.isArray(d?.autoAssignBlocked)&&i.push(...d.autoAssignBlocked.map(String))}}catch{}return{...Dn,blockedModels:ot(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?ot(r.vipModels):[...Ln],blockedModels:Array.isArray(r?.blockedModels)?ot(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?ot([...r.vipAgentPatterns,"OrgFy Bento"]):[...Eo],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?ot(r.vipFallbackChain):[...On],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?ot(r.explicitAutoOverrides):[]}}catch{return{...Dn}}}async function no(a,e,t){var o,n,r,i;const l={version:1,vipModels:ot(e.vipModels||[]),blockedModels:ot(e.blockedModels||[]),vipAgentPatterns:ot(e.vipAgentPatterns||Eo),vipFallbackChain:ot(e.vipFallbackChain||On),autoProtectAnthropic:e.autoProtectAnthropic!==!1,explicitAutoOverrides:ot(e.explicitAutoOverrides||[])};let d=Array.isArray(t)?ot(t):[];if(!Array.isArray(t))try{const u=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(u){const f=JSON.parse(u);Array.isArray(f)&&(d=ot(f.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,Di,JSON.stringify(l))}catch{}const s={updatedAt:new Date().toISOString(),vipModels:l.vipModels,blockedModels:ot([...l.blockedModels,...d]),disabledModels:d,vipPolicy:l},c=JSON.stringify(s,null,2)+`
`,p=a?.host;let m=!1;if(typeof p?.writeFile=="function")try{await p.writeFile(Nu,c),m=!0}catch{}if(!m&&typeof p?.spawn=="function")try{const u=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await p.spawn("python",{args:[u]})).exited}catch{}}function oa(a,e=Dn){const t=bt(a);if(!t)return!1;for(const o of e.vipAgentPatterns||Eo){const n=bt(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(t.startsWith(r)||t.includes(r)))return!0}else if(t===n||t.includes(n))return!0}}return!1}function Ia(a,e,t,o){const n=bt(a);return!n||(o||[]).some(r=>bt(r)===n)||(t.blockedModels||[]).some(r=>bt(r)===n)?"blocked":(t.explicitAutoOverrides||[]).some(r=>bt(r)===n)?"auto":(t.vipModels||[]).some(r=>bt(r)===n)||t.autoProtectAnthropic&&e==="nexusmind_anthropic"?"vip":"auto"}function Uo(a,e,t){const o=bt(e),n=d=>(d||[]).filter(s=>bt(s)!==o),r=n(a.vipModels),i=n(a.blockedModels),l=n(a.explicitAutoOverrides);return t==="vip"?r.push(e):t==="blocked"?i.push(e):l.push(e),{...a,vipModels:ot(r),blockedModels:ot(i),explicitAutoOverrides:ot(l)}}function En(a,e){let t={...a,autoProtectAnthropic:!0,vipModels:ot([...a.vipModels,...Ln])};for(const o of e||[])Mu(o.id,o.primaryGroup)&&(t=Uo(t,o.id,"vip"));return t}function qo(a,e){const t=String(e||"").trim();if(!t)return a;const o=bt(t);return(a.vipAgentPatterns||[]).some(n=>bt(n)===o)?{...a,vipAgentPatterns:a.vipAgentPatterns.filter(n=>bt(n)!==o)}:{...a,vipAgentPatterns:ot([...a.vipAgentPatterns,t])}}function Bo(a){if(!Array.isArray(a))return[];const e=new Set,t=[];for(const o of a){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;e.has(i)||(e.add(i),t.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return t}function Ei(a){const e=(a&&typeof a=="object"?a.tierFallbackGroups:null)||{};return{"tier/vip-iris":Bo(e["group/vip-iris"]),"tier/diretoria":Bo(e["group/vip-leadership"]),manualTierGroups:Array.isArray(a?.manualTierGroups)?a.manualTierGroups.map(String):[],updatedAt:typeof a?.updatedAt=="string"?a.updatedAt:void 0}}function Ui(a,e,t){const o=a&&typeof a=="object"?{...a}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Bo(t).map(l=>({...l,manual:!0}));n[e]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(e),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function qi(a,e){const t=String(a||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of t){let i=r,l="";const d=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(d)i=d[1].trim(),l=d[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,p]=r.split("@",2);i=c.trim(),l=p.trim()}if(!i)continue;l||(l=String(e(i)||"nexusmind_openai").trim()),l.startsWith("nexusmind_")||(l=`nexusmind_${l}`);const s=i.toLowerCase();o.has(s)||(o.add(s),n.push({model:i,provider:l,manual:!0}))}return n}async function Bi(a){const e=a?.host;if(typeof e?.readFile=="function")for(const t of Oi)try{const o=await e.readFile(t);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof e?.spawn=="function")try{const t=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await e.spawn("python",{args:[t],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function Ri(a){const e=await Bi(a);return e?Ei(e):null}async function ji(a,e,t){const o=Li[e],n=Bo(t).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${e}.`,groupKey:o};const r=a?.host;if(typeof r?.spawn=="function"){const i=await Pi(a,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await Bi(a)||{},l=Ui(i,o,n);return await r.writeFile(Oi[1],JSON.stringify(l,null,2)+`
`),{ok:!0,message:`Escada ${e} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const Ro=48e3;function Ki(a,e=Ro){const t=String(a??""),o=Math.max(256,Math.floor(Number(e)||Ro));if(t.length<=o)return t;const n=m=>`

[... ${m} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(t.length),i=Math.max(64,o-r.length),l=Math.floor(i*.4),d=i-l,s=Math.max(0,t.length-l-d),c=n(s),p=t.slice(0,l)+c+t.slice(t.length-d);return p.length<=o?p:p.slice(0,o)}function Bt(a){const e=String(a||"").trim().toLowerCase();return e.includes(":free")||e.includes("-free")||e.includes("/free")||e.endsWith("free")||e.startsWith("pol/")||e.startsWith("pollinations/")}function st(a){const e=String(a||"").trim().toLowerCase();return e?e==="haiku"||e==="flash"||e==="nex-n2-pro"||e==="grok-4.5"||e==="grok-4.5-latest"||e.startsWith("pol/")||e.startsWith("pollinations/")||e.includes("pol/community/")||e.includes("pollinations/community/")||e.includes("gemini-3.8-flash-medium")||e.includes("gemini-4-hydrogen-medium")||e.includes("mistral-large-4-1t-a52b")||e.includes("gemini-3-pro-low")||e.includes("gemini-3-pro-high")||e.includes("claude-sonnet-5-5")||e.includes("claude-opus-5-5")||e.includes("minimax-m3.1-flash")||e.startsWith("auto/")||e.includes("tab_flash")||e.includes("tab_jump")||e.includes("autocomplete")||e.includes("fim-")||e.includes("embedding")||e.includes("rerank")||e.includes("whisper")||e.includes("tts")||e.includes("imagen")||e.includes("-image")||e.includes("dall-e")||e.includes("moderation")||e.includes("safety-guard")||e.endsWith(":batch"):!0}function jo(a,e){const t=String(a||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(t)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(t)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(t)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(t)&&(o=58),e==="decision"||e==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(t)?n=95:/(sonnet|mistral-large)/.test(t)?n=70:/(opus|thinking|r1)/.test(t)&&(n=35):e==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(t)?n=95:/(pro|opus|flash)/.test(t)&&(n=75):e==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(t)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(t)?n=82:/(nano|tiny|mini|lite)/.test(t)&&(n=25):e==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(t)?n=98:/(sonnet|pro|grok-4)/.test(t)&&(n=75)),{capability:o,tierMatch:n}}function Au(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,"nexusmind_disabled_models");if(!t)return new Set;const o=JSON.parse(t);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function Wi(a,e,t){const o=a?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=t.platformKey==="anthropic"||t.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":t.defaultKey,Authorization:`Bearer ${t.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${t.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},l=Date.now();try{const d=n?{model:e,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:e,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},s=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(d),timeoutMs:9e3}),c=Date.now()-l;return s?.status>=200&&s?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${s?.status??"err"}`}}catch(d){return{online:!1,latencyMs:Date.now()-l,error:String(d?.message||d).slice(0,100)}}}async function ro(a,e,t={}){var o,n;const r=t.tier||"tier2_balanced";let i={};try{const h=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");h&&(i=JSON.parse(h)||{})}catch{}const l=!!t.is_vip,d=l?!1:t.prefer_free!==void 0?!!t.prefer_free:!!i.forceFree,s=l?!0:t.avoid_free!==!1&&!d,c=Math.max(1,Math.min(8,Number(t.max_probes||5))),p=Au(),m=new Set((i.autoAssignBlocked||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean)),u=new Set([...(t.exclude_models||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean),...m]),f=a?.host,x=new Map;if(typeof f?.request=="function"&&await Promise.all(Object.values(e).filter(h=>!!h.defaultKey).map(async h=>{try{const S=await f.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${h.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(S?.status>=200&&S?.status<300&&S!=null&&S.body){const b=JSON.parse(S.body);for(const k of Array.isArray(b?.data)?b.data:[]){const w=String(k?.id||"").trim();!w||st(w)||p.has(w)||u.has(w.toLowerCase())||x.has(w)||x.set(w,{id:w,group:h})}}}catch{}})),x.size===0)for(const h of Object.values(e))!p.has(h.defaultModel)&&!u.has(h.defaultModel.toLowerCase())&&x.set(h.defaultModel,{id:h.defaultModel,group:h});let v=Array.from(x.values());if(d){const h=v.filter(S=>Bt(S.id));h.length>0&&(v=h)}else if(s){const h=v.filter(S=>!Bt(S.id));h.length>0&&(v=h)}const g=v.map(h=>{const{capability:S,tierMatch:b}=jo(h.id,r),k=b*.65+S*.35;return{...h,capability:S,tierMatch:b,preScore:k}}).sort((h,S)=>S.preScore-h.preScore).slice(0,c),_=await Promise.all(g.map(async h=>{const S=await Wi(a,h.id,h.group),b=r==="decision"||r==="tier1_fast"?8:3.5,k=S.latencyMs!==null?Math.min(35,S.latencyMs/1e3*b):35,w=S.online?Number((h.preScore-k).toFixed(2)):-1;return{model:h.id,group:h.group.id,platform:h.group.platformKey,tierMatch:h.tierMatch,capabilityScore:h.capability,latencyMs:S.latencyMs,combinedScore:w,online:S.online,isFree:Bt(h.id),error:S.error}}));_.sort((h,S)=>h.online!==S.online?h.online?-1:1:S.combinedScore!==h.combinedScore?S.combinedScore-h.combinedScore:(h.latencyMs??999999)-(S.latencyMs??999999));const T=_.find(h=>h.online)||null;return{ok:!!T,tier:r,selectedModel:T?.model||null,selectedGroup:T?.group||null,selectedPlatform:T?.platform||null,selectedLatencyMs:T?.latencyMs??null,selectedScore:T?.combinedScore??null,candidatesTested:_.length,ranking:_,message:T?`Melhor modelo para '${r}': ${T.model} (${T.group}, ${T.latencyMs}ms, score ${T.combinedScore}).`:`Nenhum dos ${_.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function Gi(a,e,t){var o,n,r;const i=t.is_vip??oa(t.agente,aa()),l=await ro(a,e,{...t,is_vip:i});if(!l.ok||!l.selectedModel)return{...l,applied:!1,agentKey:null,previousModel:null};const d=a?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...s.running||[],...s.agents||[]],p=String(t.agente||"").trim().toLowerCase(),m=c.find(x=>String(x?.key||"").toLowerCase()===p||String(x?.name||"").toLowerCase()===p||String(x?.name||"").toLowerCase().includes(p));if(!m||typeof d?.save!="function")return{...l,applied:!1,agentKey:m?.key||null,previousModel:((n=m?.config)==null?void 0:n.model)||null,message:`${l.message} (Agente '${t.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const u=((r=m?.config)==null?void 0:r.model)||null,f={...m.config&&typeof m.config=="object"?m.config:{},model:l.selectedModel,provider:l.selectedGroup||"nexusmind_antigravity"};return await d.save(m.key,{config:f}),{...l,applied:!0,agentKey:m.key,previousModel:u,message:`Agente '${m.name||m.key}' atualizado de '${u||"padr\xE3o"}' para '${l.selectedModel}' (${l.selectedGroup}, ${l.selectedLatencyMs}ms).`}}const Vi="nexusmind_decisions_config_v1",Tu="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function Un(a){var e,t;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,Vi);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),l=i&&!st(i)?i:o.primaryModel,d=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(p=>String(p||"").trim()).filter(p=>!!p&&!st(p)&&p!=="gpt-6.1-terra"&&p!=="grok-4.1-fast"):[],s=d.length>0?d:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:l,fallbackModels:s,autoRankFallback:c}}catch{return o}}function $u(a,e){var t,o;try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,Vi,JSON.stringify(e))}catch{}try{const n=a?.host;typeof n?.writeFile=="function"&&n.writeFile(Tu,JSON.stringify(e,null,2))}catch{}}function Hi(a,e,t){const o=String(a||"").toLowerCase(),n=Object.values(e),r=i=>n.find(l=>l.platformKey===i&&l.defaultKey)||n.find(l=>l.platformKey===i);if(o.includes("grok")){const i=e.nexusmind_grok||r("grok");if(i)return i}if(o.includes("claude")){const i=e.nexusmind_anthropic||r("anthropic");if(i)return i}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const i=e.nexusmind_antigravity||r("antigravity");if(i)return i}if(o.includes("gemini")){const i=e.nexusmind_gemini||r("gemini")||e.nexusmind_antigravity||r("antigravity");if(i)return i}return e.nexusmind_openai?e.nexusmind_openai:n.find(i=>!!i.defaultKey)||t}function Iu(a){var e,t,o,n;const r=new Set;for(const i of Object.values(a))i!=null&&i.defaultModel&&!st(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,"nexusmind_model_ranking");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l?.models)?l.models:[])d!=null&&d.model&&!st(d.model)&&d?.online!==!1&&!(d!=null&&d.isDisabled)&&!Bt(d.model)&&r.add(String(d.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l)?l:[])d!=null&&d.id&&!st(d.id)&&!Bt(d.id)&&r.add(String(d.id))}}catch{}return Array.from(r)}function zu(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,"nexusmind_model_ranking");if(!t)return[];const o=JSON.parse(t);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Bt(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function Ji(a,e){const t=e.nexusmind_antigravity||Object.values(e)[0],o=t?.defaultModel||"gemini-3.8-flash-medium",n=new Set,r=()=>{for(const d of Array.from(n))try{d()}catch{}},i=a?.react,l=i!=null&&i.createElement?function(){const d=i.createElement,[s,c]=i.useState(()=>Un()),[p,m]=i.useState(()=>Un().fallbackModels.join(", ")),[u,f]=i.useState(""),[x,v]=i.useState({busy:!1,text:""}),g=i.useMemo(()=>Iu(e),[]),_=(k,w)=>{c(k),m(k.fallbackModels.join(", ")),$u(a,k),r(),f(w)},T=()=>{const k=String(s.primaryModel||"").trim()||o,w=p.split(/[,\n]+/).map(C=>C.trim()).filter(C=>!!C&&C.toLowerCase()!==k.toLowerCase());_({primaryModel:k,fallbackModels:Array.from(new Set(w)),autoRankFallback:s.autoRankFallback},`Salvo: ${k} (+ ${w.length} fallback${w.length===1?"":"s"})`)},h=async()=>{v({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const k=await ro(a,e,{tier:"decision",max_probes:5});if(k.ok&&k.selectedModel){const w=k.ranking.filter(A=>A.online&&A.model!==k.selectedModel).map(A=>A.model),C=Array.from(new Set([...w,...s.fallbackModels])).filter(A=>A!==k.selectedModel);_({primaryModel:k.selectedModel,fallbackModels:C.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${k.selectedModel} (${k.selectedLatencyMs}ms)`),v({busy:!1,ok:!0,text:`Online: ${k.selectedModel} (${k.selectedLatencyMs}ms)`})}else v({busy:!1,ok:!1,text:k.message})}catch(k){v({busy:!1,ok:!1,text:`Erro ao testar: ${k?.message||k}`})}},S=async()=>{const k=String(s.primaryModel||"").trim()||o,w=Hi(k,e,t);v({busy:!0,text:`Pingando ${k} via ${w.id}...`});const C=await Wi(a,k,w);v({busy:!1,ok:C.online,text:C.online?`OK \xB7 ${k} respondeu em ${C.latencyMs}ms (${w.id})`:`FALHA \xB7 ${k} (${C.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},b={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return d("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),d("input",{type:"text",value:s.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:k=>{f(""),c({...s,primaryModel:k.target.value})},style:b}),d("select",{value:g.includes(s.primaryModel)?s.primaryModel:"",onChange:k=>{k.target.value&&(f(""),c({...s,primaryModel:k.target.value}))},style:{...b,cursor:"pointer"}},d("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...g.map(k=>d("option",{key:k,value:k},k)))),d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),d("input",{type:"text",value:p,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:k=>{f(""),m(k.target.value)},style:b})),d("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},d("input",{type:"checkbox",checked:s.autoRankFallback,onChange:k=>{f(""),c({...s,autoRankFallback:!!k.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),d("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},d("button",{type:"button",onClick:T,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),d("button",{type:"button",onClick:S,disabled:x.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:x.busy?"wait":"pointer"}},x.busy?"Testando...":"Testar Modelo"),d("button",{type:"button",onClick:h,disabled:x.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:x.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),u&&d("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},u),x.text&&d("div",{style:{fontSize:"11px",color:x.ok===!1?"#fca5a5":x.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},x.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>t!=null&&t.defaultKey?"ready":"needs-setup",subscribe:d=>(n.add(d),()=>{n.delete(d)}),...l?{Settings:l}:{},decide:async(d,s)=>{var c;const p=a?.host;if(typeof p?.request!="function")return{outcome:"failed",reason:"unavailable"};const m=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(d.questions||{}).map(([g,_])=>{var T;return _.type==="yes_no"?`- "${g}" (yes_no): ${_.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:_.type==="choice"?`- "${g}" (choice): ${_.instructions} | opcoes: ${JSON.stringify(_.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${g}" (score): ${_.instructions} | niveis 0..${(((T=_.levels)==null?void 0:T.length)||2)-1}: ${JSON.stringify(_.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",Ki(d.state,Ro)].join(`
`),u=async(g,_)=>{var T,h,S,b,k,w,C,A,N;if((T=s?.signal)!=null&&T.aborted)return{outcome:"failed",reason:"timeout"};const $=g.platformKey==="anthropic"||g.id==="nexusmind_anthropic",F=$?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",G=$?{"x-api-key":g.defaultKey,Authorization:`Bearer ${g.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${g.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},q=$?{model:_,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:m}]}:{model:_,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:m}]},L=await p.request({url:F,method:"POST",headers:G,body:JSON.stringify(q),timeoutMs:Math.min(5500,Math.max(2e3,Number(d.timeoutMs||5500)))});if(!L||L.status<200||L.status>=300||!L.body)return null;const M=JSON.parse(L.body),K=($?String(((b=(S=(h=M?.content)==null?void 0:h.find)==null?void 0:S.call(h,se=>se?.type==="text"))==null?void 0:b.text)||((w=(k=M?.content)==null?void 0:k[0])==null?void 0:w.text)||"").trim():String(((N=(A=(C=M?.choices)==null?void 0:C[0])==null?void 0:A.message)==null?void 0:N.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),O=K.indexOf("{"),Z=K.lastIndexOf("}"),I=O>=0&&Z>O?K.slice(O,Z+1):K,D=JSON.parse(I);if(!D||typeof D!="object")return null;const Y={};for(const[se,W]of Object.entries(d.questions||{})){const B=D[se];if(!B||typeof B!="object")return null;if(W.type==="yes_no"){const ne=Math.max(0,Math.min(1,Number(B.probability??(B.answer?1:0))));Y[se]={type:"yes_no",probability:Number.isFinite(ne)?ne:.5}}else if(W.type==="choice"){const ne=Object.keys(W.options||{}),P=ne.includes(String(B.choice))?String(B.choice):ne[0],J=Number(B.confidence??.8),Q=Number.isFinite(J)?Math.max(0,Math.min(1,J)):.8,le={};if(B.probabilities&&typeof B.probabilities=="object"){for(const[xe,E]of Object.entries(B.probabilities))if(ne.includes(xe)){const ie=Number(E);Number.isFinite(ie)&&(le[xe]=Math.max(0,Math.min(1,ie)))}}Object.keys(le).length===0&&P&&(le[P]=Q),Y[se]={type:"choice",choice:P,confidence:Q,probabilities:le}}else if(W.type==="score"){const ne=Array.isArray(W.levels)?W.levels.map(String):[],P=Math.max(1,ne.length-1),J=Number(B.score??0),Q=Number.isFinite(J)?Math.max(0,Math.min(P,J)):0,le=Number(B.confidence??.8),xe=Number.isFinite(le)?Math.max(0,Math.min(1,le)):.8,E={};if(B.probabilities&&typeof B.probabilities=="object")for(const[ie,ae]of Object.entries(B.probabilities)){const ee=Number(ae);if(!Number.isFinite(ee))continue;const ce=Math.max(0,Math.min(1,ee));if(/^\d+$/.test(ie)&&Number(ie)>=0&&Number(ie)<=P)E[ie]=ce;else{const Se=ne.findIndex(ke=>ke.toLowerCase()===ie.toLowerCase());Se>=0&&(E[String(Se)]=ce)}}Object.keys(E).length===0&&(E[String(Math.round(Q))]=xe),Y[se]={type:"score",score:Q,confidence:xe,probabilities:E}}}return{outcome:"answered",model:_,answers:Y}},f=Un(),x=[f.primaryModel,...f.fallbackModels,...f.autoRankFallback?zu():[],...Object.values(e).map(g=>g.defaultModel)].map(g=>String(g||"").trim()).filter(Boolean),v=Array.from(new Set(x)).slice(0,6);try{for(const g of v){if((c=s?.signal)!=null&&c.aborted)return{outcome:"failed",reason:"timeout"};const _=Hi(g,e,t);try{const T=await u(_,g);if(T)return T}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const Ko="https://nexusmind.digital/api/v1",Fu=`${Ko}/mcp`,qn="nm_api_cache_v2:";function Wo(a){if(!a)return!1;const e=a.trim();return e.startsWith("mcp_at_")||e.startsWith("mcp_")}function Xt(a){if(!a)return"";const e=[];for(const[t,o]of Object.entries(a))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;e.push(`${encodeURIComponent(t)}=${encodeURIComponent(n.map(String).join(","))}`)}else e.push(`${encodeURIComponent(t)}=${encodeURIComponent(String(o))}`);return e.length>0?`?${e.join("&")}`:""}function Xi(a,e){let t;try{t=a?JSON.parse(a):null}catch{return{ok:!1,error:{http_status:e,message:e>=200&&e<300?"Resposta JSON inv\xE1lida da API":`HTTP ${e}`}}}if(e<200||e>=300){const o=t&&typeof t.message=="string"&&t.message||t?.error&&typeof t.error.message=="string"&&t.error.message||`HTTP ${e}`;return{ok:!1,error:{http_status:e,message:o,code:typeof t?.code=="number"?t.code:void 0}}}if(t&&typeof t=="object"&&"code"in t){const o=Number(t.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:e,code:o,message:typeof t.message=="string"&&t.message?t.message:`Erro da API (code ${o})`}};if("data"in t)return{ok:!0,data:t.data}}return{ok:!0,data:t}}function Pu(a,e){var t,o,n,r,i,l,d;if(e<200||e>=300)return{ok:!1,error:{http_status:e,message:`MCP HTTP ${e}`}};let s=a.trim();if(s.startsWith("event:")||s.startsWith("data:")){const m=s.split(/\r?\n/).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(Boolean);m.length>0&&(s=m[m.length-1])}let c;try{c=JSON.parse(s)}catch{return{ok:!1,error:{http_status:e,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:e,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((t=c?.result)!=null&&t.isError){const m=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:e,message:String(m)}}}const p=(d=(l=(i=c?.result)==null?void 0:i.content)==null?void 0:l[0])==null?void 0:d.text;if(typeof p=="string"&&p.trim())try{const m=JSON.parse(p);if(m&&typeof m=="object")return"result"in m&&m.result&&typeof m.result=="object"&&"data"in m.result?{ok:!0,data:m.result.data}:"code"in m&&Number(m.code)!==0?{ok:!1,error:{http_status:e,code:Number(m.code),message:m.message||`MCP erro code ${m.code}`}}:"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}catch{return{ok:!1,error:{http_status:e,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const m=c.result.structuredContent;return m&&typeof m=="object"&&"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}return{ok:!1,error:{http_status:e,message:"Resposta MCP sem payload"}}}function Go(a,e=Date.now()){if(!a)return"sem data";const t=Date.parse(a);if(!Number.isFinite(t))return"sem data";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function Bn(a,e=Date.now()){var t,o,n;if(a.status==="live"){const r=Go(a.fetched_at,e),i=a.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(a.status==="stale"){const r=Go(a.fetched_at,e),i=(t=a.error)!=null&&t.http_status?` \xB7 HTTP ${a.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(a.status==="empty"){const r=Go(a.fetched_at,e);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=a.error)!=null&&o.http_status?`erro HTTP ${a.error.http_status}`:(n=a.error)!=null&&n.message?`erro: ${a.error.message}`:"indispon\xEDvel"}function Rn(a,e,t){const o=Qi(t);if(e&&o){const n=Yi(o,e);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:a}}return{status:"empty",data:null,fetched_at:null,source:"none",route:a}}function Qi(a){if(a!==void 0)return a;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function Yi(a,e){if(!a)return null;try{const t=a.getItem(`${qn}${e}`);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Lu(a,e,t){if(a)try{a.setItem(`${qn}${e}`,JSON.stringify(t))}catch{}}function Rt(a,e){const t=(e.baseUrl||Ko).replace(/\/+$/,""),o=e.mcpUrl||`${t}/mcp`,n=e.timeoutMs??1e4,r=e.now||(()=>new Date),i=e.userAgent||"BuzzDesktop/NexusMindPlugin-v2",l=Qi(e.storage);async function d(s){var c;const p=Xt(s.query),m=`${s.path}${p}`,u=`${t}${m}`,f=s.skipCache?null:Yi(l,s.cacheKey),x=b=>f?{status:"stale",data:f.data,fetched_at:f.fetched_at,source:"cache",route:m,error:b}:{status:"error",data:null,fetched_at:null,source:"none",route:m,error:b},v=(b,k)=>{const w=r().toISOString();if(!s.skipCache){const C=s.sanitizeForCache?s.sanitizeForCache(b):b;Lu(l,s.cacheKey,{data:C,fetched_at:w,source:k})}return{status:b==null||s.isEmpty&&s.isEmpty(b)?"empty":"live",data:b,fetched_at:w,source:k,route:m}};if(!((c=a?.host)!=null&&c.request))return x({http_status:null,message:"ctx.host.request indispon\xEDvel"});const g=await e.getToken(),_=typeof g=="string"?g.trim():"";if(!_)return x({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const T={Authorization:`Bearer ${_}`,Accept:"application/json","User-Agent":i};let h;s.method==="POST"&&s.body!==void 0&&(T["Content-Type"]="application/json",h=JSON.stringify(s.body));let S=null;try{const b=await a.host.request({url:u,method:s.method,headers:T,body:h,timeoutMs:n}),k=Xi(b.body,b.status);if(k.ok)return v(k.data,"rest");S=k.error}catch(b){S={http_status:null,message:b!=null&&b.message?String(b.message):"Erro de rede ao consultar NexusMind"}}if(s.mcpFallback&&(S.http_status===401||S.http_status===403)&&Wo(_)&&s.mcpFallback)try{const b=s.mcpFallback.buildArguments?s.mcpFallback.buildArguments():{},k=await a.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${_}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:s.mcpFallback.toolName,arguments:b}}),timeoutMs:n}),w=Pu(k.body,k.status);return w.ok?v(w.data,"mcp"):x(w.error)}catch(b){return x({http_status:S.http_status,message:b!=null&&b.message?String(b.message):S.message})}return x(S)}return{getUserProfile(){return d({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return d({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return d({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:s=>!Array.isArray(s?.platform_quotas)||s.platform_quotas.length===0})},getDashboardSnapshotV2(s){const c=Xt(s);return d({method:"GET",path:"/usage/dashboard/snapshot-v2",query:s,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return d({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(s){const c=Xt(s);return d({method:"GET",path:"/usage/dashboard/trend",query:s,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.trend)||p.trend.length===0})},getDashboardModels(s){const c=Xt(s);return d({method:"GET",path:"/usage/dashboard/models",query:s,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.models)||p.models.length===0})},getUsageStats(s){const c=Xt(s);return d({method:"GET",path:"/usage/stats",query:s,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>s?{query:s}:{}}})},listUsage(s){const c=Xt(s);return d({method:"GET",path:"/usage",query:s,cacheKey:`usage_list:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>s?{query:s}:{}}})},listUsageErrors(s){const c=Xt(s);return d({method:"GET",path:"/usage/errors",query:s,cacheKey:`usage_errors:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},listApiKeys(s){const c=Xt(s);return d({method:"GET",path:"/keys",query:s,cacheKey:`api_keys:${c||"default"}`,sanitizeForCache:p=>({...p,items:Array.isArray(p?.items)?p.items.map(({key:m,...u})=>u):[]}),isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},createApiKey(s){return d({method:"POST",path:"/keys",body:s,cacheKey:"api_keys_create",skipCache:!0})},listAvailableGroups(){return d({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getUserGroupRates(){return d({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:s=>!s||typeof s!="object"||Object.keys(s).length===0})},getApiKeysUsage(s){const c=[...s].sort((p,m)=>p-m);return d({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:s},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:p=>!(p!=null&&p.stats)||Object.keys(p.stats).length===0})},listAvailableChannels(){return d({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getSubscriptionsSummary(){return d({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:s=>!Array.isArray(s?.subscriptions)||s.subscriptions.length===0})},getChannelMonitorV2Snapshot(s){const c=Xt(s);return d({method:"GET",path:"/channel-monitor-v2/snapshot",query:s,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const za="buzz-agent:",na="n\xE3o atribu\xEDdo";function jn(a){if(typeof a!="string")return na;const e=a.trim();if(!e||!e.toLowerCase().startsWith(za))return na;const t=e.slice(za.length),o=t.indexOf(":");return(o===-1?t:t.slice(0,o)).trim().toLowerCase()||na}function io(a,e){if(!Array.isArray(a)||a.length===0)return null;const t=[...a].sort((i,l)=>i-l),o=t.length,n=Math.max(0,Math.min(o-1,Math.ceil(e/100*o)-1)),r=t[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function Vo(a){if(typeof a=="boolean"||a==null)return 0;const e=Number(a);return!Number.isFinite(e)||e<=0?0:Math.trunc(e)}function Zi(a){if(typeof a=="boolean"||a==null)return 0;const e=Number(a);return!Number.isFinite(e)||e<=0?0:e}function es(a){if(typeof a=="boolean"||a==null)return null;const e=Number(a);return!Number.isFinite(e)||e<0?null:e}function Kn(a){return Math.round(a*1e6)/1e6}function ts(a){if(!a||typeof a!="object")return!1;if(a.is_error===!0||typeof a.error=="string"&&a.error.trim().length>0||a.error&&typeof a.error=="object"&&Object.keys(a.error).length>0)return!0;const e=String(a.status||"").trim().toLowerCase();if(e==="error"||e==="failed"||e==="failure")return!0;for(const t of[a.status_code,a.http_status])if(typeof t=="number"&&Number.isFinite(t)&&t>=400)return!0;return!1}function as(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function os(a,e){a.requests+=1,ts(e)&&(a.errorCount+=1),a.inputTokens+=Vo(e.input_tokens),a.outputTokens+=Vo(e.output_tokens),a.cacheCreationTokens+=Vo(e.cache_creation_tokens),a.cacheReadTokens+=Vo(e.cache_read_tokens),a.actualCost+=Zi(e.actual_cost),a.totalCost+=Zi(e.total_cost);const t=es(e.duration_ms);t!==null&&a.durations.push(t);const o=es(e.first_token_ms);o!==null&&a.firstTokens.push(o)}function ns(a){const e=a.requests,t=a.errorCount,o=a.cacheCreationTokens+a.cacheReadTokens,n=a.inputTokens+a.outputTokens+o;return{requests:e,error_count:t,error_rate:e>0?Kn(t/e):0,tokens:{input:a.inputTokens,output:a.outputTokens,cache_creation:a.cacheCreationTokens,cache_read:a.cacheReadTokens,cache:o,total:n},actual_cost:Kn(a.actualCost),total_cost:Kn(a.totalCost),duration_ms:{p50:io(a.durations,50),p95:io(a.durations,95)},first_token_ms:{p50:io(a.firstTokens,50),p95:io(a.firstTokens,95)}}}function so(a){const e=new Map,t=as();let o=0,n=0;for(const l of a||[]){if(!l||typeof l!="object")continue;const d=jn(l.session_id);d===na?n+=1:o+=1;let s=e.get(d);s||(s=as(),e.set(d,s)),os(s,l),os(t,l)}const r=Array.from(e.entries()).map(([l,d])=>({agent:l,...ns(d)}));r.sort((l,d)=>d.actual_cost!==l.actual_cost?d.actual_cost-l.actual_cost:d.requests!==l.requests?d.requests-l.requests:l.agent<d.agent?-1:l.agent>d.agent?1:0);const i=ns(t);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const Wn="http://127.0.0.1:4199";function Ho(a,e){const t=String(a||"").trim().toLowerCase(),o=String(e||"").trim().toLowerCase();return t.startsWith("tier/")||o==="nexusmind_router"}function rs(a,e){if(Ho(a,e?.id))return{url:`${Wn}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const t=e?.id==="nexusmind_anthropic";return{url:t?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:t,groupId:e?.id||"nexusmind_openai"}}function lo(a,e){if(typeof e=="number"&&Number.isFinite(e)&&e>0)return e;const t=String(a||""),o=t.match(/\bHTTP\s*(\d{3})\b/i)||t.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function Gn(a,e,t){const o=lo(e,t),n=String(e||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(a!=="unknown"&&a!=="ok"){const i=o?`HTTP ${o} (${a})`:a;return!n||n.toLowerCase()===a?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function Ou(a,e,t){const o=String(a||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(e)&&!Number.isFinite(t))return null;const n=Math.max(0,Number(e||0)),r=Math.max(0,Number(t||0));if(n===0&&r===0)return null;let i=1,l=3;return o.includes("opus")?(i=15,l=75):o.includes("sonnet")?(i=3,l=15):o.includes("haiku")?(i=.8,l=4):o.includes("flash")?(i=.15,l=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,l=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,l=10):o.includes("grok")&&(i=.5,l=1.5),Number((n/1e6*i+r/1e6*l).toFixed(6))}const is="nexusmind_quality_bench_v1",Du="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",Eu="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function ss(a,e,t){const o=a?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(e,t),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(t))),r=`import base64, os; p=${JSON.stringify(e)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function Uu(a){const e=Object.values(a).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),t=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of e){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",l=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",d=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";t.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${l} | ${d} |`)}return t.join(`
`)+`
`}async function Vn(a,e){if(!e||Object.keys(e).length===0)return!1;const t=Uu(e);return ss(a,Eu,t)}function ka(a,e){const t=String(a||"").toLowerCase();return t.includes("weekly limit")||t.includes("limit")&&t.includes("resets")?"weekly_limit":t.includes("malformed_function_call")||t.includes("malformed function")||t.includes("invalid tool")||t.includes("tool_use")&&t.includes("invalid")?"malformed_tool":t.includes("stream ended")||t.includes("upstream response stream")||t.includes("unexpected eof")||t.includes("premature close")?"stream_cut":e===404||t.includes("resource not found")||t.includes("(404)")||t.includes("model not found")?"not_found":e===429||t.includes("429")||t.includes("rate limit")||t.includes("too many requests")||t.includes("quota")?"rate_limit":e===401||e===403||t.includes("unauthorized")||t.includes("invalid api key")||t.includes("forbidden")?"auth_error":t.includes("timeout")||t.includes("timed out")||t.includes("aborted")||t.includes("etimedout")?"timeout":typeof e=="number"&&e>=500||/\b50[0234]\b/.test(t)||t.includes("server error")||t.includes("bad gateway")?"server_error":"unknown"}function Fa(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,is);if(!t)return{};const o=JSON.parse(t);return o&&typeof o=="object"?o:{}}catch{return{}}}async function Hn(a,e){var t,o;try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,is,JSON.stringify(e))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(e).length,results:e},null,2);await ss(a,Du,n)}async function Jn(a,e,t){var o,n,r,i;const l=new Date().toISOString(),d=a?.host,s=rs(e,t),{url:c,isLocalRouter:p,isAnthropic:m,groupId:u}=s;if(p&&typeof d?.spawn!="function"&&typeof d?.request!="function")return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!p&&typeof d?.request!="function")return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const f=String(t?.defaultKey||"").trim(),x=p?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:m?{"x-api-key":t.defaultKey,Authorization:`Bearer ${t.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${t.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},v=m?{model:e,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:e,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},g=Date.now();try{let _=0,T="",h=null,S=0,b=null,k=null;if(p&&typeof d?.spawn=="function"){const L=await _u(a,e);_=L.status,S=L.latencyMs,b=((o=L.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,k=((n=L.headers)==null?void 0:n["x-nexusmind-provider"])||null,L.body&&typeof L.body=="object"?(h=L.body,T=JSON.stringify(L.body)):typeof L.body=="string"?T=L.body:L.error&&(T=L.error)}else{const L=await d.request({url:c,method:"POST",headers:x,body:JSON.stringify(v),timeoutMs:p?25e3:14e3});S=Date.now()-g,_=Number(L?.status||0),T=String(L?.body||"");const M=L?.headers||{};b=M["x-nexusmind-actual-model"]||M["X-NexusMind-Actual-Model"]||null,k=M["x-nexusmind-provider"]||M["X-NexusMind-Provider"]||null}if(!_||_<200||_>=300){const L=ka(T,_||void 0),M=!p&&(!f||/api_key_required/i.test(T))&&(_===401||L==="auth_error");return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:S,qualityScore:0,httpStatus:_||void 0,endpoint:c,resolvedModel:b,resolvedProvider:k,errorKind:M?"auth_error":L,errorMsg:M?"Chave local ausente para este grupo (cole a chave na aba Modelos)":`HTTP ${_||"err"} \xB7 ${T.slice(0,140)}`}}if(!h)try{h=JSON.parse(T)}catch{return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:S,qualityScore:0,httpStatus:_,endpoint:c,resolvedModel:b,resolvedProvider:k,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(h!=null&&h.error){const L=typeof h.error=="string"?h.error:JSON.stringify(h.error),M=ka(L,_);return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:S,qualityScore:0,httpStatus:_,endpoint:c,resolvedModel:b,resolvedProvider:k,errorKind:M,errorMsg:L.slice(0,140)}}let w=!1,C=!1;if(m){const L=Array.isArray(h?.content)?h.content:[],M=L.find(K=>K?.type==="tool_use"&&K?.name==="check_status");M&&M.input&&typeof M.input=="object"?(w=!0,C=!0):L.some(K=>K?.type==="text"&&String(K?.text||"").trim().length>0)&&(C=!0)}else{const L=(i=(r=h?.choices)==null?void 0:r[0])==null?void 0:i.message,M=(Array.isArray(L?.tool_calls)?L.tool_calls:[]).find(K=>{var O;return((O=K?.function)==null?void 0:O.name)==="check_status"});if(M)try{const K=typeof M.function.arguments=="string"?JSON.parse(M.function.arguments):M.function.arguments;K&&typeof K=="object"&&(w=!0,C=!0)}catch{w=!1,C=!0}else typeof L?.content=="string"&&L.content.trim().length>0&&(C=!0)}const A=Math.max(0,Math.min(25,Math.round(25-S/1e3*2.5))),N=(w?45:0)+(C?30:0)+A,$=h?.usage||{},F=Number($.input_tokens??$.prompt_tokens??0)||0,G=Number($.output_tokens??$.completion_tokens??0)||0,q=Ou(b||e,F,G);return{model:e,group:u,testedAt:l,online:!0,toolCallOk:w,streamOk:C,latencyMs:S,qualityScore:N,inputTokens:F,outputTokens:G,estimatedCostUsd:q,httpStatus:_,endpoint:c,resolvedModel:b,resolvedProvider:k,errorKind:"ok",...w?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(_){const T=Date.now()-g,h=String(_?.message||_),S=lo(h);return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:T,qualityScore:0,httpStatus:S,endpoint:c,errorKind:ka(h,S),errorMsg:h.slice(0,140)}}}async function uo(a,e,t){const o={...Fa()},n=e.length;let r=0;const i=[...e],l=async()=>{for(;i.length>0;){const d=i.shift();if(!d)break;const s=await Jn(a,d.model,d.group);o[d.model]=s,r+=1;try{t?.(r,n,s)}catch{}}};return await Promise.all([l(),l()]),await Hn(a,o),o}const ls="https://nexusmind.digital/api/v1/mcp/oauth/token",ds=90,us=600,ra="Sess\xE3o expirada. Clique em Conectar conta",cs="Conta NexusMind",Xn=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function co(a){if(!a||typeof a!="object")return null;const e=a.account&&typeof a.account=="object"?a.account:a,t=typeof e.id=="number"&&Number.isFinite(e.id)?e.id:void 0,o=typeof e.username=="string"&&e.username.trim().length>0?e.username.trim():void 0,n=typeof e.email=="string"&&e.email.trim().length>0?e.email.trim():void 0,r=typeof e.updated_at=="number"&&Number.isFinite(e.updated_at)?e.updated_at:void 0;return t===void 0&&!o&&!n?null:{...t!==void 0?{id:t}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function Qn(a,e){const t=[a?.username,a?.email,e?.username,e?.email];for(const o of t)if(typeof o=="string"&&o.trim().length>0)return o.trim();return cs}async function Yn(a){var e;if(!((e=a?.host)!=null&&e.readFile))return null;for(const t of Xn)try{const o=await a.host.readFile(t);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:t,data:r}}catch{}return null}async function Jo(a,e){var t,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(e,null,2);if((t=a?.host)!=null&&t.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await a.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of Xn)try{if((o=a?.host)!=null&&o.writeFile)return await a.host.writeFile(r,n),!0}catch{}return!1}function qu(a){var e;const t=a?.access_token||a?.token||((e=a?.token_data)==null?void 0:e.access_token);return typeof t=="string"?t.trim():""}function Xo(a){var e;const t=((e=a?.token_data)==null?void 0:e.refresh_token)||a?.refresh_token;return typeof t=="string"?t.trim():""}function Bu(a){var e;const t=a?.client_id||((e=a?.token_data)==null?void 0:e.client_id);return typeof t=="string"?t.trim():""}function Zn(a){var e;const t=[(e=a?.token_data)==null?void 0:e.updated_at,a?.updated_at,a?.started_at];for(const o of t){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function ps(a){var e;const t=((e=a?.token_data)==null?void 0:e.expires_in)??a?.expires_in,o=Number(t);return Number.isFinite(o)&&o>0?o:us}function Ru(a,e){if(a!==400&&a!==401)return!1;const t=String(e||"").trim();if(!t)return!1;try{const o=JSON.parse(t),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return t.toLowerCase().includes("invalid_grant")}function er(a,e={}){const t=e.tokenUrl||ls,o=e.proactiveMarginSec??ds,n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/NexusMindPlugin",i=e.now??(()=>Date.now());let l=null,d=null,s=!1,c=null;const p=new Set;async function m(){const b=await Yn(a),k=b?.data??null;if(k&&d){const w=Zn(k),C=Zn(d),A=Xo(k),N=Xo(d);return(w>C||A&&A!==N&&!p.has(A))&&(d=k),d}return k?(d=k,k):d}function u(b){if(!s||!b)return;const k=Xo(b);k&&k!==c&&!p.has(k)&&(s=!1,c=null)}async function f(b,k,w){var C,A;const N=co(b);if(!((C=a?.host)!=null&&C.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:N};const $=new URLSearchParams({grant_type:"refresh_token",refresh_token:k,client_id:w}).toString();try{const F=await a.host.request({url:t,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:$,timeoutMs:n});if(F.status>=200&&F.status<300&&F.body){let G=null;try{G=JSON.parse(F.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:F.status,refreshed:!1,account:N}}const q=typeof G?.access_token=="string"?G.access_token.trim():"";if(!q)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:F.status,refreshed:!1,account:N};const L=typeof G?.refresh_token=="string"&&G.refresh_token.trim().length>0?G.refresh_token.trim():k,M=typeof G?.expires_in=="number"&&G.expires_in>0?G.expires_in:ps(b),K=Math.floor(i()/1e3);L!==k&&p.add(k);const O={...b,status:"authorized",client_id:w,access_token:q,token:q,updated_at:K,token_data:{...b.token_data&&typeof b.token_data=="object"?b.token_data:{},access_token:q,refresh_token:L,expires_in:M,token_type:G?.token_type||((A=b?.token_data)==null?void 0:A.token_type)||"Bearer",updated_at:K},...N?{account:N}:{}};return await Jo(a,O),d=O,s=!1,c=null,{token:q,expired:!1,error:null,transientError:!1,httpStatus:F.status,refreshed:!0,account:N}}return Ru(F.status,F.body)?(p.add(k),s=!0,c=k,{token:null,expired:!0,error:ra,transientError:!1,httpStatus:F.status,refreshed:!1,account:N}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${F.status})`,transientError:!0,httpStatus:F.status,refreshed:!1,account:N}}catch(F){return{token:null,expired:!1,error:F!=null&&F.message?String(F.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:N}}}async function x(b={}){if(l)return l;const k=await m();u(k);const w=co(k);if(s)return{token:null,expired:!0,error:ra,transientError:!1,httpStatus:401,refreshed:!1,account:w};if(!k)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const C=qu(k),A=Xo(k),N=Bu(k),$=Zn(k),F=ps(k),G=Math.floor(i()/1e3),q=F-(G-$),L=typeof b.failedToken=="string"?b.failedToken.trim():"";if(b.force&&L&&C&&C!==L&&q>=o)return{token:C,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:w};const M=!!(A&&N),K=M&&q<o;if(!(b.force||K))return{token:C||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:w};if(!M)return{token:b.force?null:C||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:w};if(p.has(A))return{token:null,expired:s,error:s?ra:"Refresh token j\xE1 utilizado",transientError:!s,httpStatus:s?401:null,refreshed:!1,account:w};if(l)return l;const O=f(k,A,N).finally(()=>{l===O&&(l=null)});return l=O,O}async function v(b={}){return(await x(b)).token}async function g(b){if(!b||typeof b!="object")return!1;const k=typeof b.id=="number"&&Number.isFinite(b.id)?b.id:void 0,w=typeof b.username=="string"&&b.username.trim().length>0?b.username.trim():void 0,C=typeof b.email=="string"&&b.email.trim().length>0?b.email.trim():void 0;if(k===void 0&&!w&&!C)return!1;if(l)try{await l}catch{}const A=await m();if(!A||typeof A!="object")return!1;const N=co(A),$={...N?.id!==void 0?{id:N.id}:{},...N!=null&&N.username?{username:N.username}:{},...N!=null&&N.email?{email:N.email}:{},...k!==void 0?{id:k}:{},...w?{username:w}:{},...C?{email:C}:{},updated_at:Math.floor(i()/1e3)};if(N&&N.id===$.id&&N.username===$.username&&N.email===$.email)return!0;const F={...A,account:$},G=await Jo(a,F);return G&&(d=F),G}async function _(){const b=await m();return co(b)}async function T(b){var k;if(l)try{await l}catch{}const w=((k=await Yn(a))==null?void 0:k.data)||{},C=Math.floor(i()/1e3),A={...w.token_data&&typeof w.token_data=="object"?w.token_data:{},access_token:b.access_token,...b.refresh_token?{refresh_token:b.refresh_token}:{},...b.expires_in?{expires_in:b.expires_in}:{},updated_at:C},N={...w,status:"authorized",access_token:b.access_token,token:b.access_token,...b.client_id?{client_id:b.client_id}:{},...b.source?{source:b.source}:{},updated_at:C,token_data:A};s=!1,c=null,p.clear();const $=await Jo(a,N);return d=N,$}function h(){l=null,d=null,s=!1,c=null,p.clear()}function S(){return{expired:s,error:s?ra:null,inFlight:!!l}}return{getAccessToken:v,getAccessTokenResult:x,saveAccountIdentity:g,getSavedAccount:_,syncAuthorizedSession:T,reset:h,getState:S}}const Qo=new WeakMap;function Pt(a,e){if(a&&(typeof a=="object"||typeof a=="function")){let t=Qo.get(a);return t||(t=er(a,e),Qo.set(a,t)),t}return er(a,e)}function ms(a){if(a&&(typeof a=="object"||typeof a=="function")){const e=Qo.get(a);e&&e.reset(),Qo.delete(a)}}async function Qt(a){return Pt(a).getAccessToken()}const gs="https://api.nexusmind.digital/api/v1/mcp",po="nm_mcp_v1:",ju="nm_mcp_day_v1:",xt="Sess\xE3o expirada. Clique em Conectar conta",Ku="Sem medi\xE7\xE3o de sa\xFAde ainda",tr=6,Wu=5,Yo=100;function mo(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Pa(a,e){if(!a)return null;try{const t=a.getItem(e);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Zo(a,e,t){if(a)try{a.setItem(e,JSON.stringify(t))}catch{}}function fs(a,e){const t=String(e||"").trim(),o=t.toLowerCase();return a===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?xt:a===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":a&&a>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${a}).`:t||(a?`Falha na consulta MCP (HTTP ${a}).`:"Falha ao consultar NexusMind via MCP.")}function wa(a,e){if(a===401)return!0;const t=String(e||"").toLowerCase();return t.includes("invalid token")||t.includes("unauthorized")||t.includes("token expired")||t.includes("expired token")||t.includes("invalid_token")}function Gu(a,e){if(a===404||a===501)return!0;const t=String(e||"").toLowerCase();return t.includes("unknown tool")||t.includes("tool not found")||t.includes("method not found")||t.includes("not found: user_get_model_catalog")||t.includes("unrecognized tool")||t.includes("unsupported tool")}function St(a,e){return typeof e=="boolean"?e:Wo(a)}function ar(a){var e,t;const o=String(a||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const l=o.split(/\r?\n/).map(d=>d.trim()).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(d=>d.length>0&&d!=="[DONE]");for(let d=l.length-1;d>=0;d--)try{n=JSON.parse(l[d]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const l=String(((e=n.error)==null?void 0:e.message)||"Erro JSON-RPC no servidor MCP"),d=Number((t=n.error)==null?void 0:t.code)===401||wa(null,l);return{ok:!1,message:d?xt:l,isUnauthorized:d}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const l=(Array.isArray(r.content)?r.content.map(s=>s?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),d=wa(null,l);return{ok:!1,message:d?xt:l,isUnauthorized:d}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const l=r.content.find(d=>typeof d?.text=="string"&&d.text.trim().length>0);if(l)try{i=JSON.parse(l.text)}catch{i=l.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const l=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),d=i.code===401||wa(null,l);return{ok:!1,message:d?xt:l,isUnauthorized:d}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function or(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e||"").trim());if(!t||!o)return[];const n=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],l=864e5,d=366;for(let s=n,c=0;s<=r&&c<d;s+=l,c++){const p=new Date(s),m=p.getUTCFullYear(),u=String(p.getUTCMonth()+1).padStart(2,"0"),f=String(p.getUTCDate()).padStart(2,"0");i.push(`${m}-${u}-${f}`)}return i}function jt(a=Date.now()){const e=new Date(a);return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`}function nr(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a)return a}catch{}return"UTC"}function en(a,e={}){const t=nr(),o=e.timezone&&e.timezone!==t?e.timezone:"",n=[e.api_key_id?`k${e.api_key_id}`:"",e.group_id?`g${e.group_id}`:"",e.model?`m${e.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${ju}${n?`${n}:`:""}${a}`}function vs(a,e){const t=a!==void 0?a:mo();if(!t)return null;const o=or(e.start_date,e.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const l=en(i,e),d=Pa(t,l);d!=null&&d.data&&(n.push(d.data),(!r||d.fetched_at>r)&&(r=d.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function rr(a,e,t={},o=new Date().toISOString(),n="shared:daily_curve"){const r=a!==void 0?a:mo();if(!(!r||!Array.isArray(e)))for(const i of e){const l=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(l))continue;const d=en(l,t);Zo(r,d,{fetched_at:o,data:{...i,date:l},route:n})}}function hs(a,e){const t=a!==void 0?a:mo();return t?Pa(t,`${po}${e}`):null}function ir(a,e,t,o=new Date().toISOString(),n="shared:cache"){const r=a!==void 0?a:mo();r&&Zo(r,`${po}${e}`,{fetched_at:o,data:t,route:n})}async function tn(a,e,t){const o=Math.max(1,Math.floor(e||1)),n=new Array(a.length);let r=0;const i=Array.from({length:Math.min(o,a.length)},async()=>{for(;;){const l=r++;if(l>=a.length)break;n[l]=await t(a[l],l)}});return await Promise.all(i),n}function pe(a,e=0){const t=Number(a);return Number.isFinite(t)?t:e}function ys(a){const e=new Map;for(const t of a||[]){const o=String(t?.model||"").trim()||"desconhecido";let n=e.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},e.set(o,n));const r=pe(t?.input_tokens),i=pe(t?.output_tokens),l=pe(t?.cache_read_tokens),d=pe(t?.cache_creation_tokens),s=pe(t?.total_tokens,r+i+l+d),c=pe(t?.total_cost??t?.cost),p=pe(t?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=d,n.cache_read_tokens+=l,n.total_tokens+=s,n.cost+=c,n.actual_cost+=p}return Array.from(e.values()).sort((t,o)=>o.actual_cost!==t.actual_cost?o.actual_cost-t.actual_cost:o.requests!==t.requests?o.requests-t.requests:t.model.localeCompare(o.model))}function bs(a,e={}){var t;const o=new Map;for(const n of a||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,l=String(n?.group_name||((t=n?.group)==null?void 0:t.name)||"").trim()||(i!==null&&e[i]?e[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),d=i!==null?`id:${i}`:`name:${l.toLowerCase()}`;let s=o.get(d);s||(s={group_id:i,group_name:l,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(d,s));const c=pe(n?.input_tokens),p=pe(n?.output_tokens),m=pe(n?.cache_read_tokens),u=pe(n?.cache_creation_tokens),f=pe(n?.total_tokens,c+p+m+u),x=pe(n?.total_cost??n?.cost),v=pe(n?.actual_cost,x);s.requests+=1,s.total_tokens+=f,s.cost+=x,s.actual_cost+=v}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function xs(a,e=jt()){const t={};for(const o of a||[]){const n=Number(o?.api_key_id);if(!Number.isFinite(n)||n<=0)continue;t[n]||(t[n]={requests:0,tokens:0,cost:0,actual_cost:0,today_requests:0,today_actual_cost:0});const r=pe(o?.input_tokens),i=pe(o?.output_tokens),l=pe(o?.total_tokens,r+i),d=pe(o?.total_cost??o?.cost),s=pe(o?.actual_cost,d);t[n].requests+=1,t[n].tokens+=l,t[n].cost+=d,t[n].actual_cost+=s;const c=String(o?.created_at||"").trim();if(c&&e){const p=Date.parse(c);(Number.isFinite(p)?jt(p):c.slice(0,10))===e&&(t[n].today_requests+=1,t[n].today_actual_cost+=s)}}return t}function ks(a){return`amostra das \xFAltimas ${Math.max(0,Math.floor(a))} requisi\xE7\xF5es`}function _a(a){const e={};for(const[t,o]of Object.entries(a))o==null||o===""||(e[t]=o);return e}function Ct(a,e){const t=(e.mcpUrl||gs).replace(/\/+$/,""),o=e.storage!==void 0?e.storage:mo(),n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/2.3",i=e.now??(()=>Date.now()),l=e.sessionManager??Pt(a);let d=1;const s=async()=>{var p;const m=await e.getToken();if(typeof m=="string"&&m.trim().length>0)return m.trim();if((p=a?.host)!=null&&p.readFile){const u=await l.getAccessToken().catch(()=>null);if(typeof u=="string"&&u.trim().length>0)return u.trim()}return""};async function c(p,m={},u={}){var f,x;const v=`mcp:${p}`,g=u.cacheKey?`${po}${u.cacheKey}`:null,_=g&&!u.bypassCache?Pa(o,g):null,T=(b,k)=>{const w=fs(b,k),C=wa(b,k);return!C&&_?{status:"stale",data:_.data,fetched_at:_.fetched_at,source:"cache",route:v,error:{http_status:b,message:w}}:{status:"error",data:null,fetched_at:null,source:"none",route:v,error:{http_status:C?401:b,message:w}}};if(!((f=a?.host)!=null&&f.request))return T(null,"ctx.host.request indispon\xEDvel neste runtime");const h=async b=>{const k=d++;return a.host.request({url:t,method:"POST",headers:{Authorization:`Bearer ${b}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:k,method:"tools/call",params:{name:p,arguments:m}}),timeoutMs:n})};let S=await s();if(!S)return T(401,xt);try{let b=!1,k=await h(S);if((N=>{if(N.status===401)return!0;if(N.status>=200&&N.status<300){const $=ar(N.body);if(!$.ok&&$.isUnauthorized)return!0}return!1})(k)&&!b)if(b=!0,e.refreshToken){const N=await e.refreshToken(S).catch(()=>null);if(typeof N=="string"&&N.trim().length>0&&N.trim()!==S)S=N.trim(),k=await h(S);else return T(401,xt)}else{const N=await l.getAccessTokenResult({force:!0,failedToken:S}).catch(()=>null);if(N!=null&&N.expired)return T(401,xt);if(N!=null&&N.transientError)return T(N.httpStatus,N.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(N!=null&&N.token&&N.token!==S)S=N.token,k=await h(S);else return T(401,xt)}if(k.status===401)return T(401,xt);if(k.status<200||k.status>=300){let N=`HTTP ${k.status}`;try{const $=k.body?JSON.parse(k.body):null;N=((x=$?.error)==null?void 0:x.message)||$?.message||$?.error||N}catch{}return T(k.status,String(N))}const w=ar(k.body);if(!w.ok)return T(w.isUnauthorized?401:k.status,w.message);const C=u.transform?u.transform(w.data):w.data,A=new Date(i()).toISOString();return g&&Zo(o,g,{fetched_at:A,data:C,route:v}),u.isEmpty&&u.isEmpty(C)?{status:"empty",data:C,fetched_at:A,source:"mcp",route:v}:{status:"live",data:C,fetched_at:A,source:"mcp",route:v}}catch(b){return T(null,b!=null&&b.message?String(b.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:t,callTool:c,getProfile:async p=>{const m=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:p?.bypassCache,transform:u=>{const f=u!=null&&u.user&&typeof u.user=="object"?u.user:u||{};return{id:typeof f.id=="number"?f.id:void 0,username:f.username||f.name||void 0,email:f.email||void 0,balance:typeof f.balance=="number"?f.balance:void 0,role:f.role||void 0,status:f.status||void 0,allowed_groups:Array.isArray(f.allowed_groups)?f.allowed_groups:void 0,concurrency:typeof f.concurrency=="number"?f.concurrency:void 0}}});return m.status==="live"&&m.data&&l.saveAccountIdentity(m.data).catch(()=>{}),m},getDashboard:p=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:p?.bypassCache,transform:m=>{const u=m&&typeof m=="object"?m:{};return{total_api_keys:pe(u.total_api_keys),active_api_keys:pe(u.active_api_keys),total_requests:pe(u.total_requests),total_input_tokens:pe(u.total_input_tokens),total_output_tokens:pe(u.total_output_tokens),total_cache_creation_tokens:pe(u.total_cache_creation_tokens),total_cache_read_tokens:pe(u.total_cache_read_tokens),total_cache_tokens:pe(u.total_cache_tokens),total_tokens:pe(u.total_tokens),total_cost:pe(u.total_cost),total_actual_cost:pe(u.total_actual_cost,pe(u.total_cost)),today_requests:pe(u.today_requests),today_input_tokens:pe(u.today_input_tokens),today_output_tokens:pe(u.today_output_tokens),today_cache_creation_tokens:pe(u.today_cache_creation_tokens),today_cache_read_tokens:pe(u.today_cache_read_tokens),today_cache_tokens:pe(u.today_cache_tokens),today_tokens:pe(u.today_tokens),today_cost:pe(u.today_cost),today_actual_cost:pe(u.today_actual_cost,pe(u.today_cost)),average_duration_ms:pe(u.average_duration_ms),rpm:pe(u.rpm),tpm:pe(u.tpm)}}}),getUsageStats:async(p={},m)=>{const u=_a({api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream}),f=nr(),x=_a({...u,timezone:p.timezone&&p.timezone!==f?p.timezone:void 0}),v=`usage_stats:${JSON.stringify(x)}`,g=p.todayDateKey||jt(i());if(p.end_date&&p.end_date<g&&!(m!=null&&m.bypassCache)){const _=Pa(o,`${po}${v}`);if(_!=null&&_.data){const T=_.data;return{status:pe(T.total_requests)===0&&pe(T.total_tokens)===0&&pe(T.total_actual_cost)===0?"empty":"live",data:T,fetched_at:_.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(u).length>0?{query:u}:{},{cacheKey:v,bypassCache:m?.bypassCache,transform:_=>{const T=_&&typeof _=="object"?_:{},h=pe(T.total_cost??T.cost),S=pe(T.total_actual_cost??T.actual_cost,h);return{...T,total_requests:pe(T.total_requests??T.requests),total_input_tokens:pe(T.total_input_tokens??T.input_tokens),total_output_tokens:pe(T.total_output_tokens??T.output_tokens),total_cache_tokens:pe(T.total_cache_tokens??T.cache_tokens),total_tokens:pe(T.total_tokens??T.tokens),total_cost:h,total_actual_cost:S,average_duration_ms:pe(T.average_duration_ms??T.avg_duration_ms)}},isEmpty:_=>pe(_.total_requests)===0&&pe(_.total_tokens)===0&&pe(_.total_actual_cost)===0})},listUsage:(p={},m)=>{const u=Math.min(Yo,Math.max(1,Number(p.page_size||100))),f=_a({page:p.page??1,page_size:u,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream});return c("user_list_usage",{query:f},{cacheKey:`usage_list:${JSON.stringify(f)}`,bypassCache:m?.bypassCache,transform:x=>{const v=Array.isArray(x)?x:Array.isArray(x?.items)?x.items:Array.isArray(x?.data)?x.data:[],g=pe(x?.total,v.length),_=pe(x?.page_size,u)||u;return{items:v,total:g,page:pe(x?.page,Number(p.page||1)),page_size:_,pages:x?.pages!==void 0?pe(x.pages):Math.max(1,Math.ceil(g/_))}},isEmpty:x=>!Array.isArray(x.items)||x.items.length===0})},listApiKeys:(p={},m)=>{const u=Math.min(Yo,Math.max(1,Number(p.page_size||100))),f=_a({page:p.page??1,page_size:u,search:p.search,status:p.status,group_id:p.group_id});return c("user_list_api_keys",{query:f},{cacheKey:`api_keys:${JSON.stringify(f)}`,bypassCache:m?.bypassCache,transform:x=>{const v=Array.isArray(x)?x:Array.isArray(x?.items)?x.items:Array.isArray(x?.keys)?x.keys:Array.isArray(x?.data)?x.data:[],g=pe(x?.total,v.length),_=pe(x?.page_size,u)||u;return{items:v,total:g,page:pe(x?.page,Number(p.page||1)),page_size:_,pages:x?.pages!==void 0?pe(x.pages):Math.max(1,Math.ceil(g/_))}},isEmpty:x=>!Array.isArray(x.items)||x.items.length===0})},listGroups:p=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:p?.bypassCache,transform:m=>Array.isArray(m)?m:Array.isArray(m?.groups)?m.groups:Array.isArray(m?.items)?m.items:Array.isArray(m?.data)?m.data:[],isEmpty:m=>!Array.isArray(m)||m.length===0}),getPlatformQuotas:p=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:p?.bypassCache,transform:m=>{if(Array.isArray(m))return{platform_quotas:m,quotas:m};const u=m&&typeof m=="object"?m:{},f=Array.isArray(u.platform_quotas)?u.platform_quotas:Array.isArray(u.quotas)?u.quotas:Array.isArray(u.items)?u.items:[];return{...u,platform_quotas:f}}}),getModelCatalog:(p={},m)=>{const u=_a({if_none_match:p.if_none_match});return c("user_get_model_catalog",Object.keys(u).length>0?{query:u}:{},{bypassCache:m?.bypassCache??!0})},fetchDailyUsageCurve:async p=>{const m="mcp:user_get_usage_stats(daily_curve)",u=or(p.start_date,p.end_date);if(u.length===0)return{status:"empty",data:{trend:[],start_date:p.start_date,end_date:p.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:m};const f=p.todayDateKey||jt(i()),x=Math.min(tr,Math.max(1,Number(p.concurrency??tr)));let v=null,g=!1,_=!1,T=null,h=null;const S=await tn(u,x,async N=>{var $,F;const G=N<f,q=en(N,p);if(G&&!p.bypassCache){const I=Pa(o,q);if(I!=null&&I.data)return _=!0,(!h||I.fetched_at>h)&&(h=I.fetched_at),{ok:!0,point:I.data}}if(v)return{ok:!1,error:v};const L=_a({start_date:N,end_date:N,timezone:p.timezone,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model}),M=await c("user_get_usage_stats",{query:L},{bypassCache:!0});if(M.status==="error"){if((($=M.error)==null?void 0:$.http_status)===401?v=M.error:!T&&M.error&&(T=M.error),((F=M.error)==null?void 0:F.http_status)!==401){const I=Pa(o,q);if(I!=null&&I.data)return _=!0,{ok:!0,point:I.data}}return{ok:!1,error:M.error||{http_status:null,message:"Erro ao consultar dia"}}}const K=M.data||{},O={date:N,requests:pe(K.total_requests),input_tokens:pe(K.total_input_tokens),output_tokens:pe(K.total_output_tokens),cache_creation_tokens:pe(K.total_cache_creation_tokens),cache_read_tokens:pe(K.total_cache_read_tokens,pe(K.total_cache_tokens)),total_tokens:pe(K.total_tokens),cost:pe(K.total_cost),actual_cost:pe(K.total_actual_cost,pe(K.total_cost))},Z=M.fetched_at||new Date(i()).toISOString();return g=!0,(!h||Z>h)&&(h=Z),Zo(o,q,{fetched_at:Z,data:O,route:m}),{ok:!0,point:O}});if(v)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:v};const b=[];let k=0;for(const N of S)N.ok?b.push(N.point):k+=1;if(b.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:T||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const w={trend:b,start_date:p.start_date,end_date:p.end_date,granularity:"day"},C=b.some(N=>N.requests>0||N.total_tokens>0||N.actual_cost>0),A=h||new Date(i()).toISOString();return k>0&&!g?{status:"stale",data:w,fetched_at:A,source:"cache",route:m,error:T||void 0}:{status:C?"live":"empty",data:w,fetched_at:A,source:g?"mcp":_?"cache":"mcp",route:m,...T&&k>0?{error:T}:{}}},fetchPaginatedUsageLogs:async(p={},m={})=>{var u,f,x,v,g,_;const T="mcp:user_list_usage(paginated)",h=Math.min(Yo,Math.max(1,Number(p.pageSize??Yo))),S=Math.max(1,Number(p.maxPages??Wu)),b=O=>c("user_list_usage",{query:_a({page:O,page_size:h,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,stream:p.stream})},{cacheKey:`usage_list_p${O}_${h}_${p.start_date||""}_${p.end_date||""}_${p.model||""}_${p.api_key_id||""}_${p.group_id||""}`,bypassCache:p.bypassCache,transform:Z=>{const I=Array.isArray(Z)?Z:Array.isArray(Z?.items)?Z.items:Array.isArray(Z?.data)?Z.data:[],D=pe(Z?.total,I.length),Y=pe(Z?.page_size,h)||h;return{items:I,total:D,page:pe(Z?.page,O),page_size:Y,pages:Z?.pages!==void 0?pe(Z.pages):Math.max(1,Math.ceil(D/Y))}}}),k=[];let w=0,C=0,A=!1,N=null,$=!1;const F=await b(1);if(F.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:T,error:F.error};F.status==="stale"&&($=!0),F.fetched_at&&(N=F.fetched_at);const G=Array.isArray((u=F.data)==null?void 0:u.items)?F.data.items:[];k.push(...G),C=1,typeof((f=F.data)==null?void 0:f.total)=="number"&&F.data.total>w&&(w=F.data.total);const q=typeof((x=F.data)==null?void 0:x.pages)=="number"&&F.data.pages>0?F.data.pages:w>0?Math.ceil(w/h):null;if(G.length>=h&&S>1&&(q===null||q>1)){const O=q!==null?Math.min(S,q):S,Z=[];for(let I=2;I<=O;I++)Z.push(I);if(Z.length>0){const I=await tn(Z,tr,D=>b(D));for(let D=0;D<I.length;D++){const Y=I[D];if(Y.status==="error"){if(((v=Y.error)==null?void 0:v.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:T,error:Y.error};A=!0;break}Y.status==="stale"&&($=!0),Y.fetched_at&&(!N||Y.fetched_at>N)&&(N=Y.fetched_at);const se=Array.isArray((g=Y.data)==null?void 0:g.items)?Y.data.items:[];if(k.push(...se),C+=1,typeof((_=Y.data)==null?void 0:_.total)=="number"&&Y.data.total>w&&(w=Y.data.total),se.length<h)break}}}(w>k.length||q!==null&&q>S||C===S&&k.length>=S*h)&&(A=!0);const L=Math.max(w,k.length);L>k.length&&(A=!0);const M={items:k,total:L,pagesFetched:C,maxPages:S,pageSize:h,truncated:A,sampleSize:k.length,notice:A&&k.length>0?ks(k.length):null,byModel:ys(k),byGroup:bs(k,m),byApiKey:xs(k,jt(i())),byAgent:so(k)},K=N||new Date(i()).toISOString();return k.length===0?{status:"empty",data:M,fetched_at:K,source:$?"cache":"mcp",route:T}:{status:$?"stale":"live",data:M,fetched_at:K,source:$?"cache":"mcp",route:T}}}}function ws(a){const e=String(a||"").trim().toLowerCase();return e?e.includes("openai")?"OpenAI":e.includes("anthropic")||e.includes("claude")?"Claude":e.includes("antigravity")?"Antigravity":e.includes("gemini")?"Gemini":e.includes("grok")?"Grok":a.replace(/^nexusmind_/,""):"Roteador local"}function Vu(a){if(a.length===0)return null;const e=[...a].sort((t,o)=>t-o);return e[Math.floor(e.length/2)]}async function _s(a,e={}){const t=e.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const l=await oo(a),d=Array.isArray(l?.recent_events)?l.recent_events:[];for(const s of d){const c=String(s.provider||"nexusmind_router").trim()||"nexusmind_router";let p=n.get(c);p||(p={id:c,label:ws(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,p)),p.total+=1,Number(s.status)>=200&&Number(s.status)<300&&(p.ok+=1);const m=Number(s.latency_ms);Number.isFinite(m)&&m>0&&p.latencies.push(m)}}catch{}try{const l=e.qualityBench??Fa();for(const d of Object.values(l||{})){if(!d||typeof d!="object")continue;const s=String(d.group||"quality_bench").trim()||"quality_bench";let c=n.get(s);c||(c={id:s,label:ws(s),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(s,c)),c.total+=1,d.online&&d.toolCallOk!==!1&&(c.ok+=1),typeof d.latencyMs=="number"&&Number.isFinite(d.latencyMs)&&d.latencyMs>0&&c.latencies.push(d.latencyMs)}}catch{}const r=Array.from(n.values()).filter(l=>l.total>0).map(l=>({id:l.id,label:l.label,availabilityPct:Math.round(l.ok/l.total*1e3)/10,p50Ms:Vu(l.latencies),requests:l.total,source:l.source})).sort((l,d)=>d.requests-l.requests),i=new Date(t()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function Yt(a){if(typeof a!="string")return!1;const e=a.trim();return!(e.length<8||e.includes("***")||e.includes("...")||e.includes("\u2022\u2022"))}function Hu(){try{const a=new URL(Ko),e=a.hostname.startsWith("api.")?a.hostname:`api.${a.hostname}`;return`${a.protocol}//${e}`}catch{return"https://api.nexusmind.digital"}}const lt=Hu(),at=`${lt}/v1`,La=`${lt}/v1beta`,Ss=`${lt}/antigravity/v1beta`;function Oa(a){return`${a}_API_KEY`}const sr=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,piApi:"openai-responses",piBaseUrl:at,apiKeyEnv:Oa("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:lt,piApi:"anthropic-messages",piBaseUrl:lt,apiKeyEnv:Oa("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,nativeBaseUrl:La,piApi:"google-generative-ai",piBaseUrl:La,apiKeyEnv:Oa("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,nativeBaseUrl:Ss,piApi:"google-generative-ai",piBaseUrl:Ss,apiKeyEnv:Oa("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,piApi:"openai-completions",piBaseUrl:at,apiKeyEnv:Oa("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),Ju=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function Lt(a,e){const t=String(a||"").trim().toLowerCase();if(t==="claude")return"anthropic";if(t==="xai")return"grok";if(t==="google"||t==="google-ai"||t==="vertex-gemini")return"gemini";if(t)return t;const o=String(e||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function lr(a){return String(a||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function go(a,e){const t=Lt(a,e),o=sr[t];if(o)return o;const n=t==="custom"?String(e||"").trim()||"Grupo":t.charAt(0).toUpperCase()+t.slice(1),r=lr(t==="custom"?e||"custom":t).toUpperCase();return{platformKey:t,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,piApi:"openai-completions",piBaseUrl:at,apiKeyEnv:Oa(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function fo(a,e){const t=Lt(a.platform,a.name),o=Ju[t];if(o&&!e.has(o))return e.add(o),o;const n=lr(a.name||t),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!e.has(r))return e.add(r),r;const i=`${r}_${a.id}`;return e.add(i),i}function Xu(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"1x":`${Number(a.toFixed(2))}x`}function Cs(a){const e=Array.isArray(a.keys)?a.keys:[],t=a.rates&&typeof a.rates=="object"?a.rates:{},o=a.localKeys&&typeof a.localKeys=="object"?a.localKeys:{},n=new Map;for(const p of e)!p||typeof p.group_id!="number"||String(p.status||"active").toLowerCase()!=="active"||n.has(p.group_id)||n.set(p.group_id,p);const r=!!a.onlyKeyedGroups&&n.size>0,i=new Map;for(const p of Array.isArray(a.groups)?a.groups:[])if(p&&typeof p.id=="number"){if(r&&!n.has(p.id))continue;i.set(p.id,p)}for(const p of e)if(p!=null&&p.group&&typeof p.group.id=="number"){if(r&&!n.has(p.group.id))continue;i.has(p.group.id)||i.set(p.group.id,p.group)}const l={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},d=Array.from(i.values()).sort((p,m)=>{const u=l[Lt(p.platform,p.name)]??99,f=l[Lt(m.platform,m.name)]??99;return u!==f?u-f:String(p.name||"").localeCompare(String(m.name||""))}),s=new Set,c=[];for(const p of d){const m=fo(p,s),u=go(p.platform,p.name),f=n.get(p.id)||null,x=typeof o[m]=="string"?o[m].trim():"",v=typeof f?.key=="string"?f.key.trim():"",g=Yt(v)?v:Yt(x)?x:"",_=!!g,T=!!(f||_),h=String(p.name||u.label).trim()||u.label,S=T&&!_?`chave ${h} sem segredo neste computador`:null,b=String(p.status||"active").toLowerCase(),k=b==="active",w=k&&T;let C=null;k?T?S&&(C=S):C="Sem chave ativa vinculada a este grupo":C=`Grupo inativo na conta (${b})`;const A=t[String(p.id)],N=typeof A=="number"&&Number.isFinite(A)&&A>0?A:typeof p.rate_multiplier=="number"&&Number.isFinite(p.rate_multiplier)&&p.rate_multiplier>0?p.rate_multiplier:1,$=h.toLowerCase().startsWith("nexusmind")?h:`NexusMind ${h}`;c.push({id:m,groupId:p.id,platformKey:u.platformKey,platformLabel:u.label,groupName:h,displayName:$,description:String(p.description||"").trim()||`Grupo ${h} (${u.label}) via NexusMind Gateway`,logoKey:u.logoKey,accentToken:u.accentToken,accentSoftToken:u.accentSoftToken,accentBorderToken:u.accentBorderToken,rateMultiplier:N,subscriptionType:String(p.subscription_type||"standard"),isExclusive:!!p.is_exclusive,status:b,hasActiveKey:T,hasLocalSecret:_,missingSecretWarning:S,enabled:w,disabledReason:C,activeKeyId:f?.id??null,activeKeyName:f?.name??null,defaultKey:g,defaultModel:u.defaultModel,defaultCtx:u.defaultCtx,defaultOut:u.defaultOut,engine:u.engine,baseUrl:u.baseUrl,nativeBaseUrl:u.nativeBaseUrl,piApi:u.piApi,piBaseUrl:u.piBaseUrl,apiKeyEnv:u.apiKeyEnv,isGenericPlatform:u.isGeneric,isOfflineFallback:!1})}return c}function dr(a={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(e=>{const t=go(e.platform,e.name),o=typeof a[e.id]=="string"?a[e.id].trim():"",n=Yt(o);return{id:e.id,groupId:null,platformKey:t.platformKey,platformLabel:t.label,groupName:e.name,displayName:`NexusMind ${e.name}`,description:`${e.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:t.logoKey,accentToken:t.accentToken,accentSoftToken:t.accentSoftToken,accentBorderToken:t.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,hasLocalSecret:n,missingSecretWarning:n?null:`chave ${e.name} sem segredo neste computador`,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:n?o:"",defaultModel:t.defaultModel,defaultCtx:t.defaultCtx,defaultOut:t.defaultOut,engine:t.engine,baseUrl:t.baseUrl,nativeBaseUrl:t.nativeBaseUrl,piApi:t.piApi,piBaseUrl:t.piBaseUrl,apiKeyEnv:t.apiKeyEnv,isGenericPlatform:t.isGeneric,isOfflineFallback:!0}})}function ur(a){const e={};for(const t of a)t!=null&&t.id&&(e[t.id]=t);return e}async function cr(a,e){var t;const o=await e.getToken(),n=St(o,e.preferMcp);let r,i,l=null;if(n){const f=Ct(a,{mcpUrl:e.mcpUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now?()=>e.now().getTime():void 0}),[x,v]=await Promise.all([f.listGroups(),f.listApiKeys({page:1,page_size:100})]);r=x,i=v}else{const f=Rt(a,{baseUrl:e.baseUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now}),[x,v,g]=await Promise.all([f.listAvailableGroups(),f.listApiKeys({page:1,page_size:100}),f.getUserGroupRates()]);r=x,i=v,l=g}const d=Array.isArray(r.data)?r.data:[],s=Array.isArray((t=i.data)==null?void 0:t.items)?i.data.items:[],c=l!=null&&l.data&&typeof l.data=="object"?l.data:null;if((r.status==="error"||r.status==="empty")&&d.length===0&&s.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_api_keys":"/groups/available",error:r.error||i.error};const p=e.onlyKeyedGroups!==void 0?e.onlyKeyedGroups:s.length>0,m=Cs({groups:d,keys:s,rates:c,localKeys:e.localKeys,onlyKeyedGroups:p}),u=r.status==="stale"||i.status==="stale";return{status:m.length===0?"empty":u?"stale":"live",data:m,fetched_at:r.fetched_at||i.fetched_at||(e.now?e.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_api_keys":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function Ns(a){const e={};for(const t of a)t!=null&&t.id&&(e[t.id]={id:t.id,groupName:t.groupName,platform:t.platformKey,engine:t.engine,api_key_env:t.apiKeyEnv,base_url:t.baseUrl,...t.nativeBaseUrl?{native_base_url:t.nativeBaseUrl}:{},display_name:t.displayName,description:t.description,default_ctx:t.defaultCtx,default_out:t.defaultOut,default_model:t.defaultModel,pi_api:t.piApi,pi_baseUrl:t.piBaseUrl,rate_multiplier:t.rateMultiplier,enabled:t.enabled,has_active_key:t.hasActiveKey,has_local_secret:t.hasLocalSecret,missing_secret_warning:t.missingSecretWarning});return e}const Ms=`
import json, os, sys

raw = sys.argv[1] if len(sys.argv) > 1 else "{}"
updates = json.loads(raw)
if not isinstance(updates, dict) or not updates:
    sys.exit(0)

auth_path = os.environ.get("NEXUSMIND_AUTH_JSON_PATH") or os.path.expanduser("~/.buzz/.pi/auth.json")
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
for provider_id, secret in updates.items():
    pid = str(provider_id or "").strip()
    sec = str(secret or "").strip()
    if not pid or not sec:
        continue
    cur = data.get(pid)
    if not isinstance(cur, dict) or cur.get("key") != sec or cur.get("type") != "api_key":
        data[pid] = {"type": "api_key", "key": sec}
        changed = True

if changed or not os.path.exists(auth_path):
    tmp_path = auth_path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    os.chmod(tmp_path, 0o600)
    os.replace(tmp_path, auth_path)
    os.chmod(auth_path, 0o600)
`;function As(a,e){const t={};if(!Array.isArray(a)||!Array.isArray(e))return t;const o=new Map;for(const n of e)if(n&&typeof n.id=="number"&&Number.isFinite(n.id)&&typeof n.provider_id=="string"){const r=n.provider_id.trim();r&&o.set(n.id,r)}for(const n of a){if(!n||typeof n!="object"||String(n.status??"active").trim().toLowerCase()!=="active")continue;const r=typeof n.group_id=="number"&&Number.isFinite(n.group_id)?n.group_id:null;if(r===null)continue;const i=o.get(r);if(!i)continue;const l=typeof n.key=="string"?n.key.trim():"";l&&(t[i]||(t[i]=l))}return t}function pr(a,e){const t={};if(!e)return t;const o=a||{};for(const[n,r]of Object.entries(e)){const i=typeof r=="string"?r.trim():"";!n||!i||o[n]!==i&&(t[n]=i)}return t}async function vo(a,e){var t;const o={};for(const[i,l]of Object.entries(e||{})){const d=String(i||"").trim(),s=typeof l=="string"?l.trim():"";d&&s&&(o[d]=s)}const n=Object.keys(o);if(n.length===0)return{written:0,providers:[]};if(!((t=a?.host)!=null&&t.spawn))throw new Error("ctx.host.spawn indispon\xEDvel para gravar segredos locais com 0600");const r=await a.host.spawn("python",{args:[Ms,JSON.stringify(o)]});return r&&r.exited&&await r.exited,{written:n.length,providers:n}}async function Ts(a){var e;const{apiClient:t,group:o,saveLocalKeys:n}=a,r=String(a.keyName||`Buzz ${o.name}`).trim()||`Buzz Grupo ${o.id}`,i=await t.createApiKey({name:r,group_id:o.id});if(i.status!=="live"||!i.data)return{ok:!1,providerId:o.provider_id,groupId:o.id,error:((e=i.error)==null?void 0:e.message)||`Falha ao criar chave para ${o.name}`};const l=typeof i.data.key=="string"?i.data.key.trim():"";return l?(await n({[o.provider_id]:l}),{ok:!0,keyId:i.data.id,keyName:i.data.name||r,providerId:o.provider_id,groupId:o.id}):{ok:!1,providerId:o.provider_id,groupId:o.id,error:"A API criou a chave, mas n\xE3o retornou o segredo."}}const mr="nm_model_catalog_snapshot_v1",$s=5*60*1e3,Is=10*60*1e3,Da="chave sem segredo neste computador",zs="o Pi v\xEA as mudan\xE7as depois de reiniciar o Buzz";let gr=null;function ho(a){gr=a}function fr(){return gr}const Qu=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function Yu(a){if(typeof TextEncoder<"u")return new TextEncoder().encode(a);const e=[];for(let t=0;t<a.length;t++){let o=a.charCodeAt(t);o<128?e.push(o):o<2048?e.push(192|o>>6,128|o&63):e.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(e)}function Zu(a){const e=Yu(a),t=e.length*8,o=Math.ceil((e.length+9)/64)*64,n=new Uint8Array(o);n.set(e),n[e.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(t/4294967296),!1),r.setUint32(o-4,t>>>0,!1);let i=1779033703,l=3144134277,d=1013904242,s=2773480762,c=1359893119,p=2600822924,m=528734635,u=1541459225;const f=new Uint32Array(64);for(let x=0;x<o;x+=64){for(let w=0;w<16;w++)f[w]=r.getUint32(x+w*4,!1);for(let w=16;w<64;w++){const C=(f[w-15]>>>7|f[w-15]<<25)^(f[w-15]>>>18|f[w-15]<<14)^f[w-15]>>>3,A=(f[w-2]>>>17|f[w-2]<<15)^(f[w-2]>>>19|f[w-2]<<13)^f[w-2]>>>10;f[w]=f[w-16]+C+f[w-7]+A>>>0}let v=i,g=l,_=d,T=s,h=c,S=p,b=m,k=u;for(let w=0;w<64;w++){const C=(h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7),A=h&S^~h&b,N=k+C+A+Qu[w]+f[w]>>>0,$=(v>>>2|v<<30)^(v>>>13|v<<19)^(v>>>22|v<<10),F=v&g^v&_^g&_,G=$+F>>>0;k=b,b=S,S=h,h=T+N>>>0,T=_,_=g,g=v,v=N+G>>>0}i=i+v>>>0,l=l+g>>>0,d=d+_>>>0,s=s+T>>>0,c=c+h>>>0,p=p+S>>>0,m=m+b>>>0,u=u+k>>>0}return[i,l,d,s,c,p,m,u].map(x=>x.toString(16).padStart(8,"0")).join("")}function vr(a){if(a===null||typeof a!="object")return JSON.stringify(a);if(Array.isArray(a))return`[${a.map(t=>vr(t)).join(",")}]`;const e=a;return`{${Object.keys(e).sort().map(t=>`${JSON.stringify(t)}:${vr(e[t])}`).join(",")}}`}function hr(a){const e={keys:[...a.keys].sort((t,o)=>t.id-o.id).map(t=>({id:t.id,name:t.name,status:t.status,group_id:t.group_id,expires_at:t.expires_at})),groups:[...a.groups].sort((t,o)=>t.id-o.id||t.provider_id.localeCompare(o.provider_id)).map(t=>({id:t.id,provider_id:t.provider_id,name:t.name,platform:t.platform,rate_multiplier:t.rate_multiplier,has_key:t.has_key,has_local_secret:t.has_local_secret,accounts:t.accounts,models:[...t.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return Zu(vr(e))}function ia(a){if(a==null||a==="")return null;const e=Number(a);return Number.isFinite(e)?e:null}function yr(a,e=1){const t=Number(a);return Number.isFinite(t)&&t>0?t:e}function ec(a){const e=String(a||"").trim().toLowerCase();return e==="litellm"||e==="models.dev"||e==="openrouter"||e==="override"||e==="channel"||e==="none"?e:"none"}function tc(a,e){if(!a||typeof a!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:e};const t=ec(a.source),o=ia(a.input_per_mtok),n=ia(a.output_per_mtok),r=ia(a.cache_read_per_mtok),i=ia(a.cache_write_per_mtok),l=yr(a.effective_multiplier,e);return t==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:l}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:t,effective_multiplier:l}}function ac(a,e){const t=String(typeof a=="string"?a:a?.id||"").trim();if(!t)return null;const o=typeof a=="object"&&a!==null?a:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:t,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:tc(o.price,e),context_window:ia(o.context_window??o.contextWindow),max_output:ia(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function Fs(a){const e=new Map,t=new Map,o=new Map;if(!a)return{byProviderId:e,byGroupId:t,byKeyId:o};if(Array.isArray(a)){for(const n of a){const r=String(n?.secret||"").trim();r&&(n.providerId&&e.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&t.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:e,byGroupId:t,byKeyId:o}}for(const[n,r]of Object.entries(a)){const i=String(r||"").trim();i&&e.set(n.trim(),i)}return{byProviderId:e,byGroupId:t,byKeyId:o}}function Ps(a,e){if(e&&String(e).trim())return String(e).trim();const t=String(a||"").trim();return t?t.length<=10?`${t.slice(0,3)}\u2026`:`${t.slice(0,6)}\u2026${t.slice(-4)}`:""}function br(a,e={}){const t=e.nowIso||new Date().toISOString(),o=Fs(e.localKeys),n=Array.isArray(a?.keys)?a.keys:[],r=Array.isArray(a?.groups)?a.groups:[],i=new Set,l=new Map,d=[...r].sort((u,f)=>Number(u?.id??0)-Number(f?.id??0));for(const u of d){const f=Number(u?.id);if(!Number.isFinite(f))continue;const x=typeof u?.provider_id=="string"&&u.provider_id.trim()?u.provider_id.trim():null;if(x&&!i.has(x))i.add(x),l.set(f,x);else{const v=fo({id:f,name:String(u?.name||""),platform:String(u?.platform||"")},i);l.set(f,v)}}const s=n.filter(u=>u&&typeof u=="object").map(u=>{const f=Number(u.id),x=typeof u.group_id=="number"&&Number.isFinite(u.group_id)?u.group_id:null,v=x!==null?l.get(x):void 0,g=!!(o.byKeyId.has(f)||x!==null&&o.byGroupId.has(x)||v&&o.byProviderId.has(v));return{id:Number.isFinite(f)?f:0,name:String(u.name||"").trim()||`Chave #${f}`,status:String(u.status||"active").trim().toLowerCase(),key_hint:Ps(null,u.key_hint),group_id:x,expires_at:typeof u.expires_at=="string"?u.expires_at:null,has_local_secret:g}}),c=new Map;for(const u of s){if(u.group_id===null)continue;const f=c.get(u.group_id)||[];f.push(u),c.set(u.group_id,f)}const p=d.filter(u=>u&&typeof u=="object").map(u=>{const f=Number(u.id),x=String(u.name||"").trim()||`Grupo #${f}`,v=Lt(u.platform,x),g=l.get(f)||fo({id:f,name:x,platform:v},i),_=yr(u.rate_multiplier,1),T=c.get(f)||[],h=T.some(q=>q.status==="active"),S=typeof u.has_key=="boolean"?u.has_key:h,b=!!(o.byProviderId.has(g)||o.byGroupId.has(f)||T.some(q=>q.has_local_secret)),k=S&&!b,w=k?Da:null,C=Array.isArray(u.models)?u.models:[],A=new Map;for(const q of C){const L=ac(q,_);L&&!A.has(L.id)&&A.set(L.id,L)}const N=u.endpoints&&typeof u.endpoints=="object"?u.endpoints:{},$={openai:typeof N.openai=="string"&&N.openai.trim()?N.openai.trim():at,anthropic:typeof N.anthropic=="string"&&N.anthropic.trim()?N.anthropic.trim():lt,...typeof N.gemini=="string"&&N.gemini.trim()?{gemini:N.gemini.trim()}:v==="gemini"?{gemini:La}:{}},F=u.accounts&&typeof u.accounts=="object"?u.accounts:null,G=F?{active:Math.max(0,Number(F.active)||0),rate_limited:Math.max(0,Number(F.rate_limited)||0),error:Math.max(0,Number(F.error)||0)}:null;return{id:Number.isFinite(f)?f:0,provider_id:g,name:x,platform:v,rate_multiplier:_,has_key:S,has_local_secret:b,warning:w,needs_key_paste:k,endpoints:$,accounts:G,models:Array.from(A.values()).sort((q,L)=>q.id.localeCompare(L.id)),keys:T}}),m=(typeof a?.hash=="string"&&a.hash.trim()?a.hash.trim():"")||hr({keys:s,groups:p});return{generated_at:typeof a?.generated_at=="string"&&a.generated_at.trim()?a.generated_at.trim():t,synced_at:t,hash:m,source:e.source??"mcp",keys:s,groups:p}}function Ea(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function oc(a,e){return a.input_per_mtok!==e.input_per_mtok||a.output_per_mtok!==e.output_per_mtok||a.cache_read_per_mtok!==e.cache_read_per_mtok||a.cache_write_per_mtok!==e.cache_write_per_mtok||a.source!==e.source}function Ls(a,e){if(!a){const g=e.groups.map(S=>({id:S.id,providerId:S.provider_id,name:S.name,modelCount:S.models.length})),_=e.keys.map(S=>({id:S.id,name:S.name,groupId:S.group_id})),T=e.groups.reduce((S,b)=>S+b.models.length,0),h=e.groups.reduce((S,b)=>S+b.models.filter(k=>!k.available).length,0);return{hasChanges:g.length>0||_.length>0||T>0,affectsPi:T>0||g.length>0,groupsAdded:g,groupsRemoved:[],keysAdded:_,keysRemoved:[],groupDiffs:[],totalModelsAdded:T,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:h}}const t=new Map;for(const g of a.groups)t.set(g.id,g);const o=new Map;for(const g of e.groups)o.set(g.id,g);const n=new Map;for(const g of a.keys)n.set(g.id,g);const r=new Map;for(const g of e.keys)r.set(g.id,g);const i=[],l=[],d=[],s=[],c=[];for(const g of e.keys)n.has(g.id)||d.push({id:g.id,name:g.name,groupId:g.group_id});for(const g of a.keys)r.has(g.id)||s.push({id:g.id,name:g.name,groupId:g.group_id});let p=0,m=0,u=0,f=0;for(const g of e.groups){const _=t.get(g.id);if(!_){i.push({id:g.id,providerId:g.provider_id,name:g.name,modelCount:g.models.length}),p+=g.models.length,f+=g.models.filter(A=>!A.available).length;continue}const T=new Map;for(const A of _.models)T.set(A.id,A);const h=new Map;for(const A of g.models)h.set(A.id,A);const S=[],b=[],k=[],w=[],C=[];for(const A of g.models){const N=T.get(A.id);N?(oc(N.price,A.price)&&k.push({modelId:A.id,beforeInput:N.price.input_per_mtok,afterInput:A.price.input_per_mtok,beforeOutput:N.price.output_per_mtok,afterOutput:A.price.output_per_mtok}),N.available&&!A.available?w.push(A.id):!N.available&&A.available&&C.push(A.id)):(S.push(A.id),A.available||w.push(A.id))}for(const A of _.models)h.has(A.id)||b.push(A.id);(S.length>0||b.length>0||k.length>0||w.length>0||C.length>0)&&(c.push({groupId:g.id,providerId:g.provider_id,groupName:g.name,modelsAdded:S,modelsRemoved:b,priceChanges:k,becameUnavailable:w,becameAvailable:C}),p+=S.length,m+=b.length,u+=k.length,f+=w.length)}for(const g of a.groups)o.has(g.id)||(l.push({id:g.id,providerId:g.provider_id,name:g.name}),m+=g.models.length);const x=i.length>0||l.length>0||d.length>0||s.length>0||c.length>0,v=i.length>0||l.length>0||p>0||m>0||u>0||c.some(g=>g.becameUnavailable.length>0||g.becameAvailable.length>0);return{hasChanges:x,affectsPi:v,groupsAdded:i,groupsRemoved:l,keysAdded:d,keysRemoved:s,groupDiffs:c,totalModelsAdded:p,totalModelsRemoved:m,totalPriceChanges:u,totalUnavailable:f}}function Os(a){if(!a.hasChanges)return null;const e=[];for(const o of a.groupsAdded)e.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of a.groupsRemoved)e.push(`-grupo ${o.name}`);for(const o of a.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&e.push(`${o.groupName}: ${n.join(", ")}`)}if(e.length===0&&(a.keysAdded.length>0&&e.push(`+${a.keysAdded.length} ${a.keysAdded.length===1?"chave":"chaves"}`),a.keysRemoved.length>0&&e.push(`-${a.keysRemoved.length} ${a.keysRemoved.length===1?"chave":"chaves"}`)),e.length===0)return null;const t=e.slice(0,3).join(" \xB7 ")+(e.length>3?` (+${e.length-3})`:"");return a.affectsPi?`${t} \u2014 ${zs}`:t}function Ds(a,e={}){const t=[];for(const o of a.groups){if(!o.models||o.models.length===0)continue;const n=Lt(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||lt:o.endpoints.openai||at,l=o.models.filter(s=>s.available!==!1).map(s=>{const c={id:s.id,name:s.name||s.id};return typeof s.context_window=="number"&&Number.isFinite(s.context_window)&&s.context_window>0&&(c.contextWindow=s.context_window),typeof s.max_output=="number"&&Number.isFinite(s.max_output)&&s.max_output>0&&(c.maxTokens=s.max_output),typeof s.reasoning=="boolean"&&(c.reasoning=s.reasoning),Array.isArray(s.thinking_levels)&&s.thinking_levels.length>0&&(c.thinkingLevels=[...s.thinking_levels]),Array.isArray(s.input)&&s.input.length>0&&(c.input=[...s.input]),s.price.source!=="none"&&s.price.input_per_mtok!==null&&s.price.output_per_mtok!==null&&(c.cost={input:s.price.input_per_mtok,output:s.price.output_per_mtok,...s.price.cache_read_per_mtok!==null?{cacheRead:s.price.cache_read_per_mtok}:{},...s.price.cache_write_per_mtok!==null?{cacheWrite:s.price.cache_write_per_mtok}:{}}),typeof s.tier=="string"&&s.tier.trim()&&(c.tier=s.tier.trim()),c});if(l.length===0)continue;const d=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;t.push({id:o.provider_id,name:d,api:r,baseUrl:i,models:l})}return{version:1,generatedAt:a.generated_at,source:e.sourceVersion||"nexusmind-buzz-plugin",providers:t}}function Es(a){const e={};for(const t of a.groups){if(!t.models||t.models.length===0)continue;const o=go(t.platform,t.name),n=o.engine,r=n==="anthropic"?t.endpoints.anthropic||lt:t.endpoints.openai||at,i=t.models.filter(d=>d.available!==!1).map(d=>{const s={name:d.id};return typeof d.context_window=="number"&&Number.isFinite(d.context_window)&&d.context_window>0&&(s.context_limit=d.context_window),d.price.source!=="none"&&d.price.input_per_mtok!==null&&d.price.output_per_mtok!==null&&(s.input_token_cost=d.price.input_per_mtok/1e6,s.output_token_cost=d.price.output_per_mtok/1e6),s});if(i.length===0)continue;const l=t.name.toLowerCase().startsWith("nexusmind")?t.name:`NexusMind ${t.name}`;e[`custom_${t.provider_id}`]={name:`custom_${t.provider_id}`,engine:n,display_name:l,description:`Grupo ${t.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return e}function nc(a,e={}){return async({piCatalog:t,gooseProviders:o})=>{var n;if(!((n=a?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(e.piAgentDir||"~/.pi/agent/extensions/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=e.gooseConfigDir||"~/.config/goose/custom_providers";let l=!1,d=!1;const s=[];try{await a.host.writeFile(r,`${JSON.stringify(t,null,2)}
`),l=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,p]of Object.entries(o)){const m=`${i.replace(/\/+$/,"")}/${c}.json`;await a.host.writeFile(m,`${JSON.stringify(p,null,2)}
`),s.push(m)}d=s.length>0}catch(c){return{piWritten:l,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:l,gooseWritten:d,piPath:r,goosePaths:s}}}function rc(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function ic(a){if(!a)return null;try{const e=a.getItem(mr);if(!e)return null;const t=JSON.parse(e);if(t&&typeof t=="object"&&typeof t.hash=="string"&&Array.isArray(t.groups))return t}catch{}return null}function xr(a,e){if(a)try{a.setItem(mr,JSON.stringify(e))}catch{}}async function sc(a,e,t,o){var n,r,i,l;const[d,s]=await Promise.all([e.listApiKeys({page:1,page_size:100},{bypassCache:!0}),e.listGroups({bypassCache:!0})]),c=Array.isArray((n=d.data)==null?void 0:n.items)?d.data.items:[],p=Array.isArray(s.data)?s.data:[];if(d.status==="error"&&s.status==="error"&&c.length===0&&p.length===0)return{ok:!1,error:((r=d.error)==null?void 0:r.message)||((i=s.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const m=new Map;for(const h of p)h&&typeof h.id=="number"&&m.set(h.id,h);for(const h of c)h!=null&&h.group&&typeof h.group.id=="number"&&!m.has(h.group.id)?m.set(h.group.id,h.group):typeof h?.group_id=="number"&&!m.has(h.group_id)&&m.set(h.group_id,{id:h.group_id,name:h.name||`Grupo #${h.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const u=Fs(t),f=new Set,x=Array.from(m.values()).sort((h,S)=>h.id-S.id),v=[],g=[],_={};for(const h of x){const S=Lt(h.platform,h.name),b=fo(h,f),k=yr(h.rate_multiplier,1),w=c.filter(L=>L&&L.group_id===h.id);let C=u.byProviderId.get(b)||u.byGroupId.get(h.id)||"";const A=w.map(L=>{const M=String(L.status||"active").toLowerCase()==="active"&&typeof L.key=="string"&&L.key.trim()?L.key.trim():"",K=u.byKeyId.get(L.id)||M||C;M&&!_[b]&&(_[b]=M),!C&&K&&(C=K);const O={id:L.id,name:String(L.name||`Chave #${L.id}`),status:String(L.status||"active").toLowerCase(),key_hint:Ps(L.key,L.key_hint),group_id:h.id,expires_at:typeof L.expires_at=="string"?L.expires_at:null,has_local_secret:!!K};return v.push(O),O}),N=A.some(L=>L.status==="active")||!!C,$=!!C,F=N&&!$,G=F?Da:null;let q=[];if($&&(l=a?.host)!=null&&l.request)try{const L=await a.host.request({url:`${at}/models`,method:"GET",headers:{Authorization:`Bearer ${C}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if(L.status>=200&&L.status<300&&L.body){const M=JSON.parse(L.body),K=Array.isArray(M?.data)?M.data:Array.isArray(M)?M:[],O=new Set;for(const Z of K){const I=String(typeof Z=="string"?Z:Z?.id||"").trim();!I||O.has(I)||(O.add(I),q.push({id:I,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:k},context_window:ia(Z?.context_window??Z?.context_length),max_output:ia(Z?.max_output??Z?.max_completion_tokens),input:Array.isArray(Z?.input)?Z.input:[],reasoning:typeof Z?.reasoning=="boolean"?Z.reasoning:null,available:!0}))}q.sort((Z,I)=>Z.id.localeCompare(I.id))}}catch{}g.push({id:h.id,provider_id:b,name:String(h.name||`Grupo #${h.id}`).trim(),platform:S,rate_multiplier:k,has_key:N,has_local_secret:$,warning:G,needs_key_paste:F,endpoints:{openai:at,anthropic:lt,...S==="gemini"?{gemini:La}:{}},accounts:null,models:q,keys:A})}const T=hr({keys:v,groups:g});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:T,source:"fallback",keys:v,groups:g},discoveredSecrets:_}}function sa(a){const e=a!==void 0?a:gr;return!e||!Array.isArray(e.groups)?[]:e.groups}function yo(a,e){const t=sa(e).find(o=>{if(typeof a=="number")return o.id===a;const n=String(a||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return t?t.models:[]}function kr(a,e,t){const o=String(a||"").trim();if(!o)return null;if(e!=null&&e!==""){const n=yo(e,t).find(r=>r.id===o);return n?n.price:null}for(const n of sa(t)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function bo(a,e={}){return(a||[]).map(t=>{var o,n,r;const i=go(t.platform,t.name),l=t.keys.find(m=>m.status==="active")||t.keys[0]||null,d=typeof e[t.provider_id]=="string"?e[t.provider_id].trim():"",s=t.has_key,c=t.has_key?t.warning||null:"Sem chave ativa vinculada a este grupo",p=t.name.toLowerCase().startsWith("nexusmind")?t.name:`NexusMind ${t.name}`;return{id:t.provider_id,groupId:t.id,platformKey:i.platformKey,platformLabel:i.label,groupName:t.name,displayName:p,description:`Grupo ${t.name} (${i.label}) \xB7 ${t.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:t.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:t.has_key,enabled:s,disabledReason:c,activeKeyId:l?.id??null,activeKeyName:l?.name??null,defaultKey:d,defaultModel:((o=t.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=t.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=t.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:t.endpoints.openai||i.baseUrl,nativeBaseUrl:t.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?t.endpoints.anthropic||i.piBaseUrl:t.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1,hasLocalSecret:!!d,missingSecretWarning:t.needs_key_paste?t.warning||`chave ${t.name} sem segredo neste computador`:null}})}function Us(a,e={}){const t=e.storage!==void 0?e.storage:rc(),o=e.staleMs??$s,n=e.pollIntervalMs??Is,r=e.now??(()=>Date.now()),i=e.targetWriter??nc(a,{piAgentDir:e.piAgentDir,gooseConfigDir:e.gooseConfigDir}),l=e.mcpClient??Ct(a,{mcpUrl:e.mcpUrl,getToken:e.getToken??(()=>null),storage:t,now:r});let d=ic(t);d&&ho(d);let s=null,c=null;const p=new Set,m=h=>{for(const S of p)try{S(h)}catch{}},u=()=>{if(!(d!=null&&d.synced_at))return!0;const h=Date.parse(d.synced_at);return Number.isFinite(h)?r()-h>=o:!0};async function f(h={}){var S,b,k;const w=!!h.force,C=h.reason??(w?"manual":"open");if(C==="open"&&!w&&d&&!u())return{status:"fresh",reason:C,source:"cache",unchanged:!0,filesWritten:!1,snapshot:d,diff:Ea(),banner:null,writeResult:null};const A=new Date(r()).toISOString(),N=e.getLocalKeys?await Promise.resolve(e.getLocalKeys()).catch(()=>({})):{},$=Array.isArray(N)?Object.fromEntries(N.filter(W=>W?.providerId&&W?.secret).map(W=>[String(W.providerId).trim(),String(W.secret).trim()])):{...N||{}},F=async W=>{var B;const ne=pr($,W);if(Object.keys(ne).length===0)return $;try{e.saveLocalKeys?await e.saveLocalKeys(ne):(B=a?.host)!=null&&B.spawn&&await vo(a,ne),Object.assign($,ne)}catch{}return $},G=async W=>{if(!e.fetchAccountKeys||!Array.isArray(W)||W.length===0)return!1;const B=await e.fetchAccountKeys().catch(()=>null);if(!Array.isArray(B)||B.length===0)return!1;const ne=As(B,W);return Object.keys(pr($,ne)).length===0?!1:(await F(ne),!0)},q=d,L=!w&&q!=null&&q.hash?q.hash:void 0;let M=null,K=!1;if(e.forceFallback)K=!0;else{const W=await l.getModelCatalog(L?{if_none_match:L}:{},{bypassCache:!0});if(W.status==="live"&&W.data){const B=W.data;if(B&&typeof B=="object"&&B.unchanged===!0&&q){const P=await G(q.groups)?q.groups.map(le=>{const xe=le.has_local_secret||!!$[le.provider_id],E=le.has_key&&!xe;return{...le,has_local_secret:xe,needs_key_paste:E,warning:E?Da:null}}):q.groups,J={...q,groups:P,synced_at:A};d=J,ho(J),xr(t,J);const Q={status:"unchanged",reason:C,source:"mcp",unchanged:!0,filesWritten:!1,snapshot:J,diff:Ea(),banner:null,writeResult:null};return m(Q),Q}const ne=br(B,{localKeys:N,nowIso:A,source:"mcp"});M=await G(ne.groups)?br(B,{localKeys:$,nowIso:A,source:"mcp"}):ne}else if(W.status==="error"&&Gu((S=W.error)==null?void 0:S.http_status,(b=W.error)==null?void 0:b.message))K=!0;else{const B={status:"error",reason:C,source:"none",unchanged:!0,filesWritten:!1,snapshot:q,diff:Ea(),banner:null,writeResult:null,error:((k=W.error)==null?void 0:k.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return m(B),B}}if(K){const W=await sc(a,l,N,A);if(!W.ok){const B={status:"error",reason:C,source:"none",unchanged:!0,filesWritten:!1,snapshot:q,diff:Ea(),banner:null,writeResult:null,error:W.error};return m(B),B}await F(W.discoveredSecrets),await G(W.snapshot.groups)||Object.keys(W.discoveredSecrets).length>0?M={...W.snapshot,groups:W.snapshot.groups.map(B=>{const ne=B.has_local_secret||!!$[B.provider_id],P=B.has_key&&!ne;return{...B,has_local_secret:ne,needs_key_paste:P,warning:P?Da:null}})}:M=W.snapshot}if(!M){const W={status:"error",reason:C,source:"none",unchanged:!0,filesWritten:!1,snapshot:q,diff:Ea(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return m(W),W}if(q&&q.hash===M.hash){const W={...q,synced_at:A};d=W,ho(W),xr(t,W);const B={status:"unchanged",reason:C,source:M.source,unchanged:!0,filesWritten:!1,snapshot:W,diff:Ea(),banner:null,writeResult:null};return m(B),B}const O=Ls(q,M),Z=Ds(M,{sourceVersion:e.sourceVersion}),I=Es(M),D=await i({snapshot:M,piCatalog:Z,gooseProviders:I});d=M,ho(M),xr(t,M);const Y=Os(O),se={status:"updated",reason:C,source:M.source,unchanged:!1,filesWritten:!!(D!=null&&D.piWritten||D!=null&&D.gooseWritten),snapshot:M,diff:O,banner:Y,writeResult:D,...D!=null&&D.error?{error:D.error}:{}};return m(se),se}function x(h={}){return s||(s=f(h).finally(()=>{s=null}),s)}function v(){return g(),x({force:!1,reason:"open"}),c=setInterval(()=>{x({force:!1,reason:"interval"})},n),()=>g()}function g(){c!==null&&(clearInterval(c),c=null)}function _(){return x({force:!0,reason:"key_change"})}function T(h){return p.add(h),()=>{p.delete(h)}}return{sync:x,startAutoRefresh:v,stopAutoRefresh:g,notifyKeyChanged:_,subscribe:T,isStale:u,getSnapshot:()=>d,groupsWithModels:()=>sa(d),modelsByGroup:h=>yo(h,d),priceOf:(h,S)=>kr(h,S,d)}}const wr={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},qs="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",lc=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],dc=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],uc="nexusmind_model_ranking",Bs="nexusmind_routing_policy";function Sa(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Bs);if(!t)return{...wr};const o=JSON.parse(t);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...wr}}}function cc(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,Bs,JSON.stringify(a))}catch{}}function Rs(a){return typeof a=="string"?a:a instanceof Uint8Array?new TextDecoder("utf-8").decode(a):a instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(a)):ArrayBuffer.isView(a)?new TextDecoder("utf-8").decode(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)):String(a??"")}function kt(a,e){const t=String(a||"").toLowerCase(),o=Object.values(e),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(t.includes("grok")){const r=e.nexusmind_grok||n("grok");if(r)return r}if(t.includes("/")||t.includes(":free")){const r=e.nexusmind_openai||n("openai");if(r)return r}if(t.includes("antigravity")||t.includes("thinking")||t.includes("-high")||t.includes("-medium")||t.includes("-low")){const r=e.nexusmind_antigravity||n("antigravity");if(r)return r}if(t.includes("gemini")){const r=e.nexusmind_gemini||n("gemini")||e.nexusmind_antigravity||n("antigravity");if(r)return r}if(t.includes("claude")){const r=e.nexusmind_anthropic||n("anthropic");if(r)return r}return e.nexusmind_openai?e.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function la(a){var e;const t=a?.host;if(typeof t?.readFile!="function")return{sampleSize:0,byModel:{}};for(const o of lc)try{const n=await t.readFile(o);if(!n)continue;const r=JSON.parse(Rs(n));if(r&&typeof r.byModel=="object"&&r.sampleSize>0)return{sampleSize:Number(r.sampleSize||0),byModel:r.byModel}}catch{}for(const o of dc)try{const n=await t.readFile(o);if(!n||(typeof n=="string"?n.length:n?.byteLength??0)>12e6)continue;const r=JSON.parse(Rs(n)),i=Array.isArray((e=r?.data)==null?void 0:e.items)?r.data.items:Array.isArray(r?.items)?r.items:Array.isArray(r)?r:[];if(i.length===0)continue;const l=new Map;for(const s of i){const c=String(s?.model||"").trim();if(!c)continue;let p=l.get(c);p||(p={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},l.set(c,p)),p.calls+=1;const m=Number(s?.actual_cost??s?.total_cost??0);Number.isFinite(m)&&m>=0&&(p.cost+=m);const u=Number(s?.duration_ms);Number.isFinite(u)&&u>0&&u<6e5&&(p.durSum+=u,p.durN+=1);const f=Number(s?.first_token_ms);Number.isFinite(f)&&f>0&&f<12e4&&(p.ttftSum+=f,p.ttftN+=1);const x=Number(s?.input_tokens??0),v=Number(s?.cache_read_tokens??0);Number.isFinite(x)&&x>0&&(p.inputTok+=x),Number.isFinite(v)&&v>0&&(p.cacheReadTok+=v),typeof s?.created_at=="string"&&(!p.lastSeen||s.created_at>p.lastSeen)&&(p.lastSeen=s.created_at)}const d={};for(const[s,c]of l.entries()){const p=c.inputTok+c.cacheReadTok;d[s]={calls:c.calls,avgDurationMs:c.durN>0?Math.round(c.durSum/c.durN):null,avgFirstTokenMs:c.ttftN>0?Math.round(c.ttftSum/c.ttftN):null,totalCostUsd:Number(c.cost.toFixed(4)),avgCostUsd:c.calls>0?Number((c.cost/c.calls).toFixed(6)):0,cacheHitPct:p>0?Number((c.cacheReadTok/p*100).toFixed(1)):null,lastSeenAt:c.lastSeen}}return{sampleSize:i.length,byModel:d}}catch{}return{sampleSize:0,byModel:{}}}function pc(a,e,t,o,n){const r=e==="geral"?"tier2_balanced":e,{capability:i,tierMatch:l}=jo(a,r),d=t?.calls??0,s=d>0?Math.min(100,Math.round(Math.log10(d+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):t!=null&&t.avgFirstTokenMs&&t.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-t.avgFirstTokenMs/1e3*8))):t!=null&&t.avgDurationMs&&t.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-t.avgDurationMs/1e3*1.4))));const p=t?.avgCostUsd??0,m=p<=0?100:Math.max(10,Math.round(100-Math.min(90,p*1800)));let u;n.strategy==="speed"||e==="tier1_fast"||e==="decision"?u=c*.4+l*.3+s*.15+i*.15:n.strategy==="quality"||e==="tier3_frontier"||e==="reasoning"?u=i*.48+l*.32+s*.1+c*.1:n.strategy==="cost"?u=m*.4+l*.25+s*.2+i*.15:u=i*.32+l*.28+s*.22+c*.18,t!=null&&t.cacheHitPct&&t.cacheHitPct>=50&&(u+=Math.min(5,(t.cacheHitPct-40)/12));const f=Bt(a);return n.forceFree?u+=f?18:-25:f&&(u-=20),o?.status==="ok"?u+=8:o?.status==="error"&&(u-=60),{score:Number(Math.max(0,Math.min(100,u)).toFixed(1)),capabilityScore:i,tierMatchScore:l,adoptionScore:s,speedScore:c}}const mc=["group/frontier","group/reasoning","group/code","group/fast"],gc={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function fc(a){const{modelId:e,targetTier:t,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:l}=a,d=e.toLowerCase(),s=l,c=[];if(s&&typeof s=="object")for(const p of mc){const m=s[p];Array.isArray(m)&&m.some(u=>String(u?.model||"").trim().toLowerCase()===d)&&c.push(p)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const p=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${p}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const p=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${p}`}}if(r.online===!1){const p=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${p}`}}if(s&&typeof s=="object"){const p=gc[t];if(p?c.includes(p):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const m=c.map(u=>u.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${m})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function da(a){var e,t,o,n;const r=a.tier||"geral",i={...wr,...a.policy||{},forceFree:((e=a.policy)==null?void 0:e.forceFree)??a.avoidFree===!1,autoAssignBlocked:Array.isArray((t=a.policy)==null?void 0:t.autoAssignBlocked)?a.policy.autoAssignBlocked:[],tierPins:(o=a.policy)!=null&&o.tierPins?{...a.policy.tierPins}:{}},l=new Set(a.disabledModels||[]),d=new Set(i.autoAssignBlocked.map(S=>S.toLowerCase())),s=a.liveProbes||{},c=a.qualityBench||{},p=a.quarantines||{},m=new Map;for(const S of a.controlPlaneModels||[]){const b=String(S?.model||"").trim();b&&m.set(b.toLowerCase(),S)}const u=new Map;for(const S of a.controlPlaneModels||[]){const b=String(S?.model||"").trim();if(!b||st(b))continue;const k=S.provider&&a.groups[S.provider]||kt(b,a.groups);u.set(b,{id:b,group:k})}if(a.catalogSnapshot){const S=sa(a.catalogSnapshot);for(const b of S){const k=bo([b])[0],w=a.groups[b.provider_id]||{id:b.provider_id,platformKey:k?.platformKey||b.platform||"openai",groupName:k?.groupName||b.name,displayName:k?.displayName||b.name,defaultKey:k?.defaultKey||"",defaultModel:((n=b.models[0])==null?void 0:n.id)||"",defaultCtx:k?.defaultCtx||128e3,defaultOut:k?.defaultOut||8192};for(const C of yo(b.provider_id,a.catalogSnapshot)){const A=String(C?.id||"").trim();!A||st(A)||u.has(A)||u.set(A,{id:A,group:w})}}}for(const S of a.catalogModels||[]){const b=String(S?.id||"").trim();if(!b||st(b)||u.has(b))continue;const k=S.primaryGroup&&a.groups[S.primaryGroup]||Array.isArray(S.groups)&&S.groups[0]&&a.groups[S.groups[0]]||kt(b,a.groups);u.set(b,{id:b,group:k})}for(const S of Object.keys(a.usageByModel||{}))!st(S)&&!u.has(S)&&u.set(S,{id:S,group:kt(S,a.groups)});for(const S of Object.values(a.groups))S.defaultModel&&!st(S.defaultModel)&&!u.has(S.defaultModel)&&u.set(S.defaultModel,{id:S.defaultModel,group:S});const f=S=>{var b;const k=[];for(const w of u.values()){const C=a.usageByModel[w.id],A=s[w.id],N=c[w.id],$=m.get(w.id.toLowerCase()),F=p[w.id],G=l.has(w.id),q=st(w.id);if(q)continue;const L=$?.policyState==="blocked",M=a.vipPolicy?Ia(w.id,w.group.id,a.vipPolicy,a.disabledModels):G||L||d.has(w.id.toLowerCase())?"blocked":$?.policyState==="vip"?"vip":"auto",K=q||L||d.has(w.id.toLowerCase())||M!=="auto",O=!!($!=null&&$.quarantined)||!!($!=null&&$.quarantineReason),Z=!!F||O,I=$?.quarantineReason||F?.reason,D=fc({modelId:w.id,targetTier:S,isDisabled:G,accessMode:M,cpRow:$,qEntry:F,controlPlaneTierLadders:a.controlPlaneTierLadders}),Y=Bt(w.id),se=C?.avgCostUsd??$?.avgCostUsd??0,W=i.maxCostPerReqUsd!==null&&se>0&&se>i.maxCostPerReqUsd,B=i.forceFree?!Y:!1,ne=A?.status==="ok"?!0:A?.status==="error"?!1:typeof $?.online=="boolean"?$.online:N?N.online:null,P=typeof $?.toolCallOk=="boolean"?$.toolCallOk:N?N.toolCallOk:null,J=!G&&!K&&!Z&&ne!==!1&&P!==!1&&!W&&!B,Q=pc(w.id,S,C,A,i);let le=Q.score;if($&&typeof $.evalScore=="number"){const xe=(b=$.tierScores)==null?void 0:b[S];le=Number(Math.max(0,Math.min(100,typeof xe=="number"?xe:$.evalScore)).toFixed(1))}else N&&(le=N.online?Number(Math.max(0,Math.min(100,Q.score*.55+N.qualityScore*.45+(N.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((Q.score-50).toFixed(1))));Z&&(le=Math.max(0,Number((le-45).toFixed(1)))),M==="blocked"&&(le=0),k.push({rank:0,model:w.id,group:w.group.id,platform:w.group.platformKey,isFree:Y,isDisabled:G,autoAssignBlocked:K,accessMode:M,quarantined:Z,quarantineReason:I,inLadder:D.inLadder,ladderTiers:D.ladderTiers,ladderExclusionReason:D.ladderExclusionReason,qualityScore:typeof $?.qualityScore=="number"?$.qualityScore:N?N.qualityScore:null,toolCallOk:P,eligibleForAuto:J,score:G?-1:le,capabilityScore:Q.capabilityScore,tierMatchScore:Q.tierMatchScore,adoptionScore:Q.adoptionScore,speedScore:Q.speedScore,online:ne,pingLatencyMs:typeof A?.latency=="number"?A.latency:$?.latencyMs??N?.latencyMs??null,pingError:A?.errorMsg||(N!=null&&N.online||N==null?void 0:N.errorMsg),calls:C?.calls??$?.calls??0,avgDurationMs:C?.avgDurationMs??null,avgFirstTokenMs:C?.avgFirstTokenMs??null,cacheHitPct:C?.cacheHitPct??null,avgCostUsd:se,totalCostUsd:C?.totalCostUsd??0})}return k.sort((w,C)=>{if(w.isDisabled!==C.isDisabled)return w.isDisabled?1:-1;const A=w.accessMode==="blocked",N=C.accessMode==="blocked";if(A!==N)return A?1:-1;if(w.online===!1!=(C.online===!1))return w.online===!1?1:-1;const $=w.toolCallOk===!0,F=C.toolCallOk===!0;return $!==F?$?-1:1:C.score!==w.score?C.score-w.score:C.calls!==w.calls?C.calls-w.calls:(w.pingLatencyMs??999999)-(C.pingLatencyMs??999999)}),k.forEach((w,C)=>{w.rank=C+1}),k},x=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],v={};let g=[];for(const S of x){const b=f(S);S===r&&(g=b);const k=i.tierPins[S],w=k?b.find(A=>A.model===k&&!A.isDisabled&&!A.autoAssignBlocked&&A.online!==!1):void 0,C=w||b.find(A=>A.eligibleForAuto)||b.find(A=>!A.isDisabled&&!A.autoAssignBlocked&&A.online!==!1)||null;v[S]=C?{model:C.model,group:C.group,platform:C.platform,score:C.score,pingLatencyMs:C.pingLatencyMs,calls:C.calls,online:C.online,avgCostUsd:C.avgCostUsd,cacheHitPct:C.cacheHitPct,pinned:!!w}:null}const _=a.usageSampleSize>0,T=Object.values(s).some(S=>S.status==="ok"||S.status==="error"),h=_&&T?"gateway_usage+live_probe":_?"gateway_usage":T?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:h,usageSampleSize:a.usageSampleSize,tier:r,policy:i,bestByTier:v,models:g}}async function _r(a,e){var t,o;const n=JSON.stringify({...e,models:e.models.slice(0,80)},null,2);try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,uc,n)}catch{}const r=a?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(qs,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),l=`import base64, os; p=${JSON.stringify(qs)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[l]})).exited,!0}catch{}return!1}const vc=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let js=!1;function Ua(a,e){if(!(!a||typeof a!="object"&&typeof a!="function"))try{return a[e]}catch{return}}function qa(a){var e,t;const o={foundNames:[]};if(!a||typeof a!="object")return o;const n=[];try{const l=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("icons"):null;l&&typeof l=="object"&&n.push(l)}catch{}try{const l=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("ui"):null;if(l&&typeof l=="object"){n.push(l);const d=Ua(l,"icons");d&&typeof d=="object"&&n.push(d)}}catch{}const r=Ua(a,"ui");if(r&&typeof r=="object"){n.push(r);const l=Ua(r,"icons");l&&typeof l=="object"&&n.push(l)}const i=Ua(a,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Ua(a,"reflect")&&!i&&n.push(a);for(const{brand:l,keys:d}of vc)for(const s of n){let c=!1;for(const p of d){const m=Ua(s,p);if(typeof m=="function"){o[l]=m,o.foundNames.includes(p)||o.foundNames.push(p),c=!0;break}}if(c)break}if(!js&&n.length>0){js=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function Ca(a){const e=String(a.model||"").trim().toLowerCase(),t=String(a.platform||"").trim().toLowerCase(),o=String(a.groupId||"").trim().toLowerCase(),n=String(a.groupLabel||"").trim().toLowerCase();if(e){if(e.includes("claude")||e.startsWith("anthropic/"))return"claude";if(e.startsWith("gpt-")||e.includes("/gpt-")||/^o[134]($|[-_])/.test(e)||e.includes("codex")||e.startsWith("openai/")||e.includes("chatgpt"))return"openai";if(e.includes("gemma"))return"google";if(e.includes("gemini")||e.includes("imagen"))return"gemini";if(e.startsWith("google/"))return"google";if(e.includes("antigravity"))return"antigravity";if(e.includes("grok")||e.startsWith("xai/")||e.startsWith("x-ai/"))return"grok";if(e.includes("nemotron")||e.startsWith("nvidia/")||e.includes("nvidia-"))return"nvidia";if(e.includes("deepseek"))return"deepseek";if(e.includes("glm")||e.includes("zhipu")||e.startsWith("zai/")||e.startsWith("z-ai/"))return"glm";if(e.includes("kimi")||e.includes("moonshot"))return"kimi";if(e.includes("qwen")||e.includes("qwq"))return"qwen";if(e.includes("minimax"))return"minimax";if(e.includes("mistral")||e.includes("mixtral")||e.includes("codestral")||e.includes("magistral")||e.includes("pixtral"))return"mistral";if(e.includes("llama")||e.startsWith("meta-llama/")||e.startsWith("meta/"))return"llama"}const r=`${t} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const Kt=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),hc=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),wt="#",yc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",bc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",Sr={claude:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:yc,width:32,height:32})),openai:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${wt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),a("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${wt}2D2D2D`,stroke:`${wt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),a("path",{fill:`${wt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),a("polygon",{fill:`${wt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),a("path",{fill:`${wt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:bc,width:48,height:48})),goose:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("rect",{width:800,height:800,rx:120,fill:`${wt}09090b`}),a("path",{fill:`${wt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),a("path",{fill:`${wt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${wt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),a("path",{fill:`${wt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),a("path",{fill:`${wt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),a("path",{fill:`${wt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function xc(a,e,t,o){const n=e!=="unknown"?hc[e]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return a("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${t}px`,height:`${t}px`,fontSize:`${Math.max(10,Math.round(t*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const Ks=new WeakMap;function Ws(a,e,t){const o=Sr[e];if(typeof o!="function")return null;if(typeof a!="function")return o(a,t);let n=Ks.get(a);n||(n=new Map,Ks.set(a,n));const r=`${e}:${t}`;if(n.has(r))return n.get(r);const i=o(a,t);return n.set(r,i),i}function tt(a,e){const t=a.createElement,o=e.brand||Ca({model:e.model,platform:e.platform,groupId:e.groupId,groupLabel:e.groupLabel}),n=typeof e.size=="number"&&Number.isFinite(e.size)?e.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=e.title||Kt[o]||"Modelo",l=e.hostIcons||(e.hostUI?qa(e.hostUI):null),d=l&&(o==="claude"?l.claude:o==="openai"?l.openai:o==="grok"?l.grok:o==="deepseek"?l.deepseek:o==="glm"?l.glm:o==="kimi"?l.kimi:o==="goose"?l.goose:o==="pi"?l.pi:null),s=Sr[o],c=typeof d=="function"?t(d,{size:r}):typeof s=="function"?Ws(t,o,r):xc(t,o,r,String(e.model||e.groupLabel||i));return t("span",{className:e.className?`nm-brand-logo ${e.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof d=="function"?"true":"false","data-official-artwork":typeof s=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const an=`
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
`;function kc(a,e,t=16){const o=a.createElement,n={viewBox:"0 0 24 24",width:t,height:t,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(e){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function nt(a,e){var t,o;const n=a.createElement,r=e["aria-label"],i=e.title||r,l=kc(a,e.kind,16),d=(t=e.hostUI)==null?void 0:t.IconButton,s=(o=e.hostUI)==null?void 0:o.Tooltip;let c;if(typeof d=="function"){const p=e.destructive?"destructive-quiet":e.active?"tint":"bare";c=n(d,{"aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,icon:l,variant:p,size:"xs",shape:"control",disabled:!!(e.disabled||e.busy),title:i,onClick:e.onClick,...e.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,"data-active":e.active?"true":"false","data-destructive":e.destructive?"true":void 0,"data-busy":e.busy?"true":void 0,"data-icon-action":e.kind,title:i,disabled:!!(e.disabled||e.busy),onClick:e.onClick,...e.dataAttrs||{}},l);return typeof s=="function"&&i?n(s,{content:i},c):c}function Cr(a,e,t){const o=a.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":e},...t)}const Gs={live:"ao vivo",stale:"desatualizado",error:"erro"};function xo(a){if(a==null)return null;if(a instanceof Date){const e=a.getTime();return Number.isFinite(e)?e:null}if(typeof a=="number")return Number.isFinite(a)?a<1e12?a*1e3:a:null;if(typeof a=="string"&&a.trim()){const e=Date.parse(a);return Number.isFinite(e)?e:null}return null}function on(a,e=Date.now()){const t=xo(a);if(t===null)return"sem leitura";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function Nr(a,e){var t;const o=a.createElement,n=e.state??"live",r=xo(e.updatedAt),i=(t=e.hostUI)==null?void 0:t.RelativeTime;let l;return typeof i=="function"&&r!==null?l=o(i,{timestamp:r}):l=e.label??on(e.updatedAt,e.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":e.source,title:`${e.source} \xB7 ${Gs[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},Gs[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,e.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},l))}const Mr=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function nn(a){var e;if(!a||typeof a!="object")return null;try{const t=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("ui"):null;if(t&&typeof t=="object")return t}catch{}return a.ui&&typeof a.ui=="object"?a.ui:null}function wc(a){return a?Object.keys(a).filter(e=>typeof a[e]=="function"):[]}const Vs="nexusmind_routing_control_plane_cache_v1",Hs="nexusmind_routing_usage_cache_v1",Na=80,_c=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],Sc=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],Cc=[25,50];function Ye(a){const e=String(a||"").trim();if(!e)return"";const t=e.split("/").filter(n=>n.length>0);if(t.length<=1)return e;const o=[];for(const n of t){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function rn(a){const e=String(a||"").trim().replace(/^nexusmind_/i,"");if(!e)return"Provedor";const t=Ca({platform:e,groupId:a});return t!=="unknown"&&Kt[t]?Kt[t]:e.charAt(0).toUpperCase()+e.slice(1)}function Nc(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Vs);if(!t)return null;const o=JSON.parse(t);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function Mc(a,e){var t,o;if(!(!a||!Array.isArray(a.models)))try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,Vs,JSON.stringify({data:a,cachedAt:e||a.updatedAt||new Date().toISOString()}))}catch{}}function Ac(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Hs);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function Tc(a,e,t){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Hs,JSON.stringify({sampleSize:a,byModel:e,cachedAt:t||new Date().toISOString()}))}catch{}}function Wt(a){return typeof a=="number"&&Number.isFinite(a)?Math.max(0,Math.round(a)):null}function $c(a){if(!a||typeof a!="object")return"0 auto, 0 VIP, 0 bloq.";const e=Wt(a.autoEligibleCount),t=Wt(a.vipCount),o=Wt(a.blockedCount),n=[];return e!==null&&n.push(`${e} auto`),t!==null&&n.push(`${t} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function Ba(a){return a==null||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(a)} ms`}function ko(a){return a==null||!Number.isFinite(a)||a<0?"\u2014":a.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function Ar(a,e){return`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e})}`}function Js(a,e){return e!=null&&e.isFree?"Gr\xE1tis":Number.isFinite(a)&&a>0?a<.001?`${Ar(a*1e3,2)}/1k`:Ar(a,4):typeof e?.estimatedProbeUsd=="number"&&e.estimatedProbeUsd>0?`~${Ar(e.estimatedProbeUsd,4)}`:"\u2014"}function wo(a){return a.avgFirstTokenMs??a.avgDurationMs??a.pingLatencyMs??null}function Ic(a,e,t){const o=t==="asc"?1:-1;return[...a].sort((n,r)=>{let i=0;switch(e){case"model":i=Ye(n.model).localeCompare(Ye(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const l=wo(n),d=wo(r);if(l===null&&d===null)i=0;else{if(l===null)return 1;if(d===null)return-1;i=l-d}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const l=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,d=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=l-d;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function zc(a,e,t){const o=a.length,n=t===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(e)||1)),l=(i-1)*n,d=a.slice(l,l+n);return{items:d,page:i,totalPages:r,startIdx:o===0?0:l+1,endIdx:l+d.length,total:o}}const Xs=`
${an}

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

.rt-winner-agent-brand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid var(--nm-border);
  background: var(--nm-inset);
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

.rt-table col.rt-col-rank { width: 30px; }
.rt-table col.rt-col-model { width: auto; }
.rt-table col.rt-col-score { width: 52px; }
.rt-table col.rt-col-lat { width: 96px; }
.rt-table col.rt-col-calls { width: 72px; }
.rt-table col.rt-col-cost { width: 76px; }
.rt-table col.rt-col-mode { width: 100px; }
.rt-table col.rt-col-actions { width: 96px; }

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
`;function Qs(a,e,t,o){const n=a.createElement,r=xo(t),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):on(t,o)}function Ys(a,e){const t=a.react,o=t.createElement,n=nn(a);return function({models:r,disabledModels:i,modelTests:l,onTestSingleModel:d,onNotify:s,vipPolicy:c,onSetModelAccessMode:p,onQuickProtectVips:m,qualityBench:u,onUpdateQualityBench:f,quarantines:x,initialControlPlane:v,catalogSnapshot:g,hostUI:_,nowMs:T}){var h,S;const b=_!==void 0?_:n,k=t.useMemo(()=>qa(a),[]),w=T??Date.now(),C=t.useMemo(()=>{if(v)return{data:v,status:"live",fetchedAt:typeof v.updatedAt=="string"?v.updatedAt:new Date(w).toISOString()};const y=Nc();return y?{data:y.data,status:"stale",fetchedAt:y.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[v]),A=t.useMemo(()=>Ac(),[]),[N,$]=t.useState("geral"),[F,G]=t.useState("all"),[q,L]=t.useState(()=>Sa()),[M,K]=t.useState(()=>A?.byModel||{}),[O,Z]=t.useState(()=>A?.sampleSize||0),[I,D]=t.useState(!1),[Y,se]=t.useState(!1),[W,B]=t.useState(null),[ne,P]=t.useState(""),[J,Q]=t.useState(null),[le,xe]=t.useState(!1),[E,ie]=t.useState(""),[ae,ee]=t.useState("rank"),[ce,Se]=t.useState("asc"),[ke,Ie]=t.useState(25),[We,Re]=t.useState(1),[j,we]=t.useState(null),[Ee,Xe]=t.useState(null),[Fe,z]=t.useState(()=>C.data),[ge,fe]=t.useState(()=>C.status),[ve,je]=t.useState(()=>C.fetchedAt),he=t.useCallback(async()=>{const y=a?.host;if(typeof y?.readFile=="function")for(const H of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const te=await y.readFile(H);if(!te)continue;const me=typeof te=="string"?te:new TextDecoder("utf-8").decode(te instanceof Uint8Array?te:new Uint8Array(te)),_e=JSON.parse(me);if(_e&&Array.isArray(_e.models)){const ye=typeof _e.updatedAt=="string"?_e.updatedAt:new Date().toISOString();z(_e),fe("live"),je(ye),Mc(_e,ye);return}}catch{}},[]);t.useEffect(()=>{v||he()},[he,v]);const ze=y=>{L(H=>{const te=y(H);return cc(te),te})},He=t.useMemo(()=>{var y,H;try{const te=((H=(y=a?.agents)==null?void 0:y.snapshot)==null?void 0:H.call(y))||{},me=[],_e=new Set;for(const ye of[te.running,te.agents])if(Array.isArray(ye))for(const $e of ye)!($e!=null&&$e.key)||_e.has($e.key)||(_e.add($e.key),me.push($e));return me.sort((ye,$e)=>String(ye.name||ye.key).localeCompare(String($e.name||$e.key)))}catch{return[]}},[r.length,J]);t.useEffect(()=>{!ne&&He.length>0&&P(He[0].key)},[He,ne]);const Ge=t.useCallback(async()=>{const y=await la(a);(y.sampleSize>0||Object.keys(y.byModel).length>0)&&(K(y.byModel),Z(y.sampleSize),Tc(y.sampleSize,y.byModel))},[]);t.useEffect(()=>{Ge()},[Ge]);const V=t.useMemo(()=>da({catalogModels:r,groups:e,usageByModel:M,usageSampleSize:O,liveProbes:l,disabledModels:i,tier:N,policy:q,vipPolicy:c,qualityBench:u,quarantines:x,controlPlaneModels:Array.isArray(Fe?.models)?Fe.models:void 0,controlPlaneTierLadders:Fe!=null&&Fe.tierFallbackGroups&&typeof Fe.tierFallbackGroups=="object"?Fe.tierFallbackGroups:void 0,catalogSnapshot:g}),[r,M,O,l,i,N,q,c,u,x,Fe,g]);t.useEffect(()=>{V.models.length!==0&&_r(a,V)},[V]);const U=t.useMemo(()=>{const y=new Map;let H=0;for(const te of V.models){if(te.isDisabled)continue;H+=1;const me=te.group||"nexusmind_openai",_e=y.get(me);if(_e)_e.count+=1;else{const ye=e[me],$e=rn(ye?.groupName||me),ya=Ca({platform:te.platform||ye?.platformKey,groupId:me,groupLabel:$e});y.set(me,{id:me,label:$e,brand:ya,count:1})}}return{totalActive:H,providers:Array.from(y.values()).sort((te,me)=>me.count-te.count||te.label.localeCompare(me.label))}},[V.models,e]),ue=t.useMemo(()=>{const y=E.trim().toLowerCase();return V.models.filter(H=>{if(H.isDisabled||F!=="all"&&H.group!==F||q.forceFree&&!H.isFree||le&&!H.eligibleForAuto)return!1;if(y){const te=Ye(H.model).toLowerCase();if(!H.model.toLowerCase().includes(y)&&!te.includes(y))return!1}return!0})},[V.models,F,q.forceFree,le,E]),Ce=t.useMemo(()=>Ic(ue,ae,ce),[ue,ae,ce]),de=t.useMemo(()=>zc(Ce,We,ke),[Ce,We,ke]);t.useEffect(()=>{We>de.totalPages&&Re(de.totalPages)},[We,de.totalPages]);const Te=y=>{ae===y?Se(H=>H==="asc"?"desc":"asc"):(ee(y),Se(y==="model"||y==="latency"||y==="cost"||y==="rank"?"asc":"desc")),Re(1)},Ue=V.bestByTier[N]||null,qe=q.tierPins[N]||null,Ke=y=>{ze(H=>{const te=y.toLowerCase(),me=H.autoAssignBlocked.some(_e=>_e.toLowerCase()===te)?H.autoAssignBlocked.filter(_e=>_e.toLowerCase()!==te):[...H.autoAssignBlocked,y];return{...H,autoAssignBlocked:me}})},it=y=>{ze(H=>{const te={...H.tierPins};return te[N]===y?delete te[N]:te[N]=y,{...H,tierPins:te}})},Tt=async()=>{const y=de.items.slice(0,6);if(y.length!==0){D(!0),s({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${y.length} modelos...`});try{await Promise.all(y.map(H=>d(H.model))),await Ge(),s({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{D(!1)}}},Dt=async()=>{const y=de.items.slice(0,8);if(y.length!==0){se(!0),B(`Eval 0/${y.length}`),s({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${y.length} modelos...`});try{const H=y.map(ye=>({model:ye.model,group:e[ye.group]||kt(ye.model,e)})),te=await uo(a,H,(ye,$e)=>{B(`Eval ${ye}/${$e}`)});f?.(te),await Vn(a,te),await Ge();const me=y.map(ye=>te[ye.model]).filter(Boolean),_e=me.filter(ye=>ye.online&&ye.toolCallOk).length;s({type:"success",text:`Eval conclu\xEDdo: ${_e}/${me.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(H){s({type:"error",text:`Erro no eval manual: ${H?.message||H}`})}finally{se(!1),B(null)}}},$t=async(y,H)=>{const te=a?.agents,me=He.find(_e=>_e.key===ne);if(!me||typeof te?.save!="function"){s({type:"error",text:"Selecione um agente para aplicar o modelo."});return}Q(y);try{const _e={...me.config&&typeof me.config=="object"?me.config:{},model:y,provider:H};await te.save(me.key,{config:_e}),s({type:"success",text:`${me.name||me.key} atualizado para ${Ye(y)}.`})}catch(_e){s({type:"error",text:`Falha ao aplicar: ${_e?.message||_e}`})}finally{Q(null)}},rt=Fe?.summary||null,pt=Array.isArray(Fe?.models)?Fe.models:[],Et=Array.isArray(Fe?.providerHealth)?Fe.providerHealth:[],va=typeof((h=a?.decisions)==null?void 0:h.decide)=="function",_t=pt.filter(y=>y.evalApproved),Ze=_t.length>0?Math.round(_t.reduce((y,H)=>y+Number(H.latencyMs||0),0)/_t.length):null,dt=t.useMemo(()=>pt.length>0?pt.slice(0,8).map(y=>{var H;return{model:String(y.model||""),displayName:Ye(String(y.model||"")),provider:String(y.provider||""),score:Math.max(0,Math.min(100,Number(y.evalScore??0))),latencyMs:typeof y.latencyMs=="number"?y.latencyMs:null,online:y.online!==!1,evalApproved:!!y.evalApproved,policyState:String(y.policyState||"auto"),prodSuccessPct:typeof((H=y.prod24h)==null?void 0:H.successRate24hPct)=="number"?y.prod24h.successRate24hPct:null}}):V.models.filter(y=>!y.isDisabled).slice(0,8).map(y=>({model:y.model,displayName:Ye(y.model),provider:y.group,score:Math.max(0,Math.min(100,Number(y.score??0))),latencyMs:wo(y),online:y.online!==!1,evalApproved:y.score>=Na&&y.toolCallOk!==!1,policyState:y.accessMode,prodSuccessPct:null})),[pt,V.models]),ta=t.useMemo(()=>{if(Et.length>0)return Et.map(H=>{const te=Wt(H.total)??0,me=Wt(H.approved)??0,_e=Wt(H.online)??0,ye=te>0?Math.round(me/te*100):Math.max(0,Math.min(100,Number(H.healthPct??0)));return{provider:String(H.provider||""),displayName:rn(String(H.provider||"")),approved:me,total:te,online:_e,healthPct:ye,avgLatencyMs:typeof H.avgLatencyMs=="number"?H.avgLatencyMs:null}});const y=new Map;for(const H of V.models){if(H.isDisabled)continue;const te=H.group||"nexusmind_openai",me=y.get(te)||{total:0,approved:0,online:0,latSum:0,latN:0};me.total+=1,H.score>=Na&&H.toolCallOk!==!1&&(me.approved+=1),H.online===!0&&(me.online+=1);const _e=wo(H);typeof _e=="number"&&_e>0&&(me.latSum+=_e,me.latN+=1),y.set(te,me)}return Array.from(y.entries()).map(([H,te])=>({provider:H,displayName:rn(H),approved:te.approved,total:te.total,online:te.online,healthPct:te.total>0?Math.round(te.approved/te.total*100):0,avgLatencyMs:te.latN>0?Math.round(te.latSum/te.latN):null}))},[Et,V.models]),It=ge==="live"?"Ao vivo":ge==="stale"?"Em cache":"Atualizando",ha=ge==="live"?"ok":ge==="stale"?"warn":"neutral",Ut=(y,H,te)=>{const me=ae===H,_e=me?ce==="asc"?"ascending":"descending":"none",ye=me?ce==="asc"?"\u2191":"\u2193":"";return o("th",{key:H,"aria-sort":_e,"data-align":te,"data-sort-col":H},o("button",{type:"button",className:"rt-sort-btn","data-active":me?"true":"false",onClick:()=>Te(H),title:`Ordenar por ${y}`},o("span",null,y),ye?o("span",{"aria-hidden":"true"},ye):null))},Ya=dt.length>0||ta.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},Xs),rt&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},Fe!=null&&Fe.evalVersion?`Eval ${Fe.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":ge},o("span",{className:"rt-dot","data-tone":ha,"aria-hidden":"true"}),o("span",null,It),ve?o("span",{"data-snapshot-age":"true"},Qs(t,b,ve,w)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Wt(rt.approvedCount)??0}/${Wt(rt.totalEvaluated)??0}`,sub:$c(rt),tone:"ok"},{label:"Sucesso real em 24h",val:typeof rt.prodSuccessRate24hPct=="number"&&Number.isFinite(rt.prodSuccessRate24hPct)?`${rt.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Wt(rt.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Wt(rt.prodErrors24h)??0} erros`,tone:(rt.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:Ba(Ze),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:va?"Decision API":"Eval-First",sub:q.forceFree?"Modo :free ativo":`Auto #1: ${(S=Fe?.bestByTier)!=null&&S.geral?Ye(String(Fe.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map(y=>o("div",{key:y.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},y.label),o("span",{className:"rt-kpi-val","data-tone":y.tone},y.val),o("span",{className:"rt-kpi-sub",title:y.sub},y.sub))))),Ya&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>we(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!rt&&o("span",{className:"rt-meta-age","data-snapshot-status":ge},o("span",{className:"rt-dot","data-tone":ha,"aria-hidden":"true"}),o("span",null,It),ve?o("span",{"data-snapshot-age":"true"},Qs(t,b,ve,w)):null)),j&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},j.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${ko(j.score)} / 100 (${j.score>=Na?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${Ba(j.latencyMs)}${typeof j.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(j.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},dt.map(y=>{const H=y.online?y.policyState==="blocked"?"warn":y.policyState==="vip"?"accent":y.score>=Na?"ok":"warn":"danger",te=j?.model===y.model;return o("div",{key:y.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":te?"true":"false","data-chart-model-row":y.model,onMouseEnter:()=>we(y),onFocus:()=>we(y),onBlur:()=>we(null)},o("div",{className:"rt-model-bar-id",title:y.model},tt(t,{model:y.model,groupId:y.provider,size:16,hostIcons:k}),o("span",{className:"rt-model-bar-name"},y.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${ko(y.score)} (limiar de aprova\xE7\xE3o: ${Na})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(Na),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":H,style:{width:`${Math.max(3,Math.min(100,y.score))}%`}})),o("span",{className:"rt-bar-score"},ko(y.score)),o("span",{className:"rt-bar-lat"},Ba(y.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${Na} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>Xe(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${ta.length} provedores`)),Ee&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},Ee.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${Ee.approved}/${Ee.total} aprovados (${Ee.healthPct}%), ${Ee.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${Ba(Ee.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},ta.map(y=>{const H=Math.max(0,Math.min(100,y.healthPct)),te=y.online>0&&H>=70?"ok":y.online>0||H>=40?"warn":"danger",me=H>=70?"ok":H>=40?"warn":"danger",_e=Ee?.provider===y.provider;return o("div",{key:y.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":_e?"true":"false","data-chart-provider-row":y.provider,onMouseEnter:()=>Xe(y),onFocus:()=>Xe(y),onBlur:()=>Xe(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},tt(t,{platform:y.provider,groupId:y.provider,groupLabel:y.displayName,size:16,hostIcons:k}),o("span",{className:"rt-prov-name"},y.displayName),o("span",{className:"nm-led","data-tone":te,"data-provider-led":y.provider,title:`${y.online} online`,"aria-label":`${y.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${y.approved}/${y.total} aprov.`),o("span",null,Ba(y.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${y.approved} de ${y.total} aprovados (${H}%)`},o("div",{className:"rt-track-fill","data-tone":me,style:{width:`${Math.max(H>0?4:0,H)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},Fe?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":F==="all"?"true":"false",onClick:()=>{G("all"),Re(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(U.totalActive))),U.providers.map(y=>o("button",{key:y.id,type:"button",className:"rt-chip","data-provider-chip":y.id,"data-active":F===y.id?"true":"false",onClick:()=>{G(y.id),Re(1)}},tt(t,{brand:y.brand,groupId:y.id,groupLabel:y.label,size:14,hostIcons:k}),o("span",null,y.label),o("span",{className:"rt-chip-count"},String(y.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},m&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:m},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:Dt,disabled:Y||I||de.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},Y?W||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Tt,disabled:I||Y},I?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:N,onChange:y=>{$(y.target.value),Re(1)}},_c.map(y=>o("option",{key:y.id,value:y.id},y.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:q.strategy,onChange:y=>{ze(H=>({...H,strategy:y.target.value})),Re(1)}},Sc.map(y=>o("option",{key:y.id,value:y.id},y.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:q.maxCostPerReqUsd===null?"":String(q.maxCostPerReqUsd),onChange:y=>{const H=y.target.value?Number(y.target.value):null;ze(te=>({...te,maxCostPerReqUsd:H})),Re(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:E,onChange:y=>{ie(y.target.value),Re(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":le?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:le,onChange:y=>{xe(!!y.target.checked),Re(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":q.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:q.forceFree,onChange:y=>{ze(H=>({...H,forceFree:!!y.target.checked})),Re(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":Ue?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},Ue!=null&&Ue.pinned?"Fixado":"Auto #1"),Ue&&tt(t,{model:Ue.model,platform:Ue.platform,groupId:Ue.group,size:16,hostIcons:k}),o("span",{className:"rt-winner-name",title:Ue?Ue.model:void 0},Ue?Ye(Ue.model):"Nenhum eleg\xEDvel"),Ue&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${ko(Ue.score)}, ${Ue.calls.toLocaleString("pt-BR")} reqs, ${Js(Ue.avgCostUsd)}`)),He.length>0&&(()=>{var y,H;const te=He.find(ye=>ye.key===ne)||He[0],me=String(((y=te?.config)==null?void 0:y.model)||"").trim(),_e=String(((H=te?.config)==null?void 0:H.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:me?`Modelo atual: ${me}`:"Modelo padr\xE3o"},tt(t,{model:me||void 0,groupId:_e||void 0,size:16,hostIcons:k})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:ne,onChange:ye=>P(ye.target.value)},He.map(ye=>o("option",{key:ye.key,value:ye.key},ye.name||ye.key)))),Ue&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>$t(Ue.model,Ue.group),disabled:J!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),Ut("Modelo","model"),Ut("Nota","score","right"),Ut("Lat\xEAncia p50","latency","right"),Ut("Chamadas","calls","right"),Ut("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,de.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):de.items.map((y,H)=>{var te;const me=(de.page-1)*ke+H+1,_e=Ye(y.model),ye=qe===y.model,$e=y.quarantined?"danger":y.online===!0?"ok":y.online===!1?"danger":"idle",ya=y.quarantined?"Quarentena":y.online===!0?"Online":y.online===!1?"Erro":"Sem teste",Za=rn(y.group),Ci=wo(y),ba=Js(y.avgCostUsd,{isFree:y.isFree,estimatedProbeUsd:((te=u?.[y.model])==null?void 0:te.estimatedCostUsd)??null}),Ni=p?Cr(t,`Modo de acesso de ${_e}`,[nt(t,{kind:"auto","aria-label":`Auto para ${_e}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:y.accessMode==="auto",hostUI:b,onClick:()=>p(y.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":y.model}}),nt(t,{kind:"vip","aria-label":`VIP para ${_e}`,title:"VIP: reservado para Iris e Conselho",active:y.accessMode==="vip",hostUI:b,onClick:()=>p(y.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":y.model}}),nt(t,{kind:"block","aria-label":`Bloquear ${_e}`,title:"Bloqueado para roteamento autom\xE1tico",active:y.accessMode==="blocked",destructive:!0,hostUI:b,onClick:()=>p(y.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":y.model}})]):nt(t,{kind:y.autoAssignBlocked?"block":"auto","aria-label":y.autoAssignBlocked?`Desbloquear ${_e}`:`Bloquear ${_e} para auto`,title:y.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!y.autoAssignBlocked,destructive:y.autoAssignBlocked,hostUI:b,onClick:()=>Ke(y.model)});return o("tr",{key:y.model,"data-ranking-row":y.model,"data-blocked":y.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String(me)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},tt(t,{model:y.model,platform:y.platform,groupId:y.group,size:16,hostIcons:k})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:y.model,"data-model-display":"true"},_e),ye&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),y.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,Za),y.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":y.toolCallOk?"true":"false",title:y.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},y.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":$e==="idle"?void 0:$e,title:y.inLadder?`Ativo na escada${y.ladderTiers.length?` (${y.ladderTiers.join(", ")})`:""}`:y.ladderExclusionReason||ya},o("span",{className:"nm-led","data-tone":$e==="idle"?void 0:$e}),ya))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},ko(y.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},Ba(Ci)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},y.calls>0?y.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},ba),o("td",{"data-col":"mode"},Ni),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},nt(t,{kind:"pin","aria-label":ye?`Desafixar ${_e}`:`Fixar ${_e} neste tier`,title:ye?"Desafixar deste tier":`Fixar como padr\xE3o para ${N}`,active:ye,hostUI:b,onClick:()=>it(y.model),dataAttrs:{"data-row-action":"pin","data-model":y.model}}),nt(t,{kind:"test","aria-label":`Testar ${_e}`,title:"Testar lat\xEAncia e resposta HTTP 200",hostUI:b,onClick:()=>void d(y.model),dataAttrs:{"data-row-action":"test","data-model":y.model}}),nt(t,{kind:"apply","aria-label":`Aplicar ${_e} no agente`,title:He.length===0?"Nenhum agente selecionado":y.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:He.length===0||y.accessMode==="blocked"||J===y.model,busy:J===y.model,hostUI:b,onClick:()=>void $t(y.model,y.group),dataAttrs:{"data-row-action":"apply","data-model":y.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,de.total===0?"0 modelos":`Mostrando ${de.startIdx}\u2013${de.endIdx} de ${de.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},Cc.map(y=>o("button",{key:y,type:"button",className:"nm-seg-btn","data-page-size":String(y),"data-active":ke===y?"true":"false",onClick:()=>{Ie(y),Re(1)}},`${y}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:de.page<=1,onClick:()=>Re(y=>Math.max(1,y-1))},"Anterior"),o("span",{className:"nm-num"},`${de.page}/${de.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:de.page>=de.totalPages,onClick:()=>Re(y=>Math.min(de.totalPages,y+1))},"Pr\xF3xima")))))}}function Fc(a,e){var t,o;if(!e)return null;try{const n=a?.agents,r=Array.isArray((o=(t=n?.snapshot)==null?void 0:t.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(e.pubkey||"").trim().toLowerCase(),l=String(e.agentKey||"").trim(),d=String(e.name||"").trim().toLowerCase(),s=(l?r.find(u=>String(u?.key||"")===l):null)||(i?r.find(u=>String(u?.pubkey||"").toLowerCase()===i):null)||(d?r.find(u=>String(u?.name||"").toLowerCase()===d):null)||null;if(!s)return null;const c=(typeof n?.types=="function"?n.types():[]).find(u=>String(u?.key||"")===String(s.type||"")),p=Array.isArray(c?.tabs)?c.tabs:[],m=p.find(u=>u?.role==="activity"&&typeof u?.component=="function")||p.find(u=>typeof u?.component=="function"&&/activity|transcript/i.test(String(u?.id||u?.title||"")))||null;return m!=null&&m.component?{rawAgent:s,ActivityTabComponent:m.component}:null}catch{return null}}function Pc(a){const e=a.react,t=e.createElement,o=typeof e?.Component=="function"?class extends e.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?t("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},t("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),t("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,l;e.useEffect(()=>{if(!n)return;const _=T=>{T.key==="Escape"&&r()};return window.addEventListener("keydown",_),()=>window.removeEventListener("keydown",_)},[n,r]);const d=e.useMemo(()=>Fc(a,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),s=e.useCallback(()=>{},[]),c=e.useCallback(async()=>{},[]),p=e.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),m=e.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:s}},[n?.channelId,n?.opening,s]);if(!n)return null;const u=d?.rawAgent||null,f=d?.ActivityTabComponent||null,x=u?.name||n.name||n.agentKey||"Agente",v=(i=u?.config)!=null&&i.model?`${((l=u?.config)==null?void 0:l.provider)||"goose"} / ${u.config.model}`:"",g=`${u?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return t("div",{"data-nm-activity-drawer":"true",onClick:_=>{_.target===_.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},t("aside",{role:"complementary","aria-label":`Atividade de ${x}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},t("style",null,`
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
          `),t("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},u!=null&&u.picture?t("img",{src:u.picture,alt:x,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):t("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},x.slice(0,2).toUpperCase()),t("div",{style:{flex:1,minWidth:0}},t("div",{title:`Atividade de ${x}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${x}`),v&&t("div",{title:v,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},v)),t("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),t("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},f&&u?t(o,{resetKey:g},t(f,{key:`${u.key}:${n.channelId||""}:${n.rootId||""}`,agent:u,conversation:p,initialTranscript:m,close:r,save:c})):t("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${x} neste dispositivo.`))))}}const Lc=`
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
`;function Tr(a){const e=String(a||"").toLowerCase();return e.includes(":free")||e.includes("-free")||e.endsWith("free")}function sn(a){return String(a||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function Zs(a){const e=new Date(a);return`${e.getUTCFullYear()}-${String(e.getUTCMonth()+1).padStart(2,"0")}-${String(e.getUTCDate()).padStart(2,"0")}`}function Oc(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);if(!t)return a;const o=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3]));return Zs(o+e*864e5)}const Dc=5*60*1e3;function Ec(a,e,t,o,n,r,i){var l,d;if(!a)return null;const s=[];for(let c=1;c<=n;c++){const p=`${po}usage_list_p${c}_${o}_${e}_${t}___`;let m=null;try{m=a.getItem(p)}catch{return null}if(!m)return c===1?null:s;try{const u=JSON.parse(m),f=Date.parse(u?.fetched_at||"");if(!Number.isFinite(f)||Math.abs(r-f)>i)return null;const x=Array.isArray((l=u?.data)==null?void 0:l.items)?u.data.items:[];s.push(...x);const v=typeof((d=u?.data)==null?void 0:d.pages)=="number"?u.data.pages:null;if(x.length<o||v!==null&&c>=v)break}catch{return null}}return s}async function el(a,e){var t;const o=String(e.token||"").trim();if(!o||o==="connected")return{};if(!St(o,e.preferMcp))return{};try{const n=e.nowMs??Date.now(),r=Zs(n),i=Oc(r,-29),l=e.maxPages??5,d=100,s=e.storage!==void 0?e.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=Ec(s,i,r,d,l,n,e.cacheTtlMs??Dc);if(c!==null)return c.length>0?al(c):{};const p=await Ct(a,{getToken:()=>o,storage:s,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:l,pageSize:d}),m=Array.isArray((t=p.data)==null?void 0:t.items)?p.data.items:[];return m.length>0?al(m):{}}catch{return{}}}function Uc(a){const e=String(a||"").trim();if(!e)return"AG";const t=e.split(/\s+/).filter(Boolean);return t.length>=2?`${t[0].charAt(0)}${t[1].charAt(0)}`.toUpperCase():e.slice(0,2).toUpperCase()}function tl(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function qc(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":Math.trunc(a).toLocaleString("pt-BR")}function Bc(a,e=Date.now()){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function $r(a){const e=String(a||"").trim();return e?e.replace(/\s*\([^)]*\)\s*$/g,"").trim()||e:"padr\xE3o"}function Ir(a,e){return String(a||"").trim().toLowerCase().startsWith("tier/")?"unknown":Ca({model:a,groupId:e})}function zr(a,e,t){const o=String(e||"").trim().toLowerCase(),n=String(t||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":Kt[a]||"Outros"}function al(a){const e={};for(const t of a||[]){if(!t||typeof t!="object")continue;const o=jn(t.session_id);if(!o||o===na)continue;const n=sn(o);if(!n)continue;e[n]||(e[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=e[n];r.requests30d+=1;const i=t.actual_cost??t.total_cost,l=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=l,typeof t.created_at=="string"&&t.created_at.trim()){const d=Date.parse(t.created_at),s=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(d)&&(!Number.isFinite(s)||d>s)&&(r.lastUsedAt=t.created_at)}}return e}function Rc(a,e){if(!e||typeof e!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const t=new Set,o=sn(a.key),n=sn(a.name);a.key&&t.add(a.key),o&&t.add(o),n&&t.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&t.add(r.slice(6)),r.startsWith("agent-")&&t.add(r.slice(6)));for(const r of t){const i=e[r];if(i)return i}for(const[r,i]of Object.entries(e)){const l=sn(r);if(l&&t.has(l))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function ln(a){var e,t;try{const o=((t=(e=a?.agents)==null?void 0:e.snapshot)==null?void 0:t.call(e))||{},n=new Set(Array.isArray(o.running)?o.running.map(l=>String(l?.key||"")):[]),r=new Set,i=[];for(const l of[o.agents,o.running])if(Array.isArray(l))for(const d of l){const s=String(d?.key||"").trim();if(!s||r.has(s))continue;r.add(s);const c=d!=null&&d.config&&typeof d.config=="object"?d.config:{},p=String(d?.name||c?.name||s).trim()||s,m=typeof d?.picture=="string"&&d.picture.trim()?d.picture.trim():void 0;i.push({key:s,pubkey:typeof d?.pubkey=="string"?d.pubkey:void 0,name:p,picture:m,running:n.has(s)||d?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((l,d)=>l.running!==d.running?l.running?-1:1:l.name.localeCompare(d.name,"pt-BR"))}catch{return[]}}function jc(a,e){const t=a.createElement;return t("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},t("div",{className:"nm-agents-filter-row"},t("input",{type:"search",className:"nm-input nm-agents-search",placeholder:e.searchPlaceholder,"aria-label":e.searchPlaceholder,"data-agent-search":"true",value:e.search,onChange:o=>e.onSearchChange(o.target.value)}),t("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${e.totalCount})`},{id:"online",label:`Online (${e.onlineCount})`},{id:"inactive",label:`Inativo (${e.inactiveCount})`}].map(o=>t("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":e.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":e.statusFilter===o.id?"true":"false",onClick:()=>e.onStatusFilterChange(o.id)},o.label))),t("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:e.sortBy,onChange:o=>e.onSortChange(o.target.value)},t("option",{value:"spend"},"Ordenar: gasto 30 d"),t("option",{value:"name"},"Ordenar: nome"),t("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),t("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},e.chips.map(o=>t("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,t("span",null,o.label),typeof o.count=="number"&&t("span",{className:"nm-filter-chip-count"},`${o.count}`))),e.hasActiveFilters&&t("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:e.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function ol(a,e){const t=a.react,o=t.createElement,n=Pc(a);return function({models:r,disabledModels:i,modelTests:l,onNotify:d,vipPolicy:s,onToggleVipAgent:c,onFailoverAgent:p,agentUsageBySlug:m,renderModelMark:u,hostUI:f,nowMs:x}){const[v,g]=t.useState(()=>ln(a)),[_,T]=t.useState(""),[h,S]=t.useState("all"),[b,k]=t.useState(!1),[w,C]=t.useState("all"),[A,N]=t.useState(!1),[$,F]=t.useState("spend"),[G,q]=t.useState(null),[L,M]=t.useState({}),[K,O]=t.useState(null),[Z,I]=t.useState(null),[D,Y]=t.useState(!1),se=t.useCallback(()=>{g(ln(a))},[]);t.useEffect(()=>{se();const V=a?.agents;if(typeof V?.subscribe=="function")try{const U=V.subscribe(()=>{se()});return()=>{typeof U=="function"&&U()}}catch{}},[se]),t.useEffect(()=>{let V=!0;return la(a).then(U=>{if(!V)return;const ue=Sa(),Ce=da({catalogModels:r,groups:e,usageByModel:U.byModel,usageSampleSize:U.sampleSize,liveProbes:l,disabledModels:i,tier:"tier2_balanced",policy:ue}),de=Ce.bestByTier.tier2_balanced||Ce.bestByTier.geral;de!=null&&de.model&&de!=null&&de.group&&O({model:de.model,group:de.group})}).catch(()=>{}),()=>{V=!1}},[r,i,l]);const W=t.useMemo(()=>{const V=qa(a);return V.foundNames.length>0||!f?V:qa(f)},[f]),B=t.useMemo(()=>{if(!f||typeof f!="object")return null;const V=(Ce,de)=>{try{return Ce[de]}catch{return}},U=V(f,"IconButton"),ue=V(f,"Tooltip");return typeof U!="function"&&typeof ue!="function"?null:{IconButton:typeof U=="function"?U:void 0,Tooltip:typeof ue=="function"?ue:void 0}},[f]),ne=m??{},P=t.useMemo(()=>{const V=new Set(i||[]),U=(r||[]).filter(ue=>ue?.id&&!V.has(ue.id)).map(ue=>({id:String(ue.id),group:String(ue.primaryGroup||Array.isArray(ue.groups)&&ue.groups[0]||"")}));return U.length>0?U:Object.values(e||{}).map(ue=>({id:ue.defaultModel,group:ue.id}))},[r,i]),J=t.useMemo(()=>v.map(V=>{const U=Rc(V,ne),ue=U.cost30dUsd>0||U.requests30d>0||!!U.lastUsedAt,Ce=Ir(V.model,V.provider),de=V.model.toLowerCase().startsWith("tier/")||V.provider.toLowerCase()==="nexusmind_router"?"router":Ce,Te=zr(Ce,V.model,V.provider),Ue=U.lastUsedAt?Date.parse(U.lastUsedAt):NaN;return{agent:V,usage:U,hasUsage:ue,brand:Ce,providerBucket:de,providerLabel:Te,lastUsedMs:Number.isFinite(Ue)?Ue:0}}),[v,ne]),Q=t.useMemo(()=>{const V=new Map;for(const U of J){const ue=V.get(U.providerBucket);ue?ue.count+=1:V.set(U.providerBucket,{key:U.providerBucket,brand:U.brand,label:U.providerLabel,count:1,sampleModel:U.agent.model})}return Array.from(V.values()).sort((U,ue)=>ue.count!==U.count?ue.count-U.count:U.label.localeCompare(ue.label,"pt-BR"))},[J]),le=t.useMemo(()=>{const V=_.trim().toLowerCase();return J.filter(U=>{const{agent:ue,hasUsage:Ce,providerBucket:de,providerLabel:Te}=U;return!(h==="online"&&!ue.running||h==="inactive"&&ue.running||b&&!Ce||w!=="all"&&de!==w||A&&!Tr(ue.model)||V&&!ue.name.toLowerCase().includes(V)&&!ue.model.toLowerCase().includes(V)&&!ue.provider.toLowerCase().includes(V)&&!Te.toLowerCase().includes(V))}).sort((U,ue)=>$==="name"?U.agent.name.localeCompare(ue.agent.name,"pt-BR"):$==="last_used"?ue.lastUsedMs!==U.lastUsedMs?ue.lastUsedMs-U.lastUsedMs:ue.usage.cost30dUsd!==U.usage.cost30dUsd?ue.usage.cost30dUsd-U.usage.cost30dUsd:U.agent.name.localeCompare(ue.agent.name,"pt-BR"):ue.usage.cost30dUsd!==U.usage.cost30dUsd?ue.usage.cost30dUsd-U.usage.cost30dUsd:ue.usage.requests30d!==U.usage.requests30d?ue.usage.requests30d-U.usage.requests30d:U.agent.running!==ue.agent.running?U.agent.running?-1:1:U.agent.name.localeCompare(ue.agent.name,"pt-BR"))},[J,_,h,b,w,A,$]),xe=_.trim().length>0||h!=="all"||b||w!=="all"||A,E=t.useMemo(()=>le.filter(V=>V.hasUsage),[le]),ie=t.useMemo(()=>le.filter(V=>!V.hasUsage),[le]),ae=!xe&&$==="spend"&&E.length>0&&ie.length>0,ee=ae?E:le,ce=ae?ie:[],Se=D,ke=t.useMemo(()=>v.filter(V=>Tr(V.model)).length,[v]),Ie=t.useMemo(()=>v.filter(V=>V.running).length,[v]),We=Math.max(0,v.length-Ie),Re=t.useMemo(()=>J.filter(V=>V.hasUsage).length,[J]),j=t.useMemo(()=>J.reduce((V,U)=>V+U.usage.cost30dUsd,0),[J]),we=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],Ee=V=>{const U=String(V||"").toLowerCase();return/\biris\b/.test(U)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(U)&&!/arquit/.test(U)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(U)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(U)?"tier/fast":"tier/code"},Xe=(V,U,ue)=>{if(String(V||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const Ce=P.find(de=>de.id===V);if(Ce!=null&&Ce.group)return Ce.group;if(U&&V===U&&ue)return ue},Fe=V=>{const U=String(V||"").toLowerCase();if(U.startsWith("tier/"))return"nexusmind_router";const ue=P.find(Ce=>Ce.id===V);return ue!=null&&ue.group?ue.group:U.includes("grok")?"nexusmind_grok":U.includes("gemini")||U.includes("thinking")?"nexusmind_antigravity":U.includes("claude")?"nexusmind_anthropic":"nexusmind_openai"},[z,ge]=t.useState(!1),fe=async()=>{const V=a?.agents;if(typeof V?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}ge(!0);let U=0;try{const ue=ln(a);for(const Ce of ue){const de=Ee(Ce.name);if(Ce.provider.toLowerCase()==="nexusmind_router"&&Ce.model.toLowerCase()===de)continue;const Te={...Ce.config&&typeof Ce.config=="object"?Ce.config:{},provider:"nexusmind_router",model:de};try{await V.save(Ce.key,{config:Te}),U+=1}catch{}}se(),d({type:"success",text:U>0?`${U} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{ge(!1)}},ve=async(V,U,ue)=>{var Ce,de;const Te=a?.agents;if(typeof Te?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const Ue=ue||Fe(U);q(V.key);try{const qe=ln(a).find(it=>it.key===V.key)||V,Ke={...qe.config&&typeof qe.config=="object"?qe.config:{},provider:Ue,model:U};await Te.save(V.key,{config:Ke}),se(),d({type:"success",text:`${V.name} atualizado para ${U} (${Ue.replace("nexusmind_","")}).`});try{(de=(Ce=a?.notifications)==null?void 0:Ce.notify)==null||de.call(Ce,{title:"NexusMind Gateway",body:`${V.name} \u2192 ${U}`})}catch{}}catch(qe){d({type:"error",text:`Falha ao atualizar ${V.name}: ${qe?.message||qe}`})}finally{q(null)}},je=()=>{var V,U;try{(U=(V=a?.navigation)==null?void 0:V.open)==null||U.call(V,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},he=(V,U,ue=16)=>{if(ue===16&&typeof u=="function")return u(V,U);const Ce=Ir(V,U),de=zr(Ce,V,U),Te=String(V||"").toLowerCase().startsWith("tier/")||String(U||"").toLowerCase()==="nexusmind_router";return tt(t,{brand:Ce,model:Te?de:V,groupId:U,groupLabel:de,size:ue,hostIcons:W,title:de})},ze=V=>{const{agent:U,usage:ue}=V,Ce=G===U.key,de=Tr(U.model),Te=L[U.key]??U.model,Ue=Xe(Te,U.model,U.provider),qe=!!(Te&&Te!==U.model),Ke=!!(s&&oa(U.name,s)),it=!!(K&&!Ke&&U.model!==K.model),Tt=he(U.model,U.provider,16),Dt=Ir(Te,Ue),$t=zr(Dt,Te,Ue),rt=String(Te||"").toLowerCase().startsWith("tier/")||String(Ue||"").toLowerCase()==="nexusmind_router",pt=tt(t,{brand:Dt,model:rt?$t:Te,groupId:Ue,groupLabel:$t,size:16,hostIcons:W,title:$t}),Et=tl(ue.cost30dUsd),va=qc(ue.requests30d),_t=Bc(ue.lastUsedAt,x);return o("div",{key:U.key,className:"nm-agent-row",role:"listitem","data-agent-row":U.key},o("div",{className:"nm-agent-main"},U.picture?o("img",{src:U.picture,alt:U.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},Uc(U.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:U.name},U.name),Ke&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":U.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:U.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),U.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},Tt?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Tt):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":U.key,title:U.model},U.model),de&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":U.key,title:ue.requests30d>0?`${Et} em 30 d (${va} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ue.cost30dUsd>0?600:400,color:ue.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},Et),o("span",{className:"nm-num","data-agent-last-used":U.key,title:ue.lastUsedAt?`\xDAltimo uso: ${ue.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},_t))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":U.key,"data-agent-picker-brand":Dt},o("span",{"data-agent-picker-mark":U.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},pt),o("select",{"data-agent-model-select":U.key,"aria-label":`Modelo de ${U.name}`,title:Te,value:Te,onChange:Ze=>M(dt=>({...dt,[U.key]:Ze.target.value}))},!we.some(Ze=>Ze.id===U.model)&&!P.some(Ze=>Ze.id===U.model)&&o("option",{key:"__current",value:U.model},$r(U.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},we.map(Ze=>o("option",{key:Ze.id,value:Ze.id},$r(Ze.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},P.slice(0,80).map(Ze=>o("option",{key:Ze.id,value:Ze.id},$r(Ze.id)))))),qe&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":U.key,onClick:()=>ve(U,Te),disabled:Ce,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},Ce?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":U.key},nt(t,{kind:"test","aria-label":`Atividade de ${U.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${U.name}`,hostUI:B,onClick:()=>{I({agentKey:U.key,pubkey:U.pubkey,name:U.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":U.key}}),c&&s&&nt(t,{kind:"vip","aria-label":Ke?`Remover prote\xE7\xE3o VIP de ${U.name}`:`Proteger ${U.name} como VIP`,title:Ke?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:Ke,hostUI:B,onClick:()=>c(U.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":U.key}}),p&&nt(t,{kind:"power","aria-label":`Failover de ${U.name}`,title:`Failover \u2014 trocar modelo de ${U.name} respeitando isolamento VIP`,disabled:Ce,busy:Ce,hostUI:B,onClick:async()=>{q(U.key);try{await p(U.key),se()}finally{q(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":U.key}}),it&&nt(t,{kind:"qualify","aria-label":`Usar modelo #1 em ${U.name}`,title:`Usar #1 (${K.model})`,disabled:Ce,busy:Ce,hostUI:B,onClick:()=>ve(U,K.model,K.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":U.key}}))))},He=[{id:"used-30d",label:"Com uso em 30 d",count:Re,active:b,onClick:()=>k(V=>!V),dataAttrs:{"data-agent-filter-used30d":"true"}},...ke>0?[{id:"only-free",label:"S\xF3 :free",count:ke,active:A,onClick:()=>N(V=>!V),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...Q.map(V=>({id:`prov:${V.key}`,label:V.label,count:V.count,icon:tt(t,{brand:V.brand,model:V.key==="router"?V.label:V.sampleModel,groupLabel:V.label,size:14,hostIcons:W,title:V.label}),active:w===V.key,onClick:()=>C(U=>U===V.key?"all":V.key),dataAttrs:{"data-agent-provider-chip":V.key}}))],Ge=()=>{T(""),S("all"),k(!1),C("all"),N(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},an),o("style",{"data-nm-agents-v5":"true"},Lc),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${v.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Ie} online`),j>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},tl(j))):v.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),ke>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${ke} usando :free`),K&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${K.model}`},`#1 ${K.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:z,onClick:fe,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},z?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:se,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:je,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),jc(t,{search:_,onSearchChange:T,searchPlaceholder:"Buscar agente ou modelo",statusFilter:h,onStatusFilterChange:S,totalCount:v.length,onlineCount:Ie,inactiveCount:We,sortBy:$,onSortChange:F,chips:He,hasActiveFilters:xe,onClearFilters:Ge}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},ee.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},v.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):ee.map(ze)),ce.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":Se?"true":"false",onClick:()=>Y(V=>!V),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${ce.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},Se?"Ocultar":"Mostrar")),Se&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},ce.map(ze)))),o(n,{target:Z,onClose:()=>I(null)}))}}function Fr(a){const e=a.errorCause||a.reason||"",t=lo(e,a.httpStatus),o=a.errorCause?a.errorCause:Gn(a.errorKind,a.reason,t);return a.errorKind!=="unknown"&&a.errorKind!=="ok"?{badge:t?`HTTP ${t} \xB7 ${a.errorKind}`:a.errorKind,detail:o}:t?{badge:`HTTP ${t}`,detail:o}:/manual/i.test(e)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const nl={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},rl={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},il="nexusmind_quarantine_v1",sl="nexusmind_failover_log_v1",ll="nexusmind_autopilot_cfg_v1",Kc="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function dn(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,ll);if(!t)return{...nl};const o=JSON.parse(t);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...nl}}}function Wc(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,ll,JSON.stringify(a))}catch{}}function Gt(a=Date.now()){var e,t;try{const o=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,il);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,l]of Object.entries(n)){const d=Date.parse(l?.expiresAt||"");Number.isFinite(d)&&d>a&&(r[i]=l)}return r}catch{return{}}}function Pr(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,il,JSON.stringify(a))}catch{}}function dl(a,e,t,o,n,r=Date.now()){const i=ka(t,o),l=rl[i]||rl.unknown,d=Gt(r),s=d[a],c={model:a,group:e,reason:String(t||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+l).toISOString(),hitCount:(s?.hitCount||0)+1,lastAgent:n||s?.lastAgent};return d[a]=c,Pr(d),c}function Lr(a){if(!a)return Pr({}),{};const e=Gt();return delete e[a],Pr(e),e}function _o(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,sl);if(!t)return[];const o=JSON.parse(t);return Array.isArray(o)?o:[]}catch{return[]}}async function ul(a,e){var t,o;const n=_o(),r=[e,...n].slice(0,60);try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,sl,JSON.stringify(r))}catch{}const i=a?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(Kc,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function cl(a){var e,t,o,n,r;const i=a.vipPolicy||aa(),l=a.qualityBench||Fa(),d=a.quarantines||Gt(),s=a.disabledModels||[],c=oa(a.agentName,i),p=String(a.currentModel||"").trim().toLowerCase(),m=h=>!!d[h],u=h=>{const S=l[h];return!!(S&&!S.online)};if(c){const h=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(w=>{if(!w||st(w)||w.toLowerCase()===p)return!1;const C=kt(w,a.groups);return!(Ia(w,C?.id,i,s)==="blocked"||m(w)||u(w))}),S=w=>w.sort((C,A)=>{const N=l[C],$=l[A],F=(N!=null&&N.toolCallOk?50:0)+(N?.qualityScore??0);return($!=null&&$.toolCallOk?50:0)+($?.qualityScore??0)-F}),b=h.filter(w=>!Bt(w));if(b.length>0){S(b);const w=b[0],C=kt(w,a.groups);return{ok:!0,isVip:!0,model:w,group:C?.id||"nexusmind_anthropic",score:((e=l[w])==null?void 0:e.qualityScore)??95,reason:`Failover VIP pago para ${a.agentName}: ${w} (${C?.id||"vip"}).`}}const k=(((t=a.rankingSnapshot)==null?void 0:t.models)||[]).filter(w=>{var C;const A=String(w?.model||"").trim();if(!A||A.toLowerCase()===p||st(A)||Bt(A)||w.isDisabled||w.online===!1||m(A)||u(A))return!1;const N=w.group||((C=kt(A,a.groups))==null?void 0:C.id);if(Ia(A,N,i,s)==="blocked")return!1;const $=l[A];return!!(w.evalApproved===!0||w.toolCallOk===!0||$&&$.online&&$.toolCallOk===!0)}).sort((w,C)=>(C.score||0)-(w.score||0));if(k.length>0){const w=k[0];return{ok:!0,isVip:!0,model:w.model,group:w.group||((o=kt(w.model,a.groups))==null?void 0:o.id)||"nexusmind_openai",score:w.score??90,reason:`Failover VIP (pago alternativo) para ${a.agentName}: ${w.model}.`}}if(h.length>0){S(h);const w=h[0],C=kt(w,a.groups);return{ok:!0,isVip:!0,model:w,group:C?.id||"nexusmind_openai",score:((n=l[w])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${a.agentName}: ${w}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${a.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const f=[],x=new Set,v=(h,S,b,k)=>{var w;const C=String(h||"").trim();if(!C||x.has(C.toLowerCase())||C.toLowerCase()===p||st(C))return;x.add(C.toLowerCase());const A=S||((w=kt(C,a.groups))==null?void 0:w.id)||"nexusmind_openai";if(Ia(C,A,i,s)!=="auto"||m(C)||u(C))return;const N=l[C],$=!!(k===!0||N&&N.online&&N.toolCallOk===!0);if(N&&N.toolCallOk===!1)return;const F=$?40:0,G=N?N.qualityScore*.65+b*.35:b;f.push({model:C,group:A,score:Number((G+F).toFixed(1)),toolCallOk:N?N.toolCallOk:$?!0:null,evalApproved:$})};for(const h of((r=a.rankingSnapshot)==null?void 0:r.models)||[])h.isDisabled||h.online===!1||v(h.model,h.group,h.score,!!(h.evalApproved??h.toolCallOk));const g=f.some(h=>h.evalApproved);if(!g)for(const h of Object.values(a.groups))h!=null&&h.defaultModel&&v(h.defaultModel,h.id,65,!1);const _=g?f.filter(h=>h.evalApproved):f;_.sort((h,S)=>h.evalApproved!==S.evalApproved?h.evalApproved?-1:1:h.toolCallOk===!0!=(S.toolCallOk===!0)?h.toolCallOk===!0?-1:1:S.score-h.score);const T=_[0];return T?{ok:!0,isVip:!1,model:T.model,group:T.group,score:T.score,reason:`Failover Eval-First para ${a.agentName}: ${T.model} (${T.group}, score ${T.score}${T.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${a.agentName}.`}}async function Gc(a,e,t,o,n){if(!o.ok||!o.model)return o;const r=a?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(l=>!l.isDisabled&&l.online!==!1&&(l.evalApproved===!0||l.toolCallOk===!0)).filter(l=>t?l.accessMode!=="blocked":l.accessMode==="auto"||!l.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const l=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${e} (${t?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),d=String(l?.choice||l?.decision||l?.option||"").toLowerCase(),s=i.find(c=>d.includes(String(c.model||"").toLowerCase()));if(s&&s.model!==o.model)return{...o,model:s.model,group:s.group,score:s.score,reason:`${o.reason} [Decision API \u2192 ${s.model}]`}}catch{}return o}async function So(a,e,t){var o,n,r,i,l;const d=a?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...s.running||[],...s.agents||[]],p=String(t.agentKeyOrName||"").trim().toLowerCase(),m=c.find(N=>String(N?.key||"").toLowerCase()===p||String(N?.name||"").toLowerCase()===p||String(N?.name||"").toLowerCase().includes(p)),u=m?.name||t.agentKeyOrName,f=m?.key||t.agentKeyOrName,x=((n=m?.config)==null?void 0:n.model)||null,v=((r=m?.config)==null?void 0:r.provider)||((i=kt(x||"",e))==null?void 0:i.id)||"nexusmind_openai",g=t.vipPolicy||aa(),_=oa(u,g),T=lo(t.errorText,t.httpStatus),h=t.errorText?ka(t.errorText,T):"unknown",S=Gn(h,t.errorText||"Failover acionado manualmente",T);if(String(v).toLowerCase()==="nexusmind_router"||String(x||"").toLowerCase().startsWith("tier/")){const N={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:f,agentName:u,isVip:_,fromModel:x,toModel:x,toGroup:"nexusmind_router",reason:t.errorText||"Roteador local ativo",httpStatus:T,errorKind:h,errorCause:S,trigger:t.trigger,applied:!1,wokeAgent:!1,note:`${u} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${x}); failover tratado in-flight.`};return await ul(a,N),N}x&&t.errorText&&dl(x,v,t.errorText,t.httpStatus,u);let b=cl({agentName:u,currentModel:x,rankingSnapshot:t.rankingSnapshot,vipPolicy:g,qualityBench:t.qualityBench,disabledModels:t.disabledModels,groups:e});b=await Gc(a,u,_,b,t.rankingSnapshot);let k=!1,w=!1,C=b.reason;if(b.ok&&b.model&&m&&typeof d?.save=="function")try{const N={...m.config&&typeof m.config=="object"?m.config:{},model:b.model,provider:b.group||"nexusmind_openai"};if(await d.save(m.key,{config:N}),k=!0,t.wakeAfter&&typeof d?.wake=="function")try{await d.wake(m.key),w=!0}catch{}if(t.notify&&typeof((l=a?.notifications)==null?void 0:l.send)=="function")try{a.notifications.send({title:_?`Failover VIP \xB7 ${u}`:`Failover Autom\xE1tico \xB7 ${u}`,body:`${x||"anterior"} \u2192 ${b.model} (${h})`})}catch{}}catch(N){C=`Falha ao salvar agente: ${N?.message||N}`}else m||(C=`Agente '${t.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const A={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:f,agentName:u,isVip:_,fromModel:x,toModel:b.model,toGroup:b.group,reason:t.errorText||"Failover acionado manualmente",httpStatus:T,errorKind:h,errorCause:S,trigger:t.trigger,applied:k,wokeAgent:w,note:C};await ul(a,A);try{const N=globalThis;typeof N?.dispatchEvent=="function"&&typeof N?.CustomEvent=="function"&&N.dispatchEvent(new N.CustomEvent("nexusmind.failover.completed",{detail:A}))}catch{}return A}function pl(a){var e,t,o,n,r;const i=[],l=(t=(e=a?.relay)==null?void 0:e.snapshot)==null?void 0:t.call(e),d=(o=l?.session)==null?void 0:o.agentActivity;if(!d||typeof d!="object")return i;const s=((r=(n=a?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...s.running||[],...s.agents||[]],p=new Map;for(const u of c)u!=null&&u.pubkey&&p.set(String(u.pubkey).toLowerCase(),u),u!=null&&u.key&&p.set(String(u.key).toLowerCase(),u);const m=d instanceof Map?Array.from(d.entries()):Object.entries(d);for(const[u,f]of m){const x=Array.isArray(f)?f:f&&typeof f=="object"?[f]:[];for(const v of x){const g=String(v?.error||v?.statusText||v?.message||"");if(!(v?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(g))||!g)continue;const _=ka(g);if(_==="ok"||_==="unknown")continue;const T=String(v?.agentPubkey||v?.pubkey||u||"").toLowerCase(),h=p.get(T),S=h?.key||u,b=h?.name||v?.agentName||u,k=String(v?.turnId||v?.id||v?.updatedAt||""),w=`${S}:${_}:${k||g.slice(0,48)}`;i.push({agentKey:S,agentName:b,errorText:g.slice(0,220),errorKind:_,signature:w})}}return i}function ml(a={}){const e=String(a.monitorHealth||"").trim().toLowerCase(),t=a.routerHealth,o=a.profileStatus,n=a.dashboardStatus,r=Number(a.modelsCount||0);return e==="critical"||e==="down"||e==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:t&&t.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||a.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:e==="warning"||e==="degraded"||t&&typeof t.openCircuits=="number"&&t.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||a.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:e==="healthy"||e==="ok"||t?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function gl(a,e){const t=a.createElement;return t("span",{className:"nm-health-pill","data-health":e.state,"data-tone":e.tone,title:e.title||e.label},t("i",{className:"nm-led","data-tone":e.tone,"aria-hidden":"true"}),t("span",null,e.label))}function fl(a,e){var t,o;const n=a.createElement,r=(t=e.hostUI)==null?void 0:t.PanelHeader,i=(o=e.hostUI)==null?void 0:o.Tabs,l=e.tabVariant??"segmented",d=typeof i=="function"&&e.tabsStyle!=="v3",s=e.tabs.map(f=>({value:f.id,label:f.count!==void 0&&f.count!==null&&f.count!==""?`${f.label} (${f.count})`:f.label,disabled:f.disabled})),c=d?n(i,{value:e.activeTab,items:s,label:e.navLabel??e.title,onValueChange:e.onTabChange,variant:l}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":e.navLabel??e.title,"data-variant":l},e.tabs.map(f=>{const x=e.activeTab===f.id,v=f.count!==void 0&&f.count!==null&&f.count!=="";return n("button",{key:f.id,type:"button",role:"tab","aria-selected":x?"true":"false",className:"nm-tab","data-active":x?"true":"false",disabled:!!f.disabled,onClick:()=>e.onTabChange(f.id)},f.label,v?n("span",{className:"nm-tab-count nm-num"},String(f.count)):null)})),p=n("span",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("span",{className:"nm-shell-title"},e.title),e.statusBadge??null),m=typeof r=="function"?n(r,{title:p,actions:e.actions,variant:e.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("h1",{className:"nm-shell-title"},e.title),e.statusBadge??null),e.actions?n("div",{className:"nm-shell-actions"},e.actions):null),u=d?n("div",{className:"nm-shell-nav-wrap"},c):c;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":d?"true":"false"},m,u,e.banner??null,n("div",{className:"nm-shell-body"},e.children))}const Vc="https://nexusmind.digital",un=`${Vc}/redeem`,vl="overview";function Or(a){const e=Number.isFinite(a)?a:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(e).replace(/\u00a0/g," ")}function hl(a={}){const e=Number(a.activeModelsCount||0),t=Number(a.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:e>0?e:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:t>0?t:void 0},...a.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function yl(a,e){const t=a.createElement;return t("div",{className:"nm-status-border","data-status":e.status,"data-pulse":e.pulse?"true":"false",role:e.ariaLabel?"region":void 0,"aria-label":e.ariaLabel,style:e.padding?{padding:e.padding}:void 0},e.children)}function Ra(a,e){const t=a.createElement,o=e.kind??"custom",n=e.tone??"neutral";return t("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:e.title??`${e.label}: ${e.value}`},t("span",{className:"nm-metric-chip-label"},e.label),t("span",{className:"nm-metric-chip-val"},e.value))}function Dr(a="accent"){switch(a){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function bl(a,e){const t=a.createElement,o=Math.max(40,e.width??112),n=Math.max(16,e.height??28),r=2,i=(e.values||[]).filter(g=>typeof g=="number"&&Number.isFinite(g)),l=Dr(e.tone);if(i.length===0)return t("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Sem dados"},t("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const d=Math.min(...i),s=Math.max(...i)-d||1,c=o-r*2,p=n-r*2,m=i.map((g,_)=>{const T=i.length===1?o/2:r+_/(i.length-1)*c,h=r+(1-(g-d)/s)*p;return[Number(T.toFixed(2)),Number(h.toFixed(2))]}),u=m.map(([g,_],T)=>`${T===0?"M":"L"}${g} ${_}`).join(" "),f=m[m.length-1],x=m[0],v=m.length>1?`${u} L${f[0]} ${n-r} L${x[0]} ${n-r} Z`:"";return t("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Tend\xEAncia"},v&&t("path",{d:v,fill:l,fillOpacity:.14}),m.length>1&&t("path",{d:u,fill:"none",stroke:l,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),t("circle",{cx:f[0],cy:f[1],r:2.3,fill:l}))}let Hc=0;function xl(a,e){const t=a.createElement,o=Math.max(120,e.width??360),n=Math.max(64,e.height??110),r=6,i=8,l=(e.points||[]).filter(b=>b&&typeof b.value=="number"&&Number.isFinite(b.value)),d=Dr(e.tone),s=e.formatValue??(b=>String(b));if(l.length===0)return t("div",{className:"nm-area-chart","data-empty":"true"},t("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=l.map(b=>b.value),p=Math.min(...c),m=Math.max(...c),u=m-p||1,f=o-r*2,x=n-i*2,v=l.map((b,k)=>{const w=l.length===1?o/2:r+k/(l.length-1)*f,C=i+(1-(b.value-p)/u)*x;return[Number(w.toFixed(2)),Number(C.toFixed(2)),b]}),g=v.map(([b,k],w)=>`${w===0?"M":"L"}${b} ${k}`).join(" "),_=v[0],T=v[v.length-1],h=v.length>1?`${g} L${T[0]} ${n-i} L${_[0]} ${n-i} Z`:"",S=`nm-area-grad-${++Hc}`;return t("div",{className:"nm-area-chart"},t("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":e.ariaLabel??"Gr\xE1fico de \xE1rea"},t("defs",null,t("linearGradient",{id:S,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",style:{stopColor:d,stopOpacity:.24}}),t("stop",{offset:"100%",style:{stopColor:d,stopOpacity:0}}))),[0,.5,1].map((b,k)=>t("line",{key:k,x1:r,y1:Number((i+b*x).toFixed(2)),x2:o-r,y2:Number((i+b*x).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),h&&t("path",{d:h,fill:`url(#${S})`}),v.length>1&&t("path",{d:g,fill:"none",stroke:d,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),v.map(([b,k,w],C)=>t("circle",{key:`${w.label}-${C}`,cx:b,cy:k,r:C===v.length-1?3.5:2,fill:C===v.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":d,stroke:C===v.length-1?d:void 0,style:C===v.length-1?{strokeWidth:2}:void 0}))),t("div",{className:"nm-area-chart-axis"},t("span",null,l[0].label),t("span",null,`m\xEDn ${s(p)} \xB7 m\xE1x ${s(m)}`),t("span",null,l[l.length-1].label)))}function cn(a,e){const t=a.createElement,o=e.items||[];if(o.length===0)return t("div",{className:"nm-bar-list","data-empty":"true"},t("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(e.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return t("div",{className:"nm-bar-list",role:"list","aria-label":e.ariaLabel??"Lista de barras"},o.map((r,i)=>{const l=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),d=Dr(r.tone);return t("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},t("div",{className:"nm-bar-list-head"},t("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,t("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),t("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},t("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?t("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),t("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},t("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),t("rect",{x:0,y:0,width:Number(l.toFixed(2)),height:6,rx:3,fill:d})))}))}let Er=0;function ja(a){Er+=1;const e=String(a||"").replace(/[^a-zA-Z0-9_-]/g,"");return e?`nm-trend-grad-${e}-${Er}`:`nm-trend-grad-${Er}`}function Jc(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":a==="danger"?"var(--nm-danger)":a==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function Ur(a){const e=a.createElement;return function(t){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=typeof a.useMemo=="function"?a.useMemo(()=>ja(r),[]):ja(r),[l,d]=a.useState(null),s=(t.points||[]).filter(E=>E&&typeof E.value=="number"&&Number.isFinite(E.value));if(s.length===0)return e("div",{className:"ov-chart-empty",...t.wrapperAttr||{}},t.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,t.width??680),p=Math.max(80,t.height??160),m=6,u=6,f=18,x=18,v=c-m-u,g=p-f-x,_=t.accentColor||Jc(t.tone),T=t.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",h=t.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",S=t.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",b=t.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",k=t.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",w=s.map(E=>E.value),C=typeof t.avgValue=="number"&&Number.isFinite(t.avgValue)&&t.avgValue>0?t.avgValue:null,A=Math.max(...w,C??0,.01),N=s.map((E,ie)=>{const ae=s.length===1?m+v/2:m+ie/(s.length-1)*v,ee=f+g-E.value/A*g;return{x:ae,y:ee,pt:E}}),$=N[N.length-1],F=!!($!=null&&$.pt.isPartialToday&&N.length>=2),G=F?N.slice(0,-1):N,q=F?N[N.length-2]:null,L=F?$:null,M=G.map((E,ie)=>`${ie===0?"M":"L"}${E.x.toFixed(1)},${E.y.toFixed(1)}`).join(" "),K=G.length>0?G:N,O=(f+g).toFixed(1),Z=K.length>=2?`${K.map((E,ie)=>`${ie===0?"M":"L"}${E.x.toFixed(1)},${E.y.toFixed(1)}`).join(" ")} L${K[K.length-1].x.toFixed(1)},${O} L${K[0].x.toFixed(1)},${O} Z`:"",I=C!==null?f+g-C/A*g:null,D=l!==null&&l>=0&&l<N.length?l:null,Y=D!==null?N[D]:null,se=N.length-1,W=D!==null?D:se,B=N[W],ne="var(--ov-fg, var(--nm-fg, var(--text-primary)))",P=E=>ie=>{const ae=ie?.key;ae==="ArrowLeft"?(typeof ie?.preventDefault=="function"&&ie.preventDefault(),d(Math.max(0,E-1))):ae==="ArrowRight"?(typeof ie?.preventDefault=="function"&&ie.preventDefault(),d(Math.min(N.length-1,E+1))):ae==="Home"?(typeof ie?.preventDefault=="function"&&ie.preventDefault(),d(0)):ae==="End"?(typeof ie?.preventDefault=="function"&&ie.preventDefault(),d(N.length-1)):ae==="Escape"&&(typeof ie?.preventDefault=="function"&&ie.preventDefault(),d(null))},J=((o=s[0])==null?void 0:o.label)||"",Q=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",le=$!=null&&$.pt.isPartialToday?"hoje, parcial":$?.pt.label||"",xe=s.length>1?v/(s.length-1):v;return e("div",{className:"ov-chart-wrap","data-active-index":D!==null?String(D):"",style:{position:"relative",display:"flex",flexDirection:"column",gap:t.fixedReadout?"10px":"0px",width:"100%",minWidth:0},onMouseLeave:()=>d(null),...t.wrapperAttr||{}},t.fixedReadout&&B&&e("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":D!==null?"hover":"default","data-readout-index":String(W),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:k,border:`1px solid ${b}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},e("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:ne,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},B.pt.tooltipTitle||(B.pt.isPartialToday?`${B.pt.label} (hoje, parcial)`:B.pt.label)),e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},e("span",{"data-sync-metric":t.readoutMetricId||"value",style:{display:"inline-flex",alignItems:"center",gap:"6px",color:ne,whiteSpace:"nowrap"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:_,display:"inline-block",flexShrink:0}}),t.readoutMetricLabel?e("span",{style:{color:S}},t.readoutMetricLabel):null,e("strong",{"data-sync-metric-value":t.readoutMetricId||"value",style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},B.pt.tooltipValue||String(B.pt.value))))),!t.fixedReadout&&Y&&e("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:k,border:`1px solid ${b}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},e("div",{style:{fontWeight:600}},Y.pt.tooltipTitle||(Y.pt.isPartialToday?`${Y.pt.label} (hoje, parcial)`:Y.pt.label)),Y.pt.tooltipValue&&e("div",null,Y.pt.tooltipValue),Y.pt.tooltipSub&&e("div",{style:{color:S,fontSize:"11px"}},Y.pt.tooltipSub)),e("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${p}`,role:"img","aria-label":t.ariaLabel||"Gr\xE1fico de tend\xEAncia"},e("defs",null,e("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:_,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:_,stopOpacity:0}}))),e("line",{x1:m,y1:f+g,x2:c-u,y2:f+g,stroke:h,style:{strokeWidth:1}}),Z&&e("path",{d:Z,fill:`url(#${i})`}),I!==null&&e("g",{"data-avg-line":"true"},e("line",{x1:m,y1:I.toFixed(1),x2:c-u,y2:I.toFixed(1),stroke:S,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),t.avgLabel&&e("text",{x:(c-u-6).toFixed(1),y:Math.max(12,I-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:S}},t.avgLabel)),M&&e("path",{d:M,fill:"none",stroke:_,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),q&&L&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:q.x.toFixed(1),y1:q.y.toFixed(1),x2:L.x.toFixed(1),y2:L.y.toFixed(1),stroke:_,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:L.x.toFixed(1),cy:L.y.toFixed(1),r:"4",fill:T,stroke:_,style:{strokeWidth:2}})),!F&&$&&e("circle",{cx:$.x.toFixed(1),cy:$.y.toFixed(1),r:"4",fill:T,stroke:_,style:{strokeWidth:2}}),Y&&e("g",null,e("line",{x1:Y.x.toFixed(1),y1:f,x2:Y.x.toFixed(1),y2:f+g,stroke:b,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:Y.x.toFixed(1),cy:Y.y.toFixed(1),r:"4.5",fill:_,stroke:T,style:{strokeWidth:2}})),N.map((E,ie)=>e("rect",{key:E.pt.id||`${E.pt.label}-${ie}`,"data-area-hit-index":String(ie),x:Math.max(0,E.x-xe/2).toFixed(1),y:0,width:Math.max(10,xe).toFixed(1),height:p,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>d(ie),onFocus:()=>d(ie),onKeyDown:P(ie),tabIndex:0,"aria-label":E.pt.tooltipValue?`${E.pt.tooltipTitle||E.pt.label}: ${E.pt.tooltipValue}`:E.pt.label}))),e("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:S,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},e("span",null,J),Q?e("span",null,Q):null,e("span",{style:$!=null&&$.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},le)))}}function kl(a){if(a.accentColor)return a.accentColor;switch(a.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function Xc(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function wl(a){const e=a.createElement;return function(t){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=(t.series||[]).filter(Boolean),l=(t.points||[]).filter(Boolean),d=typeof a.useMemo=="function"?a.useMemo(()=>{const I={};for(const D of i)I[D.id]=ja(`${r}-${D.id}`);return I},[i.map(I=>I.id).join("|")]):(()=>{const I={};for(const D of i)I[D.id]=ja(`${r}-${D.id}`);return I})(),[s,c]=a.useState(null),p=t.activeIndex!==void 0?t.activeIndex:s,m=I=>{t.onActiveIndexChange&&t.onActiveIndexChange(I),t.activeIndex===void 0&&c(I)};if(i.length===0||l.length===0)return e("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...t.wrapperAttr||{}},t.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const u=Math.max(160,t.width??680),f=Math.max(56,t.rowHeight??74),x=6,v=6,g=10,_=10,T=u-x-v,h=f-g-_,S="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",b="var(--ov-border, var(--nm-border, var(--border-primary)))",k="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",w="var(--ov-fg, var(--nm-fg, var(--text-primary)))",C="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",A="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",N=p!==null&&p>=0&&p<l.length?p:null,$=l.length-1,F=N!==null?N:$,G=l[F],q=I=>D=>{const Y=D?.key;Y==="ArrowLeft"?(typeof D?.preventDefault=="function"&&D.preventDefault(),m(Math.max(0,I-1))):Y==="ArrowRight"?(typeof D?.preventDefault=="function"&&D.preventDefault(),m(Math.min(l.length-1,I+1))):Y==="Home"?(typeof D?.preventDefault=="function"&&D.preventDefault(),m(0)):Y==="End"?(typeof D?.preventDefault=="function"&&D.preventDefault(),m(l.length-1)):Y==="Escape"&&(typeof D?.preventDefault=="function"&&D.preventDefault(),m(null))},L=((o=l[0])==null?void 0:o.label)||"",M=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",K=l[l.length-1],O=K!=null&&K.isPartialToday?"hoje, parcial":K?.label||"",Z=l.length>1?T/(l.length-1):T;return e("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":N!==null?String(N):"",role:"group","aria-label":t.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>m(null),...t.wrapperAttr||{}},e("div",{className:"nm-trend-sync-readout","data-sync-readout":"true","data-readout-mode":N!==null?"hover":"default","data-readout-index":String(F),role:"status","aria-live":"polite",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",minHeight:"38px",boxSizing:"border-box",padding:"8px 12px",borderRadius:"10px",background:A,border:`1px solid ${C}`,fontSize:"12px",lineHeight:"1.25",fontVariantNumeric:"tabular-nums"}},e("span",{"data-sync-readout-date":"true",style:{fontWeight:600,color:w,minWidth:"136px",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}},G.tooltipTitle||(G.isPartialToday?`${G.label} (hoje, parcial)`:G.label)),e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(I=>{var D,Y;const se=Number(((D=G.values)==null?void 0:D[I.id])??0),W=((Y=G.formattedValues)==null?void 0:Y[I.id])??I.formatValue(Number.isFinite(se)?se:0),B=kl(I);return e("span",{key:I.id,"data-sync-metric":I.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:w,whiteSpace:"nowrap"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:B,display:"inline-block",flexShrink:0}}),e("span",{style:{color:k}},I.label),e("strong",{"data-sync-metric-value":I.id,style:{display:"inline-block",minWidth:"60px",textAlign:"right",fontWeight:600,fontVariantNumeric:"tabular-nums"}},W))}))),i.map((I,D)=>{const Y=kl(I),se=d[I.id]||ja(I.id),W=l.map(Se=>{var ke;const Ie=Number(((ke=Se.values)==null?void 0:ke[I.id])??0);return Number.isFinite(Ie)?Math.max(0,Ie):0}),B=Math.max(...W,.01),ne=l.map((Se,ke)=>{const Ie=l.length===1?x+T/2:x+ke/(l.length-1)*T,We=g+h-W[ke]/B*h;return{x:Ie,y:We,value:W[ke],pt:Se}}),P=ne[ne.length-1],J=!!(P!=null&&P.pt.isPartialToday&&ne.length>=2),Q=J?ne.slice(0,-1):ne,le=J?ne[ne.length-2]:null,xe=J?P:null,E=Q.map((Se,ke)=>`${ke===0?"M":"L"}${Se.x.toFixed(1)},${Se.y.toFixed(1)}`).join(" "),ie=Q.length>0?Q:ne,ae=(g+h).toFixed(1),ee=ie.length>=2?`${ie.map((Se,ke)=>`${ke===0?"M":"L"}${Se.x.toFixed(1)},${Se.y.toFixed(1)}`).join(" ")} L${ie[ie.length-1].x.toFixed(1)},${ae} L${ie[0].x.toFixed(1)},${ae} Z`:"",ce=p!==null&&ne[p]?ne[p]:null;return e("div",{key:I.id,className:"nm-trend-multiple-row","data-multiple-series":I.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:D>0?"8px":"0px",borderTop:D>0?`1px solid ${b}`:"none",minWidth:0}},e("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:Y,display:"inline-block"}}),e("span",{style:{fontSize:"12.5px",fontWeight:600,color:w}},I.label)),e("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},e("span",{"data-multiple-total":I.id,style:{fontSize:"14px",fontWeight:600,color:w}},I.totalLabel),I.deltaLabel&&e("span",{"data-multiple-delta":I.id,style:{fontSize:"11.5px",fontWeight:500,color:Xc(I.deltaTone)}},I.deltaLabel))),e("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${u} ${f}`,role:"img","aria-label":`${I.label}: ${I.totalLabel}`},e("defs",null,e("linearGradient",{id:se,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:Y,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:Y,stopOpacity:0}}))),e("line",{x1:x,y1:g+h,x2:u-v,y2:g+h,stroke:b,style:{strokeWidth:1}}),ee&&e("path",{d:ee,fill:`url(#${se})`}),E&&e("path",{d:E,fill:"none",stroke:Y,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),le&&xe&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:le.x.toFixed(1),y1:le.y.toFixed(1),x2:xe.x.toFixed(1),y2:xe.y.toFixed(1),stroke:Y,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:xe.x.toFixed(1),cy:xe.y.toFixed(1),r:"3.5",fill:S,stroke:Y,style:{strokeWidth:2}})),!J&&P&&e("circle",{cx:P.x.toFixed(1),cy:P.y.toFixed(1),r:"3.5",fill:S,stroke:Y,style:{strokeWidth:2}}),ce&&e("g",{"data-sync-cursor":"true"},e("line",{x1:ce.x.toFixed(1),y1:g,x2:ce.x.toFixed(1),y2:g+h,stroke:C,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:ce.x.toFixed(1),cy:ce.y.toFixed(1),r:"4",fill:Y,stroke:S,style:{strokeWidth:2}})),ne.map((Se,ke)=>{var Ie;return e("rect",{key:`${I.id}-${Se.pt.id}-${ke}`,"data-multiple-hit-index":String(ke),x:Math.max(0,Se.x-Z/2).toFixed(1),y:0,width:Math.max(10,Z).toFixed(1),height:f,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>m(ke),onFocus:()=>m(ke),onKeyDown:q(ke),tabIndex:D===0?0:-1,"aria-label":`${I.label} em ${Se.pt.tooltipTitle||Se.pt.label}: ${((Ie=Se.pt.formattedValues)==null?void 0:Ie[I.id])??I.formatValue(Se.value)}`})})))}),e("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:k,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},e("span",null,L),M?e("span",null,M):null,e("span",{style:K!=null&&K.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},O)))}}function pn(a,e){const t=a.createElement,o=e.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return t("div",{className:o,"data-status":e.status},t("div",{className:"nm-kpi-head"},t("span",{className:"nm-kpi-label"},e.label),e.delta&&t("span",{className:"nm-kpi-delta","data-tone":e.deltaTone??"neutral"},e.delta)),t("div",{className:"nm-kpi-val-row"},t("div",{className:"nm-kpi-val"},e.value),e.sparkline?bl(a,e.sparkline):null),e.subtitle?t("div",{className:"nm-kpi-sub"},e.subtitle):null,e.dataAge?Nr(a,{...e.dataAge,hostUI:e.hostUI}):null)}function Nt(a,e){var t;const o=a.createElement,n=(t=e.hostUI)==null?void 0:t.EmptyState;if(typeof n=="function")return o(n,{icon:e.icon,title:e.title,description:e.description,action:e.action,level:e.level??3});const r=e.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},e.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},e.icon):null,o(r,{className:"nm-empty-title"},e.title),e.description?o("p",{className:"nm-empty-desc"},e.description):null,e.action?o("div",null,e.action):null)}function ua(a,e={}){const t=a.createElement,o=Math.max(1,Math.floor(e.count??1)),n=e.width??"100%",r=e.height??14,i=e.radius??8,l=d=>t("span",{key:d,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?t("span",{className:"nm-skeleton",role:"status","aria-label":e.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):t("div",{role:"status","aria-label":e.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${e.gap??8}px`,width:"100%"}},Array.from({length:o},(d,s)=>l(s)))}const Qc="nexusmind_dev_showcase";function _l(a){var e,t,o,n;const r=a??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((e=r.location)==null?void 0:e.search)||""),l=String(((t=r.location)==null?void 0:t.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(l))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,Qc))==="1")return!0}catch{}return!1}const Yc=Object.freeze([180,210,195,160,172,154,148]),Zc=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),ep=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function Sl(a){const e=a.createElement;return function(t){const[o,n]=a.useState("live"),[r,i]=a.useState("ok"),[l,d]=a.useState(!1),s=t.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,p=s-c,m=wc(t.hostUI??null);return e("div",{className:"nm-shell-body","data-dev-showcase":"true"},e("div",{className:"nm-showcase-banner",role:"note"},e("div",null,e("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),e("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(u=>e("button",{key:u,type:"button",className:"nm-btn","data-variant":o===u?"primary":void 0,onClick:()=>n(u)},`DataAge: ${u}`)),e("button",{type:"button",className:"nm-btn","data-variant":l?"soft":void 0,onClick:()=>d(u=>!u)},l?"Mostrar conte\xFAdo":"Simular Skeleton"))),l?e("div",{className:"nm-kpi-grid"},[0,1,2].map(u=>e("div",{key:u,className:"ui-card-pad"},ua(a,{count:3,height:14,gap:10})))):e("div",{className:"nm-kpi-grid"},pn(a,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:Yc,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"ok",hostUI:t.hostUI}),pn(a,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"degraded",hostUI:t.hostUI}),pn(a,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"failover",hostUI:t.hostUI})),e("div",{className:"nm-showcase-grid"},yl(a,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:e("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},e("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),e("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(u=>e("button",{key:u,type:"button",className:"nm-seg-btn","data-active":r===u?"true":"false",onClick:()=>i(u)},u)))),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},Ra(a,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),Ra(a,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),Ra(a,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),Ra(a,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),Nr(a,{source:"vitrine-exemplo",updatedAt:p,state:o,nowMs:s,hostUI:t.hostUI}))}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),xl(a,{points:Zc,tone:"accent",formatValue:u=>`${u} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),cn(a,{items:ep,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),e("div",{className:"nm-showcase-grid"},Nt(a,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:e("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:t.hostUI}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),e("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${Mr.packageVersion} \xB7 ctx.ui em runtime: ${m.length>0?m.join(", "):"ausente (usando fallback nativo)"}`),e("div",{className:"nm-kpi-sub"},`Design System no pacote (${Mr.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const Cl=150,qr=25,Nl=Object.freeze([25,50,100]);function Ml(a,e,t){const o=Number.isFinite(a)?Math.max(0,Math.floor(a)):0,n=Number.isFinite(t)&&t>0?Math.floor(t):qr,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(e)?Math.floor(e):1,l=Math.min(r,Math.max(1,i)),d=o===0?0:(l-1)*n,s=o===0?0:Math.min(o,d+n),c=o===0?0:d+1,p=s,m=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${p} de ${o}`;return{page:l,pageSize:n,totalItems:o,totalPages:r,startIndex:d,endIndex:s,startDisplay:c,endDisplay:p,summaryText:m}}function Al(a,e){if(e<=7){const r=[];for(let i=1;i<=e;i++)r.push(i);return r}const t=[1],o=Math.max(2,a-1),n=Math.min(e-1,a+1);o>2&&t.push("ellipsis");for(let r=o;r<=n;r++)t.push(r);return n<e-1&&t.push("ellipsis"),t.push(e),t}function Tl(a,e,t,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...e};const r=n.getItem(a);if(!r)return{...e};const i=JSON.parse(r);return!i||typeof i!="object"?{...e}:t(i,e)}catch{return{...e}}}function $l(a,e,t){try{const o=t??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(a,JSON.stringify(e))}catch{}}const Il=`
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
`;function zl(a,e){const t=a.createElement,o=new Set(e.selectedProviders||[]),n=e.itemNoun||"modelos",r=`${e.matchedCount} de ${e.totalCount} ${n}`,i=Array.isArray(e.facets)&&e.facets.length>0,l=Array.isArray(e.providerChips)&&e.providerChips.length>0,d=Array.isArray(e.groupTabs)&&e.groupTabs.length>0;return t("div",{className:"nm-filterbar","data-filterbar":e.dataFilterBarId||"true"},t("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},t("input",{type:"search",className:"nm-filterbar-search",placeholder:e.searchPlaceholder||"Buscar modelo ou ID","aria-label":e.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:e.searchValue,onChange:s=>{var c;return e.onSearchChange(String(((c=s?.target)==null?void 0:c.value)??""))}}),(i||d)&&e.onToggleFiltersOpen&&t("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":e.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:e.onToggleFiltersOpen},t("span",null,"Filtros"),typeof e.activeFacetCount=="number"&&e.activeFacetCount>0?t("span",{className:"nm-filterbar-badge","data-active-facets":String(e.activeFacetCount)},String(e.activeFacetCount)):null,t("span",{"aria-hidden":"true"},e.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(e.sortOptions)&&e.sortOptions.length>0&&e.onSortChange&&t("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},t("span",{className:"nm-filterbar-select-label"},"Ordenar"),t("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:e.sortValue||e.sortOptions[0].value,onChange:s=>{var c,p;return(p=e.onSortChange)==null?void 0:p.call(e,String(((c=s?.target)==null?void 0:c.value)??""))}},e.sortOptions.map(s=>t("option",{key:s.value,value:s.value,disabled:!!s.disabled},s.label)))),t("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),e.hasActiveFilters&&t("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:e.onClearFilters},"Limpar filtros"),e.trailingActions||null),l&&t("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},t("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),e.providerChips.map(s=>{const c=o.has(s.value);return t("button",{key:s.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var p;s.disabled||(p=e.onToggleProvider)==null||p.call(e,s.value)}},s.brand?tt(a,{brand:s.brand,hostIcons:e.hostIcons,size:14}):null,t("span",null,s.label),t("span",{className:"nm-filterbar-chip-count"},String(s.count)))})),(d||i)&&t("div",{className:"nm-filterbar-facets",hidden:!e.filtersOpen,"data-filter-facets-panel":e.filtersOpen?"open":"closed"},d&&t("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},t("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),t("div",{className:"nm-models-seg-scroll"},t("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},e.groupTabs.map(s=>{const c=e.selectedGroup===s.value;return t("button",{key:s.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var p;s.disabled||(p=e.onSelectGroup)==null||p.call(e,s.value)}},s.brand?tt(a,{brand:s.brand,hostIcons:e.hostIcons,size:15}):null,t("span",null,s.label),t("span",{className:"nm-models-seg-count"},String(s.count)))})))),i&&e.filtersOpen&&t("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},e.facets.map(s=>{const c=s.value!==s.defaultValue;return t("label",{key:s.id,className:"nm-filterbar-select-wrap","data-filter-facet":s.id,"data-active":c?"true":"false"},t("span",{className:"nm-filterbar-select-label"},s.label),t("select",{className:"nm-filterbar-select","aria-label":s.ariaLabel||s.label,"data-filter-select":s.id,value:s.value,onChange:p=>{var m;return s.onChange(String(((m=p?.target)==null?void 0:m.value)??""))}},s.options.map(p=>t("option",{key:p.value,value:p.value,disabled:!!p.disabled},typeof p.count=="number"?`${p.label} (${p.count})`:p.label))))}))))}function Fl(a,e){const t=a.createElement,{pagination:o}=e;if(o.totalItems===0)return null;const n=Al(o.page,o.totalPages),r=e.pageSizeOptions||Nl;return t("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},t("span",{"data-pagination-summary":"true"},o.summaryText),t("div",{className:"nm-pagination-controls"},t("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},t("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),t("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var l;const d=Number((l=i?.target)==null?void 0:l.value);(d===25||d===50||d===100)&&e.onPageSizeChange(d)}},r.map(i=>t("option",{key:String(i),value:String(i)},String(i))))),t("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>e.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,l)=>i==="ellipsis"?t("span",{key:`el-${l}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):t("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>e.onPageChange(i)},String(i))),t("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>e.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const tp=`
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
`;function ap(a){const e=Date.parse(a)-Date.now();if(!Number.isFinite(e)||e<=0)return"expirando";const t=Math.ceil(e/6e4);return t>=60?`${Math.floor(t/60)}h ${t%60}m`:`${t}m`}function Pl(a){try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a}}function Br(a){const e=String(a||"").trim();if(!e)return!1;const t=e.toLowerCase();return t!=="padr\xE3o"&&t!=="padrao"&&t!=="default"&&t!=="none"&&t!=="null"}function ca(a){return String(a||"").trim().toLowerCase()}function mn(a){const e=new Set,t=[];for(const o of a){if(!Br(o))continue;const n=o.trim(),r=n.toLowerCase();e.has(r)||(e.add(r),t.push(n))}return t}function Ll(a,e){const t=a.react,o=t.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:l,autopilotCfg:d,onUpdateAutopilotCfg:s,quarantines:c,onRefreshQuarantines:p,qualityBench:m,onUpdateQualityBench:u,failoverLog:f,onRefreshFailoverLog:x,rankingSnapshot:v,onNotify:g,hostUI:_}){const[T,h]=t.useState(!1),[S,b]=t.useState(null),[k,w]=t.useState(""),[C,A]=t.useState(null),[N,$]=t.useState("all"),[F,G]=t.useState(null),[q,L]=t.useState(null),[M,K]=t.useState(()=>(i.vipFallbackChain||[]).join(", ")),[O,Z]=t.useState(()=>(i.vipFallbackChain||[]).join(", ")),[I,D]=t.useState(null),Y=t.useCallback(async()=>{const z=await Ri(a);if(!z)return;L(z);const ge=z["tier/vip-iris"].map(ve=>ve.model),fe=z["tier/diretoria"].map(ve=>ve.model);ge.length>0&&K(ge.join(", ")),fe.length>0&&Z(fe.join(", "))},[]);t.useEffect(()=>{Y()},[Y]);const se=t.useMemo(()=>{var z,ge;try{const fe=((ge=(z=a?.agents)==null?void 0:z.snapshot)==null?void 0:ge.call(z))||{},ve=new Set,je=[];for(const he of[fe.running,fe.agents])if(Array.isArray(he))for(const ze of he)!(ze!=null&&ze.key)||ve.has(ze.key)||(ve.add(ze.key),je.push(ze));return je.sort((he,ze)=>String(he.name||he.key).localeCompare(String(ze.name||ze.key)))}catch{return[]}},[f.length,F]),W=se.filter(z=>oa(z.name||z.key,i)),B=se.filter(z=>!oa(z.name||z.key,i)),ne=t.useMemo(()=>{var z,ge;const fe=new Map;for(const ve of n||[]){const je=String(ve?.id||"").trim(),he=ve?.primaryGroup||(Array.isArray(ve?.groups)?ve.groups[0]:void 0);je&&he&&e[he]&&fe.set(je.toLowerCase(),he)}for(const ve of se){const je=String(((z=ve?.config)==null?void 0:z.model)||"").trim(),he=String(((ge=ve?.config)==null?void 0:ge.provider)||"").trim();Br(je)&&he&&e[he]&&!fe.has(je.toLowerCase())&&fe.set(je.toLowerCase(),he)}return fe},[n,se]),P=z=>{if(Ho(z))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:z,defaultCtx:131072,defaultOut:8192};const ge=ne.get(z.toLowerCase());return ge&&e[ge]?e[ge]:(z.includes("/")||z.toLowerCase().includes(":free"))&&e.nexusmind_openai?e.nexusmind_openai:kt(z,e)},J=t.useMemo(()=>mn(W.map(z=>{var ge;return String(((ge=z?.config)==null?void 0:ge.model)||"")})),[W]),Q=t.useMemo(()=>mn(se.map(z=>{var ge;return String(((ge=z?.config)==null?void 0:ge.model)||"")})),[se]),le=t.useMemo(()=>{const z=(q?.["tier/vip-iris"]||[]).map(ve=>ve.model),ge=(q?.["tier/diretoria"]||[]).map(ve=>ve.model),fe=[...z,...ge];return mn([...J,...fe.length>0?fe:i.vipFallbackChain||[],...i.vipModels||[]])},[J,q,i.vipModels,i.vipFallbackChain]),xe=t.useMemo(()=>new Set(le.map(ca)),[le]),E=t.useMemo(()=>new Set(Q.map(ca)),[Q]),ie=z=>{if(!Br(z))return null;const ge=m[z.trim()];if(ge)return ge;const fe=z.trim().toLowerCase(),ve=String(z.split("/").pop()||z).trim().toLowerCase();for(const[je,he]of Object.entries(m||{})){const ze=je.toLowerCase();if(ze===fe||ze===ve||String(je.split("/").pop()||je).toLowerCase()===ve)return he}return null},ae=Object.values(c||{}),ee=Object.values(m||{}).sort((z,ge)=>z.online!==ge.online?z.online?-1:1:z.toolCallOk!==ge.toolCallOk?z.toolCallOk?-1:1:ge.qualityScore-z.qualityScore),ce=ee.filter(z=>z.online&&z.toolCallOk).length,Se=ee.filter(z=>!z.online||!z.toolCallOk).length,ke=ee.filter(z=>xe.has(ca(z.model))).length,Ie=ee.filter(z=>E.has(ca(z.model))).length,We=t.useMemo(()=>ee.filter(z=>N==="vip"?xe.has(ca(z.model)):N==="in_use"?E.has(ca(z.model)):N==="ok"?z.online&&z.toolCallOk:N==="issues"?!z.online||!z.toolCallOk:!0),[ee,N,xe,E]),Re=async z=>{h(!0),b(z);try{let ge=[],fe="";if(z==="vip_all")ge=le,fe="VIPs (agentes VIP + marcados + cadeia)";else if(z==="in_use")ge=Q,fe="modelos em uso nos agentes";else{const Ge=(v?.models||[]).filter(V=>V.accessMode==="auto"&&!V.isDisabled).slice(0,8).map(V=>V.model);ge=Ge.length>0?Ge:Object.values(e).filter(V=>V.id!=="nexusmind_anthropic").map(V=>V.defaultModel),fe="Pool Auto (Top 8)"}if(ge.length===0){g({type:"info",text:`Nenhum modelo encontrado para testar em ${fe}.`});return}const ve=ge.map(Ge=>({model:Ge,group:P(Ge)}));$(z==="vip_all"?"vip":z==="in_use"?"in_use":"all"),w(`Testando 0/${ve.length} (${fe})...`);const je=await uo(a,ve,(Ge,V,U)=>{w(`${Ge}/${V} \u2014 ${U.model} (${U.online?U.toolCallOk?`TC OK (${U.qualityScore})`:`Sem TC (${U.qualityScore})`:U.errorKind})`)});u(je),await Vn(a,je);const he=ge.map(Ge=>je[Ge]).filter(Boolean),ze=he.filter(Ge=>Ge.online&&Ge.toolCallOk).length,He=he.filter(Ge=>!Ge.online||!Ge.toolCallOk).length;g({type:He>0?"info":"success",text:`Bench ${fe}: ${ze}/${he.length} OK em Tool-Calling${He>0?`, ${He} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{h(!1),b(null),w("")}},j=async z=>{A(z);try{const ge=P(z),fe=await Jn(a,z,ge),ve={...m||{},[z]:fe};await Hn(a,ve),await Vn(a,ve),u(ve),g({type:fe.online&&fe.toolCallOk?"success":"error",text:fe.online&&fe.toolCallOk?`${z}: OK (Tool-Calling, ${fe.latencyMs} ms, ${fe.qualityScore}/100).`:`${z}: ${fe.errorMsg||fe.errorKind} (${fe.qualityScore}/100).`})}finally{A(null)}},we=async()=>{await Hn(a,{}),u({}),g({type:"info",text:"Hist\xF3rico do benchmark limpo."})},Ee=async z=>{G(z.key);try{const ge=await So(a,e,{agentKeyOrName:z.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:v,vipPolicy:i,qualityBench:m,disabledModels:r,wakeAfter:d.wakeOnFailover,notify:d.notifyOnFailover});p(),x(),g({type:ge.applied?"success":"error",text:ge.applied?`${ge.agentName}: ${ge.fromModel||"anterior"} \u2192 ${ge.toModel}`:ge.note||`N\xE3o foi poss\xEDvel trocar ${ge.agentName}.`})}finally{G(null)}},Xe=async(z,ge)=>{const fe=qi(ge,ve=>P(ve).id);if(fe.length===0){g({type:"error",text:`Informe ao menos 1 modelo para ${z}.`});return}D(z);try{const ve=await ji(a,z,fe);if(!ve.ok){g({type:"error",text:ve.message});return}const je={"tier/vip-iris":z==="tier/vip-iris"?fe:q?.["tier/vip-iris"]||[],"tier/diretoria":z==="tier/diretoria"?fe:q?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...q?.manualTierGroups||[],ve.groupKey])),updatedAt:new Date().toISOString()};L(je);const he=mn([...je["tier/vip-iris"].map(ze=>ze.model),...je["tier/diretoria"].map(ze=>ze.model)]);he.length>0&&l({...i,vipFallbackChain:he}),g({type:"success",text:ve.message})}finally{D(null)}},Fe=()=>{const z=En(i,n);l(z),g({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},tp),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":d.enabled?"ok":"warn"},d.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},d.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${d.pollIntervalSec}s, ${f.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${W.length} VIP / ${B.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${le.length} modelos VIP (${J.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:ae.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${ae.length} isolado${ae.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},ae.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},ee.length>0?`${ce}/${ee.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},k||(Se>0?`${Se} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.enabled,onChange:z=>s({...d,enabled:!!z.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.wakeOnFailover,onChange:z=>s({...d,wakeOnFailover:!!z.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:z=>l({...i,autoProtectAnthropic:!!z.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Fe},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:T||le.length===0,onClick:()=>Re("vip_all"),title:`Testa todos os ${le.length} modelos VIP`},T&&S==="vip_all"?"Testando VIPs...":`Testar VIPs (${le.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:T||Q.length===0,onClick:()=>Re("in_use"),title:`Testa todos os ${Q.length} modelos distintos configurados nos agentes do Buzz agora`},T&&S==="in_use"?"Testando em uso...":`Testar em Uso (${Q.length})`),o("button",{type:"button",className:"nm-btn",disabled:T,onClick:()=>Re("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},T&&S==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),ae.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${ae.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{Lr(),p(),g({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),ae.map(z=>o("div",{key:z.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},tt(t,{model:z.model,size:14,hostUI:_}),o("span",{style:{fontSize:"12px",fontWeight:600},title:z.model},Ye(z.model)),o("span",{className:"nm-pill","data-tone":"danger"},z.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${ap(z.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${z.reason}${z.lastAgent?` (${z.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{Lr(z.model),p()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},q?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:M,onChange:z=>K(z.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:I==="tier/vip-iris",onClick:()=>Xe("tier/vip-iris",M)},I==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:O,onChange:z=>Z(z.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:I==="tier/diretoria",onClick:()=>Xe("tier/diretoria",O)},I==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),le.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${le.length})": `),o("span",{className:"nm-mono"},le.join(", "))),se.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},se.map(z=>{var ge;const fe=oa(z.name||z.key,i),ve=String(((ge=z.config)==null?void 0:ge.model)||"padr\xE3o"),je=Ye(ve),he=ie(ve),ze=he?he.online?he.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,He=he?he.online?he.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${he.latencyMs??"?"} ms, ${he.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${he.qualityScore}/100)`:`Falha no Bench: ${he.errorMsg||he.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:z.key,className:"nm-surface",title:He,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:he&&(!he.online||!he.toolCallOk)?"var(--nm-danger)":fe?"var(--nm-warn-border)":"var(--nm-border)"}},ze&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:ze,flexShrink:0}}),o("span",{style:{fontWeight:600}},z.name||z.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},je),o("button",{type:"button",className:"nm-pill","data-tone":fe?"warn":"info",onClick:()=>l(qo(i,z.name||z.key)),title:fe?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},fe?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:F===z.key,onClick:()=>Ee(z),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},F===z.key?"...":"Trocar"))}))),ee.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${We.length}/${ee.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${ee.length})`},{id:"vip",label:`VIPs (${ke})`},{id:"in_use",label:`Em uso (${Ie})`},{id:"ok",label:`TC OK (${ce})`},{id:"issues",label:`Com problema (${Se})`}].map(z=>o("button",{key:z.id,type:"button",className:"nm-seg-btn","data-active":N===z.id?"true":"false",onClick:()=>$(z.id),style:{fontSize:"10.5px",padding:"3px 7px"}},z.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:we,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,We.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):We.slice(0,30).map(z=>{const ge=xe.has(ca(z.model)),fe=E.has(ca(z.model)),ve=C===z.model;return o("tr",{key:z.model},o("td",{title:z.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},tt(t,{model:z.model,groupId:z.group,size:14,hostUI:_}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},Ye(z.model)))),o("td",null,ge?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):fe?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:z.qualityScore>=75?"var(--nm-ok)":z.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${z.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":z.toolCallOk?"ok":"danger"},z.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},z.latencyMs!==null?`${z.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:z.online?"var(--nm-muted)":"var(--nm-danger)"},title:z.errorMsg||"Saud\xE1vel"},z.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:ve||T,onClick:()=>j(z.model),style:{padding:"3px 7px",fontSize:"10px"}},ve?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},We.slice(0,30).map(z=>{const ge=C===z.model;return o("div",{key:`bcard-${z.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},tt(t,{model:z.model,groupId:z.group,size:14,hostUI:_}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:z.model},Ye(z.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${z.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${z.toolCallOk?"TC OK":"Sem TC"} / ${z.latencyMs!==null?`${z.latencyMs}ms`:"\u2014"} / ${z.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:ge||T,onClick:()=>j(z.model),style:{padding:"2px 7px",fontSize:"10px"}},ge?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${f.length})`),f.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(t.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(z=>o("th",{key:z},z)))),o("tbody",null,f.slice(0,15).map(z=>{const ge=Fr(z),fe=`${z.fromModel?Ye(z.fromModel):"\u2014"} \u2192 ${z.toModel?Ye(z.toModel):"bloqueado"}`;return o("tr",{key:z.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},Pl(z.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},z.agentName),z.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${z.fromModel||"\u2014"} \u2192 ${z.toModel||"bloqueado"}`},fe),o("td",{title:ge.detail},o("span",{className:"nm-pill","data-tone":ge.badge==="manual"?"info":"danger"},ge.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},z.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":z.applied?"ok":"warn"},z.applied?z.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},f.slice(0,15).map(z=>{const ge=Fr(z);return o("div",{key:`fcard-${z.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},z.agentName),o("span",{className:"nm-pill","data-tone":z.applied?"ok":"warn",style:{fontSize:"10px"}},z.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${z.fromModel?Ye(z.fromModel):"\u2014"} \u2192 ${z.toModel?Ye(z.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${Pl(z.timestamp)} / ${ge.badge} / ${z.trigger}`))})))))}}const op=`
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
`,np=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}],Ol=[{id:"nexusmind_openai",shortLabel:"OpenAI",label:"OpenAI / Nvidia / Mistral (nexusmind_openai)"},{id:"nexusmind_anthropic",shortLabel:"Anthropic",label:"Anthropic Claude (nexusmind_anthropic)"},{id:"nexusmind_antigravity",shortLabel:"Antigravity",label:"Antigravity / Gemini (nexusmind_antigravity)"},{id:"nexusmind_grok",shortLabel:"Grok",label:"xAI Grok (nexusmind_grok)"}];function Rr(a){const e=Ol.find(t=>t.id===a);return e?e.shortLabel:String(a||"OpenAI").replace(/^nexusmind_/,"")}function rp(a){if(!a||a<0)return"\u2014";if(a<60)return`${Math.round(a)}s`;if(a<3600)return`${Math.floor(a/60)}m ${Math.round(a%60)}s`;const e=Math.floor(a/3600),t=Math.floor(a%3600/60);return`${e}h ${t}m`}function jr(a){if(!a)return"\u2014";try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a.slice(11,19)||"\u2014"}}function Dl(a){const e=a.react,t=e.createElement;return function(o){const[n,r]=e.useState(null),[i,l]=e.useState(null),[d,s]=e.useState(null),[c,p]=e.useState({}),[m,u]=e.useState(null),[f,x]=e.useState(null),[v,g]=e.useState("nexusmind_anthropic"),[_,T]=e.useState(""),[h,S]=e.useState(""),[b,k]=e.useState("0"),[w,C]=e.useState(null),A=e.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const P=localStorage.getItem("nexusmind_cached_models");return P?JSON.parse(P):[]}catch{return[]}},[o.models]),N=e.useMemo(()=>{const P=A.filter(Q=>(Array.isArray(Q?.groups)?Q.groups:Q!=null&&Q.primaryGroup?[Q.primaryGroup]:[]).includes(v)).map(Q=>String(Q?.id||"").trim()).filter(Boolean),J=Array.from(new Set(P)).sort((Q,le)=>Q.localeCompare(le));return J.length>0?J:v==="nexusmind_anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:v==="nexusmind_antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:v==="nexusmind_grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[A,v]);e.useEffect(()=>{N.includes(_)||T(N[0]||"")},[N,_]);const $=e.useCallback(async()=>{const[P,J]=await Promise.all([Do(a),oo(a)]);r(P),l(J)},[]);e.useEffect(()=>{$();const P=setInterval(()=>{$()},8e3);return()=>clearInterval(P)},[$]);const F=async(P,J)=>{var Q;s(P);try{const le=await J();(Q=o.onNotify)==null||Q.call(o,{type:le.ok?"success":"error",text:le.message}),await $()}finally{s(null)}},G=async P=>{var J;u(P);try{const Q=await Fi(a,P);p(le=>({...le,[P]:Q})),(J=o.onNotify)==null||J.call(o,{type:Q.ok?"success":"error",text:Q.ok?`${P} \u2192 ${Q.actualModel||"OK"} (${Q.provider||"router"}, hop ${Q.hop}, ${Q.latencyMs}ms)`:`${P} falhou: ${Q.error||`HTTP ${Q.status}`}`}),await $()}finally{u(null)}},q=async(P,J)=>{var Q;C(P);try{const le=await Pi(a,P,J);(Q=o.onNotify)==null||Q.call(o,{type:le.ok?"success":"error",text:le.message}),await $()}finally{C(null)}},L=async(P,J,Q,le)=>{const xe=Q+le;if(xe<0||xe>=J.length)return;const E=J.map(ae=>({model:ae.model,provider:ae.provider})),[ie]=E.splice(Q,1);E.splice(xe,0,ie),await q(P,E)},M=async(P,J,Q)=>{var le;if(J.length<=1){(le=o.onNotify)==null||le.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const xe=J.filter((E,ie)=>ie!==Q).map(E=>({model:E.model,provider:E.provider}));await q(P,xe)},K=async(P,J)=>{var Q;const le=h.trim()||_.trim();if(!le){(Q=o.onNotify)==null||Q.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const xe=J.filter(ie=>!(ie.model.toLowerCase()===le.toLowerCase()&&ie.provider.toLowerCase()===v.toLowerCase())).map(ie=>({model:ie.model,provider:ie.provider})),E={model:le,provider:v};if(b==="last")xe.push(E);else{const ie=Math.max(0,Math.min(xe.length,Number(b)||0));xe.splice(ie,0,E)}S(""),await q(P,xe)},O=async P=>{var J;C(P);try{const Q=await Su(a,P);(J=o.onNotify)==null||J.call(o,{type:Q.ok?"success":"error",text:Q.message}),await $()}finally{C(null)}},Z=!!(n!=null&&n.online),I=n?.open_circuits||{},D=n?.open_provider_circuits||{},Y=new Set(n?.manualTierGroups||[]),se=Object.keys(I).length+Object.keys(D).length,W=Object.entries(i?.absorbed_errors||{}),B=W.reduce((P,[,J])=>P+Number(J||0),0),ne=(i?.recent_events||[]).slice(0,15);return t("div",{className:"nm-lr-root"},t("style",{"data-local-router-style":"true"},op),t("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},t("span",{className:"nm-pill","data-tone":Z?"ok":"err",style:{fontSize:"11px",fontWeight:600}},Z?"Online":"Offline"),t("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},hu),Z&&t("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${n?.version||"2.0"}, PID ${n?.pid||"\u2014"}, uptime ${rp(n?.uptime_sec)}`)),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},t("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:d!==null,onClick:()=>F("start",()=>bu(a))},d==="start"?"Iniciando...":Z?"Reiniciar":"Iniciar Roteador"),Z&&t("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>F("stop",()=>xu(a))},d==="stop"?"Parando...":"Parar"),t("button",{type:"button",className:"nm-btn",disabled:d!==null||!Z,onClick:()=>F("reset",()=>Ii(a))},d==="reset"?"Limpando...":"Resetar Circuitos"),t("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>F("register",()=>zi(a))},d==="register"?"Registrando...":"Registrar Goose e Pi"),t("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>F("discover",()=>ku(a,{maxModels:80}))},d==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),t("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>F("launchagent",()=>wu(a))},d==="launchagent"?"Instalando...":"Auto-Start macOS"),t("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void $()},"Atualizar"))),t("div",{className:"nm-kpi-grid"},t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Taxa de sucesso"),t("div",{className:"nm-kpi-val nm-num"},`${(i?.success_rate_pct??100).toFixed(1)}%`),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${i?.ok_count??0}/${i?.window_size??0} HTTP 200, ${i?.failed_count??0} falhas`)),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),t("div",{className:"nm-kpi-val nm-num"},String(i?.hops_recovered??0)),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${B} erro(s) upstream absorvidos`)),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),t("div",{className:"nm-kpi-val nm-num"},i!=null&&i.p50_latency_ms?`${(i.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Circuitos abertos"),t("div",{className:"nm-kpi-val nm-num"},String(se)),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(I).length} modelo(s), ${Object.keys(D).length} provedor(es)`))),se>0&&t("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},t("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),t("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(D).map(([P,J])=>t("span",{key:`prov-${P}`,className:"nm-pill nm-num","data-tone":"err",title:J.reason},`Provedor ${P} (${Math.round(J.remaining_sec)}s)`)),...Object.entries(I).map(([P,J])=>t("span",{key:`mod-${P}`,className:"nm-pill nm-num","data-tone":"warn",title:J.reason},`${Ye(P)} (${Math.round(J.remaining_sec)}s)`)))),n?.discovery_report&&t("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(n.discovery_report.apis||[]).map(P=>t("span",{key:P.provider,className:"nm-pill nm-num","data-tone":(P.approvedCount||0)>0?"ok":P.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},tt(e,{platform:P.platform,groupId:P.provider,size:12,hostUI:o.hostUI}),`${P.platform}: ${P.approvedCount??0} aprov. / ${P.rawCount} cat.`))),t("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${n.discovery_report.autoApprovedCount??0} auto, ${n.discovery_report.vipApprovedCount??0} VIP (${jr(n.discovery_report.updatedAt)})`)),t("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),t("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},np.map(P=>{var J;const Q=((J=n?.tierFallbackGroups)==null?void 0:J[P.groupKey])||[],le=c[P.alias],xe=m===P.alias,E=f===P.groupKey,ie=Y.has(P.groupKey),ae=w===P.groupKey;return t("div",{key:P.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${E?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},P.alias),t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},P.label),P.badge&&t("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},P.badge),ie&&t("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},Q.length===0?t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):Q.slice(0,8).map((ee,ce)=>{const Se=!!I[ee.model.toLowerCase()],ke=!!D[ee.provider.toLowerCase()],Ie=Se||ke?"warn":ce===0?"ok":void 0,We=Ye(ee.model);return t("span",{key:`${P.alias}-${ee.provider}-${ee.model}-${ce}`,className:"nm-pill nm-lr-pill-model","data-tone":Ie,style:{fontSize:"10.5px",padding:E?"2px 6px":void 0},title:`${ee.model} (${ee.provider})${Se?" \u2014 circuito modelo aberto":ke?" \u2014 circuito provedor aberto":""}`},tt(e,{model:ee.model,groupId:ee.provider,size:12,hostUI:o.hostUI}),t("span",{className:"nm-lr-pill-text"},`#${ce+1} ${We}`),t("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${Rr(ee.provider)})`),E&&t("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},t("button",{type:"button",disabled:ae||ce===0,onClick:()=>void L(P.groupKey,Q,ce,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:ce===0?"default":"pointer",opacity:ce===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),t("button",{type:"button",disabled:ae||ce===Q.length-1,onClick:()=>void L(P.groupKey,Q,ce,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:ce===Q.length-1?"default":"pointer",opacity:ce===Q.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),t("button",{type:"button",disabled:ae,onClick:()=>void M(P.groupKey,Q,ce),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),t("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},le&&t("span",{className:"nm-pill nm-num","data-tone":le.ok?"ok":"err",style:{fontSize:"10.5px"}},le.ok?`${Ye(le.actualModel||"OK")} (hop ${le.hop}, ${le.latencyMs}ms)`:`HTTP ${le.status||"erro"}`),ie&&t("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:ae,onClick:()=>void O(P.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),t("button",{type:"button",className:"nm-btn","data-variant":E?"primary":void 0,onClick:()=>x(E?null:P.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},E?"Concluir":"Editar"),t("button",{type:"button",className:"nm-btn",disabled:!Z||xe,onClick:()=>void G(P.alias),style:{fontSize:"11px",padding:"4px 10px"}},xe?"Testando...":"Testar"))),E&&t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},t("select",{className:"nm-select",value:v,onChange:ee=>g(String(ee.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},Ol.map(ee=>t("option",{key:ee.id,value:ee.id},ee.label))),t("select",{className:"nm-select",value:_,onChange:ee=>T(String(ee.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},N.map(ee=>t("option",{key:ee,value:ee},ee))),t("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:h,onChange:ee=>S(String(ee.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),t("select",{className:"nm-select",value:b,onChange:ee=>k(String(ee.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,Q.length)},(ee,ce)=>({v:String(ce+1),label:`#${ce+2}`})),{v:"last",label:"\xDAltimo"}].map(ee=>t("option",{key:ee.v,value:ee.v},ee.label))),t("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:ae,onClick:()=>void K(P.groupKey,Q),style:{fontSize:"11px",padding:"5px 12px"}},ae?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),t("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),W.length>0&&t("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${W.slice(0,3).map(([P,J])=>`${P} (${J}\xD7)`).join(", ")}`)),ne.length===0?t("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):t(e.Fragment,null,t("div",{className:"nm-lr-table-wrap"},t("table",{className:"nm-lr-table"},t("colgroup",null,t("col",{style:{width:"11%"}}),t("col",{style:{width:"17%"}}),t("col",{style:{width:"30%"}}),t("col",{style:{width:"14%"}}),t("col",{style:{width:"10%"}}),t("col",{style:{width:"8%"}}),t("col",{style:{width:"10%"}})),t("thead",null,t("tr",null,t("th",null,"Hora"),t("th",null,"Tier"),t("th",null,"Modelo real"),t("th",null,"Provedor"),t("th",null,"Hop"),t("th",null,"Estado"),t("th",{className:"nm-lr-num"},"Lat\xEAncia"))),t("tbody",null,ne.map((P,J)=>t("tr",{key:`${P.ts}-${J}`},t("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},jr(P.ts)),t("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:P.requested_model},P.requested_model),t("td",{title:P.actual_model||"\u2014"},t("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},P.actual_model&&tt(e,{model:P.actual_model,groupId:P.provider||void 0,size:13,hostUI:o.hostUI}),t("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},P.actual_model?Ye(P.actual_model):"\u2014"))),t("td",{style:{color:"var(--nm-muted)"}},Rr(P.provider)),t("td",null,t("span",{className:"nm-pill nm-num","data-tone":P.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},P.sticky_attempt&&P.sticky_attempt>0?`sticky #${P.sticky_attempt}`:`hop ${P.hop}`)),t("td",null,t("span",{className:"nm-pill nm-num","data-tone":P.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(P.status))),t("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${P.latency_ms}ms`)))))),t("div",{className:"nm-lr-cards"},ne.map((P,J)=>t("div",{key:`card-${P.ts}-${J}`,className:"nm-lr-card"},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},P.actual_model&&tt(e,{model:P.actual_model,groupId:P.provider||void 0,size:14,hostUI:o.hostUI}),t("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:P.actual_model||P.requested_model},P.actual_model?Ye(P.actual_model):P.requested_model)),t("span",{className:"nm-pill nm-num","data-tone":P.status===200?"ok":"err",style:{fontSize:"10px"}},String(P.status))),t("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},t("span",{className:"nm-mono"},P.requested_model),t("span",{className:"nm-num"},`${Rr(P.provider)} / hop ${P.hop} / ${P.latency_ms}ms / ${jr(P.ts)}`))))))))}}const El="https://nexusmind.digital/api/v1",Ul="nexusmind_channel_monitor_v2_cache:",ql=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Ka(a,e){const t=new URLSearchParams;if(a!=null&&a.range&&t.set("range",a.range),a!=null&&a.platforms&&a.platforms.length>0){const n=a.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&t.set("platform",n.join(","))}if(a!=null&&a.models&&a.models.length>0){const n=a.models.map(r=>r.trim()).filter(Boolean);n.length>0&&t.set("model",n.join(","))}if(a!=null&&a.group_ids&&a.group_ids.length>0){const n=a.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&t.set("group_id",n.join(","))}e&&t.set("group_by",e);const o=t.toString();return o?`?${o}`:""}function ip(a){var e,t;try{const o=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,a);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function sp(a,e,t){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,a,JSON.stringify({data:e,fetched_at:t}))}catch{}}function lp(a){if(!a||!a.trim())return{ok:!1,error:"Resposta vazia do gateway"};let e;try{e=JSON.parse(a)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(e&&typeof e=="object"&&"code"in e){if(e.code!==0){const t=e.message||e.reason||`Erro API (code=${e.code})`;return{ok:!1,error:String(t)}}return{ok:!0,data:e.data}}return{ok:!0,data:e}}async function Co(a,e,t,o,n,r){var i;const l=(r!=null&&r.now?r.now():new Date).toISOString(),d=`${(r?.baseUrl||El).replace(/\/+$/,"")}/channel-monitor-v2/${t}${o}`,s=r?.useCache!==!1,c=`${Ul}${t}${o}`,p=(f,x)=>{if(s){const v=ip(c);if(v&&v.data!==null&&v.data!==void 0)return{status:"stale",data:v.data,fetched_at:v.fetched_at,http_status:x,error:f,source:"cache"}}return{status:"error",data:null,fetched_at:l,http_status:x,error:f,source:"none"}},m=String(e||"").trim();if(!m)return p("Token de autentica\xE7\xE3o ausente");const u=a?.host;if(!u||typeof u.request!="function")return p("ctx.host.request indispon\xEDvel neste runtime");try{const f=await u.request({url:d,method:"GET",headers:{Authorization:`Bearer ${m}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),x=Number(f?.status||0),v=typeof f?.body=="string"?f.body:"";if(x<200||x>=300){let T=`HTTP ${x||"ERR"}`;try{const h=v?JSON.parse(v):null,S=h?.message||((i=h?.error)==null?void 0:i.message)||h?.reason;S&&(T=`HTTP ${x}: ${String(S)}`)}catch{}return p(T,x||void 0)}const g=lp(v);if(!g.ok)return p(g.error,x);const _=g.data;return _==null||n(_)?{status:"empty",data:_??null,fetched_at:l,http_status:x,source:"channel-monitor-v2"}:(s&&sp(c,_,l),{status:"live",data:_,fetched_at:l,http_status:x,source:"channel-monitor-v2"})}catch(f){const x=f!=null&&f.message?String(f.message):String(f||"Falha de rede");return p(x)}}function dp(a){var e,t,o,n,r,i;if(!a||typeof a!="object")return!0;const l=Array.isArray(a.trend)&&a.trend.length>0,d=a.metrics,s=typeof d?.success_rate=="number"&&(d.success_rate>0||typeof d.error_rate=="number"&&d.error_rate>0),c=((e=d?.ttft)==null?void 0:e.p50_ms)!==null&&((t=d?.ttft)==null?void 0:t.p50_ms)!==void 0||((o=d?.duration)==null?void 0:o.p50_ms)!==null&&((n=d?.duration)==null?void 0:n.p50_ms)!==void 0,p=((r=a.health)==null?void 0:r.score)!==null&&((i=a.health)==null?void 0:i.score)!==void 0;return!l&&!s&&!c&&!p}async function Bl(a,e,t,o){const n=Ka(t);return Co(a,e,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function Rl(a,e,t,o){const n=Ka(t);return Co(a,e,"snapshot",n,dp,o)}async function Kr(a,e,t,o){const n=Ka(t);return Co(a,e,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function jl(a,e,t,o="platform_model",n){const r=Ka(t,o);return Co(a,e,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function Kl(a,e,t,o){const n=Ka(t);return Co(a,e,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Wr(a,e,t,o="platform_model",n){if(Wo(e)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,l,d,s]=await Promise.all([Bl(a,e,t,n),Rl(a,e,t,n),Kr(a,e,t,n),jl(a,e,t,o,n),Kl(a,e,t,n)]);return{dimensions:r,snapshot:i,models:l,matrix:d,errors:s}}function pa(a){if(typeof a!="number"||!Number.isFinite(a))return null;const e=a<=1&&a>=0?a*100:a;return Math.max(0,Math.min(100,e))}function Gr(a){const e=pa(a);return e===null?"\u2014":`${e.toFixed(1)}%`}function Vr(a){const e=pa(a);return e===null?"\u2014":`${e.toFixed(2)}%`}function ut(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toFixed(2)}s`:`${Math.round(a)}ms`}function gn(a,e=Date.now()){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function Wl(a,e){var t,o,n,r,i,l;const d=e||{},s=new Map;for(const[m,u]of Object.entries(d))u&&u.model&&(s.set(m.toLowerCase(),u),s.set(u.model.toLowerCase(),u));const c=new Set,p=[];for(const m of a||[]){if(!(m!=null&&m.model))continue;const u=d[m.model]||s.get(m.model.toLowerCase())||null;u!=null&&u.model&&c.add(u.model.toLowerCase());const f=m.metrics,x=typeof f?.success_rate=="number"&&(f.success_rate>0||typeof f.error_rate=="number"&&f.error_rate>0||f.request_count>0);p.push({key:`${m.platform||"unknown"}::${m.model}`,platform:m.platform||"\u2014",model:m.model,availabilityPct:x?pa(f.success_rate):null,errorRatePct:x?pa(f.error_rate):null,ttftP50Ms:typeof((t=f?.ttft)==null?void 0:t.p50_ms)=="number"?f.ttft.p50_ms:null,ttftP95Ms:typeof((o=f?.ttft)==null?void 0:o.p95_ms)=="number"?f.ttft.p95_ms:null,durationP50Ms:typeof((n=f?.duration)==null?void 0:n.p50_ms)=="number"?f.duration.p50_ms:null,durationP95Ms:typeof((r=f?.duration)==null?void 0:r.p95_ms)=="number"?f.duration.p95_ms:null,healthBand:((i=m.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((l=m.health)==null?void 0:l.score)=="number"?m.health.score:null,hasGatewayData:!0,bench:u})}for(const m of Object.values(d))m!=null&&m.model&&(c.has(m.model.toLowerCase())||p.push({key:`bench::${m.model}`,platform:m.group?m.group.replace(/^nexusmind_/,""):"local",model:m.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:m}));return p}function Gl(a){const e=a.platform||"unknown";return a.group_name?`${e} \xB7 ${a.group_name}`:a.group_id?`${e} #${a.group_id}`:e}function Vl(a){const e=new Set,t=new Set,o={};for(const n of a?.items||[]){const r=Gl(n),i=n.model||"(todos)";e.add(r),t.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(e).sort((n,r)=>n.localeCompare(r)),models:Array.from(t).sort((n,r)=>n.localeCompare(r)),cells:o}}const Vt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function Wa(a){const e=String(a||"").toLowerCase();return e==="healthy"||e==="ok"?"ok":e==="warning"||e==="degraded"?"warn":e==="critical"||e==="error"?"error":"neutral"}function Hr(a){const e=String(a||"").toLowerCase();return e==="healthy"||e==="ok"?"Saud\xE1vel":e==="warning"||e==="degraded"?"Alerta":e==="critical"||e==="error"?"Cr\xEDtico":"Sem amostra"}function up(a){return a==="live"||a==="local_bench"?"ok":a==="stale"?"warn":a==="error"?"error":"neutral"}function cp(a){return a==="live"?"Ao vivo":a==="local_bench"?"Benchmark local":a==="stale"?"Em cache":a==="error"?"Erro":"Sem dados"}function No(a){return a==="ok"?Vt.ok:a==="warn"?Vt.warn:a==="error"?Vt.error:"var(--text-secondary)"}const Mo={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},Ma={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function Hl(a,e){const t=e&&typeof e=="object"?Object.values(e).filter(Boolean):[];let o=null,n=0;for(const s of t)if(s!=null&&s.testedAt){const c=Date.parse(s.testedAt);Number.isFinite(c)&&c>n&&(n=c,o=s.testedAt)}if(!a)return t.length>0?{status:"local_bench",fetched_at:o}:{status:"empty",fetched_at:null};const r=[a.models,a.snapshot,a.matrix,a.errors],i=r.find(s=>s.status==="live");if(i)return{status:"live",fetched_at:i.fetched_at,http_status:i.http_status};const l=r.find(s=>s.status==="stale");if(l)return{status:"stale",fetched_at:l.fetched_at,error:l.error,http_status:l.http_status};const d=r.find(s=>s.status==="error");return d?{status:"error",fetched_at:d.fetched_at,error:d.error,http_status:d.http_status}:t.length>0?{status:"local_bench",fetched_at:o||a.models.fetched_at||a.snapshot.fetched_at}:{status:"empty",fetched_at:a.models.fetched_at||a.snapshot.fetched_at}}function Jl(a){const e=a.react,t=e.createElement;function o(s){const c=No(s.tone);return t("span",{title:s.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${s.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",...Ma}},t("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),s.label)}function n(s){const{aggStatus:c}=s,p=up(c.status);return t("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...Mo,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),t(o,{tone:p,label:cp(c.status),title:c.error||(c.status==="local_bench"?"Fonte: benchmark local de tool-calling (channel-monitor-v2 indispon\xEDvel via token MCP)":"Fonte: /api/v1/channel-monitor-v2")}),t("span",{"data-quality-summary-meta":"true",title:c.status==="local_bench"?"Fonte: benchmark local de tool-calling":"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",...Ma}},`${s.measuredCount} ${s.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${s.lastMeasuredIso?gn(s.lastMeasuredIso):"nunca"}, ${s.approvedCount} aprovados e ${s.rejectedCount} reprovados`)),t("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},t("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},ql.map(m=>{const u=s.range===m.value;return t("button",{key:m.value,type:"button","data-range":m.value,"data-active":u?"true":"false",onClick:()=>s.onChangeRange(m.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)"}},m.label)})),s.platforms.length>0&&t("select",{"aria-label":"Filtrar plataforma",value:s.platform,onChange:m=>s.onChangePlatform(String(m.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},t("option",{value:"all"},"Todas plataformas"),s.platforms.map(m=>t("option",{key:m.value,value:m.value},m.label||m.value))),t("button",{type:"button","data-quality-measure-now":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer",opacity:s.measuring?.65:1,whiteSpace:"nowrap"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora"),t("button",{type:"button",disabled:s.loading||s.measuring,onClick:s.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:s.loading||s.measuring?"not-allowed":"pointer"}},s.loading?"Atualizando...":"Atualizar"))),c.error&&t("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Vt.warn:Vt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Vt.warn:Vt.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${gn(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(s){var c,p,m,u,f,x,v,g,_;const T=(c=s.snapshot)==null?void 0:c.data,h=T?.metrics,S=T?.health,b=!!h&&typeof h?.success_rate=="number"&&(h.success_rate>0||typeof h.error_rate=="number"&&h.error_rate>0||h.request_count>0),k=Object.values(s.qualityBench||{}).filter(Boolean),w=!b&&k.length>0,C=k.filter(M=>M.online&&M.toolCallOk).length,A=k.length>0?C/k.length*100:null,N=k.map(M=>M.latencyMs).filter(M=>typeof M=="number"&&Number.isFinite(M)&&M>0).sort((M,K)=>M-K),$=N.length>0?N[Math.floor(N.length*.5)]:null,F=N.length>0?N[Math.min(N.length-1,Math.floor(N.length*.95))]:null,G=k.length>0?Math.round(k.reduce((M,K)=>M+(Number(K.qualityScore)||0),0)/k.length):null,q=A===null?"neutral":A>=80?"ok":A>=50?"warn":"error",L=[{label:"Disponibilidade",value:b?Gr(h?.success_rate):w&&A!==null?`${A.toFixed(1)}%`:"\u2014",sub:b?`Erro: ${Vr(h?.error_rate)}`:w?`${C}/${k.length} aprovados (benchmark local)`:"Sem amostras no per\xEDodo",tone:b?Wa(S?.error_rate):q},{label:"TTFT p50 / p95",value:h?`${ut((p=h.ttft)==null?void 0:p.p50_ms)} / ${ut((m=h.ttft)==null?void 0:m.p95_ms)}`:"\u2014",sub:((u=h?.ttft)==null?void 0:u.avg_ms)!==null&&((f=h?.ttft)==null?void 0:f.avg_ms)!==void 0?`M\xE9dia: ${ut(h.ttft.avg_ms)}`:w?"Indispon\xEDvel via token MCP":"Primeiro token",tone:Wa(S?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:h?`${ut((x=h.duration)==null?void 0:x.p50_ms)} / ${ut((v=h.duration)==null?void 0:v.p95_ms)}`:w&&$!==null?`${ut($)} / ${ut(F)}`:"\u2014",sub:((g=h?.duration)==null?void 0:g.avg_ms)!==null&&((_=h?.duration)==null?void 0:_.avg_ms)!==void 0?`M\xE9dia: ${ut(h.duration.avg_ms)}`:w?"Lat\xEAncia do benchmark local":"Resposta completa"},{label:"Sa\xFAde geral",value:typeof S?.score=="number"?`${Math.round(S.score)}/100`:w&&G!==null?`${G}/100`:Hr(S?.overall),sub:T!=null&&T.coverage&&typeof T.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${T.coverage.aggregation_lag_seconds}s`:w?"Score m\xE9dio (benchmark local)":"Monitor de canais",tone:b?Wa(S?.overall):q}];return t("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},L.map(M=>t("div",{key:M.label,className:"ui-card",style:{...Mo,borderLeft:M.tone&&M.tone!=="neutral"?`3px solid ${No(M.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},t("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},M.tone&&M.tone!=="neutral"?t("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:No(M.tone),flexShrink:0}}):null,M.label),t("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",...Ma}},M.value),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)",...Ma}},M.sub))))}function i(s){return t("div",{"data-quality-models-table":"true",className:"ui-card",style:{...Mo,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${s.rows.length})`),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),s.rows.length===0?t("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},t("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),t("button",{type:"button","data-quality-empty-measure":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora")):t("div",{style:{overflowX:"auto"}},t("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",...Ma}},t("thead",null,t("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>t("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),t("tbody",null,s.rows.map(c=>{const p=Wa(c.healthBand),m=c.bench,u=m?m.toolCallOk&&m.online?"ok":m.online||m.errorKind==="auth_error"?"warn":"error":"neutral",f=m?m.errorKind==="auth_error"?"Sem chave local":m.toolCallOk?`OK (${m.qualityScore}/100)`:`Falha (${m.qualityScore}/100)`:"Sem bench",x=typeof m?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(m.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,v=x===null?"neutral":x>=80?"ok":x>=50?"warn":"error";return t("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},t("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),t("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),t("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},t("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},x!==null&&t("div",{style:{width:`${Math.max(4,x)}%`,height:"100%",borderRadius:"999px",backgroundColor:No(v)}})),t("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},x!==null?`${x}`:"\u2014"))),t("td",{style:{padding:"8px",whiteSpace:"nowrap"}},t("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},t("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&t(o,{tone:p,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:Hr(c.healthBand)}))),t("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${ut(c.ttftP50Ms)} / ${ut(c.ttftP95Ms)}`),t("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.durationP50Ms!==null||c.durationP95Ms!==null?`${ut(c.durationP50Ms)} / ${ut(c.durationP95Ms)}`:typeof m?.latencyMs=="number"&&m.latencyMs>0?`${ut(m.latencyMs)} (bench)`:"\u2014"),t("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Vt.error:c.errorRatePct!==null&&c.errorRatePct>0?Vt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),t("td",{style:{padding:"8px",whiteSpace:"nowrap"}},t(o,{tone:u,label:f,title:m?`${m.errorMsg||"Tool-calling verificado"} (${gn(m.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function l(s){var c;const p=Vl((c=s.matrixState)==null?void 0:c.data);return t("div",{"data-quality-matrix":"true",className:"ui-card",style:{...Mo,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),t("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(m=>{const u=s.groupBy===m.id;return t("button",{key:m.id,type:"button",onClick:()=>s.onChangeGroupBy(m.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},m.label)}))),p.channels.length===0||p.models.length===0?t("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):t("div",{style:{overflowX:"auto"}},t("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",...Ma}},t("thead",null,t("tr",null,t("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),p.models.map(m=>t("th",{key:m,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},m)))),t("tbody",null,p.channels.map(m=>t("tr",{key:m},t("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},m),p.models.map(u=>{var f,x,v,g,_,T,h,S;const b=(f=p.cells[m])==null?void 0:f[u];if(!b)return t("td",{key:`${m}::${u}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const k=Wa((x=b.health)==null?void 0:x.overall),w=k==="neutral"?"var(--border-primary)":No(k);return t("td",{key:`${m}::${u}`,title:`${m} / ${u} \u2014 Sa\xFAde: ${Hr((v=b.health)==null?void 0:v.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${w}`,whiteSpace:"nowrap"}},t("div",{style:{fontWeight:600,color:"var(--text-primary)"}},Gr((g=b.metrics)==null?void 0:g.success_rate)),t("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${ut(((T=(_=b.metrics)==null?void 0:_.ttft)==null?void 0:T.p50_ms)??((S=(h=b.metrics)==null?void 0:h.duration)==null?void 0:S.p50_ms))}`))})))))))}function d(s){var c,p;const m=((p=(c=s.errorsState)==null?void 0:c.data)==null?void 0:p.items)||[];return t("div",{"data-quality-errors":"true",className:"ui-card",style:{...Mo,display:"flex",flexDirection:"column",gap:"8px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${m.length})`),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),m.length===0?t("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):t("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},m.map(u=>t("div",{key:u.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:u.ignored?.65:1,...Ma}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},u.category),u.ignored&&t(o,{tone:"neutral",label:"Ignorado no score"}),u.details&&u.details.length>0&&t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},u.details.slice(0,2).map(f=>[f.platform,f.model,f.status_code?`HTTP ${f.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),t("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},u.count>0&&t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${u.count}\xD7`),t("span",{style:{fontSize:"12px",fontWeight:600,color:u.ignored?"var(--text-secondary)":Vt.error}},Vr(u.rate)))))))}return function(s){const[c,p]=e.useState("24h"),[m,u]=e.useState("all"),[f,x]=e.useState("platform_model"),[v,g]=e.useState(!1),[_,T]=e.useState(!1),[h,S]=e.useState(null),[b,k]=e.useState(()=>s.initialBundle??null),w=e.useCallback(async()=>{if(!(s.initialBundle&&!s.token&&!s.loadToken)){g(!0);try{let G=String(s.token||"").trim();!G&&typeof s.loadToken=="function"&&(G=String(await s.loadToken()||"").trim());const q={range:c,...m!=="all"?{platforms:[m]}:{}},L=await Wr(a,G,q,f);k(L)}finally{g(!1)}}},[c,m,f,s.token]),C=e.useCallback(async()=>{var G,q;if(!_){T(!0),S("Medindo...");try{typeof s.onMeasureNow=="function"?await s.onMeasureNow(L=>S(L)):(G=s.onNotify)==null||G.call(s,{type:"info",text:"Medi\xE7\xE3o local indispon\xEDvel neste contexto."}),await w()}catch(L){(q=s.onNotify)==null||q.call(s,{type:"error",text:`Erro ao medir modelos: ${L?.message||"falha inesperada"}`})}finally{T(!1),S(null)}}},[_,s.onMeasureNow,s.onNotify,w]);e.useEffect(()=>{s.initialBundle||w()},[w,s.initialBundle]);const A=e.useMemo(()=>{var G,q,L,M;const K=((q=(G=b?.dimensions)==null?void 0:G.data)==null?void 0:q.platforms)||[];return K.length>0?K.map(O=>({value:O.value,label:O.label||O.value})):Array.from(new Set((((M=(L=b?.models)==null?void 0:L.data)==null?void 0:M.items)||[]).map(O=>O.platform).filter(Boolean))).map(O=>({value:O,label:O}))},[b]),N=e.useMemo(()=>{var G,q;return Wl((q=(G=b?.models)==null?void 0:G.data)==null?void 0:q.items,s.qualityBench)},[b,s.qualityBench]),$=e.useMemo(()=>Hl(b,s.qualityBench),[b,s.qualityBench]),F=e.useMemo(()=>{let G=0,q=0,L=0,M=$.fetched_at||null;if(M){const K=Date.parse(M);Number.isFinite(K)&&(L=K)}for(const K of N){const O=K.bench;if(O!=null&&O.testedAt){const Z=Date.parse(O.testedAt);Number.isFinite(Z)&&Z>L&&(L=Z,M=O.testedAt)}if(O)O.online&&O.toolCallOk?G+=1:q+=1;else{const Z=Wa(K.healthBand);Z==="ok"?G+=1:Z==="error"&&(q+=1)}}return{measuredCount:N.length,approvedCount:G,rejectedCount:q,lastMeasuredIso:M}},[N,$.fetched_at]);return t("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},t(n,{range:c,onChangeRange:p,platform:m,platforms:A,onChangePlatform:u,loading:v,measuring:_,measureProgress:h,onMeasureNow:()=>void C(),onRefresh:()=>void w(),aggStatus:$,measuredCount:F.measuredCount,approvedCount:F.approvedCount,rejectedCount:F.rejectedCount,lastMeasuredIso:F.lastMeasuredIso}),t(r,{snapshot:b?.snapshot??null,qualityBench:s.qualityBench}),t(i,{rows:N,modelsState:b?.models??null,measuring:_,measureProgress:h,onMeasureNow:()=>void C()}),t(l,{matrixState:b?.matrix??null,groupBy:f,onChangeGroupBy:x}),t(d,{errorsState:b?.errors??null}))}}const fn=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function Xl(a,e){var t;const o=a.createElement,n=(t=e.hostUI)==null?void 0:t.Tabs,r=Number(e.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,l=fn.map(s=>({value:s.id,label:s.id==="autopilot"&&i>0?`${s.label} (${i})`:s.label})),d={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:d},o(n,{value:e.active,items:l,label:"Subse\xE7\xF5es de Roteamento",onValueChange:e.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:d},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},l.map(s=>{const c=e.active===s.value;return o("button",{key:s.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>e.onChange(s.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},s.label)})))}function Ql(a){const e=a.react,t=e.createElement;return function(o){const[n,r]=e.useState(o.initialSubsection??"ranking"),i=fn.find(d=>d.id===n)??fn[0],l=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return t("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},Xl(e,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),t("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),t("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),l)}}const Yl="overview_snapshot_v1";function pp(a){const e=hs(a,Yl);return e!=null&&e.data?{snapshot:e.data,fetched_at:e.fetched_at}:null}function Jr(a,e){ir(a,Yl,e,e.generatedAt,"overview:snapshot")}const mp=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],gp=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function Be(a){if(typeof a=="number"&&Number.isFinite(a))return a;if(typeof a=="string"&&a.trim()!==""){const e=Number(a);if(Number.isFinite(e))return e}return null}function Aa(a){const e=Be(a);if(e===null)return"\u2014";const t=Math.abs(e),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t);return e<0?`-US$ ${o}`:`US$ ${o}`}function Zt(a){const e=Be(a);return e===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(e))}function vn(a){const e=Be(a);if(e===null)return"\u2014";const t=Math.abs(e),o=e<0?"-":"";return t>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(t/1e9)}B`:t>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(t/1e6)}M`:t>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(t/1e3)}k`:Zt(e)}function hn(a){const e=Be(a);return e===null||e<0?"\u2014":e>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)} s`:`${Math.round(e)} ms`}function Ao(a,e=1){const t=Be(a);return t===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(t)}%`}function Xr(a){const e=a.getUTCDate(),t=mp[a.getUTCMonth()]??"";return`${e} de ${t}`}function fp(a){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(a||"").trim());if(!e)return String(a||"");const t=Number(e[3]),o=Number(e[2])-1,n=gp[o]??e[2];return`${t} ${n}`}function Zl(a){const e=new Date(a),t=e.getUTCFullYear(),o=String(e.getUTCMonth()+1).padStart(2,"0"),n=String(e.getUTCDate()).padStart(2,"0");return`${t}-${o}-${n}`}function vp(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})/.exec(a);if(!t)return a;const o=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3]));return Zl(o+e*864e5)}function Ta(a,e){const t=e?.http_status??null,o=String(e?.message||"").trim();return wa(t,o)||o===xt?xt:t===403?`N\xE3o foi poss\xEDvel carregar ${a}: sem permiss\xE3o (HTTP 403).`:typeof t=="number"&&t>0?`N\xE3o foi poss\xEDvel carregar ${a}: HTTP ${t}.`:o?`N\xE3o foi poss\xEDvel carregar ${a}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${a}.`}function Qr(a,e){if(!Array.isArray(a)||a.length===0)return[];const t=new Map;for(const o of a){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>e)continue;const r=Math.max(0,Be(o.actual_cost)??Be(o.cost)??0),i=Math.max(0,Be(o.total_tokens)??(Be(o.input_tokens)??0)+(Be(o.output_tokens)??0)),l=Math.max(0,Be(o.requests)??0),d=t.get(n);d?(d.cost+=r,d.tokens+=i,d.requests+=l):t.set(n,{date:n,labelShort:fp(n),cost:r,tokens:i,requests:l,isPartialToday:n===e})}return Array.from(t.values()).sort((o,n)=>o.date.localeCompare(n.date))}function Yr(a,e,t=7){const o=a.filter(m=>!m.isPartialToday&&m.date<e).sort((m,u)=>m.date.localeCompare(u.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,t)),r=n.length,i=n.reduce((m,u)=>m+u.cost,0),l=n.reduce((m,u)=>m+u.tokens,0),d=n.reduce((m,u)=>m+u.requests,0),s=i/r,c=l/r,p=d/r;return{avgDailyCost:s,avgDailyTokens:c,avgDailyRequests:p,completeDaysUsed:r,hasHistory:s>0}}function Zr(a,e,t=Date.now()){if(a===null||!Number.isFinite(a))return{days:null,avgDailyCost:e,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(e===null||!Number.isFinite(e)||e<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,a)/e,n=Math.floor(o),r=Aa(e);if(n<=0)return{days:0,avgDailyCost:e,estimatedDateLabel:Xr(new Date(t)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(t+n*864e5),l=Xr(i),d=n===1?"dia":"dias";return{days:n,avgDailyCost:e,estimatedDateLabel:l,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${Zt(n)} ${d} \u2014 at\xE9 ${l}.`,hasHistory:!0}}const hp=2*60*60*1e3,yp=24*60*60*1e3;function $a(a,e,t=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<hp)return{pct:null,label:"",tone:"neutral"};if(a===null||e===null||!Number.isFinite(a)||!Number.isFinite(e)||e<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/yp),l=e*i;if(l<=0)return{pct:null,label:"",tone:"neutral"};const d=(a-l)/l*100,s=Math.round(d),c=`${s>0?"+":s<0?"\u2212":""}${Math.abs(s)}% contra o mesmo hor\xE1rio`;let p="neutral";return t?p=s<=0?"ok":"warn":p=s>=0?"ok":"warn",{pct:d,label:c,tone:p}}function ei(a){var e,t,o;const n=new Map,r=(u,f)=>{const x=String(f||u).trim()||u,v=x.toLowerCase();let g=n.get(v);return g||(g={id:u,name:x,costUsd:0,requests:0,tokens:0},n.set(v,g)),g};if(Array.isArray(a.snapshotGroups)&&a.snapshotGroups.length>0)for(const u of a.snapshotGroups){const f=String(u.group_name||(u.group_id?`Grupo #${u.group_id}`:"Sem grupo")).trim(),x=r(String(u.group_id??f),f);x.costUsd+=Math.max(0,Be(u.actual_cost)??Be(u.cost)??0),x.requests+=Math.max(0,Be(u.requests)??0),x.tokens+=Math.max(0,Be(u.total_tokens)??0)}else if(Array.isArray(a.apiKeys)&&a.apiKeys.length>0&&(e=a.apiKeysUsage)!=null&&e.stats)for(const u of a.apiKeys){const f=String(((t=u.group)==null?void 0:t.name)||(u.group_id?`Grupo #${u.group_id}`:u.name||`Chave #${u.id}`)),x=r(String(u.group_id??u.id),f),v=a.apiKeysUsage.stats[String(u.id)];v&&(x.costUsd+=Math.max(0,Be(v.total_actual_cost)??0))}if(Array.isArray(a.catalogGroups))for(const u of a.catalogGroups){const f=String(u?.name||"").trim();f&&r(String(u.id??u.provider_id??f),f)}if(Array.isArray(a.apiKeys))for(const u of a.apiKeys)(o=u.group)!=null&&o.name&&r(String(u.group_id??u.group.id??u.group.name),u.group.name);if(Array.isArray(a.availableChannels))for(const u of a.availableChannels){const f=String(u.name||u.platform||"").trim();f&&r(String(u.id??f),f)}const i=Array.from(n.values()).sort((u,f)=>f.costUsd!==u.costUsd?f.costUsd-u.costUsd:u.name.localeCompare(f.name)),l=i.reduce((u,f)=>u+f.costUsd,0),d=i.map(u=>{const f=u.costUsd<=0&&u.requests<=0,x=l>0?u.costUsd/l*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:x,unused:f,subtitle:f?"sem uso":u.requests>0?`${Zt(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),s=new Map;if(Array.isArray(a.snapshotModels))for(const u of a.snapshotModels){const f=String(u.model||"").trim();if(!f)continue;const x=f.toLowerCase();let v=s.get(x);v||(v={id:f,name:f,costUsd:0,requests:0,tokens:0},s.set(x,v)),v.costUsd+=Math.max(0,Be(u.actual_cost)??Be(u.cost)??0),v.requests+=Math.max(0,Be(u.requests)??0),v.tokens+=Math.max(0,Be(u.total_tokens)??0)}const c=Array.from(s.values()).sort((u,f)=>f.costUsd!==u.costUsd?f.costUsd-u.costUsd:u.name.localeCompare(f.name)),p=c.reduce((u,f)=>u+f.costUsd,0),m=c.map(u=>{const f=u.costUsd<=0&&u.requests<=0,x=p>0?u.costUsd/p*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:x,unused:f,subtitle:f?"sem uso":u.requests>0?`${Zt(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:d,models:m,totalGroupCostUsd:l,totalModelCostUsd:p}}function bp(a,e){const t=String(a||"").toLowerCase();return t==="critical"||t==="error"?"err":t==="warning"||t==="degraded"?"warn":t==="healthy"||t==="ok"?"ok":typeof e=="number"?e<95?"err":e<99?"warn":"ok":"ok"}function ed(a){return a==="err"?"Cr\xEDtico":a==="warn"?"Inst\xE1vel":"Est\xE1vel"}function xp(a,e,t,o){const n=a.toLowerCase();if(Array.isArray(e)&&e.length>0){for(const i of e){if(i.ignored)continue;const l=(i.details||[]).find(d=>d.platform&&d.platform.toLowerCase()===n);if(l){const d=l.status_code?`HTTP ${l.status_code}`:"",s=i.category||"erro upstream";return d?`${s} (${d})`:s}}const r=e.find(i=>!i.ignored);if(r&&t!==null&&t>0)return`${r.category} (${Ao(pa(r.rate),1)})`}return t!==null&&t>=1?`Taxa de erro elevada (${Ao(t,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${hn(o)})`:null}function td(a){var e,t,o,n,r,i,l,d,s,c,p,m,u,f,x,v,g,_;if(!a)return[];const T=((t=(e=a.errors)==null?void 0:e.data)==null?void 0:t.items)||[],h=((n=(o=a.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],S=((i=(r=a.models)==null?void 0:r.data)==null?void 0:i.items)||[],b=new Map,k={ok:0,warn:1,err:2},w=(C,A,N,$,F,G,q,L)=>{const M=A.toLowerCase(),K=Math.max(1,$||1),O=pa(F),Z=pa(G),I=bp(L,O);let D=b.get(M);D||(D={id:C,name:A,platform:N,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:I},b.set(M,D)),D.weightSum+=K,O!==null&&(D.successWeighted+=O*K),Z!==null&&(D.errorWeighted+=Z*K),typeof q=="number"&&Number.isFinite(q)&&D.ttftValues.push(q),k[I]>k[D.worstTone]&&(D.worstTone=I)};if(h.length>0)for(const C of h){const A=C.group_name||C.platform||"Grupo";w(String(C.group_id??C.platform??A),A,C.platform||A,((l=C.metrics)==null?void 0:l.request_count)||0,(d=C.metrics)==null?void 0:d.success_rate,(s=C.metrics)==null?void 0:s.error_rate,(p=(c=C.metrics)==null?void 0:c.ttft)==null?void 0:p.p50_ms,(m=C.health)==null?void 0:m.overall)}else if(S.length>0)for(const C of S){const A=C.platform||"Gateway";w(A,A,A,((u=C.metrics)==null?void 0:u.request_count)||0,(f=C.metrics)==null?void 0:f.success_rate,(x=C.metrics)==null?void 0:x.error_rate,(g=(v=C.metrics)==null?void 0:v.ttft)==null?void 0:g.p50_ms,(_=C.health)==null?void 0:_.overall)}return Array.from(b.values()).map(C=>{const A=C.weightSum>0?C.successWeighted/C.weightSum:null,N=C.weightSum>0?C.errorWeighted/C.weightSum:null,$=C.ttftValues.length>0?C.ttftValues.reduce((G,q)=>G+q,0)/C.ttftValues.length:null,F=C.worstTone!=="ok"?xp(C.platform,T,N,$):null;return{id:C.id,name:C.name,tone:C.worstTone,statusLabel:ed(C.worstTone),availabilityPct:A,ttftP50Ms:$,errorRatePct:N,cause:F}}).sort((C,A)=>k[A.tone]!==k[C.tone]?k[A.tone]-k[C.tone]:C.name.localeCompare(A.name))}function ti(a){if(!a||typeof a!="object")return a;const e=a.host;return!e||typeof e.request!="function"?a:{...a,host:{...e,request:t=>e.request(t)}}}function ct(a,e){const t=e instanceof Error?e.message:String(e||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:a,error:{http_status:null,message:t}}}function ai(a,e){return{status:a.status,data:a.data?e(a.data):null,fetched_at:a.fetched_at,source:a.source,route:a.route,error:a.error}}function kp(a){return a.map(e=>{const t=e.availabilityPct,o=t===null?"ok":t<95?"err":t<99?"warn":"ok",n=t!==null?Math.max(0,Math.round((100-t)*10)/10):null;return{id:e.id,name:e.label,tone:o,statusLabel:ed(o),availabilityPct:t,ttftP50Ms:e.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${Ao(n,1)}`:null}})}async function wp(a,e,t,o,n,r){var i,l,d,s;const c=Ct(a,{mcpUrl:e.mcpUrl,getToken:()=>r,storage:e.storage,now:()=>t,userAgent:"BuzzDesktop/3.0"}),p=nr(),[m,u,f,x,v,g,_]=await Promise.all([c.getProfile().catch(B=>ct("mcp:user_get_profile",B)),c.getDashboard().catch(B=>ct("mcp:user_get_dashboard",B)),c.fetchDailyUsageCurve({start_date:n,end_date:o,timezone:p,todayDateKey:o}).catch(B=>ct("mcp:user_get_usage_stats",B)),c.listGroups().catch(B=>ct("mcp:user_list_groups",B)),c.listApiKeys({page:1,page_size:100}).catch(B=>ct("mcp:user_list_api_keys",B)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,timezone:p,maxPages:e.usageMaxPages??5,pageSize:100}).catch(B=>ct("mcp:user_list_usage",B)),_s(a,{now:()=>t}).catch(B=>ct("local:router-telemetry",B))]),T=Be((i=m.data)==null?void 0:i.balance),h=T!==null&&m.data?ai(m,B=>{var ne;return{balanceUsd:T,username:B.username??null,email:B.email??null,activeApiKeys:Be(((ne=u.data)==null?void 0:ne.active_api_keys)??B.active_api_keys)}}):m.status==="error"?{status:"error",data:null,fetched_at:m.fetched_at,source:m.source,route:m.route,error:m.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:m.fetched_at,source:m.source,route:"mcp:user_get_profile"},S=Qr((l=f.data)==null?void 0:l.trend,o),b=Yr(S,o,7),k=Zr(((d=h.data)==null?void 0:d.balanceUsd)??null,b.avgDailyCost,t),w=f.status==="error"&&S.length===0?{status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error}:{status:S.length===0&&f.status==="live"?"empty":f.status,data:{points:S,average7d:b,runway:k},fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error},C=S.find(B=>B.isPartialToday)??null,A=u.status==="error"&&!C?{status:"error",data:null,fetched_at:u.fetched_at,source:u.source,route:u.route,error:u.error}:(()=>{const B=u.data,ne=Be(B?.today_actual_cost)??Be(B?.today_cost)??(C?C.cost:null),P=Be(B?.today_tokens)??(C?C.tokens:null),J=Be(B?.today_requests)??(C?C.requests:null),Q=Be(B?.average_duration_ms);return{status:u.status==="error"?"stale":u.status,data:{costUsd:ne,tokens:P,requests:J,ttftMs:Q,costDelta:$a(ne,b.avgDailyCost,!0,t),tokensDelta:$a(P,b.avgDailyTokens,!0,t),requestsDelta:$a(J,b.avgDailyRequests,!0,t)},fetched_at:u.fetched_at??w.fetched_at,source:u.source,route:u.route,error:u.error}})(),N=sa(e.catalogSnapshot??fr()),$={},F=[];for(const B of N)typeof B.id=="number"&&B.name&&($[B.id]=B.name);for(const B of Array.isArray(x.data)?x.data:[])B&&typeof B.id=="number"&&B.name&&!$[B.id]&&($[B.id]=String(B.name)),B&&(B.name||B.platform)&&F.push({name:String(B.name||B.platform),description:String(B.description||""),platforms:[]});const G=Array.isArray((s=v.data)==null?void 0:s.items)?v.data.items:[],q=g.data,L=(q?.byGroup||[]).map(B=>({group_id:B.group_id??0,group_name:B.group_id&&$[B.group_id]||B.group_name,requests:B.requests,total_tokens:B.total_tokens,cost:B.cost,actual_cost:B.actual_cost})),M=q?.byModel||[],K={...ei({snapshotGroups:L,snapshotModels:M,apiKeys:G,availableChannels:F,catalogGroups:N}),sampleNotice:q?.notice??null},O=K.groups.length>0||K.models.length>0,Z=g.status==="error"&&!O?{status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error}:{status:O?g.status==="error"?"stale":g.status:"empty",data:K,fetched_at:g.fetched_at??x.fetched_at,source:g.source!=="none"?g.source:x.source,route:"mcp:user_list_usage",error:g.error},I=Array.isArray(_.data)?_.data:[],D=kp(I),Y={status:D.length>0?"live":"empty",data:D,fetched_at:_.fetched_at,source:D.length>0?"mcp":"none",route:"local:router-telemetry"};let se;if(g.status==="error"&&!q)se={status:"error",data:null,fetched_at:g.fetched_at,source:g.source,route:g.route,error:g.error};else{const B=q?.byAgent??so([]),ne=B.totals.attributed_requests>0;se={status:ne?g.status==="stale"?"stale":"live":"empty",data:{report:B,hasAttributedAgents:ne,sampleNotice:q?.notice??null},fetched_at:g.fetched_at,source:g.source,route:"mcp:user_list_usage",error:g.error}}const W={generatedAt:new Date(t).toISOString(),todayDateKey:o,balance:h,trend:w,today:A,money:Z,health:Y,agents:se};return Jr(e.storage,W),W}async function ad(a,e){var t,o,n,r,i,l,d,s,c,p,m,u,f,x;const v=e.nowMs??Date.now(),g=Zl(v),_=vp(g,-29),T=String(e.token||"").trim();if(!e.client&&St(T,e.preferMcp))return wp(a,e,v,g,_,T);const h=e.client??Rt(a,{getToken:()=>T,baseUrl:e.baseUrl,storage:e.storage,now:()=>new Date(v),userAgent:"BuzzDesktop/3.0"}),S=ti(a),b=e.channelMonitorFetcher??Wr,[k,w,C,A,N,$,F,G]=await Promise.all([h.getUserProfile().catch(ae=>ct("/user/profile",ae)),h.getWalletBalance().catch(ae=>ct("/wallet/balance",ae)),h.getDashboardStats().catch(ae=>ct("/usage/dashboard/stats",ae)),h.getDashboardSnapshotV2({start_date:_,end_date:g,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(ae=>ct("/usage/dashboard/snapshot-v2",ae)),h.listApiKeys({page:1,page_size:100}).catch(ae=>ct("/keys",ae)),h.listAvailableChannels().catch(ae=>ct("/groups/available",ae)),h.listUsage({start_date:_,end_date:g,page:1,page_size:200}).catch(ae=>ct("/usage",ae)),b(S,T,{range:"24h"},"platform_group_model").catch(ae=>({__error:ae}))]);let q=null;(A.status==="error"||!A.data||!Array.isArray(A.data.trend))&&(q=await h.getDashboardTrend({start_date:_,end_date:g,granularity:"day"}).catch(()=>null));const L=Array.isArray((t=N.data)==null?void 0:t.items)?N.data.items:[];let M=null;if((!((o=A.data)!=null&&o.groups)||A.data.groups.length===0)&&L.length>0){const ae=L.map(ee=>ee.id).filter(ee=>typeof ee=="number"&&ee>0).slice(0,100);if(ae.length>0){const ee=await h.getApiKeysUsage(ae).catch(()=>null);ee!=null&&ee.data&&(M=ee.data)}}let K;const O=Be((n=k.data)==null?void 0:n.balance),Z=Be((r=w.data)==null?void 0:r.balance_usd);O!==null&&k.data?K=ai(k,ae=>({balanceUsd:O,username:ae.username??null,email:ae.email??null,activeApiKeys:Be(ae.active_api_keys)})):Z!==null&&w.data?K=ai(w,()=>{var ae,ee,ce;return{balanceUsd:Z,username:((ae=k.data)==null?void 0:ae.username)??null,email:((ee=k.data)==null?void 0:ee.email)??null,activeApiKeys:Be((ce=k.data)==null?void 0:ce.active_api_keys)}}):k.status==="error"?K={status:"error",data:null,fetched_at:k.fetched_at,source:k.source,route:k.route,error:k.error}:w.status==="error"?K={status:"error",data:null,fetched_at:w.fetched_at,source:w.source,route:w.route,error:w.error}:K={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:k.fetched_at??w.fetched_at,source:k.source,route:"/user/profile"};const I=(i=A.data)!=null&&i.trend&&A.data.trend.length>0?A.data.trend:((l=q?.data)==null?void 0:l.trend)??null,D=(d=A.data)!=null&&d.trend&&A.data.trend.length>0?A:q??A;Array.isArray(I)&&I.length>0&&rr(e.storage,I,{},D.fetched_at||new Date(v).toISOString(),D.route);const Y=Qr(I,g),se=Yr(Y,g,7),W=Zr(((s=K.data)==null?void 0:s.balanceUsd)??null,se.avgDailyCost,v),B=D.status==="error"&&Y.length===0?{status:"error",data:null,fetched_at:D.fetched_at,source:D.source,route:D.route,error:D.error}:{status:Y.length===0&&D.status==="live"?"empty":D.status,data:{points:Y,average7d:se,runway:W},fetched_at:D.fetched_at,source:D.source,route:D.route,error:D.error},ne=Y.find(ae=>ae.isPartialToday)??null,P=C.status==="error"&&!ne?{status:"error",data:null,fetched_at:C.fetched_at,source:C.source,route:C.route,error:C.error}:(()=>{var ae,ee,ce,Se;const ke=C.data,Ie=Be(ke?.today_actual_cost)??Be(ke?.today_cost)??(ne?ne.cost:null),We=Be(ke?.today_tokens)??(ne?ne.tokens:null),Re=Be(ke?.today_requests)??(ne?ne.requests:null),j=(G&&!G.__error?Be((Se=(ce=(ee=(ae=G.snapshot)==null?void 0:ae.data)==null?void 0:ee.metrics)==null?void 0:ce.ttft)==null?void 0:Se.p50_ms):null)??Be(ke?.average_duration_ms);return{status:C.status==="error"?"stale":C.status,data:{costUsd:Ie,tokens:We,requests:Re,ttftMs:j,costDelta:$a(Ie,se.avgDailyCost,!0,v),tokensDelta:$a(We,se.avgDailyTokens,!0,v),requestsDelta:$a(Re,se.avgDailyRequests,!0,v)},fetched_at:C.fetched_at??B.fetched_at,source:C.source,route:C.route,error:C.error}})(),J=ei({snapshotGroups:(c=A.data)==null?void 0:c.groups,snapshotModels:(p=A.data)==null?void 0:p.models,apiKeys:L,apiKeysUsage:M,availableChannels:$.data??void 0}),Q=J.groups.length>0||J.models.length>0,le=A.status==="error"&&!Q?{status:"error",data:null,fetched_at:A.fetched_at,source:A.source,route:A.route,error:A.error}:{status:Q?A.status:"empty",data:J,fetched_at:A.fetched_at??N.fetched_at,source:A.source,route:A.route,error:A.error};let xe;if(G&&G.__error)xe=ct("/channel-monitor-v2/matrix",G.__error);else{const ae=G,ee=td(ae),ce=((m=ae.matrix)==null?void 0:m.status)!=="empty"?ae.matrix:ae.models,Se=((u=ae.matrix)==null?void 0:u.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";ee.length===0&&ce?.status==="error"?xe={status:"error",data:null,fetched_at:ce.fetched_at,source:"none",route:Se,error:{http_status:ce.http_status??null,message:ce.error||"Falha ao carregar sa\xFAde dos grupos"}}:xe={status:ee.length===0?"empty":ce?.status==="stale"?"stale":"live",data:ee,fetched_at:ce?.fetched_at??((f=ae.snapshot)==null?void 0:f.fetched_at)??null,source:ce?.status==="stale"?"cache":"channel-monitor-v2",route:Se,error:ce!=null&&ce.error?{http_status:ce.http_status??null,message:ce.error}:void 0}}let E;if(F.status==="error"&&!F.data)E={status:"error",data:null,fetched_at:F.fetched_at,source:F.source,route:F.route,error:F.error};else{const ae=Array.isArray((x=F.data)==null?void 0:x.items)?F.data.items:[],ee=so(ae),ce=ee.totals.attributed_requests>0;E={status:ce?F.status==="stale"?"stale":"live":"empty",data:{report:ee,hasAttributedAgents:ce},fetched_at:F.fetched_at,source:F.source,route:F.route,error:F.error}}const ie={generatedAt:new Date(v).toISOString(),todayDateKey:g,balance:K,trend:B,today:P,money:le,health:xe,agents:E};return Jr(e.storage,ie),ie}const Ht=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),od=`
[data-overview-tab] {
  --ov-ok: var(--green-11, ${Ht.dark.ok});
  --ov-warn: var(--amber-11, ${Ht.dark.warn});
  --ov-err: var(--red-11, ${Ht.dark.err});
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
    --ov-ok: var(--green-11, ${Ht.light.ok});
    --ov-warn: var(--amber-11, ${Ht.light.warn});
    --ov-err: var(--red-11, ${Ht.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${Ht.light.ok});
  --ov-warn: var(--amber-11, ${Ht.light.warn});
  --ov-err: var(--red-11, ${Ht.light.err});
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
`;function _p(a,e,t,o){const n=a.createElement,r=xo(t),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):on(t,o)}function nd(a,e){return e==="tokens"?a.tokens:e==="requests"?a.requests:a.cost}function rd(a,e){return e==="tokens"?vn(a):e==="requests"?Zt(a):Aa(a)}function Sp(a,e){var t;const o=(t=a?.trend.data)==null?void 0:t.average7d;return o?e==="tokens"?o.avgDailyTokens:e==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function id(a){const e=a.react,t=e.createElement,o=nn(a);function n(l){var d,s,c,p;const m=((d=l.block)==null?void 0:d.status)??"empty",u=((s=l.block)==null?void 0:s.source)==="cache"&&(m==="live"||m==="empty")?"stale":m,f=u==="live"?"ok":u==="stale"?"warn":u==="error"?"err":"neutral",x=u==="live"?"Ao vivo":u==="stale"?"Em cache":u==="error"?"Erro":"Sem leitura";return t("span",{className:"ov-meta-line","data-block-status":u,"data-block-source":((c=l.block)==null?void 0:c.source)??"none",title:l.sourceLabel},t("span",{className:"ov-meta-status"},t("span",{className:"ov-dot","data-tone":f,"aria-hidden":"true"}),t("span",null,x)),((p=l.block)==null?void 0:p.fetched_at)&&t("span",{className:"ov-num"},_p(e,o,l.block.fetched_at,l.nowMs)))}const r=Ur(e);function i(l){const d=e.useMemo(()=>l.points.length<=l.range?l.points:l.points.slice(-l.range),[l.points,l.range]).map(c=>({id:c.date,label:c.labelShort,value:nd(c,l.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:rd(nd(c,l.metric),l.metric),tooltipSub:`${vn(c.tokens)} tokens, ${Zt(c.requests)} requisi\xE7\xF5es`})),s=l.avgValue!==null&&Number.isFinite(l.avgValue)&&l.avgValue>0?`m\xE9dia 7d ${rd(l.avgValue,l.metric)}`:void 0;return t(r,{points:d,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:l.avgValue,avgLabel:s,ariaLabel:`Curva de ${l.metric} dos \xFAltimos ${l.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(l){var d,s,c,p,m,u,f,x;const[v,g]=e.useState(()=>l.initialSnapshot??null),[_,T]=e.useState(()=>l.initialLoading??(!l.initialSnapshot&&!!(l.token||l.loadToken))),[h,S]=e.useState("cost"),[b,k]=e.useState(30),[w,C]=e.useState("group"),A=l.nowMs??Date.now(),N=e.useCallback(async()=>{if(!(l.initialSnapshot&&!l.token&&!l.loadToken)){T(!0);try{let E=String(l.token||"").trim();!E&&typeof l.loadToken=="function"&&(E=String(await l.loadToken()||"").trim());const ie=await ad(a,{token:E,nowMs:l.nowMs,catalogSnapshot:l.catalogSnapshot});g(ie),typeof l.onRefresh=="function"&&l.onRefresh()}finally{T(!1)}}},[l.token,l.loadToken,l.initialSnapshot,l.nowMs,l.catalogSnapshot]);e.useEffect(()=>{if(l.initialSnapshot){g(l.initialSnapshot),T(!!l.initialLoading);return}!l.token&&!l.loadToken||N()},[l.initialSnapshot,l.initialLoading,l.token,N]);const $=_&&!v,F=v?.balance??null,G=v?.trend??null,q=Sp(v,h),L=((d=G?.data)==null?void 0:d.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",M=t("section",{className:"ov-card","data-overview-block":"autonomy"},$?t(e.Fragment,null,t("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),t("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),t("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),t("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):t(e.Fragment,null,t("div",{className:"ov-hero-top"},t("div",{className:"ov-hero-balance-wrap"},t("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),F?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"balance"},Ta("o saldo",F.error)):t("div",{className:"ov-hero-balance","data-overview-balance":"true"},Aa(((s=F?.data)==null?void 0:s.balanceUsd)??null)),t("p",{className:"ov-hero-sentence","data-overview-runway":"true"},L)),t("div",{className:"ov-controls-row"},t("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(E=>t("button",{key:E.id,type:"button",className:"ov-seg-btn","data-metric":E.id,"data-active":h===E.id?"true":"false",onClick:()=>S(E.id)},E.label))),t("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(E=>t("button",{key:E.id,type:"button",className:"ov-seg-btn","data-range":String(E.id),"data-active":b===E.id?"true":"false",onClick:()=>k(E.id)},E.label))),t("button",{type:"button",className:"ov-refresh-btn",disabled:_,onClick:()=>void N()},_?"Atualizando...":"Atualizar"))),G?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"trend"},Ta("a curva de gasto",G.error)):t(i,{points:((c=G?.data)==null?void 0:c.points)||[],metric:h,range:b,avgValue:q}),t("div",{className:"ov-hero-foot"},t(n,{block:G??F,sourceLabel:"NexusMind API",nowMs:A}),((m=(p=G?.data)==null?void 0:p.average7d)==null?void 0:m.hasHistory)&&t("span",{className:"ov-hint"},"M\xE9dia de 7 dias completos (exclui hoje parcial)"),(F?.status==="stale"||G?.status==="stale")&&t("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),K=v?.today??null,O=K?.data??null,Z=t("section",{className:"ov-today-wrap","data-overview-block":"today"},t("div",{className:"ov-today-head"},t("div",{style:{display:"flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap"}},t("h2",{className:"ov-section-title"},"Hoje"),t("span",{className:"ov-hint"},"Total real do servidor (hoje, parcial)")),t(n,{block:K,sourceLabel:"dashboard/stats",nowMs:A})),$?t("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(E=>t("span",{key:E,className:"ov-skel",style:{height:"54px"}}))):K?.status==="error"?t("div",{style:{padding:"14px 18px"}},t("div",{className:"ov-block-error","data-block-error":"today"},Ta("os dados de hoje",K.error))):t("div",{className:"ov-today"},t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),t("span",{className:"ov-today-val"},Aa(O?.costUsd??null)),O!=null&&O.costDelta.label?t("span",{className:"ov-today-delta","data-tone":O.costDelta.tone},O.costDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Tokens"),t("span",{className:"ov-today-val"},vn(O?.tokens??null)),O!=null&&O.tokensDelta.label?t("span",{className:"ov-today-delta","data-tone":O.tokensDelta.tone},O.tokensDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),t("span",{className:"ov-today-val"},Zt(O?.requests??null)),O!=null&&O.requestsDelta.label?t("span",{className:"ov-today-delta","data-tone":O.requestsDelta.tone},O.requestsDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),t("span",{className:"ov-today-val"},hn(O?.ttftMs??null)),t("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),I=v?.money??null,D=w==="group"?((u=I?.data)==null?void 0:u.groups)||[]:((f=I?.data)==null?void 0:f.models)||[],Y=D.reduce((E,ie)=>Math.max(E,ie.costUsd),0),se=t("section",{className:"ov-card","data-overview-block":"money"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),t("span",{className:"ov-hint"},(x=I?.data)!=null&&x.sampleNotice?`\xDAltimos 30 dias (${I.data.sampleNotice})`:"\xDAltimos 30 dias")),t("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(E=>t("button",{key:E.id,type:"button",className:"ov-seg-btn","data-money-mode":E.id,"data-active":w===E.id?"true":"false",onClick:()=>C(E.id)},E.label)))),$?t("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(E=>t("span",{key:E,className:"ov-skel",style:{height:"28px"}}))):I?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"money"},Ta("a distribui\xE7\xE3o de gasto",I.error)):D.length===0?t("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):t("div",{className:"ov-bars"},D.slice(0,8).map(E=>{const ie=Y>0&&E.costUsd>0?Math.max(3,Math.min(100,E.costUsd/Y*100)):0;return t("div",{key:E.id,className:"ov-bar-row","data-money-item":E.name},t("div",{className:"ov-bar-head"},t("span",{className:"ov-bar-name","data-unused":E.unused?"true":"false"},E.name),t("span",{className:"ov-bar-right"},!E.unused&&t("span",{className:"ov-bar-cost"},Aa(E.costUsd)),t("span",{className:"ov-bar-sub"},E.subtitle))),t("div",{className:"ov-bar-track"},t("div",{className:"ov-bar-fill",style:{width:`${ie.toFixed(1)}%`}})))}))),W=v?.health??null,B=W?.data||[],ne=t("section",{className:"ov-card","data-overview-block":"health"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),t("span",{className:"ov-hint"},"\xDAltimas 24 horas")),t(n,{block:W,sourceLabel:"channel-monitor-v2",nowMs:A})),$?t("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(E=>t("span",{key:E,className:"ov-skel",style:{height:"30px"}}))):W?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"health"},Ta("a sa\xFAde dos grupos",W.error)):B.length===0?t("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):t("div",{className:"ov-health-list"},B.map(E=>t("div",{key:E.id,className:"ov-health-row","data-health-group":E.name},t("div",{className:"ov-health-main"},t("span",{className:"ov-health-name-wrap"},t("span",{className:"ov-dot","data-tone":E.tone,"aria-hidden":"true"}),t("span",{className:"ov-health-name"},E.name)),t("span",{className:"ov-health-metrics"},t("span",null,Ao(E.availabilityPct,1)),t("span",{style:{color:"var(--ov-fg-ter)"}},hn(E.ttftP50Ms)))),E.cause&&t("div",{className:"ov-health-cause","data-tone":E.tone},E.cause))))),P=v?.agents??null,J=P?.data??null,Q=(J?.report.agents||[]).filter(E=>E.agent!==na),le=Q.reduce((E,ie)=>Math.max(E,ie.actual_cost),0),xe=t("section",{className:"ov-card","data-overview-block":"agents"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Gasto por agente"),t("span",{className:"ov-hint"},J!=null&&J.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${J.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),t(n,{block:P,sourceLabel:"usage",nowMs:A})),$?t("span",{className:"ov-skel",style:{height:"72px"}}):P?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"agents"},Ta("o gasto por agente",P.error)):!(J!=null&&J.hasAttributedAgents)||Q.length===0?t("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},t("p",null,t("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),t("div",{className:"ov-empty-agents-cta"},t("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),t("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):t("div",{className:"ov-bars"},Q.map(E=>{const ie=le>0&&E.actual_cost>0?Math.max(3,Math.min(100,E.actual_cost/le*100)):0;return t("div",{key:E.agent,className:"ov-bar-row","data-agent-row":E.agent},t("div",{className:"ov-bar-head"},t("span",{className:"ov-bar-name"},E.agent),t("span",{className:"ov-bar-right"},t("span",{className:"ov-bar-cost"},Aa(E.actual_cost)),t("span",{className:"ov-bar-sub"},`${Zt(E.requests)} ${E.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),t("div",{className:"ov-bar-track"},t("div",{className:"ov-bar-fill",style:{width:`${ie.toFixed(1)}%`}})))})));return t("div",{className:"ov-root","data-overview-tab":"true"},t("style",{"data-overview-tab-css":"true"},od),M,Z,t("div",{className:"ov-grid2"},se,ne),xe)}}const sd="nexusmind.models.filters.v1",ld=5*60*1e3,yn=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:qr}),Cp=new Set(["active","disabled","all"]),Np=new Set(["all","auto","vip","blocked"]),Mp=new Set(["all","approved","rejected","unmeasured"]),Ap=new Set(["all","free","up_to_1","up_to_5","above_5"]),Tp=new Set(["most_used_30d","name","cost","latency","score"]),$p=new Set([25,50,100]);function dd(a,e={...yn,providers:[]}){const t=Array.isArray(a.providers)?Array.from(new Set(a.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in Kt))):[...e.providers],o=Cp.has(a.state)?a.state:e.state,n=Np.has(a.designation)?a.designation:e.designation,r=Mp.has(a.quality)?a.quality:e.quality,i=Ap.has(a.cost)?a.cost:e.cost,l=Tp.has(a.sort)?a.sort:e.sort,d=Number(a.pageSize),s=$p.has(d)?d:e.pageSize;return{search:typeof a.search=="string"?a.search:e.search,providers:t,group:typeof a.group=="string"&&a.group.trim()?a.group.trim():e.group,state:o,designation:n,quality:r,cost:i,sort:l,pageSize:s}}function ud(a){return a.search.trim()!==""||a.providers.length>0||a.group!=="all"||a.state!=="active"||a.designation!=="all"||a.quality!=="all"||a.cost!=="all"||a.sort!=="most_used_30d"}function oi(a){let e=0;return a.group!=="all"&&(e+=1),a.state!=="active"&&(e+=1),a.designation!=="all"&&(e+=1),a.quality!=="all"&&(e+=1),a.cost!=="all"&&(e+=1),e}const bn=new Map;function cd(a){const e=a.trim();return e?`${e.slice(0,12)}:${e.length}`:""}function ni(a,e=Date.now()){const t=cd(a);if(!t)return null;const o=bn.get(t);return o?e-o.fetchedAt>ld?(bn.delete(t),null):o:null}function pd(a,e,t=Date.now()){const o=cd(a);o&&bn.set(o,{...e,fetchedAt:t})}function Ip(){bn.clear()}const ri=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados",destructive:!0,confirmTitle:"Desativar modelos filtrados?",confirmDescription:"Os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo e removidos na pr\xF3xima sincroniza\xE7\xE3o."},{id:"disable_free",label:"Desativar modelos :free",destructive:!0,confirmTitle:"Desativar modelos :free?",confirmDescription:"Todos os modelos gratuitos (:free) do cat\xE1logo ser\xE3o desativados para evitar limites de taxa."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Desativar com erro",destructive:!0,confirmTitle:"Desativar modelos com falha no teste?",confirmDescription:"Modelos que falharam nos testes recentes ser\xE3o desativados do cat\xE1logo local."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),md=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function gd(a){const e=Number.isFinite(a)?Math.max(0,Math.floor(a)):0;return e===0?"Ainda n\xE3o usado":e===1?"Usado por 1 agente":`Usado por ${e} agentes`}function fd(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":Or(a)}function vd(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a===0?"Gr\xE1tis":`${Or(a)}/M`}function hd(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":a<1e3?`${Math.round(a)} ms`:`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function yd(a,e){const t=Math.max(0,Math.floor(a));return e?{text:t===1?"1 modelo desativado exibido ao final da lista.":`${t} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:t===1?"1 modelo desativado est\xE1 oculto.":`${t} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function xn(a){var e,t;const o={};try{const n=((t=(e=a?.agents)==null?void 0:e.snapshot)==null?void 0:t.call(e))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const l of i){const d=String(l?.key||"");if(!d||r.has(d))continue;r.add(d);const s=l!=null&&l.config&&typeof l.config=="object"?l.config:{},c=String(s?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function bd(a,e,t,o){var n;const r=String(a?.id||"").trim().toLowerCase();if(r.includes(":free")||r.endsWith("-free")||r.endsWith("/free"))return 0;if(t){const l=kr(a.id,o||a.primaryGroup,t);if(l)return l.source==="none"||l.input_per_mtok===null?null:l.output_per_mtok!==null?l.input_per_mtok*.7+l.output_per_mtok*.3:l.input_per_mtok}const i=[a.costPerMillion,a.price_per_m,(n=a.pricing)==null?void 0:n.per_million];for(const l of i){const d=typeof l=="string"?Number(l):l;if(typeof d=="number"&&Number.isFinite(d)&&d>=0)return d}if(a.pricing&&(a.pricing.prompt!==void 0||a.pricing.completion!==void 0)){const l=Number(a.pricing.prompt??0),d=Number(a.pricing.completion??0);if(Number.isFinite(l)&&Number.isFinite(d)&&l>=0&&d>=0){if(l===0&&d===0)return 0;const s=d>0?l*.7+d*.3:l;return s<.01?s*1e6:s}}if(e&&typeof e=="object"){const l=Number(e.costPerMillion??e.cost_per_m);if(Number.isFinite(l)&&l>=0)return l;const d=Number(e.actual_cost??e.cost),s=Number(e.total_tokens??e.tokens);if(Number.isFinite(d)&&Number.isFinite(s)&&s>0&&d>=0)return d/s*1e6}return null}function xd(a){return a===null||!Number.isFinite(a)?"unknown":a<=0?"free":a<=1?"up_to_1":a<=5?"up_to_5":"above_5"}function kd(a,e){const t=typeof a?.score=="number"&&Number.isFinite(a.score)?a.score:typeof e?.qualityScore=="number"&&Number.isFinite(e.qualityScore)?e.qualityScore:null;return a?.status==="approved"||e?.toolCallOk===!0?{bucket:"approved",score:t}:a?.status==="rejected"||e?.toolCallOk===!1||e&&e.online===!1?{bucket:"rejected",score:t}:{bucket:"unmeasured",score:t}}function wd(a){var e,t,o,n,r,i,l,d,s;if(a.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((e=a.testRes)==null?void 0:e.status)==="testing"||((t=a.qualRes)==null?void 0:t.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=a.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=a.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=a.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),p=typeof((i=a.monitor)==null?void 0:i.errorRate)=="number"?a.monitor.errorRate:0,m=(l=a.quarantine)!=null&&l.expiresAt?Date.parse(a.quarantine.expiresAt):NaN,u=!!(a.quarantine&&(!Number.isFinite(m)||m>Date.now())),f=!!(a.qualityBench&&(!a.qualityBench.online||a.qualityBench.toolCallOk===!1));return u||c==="degraded"||c==="warning"||c==="critical"||p>=.05||f?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:u?((d=a.quarantine)==null?void 0:d.reason)||"Modelo em quarentena tempor\xE1ria":p>=.05?`Taxa de erro de ${Math.round(p*100)}% nas \xFAltimas 24 h`:f?((s=a.qualityBench)==null?void 0:s.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function kn(a,e){const t=e[a],o=String(t?.groupName||t?.platformLabel||a.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||t?.platformLabel||o||"Geral"}function _d(a,e,t){switch(t){case"name":return a.id.localeCompare(e.id);case"cost":{const o=a.costPerMillionUsd===null?Number.POSITIVE_INFINITY:a.costPerMillionUsd,n=e.costPerMillionUsd===null?Number.POSITIVE_INFINITY:e.costPerMillionUsd;return o!==n?o-n:a.id.localeCompare(e.id)}case"latency":{const o=a.latencyP50Ms===null?Number.POSITIVE_INFINITY:a.latencyP50Ms,n=e.latencyP50Ms===null?Number.POSITIVE_INFINITY:e.latencyP50Ms;return o!==n?o-n:a.id.localeCompare(e.id)}case"score":{const o=a.qualityScore===null?Number.NEGATIVE_INFINITY:a.qualityScore,n=e.qualityScore===null?Number.NEGATIVE_INFINITY:e.qualityScore;return n!==o?n-o:a.id.localeCompare(e.id)}case"most_used_30d":default:{const o=a.spend30dUsd??0,n=e.spend30dUsd??0;return n!==o?n-o:e.agentCount!==a.agentCount?e.agentCount-a.agentCount:a.id.localeCompare(e.id)}}}function Sd(a){const e=new Set(a.disabledModels||[]),t=a.spendByModel||{},o=a.monitorByModel||{},n=a.agentCountsByModel||{},r=a.usageByModelCache||{},i=a.modelTests||{},l=a.modelQualifications||{},d=a.qualityBench||{},s=a.quarantines||{},c=String(a.searchQuery||"").trim().toLowerCase(),p=Array.isArray(a.selectedProviders)?a.selectedProviders:[],m=new Set(p),u=a.stateFilter??(a.showDisabled?"all":"active"),f=a.designationFilter??"all",x=a.qualityFilter??"all",v=a.costFilter??"all",g=a.sortBy??"most_used_30d",_=a.catalogSnapshot?sa(a.catalogSnapshot):[],T=_.length>0,h=T?bo(_):a.activeGroups,S=T?Object.fromEntries(h.map(I=>[I.id,I])):a.activeGroupsMap;let b=a.models||[];if(T&&a.catalogSnapshot){const I=new Map;for(const D of _)for(const Y of yo(D.provider_id,a.catalogSnapshot)){const se=I.get(Y.id);if(se){const W=Array.isArray(se.groups)?[...se.groups]:[];W.includes(D.provider_id)||W.push(D.provider_id),se.groups=W}else I.set(Y.id,{id:Y.id,name:Y.name,primaryGroup:D.provider_id,groups:[D.provider_id]})}b=Array.from(I.values())}const k=[],w={};for(const I of b){const D=String(I?.id||"").trim();if(!D)continue;const Y=T&&Array.isArray(I.groups)&&I.groups.length>0?I.groups:a.getModelGroups(I,S),se=e.has(D),W=(a.selectedGroup!=="all"&&Y.includes(a.selectedGroup)?a.selectedGroup:null)||(I.primaryGroup&&S[I.primaryGroup]?I.primaryGroup:null)||Y[0]||"nexusmind_openai",B=kn(W,S),ne=S[W],P=Ca({model:D,platform:ne?.platformKey,groupId:W,groupLabel:B});w[P]=(w[P]??0)+1;const J=Number(n[D]??0),Q=r[D],le=typeof t[D]=="number"?t[D]:typeof Q?.actual_cost=="number"?Q.actual_cost:typeof Q?.cost=="number"?Q.cost:null,xe=typeof le=="number"&&Number.isFinite(le)&&le>0?le:null,E=bd(I,Q,a.catalogSnapshot,W),ie=xd(E),ae=i[D],ee=l[D],ce=o[D],Se=d[D],ke=typeof ce?.p50Ms=="number"&&ce.p50Ms>0?ce.p50Ms:typeof ae?.latency=="number"&&ae.latency>0?ae.latency:typeof Se?.latencyMs=="number"&&Se.latencyMs>0?Se.latencyMs:typeof Q?.avgLatencyMs=="number"&&Q.avgLatencyMs>0?Q.avgLatencyMs:null,Ie=kd(ee,Se),We=wd({isDisabled:se,testRes:ae,qualRes:ee,monitor:ce,qualityBench:Se,quarantine:s[D]}),Re=a.vipPolicy?Ia(D,W,a.vipPolicy,a.disabledModels):se?"blocked":"auto";k.push({id:D,item:I,brand:P,isDisabled:se,groupId:W,groups:Y,groupLabel:B,agentCount:J,usageSubtext:gd(J),spend30dUsd:xe,costPerMillionUsd:E,costBucket:ie,latencyP50Ms:ke,qualityBucket:Ie.bucket,qualityScore:Ie.score,status:We,accessMode:Re,testRes:ae,qualRes:ee})}const C=I=>!c||I.id.toLowerCase().includes(c)||I.groupLabel.toLowerCase().includes(c)||(Kt[I.brand]||"").toLowerCase().includes(c),A=I=>m.size===0||m.has(I.brand),N=I=>a.selectedGroup==="all"||I.groups.includes(a.selectedGroup),$=I=>u==="all"||(u==="active"?!I.isDisabled:I.isDisabled),F=I=>f==="all"||I.accessMode===f,G=I=>x==="all"||I.qualityBucket===x,q=I=>v==="all"||I.costBucket===v,L={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const I of h)L.groups[I.id]=0;const M=[],K=[];for(const I of k){const D=C(I),Y=A(I),se=N(I),W=$(I),B=F(I),ne=G(I),P=q(I);if(D&&se&&W&&B&&ne&&P&&(L.providers[I.brand]=(L.providers[I.brand]??0)+1),D&&Y&&W&&B&&ne&&P){L.groups.all+=1;for(const J of I.groups)L.groups[J]=(L.groups[J]??0)+1}D&&Y&&se&&B&&ne&&P&&(L.state.all+=1,I.isDisabled?L.state.disabled+=1:L.state.active+=1),D&&Y&&se&&W&&ne&&P&&(L.designation.all+=1,L.designation[I.accessMode]+=1),D&&Y&&se&&W&&B&&P&&(L.quality.all+=1,L.quality[I.qualityBucket]+=1),D&&Y&&se&&W&&B&&ne&&(L.cost.all+=1,I.costBucket!=="unknown"&&(L.cost[I.costBucket]+=1)),D&&Y&&se&&B&&ne&&P&&(I.isDisabled?K.push(I):M.push(I))}M.sort((I,D)=>_d(I,D,g)),K.sort((I,D)=>g==="most_used_30d"?I.id.localeCompare(D.id):_d(I,D,g));let O;u==="disabled"?O=[...K]:u==="all"?O=[...M,...K]:O=[...M];const Z=Object.keys(w).sort((I,D)=>{const Y=L.providers[I]??0,se=L.providers[D]??0;if(se!==Y)return se-Y;const W=w[I]??0,B=w[D]??0;return B!==W?B-W:(Kt[I]||I).localeCompare(Kt[D]||D)});return{visibleRows:O,activeRows:M,disabledRows:K,activeCount:M.length,disabledCount:K.length,totalInScope:M.length+K.length,totalCatalogCount:k.length,groupCounts:L.groups,facetCounts:L,availableProviders:Z}}function zp(a=new Date){const e=new Date(a.getTime()),t=new Date(a.getTime());t.setDate(t.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(t),end_date:o(e)}}const Cd=`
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
`+Il+an;function Fp(a,e){if(a.confirmAction!==e.confirmAction||a.hostUI!==e.hostUI||a.hostIcons!==e.hostIcons)return!1;const t=a.row,o=e.row;return t.id===o.id&&t.brand===o.brand&&t.isDisabled===o.isDisabled&&t.groupLabel===o.groupLabel&&t.agentCount===o.agentCount&&t.spend30dUsd===o.spend30dUsd&&t.costPerMillionUsd===o.costPerMillionUsd&&t.latencyP50Ms===o.latencyP50Ms&&t.status.state===o.status.state&&t.status.label===o.status.label&&t.status.tone===o.status.tone&&t.status.detail===o.status.detail&&t.accessMode===o.accessMode&&t.testRes===o.testRes&&t.qualRes===o.qualRes}function Nd(a){const e=a.react,t=e.createElement;function o(i){var l,d,s,c,p,m,u,f,x,v;const{row:g,confirmAction:_,hostIcons:T,hostUI:h}=i,S=fd(g.spend30dUsd),b=hd(g.latencyP50Ms),k=g.status.tone==="ok"?"ok":g.status.tone==="warn"?"warn":g.status.tone==="danger"?"danger":void 0;return t("div",{key:g.id,className:`nm-models-row nm-num${g.isDisabled?" is-disabled":""}`,"data-model-row":g.id,"data-model-disabled":g.isDisabled?"true":"false","data-model-state":g.status.state,"data-model-brand":g.brand,"data-model-price":vd(g.costPerMillionUsd)},t("div",{className:"nm-models-name-wrap"},tt(e,{brand:g.brand,model:g.id,platform:g.groupLabel,hostIcons:T,size:18}),t("div",{className:"nm-models-name-col"},t("div",{className:"nm-models-name-line"},t("span",{className:"nm-models-name",title:g.id},g.id),g.accessMode==="vip"&&!g.isDisabled&&t("span",{className:"nm-pill","data-tone":"warn"},"VIP")),t("span",{className:"nm-models-sub"},g.usageSubtext))),t("span",{className:"nm-models-col-group nm-models-cell-muted",title:g.groupLabel},g.groupLabel),t("span",{className:"nm-models-col-spend"},S),t("span",{className:"nm-models-col-latency nm-models-cell-muted"},b),t("span",{className:"nm-models-col-status nm-models-status",title:g.status.detail||g.status.label},t("i",{className:"nm-led","data-tone":k,"aria-hidden":"true"}),t("span",null,g.status.label)),t("div",{className:"nm-models-row-actions"},_?t("div",{className:"nm-models-row-confirm","data-row-confirm":g.id},t("span",null,_==="block"?"Bloquear?":"Desativar?"),t("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),t("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":_,onClick:()=>i.onAcceptConfirm(g.id,_)},"Confirmar")):t(e.Fragment,null,nt(e,{kind:"test","aria-label":((l=g.testRes)==null?void 0:l.status)==="testing"?"Testando modelo":"Testar modelo",title:((d=g.testRes)==null?void 0:d.status)==="ok"&&typeof g.testRes.latency=="number"?`Testado (${g.testRes.latency} ms)`:((s=g.testRes)==null?void 0:s.status)==="error"?g.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=g.testRes)==null?void 0:c.status)==="ok",busy:((p=g.testRes)==null?void 0:p.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"test","data-model-id":g.id},onClick:()=>i.onTest(g.id)}),nt(e,{kind:"qualify","aria-label":((m=g.qualRes)==null?void 0:m.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((u=g.qualRes)==null?void 0:u.status)==="approved"?`Qualificado (${g.qualRes.score??100} pts)`:((f=g.qualRes)==null?void 0:f.status)==="rejected"?g.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((x=g.qualRes)==null?void 0:x.status)==="approved",busy:((v=g.qualRes)==null?void 0:v.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"qualify","data-model-id":g.id},onClick:()=>i.onQualify(g.id)}),Cr(e,`Modo de acesso de ${g.id}`,[nt(e,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:g.accessMode==="auto",hostUI:h,dataAttrs:{"data-row-mode":"auto","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"auto")}),nt(e,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:g.accessMode==="vip",hostUI:h,dataAttrs:{"data-row-mode":"vip","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"vip")}),nt(e,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:g.accessMode==="blocked",destructive:!0,hostUI:h,dataAttrs:{"data-row-mode":"blocked","data-model-id":g.id},onClick:()=>{g.accessMode!=="blocked"&&i.onRequestConfirm(g.id,"block")}})]),nt(e,{kind:"power","aria-label":g.isDisabled?"Ativar modelo":"Desativar modelo",title:g.isDisabled?"Ativar modelo":"Desativar modelo",active:!g.isDisabled,destructive:!g.isDisabled,hostUI:h,dataAttrs:{"data-row-action":"toggle","data-model-id":g.id},onClick:()=>{g.isDisabled?i.onToggleEnable(g.id):i.onRequestConfirm(g.id,"toggle")}}))),t("div",{className:"nm-models-mobile-meta"},t("span",null,g.groupLabel),t("span",null,S),t("span",null,b),t("span",{className:"nm-models-status"},t("i",{className:"nm-led","data-tone":k,"aria-hidden":"true"}),t("span",null,g.status.label))))}const n=typeof e.memo=="function",r=n?e.memo(o,Fp):o;return function(i){const l=i.storageKey||sd,d=i.persistFilters!==!1,[s,c]=e.useState(()=>{const j={...yn,providers:[],state:i.initialShowDisabled?"all":"active"},we=d?Tl(l,j,dd):j;return typeof i.initialShowDisabled=="boolean"&&(we.state=i.initialShowDisabled?"all":"active"),we}),[p,m]=e.useState(s.search),[u,f]=e.useState(1),[x,v]=e.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:oi(s)>0),[g,_]=e.useState(!!i.initialBulkMenuOpen),[T,h]=e.useState(null),[S,b]=e.useState(i.initialPendingConfirmAction??null),k=e.useMemo(()=>qa(a),[]);e.useEffect(()=>{if(p===s.search)return;const j=setTimeout(()=>{c(we=>we.search===p?we:{...we,search:p}),f(1)},Cl);return()=>clearTimeout(j)},[p,s.search]),e.useEffect(()=>{d&&$l(l,s)},[d,l,s]);const w=!i.initialSpendByModel&&i.token?ni(i.token):null,[C,A]=e.useState(()=>i.initialSpendByModel||w?.spendByModel||{}),[N,$]=e.useState(()=>i.initialMonitorByModel||w?.monitorByModel||{}),[F,G]=e.useState(()=>w?.telemetryNote??null),[q,L]=e.useState(()=>i.initialAgentCountsByModel||xn(a));e.useEffect(()=>{if(i.initialAgentCountsByModel)return;L(xn(a));const j=a?.agents;if(typeof j?.subscribe=="function")try{const we=j.subscribe(()=>{L(xn(a))});return()=>{typeof we=="function"&&we()}}catch{}},[i.initialAgentCountsByModel]),e.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let j=!1;return(async()=>{var we,Ee,Xe,Fe,z,ge;let fe=String(i.token||"").trim();if(!fe&&typeof i.loadToken=="function")try{fe=String(await i.loadToken()||"").trim()}catch{}if(!fe||j)return;const ve=ni(fe);if(ve){A(ve.spendByModel),$(ve.monitorByModel),G(ve.telemetryNote);return}const{start_date:je,end_date:he}=zp();let ze={},He={},Ge=null;if(St(fe)){const V=Ct(a,{getToken:()=>fe}),[U,ue]=await Promise.all([V.fetchPaginatedUsageLogs({start_date:je,end_date:he,pageSize:100,maxPages:5}).catch(()=>null),oo(a).catch(()=>null)]);if(j)return;if(U!=null&&U.data&&Array.isArray(U.data.byModel)){for(const de of U.data.byModel){if(!(de!=null&&de.model))continue;const Te=typeof de.actual_cost=="number"?de.actual_cost:de.cost;typeof Te=="number"&&Number.isFinite(Te)&&(ze[de.model]=Te)}U.data.notice?Ge=`Gasto de 30 dias (${U.data.notice})`:U.status==="stale"&&(Ge="Gasto de 30 dias em cache local")}const Ce=ue?.by_model;if(Ce&&typeof Ce=="object")for(const[de,Te]of Object.entries(Ce)){const Ue=typeof Te?.p50_latency_ms=="number"?Te.p50_latency_ms:null,qe=typeof Te?.total=="number"?Te.total:0,Ke=typeof Te?.ok=="number"?Te.ok:qe,it=qe>0?Math.max(0,(qe-Ke)/qe):null;He[de]={p50Ms:Ue,health:it!==null&&it>=.05?"degraded":"healthy",errorRate:it}}}else{const V=Rt(a,{getToken:()=>fe}),U=ti(a),[ue,Ce]=await Promise.all([V.getDashboardModels({start_date:je,end_date:he}).catch(()=>null),Kr(U,fe,{range:"24h"}).catch(()=>null)]);if(j)return;if(ue!=null&&ue.data&&Array.isArray(ue.data.models)){for(const de of ue.data.models){if(!(de!=null&&de.model))continue;const Te=typeof de.actual_cost=="number"?de.actual_cost:de.cost;typeof Te=="number"&&Number.isFinite(Te)&&(ze[de.model]=Te)}ue.status==="stale"&&(Ge="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(Ce!=null&&Ce.data&&Array.isArray(Ce.data.items))for(const de of Ce.data.items){const Te=String(de?.model||"").trim();if(!Te)continue;const Ue=typeof((Ee=(we=de?.metrics)==null?void 0:we.ttft)==null?void 0:Ee.p50_ms)=="number"?de.metrics.ttft.p50_ms:typeof((Fe=(Xe=de?.metrics)==null?void 0:Xe.duration)==null?void 0:Fe.p50_ms)=="number"?de.metrics.duration.p50_ms:null;He[Te]={p50Ms:Ue,health:((z=de?.health)==null?void 0:z.overall)??null,errorRate:typeof((ge=de?.metrics)==null?void 0:ge.error_rate)=="number"?de.metrics.error_rate:null}}}pd(fe,{spendByModel:ze,monitorByModel:He,telemetryNote:Ge}),A(ze),$(He),G(Ge)})(),()=>{j=!0}},[i.token]);const[M,K]=e.useState({}),O=e.useMemo(()=>i.catalogSnapshot?sa(i.catalogSnapshot):[],[i.catalogSnapshot]),Z=e.useMemo(()=>O.filter(j=>j.needs_key_paste),[O]),I=e.useMemo(()=>O.filter(j=>!j.has_key),[O]),D=e.useMemo(()=>new Set(Z.map(j=>j.provider_id)),[Z]),Y=e.useMemo(()=>O.length>0?bo(O):i.activeGroups,[O,i.activeGroups]),se=e.useMemo(()=>{if(O.length===0)return i.activeGroupsMap;const j={};for(const we of Y)j[we.id]=we;return j},[O.length,Y,i.activeGroupsMap]),W=e.useMemo(()=>Sd({models:i.models,disabledModels:i.disabledModels,activeGroups:Y,activeGroupsMap:se,getModelGroups:i.getModelGroups,selectedGroup:s.group,searchQuery:s.search,showDisabled:s.state==="all",selectedProviders:s.providers,stateFilter:s.state,designationFilter:s.designation,qualityFilter:s.quality,costFilter:s.cost,sortBy:s.sort,spendByModel:C,monitorByModel:N,agentCountsByModel:q,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy,catalogSnapshot:i.catalogSnapshot}),[i.models,i.disabledModels,Y,se,i.getModelGroups,s,C,N,q,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy,i.catalogSnapshot]),B=e.useMemo(()=>Ml(W.visibleRows.length,u,s.pageSize),[W.visibleRows.length,u,s.pageSize]),ne=e.useMemo(()=>W.visibleRows.slice(B.startIndex,B.endIndex),[W.visibleRows,B.startIndex,B.endIndex]),P=e.useRef(i);P.current=i;const J=e.useMemo(()=>({onTest:j=>void P.current.onTestSingleModel(j),onQualify:j=>void P.current.onQualifySingleModel(j),onSetAccessMode:(j,we)=>{h(null),P.current.onSetModelAccessMode(j,we)},onRequestConfirm:(j,we)=>{_(!1),h({modelId:j,action:we})},onCancelConfirm:()=>h(null),onAcceptConfirm:(j,we)=>{h(null),we==="block"?P.current.onSetModelAccessMode(j,"blocked"):P.current.onToggleModel(j)},onToggleEnable:j=>{_(!1),P.current.onToggleModel(j)}}),[]),Q=(j,we)=>{c(Ee=>({...Ee,[j]:we})),f(1)},le=j=>{const we=j;c(Ee=>{const Xe=Ee.providers.includes(we)?Ee.providers.filter(Fe=>Fe!==we):[...Ee.providers,we];return{...Ee,providers:Xe}}),f(1)},xe=()=>{m(""),c(j=>({...yn,providers:[],pageSize:j.pageSize})),f(1)},E=j=>{const we=[...W.activeRows,...W.disabledRows].map(Xe=>Xe.id),Ee=W.activeRows.map(Xe=>Xe.id);switch(_(!1),b(null),j){case"enable_filtered":i.onEnableFilteredBulk(we);break;case"disable_filtered":i.onDisableFilteredBulk(Ee.length>0?Ee:we);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(Ee);break;case"qualify_visible":i.onBatchQualifyVisible(Ee);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},ie=j=>{if(_(!1),j.destructive){b(j.id);return}E(j.id)},ae=W.availableProviders.map(j=>({value:j,label:Kt[j]||j,brand:j,count:W.facetCounts.providers[j]??0})),ee=[{value:"all",label:"Todos",count:W.facetCounts.groups.all??0},...Y.map(j=>{const we=D.has(j.id);return{value:j.id,label:kn(j.id,se),brand:Ca({platform:j.platformKey,groupId:j.id,groupLabel:j.groupName}),count:W.facetCounts.groups[j.id]??0,disabled:!j.enabled&&!we,title:!j.enabled&&j.disabledReason?j.disabledReason:kn(j.id,se)}})],ce=[{id:"state",label:"Estado",value:s.state,defaultValue:"active",onChange:j=>Q("state",j),options:[{value:"active",label:"Ativos",count:W.facetCounts.state.active},{value:"disabled",label:"Desativados",count:W.facetCounts.state.disabled},{value:"all",label:"Todos",count:W.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:s.designation,defaultValue:"all",onChange:j=>Q("designation",j),options:[{value:"all",label:"Todas",count:W.facetCounts.designation.all},{value:"auto",label:"Auto",count:W.facetCounts.designation.auto},{value:"vip",label:"VIP",count:W.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:W.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:s.quality,defaultValue:"all",onChange:j=>Q("quality",j),options:[{value:"all",label:"Todas",count:W.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:W.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:W.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:W.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:s.cost,defaultValue:"all",onChange:j=>Q("cost",j),options:[{value:"all",label:"Todos",count:W.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:W.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:W.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:W.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:W.facetCounts.cost.above_5}]}],Se=p.trim()!==""||ud(s),ke=t(e.Fragment,null,i.isOfflineGroups&&t("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),t("div",{className:"nm-models-actions-anchor"},t("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":g?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{h(null),_(j=>!j)}},"A\xE7\xF5es \u25BE"),g&&t("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},ri.map((j,we)=>t(e.Fragment,{key:j.id},we===3||we===6?t("div",{className:"nm-models-menu-sep"}):null,t("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":j.id,"data-destructive":j.destructive?"true":void 0,onClick:()=>ie(j)},j.label)))))),Ie=S&&ri.find(j=>j.id===S)||null,We=W.disabledCount>0&&s.state!=="disabled",Re=yd(W.disabledCount,s.state==="all");return t("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},t("style",{"data-models-tab-css":"true"},Cd),zl(e,{dataFilterBarId:"models",searchValue:p,onSearchChange:j=>m(j),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:ae,selectedProviders:s.providers,onToggleProvider:le,groupTabs:ee,selectedGroup:s.group,onSelectGroup:j=>Q("group",j),facets:ce,filtersOpen:x,onToggleFiltersOpen:()=>v(j=>!j),activeFacetCount:oi(s),sortValue:s.sort,sortOptions:md,onSortChange:j=>Q("sort",j),matchedCount:W.visibleRows.length,totalCount:W.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:Se,onClearFilters:xe,trailingActions:ke,hostIcons:k}),i.isConnected&&I.length>0&&t("div",{className:"nm-keyless-groups-list","data-keyless-groups-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...I.map(j=>{const we=i.creatingKeyGroup===j.provider_id;return t("div",{key:`keyless-${j.provider_id}`,className:"nm-status-banner","data-tone":"info","data-keyless-group":j.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},t("strong",{style:{fontSize:"13px"}},j.name),t("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},"Este grupo ainda n\xE3o tem uma chave ativa na sua conta.")),t("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":j.provider_id,disabled:we,onClick:()=>{i.onCreateGroupKey&&i.onCreateGroupKey(j)}},we?"Criando chave...":`Criar chave para ${j.name}`))})),!i.isConnected&&Z.length>0&&t("div",{className:"nm-missing-secrets-list","data-missing-secrets-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...Z.map(j=>{const we=M[j.provider_id]||"",Ee=i.savingLocalSecretGroup===j.provider_id;return t("div",{key:j.provider_id,className:"nm-status-banner","data-tone":"warn","data-missing-secret-group":j.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--nm-border, currentColor)",background:"var(--nm-surface, transparent)"}},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},t("strong",{style:{fontSize:"13px"}},j.name),t("span",{style:{fontSize:"12px",opacity:.9}},`${j.warning||Da} \xB7 ${j.models.length} modelos no cat\xE1logo`)),t("details",{"data-manual-key-fallback":j.provider_id},t("summary",{style:{cursor:"pointer",fontSize:"12.5px",fontWeight:500,color:"var(--nm-fg)",userSelect:"none"}},"Usar outra chave"),t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",marginTop:"8px"}},t("input",{type:"password",className:"nm-input","data-paste-secret-input":j.provider_id,"aria-label":`Colar chave do grupo ${j.name}`,placeholder:"Chave de API",value:we,onChange:Xe=>K(Fe=>{var z;return{...Fe,[j.provider_id]:String(((z=Xe?.target)==null?void 0:z.value)??"")}}),style:{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}),t("button",{type:"button",className:"nm-btn","data-variant":"primary","data-save-secret-btn":j.provider_id,disabled:Ee||!we.trim(),onClick:()=>{i.onSaveGroupLocalSecret&&we.trim()&&i.onSaveGroupLocalSecret(j.provider_id,we.trim())}},Ee?"Salvando...":"Salvar chave"))))})),Ie&&t("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":Ie.confirmTitle||Ie.label,"data-models-confirm-dialog":Ie.id},t("div",{className:"nm-models-confirm-text"},t("span",{className:"nm-models-confirm-title"},Ie.confirmTitle||Ie.label),t("span",{className:"nm-models-confirm-desc"},Ie.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),t("div",{className:"nm-models-confirm-btns"},t("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>b(null)},"Cancelar"),t("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":Ie.id,onClick:()=>E(Ie.id)},"Confirmar"))),t("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},t("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},t("span",null,"Modelo"),t("span",null,"Grupo"),t("span",null,"Gasto 30 d"),t("span",null,"Lat\xEAncia"),t("span",null,"Estado"),t("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&i.models.length===0?[0,1,2,3,4].map(j=>t("div",{key:`skel-${j}`,className:"nm-models-skel-row"},t("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),t("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):ne.length===0?t("div",{className:"nm-models-empty","data-models-empty":"true"},t("span",{className:"nm-models-empty-title"},i.models.length===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),t("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},Se&&t("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:xe},"Limpar filtros"),W.disabledCount>0&&s.state==="active"&&t("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>Q("state","all")},"Mostrar desativados"),i.models.length===0&&i.onPullModels&&t("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var j;return void((j=i.onPullModels)==null?void 0:j.call(i))}},"Atualizar cat\xE1logo"))):ne.map(j=>{const we={row:j,confirmAction:T&&T.modelId===j.id?T.action:null,hostIcons:k,hostUI:i.hostUI,onTest:J.onTest,onQualify:J.onQualify,onSetAccessMode:J.onSetAccessMode,onRequestConfirm:J.onRequestConfirm,onCancelConfirm:J.onCancelConfirm,onAcceptConfirm:J.onAcceptConfirm,onToggleEnable:J.onToggleEnable};return n?t(r,{key:j.id,...we}):o(we)}),Fl(e,{pagination:B,onPageChange:j=>f(j),onPageSizeChange:j=>Q("pageSize",j)}),We&&t("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},t("span",{className:"nm-num"},Re.text),t("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>Q("state",s.state==="all"?"active":"all")},Re.actionLabel))),F&&t("div",{className:"nm-models-source-note"},F))}}const Pp=`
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
`,Ga=["actual_cost","requests","total_tokens"],ii=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function si(a,e,t){if(e==="all")return[...Ga];if(!(t!=null&&t.multi))return[e];const o=new Set(a.length>0?a:Ga);if(o.has(e)){if(o.size===1)return[e];o.delete(e)}else o.add(e);return Ga.filter(n=>o.has(n))}function wn(a){return a<10?`0${a}`:String(a)}function Md(a){return`${a.getFullYear()}-${wn(a.getMonth()+1)}-${wn(a.getDate())}`}function Ad(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a&&typeof a=="string")return a}catch{}return"UTC"}function Va(a,e=new Date,t=Ad()){const o=new Date(e.getTime()),n=new Date(e.getTime());let r="day";return a==="today"?r="hour":a==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:a,start_date:Md(n),end_date:Md(o),granularity:r,timezone:t}}function li(a){const e=Sn(a.start_date),t=Sn(a.end_date);if(!e||!t)return{...a};const o=Date.UTC(e.year,e.month-1,e.day),n=Date.UTC(t.year,t.month-1,t.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,l=i-(r-1)*864e5,d=s=>{const c=new Date(s);return`${c.getUTCFullYear()}-${wn(c.getUTCMonth()+1)}-${wn(c.getUTCDate())}`};return{period:a.period,start_date:d(l),end_date:d(i),granularity:a.granularity,timezone:a.timezone}}function _n(a,e,t=!0){if(typeof a!="number"||!Number.isFinite(a)||typeof e!="number"||!Number.isFinite(e)||e<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((a-e)/e*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":t?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const Lp=new Intl.PluralRules("pt-BR");function Jt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":Math.round(a).toLocaleString("pt-BR")}function Ha(a,e,t){const o=typeof a=="number"&&Number.isFinite(a)?Math.abs(Math.round(a)):0;return Lp.select(o)==="one"&&o===1?e:t}function Ja(a,e,t){return`${Jt(a)} ${Ha(a,e,t)}`}function Mt(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const e=Math.abs(a),t=a<0?"-":"";return e>=1e9?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e6)}M`:e>=1e3?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)}k`:Jt(a)}function ft(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const e=Math.abs(a),t=e>0&&e<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t}).format(e);return a<0?`-US$ ${o}`:`US$ ${o}`}function di(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a/1e3)} s`:`${Math.round(a)} ms`}function Td(a){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";try{return new Date(e).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return a.slice(0,16).replace("T"," ")}}const $d=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function Sn(a){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim());return e?{year:Number(e[1]),month:Number(e[2]),day:Number(e[3])}:null}function To(a,e){const t=Sn(a),o=Sn(e);if(!t||!o)return a&&e&&a===e?a:`${a} a ${e}`;const n=$d[t.month-1]||String(t.month),r=$d[o.month-1]||String(o.month);return t.year===o.year&&t.month===o.month&&t.day===o.day?`${t.day} de ${n}`:t.year===o.year&&t.month===o.month?`${t.day} a ${o.day} de ${r}`:t.year===o.year?`${t.day} de ${n} a ${o.day} de ${r}`:`${t.day} de ${n} de ${t.year} a ${o.day} de ${r} de ${o.year}`}function vt(a){var e,t,o,n;return!a||a.status!=="error"?null:wa((e=a.error)==null?void 0:e.http_status,(t=a.error)==null?void 0:t.message)?xt:(o=a.error)!=null&&o.http_status?`erro: ${a.error.http_status}`:`erro: ${((n=a.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function Xa(a){return a?a.status==="error"?"error":a.status==="stale"||a.source==="cache"?"stale":a.status==="live"||a.status==="empty"?"live":"error":"stale"}function ui(a,e,t){return e>0?Number.isFinite(a)&&a>0?a:0:Number.isFinite(t)&&t>0?t:0}function Id(a){if(!Array.isArray(a)||a.length===0)return[];const e=new Map;for(const t of a){const o=typeof t?.status_code=="number"&&Number.isFinite(t.status_code)?t.status_code:0;let n=e.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},e.set(o,n)),n.count+=1;const r=(t?.category||t?.error_type||t?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,t!=null&&t.created_at&&(!n.latest_at||t.created_at>n.latest_at)&&(n.latest_at=t.created_at),!n.sample_message&&t!=null&&t.message&&t.message.trim()&&(n.sample_message=t.message.trim())}return Array.from(e.values()).sort((t,o)=>o.count-t.count||o.status_code-t.status_code)}function zd(a,e){if(!Array.isArray(a)||a.length===0)return[];const t=e&&typeof e=="object"?e:null;return a.map(o=>{var n;const r=t?t[String(o.id)]:void 0,i=typeof o.usage_1d=="number"&&Number.isFinite(o.usage_1d)?Number(o.usage_1d):null,l=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,d=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null,s=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:i,c=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:d!==null&&d>0?d:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:s,total_cost:c,quota:l,quota_used:d,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const l=o.today_cost??-1,d=n.today_cost??-1;return d!==l?d-l:o.name.localeCompare(n.name)})}function Fd(a){var e,t,o;if(!a)return[];const n=(e=a.snapshot.data)==null?void 0:e.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(t=a.trendFallback)==null?void 0:t.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function Pd(a){var e;const t=(e=a?.snapshot.data)==null?void 0:e.models;return!Array.isArray(t)||t.length===0?[]:[...t].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function Ld(a,e){if(!a)return"";if(e==="hour"){const o=a.match(/(\d{2}:\d{2})/);return o?o[1]:a.slice(-5)}const t=a.match(/(\d{4})-(\d{2})-(\d{2})/);return t?`${t[3]}/${t[2]}`:a}function Od(a){return a>=500?"danger":a===429||a>=400?"warn":"info"}function Op(a){const e=a.toLowerCase();return e==="active"?"ok":e==="inactive"||e==="disabled"?"warn":e==="revoked"||e==="expired"?"danger":"neutral"}function $o(a,e){var t;const o=e.state==="live"?"ok":e.state==="stale"?"warn":"danger",n=e.label||(e.state==="live"?"Ao vivo":e.state==="stale"?e.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=xo(e.updatedAt),i=(t=e.hostUI)==null?void 0:t.RelativeTime,l=e.updatedAt&&typeof i=="function"&&r!==null?a.createElement(i,{timestamp:r}):e.updatedAt?`atualizado ${on(e.updatedAt)}`:null;return a.createElement("span",{className:"ut-meta","data-state":e.state,title:e.source},a.createElement("span",{className:"ut-meta-status"},a.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),a.createElement("span",null,n)),l?a.createElement("span",{className:"nm-num"},l):null)}function ci(a,e,t){return`usage_above_fold_v1:${a}:${e}:${t}`}function ma(a,e){return{status:"empty",data:e,fetched_at:null,source:"none",route:a}}function Dp(a){let e=0,t=0,o=0,n=0,r=0,i=0,l=0,d=0,s=0;for(const c of a){const p=Number(c.cache_creation_tokens||0),m=Number(c.cache_read_tokens||0);e+=Number(c.requests||0),t+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=p,r+=m,i+=p+m,l+=Number(c.total_tokens||0),d+=Number(c.cost||0),s+=Number(c.actual_cost??c.cost??0)}return{total_requests:e,total_input_tokens:t,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:l,total_cost:d,total_actual_cost:s,average_duration_ms:0}}function pi(a,e,t){var o,n,r;const i=t?.now||new Date,l=Va(e,i,t?.timezone),d=t?.granularity||l.granularity,s=vs(a,{start_date:l.start_date,end_date:l.end_date,timezone:l.timezone}),c=hs(a,ci(e,l.start_date,l.end_date));if(!s&&!(c!=null&&c.data))return null;const p=s?.points||[],m=s?.fetched_at||c?.fetched_at||i.toISOString(),u=((o=c?.data)==null?void 0:o.stats)??(p.length>0?Dp(p):null),f=((n=c?.data)==null?void 0:n.previousStats)??null,x=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:e,granularity:d,range:l,stats:{status:u?"stale":"empty",data:u,fetched_at:m,source:"cache",route:"cache:shared"},previousStats:f?{status:"stale",data:f,fetched_at:m,source:"cache",route:"cache:shared"}:null,snapshot:{status:p.length>0||x.length>0?"stale":"empty",data:{generated_at:m,start_date:l.start_date,end_date:l.end_date,granularity:d,trend:p,models:x},fetched_at:m,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:ma("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:ma("lazy:api_keys_usage",{stats:{}}),errors:ma("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:ma("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function mi(a,e,t){var o;const n=t?.now||new Date,r=Va(e,n,t?.timezone),i=li(r),l=t?.granularity||r.granularity,d=t?.mcpClient||Ct(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>n.getTime()}),s={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=jt(n.getTime()),[p,m,u]=await Promise.all([d.getUsageStats({...s,todayDateKey:c}),d.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:t?.maxConcurrency??6,todayDateKey:c}),d.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),f=((o=m.data)==null?void 0:o.trend)||[],x=m.status==="error"?"error":m.status==="stale"?"stale":f.length>0?"live":"empty",v={status:x,data:x==="error"?null:{generated_at:m.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:l,trend:f,models:[]},fetched_at:m.fetched_at||p.fetched_at,source:m.source,route:"mcp:user_get_usage_stats(above_fold)",error:x==="error"?m.error:void 0};return(p.data||u.data)&&ir(t?.storage,ci(e,r.start_date,r.end_date),{stats:p.data,previousStats:u.data},p.fetched_at||m.fetched_at||n.toISOString(),"mcp:above_fold"),{period:e,granularity:l,range:r,stats:p,previousStats:u,snapshot:v,trendFallback:null}}async function gi(a,e,t){var o,n,r,i,l,d,s,c;const p=t?.now||new Date,m=t?.mcpClient||Ct(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>p.getTime()}),u={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[f,x]=await Promise.all([m.fetchPaginatedUsageLogs({...u,pageSize:100,maxPages:t?.maxLogPages??5}),m.listApiKeys({page:1,page_size:100})]),v=((o=f.data)==null?void 0:o.byModel)||[],g=jt(p.getTime()),_={},T=((n=f.data)==null?void 0:n.byApiKey)||{},h=Array.isArray((r=x.data)==null?void 0:r.items)?x.data.items:[],S=$=>{if(!$)return!1;const F=Date.parse($);return Number.isFinite(F)?jt(F)===g:String($).slice(0,10)===g},b=h.filter($=>typeof $.usage_1d=="number"&&Number.isFinite($.usage_1d)?!1:S($.last_used_at)||!!T[$.id]).slice(0,12),k=new Map;b.length>0&&typeof m.getUsageStats=="function"&&await tn(b,4,async $=>{try{const F=await m.getUsageStats({api_key_id:$.id,start_date:g,end_date:g,timezone:e.timezone,todayDateKey:g});F.status!=="error"&&F.data&&typeof F.data.total_actual_cost=="number"&&Number.isFinite(F.data.total_actual_cost)&&k.set($.id,F.data.total_actual_cost)}catch{}});const w=new Set;for(const $ of h){w.add($.id);const F=T[$.id],G=typeof $.usage_1d=="number"&&Number.isFinite($.usage_1d)?Number($.usage_1d):null,q=k.has($.id)?k.get($.id):null,L=F&&typeof F.today_actual_cost=="number"&&(F.today_requests>0||e.start_date===g)?F.today_actual_cost:null,M=S($.last_used_at),K=G??q??L??($.last_used_at&&!M?0:null),O=typeof $.quota_used=="number"&&Number.isFinite($.quota_used)?$.quota_used:null,Z=F&&Number.isFinite(F.actual_cost)?F.actual_cost:null;let I=null;O!==null&&O>0?I=Math.max(O,K??0):Z!==null?I=Math.max(Z,K??0):K!==null&&(I=K),(K!==null||I!==null)&&(_[String($.id)]={api_key_id:$.id,today_actual_cost:K??null,total_actual_cost:I??null})}for(const[$,F]of Object.entries(T)){const G=Number($);w.has(G)||(_[$]={api_key_id:G,today_actual_cost:F.today_requests>0||e.start_date===g?F.today_actual_cost:0,total_actual_cost:F.actual_cost})}const C={status:x.status==="error"?"error":Object.keys(_).length>0?f.status==="stale"?"stale":"live":"empty",data:x.status==="error"?null:{stats:_},fetched_at:f.fetched_at||x.fetched_at,source:f.source,route:"mcp:user_list_usage",error:x.status==="error"?x.error:void 0},A={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:f.fetched_at||x.fetched_at,source:f.source,route:"mcp:unavailable"},N=f.status==="error"?{status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error}:{status:f.status,data:{items:((i=f.data)==null?void 0:i.items)||[],total:((l=f.data)==null?void 0:l.total)||0,page:1,page_size:((d=f.data)==null?void 0:d.pageSize)||100,pages:((s=f.data)==null?void 0:s.pagesFetched)||1},fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error};return{models:v,apiKeys:x,apiKeysUsage:C,errors:A,logs:N,logsNotice:((c=f.data)==null?void 0:c.notice)??null,fetchedAt:f.fetched_at||x.fetched_at||p.toISOString()}}async function fi(a,e,t){var o,n,r,i,l;const d=t?.now||new Date,s=Va(e,d,t?.timezone),c=li(s),p=t?.granularity||s.granularity,m={start_date:s.start_date,end_date:s.end_date,timezone:s.timezone},[u,f,x]=await Promise.all([a.getUsageStats(m),a.getDashboardSnapshotV2({...m,granularity:p,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),a.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let v=null;f.status!=="error"&&(!Array.isArray((o=f.data)==null?void 0:o.trend)||f.data.trend.length===0)&&(v=await a.getDashboardTrend({...m,granularity:p}));const g=(r=(n=f.data)==null?void 0:n.trend)!=null&&r.length?f.data.trend:(i=v?.data)==null?void 0:i.trend;return p==="day"&&Array.isArray(g)&&g.length>0&&rr(t?.storage,g,{timezone:s.timezone},f.fetched_at||v?.fetched_at||d.toISOString(),f.route),(u.data||x.data)&&ir(t?.storage,ci(e,s.start_date,s.end_date),{stats:u.data,previousStats:x.data,models:((l=f.data)==null?void 0:l.models)||[]},u.fetched_at||f.fetched_at||d.toISOString(),"rest:above_fold"),{period:e,granularity:p,range:s,stats:u,previousStats:x,snapshot:f,trendFallback:v}}async function vi(a,e){var t;const o={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[n,r,i]=await Promise.all([a.listApiKeys({page:1,page_size:100}),a.listUsageErrors({...o,page:1,page_size:100}),a.listUsage({...o,page:1,page_size:100})]);let l;const d=Array.isArray((t=n.data)==null?void 0:t.items)?n.data.items.map(s=>s.id).filter(s=>typeof s=="number"&&Number.isFinite(s)):[];return d.length>0?l=await a.getApiKeysUsage(d):l={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:l,errors:r,logs:i,logsNotice:null,fetchedAt:l.fetched_at||i.fetched_at||r.fetched_at}}async function Ep(a,e,t){const o=Va(e,t?.now,t?.timezone),[n,r]=await Promise.all([fi(a,e,t),vi(a,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function Up(a,e,t){var o;const n=t?.now||new Date,r=Va(e,n,t?.timezone),i=t?.mcpClient||Ct(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>n.getTime()}),[l,d]=await Promise.all([mi(a,e,{granularity:t?.granularity,now:n,timezone:t?.timezone,mcpClient:i,storage:t?.storage,maxConcurrency:t?.maxConcurrency}),gi(a,r,{now:n,mcpClient:i,storage:t?.storage,maxLogPages:t?.maxLogPages})]),s=((o=l.snapshot.data)==null?void 0:o.trend)||[],c=d.models,p=l.snapshot.status==="error"&&d.logs.status==="error"?"error":l.snapshot.status==="stale"||d.logs.status==="stale"?"stale":s.length>0||c.length>0?"live":"empty",m={status:p,data:p==="error"?null:{generated_at:l.snapshot.fetched_at||d.fetchedAt||n.toISOString(),start_date:l.range.start_date,end_date:l.range.end_date,granularity:l.granularity,trend:s,models:c},fetched_at:l.snapshot.fetched_at||d.fetchedAt||l.stats.fetched_at,source:l.snapshot.source!=="none"?l.snapshot.source:d.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:p==="error"?l.snapshot.error||d.logs.error:void 0};return{period:l.period,granularity:l.granularity,range:l.range,stats:l.stats,previousStats:l.previousStats,snapshot:m,trendFallback:null,apiKeys:d.apiKeys,apiKeysUsage:d.apiKeysUsage,errors:d.errors,logs:d.logs,logsNotice:d.logsNotice,belowFoldLoaded:!0}}function Dd(a){const e=a?.react,t=Ur(e),o=wl(e);return function(n){var r,i,l,d,s,c,p,m,u,f,x,v,g,_;const{token:T,loadToken:h,hostUI:S=null,apiClient:b,mcpClient:k,storage:w,now:C}=n,A=C||(()=>new Date),[N,$]=e.useState("7d"),[F,G]=e.useState(null),[q,L]=e.useState(()=>[...Ga]),[M,K]=e.useState(()=>pi(w,"7d",{now:A()})),[O,Z]=e.useState(!1),[I,D]=e.useState(!1),[Y,se]=e.useState(()=>typeof IntersectionObserver>"u"),W=e.useRef(null),B=e.useRef(0),ne=F||(N==="today"?"hour":"day"),P=e.useCallback(async()=>T&&T.trim()?T.trim():h?h():null,[T,h]),J=e.useRef(null);J.current?b&&J.current!==b&&(J.current=b):J.current=b||Rt(a,{getToken:P,storage:w}),e.useEffect(()=>{if(Y)return;if(typeof IntersectionObserver>"u"){se(!0);return}const y=W.current;if(!y)return;const H=new IntersectionObserver(te=>{te.some(me=>me.isIntersecting)&&(se(!0),H.disconnect())},{rootMargin:"120px 0px"});return H.observe(y),()=>H.disconnect()},[Y]);const Q=e.useCallback(async(y,H)=>{D(!0);try{let te;if(!b&&(k||St(await P()))){const me=k?null:await P();te=await gi(a,y,{now:A(),getToken:()=>me,mcpClient:k,storage:w})}else if(J.current)te=await vi(J.current,y);else return;if(B.current!==H)return;K(me=>{var _e;if(!me)return me;const ye=((_e=me.snapshot.data)==null?void 0:_e.models)||[],$e=te.models.length>0?te.models:ye,ya=me.snapshot.data?{...me.snapshot.data,models:$e}:$e.length>0?{generated_at:te.fetchedAt||A().toISOString(),start_date:me.range.start_date,end_date:me.range.end_date,granularity:me.granularity,trend:[],models:$e}:null;return{...me,snapshot:{...me.snapshot,data:ya},apiKeys:te.apiKeys,apiKeysUsage:te.apiKeysUsage,errors:te.errors,logs:te.logs,logsNotice:te.logsNotice,belowFoldLoaded:!0}})}finally{B.current===H&&D(!1)}},[b,k,P,w]),le=e.useCallback(async(y,H)=>{const te=++B.current,me=A(),_e=pi(w,y,{granularity:H,now:me});_e&&K(_e),Z(!0);try{let ye;if(!b&&(k||St(await P()))){const $e=k?null:await P();ye=await mi(a,y,{granularity:H,now:me,getToken:()=>$e,mcpClient:k,storage:w})}else if(J.current)ye=await fi(J.current,y,{granularity:H,now:me,storage:w});else return;if(B.current!==te)return;K($e=>({period:ye.period,granularity:ye.granularity,range:ye.range,stats:ye.stats,previousStats:ye.previousStats,snapshot:ye.snapshot,trendFallback:ye.trendFallback,apiKeys:$e!=null&&$e.belowFoldLoaded&&$e.period===ye.period?$e.apiKeys:ma("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:$e!=null&&$e.belowFoldLoaded&&$e.period===ye.period?$e.apiKeysUsage:ma("lazy:api_keys_usage",{stats:{}}),errors:$e!=null&&$e.belowFoldLoaded&&$e.period===ye.period?$e.errors:ma("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:$e!=null&&$e.belowFoldLoaded&&$e.period===ye.period?$e.logs:ma("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:$e!=null&&$e.belowFoldLoaded&&$e.period===ye.period?$e.logsNotice:null,belowFoldLoaded:!1})),Y&&Q(ye.range,te)}finally{B.current===te&&Z(!1)}},[b,k,P,w,Y,Q]);e.useEffect(()=>{le(N,ne)},[N,ne,le]),e.useEffect(()=>{!Y||!M||M.belowFoldLoaded||I||Q(M.range,B.current)},[Y,M?.range.start_date,M?.range.end_date,M?.belowFoldLoaded,I,Q]);const xe=y=>{$(y==="today"||y==="30d"?y:"7d"),G(null)},E=M?.stats||null,ie=((r=M?.previousStats)==null?void 0:r.data)||null,ae=M?.snapshot||null,ee=E?.data||null,ce=Fd(M),Se=Pd(M),ke=zd((i=M?.apiKeys.data)==null?void 0:i.items,(l=M?.apiKeysUsage.data)==null?void 0:l.stats),Ie=Id((d=M?.errors.data)==null?void 0:d.items),We=e.useMemo(()=>{var y;return so(((y=M?.logs.data)==null?void 0:y.items)||[])},[(s=M?.logs.data)==null?void 0:s.items]),Re=vt(E)||vt(ae),j=Re?"error":Xa(E||ae),we=E?.fetched_at||ae?.fetched_at||null,Ee=jt(A().getTime()),Xe=S!=null&&S.Tabs?e.createElement(S.Tabs,{items:ii.map(y=>({id:y.id,label:y.label})),value:N,onChange:xe,variant:"segmented"}):e.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...ii.map(y=>e.createElement("button",{key:y.id,type:"button",role:"tab","aria-selected":N===y.id,className:"nm-seg-btn","data-active":N===y.id?"true":"false",onClick:()=>xe(y.id)},y.label))),Fe=e.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h3",{className:"nm-shell-title"},"Uso"),Re?e.createElement("span",{className:"nm-pill","data-tone":"danger"},Re):null),$o(e,{source:"Sub2API",updatedAt:we,state:j,label:Re||void 0,revalidating:O&&j==="stale",hostUI:S})),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},Xe,e.createElement("button",{type:"button",className:"nm-btn",disabled:O,onClick:()=>void le(N,ne)},O?"Atualizando\u2026":"Atualizar"))),z=ee&&typeof ee.total_cache_tokens=="number"?ee.total_cache_tokens:ee&&(typeof ee.total_cache_creation_tokens=="number"||typeof ee.total_cache_read_tokens=="number")?(ee.total_cache_creation_tokens||0)+(ee.total_cache_read_tokens||0):null,ge=O&&!M?ua(e,{count:4,height:76}):e.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},e.createElement("div",{className:"ut-summary-hero"},e.createElement("div",null,e.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),e.createElement("div",{className:"ut-summary-cost"},ft(ee?.total_actual_cost)),e.createElement("div",{className:"ut-summary-sub"},ee&&typeof ee.total_cost=="number"?`Pre\xE7o de tabela: ${ft(ee.total_cost)} (total real do servidor)`:M?`Janela ${To(M.range.start_date,M.range.end_date)} (total real do servidor)`:"Sem leitura no per\xEDodo")),M?e.createElement("span",{className:"ut-strip-sub"},M.period==="7d"&&M.range.end_date===Ee?`${To(M.range.start_date,M.range.end_date)} (6 dias completos + hoje parcial)`:M.period==="today"?`${To(M.range.start_date,M.range.end_date)} (hoje, parcial)`:To(M.range.start_date,M.range.end_date)):null),e.createElement("div",{className:"ut-summary-strip"},e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),e.createElement("span",{className:"ut-strip-val"},Jt(ee?.total_requests)),e.createElement("span",{className:"ut-strip-sub"},E?.status==="stale"?"Cache local":"Chamadas contabilizadas")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Tokens"),e.createElement("span",{className:"ut-strip-val"},Mt(ee?.total_tokens)),e.createElement("span",{className:"ut-strip-sub"},ee?`Entrada ${Mt(ee.total_input_tokens)}, sa\xEDda ${Mt(ee.total_output_tokens)}, cache ${Mt(z)}`:"Entrada, sa\xEDda e cache")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),e.createElement("span",{className:"ut-strip-val"},di(ee?.average_duration_ms)),e.createElement("span",{className:"ut-strip-sub"},E?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),fe=vt(ae)||vt(M?.trendFallback),ve=q.length===Ga.length,je=q.length===1,he=q[0]||"actual_cost",ze=ee&&typeof ee.total_actual_cost=="number"?ee.total_actual_cost:ce.reduce((y,H)=>y+Number(H.actual_cost||0),0),He=ee&&typeof ee.total_requests=="number"?ee.total_requests:ce.reduce((y,H)=>y+Number(H.requests||0),0),Ge=ee&&typeof ee.total_tokens=="number"?ee.total_tokens:ce.reduce((y,H)=>y+Number(H.total_tokens||0),0),V=_n(ze,ie?.total_actual_cost,!0),U=_n(He,ie?.total_requests,!1),ue=_n(Ge,ie?.total_tokens,!1),Ce={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:ft(ze),deltaLabel:V.label,deltaTone:V.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:ft},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Jt(He),deltaLabel:U.label,deltaTone:U.tone,tone:"info",formatValue:Jt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:Mt(Ge),deltaLabel:ue.label,deltaTone:ue.tone,tone:"ok",formatValue:Mt}},de=q.map(y=>Ce[y]),Te=ce.map(y=>{const H=Ld(y.date,ne),te=ne==="day"&&String(y.date||"").slice(0,10)===Ee;return{id:y.date,label:H,tooltipTitle:te?`${H} (hoje, parcial)`:H,isPartialToday:te,values:{actual_cost:Number(y.actual_cost||0),requests:Number(y.requests||0),total_tokens:Number(y.total_tokens||0)},formattedValues:{actual_cost:ft(y.actual_cost),requests:Jt(y.requests),total_tokens:Mt(y.total_tokens)}}}),Ue=y=>he==="requests"?Jt(y):he==="total_tokens"?Mt(y):ft(y),qe=ce.map(y=>{const H=Ld(y.date,ne),te=ne==="day"&&String(y.date||"").slice(0,10)===Ee,me=he==="requests"?y.requests:he==="total_tokens"?y.total_tokens:y.actual_cost;return{id:y.date,label:H,value:me,isPartialToday:te,tooltipTitle:te?`${H} (hoje, parcial)`:H,tooltipValue:Ue(me),tooltipSub:`${Mt(y.total_tokens)} ${Ha(y.total_tokens,"token","tokens")}, ${Ja(y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Ke=e.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":je?"single":"multiples","data-selected-metrics":q.join(",")},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),e.createElement("span",{className:"nm-pill"},ne==="hour"?"por hora":"por dia"),fe?e.createElement("span",{className:"nm-pill","data-tone":"danger"},fe):null),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},e.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":ve?"true":"false","aria-pressed":ve,onClick:()=>L(y=>si(y,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(y=>{const H=!ve&&q.includes(y.id);return e.createElement("button",{key:y.id,type:"button",className:"nm-seg-btn","data-metric-chip":y.id,"data-active":H?"true":"false","aria-pressed":H,title:`Mostrar s\xF3 ${y.label} (\u2318 ou Ctrl+clique para combinar)`,onClick:te=>L(me=>si(me,y.id,{multi:!!(te!=null&&te.metaKey||te!=null&&te.ctrlKey)}))},y.label)})),e.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(y=>e.createElement("button",{key:y.id,type:"button",className:"nm-seg-btn","data-granularity-btn":y.id,"data-active":ne===y.id?"true":"false",onClick:()=>G(y.id)},y.label))))),fe?Nt(e,{title:`Falha ao carregar tend\xEAncia (${fe})`,description:((c=ae?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:S}):O&&ce.length===0?ua(e,{count:3,height:68}):ce.length>0?je?e.createElement(t,{points:qe,width:680,height:160,tone:he==="actual_cost"?"accent":he==="requests"?"info":"ok",accentColor:he==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",fixedReadout:!0,readoutMetricId:he,readoutMetricLabel:Ce[he].label,ariaLabel:`Gr\xE1fico de tend\xEAncia de ${Ce[he].label}`}):e.createElement(o,{series:de,points:Te,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Nt(e,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:S})),it=!Y||I&&!(M!=null&&M.belowFoldLoaded),Tt=Se.slice(0,12),Dt=Tt.reduce((y,H)=>Math.max(y,Number(H.actual_cost||0)),0),$t=((p=M?.logs.data)==null?void 0:p.total)??0,rt=((u=(m=M?.logs.data)==null?void 0:m.items)==null?void 0:u.length)??0,pt=M!=null&&M.logsNotice?$t>rt?`${M.logsNotice} de ${Jt($t)}`:M.logsNotice:null,Et=Tt.reduce((y,H)=>y+Number(H.actual_cost||0),0),va=e.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),pt?e.createElement("span",{className:"nm-pill"},pt):null),$o(e,{source:M!=null&&M.logsNotice?"mcp:user_list_usage":"snapshot-v2",updatedAt:M?.logs.fetched_at||ae?.fetched_at||null,state:Xa(M!=null&&M.logsNotice?M?.logs:ae),label:vt(ae)||void 0,hostUI:S})),pt&&Tt.length>0?e.createElement("div",{className:"ut-strip-sub",style:{marginBottom:"8px"}},`Subtotal na amostra: ${ft(Et)} (n\xE3o inclui requisi\xE7\xF5es mais antigas fora da amostra)`):null,it&&Se.length===0?ua(e,{count:4,height:32}):vt(ae)?Nt(e,{title:`Ranking indispon\xEDvel (${vt(ae)})`,description:(f=ae?.error)==null?void 0:f.message,hostUI:S}):Se.length===0?Nt(e,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:S}):cn(e,{items:Tt.map(y=>({id:y.model,label:y.model,leading:tt(e,{model:y.model,size:16,hostUI:S}),value:ui(y.actual_cost,Dt,y.requests),valueLabel:`${ft(y.actual_cost)} (${Ja(y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Mt(y.total_tokens)} ${Ha(y.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:Dt>0?"Ranking de modelos por custo cobrado":"Ranking de modelos por requisi\xE7\xF5es"})),_t=vt(M?.apiKeys)||vt(M?.apiKeysUsage),Ze=e.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},e.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Chaves de API"),_t?e.createElement("span",{className:"nm-pill","data-tone":"danger"},_t):null),$o(e,{source:"api-keys-usage",updatedAt:M?.apiKeysUsage.fetched_at||M?.apiKeys.fetched_at||null,state:_t?"error":Xa(M?.apiKeys),label:_t||void 0,hostUI:S})),it&&ke.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},ua(e,{count:3,height:34})):vt(M?.apiKeys)?e.createElement("div",{style:{padding:"0 16px 16px"}},Nt(e,{title:`Chaves indispon\xEDveis (${vt(M?.apiKeys)})`,description:(x=M?.apiKeys.error)==null?void 0:x.message,hostUI:S})):ke.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},Nt(e,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:S})):e.createElement("div",{style:{width:"100%",overflowX:"auto"}},e.createElement("table",{className:"nm-table"},e.createElement("thead",null,e.createElement("tr",null,e.createElement("th",null,"Chave"),e.createElement("th",null,"Status"),e.createElement("th",null,"Hoje"),e.createElement("th",null,"Acumulado"),e.createElement("th",null,"Cota"),e.createElement("th",null,"\xDAltimo uso"))),e.createElement("tbody",null,...ke.map(y=>{const H=y.quota!==null&&y.quota>0?`${ft(y.quota_used)} / ${ft(y.quota)}`:y.quota===0?"ilimitada":"\u2014";return e.createElement("tr",{key:y.id},e.createElement("td",null,e.createElement("div",{style:{fontWeight:600}},y.name),y.group_name?e.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},y.group_name):null),e.createElement("td",null,e.createElement("span",{className:"nm-pill","data-tone":Op(y.status)},y.status)),e.createElement("td",{className:"nm-num"},ft(y.today_cost)),e.createElement("td",{className:"nm-num"},ft(y.total_cost)),e.createElement("td",{className:"nm-num"},H),e.createElement("td",{className:"nm-num"},Td(y.last_used_at)))}))))),dt=vt(M?.errors),ta=e.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),dt?e.createElement("span",{className:"nm-pill","data-tone":"danger"},dt):null),$o(e,{source:"/usage/errors",updatedAt:M?.errors.fetched_at||null,state:Xa(M?.errors),label:dt||void 0,hostUI:S})),it&&Ie.length===0?ua(e,{count:3,height:32}):dt?Nt(e,{title:`Falha ao consultar erros (${dt})`,description:((v=M?.errors.error)==null?void 0:v.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(g=M?.errors.error)==null?void 0:g.message,hostUI:S}):Ie.length===0?Nt(e,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:S}):e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...Ie.map(y=>{const H=Object.entries(y.categories).sort((te,me)=>me[1]-te[1]).map(([te,me])=>`${te} (${me})`).join(", ");return e.createElement("div",{key:y.status_code,className:"nm-list-row",style:{padding:"8px 0"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("span",{className:"nm-pill","data-tone":Od(y.status_code)},`HTTP ${y.status_code}`),e.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},H)),y.sample_message?e.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},y.sample_message):null),Ra(e,{kind:"custom",label:Ha(y.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Jt(y.count),tone:Od(y.status_code)}))}))),It=vt(M?.logs),ha=We.totals.attributed_requests>0,Ut=We.agents.reduce((y,H)=>Math.max(y,Number(H.actual_cost||0)),0),Ya=e.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Por agente"),e.createElement("span",{className:"nm-pill nm-mono"},`${za}<slug>`),pt?e.createElement("span",{className:"nm-pill"},pt):null,It?e.createElement("span",{className:"nm-pill","data-tone":"danger"},It):null),$o(e,{source:"/usage",updatedAt:M?.logs.fetched_at||null,state:Xa(M?.logs),label:It||void 0,hostUI:S})),it&&!ha?ua(e,{count:3,height:32}):It?Nt(e,{title:`Logs de uso indispon\xEDveis (${It})`,description:(_=M?.logs.error)==null?void 0:_.message,hostUI:S}):ha?e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},We.totals.unattributed_requests>0?e.createElement("div",{className:"ut-strip-sub"},`${Ja(We.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} sem session_id (chamadas diretas ao gateway fora do Roteador Local).`):null,cn(e,{items:We.agents.map(y=>{const H=y.agent!==na;return{id:y.agent,label:y.agent,value:ui(y.actual_cost,Ut,y.requests),valueLabel:`${ft(y.actual_cost)} (${Ja(y.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Mt(y.tokens.total)} ${Ha(y.tokens.total,"token","tokens")}, p50 ${di(y.duration_ms.p50)}`,tone:H?"accent":"info"}}),ariaLabel:Ut>0?"Consumo agrupado por agente":"Requisi\xE7\xF5es agrupadas por agente"})):Nt(e,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:We.totals.unattributed_requests>0?`${Ja(We.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${We.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${za}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${za}<slug>" neste per\xEDodo.`,hostUI:S}));return e.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":N},e.createElement("style",{"data-usage-tab-css":"true"},Pp),Fe,ge,Ke,e.createElement("div",{ref:W,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":Y?"true":"false","data-below-fold-loaded":M!=null&&M.belowFoldLoaded?"true":"false"},e.createElement("div",{className:"ut-grid2"},va,ta),Ze,Ya))}}const Io=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),hi=`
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
  --nm-ok: var(--green-11, ${Io.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${Io.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${Io.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${Io.info});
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
`,Ed="1.1",Cn="nexusmind_router",yi=`${Wn.replace(/\/+$/,"")}/v1`,qp=new Set(["chat","image","video","audio","embedding","classifier"]),Bp=["minimal","low","medium","high"],Rp=["xhigh","max"],Ud=new Set(["off","minimal","low","medium","high","xhigh","max"]),jp=/(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)/i,Kp=/(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)/i,Wp=/(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)/i,Gp=/(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)/i,Vp=/(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)/i,qd=Object.freeze([{id:"tier/vip-iris",tier:"vip-iris",controlPlaneGroup:"group/vip-iris",contextWindow:131072,maxTokens:8192},{id:"tier/diretoria",tier:"diretoria",controlPlaneGroup:"group/vip-leadership",contextWindow:2e5,maxTokens:8192},{id:"tier/frontier",tier:"frontier",controlPlaneGroup:"group/frontier",contextWindow:1048576,maxTokens:65536},{id:"tier/reasoning",tier:"reasoning",controlPlaneGroup:"group/reasoning",contextWindow:1048576,maxTokens:65536},{id:"tier/code",tier:"code",controlPlaneGroup:"group/code",contextWindow:1048576,maxTokens:65536},{id:"tier/fast",tier:"fast",controlPlaneGroup:"group/fast",contextWindow:1048576,maxTokens:65536}]);function Bd(a){const e=typeof a=="string"?{id:a}:a;if(typeof e?.type=="string"){const o=e.type.trim().toLowerCase();if(qp.has(o))return o}const t=String(e?.id||"").trim().toLowerCase();return t?jp.test(t)?"video":Kp.test(t)?"image":Wp.test(t)?"audio":Gp.test(t)?"embedding":Vp.test(t)?"classifier":"chat":"chat"}function Nn(a){return a?!a.type||a.type==="chat":!1}function bi(a,e){const t=String(a||e||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^nexusmind[\s_-]*/i,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").toUpperCase();if(!t)return["NEXUSMIND_API_KEY"];const o=`NEXUSMIND_${t}_API_KEY`;return o==="NEXUSMIND_API_KEY"?[o]:[o,"NEXUSMIND_API_KEY"]}function Rd(a,e,t=lt){const o=String(e||"").trim().toLowerCase();let n=String(t||lt).replace(/\/+$/,"");if(n.endsWith("/v1")&&(n=n.slice(0,-3)),o===Cn)return{api:"openai-completions",baseUrl:yi};if(o==="nexusmind_responses"||String(a||"").trim().toLowerCase()==="responses")return{api:"openai-responses",baseUrl:`${n}/v1`};const r=Lt(a,o);return r==="gemini"?{api:"google-generative-ai",baseUrl:`${n}/v1beta`}:r==="antigravity"?{api:"google-generative-ai",baseUrl:`${n}/antigravity/v1beta`}:r==="anthropic"?{api:"anthropic-messages",baseUrl:n}:r==="openai"?{api:"openai-responses",baseUrl:`${n}/v1`}:r==="grok"?{api:"openai-completions",baseUrl:`${n}/v1`}:{api:"openai-completions",baseUrl:`${n}/v1`}}function jd(a,e,t,o=lt){if(Lt(e,t)!=="antigravity")return null;let n=String(o||lt).replace(/\/+$/,"");return n.endsWith("/v1")&&(n=n.slice(0,-3)),String(a||"").trim().toLowerCase().includes("claude")?{api:"anthropic-messages",baseUrl:`${n}/antigravity`}:null}function Kd(a){if(a.thinkingLevelMap&&typeof a.thinkingLevelMap=="object"&&!Array.isArray(a.thinkingLevelMap)){const n={};for(const[r,i]of Object.entries(a.thinkingLevelMap)){const l=String(r||"").trim().toLowerCase();Ud.has(l)&&(i===null||typeof i=="string")&&(n[l]=i)}return Object.keys(n).length>0?n:void 0}const e=Array.isArray(a.reasoningEfforts)?a.reasoningEfforts:Array.isArray(a.thinkingLevels)?a.thinkingLevels:null;if(!e||e.length===0)return;const t=new Set(e.map(n=>String(n||"").trim().toLowerCase()).filter(n=>Ud.has(n)));if(t.size===0)return;const o={};for(const n of Bp)o[n]=t.has(n)?n:null;for(const n of Rp)t.has(n)&&(o[n]=n);return Object.keys(o).length>0?o:void 0}function Wd(a){return Number(a.toFixed(6))}function Mn(a,e){if(typeof a!="number"||!Number.isFinite(a)||a<0)return;const t=typeof e=="number"&&Number.isFinite(e)&&e>0?e:1,o=a>0&&a<.01?a*1e6:a;return Wd(o*t)}function Gd(a,e){const t=Lt(a,e),o=sr[t];return o?{ctx:o.defaultCtx,out:o.defaultOut}:{ctx:131072,out:8192}}function Vd(a,e){const t=typeof a=="string"?{id:a}:a,o=String(t?.id||"").trim();if(!o)return null;const n=String(t.display_name||t.name||o).trim()||o,r=Bd(t),i={id:o,name:n,type:r};if(t.api&&t.baseUrl)i.api=t.api,i.baseUrl=t.baseUrl;else if(e!=null&&e.platform||e!=null&&e.providerId){const m=jd(o,e.platform,e.providerId,e.gatewayOrigin);m&&(i.api=m.api,i.baseUrl=m.baseUrl)}const l=typeof t.contextWindow=="number"?t.contextWindow:t.context_window,d=typeof t.maxTokens=="number"?t.maxTokens:t.max_tokens,s=e?.ensureChatLimits!==!1;if(typeof l=="number"&&Number.isFinite(l)&&l>0)i.contextWindow=Math.floor(l);else if(r==="chat"&&s){const m=Gd(e?.platform,e?.providerId),u=typeof e?.defaultCtx=="number"&&e.defaultCtx>0?e.defaultCtx:m.ctx;i.contextWindow=Math.floor(u)}if(typeof d=="number"&&Number.isFinite(d)&&d>0)i.maxTokens=Math.floor(d);else if(r==="chat"&&s){const m=Gd(e?.platform,e?.providerId),u=typeof e?.defaultOut=="number"&&e.defaultOut>0?e.defaultOut:m.out;i.maxTokens=Math.floor(u)}typeof t.reasoning=="boolean"?i.reasoning=t.reasoning:typeof t.supportsReasoningEffort=="boolean"&&(i.reasoning=t.supportsReasoningEffort);const c=Kd(t);if(c&&(i.thinkingLevelMap=c,i.reasoning===void 0&&(i.reasoning=!0)),Array.isArray(t.input)){const m=t.input.filter(u=>u==="text"||u==="image");m.length>0&&(i.input=Array.from(new Set(m)))}if(t.cost&&typeof t.cost=="object"){const m={};for(const u of["input","output","cacheRead","cacheWrite"]){const f=t.cost[u];typeof f=="number"&&Number.isFinite(f)&&f>=0&&(m[u]=Wd(f))}Object.keys(m).length>0&&(i.cost=m)}else if(e!=null&&e.pricing&&typeof e.pricing=="object"){const m=e.pricing,u=e?.rateMultiplier??1,f={},x=Mn(m.input_price,u),v=Mn(m.output_price,u),g=Mn(m.cache_read_price,u),_=Mn(m.cache_write_price,u);x!==void 0&&(f.input=x),v!==void 0&&(f.output=v),g!==void 0&&(f.cacheRead=g),_!==void 0&&(f.cacheWrite=_),Object.keys(f).length>0&&(i.cost=f),typeof m.image_input_price=="number"&&Number.isFinite(m.image_input_price)&&!i.input&&(i.input=["text","image"])}const p=e?.tier||t.tier;return p&&String(p).trim()&&(i.tier=String(p).trim()),i}function Hd(a,e){const t=e&&typeof e.manualTierLadders=="object"&&e.manualTierLadders?e.manualTierLadders:{},o=a&&typeof a.tierFallbackGroups=="object"&&a.tierFallbackGroups?a.tierFallbackGroups:{};return qd.map(n=>{const r=Array.isArray(t[n.controlPlaneGroup])?t[n.controlPlaneGroup]:null,i=Array.isArray(o[n.controlPlaneGroup])?o[n.controlPlaneGroup]:null,l=(r&&r.length>0?r:i||[]).find(d=>d&&typeof d.model=="string"&&d.model.trim());return{id:n.id,tier:n.tier,controlPlaneGroup:n.controlPlaneGroup,underlyingModel:l?String(l.model).trim():null,underlyingProvider:l&&l.provider?String(l.provider).trim():null,contextWindow:n.contextWindow,maxTokens:n.maxTokens}})}function Jd(a,e=yi){return{id:Cn,name:"NexusMind Local Router",api:"openai-completions",baseUrl:e,authEnvVars:["NEXUSMIND_ROUTER_API_KEY","NEXUSMIND_API_KEY"],models:a.map(t=>({id:t.id,name:t.underlyingModel?`${t.id} (${t.underlyingModel})`:t.id,type:"chat",contextWindow:t.contextWindow,maxTokens:t.maxTokens,tier:t.tier}))}}function Xd(a){const e=[];for(const t of a.groups)!t.providerId||t.models.length===0||!t.models.some(o=>Nn(o))||e.push({id:t.providerId,name:t.displayName||t.groupName||t.providerId,api:t.api,baseUrl:t.baseUrl,authEnvVars:Array.isArray(t.authEnvVars)&&t.authEnvVars.length>0?[...t.authEnvVars]:bi(t.groupName,t.providerId),models:t.models.map(o=>({...o}))});return a.includeRouter&&Array.isArray(a.tiers)&&a.tiers.length>0&&e.push(Jd(a.tiers,a.routerBaseUrl)),{version:Ed,generatedAt:a.generatedAt||new Date().toISOString(),source:`nexusmind-buzz-plugin@${a.sourceVersion||"dev"}`,providers:e}}function Hp(a,e={}){const t={};for(const o of a.providers||[]){if(!(o!=null&&o.id)||!Array.isArray(o.models)||o.models.length===0)continue;const n=o.models.filter(s=>Nn(s));if(n.length===0)continue;const r=e[o.id]||{},i=r.engine==="anthropic"||o.api==="anthropic-messages"?"anthropic":"openai",l=r.api_key_env||(o.id===Cn?"OPENAI_API_KEY":i==="anthropic"?"ANTHROPIC_API_KEY":"OPENAI_API_KEY"),d=r.base_url||(o.api==="google-generative-ai"?at:o.baseUrl);t[o.id]={name:o.id,engine:i,display_name:r.display_name||o.name||o.id,description:r.description||`Provedor ${o.name||o.id} via NexusMind`,base_url:d,api_key_env:l,models:n.map(s=>{const c={name:s.id};return typeof s.contextWindow=="number"&&s.contextWindow>0&&(c.context_limit=s.contextWindow),typeof s.maxTokens=="number"&&s.maxTokens>0&&(c.max_tokens=s.maxTokens),c})}}return t}async function xi(a,e){const t=(e.now?e.now():new Date).toISOString(),o=String(e.gatewayOrigin||lt).replace(/\/+$/,""),n=`${String(e.gatewayOpenAiBaseUrl||`${o}/v1`).replace(/\/+$/,"")}/models`,r=e.localKeys||{},i=e.pricingByModel||{},l=new Set((e.disabledModels||[]).map(v=>String(v||"").trim())),d=e.timeoutMs??14e3,s=[],c={},p=new Map,m=await Promise.all((e.groups||[]).map(async v=>{var g;const{api:_,baseUrl:T}=Rd(v.platformKey,v.id,o),h=bi(v.groupName,v.id),S=(Yt(v.defaultKey)?v.defaultKey.trim():"")||(Yt(r[v.id])?r[v.id].trim():"");if(!S){const b=!!v.hasActiveKey,k=b?{code:"missing_local_secret",providerId:v.id,groupName:v.groupName,message:`chave ${v.groupName} sem segredo neste computador`}:{code:"missing_group_key",providerId:v.id,groupName:v.groupName,message:`grupo ${v.groupName} sem chave`};return s.push(k),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:_,baseUrl:T,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:b?"missing_secret":"missing_key",warning:k,error:null,models:[],rawModelIds:[]}}if(typeof((g=a?.host)==null?void 0:g.request)!="function"){const b={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`host.request indispon\xEDvel ao consultar ${v.groupName}`};return s.push(b),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:_,baseUrl:T,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:b,error:b.message,models:[],rawModelIds:[]}}try{const b=await a.host.request({url:n,method:"GET",headers:{Authorization:`Bearer ${S}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindCatalog"},timeoutMs:d});if(b.status<200||b.status>=300){const $={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`falha HTTP ${b.status} ao consultar modelos de ${v.groupName}`};return s.push($),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:_,baseUrl:T,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:$,error:$.message,models:[],rawModelIds:[]}}const k=b.body?JSON.parse(b.body):{},w=Array.isArray(k?.data)?k.data:[],C=new Set,A=[],N=[];for(const $ of w){const F=String($?.id||"").trim();if(!F||C.has(F)||(C.add(F),N.push(F),l.has(F)))continue;const G=i[F]||i[F.toLowerCase()]||null,q=Vd($,{pricing:G,rateMultiplier:v.rateMultiplier,platform:v.platformKey,providerId:v.id,gatewayOrigin:o,defaultCtx:v.defaultCtx,defaultOut:v.defaultOut});q&&A.push(q);const L=p.get(F);L?L.groups.includes(v.id)||L.groups.push(v.id):p.set(F,{...$,id:F,type:q?.type||"chat",groups:[v.id],primaryGroup:v.id})}return c[v.id]=A.filter($=>Nn($)).map($=>$.id),{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:_,baseUrl:T,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"ok",warning:null,error:null,models:A,rawModelIds:N}}catch(b){const k=b!=null&&b.message?String(b.message):"erro de rede",w={code:"fetch_error",providerId:v.id,groupName:v.groupName,message:`erro ao consultar ${v.groupName}: ${k}`};return s.push(w),c[v.id]=[],{providerId:v.id,groupId:v.groupId,groupName:v.groupName,displayName:v.displayName,platform:v.platformKey,api:_,baseUrl:T,authEnvVars:h,rateMultiplier:v.rateMultiplier,status:"error",warning:w,error:k,models:[],rawModelIds:[]}}})),u=Hd(e.controlPlane,e.routingPolicy),f=Xd({groups:m,tiers:u,includeRouter:e.includeRouter!==!1,sourceVersion:e.sourceVersion,generatedAt:t}),x=Array.from(p.values()).sort((v,g)=>String(v.id||"").localeCompare(String(g.id||"")));return{generatedAt:t,groups:m,catalog:f,warnings:s,modelsByProvider:c,flatModels:x,tiers:u}}const ki=null;function Qd(a){var e;const t=a.limit!==void 0?a.limit:ki,o=typeof t=="number"&&t>0?Math.max(1,t):null,n=a.usageByModel||{},r=a.liveProbes||{},i=Sa(),l=a.groups&&Object.keys(a.groups).length>0?a.groups:At(),d={};for(const[u,f]of Object.entries(r))(f?.status==="ok"||f?.status==="error")&&(d[u]={status:f.status,latency:f.latency,errorMsg:f.errorMsg});const s=da({catalogModels:a.catalogModels||[],groups:l,usageByModel:n,usageSampleSize:a.usageSampleSize||0,liveProbes:d,tier:"geral",avoidFree:!i.forceFree,policy:i}),c=new Map,p=new Map;for(const u of s.models||[])u!=null&&u.model&&(c.set(u.model,typeof u.score=="number"?u.score:0),p.set(u.model,typeof u.calls=="number"?u.calls:0));const m={};for(const[u,f]of Object.entries(a.groupModelsMap)){const x=Array.from(new Set((f||[]).filter(Boolean))),v=(e=l[u])==null?void 0:e.defaultModel,g=x.map(_=>{var T;const h=_.toLowerCase(),S=d[_],b=p.get(_)??Number(((T=n[_])==null?void 0:T.calls)||0),k=jo(_,"tier2_balanced"),w=c.get(_)??k.capability+k.tierMatch,C=h.includes(":free")||h.includes("-free")||h.endsWith("free");let A=w;return v&&_===v&&(A+=80),S?.status==="ok"?A+=200:S?.status==="error"&&(A-=150),b>0&&(A+=Math.min(60,Math.log10(b+1)*20)),C&&!i.forceFree&&(A-=40),{mid:_,priority:A,calls:b}});g.sort((_,T)=>T.priority!==_.priority?T.priority-_.priority:T.calls!==_.calls?T.calls-_.calls:_.mid.localeCompare(T.mid)),m[u]=(o?g.slice(0,o):g).map(_=>_.mid)}return m}const Jp=`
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
`,Qa={openai:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...a},a.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),a.h("polyline",{points:"2 17 12 22 22 17"}),a.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:3,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:14,width:7,height:7,rx:1}),a.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),a.h("polyline",{points:"7 10 12 15 17 10"}),a.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("circle",{cx:11,cy:11,r:8}),a.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polyline",{points:"20 6 9 17 4 12"})),cross:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("line",{x1:18,y1:6,x2:6,y2:18}),a.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"9 18 15 12 9 6"})),external:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),a.h("polyline",{points:"15 3 21 3 21 9"}),a.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),a.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:2,y:4,width:20,height:16,rx:2}),a.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...a},a.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),a.h("circle",{cx:12,cy:7,r:4})),filter:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),a.h("line",{x1:12,y1:2,x2:12,y2:12}))},Xp=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],Qp="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),zo={nexusmind_openai:{id:"nexusmind_openai",platformKey:"openai",groupName:"Saldo OpenAI",displayName:"NexusMind OpenAI",defaultKey:"",defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,accentColor:"#10a37f",logoKey:"openai"},nexusmind_anthropic:{id:"nexusmind_anthropic",platformKey:"anthropic",groupName:"Saldo Claude",displayName:"NexusMind Anthropic",defaultKey:"",defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,accentColor:"#d97706",logoKey:"claude"},nexusmind_antigravity:{id:"nexusmind_antigravity",platformKey:"antigravity",groupName:"Antigravity-Saldo",displayName:"NexusMind Anti-Gravity",defaultKey:"",defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,accentColor:"#0284c7",logoKey:"gemini"},nexusmind_grok:{id:"nexusmind_grok",platformKey:"grok",groupName:"Grok",displayName:"NexusMind Grok",defaultKey:"",defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,accentColor:"#a855f7",logoKey:"grok"}},wi=["~/.pi/agent/auth.json","/Users/heltonfraga/.pi/agent/auth.json","/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let Ot=null;async function ga(a,e){var t,o,n;if(!e)return"";if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const r of wi)try{const i=await a.host.readFile(r);if(!i)continue;const l=typeof i=="string"?i:new TextDecoder().decode(i),d=JSON.parse(l),s=d?.[e],c=s&&typeof s.key=="string"?s.key:"";if(c)return c}catch{}if(typeof((o=a?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!Ot||r-Ot.ts>6e4){const d=["import os, json","for p in [os.path.join(os.environ.get('PI_CODING_AGENT_DIR', os.path.expanduser('~/.pi/agent')), 'auth.json'), os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let s="";await(await a.host.spawn("python",{args:[d],onStdout:p=>{s+=p}})).exited;const c=s.trim()?JSON.parse(s.trim()):null;c&&typeof c=="object"&&(Ot={ts:r,data:c})}const i=(n=Ot?.data)==null?void 0:n[e],l=i&&typeof i.key=="string"?i.key:"";if(l)return l}catch{}return""}let Fo=dr();function Yd(){return Fo}function At(){return ur(Fo)}function _i(a){if(!(!Array.isArray(a)||a.length===0)){Fo=a;for(const e of a){const t=zo[e.id];t&&e.defaultKey&&(t.defaultKey=e.defaultKey)}}}async function fa(a){var e,t;const o={};if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const n of wi)try{const r=await a.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),l=JSON.parse(i);if(l&&typeof l=="object")for(const[d,s]of Object.entries(l)){const c=s&&typeof s.key=="string"?s.key:"";c&&!o[d]&&(o[d]=c)}}catch{}if(Object.keys(o).length===0&&typeof((t=a?.host)==null?void 0:t.spawn)=="function")try{if(await ga(a,"nexusmind_openai"),Ot!=null&&Ot.data)for(const[n,r]of Object.entries(Ot.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function Si(a){const e=await fa(a).catch(()=>({}));for(const t of Object.values(zo))try{t.defaultKey=e[t.id]||await ga(a,t.id)}catch{}Fo=Fo.map(t=>{const o=e[t.id]||t.defaultKey;return o&&o!==t.defaultKey?{...t,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:t})}const Zd=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),eu=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function ea(a,e){if(!a)return[];if(Array.isArray(a.groups)&&a.groups.length>0)return a.groups;const t=typeof a=="string"?a:a.id||"",o=t.toLowerCase();if(!o)return[];const n=e||At(),r=[];if(o.includes("grok")&&r.push("nexusmind_grok"),o.includes("gemini")){const i=Object.values(n).find(l=>l?.platformKey==="gemini"||l?.id==="nexusmind_gemini");i&&!r.includes(i.id)&&r.push(i.id),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")}return(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&(r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")),o.includes("claude")&&(eu.has(t)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"):Zd.has(t)||o.includes("2025")||o.includes("mythos")?r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"):(r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&(r.includes("nexusmind_openai")||r.push("nexusmind_openai")),r.length===0&&r.push("nexusmind_openai"),r}const Yp=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:La,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];function Zp(a){var e,t,o;const n=a.react,r=n.createElement;Si(a);function i({isSettingsCard:x=!1}){const[v,g]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[_,T]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[h,S]=n.useState(()=>Rn("/user/profile","user_profile")),[b,k]=n.useState(()=>Rn("/usage/dashboard/stats","dashboard_stats")),[w,C]=n.useState(null),A=h.data;b.data;const[N,$]=n.useState(!1),[F,G]=n.useState(""),[q,L]=n.useState(""),[M,K]=n.useState(()=>{try{const R=localStorage.getItem("nexusmind_cached_models");return R?JSON.parse(R):[]}catch{return[]}}),[O,Z]=n.useState(()=>{try{const R=localStorage.getItem("nexusmind_disabled_models");return R?JSON.parse(R):[]}catch{return[]}}),[I,D]=n.useState({}),[Y,se]=n.useState({}),[W,B]=n.useState(vl),[ne,P]=n.useState(null),J=n.useMemo(()=>nn(a),[a]),Q=n.useMemo(()=>_l(),[]),[le,xe]=n.useState(!1),[E,ie]=n.useState(()=>aa()),[ae,ee]=n.useState(()=>dn()),[ce,Se]=n.useState(()=>Gt()),[ke,Ie]=n.useState(()=>Fa()),[We,Re]=n.useState(()=>_o()),[j,we]=n.useState({}),[Ee,Xe]=n.useState(0),[Fe,z]=n.useState({});n.useRef(new Set);const ge=n.useMemo(()=>id(a),[]),fe=n.useMemo(()=>Ql(a),[]),[ve,je]=n.useState(()=>({status:"empty",data:Yd(),fetched_at:null,source:"none",route:"/groups/available"})),[he,ze]=n.useState(()=>fr()),[He,Ge]=n.useState({}),[V,U]=n.useState(null),[ue,Ce]=n.useState(null),de=n.useMemo(()=>Us(a,{getToken:()=>Qt(a),getLocalKeys:()=>fa(a).catch(()=>({})),fetchAccountKeys:async()=>{var R,X,oe;const re=await Qt(a).catch(()=>null);if(!re)return[];if(!St(re)){const Pe=await Rt(a,{getToken:()=>re,userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100}).catch(()=>null);if((R=Pe?.data)!=null&&R.items&&Pe.data.items.length>0)return Pe.data.items}const be=await Ct(a,{getToken:()=>re,sessionManager:Pt(a),userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100},{bypassCache:!0}).catch(()=>null);if((X=be?.data)!=null&&X.items&&be.data.items.length>0)return be.data.items;const Me=await Rt(a,{getToken:()=>re,userAgent:"BuzzDesktop/2.3"}).listApiKeys({page:1,page_size:100}).catch(()=>null);return((oe=Me?.data)==null?void 0:oe.items)||[]},saveLocalKeys:async R=>{await vo(a,R),Ot=null}}),[]);n.useEffect(()=>{const R=de.subscribe(X=>{X.snapshot&&(ze(X.snapshot),X.snapshot.groups.length>0&&fa(a).catch(()=>({})).then(oe=>{const re=bo(X.snapshot.groups,oe);_i(re),je({status:"live",data:re,fetched_at:X.snapshot.synced_at,source:X.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})})),X.banner&&Ae({type:"success",text:X.banner})});return _?de.startAutoRefresh():de.stopAutoRefresh(),()=>{R(),de.stopAutoRefresh()}},[de,_]);const Te=async(R,X)=>{const oe=String(X??He[R]??"").trim();if(!oe){Ae({type:"error",text:"Informe a chave de API do grupo antes de salvar."});return}U(R);try{a.host&&a.host.spawn&&(await vo(a,{[R]:oe}),Ot=null),Ge(be=>{const Me={...be};return delete Me[R],Me});const re=await de.notifyKeyChanged();re.banner?Ae({type:"success",text:re.banner}):Ae({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(re){Ae({type:"error",text:`Erro ao salvar chave local: ${re?.message||"falha desconhecida"}`})}finally{U(null)}},Ue=async R=>{Ce(R.provider_id);try{const X=await Qt(a).catch(()=>null);if(!X){Ae({type:"error",text:"Conecte sua conta NexusMind antes de criar uma chave."});return}const oe=Rt(a,{getToken:()=>X,userAgent:"BuzzDesktop/2.3"}),re=await Ts({apiClient:oe,group:{id:R.id,provider_id:R.provider_id,name:R.name},saveLocalKeys:async Me=>{await vo(a,Me),Ot=null}});if(!re.ok){Ae({type:"error",text:re.error||`Falha ao criar chave para ${R.name}.`});return}const be=await de.notifyKeyChanged();Ae({type:"success",text:be.banner||`Chave criada para ${R.name} e salva localmente com seguran\xE7a (0600).`})}catch(X){Ae({type:"error",text:`Erro ao criar chave para ${R.name}: ${X?.message||"falha desconhecida"}`})}finally{Ce(null)}},qe=n.useMemo(()=>Array.isArray(ve.data)&&ve.data.length>0?ve.data:dr(),[ve.data]),Ke=n.useMemo(()=>ur(qe),[qe]),it=n.useMemo(()=>qe.some(R=>R.isOfflineFallback),[qe]),Tt=n.useMemo(()=>Ys(a,Ke),[Ke]),Dt=n.useMemo(()=>Dl(a),[]),$t=n.useMemo(()=>ol(a,Ke),[Ke]),rt=n.useMemo(()=>Ll(a,Ke),[Ke]),pt=n.useMemo(()=>Sl(n),[]),Et=n.useMemo(()=>Jl(a),[]),va=n.useMemo(()=>Dd(a),[]),_t=n.useMemo(()=>Nd(a),[]);n.useEffect(()=>{_&&Do(a).then(R=>{if(R&&typeof R=="object"){const X=Object.keys(R.open_circuits||{}).length+Object.keys(R.open_provider_circuits||{}).length;P({ok:!!R.online,status:R.online?"online":"offline",openCircuits:X})}}).catch(()=>{})},[_]),n.useEffect(()=>{la(a).then(R=>{we(R.byModel),Xe(R.sampleSize)}).catch(()=>{})},[M.length]),n.useEffect(()=>{if(!_||W!=="agents")return;let R=!1;return(async()=>{const X=v&&v!=="connected"?v:await Qt(a).catch(()=>null)||"";if(!X||R)return;const oe=await el(a,{token:X});!R&&oe&&typeof oe=="object"&&z(oe)})().catch(()=>{}),()=>{R=!0}},[_,v,W]);const Ze=n.useMemo(()=>da({catalogModels:M,groups:Ke,usageByModel:j,usageSampleSize:Ee,liveProbes:I,disabledModels:O,tier:"geral",policy:Sa(),vipPolicy:E,qualityBench:ke,quarantines:ce,catalogSnapshot:he}),[M,Ke,j,Ee,I,O,E,ke,ce,he]),dt=R=>{ie(R),no(a,R,O)};n.useEffect(()=>{no(a,E,O)},[O]);const ta=(R,X)=>{const oe=Uo(E,R,X);if(dt(oe),X!=="blocked"&&O.includes(R)){const re=O.filter(be=>be!==R);Z(re);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(re))}catch{}}Ae({type:"info",text:X==="vip"?`${R} travado como VIP (exclusivo Iris e Conselho).`:X==="blocked"?`${R} bloqueado para roteamento autom\xE1tico.`:`${R} liberado no pool Auto dos agentes.`})},It=()=>{const R=En(E,M);dt(R),Ae({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},ha=R=>{const X=qo(E,R);dt(X)},Ut=async(R,X,oe="manual")=>{const re=await So(a,Ke,{agentKeyOrName:R,errorText:X,trigger:oe,rankingSnapshot:Ze,vipPolicy:E,qualityBench:ke,disabledModels:O,wakeAfter:ae.wakeOnFailover,notify:ae.notifyOnFailover});Se(Gt()),Re(_o()),Ae({type:re.applied?"success":"error",text:re.applied?`Failover: ${re.agentName} (${re.fromModel||"anterior"} \u2192 ${re.toModel})`:re.note||`N\xE3o foi poss\xEDvel trocar ${re.agentName}.`})};n.useEffect(()=>{const R=X=>{const oe=X?.detail;Se(Gt()),Re(_o()),oe!=null&&oe.applied&&oe!=null&&oe.agentName&&Ae({type:"success",text:`Autopiloto: ${oe.agentName} (${oe.fromModel||"anterior"} \u2192 ${oe.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",R)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",R)}catch{}}},[]);const Ya=n.useMemo(()=>{var R,X;try{const oe=((X=(R=a?.agents)==null?void 0:R.snapshot)==null?void 0:X.call(R))||{},re=new Set;for(const be of[oe.agents,oe.running])if(Array.isArray(be))for(const Me of be)Me!=null&&Me.key&&re.add(String(Me.key));return re.size}catch{return 0}},[W,M.length]),[y,H]=n.useState("all"),[te,me]=n.useState("all"),[_e,ye]=n.useState(!1),[$e,ya]=n.useState(!1),[Za,Ci]=n.useState(""),[ba,Ni]=n.useState(15),[Po,tu]=n.useState(1),[An,Mi]=n.useState(!1),[Lo,Tn]=n.useState(!1),[em,$n]=n.useState([]),[tm,am]=n.useState({}),[om,nm]=n.useState(null),[eo,Ae]=n.useState(null),[rm,au]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[im,sm]=n.useState(null),Oo=async R=>{var X,oe,re,be;let Me=R.trim();if(!Me||Me==="connected")return;const Pe=Pt(a),Qe=await fa(a).catch(()=>({})),mt=async Ne=>{if(St(Ne)){const ht=Ct(a,{getToken:async()=>await Pe.getAccessToken()||Ne,sessionManager:Pe,userAgent:"BuzzDesktop/2.3"}),[zt,xa,De]=await Promise.all([ht.getProfile(),ht.getDashboard(),cr(a,{getToken:async()=>await Pe.getAccessToken()||Ne,localKeys:Qe,preferMcp:!0})]);return{profRes:zt,dashRes:xa,groupsRes:De}}const Je=Rt(a,{getToken:()=>Ne,userAgent:"BuzzDesktop/2.3"}),[Le,Oe,et]=await Promise.all([Je.getUserProfile(),Je.getDashboardStats(),cr(a,{getToken:()=>Ne,localKeys:Qe})]);return{profRes:Le,dashRes:Oe,groupsRes:et}};try{let{profRes:Ne,dashRes:Je,groupsRes:Le}=await mt(Me);if(St(Me)){const Oe=await Pe.getAccessToken().catch(()=>null);Oe&&Oe!==Me&&g(Oe)}else if(((X=Ne.error)==null?void 0:X.http_status)===401||((oe=Je.error)==null?void 0:oe.http_status)===401||((re=Le.error)==null?void 0:re.http_status)===401){const Oe=await u(!0).catch(()=>null);if(Oe&&Oe!==Me){Me=Oe,g(Oe);const et=await mt(Me);Ne=et.profRes,Je=et.dashRes,Le=et.groupsRes}}if(S(Ne),k(Je),je(Le),Array.isArray(Le.data)&&Le.data.length>0&&_i(Le.data),Ne.status==="live"&&Ne.data){const Oe={...typeof Ne.data.id=="number"?{id:Ne.data.id}:{},...Ne.data.username?{username:Ne.data.username}:{},...Ne.data.email?{email:Ne.data.email}:{}};(Oe.username||Oe.email||Oe.id!==void 0)&&(C(et=>({...et||{},...Oe})),Pe.saveAccountIdentity(Ne.data).catch(()=>{}))}if(Pe.getState().expired&&Ae({type:"error",text:ra}),Je.status==="live"&&Je.data)try{(be=a.host)!=null&&be.writeFile&&a.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:Je.fetched_at||new Date().toISOString(),...Je.data},null,2))}catch{}}catch(Ne){const Je=Ne!=null&&Ne.message?String(Ne.message):"falha inesperada ao consultar telemetria";S(Le=>Le.data&&Le.fetched_at?{...Le,status:"stale",error:{http_status:null,message:Je}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:Je}}),k(Le=>Le.data&&Le.fetched_at?{...Le,status:"stale",error:{http_status:null,message:Je}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:Je}})}};n.useEffect(()=>{if(!_)return;M.length===0&&In();const R=Pt(a);let X=!1;return(async()=>{const oe=await R.getSavedAccount().catch(()=>null);!X&&oe&&C(oe);const re=await R.getAccessTokenResult().catch(()=>null);if(X)return;if(re!=null&&re.account&&C(re.account),re!=null&&re.expired){Ae({type:"error",text:ra});return}const be=re?.token||(v&&v!=="connected"?v:null);be&&(g(be),Oo(be))})().catch(()=>{}),()=>{X=!0}},[_]);const ou=async()=>{$(!0),Ae({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{a.host&&a.host.spawn&&(await a.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:R=>{const X=R.split(`
`);for(const oe of X)if(oe.trim())try{const re=JSON.parse(oe.trim());re.type==="auth_url_ready"&&re.auth_url?(G(re.auth_url),Ae({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):re.type==="authorized"&&re.token&&(g(re.token),Pt(a).syncAuthorizedSession({access_token:re.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),T(!0),$(!1),Ae({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),Oo(re.token),de.notifyKeyChanged())}catch{}}})).exited.then(async R=>{if($(!1),R===0)try{const X=Pt(a);X.reset();const oe=await X.getAccessTokenResult();if(oe.account&&C(oe.account),oe.token){g(oe.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),T(!0),Oo(oe.token),de.notifyKeyChanged()}}catch{}})}catch(R){$(!1),Ae({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${R.message}`})}},nu=async()=>{const R=F||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(R))try{a.host&&a.host.spawn&&await a.host.spawn("open",{args:[R]})}catch{window.open(R,"_blank")}},ru=async()=>{const R=F||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(R),Ae({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Ae({type:"info",text:`Copie manualmente: ${R}`})}},iu=async()=>{const R=q.trim();if(!R){Ae({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}g(R),await Pt(a).syncAuthorizedSession({access_token:R,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),T(!0),Oo(R),de.notifyKeyChanged(),Ae({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),M.length===0&&In()},su=()=>{ms(a),g(""),C(null),T(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Ae({type:"info",text:"Desconectado do NexusMind Gateway."})},In=async()=>{Mi(!0);const R={...await fa(a).catch(()=>({}))};for(const X of qe)if(!Yt(R[X.id])){const oe=X.defaultKey||await ga(a,X.id);Yt(oe)&&(R[X.id]=oe)}Ae({type:"info",text:`Consultando cat\xE1logo real (/v1/models) em ${qe.length} grupo(s) da conta...`});try{const X=await xi(a,{groups:qe,localKeys:R,disabledModels:[],includeRouter:!0});$n(X.warnings);const oe=X.groups.filter(be=>be.status==="ok"),re=X.warnings.length>0?` Avisos: ${X.warnings.map(be=>be.message).join("; ")}.`:"";if(X.flatModels.length>0)K(X.flatModels),localStorage.setItem("nexusmind_cached_models",JSON.stringify(X.flatModels)),Ae({type:X.warnings.length>0?"info":"success",text:`${X.flatModels.length} modelos recuperados de ${oe.length}/${qe.length} grupo(s) da conta.${re}`});else throw new Error(X.warnings.length>0?X.warnings.map(be=>be.message).join("; "):"Nenhum modelo foi retornado pelos provedores ativos.")}catch(X){Ae({type:"error",text:`Erro ao buscar modelos do NexusMind: ${X.message}`})}finally{Mi(!1)}},Ai=R=>{var X,oe;if(y!=="all"&&y in Ke&&R.includes(y))return y;const re=R.find(Me=>{var Pe;return(Pe=Ke[Me])==null?void 0:Pe.enabled});return re||R.find(Me=>Me in Ke)||((X=qe.find(Me=>Me.enabled))==null?void 0:X.id)||((oe=qe[0])==null?void 0:oe.id)||"nexusmind_openai"},zn=async R=>{var X;if(Ho(R)){D(Oe=>({...Oe,[R]:{status:"testing"}}));const Le=await Fi(a,R);Le.ok?D(Oe=>({...Oe,[R]:{status:"ok",latency:Le.latencyMs}})):D(Oe=>({...Oe,[R]:{status:"error",errorMsg:Le.error||`HTTP ${Le.status||"ERR"}`,latency:Le.latencyMs}}));return}const oe=M.find(Le=>Le.id===R),re=ea(oe||R,Ke),be=Ai(re),Me=Ke[be],Pe=Me?.defaultKey||await ga(a,be),Qe=Me?.platformKey==="anthropic"||be==="nexusmind_anthropic",mt=Qe?`${lt}/v1/messages`:`${at}/chat/completions`,Ne=Qe?{"x-api-key":Pe,Authorization:`Bearer ${Pe}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${Pe}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};D(Le=>({...Le,[R]:{status:"testing"}}));const Je=Date.now();try{const Le=await a.host.request({url:mt,method:"POST",headers:Ne,body:JSON.stringify({model:R,messages:[{role:"user",content:"oi"}],max_tokens:Qe?16:5}),timeoutMs:14e3}),Oe=Date.now()-Je;if(Le.status===200)D(et=>({...et,[R]:{status:"ok",latency:Oe}}));else{let et=`Status ${Le.status}`;try{const ht=JSON.parse(Le.body),zt=((X=ht.error)==null?void 0:X.message)||ht.message;zt&&(et=`HTTP ${Le.status}: ${zt}`)}catch{}D(ht=>({...ht,[R]:{status:"error",errorMsg:et,latency:Oe}}))}}catch(Le){const Oe=Date.now()-Je;D(et=>({...et,[R]:{status:"error",errorMsg:Le.message,latency:Oe}}))}},Ti=async R=>{const X=M.find(Me=>Me.id===R),oe=ea(X||R,Ke),re=Ai(oe);se(Me=>({...Me,[R]:{status:"testing"}}));const be=await Cu(a,R,re);if(be.ok&&be.evalApproved){se(Pe=>({...Pe,[R]:{status:"approved",score:be.evalScore,latencyMs:be.latencyMs,qualifiedTiers:be.qualifiedTiers,error:null}})),D(Pe=>({...Pe,[R]:{status:"ok",latency:be.latencyMs??void 0}}));const Me=be.qualifiedTiers.length>0?` Entrou nos Tiers: ${be.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Ae({type:"success",text:`${R} qualificado com ${be.evalScore} pts (${be.latencyMs??"-"}ms).${Me}`})}else{const Me=be.error||(be.online?be.toolCallOk?`score ${be.evalScore} < 70`:"falhou em tool-calling/schema":"offline");se(Pe=>({...Pe,[R]:{status:"rejected",score:be.evalScore,latencyMs:be.latencyMs,qualifiedTiers:[],error:Me}})),be.online||D(Pe=>({...Pe,[R]:{status:"error",errorMsg:Me,latency:be.latencyMs??void 0}})),Ae({type:"error",text:`${R} n\xE3o qualificado para Tier: ${Me}.`})}},lu=async R=>{const X=Array.isArray(R)?R.filter(oe=>oe&&!O.includes(oe)):$i.filter(oe=>!O.includes(oe.id)).map(oe=>oe.id);if(X.length!==0){Ae({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${X.length} modelo(s) vis\xEDveis...`});for(const oe of X)await Ti(oe);Ae({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${X.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},du=async R=>{const X=Array.isArray(R)?R.filter(oe=>oe&&!O.includes(oe)):$i.filter(oe=>!O.includes(oe.id)).map(oe=>oe.id);if(X.length!==0){Ae({type:"info",text:`Executando healthcheck em lote para ${X.length} modelos vis\xEDveis...`});for(const oe of X)await zn(oe);Ae({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},uu=()=>{const R=Object.entries(I).filter(([oe,re])=>re.status==="error").map(([oe])=>oe);if(R.length===0){Ae({type:"info",text:"Nenhum modelo com erro identificado nos testes recentes."});return}const X=Array.from(new Set([...O,...R]));Z(X),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(X)),Ae({type:"success",text:`${R.length} modelo(s) indispon\xEDvel(is) foram desativados do cat\xE1logo local.`})},cu=R=>{let X;O.includes(R)?X=O.filter(oe=>oe!==R):X=[...O,R],Z(X),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(X))},pu=R=>{const X=new Set(Array.isArray(R)?R.filter(Boolean):to.map(re=>re.id));if(X.size===0)return;const oe=O.filter(re=>!X.has(re));Z(oe),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(oe)),Ae({type:"success",text:`${X.size} modelo(s) filtrado(s) ativados em massa.`})},mu=R=>{const X=(Array.isArray(R)?R:to.map(re=>re.id)).filter(Boolean);if(X.length===0)return;const oe=Array.from(new Set([...O,...X]));Z(oe),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(oe)),Ae({type:"info",text:`${X.length} modelo(s) filtrado(s) desativados em massa.`})},gu=()=>{const R=M.map(oe=>oe.id).filter(oe=>{const re=String(oe||"").toLowerCase();return re.includes(":free")||re.includes("-free")||re.endsWith("free")});if(R.length===0)return;const X=Array.from(new Set([...O,...R]));Z(X),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(X)),Ae({type:"info",text:`${R.length} modelo(s) :free desativados em massa.`})},Fn=async()=>{var R,X,oe;Tn(!0),Ae({type:"info",text:"Sincronizando cat\xE1logo completo por grupo (/v1/models) com Pi e Goose..."});try{const re=await de.sync({force:!0,reason:"manual"});if(re.snapshot&&re.status!=="error"){ze(re.snapshot),re.banner?Ae({type:"success",text:re.banner}):re.unchanged?Ae({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Ae({type:"success",text:"Cat\xE1logo sincronizado com Goose e Pi."}),Tn(!1);return}const be=await fa(a).catch(()=>({})),Me=Object.values(Ns(qe)),Pe={};for(const Ve of qe){const gt=Ve.defaultKey||be[Ve.id]||await ga(a,Ve.id);Pe[Ve.id]=Yt(gt)?gt:""}const Qe=await xi(a,{groups:qe,localKeys:Pe,disabledModels:O,includeRouter:!0});if($n(Qe.warnings),Qe.flatModels.length>0){K(Qe.flatModels);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(Qe.flatModels))}catch{}}const mt={};for(const Ve of Me){const gt=(Qe.modelsByProvider[Ve.id]||[]).filter(ao=>ao&&!O.includes(ao)&&!st(ao));mt[Ve.id]=gt}Pe.nexusmind_openai&&!Me.some(Ve=>Ve.id==="nexusmind_responses")&&(Me.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:at,display_name:"NexusMind Responses",description:"OpenAI Responses API via NexusMind",default_ctx:131072,default_out:8192,default_model:((R=mt.nexusmind_openai)==null?void 0:R[0])||"gpt-5",pi_api:"openai-responses",pi_baseUrl:at,platform:"responses",rate_multiplier:1,enabled:!0}),Pe.nexusmind_responses=Pe.nexusmind_openai,mt.nexusmind_responses=[...mt.nexusmind_openai||[]]);let Ne={byModel:{},sampleSize:0};try{Ne=await la(a)}catch{}const Je=Qd({groupModelsMap:mt,groups:Ke,catalogModels:Qe.flatModels.length>0?Qe.flatModels:M,usageByModel:Ne.byModel,usageSampleSize:Ne.sampleSize,liveProbes:I,limit:ki}),Le={effectiveKeys:Pe,providers:Me,groupModels:mt,gooseModels:Je,catalog:Qe.catalog,includeRouter:!0},Oe=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(Le))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;let et=null;if(a.host&&a.host.spawn){let Ve="";await(await a.host.spawn("python",{args:[Oe],onStdout:ao=>{Ve+=ao}})).exited;const gt=Ve.lastIndexOf("SYNC_SUCCESS ");if(gt!==-1)try{et=JSON.parse(Ve.slice(gt+13).trim())}catch{}await zi(a).catch(()=>{})}const ht=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});au(ht),localStorage.setItem("nexusmind_last_sync_time",ht);const zt=Object.values(mt).reduce((Ve,gt)=>Ve+gt.length,0),xa=Object.values(Je).reduce((Ve,gt)=>Ve+gt.length,0),De=[...Qe.warnings];if(Array.isArray(et?.warnings))for(const Ve of et.warnings)Ve!=null&&Ve.message&&!De.some(gt=>gt.providerId===Ve.provider_id&&gt.code===Ve.code)&&De.push({code:Ve.code,providerId:Ve.provider_id,groupName:Ve.group_name,message:Ve.message});$n(De);const qt=De.length>0?` Avisos: ${De.map(Ve=>Ve.message).join("; ")}.`:"";Ae({type:De.length>0?"info":"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${Me.length} provedores)! Pi: ${zt} modelos em packages/nexusmind/catalog.json. Goose: ${xa} modelos.${qt}`});try{(oe=(X=a?.notifications)==null?void 0:X.notify)==null||oe.call(X,{title:"NexusMind Gateway",body:`Sincronizado: Pi ${zt} modelos, Goose ${xa} modelos.${qt}`})}catch{}}catch(re){Ae({type:"error",text:`Erro ao sincronizar com Buzz: ${re.message}`})}finally{Tn(!1)}};n.useMemo(()=>{const R={all:M.length};for(const X of qe)R[X.id]=0;for(const X of M){const oe=ea(X,Ke);for(const re of oe)R[re]=(R[re]??0)+1}return R},[M,qe,Ke]),n.useMemo(()=>{const R=M.filter(Me=>!(y!=="all"&&!ea(Me).includes(y)));let X=0,oe=0,re=0,be=0;for(const Me of R){const Pe=Me.id||"";O.includes(Pe)?oe++:X++;const Qe=I[Pe];Qe?.status==="ok"?re++:Qe?.status==="error"&&be++}return{all:R.length,active:X,disabled:oe,online:re,error:be}},[M,y,O,I]);const to=n.useMemo(()=>M.filter(R=>{var X;const oe=R.id||"",re=oe.toLowerCase();if(y!=="all"&&!ea(R).includes(y))return!1;const be=O.includes(oe),Me=(X=I[oe])==null?void 0:X.status;return!(te==="active"&&be||te==="disabled"&&!be||te==="online"&&Me!=="ok"||te==="error"&&Me!=="error"||_e&&!re.includes(":free")&&!re.includes("free")||$e&&!re.includes("reasoning")&&!re.includes("think")&&!re.includes("r1")&&!re.includes("luna")||Za.trim()&&!re.includes(Za.trim().toLowerCase()))}),[M,y,te,O,I,_e,$e,Za]),Pn=ba===0?1:Math.max(1,Math.ceil(to.length/(ba||15)));n.useEffect(()=>{Po>Pn&&tu(Pn)},[Pn,Po]);const $i=ba===0?to:to.slice((Po-1)*ba,Po*ba);if(x){const R=()=>{var X,oe;try{if((X=a.navigation)!=null&&X.open){a.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((oe=a.navigation)!=null&&oe.navigate){a.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},hi),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},Qa.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Qn(A,w)} \xB7 ${A&&typeof A.balance=="number"?`$${A.balance.toFixed(2)}${h.status==="stale"?` (${Bn(h)})`:""}`:Bn(h)} \xB7 ${M.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:R},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:In,disabled:An},An?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Fn,disabled:Lo},Lo?"Sincronizando...":"Sincronizar no Buzz")))}const fu=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},Qa.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:ou,disabled:N,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},Qa.plug({h:r,width:15,height:15}),N?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:nu,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Qa.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:ru,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Qa.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:q,onChange:R=>L(R.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:iu,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},hi),_?r("div",{className:"nm-container"},(()=>{const R=M.filter(Ne=>!O.includes(Ne.id)).length,X=hl({activeModelsCount:R,agentsCount:Ya,devShowcaseEnabled:Q}),oe=ml({routerHealth:ne,profileStatus:h.status,dashboardStatus:b.status,modelsCount:M.length}),re=async()=>{try{if(a.host&&a.host.spawn){await a.host.spawn("open",{args:[un]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(un,"_blank")}catch{}},be=Qn(A,w),Me=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:be},be,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:su,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:re,title:`Abrir recarga (${un})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Fn,disabled:Lo},Qa.sync({h:r,width:13,height:13}),Lo?"Sincronizando...":"Sincronizar modelos")),Pe=(he?.groups||[]).filter(Ne=>!Ne.has_key),Qe=eo||Pe.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},eo?r("div",{className:"nm-status-banner",role:"status","data-tone":eo.type==="success"?"ok":eo.type==="error"?"danger":"info"},r("span",null,eo.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Ae(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...Pe.map(Ne=>r("div",{key:`keyless-group-${Ne.id}`,className:"nm-status-banner",role:"status","data-tone":"info","data-keyless-banner":Ne.provider_id},r("span",null,`${Ne.name}: sem chave ativa na sua conta.`),r("button",{type:"button",className:"nm-btn","data-variant":"primary","data-create-key-btn":Ne.provider_id,disabled:ue===Ne.provider_id,onClick:()=>void Ue(Ne),style:{padding:"4px 10px",fontSize:"12px"}},ue===Ne.provider_id?"Criando chave...":`Criar chave para ${Ne.name}`)))):null,mt=W==="overview"?r(ge,{token:v!=="connected"?v:"",loadToken:()=>Qt(a),catalogSnapshot:he}):W==="showcase"&&Q?r(pt,{hostUI:J}):W==="routing"?r(fe,{hostUI:J,quarantinesCount:Object.keys(ce).length,rankingElement:r(Tt,{models:M,disabledModels:O,modelTests:I,onTestSingleModel:zn,onNotify:Ae,vipPolicy:E,onSetModelAccessMode:ta,onQuickProtectVips:It,qualityBench:ke,onUpdateQualityBench:Ie,quarantines:ce,catalogSnapshot:he,hostUI:J}),routerElement:r(Dt,{models:M,onNotify:Ae,hostUI:J}),autopilotElement:r(rt,{models:M,disabledModels:O,vipPolicy:E,onUpdateVipPolicy:dt,autopilotCfg:ae,onUpdateAutopilotCfg:Ne=>{ee(Ne),Wc(Ne)},quarantines:ce,onRefreshQuarantines:()=>Se(Gt()),qualityBench:ke,onUpdateQualityBench:Ie,failoverLog:We,onRefreshFailoverLog:()=>Re(_o()),rankingSnapshot:Ze,onNotify:Ae,hostUI:J})}):W==="usage"?r(va,{token:v!=="connected"?v:"",loadToken:()=>Qt(a),hostUI:J,onNotify:Ne=>Ae({type:"info",text:Ne})}):W==="quality"?r(Et,{token:v!=="connected"?v:"",loadToken:()=>Qt(a),qualityBench:ke,onNotify:Ae,onMeasureNow:async Ne=>{await Si(a).catch(()=>{});const Je=await fa(a).catch(()=>({})),Le=De=>{const qt=De&&Ke[De]||qe[0]||zo.nexusmind_openai,Ve=Je[qt.id]||qt.defaultKey||"";return{...qt,defaultKey:Ve}};let Oe=(Ze?.models||[]).filter(De=>!De.isDisabled&&De.model).slice(0,8).map(De=>({model:De.model,group:Le(De.group)}));if(Oe.length===0&&Array.isArray(M)&&M.length>0&&(Oe=M.filter(De=>De?.id&&!O.includes(De.id)).slice(0,8).map(De=>{const qt=ea(De,Ke);return{model:De.id,group:Le(qt[0])}})),Oe.length===0&&(Oe=qe.filter(De=>De?.defaultModel).slice(0,8).map(De=>({model:De.defaultModel,group:Le(De.id)}))),Oe.length===0){Ae({type:"error",text:"Nenhum modelo ativo encontrado para medir. Sincronize o cat\xE1logo primeiro."});return}Ne(`Medindo 0/${Oe.length}...`);const et=await uo(a,Oe,(De,qt)=>Ne(`Medindo ${De}/${qt}...`));Ie(et);const ht=Oe.map(De=>et[De.model]).filter(Boolean),zt=ht.filter(De=>De.online&&De.toolCallOk).length,xa=ht.filter(De=>De.errorKind==="auth_error").length;Ae({type:zt>0?"success":"info",text:xa>0?`Medi\xE7\xE3o conclu\xEDda (${Oe.length} modelos): ${zt} aprovados, ${xa} sem chave local.`:`Medi\xE7\xE3o conclu\xEDda para ${Oe.length} modelos (${zt} aprovados).`})}}):W==="agents"?r($t,{models:M,disabledModels:O,modelTests:I,onNotify:Ae,vipPolicy:E,onToggleVipAgent:ha,onFailoverAgent:Ne=>Ut(Ne,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:Fe,hostUI:J,renderModelMark:(Ne,Je)=>tt(n,{model:Ne,groupId:Je,size:16,hostUI:J})}):r(_t,{models:M,disabledModels:O,activeGroups:qe,activeGroupsMap:Ke,isOfflineGroups:it,getModelGroups:ea,modelTests:I,modelQualifications:Y,qualityBench:ke,quarantines:ce,vipPolicy:E,usageByModelCache:j,loadingCatalog:An,token:v!=="connected"?v:"",loadToken:()=>Qt(a),hostUI:J,onToggleModel:cu,onTestSingleModel:zn,onQualifySingleModel:Ti,onSetModelAccessMode:ta,onEnableFilteredBulk:pu,onDisableFilteredBulk:mu,onDisableFreeBulk:gu,onBatchTestVisible:du,onBatchQualifyVisible:lu,onQuickProtectVips:It,onBatchDisableUnavailable:uu,onPullModels:Fn,catalogSnapshot:he,isConnected:_,onCreateGroupKey:Ue,creatingKeyGroup:ue,onSaveGroupLocalSecret:(Ne,Je)=>Te(Ne,Je),savingLocalSecretGroup:V});return fl(n,{title:"NexusMind",icon:"N",statusBadge:gl(n,oe),tabs:X,activeTab:W,onTabChange:Ne=>B(Ne),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:Me,banner:Qe,hostUI:J,children:mt})})()):r("div",{className:"nm-container"},fu()))}a.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:Qp,component:function(){return r(i,{isSettingsCard:!1})}}),a.settingsCards&&a.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const l=new Set,d=new Set,s=async(x,v,g,_)=>{const T=String(x||"").trim().toLowerCase();if(!(!T||d.has(T))){d.add(T);try{const h=dn(),S=aa(),b=Fa();let k=[],w=[];try{const $=localStorage.getItem("nexusmind_cached_models");$&&(k=JSON.parse($));const F=localStorage.getItem("nexusmind_disabled_models");F&&(w=JSON.parse(F))}catch{}const C=await la(a).catch(()=>({byModel:{},sampleSize:0})),A=At(),N=da({catalogModels:k,groups:A,usageByModel:C.byModel,usageSampleSize:C.sampleSize,disabledModels:w,tier:"geral",policy:Sa(),vipPolicy:S,qualityBench:b,quarantines:Gt()});await So(a,A,{agentKeyOrName:x,errorText:v,httpStatus:_,trigger:g,rankingSnapshot:N,vipPolicy:S,qualityBench:b,disabledModels:w,wakeAfter:h.wakeOnFailover,notify:h.notifyOnFailover})}catch(h){console.warn("[NEXUSMIND] Falha no failover em background:",h)}finally{d.delete(T)}}},c=x=>{const v=x?.detail||x||{},g=v.agentKey||v.agente||v.agentName||v.agent_pubkey;if(!g)return;const _=Number(v.httpStatus??v.status??v.statusCode),T=Number.isFinite(_)&&_>=100&&_<=599?_:void 0;s(String(g),String(v.error||v.reason||"orgfy.failover.requested"),"orgfy_event",T)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const x=a?.events||a?.bus;typeof x?.on=="function"&&x.on("orgfy.failover.requested",c)}catch{}let p=null;(()=>{p&&clearInterval(p);const x=dn(),v=Math.max(5,x.pollIntervalSec||12)*1e3;p=setInterval(()=>{if(!dn().enabled)return;const g=pl(a);for(const _ of g)l.has(_.signature)||(l.add(_.signature),s(_.agentKey,_.errorText,"watchdog"))},v),typeof p?.unref=="function"&&p.unref()})(),typeof a?.on=="function"&&a.on("dispose",()=>{p&&(clearInterval(p),p=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const x=a?.events||a?.bus;typeof x?.off=="function"&&x.off("orgfy.failover.requested",c)}catch{}});const m=async(x,v,g=1e4)=>{var _;if(!((_=a?.host)!=null&&_.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const T=performance.now(),h=await a.host.request({url:x,method:"GET",headers:{Authorization:`Bearer ${v}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:g}),S=Math.round(performance.now()-T);let b=null;try{b=h.body?JSON.parse(h.body):null}catch{b=null}return{status:h.status,body:h.body,json:b,latencyMs:S}},u=async(x=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Pt(a).getAccessToken({force:x})},f=async()=>{const x=Pt(a);let v=await u(!1);if(!v)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:x.getState().expired?ra:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const g=async T=>{var h,S,b;const k=performance.now(),w=St(T)?await Ct(a,{getToken:()=>T,sessionManager:x,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await Rt(a,{getToken:()=>T,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),C=Math.round(performance.now()-k);if(w.status==="live"&&w.data){const A=w.data,N=typeof A.balance=="number"?A.balance:null;return{status:N!==null?"active":"partial",source:w.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:C,balanceUsd:N,currency:"USD",accountHolder:A.username||A.email||null,role:A.role||null}}return{status:((h=w.error)==null?void 0:h.http_status)===401?"unauthorized":"error",httpStatus:((S=w.error)==null?void 0:S.http_status)??null,error:((b=w.error)==null?void 0:b.message)||"Erro ao consultar perfil"}};let _=await g(v);if(!St(v)&&(!_||_.httpStatus===401)){const T=await u(!0);T&&T!==v&&(v=T,_=await g(v))}return _&&(_.status==="active"||_.status==="partial")?_:{status:"unavailable",source:"live_api_error",httpStatus:_?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:_?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((e=a.decisions)!=null&&e.registerProvider)try{const x=a.decisions.registerProvider(Ji(a,At()));a.on&&typeof x=="function"&&a.on("dispose",()=>{try{x()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(x){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",x)}if((t=a.agents)!=null&&t.addInstructions)try{a.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(x){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",x)}if((o=a.agents)!=null&&o.addTool)try{a.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(x,v,g)=>{const _=g?.group||"all",T=At(),h=Object.entries(T).filter(([N,$])=>_==="all"||N===_||$.platformKey===_),S={},b=new Map;await Promise.all(h.map(async([N,$])=>{var F,G,q,L;const M=performance.now(),K=$.defaultKey||await ga(a,$.id||N);if(!K){S[N]={status:"disabled",reason:$.disabledReason||"Sem chave ativa configurada"};return}try{const O=await m(`${at}/models`,K,1e4);if(O.status<200||O.status>=300){const I=((G=(F=O.json)==null?void 0:F.error)==null?void 0:G.message)||((q=O.json)==null?void 0:q.message)||`HTTP ${O.status}`;S[N]={status:"error",httpStatus:O.status,error:I,latencyMs:O.latencyMs};return}const Z=Array.isArray((L=O.json)==null?void 0:L.data)?O.json.data:[];S[N]={status:"operational",httpStatus:O.status,latencyMs:O.latencyMs,totalModels:Z.length};for(const I of Z){const D=I?.id;if(!D)continue;const Y=b.get(D);Y?(Y.groups.includes(N)||Y.groups.push(N),Y.latencyMs=Math.min(Y.latencyMs,O.latencyMs)):b.set(D,{id:D,displayName:I.display_name||D,group:N,groups:[N],platform:$.platformKey,baseUrl:at,status:"active",latencyMs:O.latencyMs,createdAt:I.created_at??I.created??null})}}catch(O){const Z=Math.round(performance.now()-M);S[N]={status:"error",httpStatus:null,error:O?.message||String(O),latencyMs:Z}}}));const k=Array.from(b.values()).sort((N,$)=>N.id.localeCompare($.id)),w=Object.values(S),C=w.some(N=>N.status==="error"),A=w.length===0||w.every(N=>N.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:A?"error":C?"degraded":"operational",filter:_,totalGroups:h.length,groups:S,totalModels:k.length,models:k},null,2)}}),a.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(x,v)=>{const g=At(),_={};let T=0,h=0;const[,S]=await Promise.all([Promise.all(Object.entries(g).map(async([C,A])=>{var N,$,F,G;const q=performance.now(),L=A.defaultKey||await ga(a,A.id||C);if(!L){_[C]={groupName:A.groupName,platform:A.platformKey,status:"disabled",reason:A.disabledReason||"Sem chave ativa configurada"};return}try{const M=await m(`${at}/models`,L,1e4);if(M.status>=200&&M.status<300){const K=Array.isArray((N=M.json)==null?void 0:N.data)?M.json.data.length:0;_[C]={groupName:A.groupName,platform:A.platformKey,status:"operational",httpStatus:M.status,latencyMs:M.latencyMs,activeModels:K,defaultModel:A.defaultModel},T+=M.latencyMs,h++}else{const K=((F=($=M.json)==null?void 0:$.error)==null?void 0:F.message)||((G=M.json)==null?void 0:G.message)||`HTTP ${M.status}`;_[C]={groupName:A.groupName,platform:A.platformKey,status:"error",httpStatus:M.status,error:K,latencyMs:M.latencyMs}}}catch(M){const K=Math.round(performance.now()-q);_[C]={groupName:A.groupName,platform:A.platformKey,status:"offline",httpStatus:null,error:M?.message||String(M),latencyMs:K}}})),f()]),b=h>0,k=h>0?Math.round(T/h):null,w=h===Object.keys(g).length?"operational":h>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:b,status:w,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:k,activeGroupsCount:`${h}/${Object.keys(g).length}`,groups:_,syncedWithHarness:!0,quota:S},null,2)}}),a.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(x,v,g)=>{const _=await ro(a,At(),{tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free),avoid_free:g?.avoid_free!==!1,max_probes:typeof g?.max_probes=="number"?g.max_probes:void 0});return JSON.stringify(_,null,2)}}),a.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(x,v,g)=>{const _=await Gi(a,At(),{agente:String(g?.agente||""),tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free)});return JSON.stringify(_,null,2)}}),a.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(x,v,g)=>{const _=g?.tier||"geral",T=g?.avoid_free!==!1,h=Math.max(1,Math.min(50,Number(g?.limit||15))),S=await la(a),b={},k=At();if(g!=null&&g.live_probe){const N=await ro(a,k,{tier:_==="geral"?"tier2_balanced":_,avoid_free:T,max_probes:6});for(const $ of N.ranking)b[$.model]={status:$.online?"ok":"error",latency:$.latencyMs??void 0,errorMsg:$.error}}let w=[];try{const N=localStorage.getItem("nexusmind_cached_models");N&&(w=JSON.parse(N))}catch{}const C=Sa(),A=da({catalogModels:w,groups:k,usageByModel:S.byModel,usageSampleSize:S.sampleSize,liveProbes:b,tier:_,avoidFree:C.forceFree?!1:T,policy:C});return await _r(a,A),JSON.stringify({...A,models:A.models.slice(0,h)},null,2)}}),a.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(x,v,g)=>{const _=await la(a);let T=[];try{const C=localStorage.getItem("nexusmind_cached_models");C&&(T=JSON.parse(C))}catch{}const h=aa(),S=Fa(),b=At(),k=da({catalogModels:T,groups:b,usageByModel:_.byModel,usageSampleSize:_.sampleSize,tier:"geral",policy:Sa(),vipPolicy:h,qualityBench:S,quarantines:Gt()}),w=await So(a,b,{agentKeyOrName:String(g?.agente||""),errorText:g!=null&&g.erro?String(g.erro):void 0,trigger:"tool",rankingSnapshot:k,vipPolicy:h,qualityBench:S,wakeAfter:g?.wake!==!1,notify:!0});return JSON.stringify(w,null,2)}}),a.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(x,v,g)=>{const _=At(),T=Object.values(_),h=_.nexusmind_openai||T[0]||zo.nexusmind_openai,S=(Array.isArray(g?.modelos)&&g.modelos.length>0?g.modelos.map(String):T.filter(k=>k.enabled!==!1).map(k=>k.defaultModel)).slice(0,8).map(k=>({model:k,group:_[ea(k)[0]]||h})),b=await uo(a,S);return JSON.stringify({tested:S.length,results:b},null,2)}}),a.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(x,v,g)=>{let _=aa();return g?.action==="set_model_mode"&&g!=null&&g.model&&g!=null&&g.mode?(_=Uo(_,String(g.model),g.mode),await no(a,_)):g?.action==="toggle_vip_agent"&&g!=null&&g.agent&&(_=qo(_,String(g.agent)),await no(a,_)),JSON.stringify(_,null,2)}}),a.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(x,v,g)=>{const _=String(g?.action||"status");if(_==="reset_circuits")return JSON.stringify(await Ii(a),null,2);if(_==="metrics")return JSON.stringify(await oo(a),null,2);const[T,h]=await Promise.all([Do(a),oo(a)]);return JSON.stringify({health:T,metrics:h},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(x){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",x)}}export{Ga as ALL_USAGE_TREND_METRICS,Zd as ANTHROPIC_ONLY_CLAUDE,eu as ANTIGRAVITY_ONLY_CLAUDE,Kt as BRAND_DISPLAY_NAMES,zo as CANONICAL_GROUPS,Is as CATALOG_POLL_INTERVAL_MS,Ed as CATALOG_SCHEMA_VERSION,$s as CATALOG_STALE_MS,Ul as CHANNEL_MONITOR_CACHE_PREFIX,El as CHANNEL_MONITOR_DEFAULT_BASE_URL,ql as CHANNEL_MONITOR_RANGES,Ro as DECISION_CONTEXT_MAX_CHARS,cs as DEFAULT_ACCOUNT_LABEL,yn as DEFAULT_MODELS_FILTER_STATE,qr as DEFAULT_PAGE_SIZE,us as DEFAULT_TOKEN_LIFETIME_SEC,vl as DEFAULT_WORKSPACE_SECTION,Il as FILTER_BAR_CSS,Cl as FILTER_SEARCH_DEBOUNCE_MS,lt as GATEWAY_ANTHROPIC_BASE_URL,La as GATEWAY_GEMINI_NATIVE_BASE_URL,at as GATEWAY_OPENAI_BASE_URL,ki as GOOSE_MAX_MODELS_PER_GROUP,Jp as GOOSE_SECRETS_MERGE_PY,Mr as HOST_UI_AUDIT,an as ICON_ACTION_CSS,Wn as LOCAL_ROUTER_BASE_URL,yi as LOCAL_ROUTER_DEFAULT_BASE_URL,Cn as LOCAL_ROUTER_PROVIDER_ID,Ku as MCP_EMPTY_HEALTH_MESSAGE,xt as MCP_SESSION_EXPIRED_MESSAGE,Da as MISSING_LOCAL_SECRET_WARNING,sd as MODELS_FILTERS_STORAGE_KEY,ld as MODELS_METRICS_CACHE_TTL_MS,md as MODELS_SORT_OPTIONS,ri as MODELS_TAB_BULK_ACTIONS,Cd as MODELS_TAB_CSS,mr as MODEL_CATALOG_STORAGE_KEY,Ko as NEXUSMIND_API_BASE_URL,wi as NEXUSMIND_AUTH_JSON_PATHS,qn as NEXUSMIND_CACHE_PREFIX,gs as NEXUSMIND_MCP_API_URL,Fu as NEXUSMIND_MCP_ENDPOINT,un as NEXUSMIND_RECHARGE_URL,hi as NEXUSMIND_THEME_CSS,ls as OAUTH_TOKEN_URL,Sr as OFFICIAL_ARTWORK,Yp as OFFICIAL_ENDPOINTS,Ht as OVERVIEW_SEMANTIC_COLORS,od as OVERVIEW_TAB_CSS,Nl as PAGE_SIZE_OPTIONS,Ms as PERSIST_GROUP_SECRETS_PY,zs as PI_RESTART_NOTICE,sr as PLATFORM_PRESENTATION_MAP,ds as PROACTIVE_REFRESH_MARGIN_SEC,Xs as ROUTING_RANKING_CSS,fn as ROUTING_SUBSECTIONS,Io as SEMANTIC_HEX_ALLOWLIST,ra as SESSION_EXPIRED_MESSAGE,Xn as SESSION_FILE_PATHS,za as SESSION_ID_PREFIX,na as UNATTRIBUTED_AGENT,ii as USAGE_PERIOD_OPTIONS,Li as VIP_TIER_GROUP_MAP,qd as VIRTUAL_TIER_SPECS,ur as accountGroupsToMap,ei as aggregateMoneyDistribution,so as aggregateUsageByAgent,xs as aggregateUsageLogsByApiKey,bs as aggregateUsageLogsByGroup,ys as aggregateUsageLogsByModel,Zp as apply,Gi as applyBestModelToAgent,En as applyQuickVipPreset,Ui as applyVipLaddersToControlPlane,Cs as buildAccountGroupsFromApi,bi as buildAuthEnvVars,Vl as buildChannelModelMatrixGrid,Ka as buildChannelMonitorQuery,en as buildDailyUsageCacheKey,Ns as buildDynamicSyncProviders,Hp as buildGooseProviderConfigs,Es as buildGooseProvidersPayload,td as buildGroupHealthRows,da as buildModelRankingSnapshot,Xd as buildPiCatalog,Ds as buildPiCatalogJson,Vd as buildRealPiCatalogModel,Jd as buildRouterCatalogProvider,Kd as buildThinkingLevelMapFromMetadata,hl as buildV3ShellTabs,Hd as buildVirtualTierEntries,Al as buildVisiblePageNumbers,bo as catalogGroupsToAccountGroups,ka as classifyGatewayError,xd as classifyModelCostBucket,Bd as classifyModelType,Ip as clearModelsMetricsCache,Yr as computeAverageDailySpend,Zr as computeBalanceRunway,Ls as computeCatalogDiff,hr as computeCatalogHash,ui as computeCostBarValue,Ml as computePagination,io as computePercentile,_n as computePeriodDelta,$a as computeTodayDeltaVsAverage,oi as countActiveSecondaryFacets,xn as countAgentsByModelFromSnapshot,er as createAccountSessionManager,Ts as createAndPersistGroupKey,Ll as createAutopilotFailoverTabComponent,Sl as createDevShowcaseTabComponent,Rn as createInitialResourceState,Dl as createLocalRouterTabComponent,Us as createModelCatalogService,Ys as createModelRankingTabComponent,Nd as createModelsTabComponent,ol as createNexusMindAgentsTabComponent,Rt as createNexusMindApiClient,Ji as createNexusMindDecisionProvider,Ct as createNexusMindMcpClient,id as createOverviewTabComponent,Jl as createQualityTabComponent,Ql as createRoutingTabComponent,Ur as createTrendAreaChartComponent,wl as createTrendMultiplesChartComponent,Dd as createUsageTabComponent,ml as deriveGatewayHealth,fo as deriveProviderIdForGroup,qa as detectHostBrandIcons,pr as diffNewLocalSecrets,or as enumerateDateRange,So as executeAgentFailover,co as extractAccountIdentity,As as extractActiveGroupSecrets,jn as extractAgentFromSessionId,lo as extractHttpStatusFromText,Pd as extractModelStats,Fd as extractTrendPoints,Ei as extractVipLaddersFromControlPlane,Wr as fetchChannelMonitorBundle,Bl as fetchChannelMonitorDimensions,Kl as fetchChannelMonitorErrors,jl as fetchChannelMonitorMatrix,Kr as fetchChannelMonitorModels,Rl as fetchChannelMonitorSnapshot,fi as fetchUsageAboveFold,mi as fetchUsageAboveFoldViaMcp,vi as fetchUsageBelowFold,gi as fetchUsageBelowFoldViaMcp,Ep as fetchUsageTabBundle,Up as fetchUsageTabBundleViaMcp,Gr as formatAvailabilityPct,Ta as formatBlockErrorMessage,Os as formatCatalogDiffBanner,vn as formatCompactTokensPtBr,Aa as formatCurrencyPtBr,Go as formatDataAge,Xr as formatDayMonthLongPtBr,Vr as formatErrorRatePct,Fr as formatFailoverErrorDisplay,yd as formatHiddenDisabledNotice,Zt as formatIntegerPtBr,ut as formatLatencyMs,hn as formatLatencyPtBr,Gl as formatMatrixChannelLabel,vd as formatModelCostPerMillionPtBr,hd as formatModelLatencyP50PtBr,fd as formatModelSpend30dPtBr,gd as formatModelUsageSubtext,Ao as formatPercentPtBr,Xu as formatRateMultiplier,gn as formatRelativeAge,Bn as formatResourceStatusLabel,Gn as formatTelemetryErrorCause,ks as formatTruncationNotice,ft as formatUsageCostUsd,Ja as formatUsageCountPtBr,Td as formatUsageDateTimeShort,di as formatUsageDurationMs,vt as formatUsageErrorTag,Jt as formatUsageNumber,To as formatUsagePeriodLabelPtBr,Ha as formatUsagePluralWord,Mt as formatUsageTokens,Or as formatUsdPtBr,Pt as getAccountSessionManager,Yd as getActiveAccountGroups,fr as getActiveCatalogSnapshot,At as getActiveGroupsMap,Ws as getCachedOfficialBrandSvg,xi as getGroupCatalog,Ia as getModelAccessMode,ea as getModelGroups,ni as getModelsMetricsCacheEntry,dr as getOfflineFallbackGroups,go as getPlatformPresentation,jt as getTodayDateKey,Id as groupUsageErrorsByStatus,sa as groupsWithModels,ud as hasActiveModelsFilters,Si as hydrateCanonicalGroupKeys,kt as inferCanonicalGroupForModel,Xp as inject,Nn as isChatCatalogModel,_l as isDevShowcaseEnabled,Ho as isLocalRouterTierModel,Wo as isMcpToken,wa as isMcpUnauthorizedError,Yt as isUsableApiKeySecret,ts as isUsageLogError,oa as isVipAgent,cr as loadAccountGroups,el as loadAgentUsage30dFromMcp,la as loadGatewayUsageByModel,_s as loadLocalGroupHealth,ad as loadOverviewData,Qt as loadPersistedAccountToken,Tl as loadPersistedFilters,Gt as loadQuarantines,Ri as loadVipLaddersFromControlPlane,aa as loadVipPolicy,Xa as mapResourceStateToDataAge,zd as mergeApiKeysWithUsage,Wl as mergeModelsWithQualityBench,yo as modelsByGroup,ja as nextTrendGradientId,br as normalizeMcpCatalogPayload,fs as normalizeMcpErrorMessage,Lt as normalizePlatformKey,Qr as normalizeTrendPoints,ar as parseMcpToolResponse,qi as parseVipLadderInput,vo as persistLocalGroupSecrets,_r as persistModelRankingSnapshot,cl as pickFailoverCandidate,Sd as prepareModelsList,kr as priceOf,dl as quarantineModel,pa as rateToPercent,fa as readAllLocalGroupKeys,vs as readCachedDailyUsageCurve,pp as readCachedOverviewSnapshot,pi as readCachedUsageTabBundle,Yn as readPrivateSessionFile,Lr as releaseQuarantine,fl as renderAppShell,xl as renderAreaChart,cn as renderBarList,tt as renderBrandIcon,Nr as renderDataAge,Nt as renderEmptyState,zl as renderFilterBar,gl as renderGatewayHealthPill,nt as renderIconAction,Cr as renderIconActionGroup,pn as renderKpiTile,Ra as renderMetricChip,Fl as renderPaginationBar,Xl as renderRoutingSubnav,ua as renderSkeleton,bl as renderSparkline,yl as renderStatusBorder,ms as resetAccountSessionManager,Qn as resolveAccountDisplayLabel,Hl as resolveAggregateStatus,Ca as resolveBrandFromModelOrPlatform,ga as resolveGroupKey,nn as resolveHostUI,Ad as resolveLocalTimezone,jd as resolveModelApiOverride,bd as resolveModelCostPerMillionUsd,kd as resolveModelQualityInfo,wd as resolveModelRowStatus,Rd as resolvePiApiAndBaseUrl,li as resolvePreviousUsagePeriodRange,rs as resolveQualityProbeEndpoint,kn as resolveShortGroupLabel,Va as resolveUsagePeriodRange,uo as runBatchQualityBench,Jn as runModelQualityProbe,tn as runWithConcurrencyLimit,Ye as sanitizeDisplayModelName,dd as sanitizeModelsFilterState,$l as savePersistedFilters,ji as saveVipLadderToControlPlane,no as saveVipPolicy,pl as scanLiveAgentErrors,jo as scoreModelForTier,rr as seedCachedDailyUsageCurve,ro as selectBestModelByTier,Qd as selectTopGooseModelsByGroup,_i as setActiveAccountGroups,ho as setActiveCatalogSnapshot,Uo as setModelAccessMode,pd as setModelsMetricsCacheEntry,St as shouldUseMcp,Ki as sliceDecisionContext,lr as slugifyGroupSegment,si as toggleUsageTrendMetric,qo as toggleVipAgent,Xi as unwrapApiEnvelope,ti as wrapHostContextForChannelMonitor,Jr as writeCachedOverviewSnapshot,Jo as writePrivateSessionData};
