const Kd="127.0.0.1",Gd=`http://${Kd}:4199`,Wd="~/.buzz/.scratch/router-telemetry.jsonl";function It(t){if(!t)return null;try{return JSON.parse(t)}catch{return null}}async function yt(t,e){var a;if(!((a=t?.host)!=null&&a.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(e)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await t.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function Fo(t){try{const{stdout:e}=await yt(t,["--health-json"]),a=It(e),o=a?.body;return a!=null&&a.ok&&a?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:a?.error||"Roteador local offline na porta 4199"}}catch(e){return{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:e?.message||"Roteador local offline na porta 4199"}}}async function Ya(t){var e;try{const{stdout:a}=await yt(t,["--metrics-json"]),o=It(a),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((e=t?.host)==null?void 0:e.readFile)=="function")for(const a of[Wd,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await t.host.readFile(a);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(u=>u.trim().length>0).slice(-300),r=[];for(const u of n){const f=It(u);f&&r.push(f)}const i=r.filter(u=>Number(u.status)===200).length,l=r.filter(u=>Number(u.status)===200&&Number(u.hop)>0).length,d=r.map(u=>Number(u.latency_ms||0)).filter(u=>u>0).sort((u,f)=>u-f),s=d.length>0?d[Math.floor(d.length/2)]:0,c={},m={},p={};for(const u of r){const f=String(u.requested_model||"unknown");if(c[f]=(c[f]||0)+1,u.actual_model){const b=`${u.actual_model} (${u.provider||"nexusmind"})`;m[b]=(m[b]||0)+1}for(const b of u.failed_attempts||[]){const h=`${b.model} HTTP ${b.status}`;p[h]=(p[h]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:l,p50_latency_ms:s,by_tier:c,by_model:m,absorbed_errors:p,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}async function bi(t){try{const{stdout:e}=await yt(t,["--reset-circuits"]),a=It(e),o=a?.body;return a!=null&&a.ok&&a?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:a?.error||"Falha ao limpar circuitos."}}catch(e){return{ok:!1,message:e?.message||"Roteador local n\xE3o respondeu."}}}async function Vd(t){try{const{code:e}=await yt(t,["--start-daemon"]);if(e!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${e}).`};await new Promise(o=>setTimeout(o,900));const a=await Fo(t);return a.online?{ok:!0,message:`Roteador Local v${a.version||"2.0"} ativo na porta 4199 (PID ${a.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(e){return{ok:!1,message:`Erro ao iniciar roteador: ${e?.message||String(e)}`}}}async function Hd(t){try{const{code:e}=await yt(t,["--stop-daemon"]);return e===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao parar roteador: ${e?.message||String(e)}`}}}async function xi(t){try{const{code:e,stdout:a}=await yt(t,["--register-provider"]);return e===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${e}): ${a.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao registrar provedor: ${e?.message||String(e)}`}}}async function Jd(t,e={}){try{const a=["--discover-and-eval","--max-models",String(e.maxModels??80)];e.force&&a.push("--force");const{code:o,stdout:n}=await yt(t,a),r=It(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(a){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${a?.message||String(a)}`}}}async function Xd(t){try{const{code:e,stdout:a}=await yt(t,["--install-launchagent"]),o=It(a);return e===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${e?.message||String(e)}`}}}async function ki(t,e){const a=Date.now();try{const{stdout:o}=await yt(t,["--probe-tier",e]),n=It(o),r=n?.headers||{};return{tier:e,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-a),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:e,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-a,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function Qd(t,e){const a=Date.now(),{stdout:o}=await yt(t,["--probe-quality-tier",e]),n=It(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-a,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-a),error:n.error?String(n.error):void 0}}async function wi(t,e,a){try{const{code:o,stdout:n}=await yt(t,["--set-tier-ladder",e,JSON.stringify(a)]),r=It(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${e} (${a.length} modelo${a.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function Zd(t,e){try{const{code:a,stdout:o}=await yt(t,["--clear-tier-ladder",e]),n=It(o);return a===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${e} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${a}).`}}catch(a){return{ok:!1,message:`Erro ao restaurar tier: ${a?.message||String(a)}`}}}async function Yd(t,e,a){try{const{code:o,stdout:n}=await yt(t,["--qualify-model",e,a]),r=It(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||e),provider:String(r.provider||a),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:e,provider:a,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:e,provider:a,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const _i={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},Si=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],Ci="nexusmind_vip_policy_v1",eu="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",zn=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],Eo=["OrgFy Iris","OrgFy Bento","Conselho *"],$n=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],In={version:1,vipModels:[...zn],blockedModels:[],vipAgentPatterns:[...Eo],vipFallbackChain:[...$n],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function bt(t){return String(t||"").trim().toLowerCase()}function st(t){const e=new Set,a=[];for(const o of t){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();e.has(r)||(e.add(r),a.push(n))}return a}function tu(t,e){const a=bt(t);return a?e==="nexusmind_anthropic"?!0:a==="gpt-6.1-terra"||a.startsWith("claude-opus")||a.startsWith("claude-sonnet-5")||a==="claude-sonnet-4-6"||a.startsWith("gpt-6")||a.startsWith("gpt-5"):!1}function Zt(){var t,e,a,o;try{const n=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Ci);if(!n){const i=[];try{const l=(o=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:o.call(a,"nexusmind_routing_policy");if(l){const d=JSON.parse(l);Array.isArray(d?.autoAssignBlocked)&&i.push(...d.autoAssignBlocked.map(String))}}catch{}return{...In,blockedModels:st(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?st(r.vipModels):[...zn],blockedModels:Array.isArray(r?.blockedModels)?st(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?st([...r.vipAgentPatterns,"OrgFy Bento"]):[...Eo],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?st(r.vipFallbackChain):[...$n],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?st(r.explicitAutoOverrides):[]}}catch{return{...In}}}async function eo(t,e,a){var o,n,r,i;const l={version:1,vipModels:st(e.vipModels||[]),blockedModels:st(e.blockedModels||[]),vipAgentPatterns:st(e.vipAgentPatterns||Eo),vipFallbackChain:st(e.vipFallbackChain||$n),autoProtectAnthropic:e.autoProtectAnthropic!==!1,explicitAutoOverrides:st(e.explicitAutoOverrides||[])};let d=Array.isArray(a)?st(a):[];if(!Array.isArray(a))try{const u=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(u){const f=JSON.parse(u);Array.isArray(f)&&(d=st(f.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,Ci,JSON.stringify(l))}catch{}const s={updatedAt:new Date().toISOString(),vipModels:l.vipModels,blockedModels:st([...l.blockedModels,...d]),disabledModels:d,vipPolicy:l},c=JSON.stringify(s,null,2)+`
`,m=t?.host;let p=!1;if(typeof m?.writeFile=="function")try{await m.writeFile(eu,c),p=!0}catch{}if(!p&&typeof m?.spawn=="function")try{const u=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await m.spawn("python",{args:[u]})).exited}catch{}}function Yt(t,e=In){const a=bt(t);if(!a)return!1;for(const o of e.vipAgentPatterns||Eo){const n=bt(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(a.startsWith(r)||a.includes(r)))return!0}else if(a===n||a.includes(n))return!0}}return!1}function va(t,e,a,o){const n=bt(t);return!n||(o||[]).some(r=>bt(r)===n)||(a.blockedModels||[]).some(r=>bt(r)===n)?"blocked":(a.explicitAutoOverrides||[]).some(r=>bt(r)===n)?"auto":(a.vipModels||[]).some(r=>bt(r)===n)||a.autoProtectAnthropic&&e==="nexusmind_anthropic"?"vip":"auto"}function Do(t,e,a){const o=bt(e),n=d=>(d||[]).filter(s=>bt(s)!==o),r=n(t.vipModels),i=n(t.blockedModels),l=n(t.explicitAutoOverrides);return a==="vip"?r.push(e):a==="blocked"?i.push(e):l.push(e),{...t,vipModels:st(r),blockedModels:st(i),explicitAutoOverrides:st(l)}}function Pn(t,e){let a={...t,autoProtectAnthropic:!0,vipModels:st([...t.vipModels,...zn])};for(const o of e||[])tu(o.id,o.primaryGroup)&&(a=Do(a,o.id,"vip"));return a}function Oo(t,e){const a=String(e||"").trim();if(!a)return t;const o=bt(a);return(t.vipAgentPatterns||[]).some(n=>bt(n)===o)?{...t,vipAgentPatterns:t.vipAgentPatterns.filter(n=>bt(n)!==o)}:{...t,vipAgentPatterns:st([...t.vipAgentPatterns,a])}}function Lo(t){if(!Array.isArray(t))return[];const e=new Set,a=[];for(const o of t){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;e.has(i)||(e.add(i),a.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return a}function Ni(t){const e=(t&&typeof t=="object"?t.tierFallbackGroups:null)||{};return{"tier/vip-iris":Lo(e["group/vip-iris"]),"tier/diretoria":Lo(e["group/vip-leadership"]),manualTierGroups:Array.isArray(t?.manualTierGroups)?t.manualTierGroups.map(String):[],updatedAt:typeof t?.updatedAt=="string"?t.updatedAt:void 0}}function Mi(t,e,a){const o=t&&typeof t=="object"?{...t}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Lo(a).map(l=>({...l,manual:!0}));n[e]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(e),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function Ai(t,e){const a=String(t||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of a){let i=r,l="";const d=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(d)i=d[1].trim(),l=d[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,m]=r.split("@",2);i=c.trim(),l=m.trim()}if(!i)continue;l||(l=String(e(i)||"nexusmind_openai").trim()),l.startsWith("nexusmind_")||(l=`nexusmind_${l}`);const s=i.toLowerCase();o.has(s)||(o.add(s),n.push({model:i,provider:l,manual:!0}))}return n}async function Ti(t){const e=t?.host;if(typeof e?.readFile=="function")for(const a of Si)try{const o=await e.readFile(a);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof e?.spawn=="function")try{const a=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await e.spawn("python",{args:[a],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function zi(t){const e=await Ti(t);return e?Ni(e):null}async function $i(t,e,a){const o=_i[e],n=Lo(a).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${e}.`,groupKey:o};const r=t?.host;if(typeof r?.spawn=="function"){const i=await wi(t,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await Ti(t)||{},l=Mi(i,o,n);return await r.writeFile(Si[1],JSON.stringify(l,null,2)+`
`),{ok:!0,message:`Escada ${e} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const qo=48e3;function Ii(t,e=qo){const a=String(t??""),o=Math.max(256,Math.floor(Number(e)||qo));if(a.length<=o)return a;const n=p=>`

[... ${p} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(a.length),i=Math.max(64,o-r.length),l=Math.floor(i*.4),d=i-l,s=Math.max(0,a.length-l-d),c=n(s),m=a.slice(0,l)+c+a.slice(a.length-d);return m.length<=o?m:m.slice(0,o)}function Ot(t){const e=String(t||"").trim().toLowerCase();return e.includes(":free")||e.includes("-free")||e.includes("/free")||e.endsWith("free")||e.startsWith("pol/")||e.startsWith("pollinations/")}function ct(t){const e=String(t||"").trim().toLowerCase();return e?e==="haiku"||e==="flash"||e==="nex-n2-pro"||e==="grok-4.5"||e==="grok-4.5-latest"||e.startsWith("pol/")||e.startsWith("pollinations/")||e.includes("pol/community/")||e.includes("pollinations/community/")||e.includes("gemini-3.8-flash-medium")||e.includes("gemini-4-hydrogen-medium")||e.includes("mistral-large-4-1t-a52b")||e.includes("gemini-3-pro-low")||e.includes("gemini-3-pro-high")||e.includes("claude-sonnet-5-5")||e.includes("claude-opus-5-5")||e.includes("minimax-m3.1-flash")||e.startsWith("auto/")||e.includes("tab_flash")||e.includes("tab_jump")||e.includes("autocomplete")||e.includes("fim-")||e.includes("embedding")||e.includes("rerank")||e.includes("whisper")||e.includes("tts")||e.includes("imagen")||e.includes("-image")||e.includes("dall-e")||e.includes("moderation")||e.includes("safety-guard")||e.endsWith(":batch"):!0}function Uo(t,e){const a=String(t||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(a)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(a)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(a)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(a)&&(o=58),e==="decision"||e==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(a)?n=95:/(sonnet|mistral-large)/.test(a)?n=70:/(opus|thinking|r1)/.test(a)&&(n=35):e==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(a)?n=95:/(pro|opus|flash)/.test(a)&&(n=75):e==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(a)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(a)?n=82:/(nano|tiny|mini|lite)/.test(a)&&(n=25):e==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(a)?n=98:/(sonnet|pro|grok-4)/.test(a)&&(n=75)),{capability:o,tierMatch:n}}function au(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_disabled_models");if(!a)return new Set;const o=JSON.parse(a);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function Pi(t,e,a){const o=t?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=a.platformKey==="anthropic"||a.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":a.defaultKey,Authorization:`Bearer ${a.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${a.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},l=Date.now();try{const d=n?{model:e,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:e,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},s=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(d),timeoutMs:9e3}),c=Date.now()-l;return s?.status>=200&&s?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${s?.status??"err"}`}}catch(d){return{online:!1,latencyMs:Date.now()-l,error:String(d?.message||d).slice(0,100)}}}async function to(t,e,a={}){var o,n;const r=a.tier||"tier2_balanced";let i={};try{const v=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");v&&(i=JSON.parse(v)||{})}catch{}const l=!!a.is_vip,d=l?!1:a.prefer_free!==void 0?!!a.prefer_free:!!i.forceFree,s=l?!0:a.avoid_free!==!1&&!d,c=Math.max(1,Math.min(8,Number(a.max_probes||5))),m=au(),p=new Set((i.autoAssignBlocked||[]).map(v=>String(v||"").trim().toLowerCase()).filter(Boolean)),u=new Set([...(a.exclude_models||[]).map(v=>String(v||"").trim().toLowerCase()).filter(Boolean),...p]),f=t?.host,b=new Map;if(typeof f?.request=="function"&&await Promise.all(Object.values(e).filter(v=>!!v.defaultKey).map(async v=>{try{const S=await f.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${v.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(S?.status>=200&&S?.status<300&&S!=null&&S.body){const x=JSON.parse(S.body);for(const k of Array.isArray(x?.data)?x.data:[]){const y=String(k?.id||"").trim();!y||ct(y)||m.has(y)||u.has(y.toLowerCase())||b.has(y)||b.set(y,{id:y,group:v})}}}catch{}})),b.size===0)for(const v of Object.values(e))!m.has(v.defaultModel)&&!u.has(v.defaultModel.toLowerCase())&&b.set(v.defaultModel,{id:v.defaultModel,group:v});let h=Array.from(b.values());if(d){const v=h.filter(S=>Ot(S.id));v.length>0&&(h=v)}else if(s){const v=h.filter(S=>!Ot(S.id));v.length>0&&(h=v)}const g=h.map(v=>{const{capability:S,tierMatch:x}=Uo(v.id,r),k=x*.65+S*.35;return{...v,capability:S,tierMatch:x,preScore:k}}).sort((v,S)=>S.preScore-v.preScore).slice(0,c),w=await Promise.all(g.map(async v=>{const S=await Pi(t,v.id,v.group),x=r==="decision"||r==="tier1_fast"?8:3.5,k=S.latencyMs!==null?Math.min(35,S.latencyMs/1e3*x):35,y=S.online?Number((v.preScore-k).toFixed(2)):-1;return{model:v.id,group:v.group.id,platform:v.group.platformKey,tierMatch:v.tierMatch,capabilityScore:v.capability,latencyMs:S.latencyMs,combinedScore:y,online:S.online,isFree:Ot(v.id),error:S.error}}));w.sort((v,S)=>v.online!==S.online?v.online?-1:1:S.combinedScore!==v.combinedScore?S.combinedScore-v.combinedScore:(v.latencyMs??999999)-(S.latencyMs??999999));const _=w.find(v=>v.online)||null;return{ok:!!_,tier:r,selectedModel:_?.model||null,selectedGroup:_?.group||null,selectedPlatform:_?.platform||null,selectedLatencyMs:_?.latencyMs??null,selectedScore:_?.combinedScore??null,candidatesTested:w.length,ranking:w,message:_?`Melhor modelo para '${r}': ${_.model} (${_.group}, ${_.latencyMs}ms, score ${_.combinedScore}).`:`Nenhum dos ${w.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function Fi(t,e,a){var o,n,r;const i=a.is_vip??Yt(a.agente,Zt()),l=await to(t,e,{...a,is_vip:i});if(!l.ok||!l.selectedModel)return{...l,applied:!1,agentKey:null,previousModel:null};const d=t?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...s.running||[],...s.agents||[]],m=String(a.agente||"").trim().toLowerCase(),p=c.find(b=>String(b?.key||"").toLowerCase()===m||String(b?.name||"").toLowerCase()===m||String(b?.name||"").toLowerCase().includes(m));if(!p||typeof d?.save!="function")return{...l,applied:!1,agentKey:p?.key||null,previousModel:((n=p?.config)==null?void 0:n.model)||null,message:`${l.message} (Agente '${a.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const u=((r=p?.config)==null?void 0:r.model)||null,f={...p.config&&typeof p.config=="object"?p.config:{},model:l.selectedModel,provider:l.selectedGroup||"nexusmind_antigravity"};return await d.save(p.key,{config:f}),{...l,applied:!0,agentKey:p.key,previousModel:u,message:`Agente '${p.name||p.key}' atualizado de '${u||"padr\xE3o"}' para '${l.selectedModel}' (${l.selectedGroup}, ${l.selectedLatencyMs}ms).`}}const Ei="nexusmind_decisions_config_v1",ou="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function Fn(t){var e,a;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,Ei);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),l=i&&!ct(i)?i:o.primaryModel,d=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(m=>String(m||"").trim()).filter(m=>!!m&&!ct(m)&&m!=="gpt-6.1-terra"&&m!=="grok-4.1-fast"):[],s=d.length>0?d:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:l,fallbackModels:s,autoRankFallback:c}}catch{return o}}function nu(t,e){var a,o;try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,Ei,JSON.stringify(e))}catch{}try{const n=t?.host;typeof n?.writeFile=="function"&&n.writeFile(ou,JSON.stringify(e,null,2))}catch{}}function Di(t,e,a){const o=String(t||"").toLowerCase(),n=Object.values(e),r=i=>n.find(l=>l.platformKey===i&&l.defaultKey)||n.find(l=>l.platformKey===i);if(o.includes("grok")){const i=e.nexusmind_grok||r("grok");if(i)return i}if(o.includes("claude")){const i=e.nexusmind_anthropic||r("anthropic");if(i)return i}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const i=e.nexusmind_antigravity||r("antigravity");if(i)return i}if(o.includes("gemini")){const i=e.nexusmind_gemini||r("gemini")||e.nexusmind_antigravity||r("antigravity");if(i)return i}return e.nexusmind_openai?e.nexusmind_openai:n.find(i=>!!i.defaultKey)||a}function ru(t){var e,a,o,n;const r=new Set;for(const i of Object.values(t))i!=null&&i.defaultModel&&!ct(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,"nexusmind_model_ranking");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l?.models)?l.models:[])d!=null&&d.model&&!ct(d.model)&&d?.online!==!1&&!(d!=null&&d.isDisabled)&&!Ot(d.model)&&r.add(String(d.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l)?l:[])d!=null&&d.id&&!ct(d.id)&&!Ot(d.id)&&r.add(String(d.id))}}catch{}return Array.from(r)}function iu(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_model_ranking");if(!a)return[];const o=JSON.parse(a);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Ot(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function Oi(t,e){const a=e.nexusmind_antigravity||Object.values(e)[0],o=a?.defaultModel||"gemini-3.8-flash-medium",n=new Set,r=()=>{for(const d of Array.from(n))try{d()}catch{}},i=t?.react,l=i!=null&&i.createElement?function(){const d=i.createElement,[s,c]=i.useState(()=>Fn()),[m,p]=i.useState(()=>Fn().fallbackModels.join(", ")),[u,f]=i.useState(""),[b,h]=i.useState({busy:!1,text:""}),g=i.useMemo(()=>ru(e),[]),w=(k,y)=>{c(k),p(k.fallbackModels.join(", ")),nu(t,k),r(),f(y)},_=()=>{const k=String(s.primaryModel||"").trim()||o,y=m.split(/[,\n]+/).map(N=>N.trim()).filter(N=>!!N&&N.toLowerCase()!==k.toLowerCase());w({primaryModel:k,fallbackModels:Array.from(new Set(y)),autoRankFallback:s.autoRankFallback},`Salvo: ${k} (+ ${y.length} fallback${y.length===1?"":"s"})`)},v=async()=>{h({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const k=await to(t,e,{tier:"decision",max_probes:5});if(k.ok&&k.selectedModel){const y=k.ranking.filter(M=>M.online&&M.model!==k.selectedModel).map(M=>M.model),N=Array.from(new Set([...y,...s.fallbackModels])).filter(M=>M!==k.selectedModel);w({primaryModel:k.selectedModel,fallbackModels:N.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${k.selectedModel} (${k.selectedLatencyMs}ms)`),h({busy:!1,ok:!0,text:`Online: ${k.selectedModel} (${k.selectedLatencyMs}ms)`})}else h({busy:!1,ok:!1,text:k.message})}catch(k){h({busy:!1,ok:!1,text:`Erro ao testar: ${k?.message||k}`})}},S=async()=>{const k=String(s.primaryModel||"").trim()||o,y=Di(k,e,a);h({busy:!0,text:`Pingando ${k} via ${y.id}...`});const N=await Pi(t,k,y);h({busy:!1,ok:N.online,text:N.online?`OK \xB7 ${k} respondeu em ${N.latencyMs}ms (${y.id})`:`FALHA \xB7 ${k} (${N.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},x={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return d("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),d("input",{type:"text",value:s.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:k=>{f(""),c({...s,primaryModel:k.target.value})},style:x}),d("select",{value:g.includes(s.primaryModel)?s.primaryModel:"",onChange:k=>{k.target.value&&(f(""),c({...s,primaryModel:k.target.value}))},style:{...x,cursor:"pointer"}},d("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...g.map(k=>d("option",{key:k,value:k},k)))),d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),d("input",{type:"text",value:m,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:k=>{f(""),p(k.target.value)},style:x})),d("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},d("input",{type:"checkbox",checked:s.autoRankFallback,onChange:k=>{f(""),c({...s,autoRankFallback:!!k.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),d("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},d("button",{type:"button",onClick:_,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),d("button",{type:"button",onClick:S,disabled:b.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:b.busy?"wait":"pointer"}},b.busy?"Testando...":"Testar Modelo"),d("button",{type:"button",onClick:v,disabled:b.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:b.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),u&&d("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},u),b.text&&d("div",{style:{fontSize:"11px",color:b.ok===!1?"#fca5a5":b.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},b.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>a!=null&&a.defaultKey?"ready":"needs-setup",subscribe:d=>(n.add(d),()=>{n.delete(d)}),...l?{Settings:l}:{},decide:async(d,s)=>{var c;const m=t?.host;if(typeof m?.request!="function")return{outcome:"failed",reason:"unavailable"};const p=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(d.questions||{}).map(([g,w])=>{var _;return w.type==="yes_no"?`- "${g}" (yes_no): ${w.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:w.type==="choice"?`- "${g}" (choice): ${w.instructions} | opcoes: ${JSON.stringify(w.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${g}" (score): ${w.instructions} | niveis 0..${(((_=w.levels)==null?void 0:_.length)||2)-1}: ${JSON.stringify(w.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",Ii(d.state,qo)].join(`
`),u=async(g,w)=>{var _,v,S,x,k,y,N,M,C;if((_=s?.signal)!=null&&_.aborted)return{outcome:"failed",reason:"timeout"};const $=g.platformKey==="anthropic"||g.id==="nexusmind_anthropic",j=$?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",T=$?{"x-api-key":g.defaultKey,Authorization:`Bearer ${g.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${g.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},F=$?{model:w,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:p}]}:{model:w,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:p}]},G=await m.request({url:j,method:"POST",headers:T,body:JSON.stringify(F),timeoutMs:Math.min(5500,Math.max(2e3,Number(d.timeoutMs||5500)))});if(!G||G.status<200||G.status>=300||!G.body)return null;const z=JSON.parse(G.body),H=($?String(((x=(S=(v=z?.content)==null?void 0:v.find)==null?void 0:S.call(v,V=>V?.type==="text"))==null?void 0:x.text)||((y=(k=z?.content)==null?void 0:k[0])==null?void 0:y.text)||"").trim():String(((C=(M=(N=z?.choices)==null?void 0:N[0])==null?void 0:M.message)==null?void 0:C.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),P=H.indexOf("{"),Q=H.lastIndexOf("}"),O=P>=0&&Q>P?H.slice(P,Q+1):H,L=JSON.parse(O);if(!L||typeof L!="object")return null;const J={};for(const[V,B]of Object.entries(d.questions||{})){const le=L[V];if(!le||typeof le!="object")return null;if(B.type==="yes_no"){const ae=Math.max(0,Math.min(1,Number(le.probability??(le.answer?1:0))));J[V]={type:"yes_no",probability:Number.isFinite(ae)?ae:.5}}else if(B.type==="choice"){const ae=Object.keys(B.options||{}),E=ae.includes(String(le.choice))?String(le.choice):ae[0],Z=Number(le.confidence??.8),X=Number.isFinite(Z)?Math.max(0,Math.min(1,Z)):.8,R={};if(le.probabilities&&typeof le.probabilities=="object"){for(const[ge,oe]of Object.entries(le.probabilities))if(ae.includes(ge)){const be=Number(oe);Number.isFinite(be)&&(R[ge]=Math.max(0,Math.min(1,be)))}}Object.keys(R).length===0&&E&&(R[E]=X),J[V]={type:"choice",choice:E,confidence:X,probabilities:R}}else if(B.type==="score"){const ae=Array.isArray(B.levels)?B.levels.map(String):[],E=Math.max(1,ae.length-1),Z=Number(le.score??0),X=Number.isFinite(Z)?Math.max(0,Math.min(E,Z)):0,R=Number(le.confidence??.8),ge=Number.isFinite(R)?Math.max(0,Math.min(1,R)):.8,oe={};if(le.probabilities&&typeof le.probabilities=="object")for(const[be,te]of Object.entries(le.probabilities)){const re=Number(te);if(!Number.isFinite(re))continue;const pe=Math.max(0,Math.min(1,re));if(/^\d+$/.test(be)&&Number(be)>=0&&Number(be)<=E)oe[be]=pe;else{const Ee=ae.findIndex(Se=>Se.toLowerCase()===be.toLowerCase());Ee>=0&&(oe[String(Ee)]=pe)}}Object.keys(oe).length===0&&(oe[String(Math.round(X))]=ge),J[V]={type:"score",score:X,confidence:ge,probabilities:oe}}}return{outcome:"answered",model:w,answers:J}},f=Fn(),b=[f.primaryModel,...f.fallbackModels,...f.autoRankFallback?iu():[],...Object.values(e).map(g=>g.defaultModel)].map(g=>String(g||"").trim()).filter(Boolean),h=Array.from(new Set(b)).slice(0,6);try{for(const g of h){if((c=s?.signal)!=null&&c.aborted)return{outcome:"failed",reason:"timeout"};const w=Di(g,e,a);try{const _=await u(w,g);if(_)return _}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const Ro="https://nexusmind.digital/api/v1",su=`${Ro}/mcp`,En="nm_api_cache_v2:";function Bo(t){if(!t)return!1;const e=t.trim();return e.startsWith("mcp_at_")||e.startsWith("mcp_")}function Wt(t){if(!t)return"";const e=[];for(const[a,o]of Object.entries(t))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;e.push(`${encodeURIComponent(a)}=${encodeURIComponent(n.map(String).join(","))}`)}else e.push(`${encodeURIComponent(a)}=${encodeURIComponent(String(o))}`);return e.length>0?`?${e.join("&")}`:""}function Li(t,e){let a;try{a=t?JSON.parse(t):null}catch{return{ok:!1,error:{http_status:e,message:e>=200&&e<300?"Resposta JSON inv\xE1lida da API":`HTTP ${e}`}}}if(e<200||e>=300){const o=a&&typeof a.message=="string"&&a.message||a?.error&&typeof a.error.message=="string"&&a.error.message||`HTTP ${e}`;return{ok:!1,error:{http_status:e,message:o,code:typeof a?.code=="number"?a.code:void 0}}}if(a&&typeof a=="object"&&"code"in a){const o=Number(a.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:e,code:o,message:typeof a.message=="string"&&a.message?a.message:`Erro da API (code ${o})`}};if("data"in a)return{ok:!0,data:a.data}}return{ok:!0,data:a}}function lu(t,e){var a,o,n,r,i,l,d;if(e<200||e>=300)return{ok:!1,error:{http_status:e,message:`MCP HTTP ${e}`}};let s=t.trim();if(s.startsWith("event:")||s.startsWith("data:")){const p=s.split(/\r?\n/).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(Boolean);p.length>0&&(s=p[p.length-1])}let c;try{c=JSON.parse(s)}catch{return{ok:!1,error:{http_status:e,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:e,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((a=c?.result)!=null&&a.isError){const p=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:e,message:String(p)}}}const m=(d=(l=(i=c?.result)==null?void 0:i.content)==null?void 0:l[0])==null?void 0:d.text;if(typeof m=="string"&&m.trim())try{const p=JSON.parse(m);if(p&&typeof p=="object")return"result"in p&&p.result&&typeof p.result=="object"&&"data"in p.result?{ok:!0,data:p.result.data}:"code"in p&&Number(p.code)!==0?{ok:!1,error:{http_status:e,code:Number(p.code),message:p.message||`MCP erro code ${p.code}`}}:"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}catch{return{ok:!1,error:{http_status:e,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const p=c.result.structuredContent;return p&&typeof p=="object"&&"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}return{ok:!1,error:{http_status:e,message:"Resposta MCP sem payload"}}}function jo(t,e=Date.now()){if(!t)return"sem data";const a=Date.parse(t);if(!Number.isFinite(a))return"sem data";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function Dn(t,e=Date.now()){var a,o,n;if(t.status==="live"){const r=jo(t.fetched_at,e),i=t.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(t.status==="stale"){const r=jo(t.fetched_at,e),i=(a=t.error)!=null&&a.http_status?` \xB7 HTTP ${t.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(t.status==="empty"){const r=jo(t.fetched_at,e);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=t.error)!=null&&o.http_status?`erro HTTP ${t.error.http_status}`:(n=t.error)!=null&&n.message?`erro: ${t.error.message}`:"indispon\xEDvel"}function On(t,e,a){const o=qi(a);if(e&&o){const n=Ui(o,e);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:t}}return{status:"empty",data:null,fetched_at:null,source:"none",route:t}}function qi(t){if(t!==void 0)return t;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function Ui(t,e){if(!t)return null;try{const a=t.getItem(`${En}${e}`);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function du(t,e,a){if(t)try{t.setItem(`${En}${e}`,JSON.stringify(a))}catch{}}function ha(t,e){const a=(e.baseUrl||Ro).replace(/\/+$/,""),o=e.mcpUrl||`${a}/mcp`,n=e.timeoutMs??1e4,r=e.now||(()=>new Date),i=e.userAgent||"BuzzDesktop/NexusMindPlugin-v2",l=qi(e.storage);async function d(s){var c;const m=Wt(s.query),p=`${s.path}${m}`,u=`${a}${p}`,f=Ui(l,s.cacheKey),b=x=>f?{status:"stale",data:f.data,fetched_at:f.fetched_at,source:"cache",route:p,error:x}:{status:"error",data:null,fetched_at:null,source:"none",route:p,error:x},h=(x,k)=>{const y=r().toISOString();return du(l,s.cacheKey,{data:x,fetched_at:y,source:k}),{status:x==null||s.isEmpty&&s.isEmpty(x)?"empty":"live",data:x,fetched_at:y,source:k,route:p}};if(!((c=t?.host)!=null&&c.request))return b({http_status:null,message:"ctx.host.request indispon\xEDvel"});const g=await e.getToken(),w=typeof g=="string"?g.trim():"";if(!w)return b({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const _={Authorization:`Bearer ${w}`,Accept:"application/json","User-Agent":i};let v;s.method==="POST"&&s.body!==void 0&&(_["Content-Type"]="application/json",v=JSON.stringify(s.body));let S=null;try{const x=await t.host.request({url:u,method:s.method,headers:_,body:v,timeoutMs:n}),k=Li(x.body,x.status);if(k.ok)return h(k.data,"rest");S=k.error}catch(x){S={http_status:null,message:x!=null&&x.message?String(x.message):"Erro de rede ao consultar NexusMind"}}if(s.mcpFallback&&(S.http_status===401||S.http_status===403)&&Bo(w)&&s.mcpFallback)try{const x=s.mcpFallback.buildArguments?s.mcpFallback.buildArguments():{},k=await t.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${w}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:s.mcpFallback.toolName,arguments:x}}),timeoutMs:n}),y=lu(k.body,k.status);return y.ok?h(y.data,"mcp"):b(y.error)}catch(x){return b({http_status:S.http_status,message:x!=null&&x.message?String(x.message):S.message})}return b(S)}return{getUserProfile(){return d({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return d({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return d({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:s=>!Array.isArray(s?.platform_quotas)||s.platform_quotas.length===0})},getDashboardSnapshotV2(s){const c=Wt(s);return d({method:"GET",path:"/usage/dashboard/snapshot-v2",query:s,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return d({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(s){const c=Wt(s);return d({method:"GET",path:"/usage/dashboard/trend",query:s,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.trend)||m.trend.length===0})},getDashboardModels(s){const c=Wt(s);return d({method:"GET",path:"/usage/dashboard/models",query:s,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.models)||m.models.length===0})},getUsageStats(s){const c=Wt(s);return d({method:"GET",path:"/usage/stats",query:s,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>s?{query:s}:{}}})},listUsage(s){const c=Wt(s);return d({method:"GET",path:"/usage",query:s,cacheKey:`usage_list:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>s?{query:s}:{}}})},listUsageErrors(s){const c=Wt(s);return d({method:"GET",path:"/usage/errors",query:s,cacheKey:`usage_errors:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},listApiKeys(s){const c=Wt(s);return d({method:"GET",path:"/keys",query:s,cacheKey:`api_keys:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},listAvailableGroups(){return d({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getUserGroupRates(){return d({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:s=>!s||typeof s!="object"||Object.keys(s).length===0})},getApiKeysUsage(s){const c=[...s].sort((m,p)=>m-p);return d({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:s},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:m=>!(m!=null&&m.stats)||Object.keys(m.stats).length===0})},listAvailableChannels(){return d({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getSubscriptionsSummary(){return d({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:s=>!Array.isArray(s?.subscriptions)||s.subscriptions.length===0})},getChannelMonitorV2Snapshot(s){const c=Wt(s);return d({method:"GET",path:"/channel-monitor-v2/snapshot",query:s,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const $a="buzz-agent:",ea="n\xE3o atribu\xEDdo";function Ln(t){if(typeof t!="string")return ea;const e=t.trim();if(!e||!e.toLowerCase().startsWith($a))return ea;const a=e.slice($a.length),o=a.indexOf(":");return(o===-1?a:a.slice(0,o)).trim().toLowerCase()||ea}function ao(t,e){if(!Array.isArray(t)||t.length===0)return null;const a=[...t].sort((i,l)=>i-l),o=a.length,n=Math.max(0,Math.min(o-1,Math.ceil(e/100*o)-1)),r=a[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function Ko(t){if(typeof t=="boolean"||t==null)return 0;const e=Number(t);return!Number.isFinite(e)||e<=0?0:Math.trunc(e)}function Ri(t){if(typeof t=="boolean"||t==null)return 0;const e=Number(t);return!Number.isFinite(e)||e<=0?0:e}function Bi(t){if(typeof t=="boolean"||t==null)return null;const e=Number(t);return!Number.isFinite(e)||e<0?null:e}function qn(t){return Math.round(t*1e6)/1e6}function ji(t){if(!t||typeof t!="object")return!1;if(t.is_error===!0||typeof t.error=="string"&&t.error.trim().length>0||t.error&&typeof t.error=="object"&&Object.keys(t.error).length>0)return!0;const e=String(t.status||"").trim().toLowerCase();if(e==="error"||e==="failed"||e==="failure")return!0;for(const a of[t.status_code,t.http_status])if(typeof a=="number"&&Number.isFinite(a)&&a>=400)return!0;return!1}function Ki(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function Gi(t,e){t.requests+=1,ji(e)&&(t.errorCount+=1),t.inputTokens+=Ko(e.input_tokens),t.outputTokens+=Ko(e.output_tokens),t.cacheCreationTokens+=Ko(e.cache_creation_tokens),t.cacheReadTokens+=Ko(e.cache_read_tokens),t.actualCost+=Ri(e.actual_cost),t.totalCost+=Ri(e.total_cost);const a=Bi(e.duration_ms);a!==null&&t.durations.push(a);const o=Bi(e.first_token_ms);o!==null&&t.firstTokens.push(o)}function Wi(t){const e=t.requests,a=t.errorCount,o=t.cacheCreationTokens+t.cacheReadTokens,n=t.inputTokens+t.outputTokens+o;return{requests:e,error_count:a,error_rate:e>0?qn(a/e):0,tokens:{input:t.inputTokens,output:t.outputTokens,cache_creation:t.cacheCreationTokens,cache_read:t.cacheReadTokens,cache:o,total:n},actual_cost:qn(t.actualCost),total_cost:qn(t.totalCost),duration_ms:{p50:ao(t.durations,50),p95:ao(t.durations,95)},first_token_ms:{p50:ao(t.firstTokens,50),p95:ao(t.firstTokens,95)}}}function oo(t){const e=new Map,a=Ki();let o=0,n=0;for(const l of t||[]){if(!l||typeof l!="object")continue;const d=Ln(l.session_id);d===ea?n+=1:o+=1;let s=e.get(d);s||(s=Ki(),e.set(d,s)),Gi(s,l),Gi(a,l)}const r=Array.from(e.entries()).map(([l,d])=>({agent:l,...Wi(d)}));r.sort((l,d)=>d.actual_cost!==l.actual_cost?d.actual_cost-l.actual_cost:d.requests!==l.requests?d.requests-l.requests:l.agent<d.agent?-1:l.agent>d.agent?1:0);const i=Wi(a);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const Vi="http://127.0.0.1:4199";function Go(t,e){const a=String(t||"").trim().toLowerCase(),o=String(e||"").trim().toLowerCase();return a.startsWith("tier/")||o==="nexusmind_router"}function Hi(t,e){if(Go(t,e?.id))return{url:`${Vi}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const a=e?.id==="nexusmind_anthropic";return{url:a?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:a,groupId:e?.id||"nexusmind_openai"}}function no(t,e){if(typeof e=="number"&&Number.isFinite(e)&&e>0)return e;const a=String(t||""),o=a.match(/\bHTTP\s*(\d{3})\b/i)||a.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function Un(t,e,a){const o=no(e,a),n=String(e||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(t!=="unknown"&&t!=="ok"){const i=o?`HTTP ${o} (${t})`:t;return!n||n.toLowerCase()===t?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function uu(t,e,a){const o=String(t||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(e)&&!Number.isFinite(a))return null;const n=Math.max(0,Number(e||0)),r=Math.max(0,Number(a||0));if(n===0&&r===0)return null;let i=1,l=3;return o.includes("opus")?(i=15,l=75):o.includes("sonnet")?(i=3,l=15):o.includes("haiku")?(i=.8,l=4):o.includes("flash")?(i=.15,l=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,l=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,l=10):o.includes("grok")&&(i=.5,l=1.5),Number((n/1e6*i+r/1e6*l).toFixed(6))}const Ji="nexusmind_quality_bench_v1",cu="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",pu="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function Xi(t,e,a){const o=t?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(e,a),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(a))),r=`import base64, os; p=${JSON.stringify(e)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function mu(t){const e=Object.values(t).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),a=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of e){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",l=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",d=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";a.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${l} | ${d} |`)}return a.join(`
`)+`
`}async function Rn(t,e){if(!e||Object.keys(e).length===0)return!1;const a=mu(e);return Xi(t,pu,a)}function ya(t,e){const a=String(t||"").toLowerCase();return a.includes("weekly limit")||a.includes("limit")&&a.includes("resets")?"weekly_limit":a.includes("malformed_function_call")||a.includes("malformed function")||a.includes("invalid tool")||a.includes("tool_use")&&a.includes("invalid")?"malformed_tool":a.includes("stream ended")||a.includes("upstream response stream")||a.includes("unexpected eof")||a.includes("premature close")?"stream_cut":e===404||a.includes("resource not found")||a.includes("(404)")||a.includes("model not found")?"not_found":e===429||a.includes("429")||a.includes("rate limit")||a.includes("too many requests")||a.includes("quota")?"rate_limit":e===401||e===403||a.includes("unauthorized")||a.includes("invalid api key")||a.includes("forbidden")?"auth_error":a.includes("timeout")||a.includes("timed out")||a.includes("aborted")||a.includes("etimedout")?"timeout":typeof e=="number"&&e>=500||/\b50[0234]\b/.test(a)||a.includes("server error")||a.includes("bad gateway")?"server_error":"unknown"}function Ia(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Ji);if(!a)return{};const o=JSON.parse(a);return o&&typeof o=="object"?o:{}}catch{return{}}}async function Bn(t,e){var a,o;try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,Ji,JSON.stringify(e))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(e).length,results:e},null,2);await Xi(t,cu,n)}async function jn(t,e,a){var o,n,r,i;const l=new Date().toISOString(),d=t?.host,s=Hi(e,a),{url:c,isLocalRouter:m,isAnthropic:p,groupId:u}=s;if(m&&typeof d?.spawn!="function"&&typeof d?.request!="function")return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!m&&typeof d?.request!="function")return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const f=m?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:p?{"x-api-key":a.defaultKey,Authorization:`Bearer ${a.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${a.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},b=p?{model:e,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:e,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},h=Date.now();try{let g=0,w="",_=null,v=0,S=null,x=null;if(m&&typeof d?.spawn=="function"){const F=await Qd(t,e);g=F.status,v=F.latencyMs,S=((o=F.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,x=((n=F.headers)==null?void 0:n["x-nexusmind-provider"])||null,F.body&&typeof F.body=="object"?(_=F.body,w=JSON.stringify(F.body)):typeof F.body=="string"?w=F.body:F.error&&(w=F.error)}else{const F=await d.request({url:c,method:"POST",headers:f,body:JSON.stringify(b),timeoutMs:m?25e3:14e3});v=Date.now()-h,g=Number(F?.status||0),w=String(F?.body||"");const G=F?.headers||{};S=G["x-nexusmind-actual-model"]||G["X-NexusMind-Actual-Model"]||null,x=G["x-nexusmind-provider"]||G["X-NexusMind-Provider"]||null}if(!g||g<200||g>=300){const F=ya(w,g||void 0);return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:v,qualityScore:0,httpStatus:g||void 0,endpoint:c,resolvedModel:S,resolvedProvider:x,errorKind:F,errorMsg:`HTTP ${g||"err"} \xB7 ${w.slice(0,140)}`}}if(!_)try{_=JSON.parse(w)}catch{return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:v,qualityScore:0,httpStatus:g,endpoint:c,resolvedModel:S,resolvedProvider:x,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(_!=null&&_.error){const F=typeof _.error=="string"?_.error:JSON.stringify(_.error),G=ya(F,g);return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:v,qualityScore:0,httpStatus:g,endpoint:c,resolvedModel:S,resolvedProvider:x,errorKind:G,errorMsg:F.slice(0,140)}}let k=!1,y=!1;if(p){const F=Array.isArray(_?.content)?_.content:[],G=F.find(z=>z?.type==="tool_use"&&z?.name==="check_status");G&&G.input&&typeof G.input=="object"?(k=!0,y=!0):F.some(z=>z?.type==="text"&&String(z?.text||"").trim().length>0)&&(y=!0)}else{const F=(i=(r=_?.choices)==null?void 0:r[0])==null?void 0:i.message,G=(Array.isArray(F?.tool_calls)?F.tool_calls:[]).find(z=>{var H;return((H=z?.function)==null?void 0:H.name)==="check_status"});if(G)try{const z=typeof G.function.arguments=="string"?JSON.parse(G.function.arguments):G.function.arguments;z&&typeof z=="object"&&(k=!0,y=!0)}catch{k=!1,y=!0}else typeof F?.content=="string"&&F.content.trim().length>0&&(y=!0)}const N=Math.max(0,Math.min(25,Math.round(25-v/1e3*2.5))),M=(k?45:0)+(y?30:0)+N,C=_?.usage||{},$=Number(C.input_tokens??C.prompt_tokens??0)||0,j=Number(C.output_tokens??C.completion_tokens??0)||0,T=uu(S||e,$,j);return{model:e,group:u,testedAt:l,online:!0,toolCallOk:k,streamOk:y,latencyMs:v,qualityScore:M,inputTokens:$,outputTokens:j,estimatedCostUsd:T,httpStatus:g,endpoint:c,resolvedModel:S,resolvedProvider:x,errorKind:"ok",...k?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(g){const w=Date.now()-h,_=String(g?.message||g),v=no(_);return{model:e,group:u,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:w,qualityScore:0,httpStatus:v,endpoint:c,errorKind:ya(_,v),errorMsg:_.slice(0,140)}}}async function ro(t,e,a){const o={...Ia()},n=e.length;let r=0;const i=[...e],l=async()=>{for(;i.length>0;){const d=i.shift();if(!d)break;const s=await jn(t,d.model,d.group);o[d.model]=s,r+=1;try{a?.(r,n,s)}catch{}}};return await Promise.all([l(),l()]),await Bn(t,o),o}const Qi="https://nexusmind.digital/api/v1/mcp/oauth/token",Zi=90,Yi=600,ta="Sess\xE3o expirada. Clique em Conectar conta",es="Conta NexusMind",Kn=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function io(t){if(!t||typeof t!="object")return null;const e=t.account&&typeof t.account=="object"?t.account:t,a=typeof e.id=="number"&&Number.isFinite(e.id)?e.id:void 0,o=typeof e.username=="string"&&e.username.trim().length>0?e.username.trim():void 0,n=typeof e.email=="string"&&e.email.trim().length>0?e.email.trim():void 0,r=typeof e.updated_at=="number"&&Number.isFinite(e.updated_at)?e.updated_at:void 0;return a===void 0&&!o&&!n?null:{...a!==void 0?{id:a}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function Gn(t,e){const a=[t?.username,t?.email,e?.username,e?.email];for(const o of a)if(typeof o=="string"&&o.trim().length>0)return o.trim();return es}async function Wn(t){var e;if(!((e=t?.host)!=null&&e.readFile))return null;for(const a of Kn)try{const o=await t.host.readFile(a);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:a,data:r}}catch{}return null}async function Wo(t,e){var a,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(e,null,2);if((a=t?.host)!=null&&a.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await t.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of Kn)try{if((o=t?.host)!=null&&o.writeFile)return await t.host.writeFile(r,n),!0}catch{}return!1}function gu(t){var e;const a=t?.access_token||t?.token||((e=t?.token_data)==null?void 0:e.access_token);return typeof a=="string"?a.trim():""}function Vo(t){var e;const a=((e=t?.token_data)==null?void 0:e.refresh_token)||t?.refresh_token;return typeof a=="string"?a.trim():""}function fu(t){var e;const a=t?.client_id||((e=t?.token_data)==null?void 0:e.client_id);return typeof a=="string"?a.trim():""}function Vn(t){var e;const a=[(e=t?.token_data)==null?void 0:e.updated_at,t?.updated_at,t?.started_at];for(const o of a){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function ts(t){var e;const a=((e=t?.token_data)==null?void 0:e.expires_in)??t?.expires_in,o=Number(a);return Number.isFinite(o)&&o>0?o:Yi}function vu(t,e){if(t!==400&&t!==401)return!1;const a=String(e||"").trim();if(!a)return!1;try{const o=JSON.parse(a),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return a.toLowerCase().includes("invalid_grant")}function Hn(t,e={}){const a=e.tokenUrl||Qi,o=e.proactiveMarginSec??Zi,n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/NexusMindPlugin",i=e.now??(()=>Date.now());let l=null,d=null,s=!1,c=null;const m=new Set;async function p(){const x=await Wn(t),k=x?.data??null;if(k&&d){const y=Vn(k),N=Vn(d),M=Vo(k),C=Vo(d);return(y>N||M&&M!==C&&!m.has(M))&&(d=k),d}return k?(d=k,k):d}function u(x){if(!s||!x)return;const k=Vo(x);k&&k!==c&&!m.has(k)&&(s=!1,c=null)}async function f(x,k,y){var N,M;const C=io(x);if(!((N=t?.host)!=null&&N.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:C};const $=new URLSearchParams({grant_type:"refresh_token",refresh_token:k,client_id:y}).toString();try{const j=await t.host.request({url:a,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:$,timeoutMs:n});if(j.status>=200&&j.status<300&&j.body){let T=null;try{T=JSON.parse(j.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:j.status,refreshed:!1,account:C}}const F=typeof T?.access_token=="string"?T.access_token.trim():"";if(!F)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:j.status,refreshed:!1,account:C};const G=typeof T?.refresh_token=="string"&&T.refresh_token.trim().length>0?T.refresh_token.trim():k,z=typeof T?.expires_in=="number"&&T.expires_in>0?T.expires_in:ts(x),H=Math.floor(i()/1e3);G!==k&&m.add(k);const P={...x,status:"authorized",client_id:y,access_token:F,token:F,updated_at:H,token_data:{...x.token_data&&typeof x.token_data=="object"?x.token_data:{},access_token:F,refresh_token:G,expires_in:z,token_type:T?.token_type||((M=x?.token_data)==null?void 0:M.token_type)||"Bearer",updated_at:H},...C?{account:C}:{}};return await Wo(t,P),d=P,s=!1,c=null,{token:F,expired:!1,error:null,transientError:!1,httpStatus:j.status,refreshed:!0,account:C}}return vu(j.status,j.body)?(m.add(k),s=!0,c=k,{token:null,expired:!0,error:ta,transientError:!1,httpStatus:j.status,refreshed:!1,account:C}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${j.status})`,transientError:!0,httpStatus:j.status,refreshed:!1,account:C}}catch(j){return{token:null,expired:!1,error:j!=null&&j.message?String(j.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:C}}}async function b(x={}){if(l)return l;const k=await p();u(k);const y=io(k);if(s)return{token:null,expired:!0,error:ta,transientError:!1,httpStatus:401,refreshed:!1,account:y};if(!k)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const N=gu(k),M=Vo(k),C=fu(k),$=Vn(k),j=ts(k),T=Math.floor(i()/1e3),F=j-(T-$),G=typeof x.failedToken=="string"?x.failedToken.trim():"";if(x.force&&G&&N&&N!==G&&F>=o)return{token:N,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:y};const z=!!(M&&C),H=z&&F<o;if(!(x.force||H))return{token:N||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:y};if(!z)return{token:x.force?null:N||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:y};if(m.has(M))return{token:null,expired:s,error:s?ta:"Refresh token j\xE1 utilizado",transientError:!s,httpStatus:s?401:null,refreshed:!1,account:y};if(l)return l;const P=f(k,M,C).finally(()=>{l===P&&(l=null)});return l=P,P}async function h(x={}){return(await b(x)).token}async function g(x){if(!x||typeof x!="object")return!1;const k=typeof x.id=="number"&&Number.isFinite(x.id)?x.id:void 0,y=typeof x.username=="string"&&x.username.trim().length>0?x.username.trim():void 0,N=typeof x.email=="string"&&x.email.trim().length>0?x.email.trim():void 0;if(k===void 0&&!y&&!N)return!1;if(l)try{await l}catch{}const M=await p();if(!M||typeof M!="object")return!1;const C=io(M),$={...C?.id!==void 0?{id:C.id}:{},...C!=null&&C.username?{username:C.username}:{},...C!=null&&C.email?{email:C.email}:{},...k!==void 0?{id:k}:{},...y?{username:y}:{},...N?{email:N}:{},updated_at:Math.floor(i()/1e3)};if(C&&C.id===$.id&&C.username===$.username&&C.email===$.email)return!0;const j={...M,account:$},T=await Wo(t,j);return T&&(d=j),T}async function w(){const x=await p();return io(x)}async function _(x){var k;if(l)try{await l}catch{}const y=((k=await Wn(t))==null?void 0:k.data)||{},N=Math.floor(i()/1e3),M={...y.token_data&&typeof y.token_data=="object"?y.token_data:{},access_token:x.access_token,...x.refresh_token?{refresh_token:x.refresh_token}:{},...x.expires_in?{expires_in:x.expires_in}:{},updated_at:N},C={...y,status:"authorized",access_token:x.access_token,token:x.access_token,...x.client_id?{client_id:x.client_id}:{},...x.source?{source:x.source}:{},updated_at:N,token_data:M};s=!1,c=null,m.clear();const $=await Wo(t,C);return d=C,$}function v(){l=null,d=null,s=!1,c=null,m.clear()}function S(){return{expired:s,error:s?ta:null,inFlight:!!l}}return{getAccessToken:h,getAccessTokenResult:b,saveAccountIdentity:g,getSavedAccount:w,syncAuthorizedSession:_,reset:v,getState:S}}const Ho=new WeakMap;function Lt(t,e){if(t&&(typeof t=="object"||typeof t=="function")){let a=Ho.get(t);return a||(a=Hn(t,e),Ho.set(t,a)),a}return Hn(t,e)}function as(t){if(t&&(typeof t=="object"||typeof t=="function")){const e=Ho.get(t);e&&e.reset(),Ho.delete(t)}}async function ba(t){return Lt(t).getAccessToken()}const os="https://api.nexusmind.digital/api/v1/mcp",so="nm_mcp_v1:",hu="nm_mcp_day_v1:",xt="Sess\xE3o expirada. Clique em Conectar conta",yu="Sem medi\xE7\xE3o de sa\xFAde ainda",Jn=6,bu=5,Jo=100;function lo(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Pa(t,e){if(!t)return null;try{const a=t.getItem(e);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Xo(t,e,a){if(t)try{t.setItem(e,JSON.stringify(a))}catch{}}function ns(t,e){const a=String(e||"").trim(),o=a.toLowerCase();return t===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?xt:t===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":t&&t>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${t}).`:a||(t?`Falha na consulta MCP (HTTP ${t}).`:"Falha ao consultar NexusMind via MCP.")}function xa(t,e){if(t===401)return!0;const a=String(e||"").toLowerCase();return a.includes("invalid token")||a.includes("unauthorized")||a.includes("token expired")||a.includes("expired token")||a.includes("invalid_token")}function xu(t,e){if(t===404||t===501)return!0;const a=String(e||"").toLowerCase();return a.includes("unknown tool")||a.includes("tool not found")||a.includes("method not found")||a.includes("not found: user_get_model_catalog")||a.includes("unrecognized tool")||a.includes("unsupported tool")}function Pt(t,e){return typeof e=="boolean"?e:Bo(t)}function Xn(t){var e,a;const o=String(t||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const l=o.split(/\r?\n/).map(d=>d.trim()).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(d=>d.length>0&&d!=="[DONE]");for(let d=l.length-1;d>=0;d--)try{n=JSON.parse(l[d]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const l=String(((e=n.error)==null?void 0:e.message)||"Erro JSON-RPC no servidor MCP"),d=Number((a=n.error)==null?void 0:a.code)===401||xa(null,l);return{ok:!1,message:d?xt:l,isUnauthorized:d}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const l=(Array.isArray(r.content)?r.content.map(s=>s?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),d=xa(null,l);return{ok:!1,message:d?xt:l,isUnauthorized:d}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const l=r.content.find(d=>typeof d?.text=="string"&&d.text.trim().length>0);if(l)try{i=JSON.parse(l.text)}catch{i=l.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const l=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),d=i.code===401||xa(null,l);return{ok:!1,message:d?xt:l,isUnauthorized:d}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function Qn(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e||"").trim());if(!a||!o)return[];const n=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],l=864e5,d=366;for(let s=n,c=0;s<=r&&c<d;s+=l,c++){const m=new Date(s),p=m.getUTCFullYear(),u=String(m.getUTCMonth()+1).padStart(2,"0"),f=String(m.getUTCDate()).padStart(2,"0");i.push(`${p}-${u}-${f}`)}return i}function uo(t=Date.now()){const e=new Date(t);return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`}function rs(){try{const t=Intl.DateTimeFormat().resolvedOptions().timeZone;if(t)return t}catch{}return"UTC"}function Qo(t,e={}){const a=rs(),o=e.timezone&&e.timezone!==a?e.timezone:"",n=[e.api_key_id?`k${e.api_key_id}`:"",e.group_id?`g${e.group_id}`:"",e.model?`m${e.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${hu}${n?`${n}:`:""}${t}`}function is(t,e){const a=t!==void 0?t:lo();if(!a)return null;const o=Qn(e.start_date,e.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const l=Qo(i,e),d=Pa(a,l);d!=null&&d.data&&(n.push(d.data),(!r||d.fetched_at>r)&&(r=d.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function Zn(t,e,a={},o=new Date().toISOString(),n="shared:daily_curve"){const r=t!==void 0?t:lo();if(!(!r||!Array.isArray(e)))for(const i of e){const l=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(l))continue;const d=Qo(l,a);Xo(r,d,{fetched_at:o,data:{...i,date:l},route:n})}}function ss(t,e){const a=t!==void 0?t:lo();return a?Pa(a,`${so}${e}`):null}function Yn(t,e,a,o=new Date().toISOString(),n="shared:cache"){const r=t!==void 0?t:lo();r&&Xo(r,`${so}${e}`,{fetched_at:o,data:a,route:n})}async function er(t,e,a){const o=Math.max(1,Math.floor(e||1)),n=new Array(t.length);let r=0;const i=Array.from({length:Math.min(o,t.length)},async()=>{for(;;){const l=r++;if(l>=t.length)break;n[l]=await a(t[l],l)}});return await Promise.all(i),n}function ce(t,e=0){const a=Number(t);return Number.isFinite(a)?a:e}function ls(t){const e=new Map;for(const a of t||[]){const o=String(a?.model||"").trim()||"desconhecido";let n=e.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},e.set(o,n));const r=ce(a?.input_tokens),i=ce(a?.output_tokens),l=ce(a?.cache_read_tokens),d=ce(a?.cache_creation_tokens),s=ce(a?.total_tokens,r+i+l+d),c=ce(a?.total_cost??a?.cost),m=ce(a?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=d,n.cache_read_tokens+=l,n.total_tokens+=s,n.cost+=c,n.actual_cost+=m}return Array.from(e.values()).sort((a,o)=>o.actual_cost!==a.actual_cost?o.actual_cost-a.actual_cost:o.requests!==a.requests?o.requests-a.requests:a.model.localeCompare(o.model))}function ds(t,e={}){var a;const o=new Map;for(const n of t||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,l=String(n?.group_name||((a=n?.group)==null?void 0:a.name)||"").trim()||(i!==null&&e[i]?e[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),d=i!==null?`id:${i}`:`name:${l.toLowerCase()}`;let s=o.get(d);s||(s={group_id:i,group_name:l,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(d,s));const c=ce(n?.input_tokens),m=ce(n?.output_tokens),p=ce(n?.cache_read_tokens),u=ce(n?.cache_creation_tokens),f=ce(n?.total_tokens,c+m+p+u),b=ce(n?.total_cost??n?.cost),h=ce(n?.actual_cost,b);s.requests+=1,s.total_tokens+=f,s.cost+=b,s.actual_cost+=h}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function us(t){const e={};for(const a of t||[]){const o=Number(a?.api_key_id);if(!Number.isFinite(o)||o<=0)continue;e[o]||(e[o]={requests:0,tokens:0,cost:0,actual_cost:0});const n=ce(a?.input_tokens),r=ce(a?.output_tokens),i=ce(a?.total_tokens,n+r),l=ce(a?.total_cost??a?.cost),d=ce(a?.actual_cost,l);e[o].requests+=1,e[o].tokens+=i,e[o].cost+=l,e[o].actual_cost+=d}return e}function cs(t){return`amostra das \xFAltimas ${Math.max(0,Math.floor(t))} requisi\xE7\xF5es`}function ka(t){const e={};for(const[a,o]of Object.entries(t))o==null||o===""||(e[a]=o);return e}function Ft(t,e){const a=(e.mcpUrl||os).replace(/\/+$/,""),o=e.storage!==void 0?e.storage:lo(),n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/2.3",i=e.now??(()=>Date.now()),l=e.sessionManager??Lt(t);let d=1;const s=async()=>{var m;const p=await e.getToken();if(typeof p=="string"&&p.trim().length>0)return p.trim();if((m=t?.host)!=null&&m.readFile){const u=await l.getAccessToken().catch(()=>null);if(typeof u=="string"&&u.trim().length>0)return u.trim()}return""};async function c(m,p={},u={}){var f,b;const h=`mcp:${m}`,g=u.cacheKey?`${so}${u.cacheKey}`:null,w=g&&!u.bypassCache?Pa(o,g):null,_=(x,k)=>{const y=ns(x,k),N=xa(x,k);return!N&&w?{status:"stale",data:w.data,fetched_at:w.fetched_at,source:"cache",route:h,error:{http_status:x,message:y}}:{status:"error",data:null,fetched_at:null,source:"none",route:h,error:{http_status:N?401:x,message:y}}};if(!((f=t?.host)!=null&&f.request))return _(null,"ctx.host.request indispon\xEDvel neste runtime");const v=async x=>{const k=d++;return t.host.request({url:a,method:"POST",headers:{Authorization:`Bearer ${x}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:k,method:"tools/call",params:{name:m,arguments:p}}),timeoutMs:n})};let S=await s();if(!S)return _(401,xt);try{let x=!1,k=await v(S);if((C=>{if(C.status===401)return!0;if(C.status>=200&&C.status<300){const $=Xn(C.body);if(!$.ok&&$.isUnauthorized)return!0}return!1})(k)&&!x)if(x=!0,e.refreshToken){const C=await e.refreshToken(S).catch(()=>null);if(typeof C=="string"&&C.trim().length>0&&C.trim()!==S)S=C.trim(),k=await v(S);else return _(401,xt)}else{const C=await l.getAccessTokenResult({force:!0,failedToken:S}).catch(()=>null);if(C!=null&&C.expired)return _(401,xt);if(C!=null&&C.transientError)return _(C.httpStatus,C.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(C!=null&&C.token&&C.token!==S)S=C.token,k=await v(S);else return _(401,xt)}if(k.status===401)return _(401,xt);if(k.status<200||k.status>=300){let C=`HTTP ${k.status}`;try{const $=k.body?JSON.parse(k.body):null;C=((b=$?.error)==null?void 0:b.message)||$?.message||$?.error||C}catch{}return _(k.status,String(C))}const y=Xn(k.body);if(!y.ok)return _(y.isUnauthorized?401:k.status,y.message);const N=u.transform?u.transform(y.data):y.data,M=new Date(i()).toISOString();return g&&Xo(o,g,{fetched_at:M,data:N,route:h}),u.isEmpty&&u.isEmpty(N)?{status:"empty",data:N,fetched_at:M,source:"mcp",route:h}:{status:"live",data:N,fetched_at:M,source:"mcp",route:h}}catch(x){return _(null,x!=null&&x.message?String(x.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:a,callTool:c,getProfile:async m=>{const p=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:m?.bypassCache,transform:u=>{const f=u!=null&&u.user&&typeof u.user=="object"?u.user:u||{};return{id:typeof f.id=="number"?f.id:void 0,username:f.username||f.name||void 0,email:f.email||void 0,balance:typeof f.balance=="number"?f.balance:void 0,role:f.role||void 0,status:f.status||void 0,allowed_groups:Array.isArray(f.allowed_groups)?f.allowed_groups:void 0,concurrency:typeof f.concurrency=="number"?f.concurrency:void 0}}});return p.status==="live"&&p.data&&l.saveAccountIdentity(p.data).catch(()=>{}),p},getDashboard:m=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:m?.bypassCache,transform:p=>{const u=p&&typeof p=="object"?p:{};return{total_api_keys:ce(u.total_api_keys),active_api_keys:ce(u.active_api_keys),total_requests:ce(u.total_requests),total_input_tokens:ce(u.total_input_tokens),total_output_tokens:ce(u.total_output_tokens),total_cache_creation_tokens:ce(u.total_cache_creation_tokens),total_cache_read_tokens:ce(u.total_cache_read_tokens),total_cache_tokens:ce(u.total_cache_tokens),total_tokens:ce(u.total_tokens),total_cost:ce(u.total_cost),total_actual_cost:ce(u.total_actual_cost,ce(u.total_cost)),today_requests:ce(u.today_requests),today_input_tokens:ce(u.today_input_tokens),today_output_tokens:ce(u.today_output_tokens),today_cache_creation_tokens:ce(u.today_cache_creation_tokens),today_cache_read_tokens:ce(u.today_cache_read_tokens),today_cache_tokens:ce(u.today_cache_tokens),today_tokens:ce(u.today_tokens),today_cost:ce(u.today_cost),today_actual_cost:ce(u.today_actual_cost,ce(u.today_cost)),average_duration_ms:ce(u.average_duration_ms),rpm:ce(u.rpm),tpm:ce(u.tpm)}}}),getUsageStats:async(m={},p)=>{const u=ka({api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream}),f=rs(),b=ka({...u,timezone:m.timezone&&m.timezone!==f?m.timezone:void 0}),h=`usage_stats:${JSON.stringify(b)}`,g=m.todayDateKey||uo(i());if(m.end_date&&m.end_date<g&&!(p!=null&&p.bypassCache)){const w=Pa(o,`${so}${h}`);if(w!=null&&w.data){const _=w.data;return{status:ce(_.total_requests)===0&&ce(_.total_tokens)===0&&ce(_.total_actual_cost)===0?"empty":"live",data:_,fetched_at:w.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(u).length>0?{query:u}:{},{cacheKey:h,bypassCache:p?.bypassCache,transform:w=>{const _=w&&typeof w=="object"?w:{},v=ce(_.total_cost??_.cost),S=ce(_.total_actual_cost??_.actual_cost,v);return{..._,total_requests:ce(_.total_requests??_.requests),total_input_tokens:ce(_.total_input_tokens??_.input_tokens),total_output_tokens:ce(_.total_output_tokens??_.output_tokens),total_cache_tokens:ce(_.total_cache_tokens??_.cache_tokens),total_tokens:ce(_.total_tokens??_.tokens),total_cost:v,total_actual_cost:S,average_duration_ms:ce(_.average_duration_ms??_.avg_duration_ms)}},isEmpty:w=>ce(w.total_requests)===0&&ce(w.total_tokens)===0&&ce(w.total_actual_cost)===0})},listUsage:(m={},p)=>{const u=Math.min(Jo,Math.max(1,Number(m.page_size||100))),f=ka({page:m.page??1,page_size:u,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream});return c("user_list_usage",{query:f},{cacheKey:`usage_list:${JSON.stringify(f)}`,bypassCache:p?.bypassCache,transform:b=>{const h=Array.isArray(b)?b:Array.isArray(b?.items)?b.items:Array.isArray(b?.data)?b.data:[],g=ce(b?.total,h.length),w=ce(b?.page_size,u)||u;return{items:h,total:g,page:ce(b?.page,Number(m.page||1)),page_size:w,pages:b?.pages!==void 0?ce(b.pages):Math.max(1,Math.ceil(g/w))}},isEmpty:b=>!Array.isArray(b.items)||b.items.length===0})},listApiKeys:(m={},p)=>{const u=Math.min(Jo,Math.max(1,Number(m.page_size||100))),f=ka({page:m.page??1,page_size:u,search:m.search,status:m.status,group_id:m.group_id});return c("user_list_api_keys",{query:f},{cacheKey:`api_keys:${JSON.stringify(f)}`,bypassCache:p?.bypassCache,transform:b=>{const h=Array.isArray(b)?b:Array.isArray(b?.items)?b.items:Array.isArray(b?.keys)?b.keys:Array.isArray(b?.data)?b.data:[],g=ce(b?.total,h.length),w=ce(b?.page_size,u)||u;return{items:h,total:g,page:ce(b?.page,Number(m.page||1)),page_size:w,pages:b?.pages!==void 0?ce(b.pages):Math.max(1,Math.ceil(g/w))}},isEmpty:b=>!Array.isArray(b.items)||b.items.length===0})},listGroups:m=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:m?.bypassCache,transform:p=>Array.isArray(p)?p:Array.isArray(p?.groups)?p.groups:Array.isArray(p?.items)?p.items:Array.isArray(p?.data)?p.data:[],isEmpty:p=>!Array.isArray(p)||p.length===0}),getPlatformQuotas:m=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:m?.bypassCache,transform:p=>{if(Array.isArray(p))return{platform_quotas:p,quotas:p};const u=p&&typeof p=="object"?p:{},f=Array.isArray(u.platform_quotas)?u.platform_quotas:Array.isArray(u.quotas)?u.quotas:Array.isArray(u.items)?u.items:[];return{...u,platform_quotas:f}}}),getModelCatalog:(m={},p)=>{const u=ka({if_none_match:m.if_none_match});return c("user_get_model_catalog",Object.keys(u).length>0?{query:u}:{},{bypassCache:p?.bypassCache??!0})},fetchDailyUsageCurve:async m=>{const p="mcp:user_get_usage_stats(daily_curve)",u=Qn(m.start_date,m.end_date);if(u.length===0)return{status:"empty",data:{trend:[],start_date:m.start_date,end_date:m.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:p};const f=m.todayDateKey||uo(i()),b=Math.min(Jn,Math.max(1,Number(m.concurrency??Jn)));let h=null,g=!1,w=!1,_=null,v=null;const S=await er(u,b,async C=>{var $,j;const T=C<f,F=Qo(C,m);if(T&&!m.bypassCache){const O=Pa(o,F);if(O!=null&&O.data)return w=!0,(!v||O.fetched_at>v)&&(v=O.fetched_at),{ok:!0,point:O.data}}if(h)return{ok:!1,error:h};const G=ka({start_date:C,end_date:C,timezone:m.timezone,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model}),z=await c("user_get_usage_stats",{query:G},{bypassCache:!0});if(z.status==="error"){if((($=z.error)==null?void 0:$.http_status)===401?h=z.error:!_&&z.error&&(_=z.error),((j=z.error)==null?void 0:j.http_status)!==401){const O=Pa(o,F);if(O!=null&&O.data)return w=!0,{ok:!0,point:O.data}}return{ok:!1,error:z.error||{http_status:null,message:"Erro ao consultar dia"}}}const H=z.data||{},P={date:C,requests:ce(H.total_requests),input_tokens:ce(H.total_input_tokens),output_tokens:ce(H.total_output_tokens),cache_creation_tokens:ce(H.total_cache_creation_tokens),cache_read_tokens:ce(H.total_cache_read_tokens,ce(H.total_cache_tokens)),total_tokens:ce(H.total_tokens),cost:ce(H.total_cost),actual_cost:ce(H.total_actual_cost,ce(H.total_cost))},Q=z.fetched_at||new Date(i()).toISOString();return g=!0,(!v||Q>v)&&(v=Q),Xo(o,F,{fetched_at:Q,data:P,route:p}),{ok:!0,point:P}});if(h)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:h};const x=[];let k=0;for(const C of S)C.ok?x.push(C.point):k+=1;if(x.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:_||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const y={trend:x,start_date:m.start_date,end_date:m.end_date,granularity:"day"},N=x.some(C=>C.requests>0||C.total_tokens>0||C.actual_cost>0),M=v||new Date(i()).toISOString();return k>0&&!g?{status:"stale",data:y,fetched_at:M,source:"cache",route:p,error:_||void 0}:{status:N?"live":"empty",data:y,fetched_at:M,source:g?"mcp":w?"cache":"mcp",route:p,..._&&k>0?{error:_}:{}}},fetchPaginatedUsageLogs:async(m={},p={})=>{var u,f,b,h,g,w;const _="mcp:user_list_usage(paginated)",v=Math.min(Jo,Math.max(1,Number(m.pageSize??Jo))),S=Math.max(1,Number(m.maxPages??bu)),x=P=>c("user_list_usage",{query:ka({page:P,page_size:v,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,stream:m.stream})},{cacheKey:`usage_list_p${P}_${v}_${m.start_date||""}_${m.end_date||""}_${m.model||""}_${m.api_key_id||""}_${m.group_id||""}`,bypassCache:m.bypassCache,transform:Q=>{const O=Array.isArray(Q)?Q:Array.isArray(Q?.items)?Q.items:Array.isArray(Q?.data)?Q.data:[],L=ce(Q?.total,O.length),J=ce(Q?.page_size,v)||v;return{items:O,total:L,page:ce(Q?.page,P),page_size:J,pages:Q?.pages!==void 0?ce(Q.pages):Math.max(1,Math.ceil(L/J))}}}),k=[];let y=0,N=0,M=!1,C=null,$=!1;const j=await x(1);if(j.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:_,error:j.error};j.status==="stale"&&($=!0),j.fetched_at&&(C=j.fetched_at);const T=Array.isArray((u=j.data)==null?void 0:u.items)?j.data.items:[];k.push(...T),N=1,typeof((f=j.data)==null?void 0:f.total)=="number"&&j.data.total>y&&(y=j.data.total);const F=typeof((b=j.data)==null?void 0:b.pages)=="number"&&j.data.pages>0?j.data.pages:y>0?Math.ceil(y/v):null;if(T.length>=v&&S>1&&(F===null||F>1)){const P=F!==null?Math.min(S,F):S,Q=[];for(let O=2;O<=P;O++)Q.push(O);if(Q.length>0){const O=await er(Q,Jn,L=>x(L));for(let L=0;L<O.length;L++){const J=O[L];if(J.status==="error"){if(((h=J.error)==null?void 0:h.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:_,error:J.error};M=!0;break}J.status==="stale"&&($=!0),J.fetched_at&&(!C||J.fetched_at>C)&&(C=J.fetched_at);const V=Array.isArray((g=J.data)==null?void 0:g.items)?J.data.items:[];if(k.push(...V),N+=1,typeof((w=J.data)==null?void 0:w.total)=="number"&&J.data.total>y&&(y=J.data.total),V.length<v)break}}}(y>k.length||F!==null&&F>S||N===S&&k.length>=S*v)&&(M=!0);const G=Math.max(y,k.length);G>k.length&&(M=!0);const z={items:k,total:G,pagesFetched:N,maxPages:S,pageSize:v,truncated:M,sampleSize:k.length,notice:M&&k.length>0?cs(k.length):null,byModel:ls(k),byGroup:ds(k,p),byApiKey:us(k),byAgent:oo(k)},H=C||new Date(i()).toISOString();return k.length===0?{status:"empty",data:z,fetched_at:H,source:$?"cache":"mcp",route:_}:{status:$?"stale":"live",data:z,fetched_at:H,source:$?"cache":"mcp",route:_}}}}function ps(t){const e=String(t||"").trim().toLowerCase();return e?e.includes("openai")?"OpenAI":e.includes("anthropic")||e.includes("claude")?"Claude":e.includes("antigravity")?"Antigravity":e.includes("gemini")?"Gemini":e.includes("grok")?"Grok":t.replace(/^nexusmind_/,""):"Roteador local"}function ku(t){if(t.length===0)return null;const e=[...t].sort((a,o)=>a-o);return e[Math.floor(e.length/2)]}async function ms(t,e={}){const a=e.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const l=await Ya(t),d=Array.isArray(l?.recent_events)?l.recent_events:[];for(const s of d){const c=String(s.provider||"nexusmind_router").trim()||"nexusmind_router";let m=n.get(c);m||(m={id:c,label:ps(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,m)),m.total+=1,Number(s.status)>=200&&Number(s.status)<300&&(m.ok+=1);const p=Number(s.latency_ms);Number.isFinite(p)&&p>0&&m.latencies.push(p)}}catch{}try{const l=e.qualityBench??Ia();for(const d of Object.values(l||{})){if(!d||typeof d!="object")continue;const s=String(d.group||"quality_bench").trim()||"quality_bench";let c=n.get(s);c||(c={id:s,label:ps(s),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(s,c)),c.total+=1,d.online&&d.toolCallOk!==!1&&(c.ok+=1),typeof d.latencyMs=="number"&&Number.isFinite(d.latencyMs)&&d.latencyMs>0&&c.latencies.push(d.latencyMs)}}catch{}const r=Array.from(n.values()).filter(l=>l.total>0).map(l=>({id:l.id,label:l.label,availabilityPct:Math.round(l.ok/l.total*1e3)/10,p50Ms:ku(l.latencies),requests:l.total,source:l.source})).sort((l,d)=>d.requests-l.requests),i=new Date(a()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function wu(){try{const t=new URL(Ro),e=t.hostname.startsWith("api.")?t.hostname:`api.${t.hostname}`;return`${t.protocol}//${e}`}catch{return"https://api.nexusmind.digital"}}const Nt=wu(),ot=`${Nt}/v1`,co=`${Nt}/v1beta`;function Fa(t){return`${t}_API_KEY`}const gs=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Fa("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:Nt,piApi:"anthropic-messages",piBaseUrl:Nt,apiKeyEnv:Fa("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,nativeBaseUrl:co,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Fa("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Fa("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Fa("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),_u=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function aa(t,e){const a=String(t||"").trim().toLowerCase();if(a==="claude")return"anthropic";if(a==="xai")return"grok";if(a==="google"||a==="google-ai"||a==="vertex-gemini")return"gemini";if(a)return a;const o=String(e||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function tr(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function po(t,e){const a=aa(t,e),o=gs[a];if(o)return o;const n=a==="custom"?String(e||"").trim()||"Grupo":a.charAt(0).toUpperCase()+a.slice(1),r=tr(a==="custom"?e||"custom":a).toUpperCase();return{platformKey:a,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Fa(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function mo(t,e){const a=aa(t.platform,t.name),o=_u[a];if(o&&!e.has(o))return e.add(o),o;const n=tr(t.name||a),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!e.has(r))return e.add(r),r;const i=`${r}_${t.id}`;return e.add(i),i}function Su(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"1x":`${Number(t.toFixed(2))}x`}function fs(t){const e=Array.isArray(t.keys)?t.keys:[],a=t.rates&&typeof t.rates=="object"?t.rates:{},o=t.localKeys&&typeof t.localKeys=="object"?t.localKeys:{},n=new Map;for(const c of Array.isArray(t.groups)?t.groups:[])c&&typeof c.id=="number"&&n.set(c.id,c);for(const c of e)c!=null&&c.group&&typeof c.group.id=="number"&&!n.has(c.group.id)&&n.set(c.group.id,c.group);const r=new Map;for(const c of e)!c||typeof c.group_id!="number"||String(c.status||"active").toLowerCase()!=="active"||r.has(c.group_id)||r.set(c.group_id,c);const i={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},l=Array.from(n.values()).sort((c,m)=>{const p=i[aa(c.platform,c.name)]??99,u=i[aa(m.platform,m.name)]??99;return p!==u?p-u:String(c.name||"").localeCompare(String(m.name||""))}),d=new Set,s=[];for(const c of l){const m=mo(c,d),p=po(c.platform,c.name),u=r.get(c.id)||null,f=typeof o[m]=="string"?o[m].trim():"",b=(typeof u?.key=="string"?u.key.trim():"")||f,h=!!(u||f),g=String(c.status||"active").toLowerCase(),w=g==="active",_=w&&h;let v=null;w?h||(v="Sem chave ativa vinculada a este grupo"):v=`Grupo inativo na conta (${g})`;const S=a[String(c.id)],x=typeof S=="number"&&Number.isFinite(S)&&S>0?S:typeof c.rate_multiplier=="number"&&Number.isFinite(c.rate_multiplier)&&c.rate_multiplier>0?c.rate_multiplier:1,k=String(c.name||p.label).trim()||p.label,y=k.toLowerCase().startsWith("nexusmind")?k:`NexusMind ${k}`;s.push({id:m,groupId:c.id,platformKey:p.platformKey,platformLabel:p.label,groupName:k,displayName:y,description:String(c.description||"").trim()||`Grupo ${k} (${p.label}) via NexusMind Gateway`,logoKey:p.logoKey,accentToken:p.accentToken,accentSoftToken:p.accentSoftToken,accentBorderToken:p.accentBorderToken,rateMultiplier:x,subscriptionType:String(c.subscription_type||"standard"),isExclusive:!!c.is_exclusive,status:g,hasActiveKey:h,enabled:_,disabledReason:v,activeKeyId:u?.id??null,activeKeyName:u?.name??null,defaultKey:b,defaultModel:p.defaultModel,defaultCtx:p.defaultCtx,defaultOut:p.defaultOut,engine:p.engine,baseUrl:p.baseUrl,nativeBaseUrl:p.nativeBaseUrl,piApi:p.piApi,piBaseUrl:p.piBaseUrl,apiKeyEnv:p.apiKeyEnv,isGenericPlatform:p.isGeneric,isOfflineFallback:!1})}return s}function ar(t={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(e=>{const a=po(e.platform,e.name),o=typeof t[e.id]=="string"?t[e.id].trim():"",n=!!o;return{id:e.id,groupId:null,platformKey:a.platformKey,platformLabel:a.label,groupName:e.name,displayName:`NexusMind ${e.name}`,description:`${e.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:a.logoKey,accentToken:a.accentToken,accentSoftToken:a.accentSoftToken,accentBorderToken:a.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:o,defaultModel:a.defaultModel,defaultCtx:a.defaultCtx,defaultOut:a.defaultOut,engine:a.engine,baseUrl:a.baseUrl,nativeBaseUrl:a.nativeBaseUrl,piApi:a.piApi,piBaseUrl:a.piBaseUrl,apiKeyEnv:a.apiKeyEnv,isGenericPlatform:a.isGeneric,isOfflineFallback:!0}})}function or(t){const e={};for(const a of t)a!=null&&a.id&&(e[a.id]=a);return e}async function nr(t,e){var a;const o=await e.getToken(),n=Pt(o,e.preferMcp);let r,i,l=null;if(n){const u=Ft(t,{mcpUrl:e.mcpUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now?()=>e.now().getTime():void 0}),[f,b]=await Promise.all([u.listGroups(),u.listApiKeys({page:1,page_size:100})]);r=f,i=b}else{const u=ha(t,{baseUrl:e.baseUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now}),[f,b,h]=await Promise.all([u.listAvailableGroups(),u.listApiKeys({page:1,page_size:100}),u.getUserGroupRates()]);r=f,i=b,l=h}const d=Array.isArray(r.data)?r.data:[],s=Array.isArray((a=i.data)==null?void 0:a.items)?i.data.items:[],c=l!=null&&l.data&&typeof l.data=="object"?l.data:null;if((r.status==="error"||r.status==="empty")&&d.length===0&&s.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_groups":"/groups/available",error:r.error||i.error};const m=fs({groups:d,keys:s,rates:c,localKeys:e.localKeys}),p=r.status==="stale"||i.status==="stale";return{status:m.length===0?"empty":p?"stale":"live",data:m,fetched_at:r.fetched_at||i.fetched_at||(e.now?e.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_groups":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function vs(t){const e={};for(const a of t)a!=null&&a.id&&(e[a.id]={id:a.id,groupName:a.groupName,platform:a.platformKey,engine:a.engine,api_key_env:a.apiKeyEnv,base_url:a.baseUrl,...a.nativeBaseUrl?{native_base_url:a.nativeBaseUrl}:{},display_name:a.displayName,description:a.description,default_ctx:a.defaultCtx,default_out:a.defaultOut,default_model:a.defaultModel,pi_api:a.piApi,pi_baseUrl:a.piBaseUrl,rate_multiplier:a.rateMultiplier,enabled:a.enabled});return e}const rr="nm_model_catalog_snapshot_v1",hs=5*60*1e3,ys=10*60*1e3,go="chave sem segredo neste computador",bs="o Pi v\xEA as mudan\xE7as depois de reiniciar o Buzz";let ir=null;function fo(t){ir=t}function sr(){return ir}const Cu=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function Nu(t){if(typeof TextEncoder<"u")return new TextEncoder().encode(t);const e=[];for(let a=0;a<t.length;a++){let o=t.charCodeAt(a);o<128?e.push(o):o<2048?e.push(192|o>>6,128|o&63):e.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(e)}function Mu(t){const e=Nu(t),a=e.length*8,o=Math.ceil((e.length+9)/64)*64,n=new Uint8Array(o);n.set(e),n[e.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(a/4294967296),!1),r.setUint32(o-4,a>>>0,!1);let i=1779033703,l=3144134277,d=1013904242,s=2773480762,c=1359893119,m=2600822924,p=528734635,u=1541459225;const f=new Uint32Array(64);for(let b=0;b<o;b+=64){for(let y=0;y<16;y++)f[y]=r.getUint32(b+y*4,!1);for(let y=16;y<64;y++){const N=(f[y-15]>>>7|f[y-15]<<25)^(f[y-15]>>>18|f[y-15]<<14)^f[y-15]>>>3,M=(f[y-2]>>>17|f[y-2]<<15)^(f[y-2]>>>19|f[y-2]<<13)^f[y-2]>>>10;f[y]=f[y-16]+N+f[y-7]+M>>>0}let h=i,g=l,w=d,_=s,v=c,S=m,x=p,k=u;for(let y=0;y<64;y++){const N=(v>>>6|v<<26)^(v>>>11|v<<21)^(v>>>25|v<<7),M=v&S^~v&x,C=k+N+M+Cu[y]+f[y]>>>0,$=(h>>>2|h<<30)^(h>>>13|h<<19)^(h>>>22|h<<10),j=h&g^h&w^g&w,T=$+j>>>0;k=x,x=S,S=v,v=_+C>>>0,_=w,w=g,g=h,h=C+T>>>0}i=i+h>>>0,l=l+g>>>0,d=d+w>>>0,s=s+_>>>0,c=c+v>>>0,m=m+S>>>0,p=p+x>>>0,u=u+k>>>0}return[i,l,d,s,c,m,p,u].map(b=>b.toString(16).padStart(8,"0")).join("")}function lr(t){if(t===null||typeof t!="object")return JSON.stringify(t);if(Array.isArray(t))return`[${t.map(a=>lr(a)).join(",")}]`;const e=t;return`{${Object.keys(e).sort().map(a=>`${JSON.stringify(a)}:${lr(e[a])}`).join(",")}}`}function dr(t){const e={keys:[...t.keys].sort((a,o)=>a.id-o.id).map(a=>({id:a.id,name:a.name,status:a.status,group_id:a.group_id,expires_at:a.expires_at})),groups:[...t.groups].sort((a,o)=>a.id-o.id||a.provider_id.localeCompare(o.provider_id)).map(a=>({id:a.id,provider_id:a.provider_id,name:a.name,platform:a.platform,rate_multiplier:a.rate_multiplier,has_key:a.has_key,has_local_secret:a.has_local_secret,accounts:a.accounts,models:[...a.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return Mu(lr(e))}function oa(t){if(t==null||t==="")return null;const e=Number(t);return Number.isFinite(e)?e:null}function ur(t,e=1){const a=Number(t);return Number.isFinite(a)&&a>0?a:e}function Au(t){const e=String(t||"").trim().toLowerCase();return e==="litellm"||e==="models.dev"||e==="openrouter"||e==="override"||e==="channel"||e==="none"?e:"none"}function Tu(t,e){if(!t||typeof t!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:e};const a=Au(t.source),o=oa(t.input_per_mtok),n=oa(t.output_per_mtok),r=oa(t.cache_read_per_mtok),i=oa(t.cache_write_per_mtok),l=ur(t.effective_multiplier,e);return a==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:l}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:a,effective_multiplier:l}}function zu(t,e){const a=String(typeof t=="string"?t:t?.id||"").trim();if(!a)return null;const o=typeof t=="object"&&t!==null?t:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:a,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:Tu(o.price,e),context_window:oa(o.context_window??o.contextWindow),max_output:oa(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function xs(t){const e=new Map,a=new Map,o=new Map;if(!t)return{byProviderId:e,byGroupId:a,byKeyId:o};if(Array.isArray(t)){for(const n of t){const r=String(n?.secret||"").trim();r&&(n.providerId&&e.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&a.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:e,byGroupId:a,byKeyId:o}}for(const[n,r]of Object.entries(t)){const i=String(r||"").trim();i&&e.set(n.trim(),i)}return{byProviderId:e,byGroupId:a,byKeyId:o}}function ks(t,e){if(e&&String(e).trim())return String(e).trim();const a=String(t||"").trim();return a?a.length<=10?`${a.slice(0,3)}\u2026`:`${a.slice(0,6)}\u2026${a.slice(-4)}`:""}function ws(t,e={}){const a=e.nowIso||new Date().toISOString(),o=xs(e.localKeys),n=Array.isArray(t?.keys)?t.keys:[],r=Array.isArray(t?.groups)?t.groups:[],i=new Set,l=new Map,d=[...r].sort((u,f)=>Number(u?.id??0)-Number(f?.id??0));for(const u of d){const f=Number(u?.id);if(!Number.isFinite(f))continue;const b=typeof u?.provider_id=="string"&&u.provider_id.trim()?u.provider_id.trim():null;if(b&&!i.has(b))i.add(b),l.set(f,b);else{const h=mo({id:f,name:String(u?.name||""),platform:String(u?.platform||"")},i);l.set(f,h)}}const s=n.filter(u=>u&&typeof u=="object").map(u=>{const f=Number(u.id),b=typeof u.group_id=="number"&&Number.isFinite(u.group_id)?u.group_id:null,h=b!==null?l.get(b):void 0,g=!!(o.byKeyId.has(f)||b!==null&&o.byGroupId.has(b)||h&&o.byProviderId.has(h));return{id:Number.isFinite(f)?f:0,name:String(u.name||"").trim()||`Chave #${f}`,status:String(u.status||"active").trim().toLowerCase(),key_hint:ks(null,u.key_hint),group_id:b,expires_at:typeof u.expires_at=="string"?u.expires_at:null,has_local_secret:g}}),c=new Map;for(const u of s){if(u.group_id===null)continue;const f=c.get(u.group_id)||[];f.push(u),c.set(u.group_id,f)}const m=d.filter(u=>u&&typeof u=="object").map(u=>{const f=Number(u.id),b=String(u.name||"").trim()||`Grupo #${f}`,h=aa(u.platform,b),g=l.get(f)||mo({id:f,name:b,platform:h},i),w=ur(u.rate_multiplier,1),_=c.get(f)||[],v=_.some(F=>F.status==="active"),S=typeof u.has_key=="boolean"?u.has_key:v,x=!!(o.byProviderId.has(g)||o.byGroupId.has(f)||_.some(F=>F.has_local_secret)),k=S&&!x,y=k?go:null,N=Array.isArray(u.models)?u.models:[],M=new Map;for(const F of N){const G=zu(F,w);G&&!M.has(G.id)&&M.set(G.id,G)}const C=u.endpoints&&typeof u.endpoints=="object"?u.endpoints:{},$={openai:typeof C.openai=="string"&&C.openai.trim()?C.openai.trim():ot,anthropic:typeof C.anthropic=="string"&&C.anthropic.trim()?C.anthropic.trim():Nt,...typeof C.gemini=="string"&&C.gemini.trim()?{gemini:C.gemini.trim()}:h==="gemini"?{gemini:co}:{}},j=u.accounts&&typeof u.accounts=="object"?u.accounts:null,T=j?{active:Math.max(0,Number(j.active)||0),rate_limited:Math.max(0,Number(j.rate_limited)||0),error:Math.max(0,Number(j.error)||0)}:null;return{id:Number.isFinite(f)?f:0,provider_id:g,name:b,platform:h,rate_multiplier:w,has_key:S,has_local_secret:x,warning:y,needs_key_paste:k,endpoints:$,accounts:T,models:Array.from(M.values()).sort((F,G)=>F.id.localeCompare(G.id)),keys:_}}),p=(typeof t?.hash=="string"&&t.hash.trim()?t.hash.trim():"")||dr({keys:s,groups:m});return{generated_at:typeof t?.generated_at=="string"&&t.generated_at.trim()?t.generated_at.trim():a,synced_at:a,hash:p,source:e.source??"mcp",keys:s,groups:m}}function Ea(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function $u(t,e){return t.input_per_mtok!==e.input_per_mtok||t.output_per_mtok!==e.output_per_mtok||t.cache_read_per_mtok!==e.cache_read_per_mtok||t.cache_write_per_mtok!==e.cache_write_per_mtok||t.source!==e.source}function _s(t,e){if(!t){const g=e.groups.map(S=>({id:S.id,providerId:S.provider_id,name:S.name,modelCount:S.models.length})),w=e.keys.map(S=>({id:S.id,name:S.name,groupId:S.group_id})),_=e.groups.reduce((S,x)=>S+x.models.length,0),v=e.groups.reduce((S,x)=>S+x.models.filter(k=>!k.available).length,0);return{hasChanges:g.length>0||w.length>0||_>0,affectsPi:_>0||g.length>0,groupsAdded:g,groupsRemoved:[],keysAdded:w,keysRemoved:[],groupDiffs:[],totalModelsAdded:_,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:v}}const a=new Map;for(const g of t.groups)a.set(g.id,g);const o=new Map;for(const g of e.groups)o.set(g.id,g);const n=new Map;for(const g of t.keys)n.set(g.id,g);const r=new Map;for(const g of e.keys)r.set(g.id,g);const i=[],l=[],d=[],s=[],c=[];for(const g of e.keys)n.has(g.id)||d.push({id:g.id,name:g.name,groupId:g.group_id});for(const g of t.keys)r.has(g.id)||s.push({id:g.id,name:g.name,groupId:g.group_id});let m=0,p=0,u=0,f=0;for(const g of e.groups){const w=a.get(g.id);if(!w){i.push({id:g.id,providerId:g.provider_id,name:g.name,modelCount:g.models.length}),m+=g.models.length,f+=g.models.filter(M=>!M.available).length;continue}const _=new Map;for(const M of w.models)_.set(M.id,M);const v=new Map;for(const M of g.models)v.set(M.id,M);const S=[],x=[],k=[],y=[],N=[];for(const M of g.models){const C=_.get(M.id);C?($u(C.price,M.price)&&k.push({modelId:M.id,beforeInput:C.price.input_per_mtok,afterInput:M.price.input_per_mtok,beforeOutput:C.price.output_per_mtok,afterOutput:M.price.output_per_mtok}),C.available&&!M.available?y.push(M.id):!C.available&&M.available&&N.push(M.id)):(S.push(M.id),M.available||y.push(M.id))}for(const M of w.models)v.has(M.id)||x.push(M.id);(S.length>0||x.length>0||k.length>0||y.length>0||N.length>0)&&(c.push({groupId:g.id,providerId:g.provider_id,groupName:g.name,modelsAdded:S,modelsRemoved:x,priceChanges:k,becameUnavailable:y,becameAvailable:N}),m+=S.length,p+=x.length,u+=k.length,f+=y.length)}for(const g of t.groups)o.has(g.id)||(l.push({id:g.id,providerId:g.provider_id,name:g.name}),p+=g.models.length);const b=i.length>0||l.length>0||d.length>0||s.length>0||c.length>0,h=i.length>0||l.length>0||m>0||p>0||u>0||c.some(g=>g.becameUnavailable.length>0||g.becameAvailable.length>0);return{hasChanges:b,affectsPi:h,groupsAdded:i,groupsRemoved:l,keysAdded:d,keysRemoved:s,groupDiffs:c,totalModelsAdded:m,totalModelsRemoved:p,totalPriceChanges:u,totalUnavailable:f}}function Ss(t){if(!t.hasChanges)return null;const e=[];for(const o of t.groupsAdded)e.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of t.groupsRemoved)e.push(`-grupo ${o.name}`);for(const o of t.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&e.push(`${o.groupName}: ${n.join(", ")}`)}if(e.length===0&&(t.keysAdded.length>0&&e.push(`+${t.keysAdded.length} ${t.keysAdded.length===1?"chave":"chaves"}`),t.keysRemoved.length>0&&e.push(`-${t.keysRemoved.length} ${t.keysRemoved.length===1?"chave":"chaves"}`)),e.length===0)return null;const a=e.slice(0,3).join(" \xB7 ")+(e.length>3?` (+${e.length-3})`:"");return t.affectsPi?`${a} \u2014 ${bs}`:a}function Cs(t,e={}){const a=[];for(const o of t.groups){if(!o.models||o.models.length===0)continue;const n=aa(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||Nt:o.endpoints.openai||ot,l=o.models.filter(s=>s.available!==!1).map(s=>{const c={id:s.id,name:s.name||s.id};return typeof s.context_window=="number"&&Number.isFinite(s.context_window)&&s.context_window>0&&(c.contextWindow=s.context_window),typeof s.max_output=="number"&&Number.isFinite(s.max_output)&&s.max_output>0&&(c.maxTokens=s.max_output),typeof s.reasoning=="boolean"&&(c.reasoning=s.reasoning),Array.isArray(s.thinking_levels)&&s.thinking_levels.length>0&&(c.thinkingLevels=[...s.thinking_levels]),Array.isArray(s.input)&&s.input.length>0&&(c.input=[...s.input]),s.price.source!=="none"&&s.price.input_per_mtok!==null&&s.price.output_per_mtok!==null&&(c.cost={input:s.price.input_per_mtok,output:s.price.output_per_mtok,...s.price.cache_read_per_mtok!==null?{cacheRead:s.price.cache_read_per_mtok}:{},...s.price.cache_write_per_mtok!==null?{cacheWrite:s.price.cache_write_per_mtok}:{}}),typeof s.tier=="string"&&s.tier.trim()&&(c.tier=s.tier.trim()),c});if(l.length===0)continue;const d=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;a.push({id:o.provider_id,name:d,api:r,baseUrl:i,models:l})}return{version:1,generatedAt:t.generated_at,source:e.sourceVersion||"nexusmind-buzz-plugin",providers:a}}function Ns(t){const e={};for(const a of t.groups){if(!a.models||a.models.length===0)continue;const o=po(a.platform,a.name),n=o.engine,r=n==="anthropic"?a.endpoints.anthropic||Nt:a.endpoints.openai||ot,i=a.models.filter(d=>d.available!==!1).map(d=>{const s={name:d.id};return typeof d.context_window=="number"&&Number.isFinite(d.context_window)&&d.context_window>0&&(s.context_limit=d.context_window),d.price.source!=="none"&&d.price.input_per_mtok!==null&&d.price.output_per_mtok!==null&&(s.input_token_cost=d.price.input_per_mtok/1e6,s.output_token_cost=d.price.output_per_mtok/1e6),s});if(i.length===0)continue;const l=a.name.toLowerCase().startsWith("nexusmind")?a.name:`NexusMind ${a.name}`;e[`custom_${a.provider_id}`]={name:`custom_${a.provider_id}`,engine:n,display_name:l,description:`Grupo ${a.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return e}function Iu(t,e={}){return async({piCatalog:a,gooseProviders:o})=>{var n;if(!((n=t?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(e.piAgentDir||"~/.pi/agent/extensions/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=e.gooseConfigDir||"~/.config/goose/custom_providers";let l=!1,d=!1;const s=[];try{await t.host.writeFile(r,`${JSON.stringify(a,null,2)}
`),l=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,m]of Object.entries(o)){const p=`${i.replace(/\/+$/,"")}/${c}.json`;await t.host.writeFile(p,`${JSON.stringify(m,null,2)}
`),s.push(p)}d=s.length>0}catch(c){return{piWritten:l,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:l,gooseWritten:d,piPath:r,goosePaths:s}}}function Pu(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Fu(t){if(!t)return null;try{const e=t.getItem(rr);if(!e)return null;const a=JSON.parse(e);if(a&&typeof a=="object"&&typeof a.hash=="string"&&Array.isArray(a.groups))return a}catch{}return null}function cr(t,e){if(t)try{t.setItem(rr,JSON.stringify(e))}catch{}}async function Eu(t,e,a,o){var n,r,i,l;const[d,s]=await Promise.all([e.listApiKeys({page:1,page_size:100},{bypassCache:!0}),e.listGroups({bypassCache:!0})]),c=Array.isArray((n=d.data)==null?void 0:n.items)?d.data.items:[],m=Array.isArray(s.data)?s.data:[];if(d.status==="error"&&s.status==="error"&&c.length===0&&m.length===0)return{ok:!1,error:((r=d.error)==null?void 0:r.message)||((i=s.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const p=new Map;for(const _ of m)_&&typeof _.id=="number"&&p.set(_.id,_);for(const _ of c)_!=null&&_.group&&typeof _.group.id=="number"&&!p.has(_.group.id)?p.set(_.group.id,_.group):typeof _?.group_id=="number"&&!p.has(_.group_id)&&p.set(_.group_id,{id:_.group_id,name:_.name||`Grupo #${_.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const u=xs(a),f=new Set,b=Array.from(p.values()).sort((_,v)=>_.id-v.id),h=[],g=[];for(const _ of b){const v=aa(_.platform,_.name),S=mo(_,f),x=ur(_.rate_multiplier,1),k=c.filter(F=>F&&F.group_id===_.id);let y=u.byProviderId.get(S)||u.byGroupId.get(_.id)||"";const N=k.map(F=>{const G=u.byKeyId.get(F.id)||(typeof F.key=="string"&&F.key.trim()?F.key.trim():"")||y;!y&&G&&(y=G);const z={id:F.id,name:String(F.name||`Chave #${F.id}`),status:String(F.status||"active").toLowerCase(),key_hint:ks(F.key,F.key_hint),group_id:_.id,expires_at:typeof F.expires_at=="string"?F.expires_at:null,has_local_secret:!!G};return h.push(z),z}),M=N.some(F=>F.status==="active")||!!y,C=!!y,$=M&&!C,j=$?go:null;let T=[];if(C&&(l=t?.host)!=null&&l.request)try{const F=await t.host.request({url:`${ot}/models`,method:"GET",headers:{Authorization:`Bearer ${y}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if(F.status>=200&&F.status<300&&F.body){const G=JSON.parse(F.body),z=Array.isArray(G?.data)?G.data:Array.isArray(G)?G:[],H=new Set;for(const P of z){const Q=String(typeof P=="string"?P:P?.id||"").trim();!Q||H.has(Q)||(H.add(Q),T.push({id:Q,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:x},context_window:oa(P?.context_window??P?.context_length),max_output:oa(P?.max_output??P?.max_completion_tokens),input:Array.isArray(P?.input)?P.input:[],reasoning:typeof P?.reasoning=="boolean"?P.reasoning:null,available:!0}))}T.sort((P,Q)=>P.id.localeCompare(Q.id))}}catch{}g.push({id:_.id,provider_id:S,name:String(_.name||`Grupo #${_.id}`).trim(),platform:v,rate_multiplier:x,has_key:M,has_local_secret:C,warning:j,needs_key_paste:$,endpoints:{openai:ot,anthropic:Nt,...v==="gemini"?{gemini:co}:{}},accounts:null,models:T,keys:N})}const w=dr({keys:h,groups:g});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:w,source:"fallback",keys:h,groups:g}}}function na(t){const e=t!==void 0?t:ir;return!e||!Array.isArray(e.groups)?[]:e.groups}function vo(t,e){const a=na(e).find(o=>{if(typeof t=="number")return o.id===t;const n=String(t||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return a?a.models:[]}function pr(t,e,a){const o=String(t||"").trim();if(!o)return null;if(e!=null&&e!==""){const n=vo(e,a).find(r=>r.id===o);return n?n.price:null}for(const n of na(a)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function ho(t,e={}){return(t||[]).map(a=>{var o,n,r;const i=po(a.platform,a.name),l=a.keys.find(p=>p.status==="active")||a.keys[0]||null,d=typeof e[a.provider_id]=="string"?e[a.provider_id].trim():"",s=a.has_key,c=a.has_key?a.warning||null:"Sem chave ativa vinculada a este grupo",m=a.name.toLowerCase().startsWith("nexusmind")?a.name:`NexusMind ${a.name}`;return{id:a.provider_id,groupId:a.id,platformKey:i.platformKey,platformLabel:i.label,groupName:a.name,displayName:m,description:`Grupo ${a.name} (${i.label}) \xB7 ${a.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:a.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:a.has_key,enabled:s,disabledReason:c,activeKeyId:l?.id??null,activeKeyName:l?.name??null,defaultKey:d,defaultModel:((o=a.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=a.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=a.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:a.endpoints.openai||i.baseUrl,nativeBaseUrl:a.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?a.endpoints.anthropic||i.piBaseUrl:a.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1}})}function Ms(t,e={}){const a=e.storage!==void 0?e.storage:Pu(),o=e.staleMs??hs,n=e.pollIntervalMs??ys,r=e.now??(()=>Date.now()),i=e.targetWriter??Iu(t,{piAgentDir:e.piAgentDir,gooseConfigDir:e.gooseConfigDir}),l=e.mcpClient??Ft(t,{mcpUrl:e.mcpUrl,getToken:e.getToken??(()=>null),storage:a,now:r});let d=Fu(a);d&&fo(d);let s=null,c=null;const m=new Set,p=v=>{for(const S of m)try{S(v)}catch{}},u=()=>{if(!(d!=null&&d.synced_at))return!0;const v=Date.parse(d.synced_at);return Number.isFinite(v)?r()-v>=o:!0};async function f(v={}){var S,x,k;const y=!!v.force,N=v.reason??(y?"manual":"open");if(N==="open"&&!y&&d&&!u())return{status:"fresh",reason:N,source:"cache",unchanged:!0,filesWritten:!1,snapshot:d,diff:Ea(),banner:null,writeResult:null};const M=new Date(r()).toISOString(),C=e.getLocalKeys?await Promise.resolve(e.getLocalKeys()).catch(()=>({})):{},$=d,j=!y&&$!=null&&$.hash?$.hash:void 0;let T=null,F=!1;if(e.forceFallback)F=!0;else{const L=await l.getModelCatalog(j?{if_none_match:j}:{},{bypassCache:!0});if(L.status==="live"&&L.data){const J=L.data;if(J&&typeof J=="object"&&J.unchanged===!0&&$){const V={...$,synced_at:M};d=V,fo(V),cr(a,V);const B={status:"unchanged",reason:N,source:"mcp",unchanged:!0,filesWritten:!1,snapshot:V,diff:Ea(),banner:null,writeResult:null};return p(B),B}T=ws(J,{localKeys:C,nowIso:M,source:"mcp"})}else if(L.status==="error"&&xu((S=L.error)==null?void 0:S.http_status,(x=L.error)==null?void 0:x.message))F=!0;else{const J={status:"error",reason:N,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ea(),banner:null,writeResult:null,error:((k=L.error)==null?void 0:k.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return p(J),J}}if(F){const L=await Eu(t,l,C,M);if(!L.ok){const J={status:"error",reason:N,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ea(),banner:null,writeResult:null,error:L.error};return p(J),J}T=L.snapshot}if(!T){const L={status:"error",reason:N,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ea(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return p(L),L}if($&&$.hash===T.hash){const L={...$,synced_at:M};d=L,fo(L),cr(a,L);const J={status:"unchanged",reason:N,source:T.source,unchanged:!0,filesWritten:!1,snapshot:L,diff:Ea(),banner:null,writeResult:null};return p(J),J}const G=_s($,T),z=Cs(T,{sourceVersion:e.sourceVersion}),H=Ns(T),P=await i({snapshot:T,piCatalog:z,gooseProviders:H});d=T,fo(T),cr(a,T);const Q=Ss(G),O={status:"updated",reason:N,source:T.source,unchanged:!1,filesWritten:!!(P!=null&&P.piWritten||P!=null&&P.gooseWritten),snapshot:T,diff:G,banner:Q,writeResult:P,...P!=null&&P.error?{error:P.error}:{}};return p(O),O}function b(v={}){return s||(s=f(v).finally(()=>{s=null}),s)}function h(){return g(),b({force:!1,reason:"open"}),c=setInterval(()=>{b({force:!1,reason:"interval"})},n),()=>g()}function g(){c!==null&&(clearInterval(c),c=null)}function w(){return b({force:!0,reason:"key_change"})}function _(v){return m.add(v),()=>{m.delete(v)}}return{sync:b,startAutoRefresh:h,stopAutoRefresh:g,notifyKeyChanged:w,subscribe:_,isStale:u,getSnapshot:()=>d,groupsWithModels:()=>na(d),modelsByGroup:v=>vo(v,d),priceOf:(v,S)=>pr(v,S,d)}}const mr={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},As="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",Du=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],Ou=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],Lu="nexusmind_model_ranking",Ts="nexusmind_routing_policy";function wa(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Ts);if(!a)return{...mr};const o=JSON.parse(a);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...mr}}}function qu(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,Ts,JSON.stringify(t))}catch{}}function zs(t){return typeof t=="string"?t:t instanceof Uint8Array?new TextDecoder("utf-8").decode(t):t instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(t)):ArrayBuffer.isView(t)?new TextDecoder("utf-8").decode(new Uint8Array(t.buffer,t.byteOffset,t.byteLength)):String(t??"")}function kt(t,e){const a=String(t||"").toLowerCase(),o=Object.values(e),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(a.includes("grok")){const r=e.nexusmind_grok||n("grok");if(r)return r}if(a.includes("/")||a.includes(":free")){const r=e.nexusmind_openai||n("openai");if(r)return r}if(a.includes("antigravity")||a.includes("thinking")||a.includes("-high")||a.includes("-medium")||a.includes("-low")){const r=e.nexusmind_antigravity||n("antigravity");if(r)return r}if(a.includes("gemini")){const r=e.nexusmind_gemini||n("gemini")||e.nexusmind_antigravity||n("antigravity");if(r)return r}if(a.includes("claude")){const r=e.nexusmind_anthropic||n("anthropic");if(r)return r}return e.nexusmind_openai?e.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function ra(t){var e;const a=t?.host;if(typeof a?.readFile!="function")return{sampleSize:0,byModel:{}};for(const o of Du)try{const n=await a.readFile(o);if(!n)continue;const r=JSON.parse(zs(n));if(r&&typeof r.byModel=="object"&&r.sampleSize>0)return{sampleSize:Number(r.sampleSize||0),byModel:r.byModel}}catch{}for(const o of Ou)try{const n=await a.readFile(o);if(!n||(typeof n=="string"?n.length:n?.byteLength??0)>12e6)continue;const r=JSON.parse(zs(n)),i=Array.isArray((e=r?.data)==null?void 0:e.items)?r.data.items:Array.isArray(r?.items)?r.items:Array.isArray(r)?r:[];if(i.length===0)continue;const l=new Map;for(const s of i){const c=String(s?.model||"").trim();if(!c)continue;let m=l.get(c);m||(m={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},l.set(c,m)),m.calls+=1;const p=Number(s?.actual_cost??s?.total_cost??0);Number.isFinite(p)&&p>=0&&(m.cost+=p);const u=Number(s?.duration_ms);Number.isFinite(u)&&u>0&&u<6e5&&(m.durSum+=u,m.durN+=1);const f=Number(s?.first_token_ms);Number.isFinite(f)&&f>0&&f<12e4&&(m.ttftSum+=f,m.ttftN+=1);const b=Number(s?.input_tokens??0),h=Number(s?.cache_read_tokens??0);Number.isFinite(b)&&b>0&&(m.inputTok+=b),Number.isFinite(h)&&h>0&&(m.cacheReadTok+=h),typeof s?.created_at=="string"&&(!m.lastSeen||s.created_at>m.lastSeen)&&(m.lastSeen=s.created_at)}const d={};for(const[s,c]of l.entries()){const m=c.inputTok+c.cacheReadTok;d[s]={calls:c.calls,avgDurationMs:c.durN>0?Math.round(c.durSum/c.durN):null,avgFirstTokenMs:c.ttftN>0?Math.round(c.ttftSum/c.ttftN):null,totalCostUsd:Number(c.cost.toFixed(4)),avgCostUsd:c.calls>0?Number((c.cost/c.calls).toFixed(6)):0,cacheHitPct:m>0?Number((c.cacheReadTok/m*100).toFixed(1)):null,lastSeenAt:c.lastSeen}}return{sampleSize:i.length,byModel:d}}catch{}return{sampleSize:0,byModel:{}}}function Uu(t,e,a,o,n){const r=e==="geral"?"tier2_balanced":e,{capability:i,tierMatch:l}=Uo(t,r),d=a?.calls??0,s=d>0?Math.min(100,Math.round(Math.log10(d+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):a!=null&&a.avgFirstTokenMs&&a.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-a.avgFirstTokenMs/1e3*8))):a!=null&&a.avgDurationMs&&a.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-a.avgDurationMs/1e3*1.4))));const m=a?.avgCostUsd??0,p=m<=0?100:Math.max(10,Math.round(100-Math.min(90,m*1800)));let u;n.strategy==="speed"||e==="tier1_fast"||e==="decision"?u=c*.4+l*.3+s*.15+i*.15:n.strategy==="quality"||e==="tier3_frontier"||e==="reasoning"?u=i*.48+l*.32+s*.1+c*.1:n.strategy==="cost"?u=p*.4+l*.25+s*.2+i*.15:u=i*.32+l*.28+s*.22+c*.18,a!=null&&a.cacheHitPct&&a.cacheHitPct>=50&&(u+=Math.min(5,(a.cacheHitPct-40)/12));const f=Ot(t);return n.forceFree?u+=f?18:-25:f&&(u-=20),o?.status==="ok"?u+=8:o?.status==="error"&&(u-=60),{score:Number(Math.max(0,Math.min(100,u)).toFixed(1)),capabilityScore:i,tierMatchScore:l,adoptionScore:s,speedScore:c}}const Ru=["group/frontier","group/reasoning","group/code","group/fast"],Bu={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function ju(t){const{modelId:e,targetTier:a,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:l}=t,d=e.toLowerCase(),s=l,c=[];if(s&&typeof s=="object")for(const m of Ru){const p=s[m];Array.isArray(p)&&p.some(u=>String(u?.model||"").trim().toLowerCase()===d)&&c.push(m)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const m=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${m}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const m=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(r.online===!1){const m=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(s&&typeof s=="object"){const m=Bu[a];if(m?c.includes(m):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const p=c.map(u=>u.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${p})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function ia(t){var e,a,o,n;const r=t.tier||"geral",i={...mr,...t.policy||{},forceFree:((e=t.policy)==null?void 0:e.forceFree)??t.avoidFree===!1,autoAssignBlocked:Array.isArray((a=t.policy)==null?void 0:a.autoAssignBlocked)?t.policy.autoAssignBlocked:[],tierPins:(o=t.policy)!=null&&o.tierPins?{...t.policy.tierPins}:{}},l=new Set(t.disabledModels||[]),d=new Set(i.autoAssignBlocked.map(S=>S.toLowerCase())),s=t.liveProbes||{},c=t.qualityBench||{},m=t.quarantines||{},p=new Map;for(const S of t.controlPlaneModels||[]){const x=String(S?.model||"").trim();x&&p.set(x.toLowerCase(),S)}const u=new Map;for(const S of t.controlPlaneModels||[]){const x=String(S?.model||"").trim();if(!x||ct(x))continue;const k=S.provider&&t.groups[S.provider]||kt(x,t.groups);u.set(x,{id:x,group:k})}if(t.catalogSnapshot){const S=na(t.catalogSnapshot);for(const x of S){const k=ho([x])[0],y=t.groups[x.provider_id]||{id:x.provider_id,platformKey:k?.platformKey||x.platform||"openai",groupName:k?.groupName||x.name,displayName:k?.displayName||x.name,defaultKey:k?.defaultKey||"",defaultModel:((n=x.models[0])==null?void 0:n.id)||"",defaultCtx:k?.defaultCtx||128e3,defaultOut:k?.defaultOut||8192};for(const N of vo(x.provider_id,t.catalogSnapshot)){const M=String(N?.id||"").trim();!M||ct(M)||u.has(M)||u.set(M,{id:M,group:y})}}}for(const S of t.catalogModels||[]){const x=String(S?.id||"").trim();if(!x||ct(x)||u.has(x))continue;const k=S.primaryGroup&&t.groups[S.primaryGroup]||Array.isArray(S.groups)&&S.groups[0]&&t.groups[S.groups[0]]||kt(x,t.groups);u.set(x,{id:x,group:k})}for(const S of Object.keys(t.usageByModel||{}))!ct(S)&&!u.has(S)&&u.set(S,{id:S,group:kt(S,t.groups)});for(const S of Object.values(t.groups))S.defaultModel&&!ct(S.defaultModel)&&!u.has(S.defaultModel)&&u.set(S.defaultModel,{id:S.defaultModel,group:S});const f=S=>{var x;const k=[];for(const y of u.values()){const N=t.usageByModel[y.id],M=s[y.id],C=c[y.id],$=p.get(y.id.toLowerCase()),j=m[y.id],T=l.has(y.id),F=ct(y.id);if(F)continue;const G=$?.policyState==="blocked",z=t.vipPolicy?va(y.id,y.group.id,t.vipPolicy,t.disabledModels):T||G||d.has(y.id.toLowerCase())?"blocked":$?.policyState==="vip"?"vip":"auto",H=F||G||d.has(y.id.toLowerCase())||z!=="auto",P=!!($!=null&&$.quarantined)||!!($!=null&&$.quarantineReason),Q=!!j||P,O=$?.quarantineReason||j?.reason,L=ju({modelId:y.id,targetTier:S,isDisabled:T,accessMode:z,cpRow:$,qEntry:j,controlPlaneTierLadders:t.controlPlaneTierLadders}),J=Ot(y.id),V=N?.avgCostUsd??$?.avgCostUsd??0,B=i.maxCostPerReqUsd!==null&&V>0&&V>i.maxCostPerReqUsd,le=i.forceFree?!J:!1,ae=M?.status==="ok"?!0:M?.status==="error"?!1:typeof $?.online=="boolean"?$.online:C?C.online:null,E=typeof $?.toolCallOk=="boolean"?$.toolCallOk:C?C.toolCallOk:null,Z=!T&&!H&&!Q&&ae!==!1&&E!==!1&&!B&&!le,X=Uu(y.id,S,N,M,i);let R=X.score;if($&&typeof $.evalScore=="number"){const ge=(x=$.tierScores)==null?void 0:x[S];R=Number(Math.max(0,Math.min(100,typeof ge=="number"?ge:$.evalScore)).toFixed(1))}else C&&(R=C.online?Number(Math.max(0,Math.min(100,X.score*.55+C.qualityScore*.45+(C.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((X.score-50).toFixed(1))));Q&&(R=Math.max(0,Number((R-45).toFixed(1)))),z==="blocked"&&(R=0),k.push({rank:0,model:y.id,group:y.group.id,platform:y.group.platformKey,isFree:J,isDisabled:T,autoAssignBlocked:H,accessMode:z,quarantined:Q,quarantineReason:O,inLadder:L.inLadder,ladderTiers:L.ladderTiers,ladderExclusionReason:L.ladderExclusionReason,qualityScore:typeof $?.qualityScore=="number"?$.qualityScore:C?C.qualityScore:null,toolCallOk:E,eligibleForAuto:Z,score:T?-1:R,capabilityScore:X.capabilityScore,tierMatchScore:X.tierMatchScore,adoptionScore:X.adoptionScore,speedScore:X.speedScore,online:ae,pingLatencyMs:typeof M?.latency=="number"?M.latency:$?.latencyMs??C?.latencyMs??null,pingError:M?.errorMsg||(C!=null&&C.online||C==null?void 0:C.errorMsg),calls:N?.calls??$?.calls??0,avgDurationMs:N?.avgDurationMs??null,avgFirstTokenMs:N?.avgFirstTokenMs??null,cacheHitPct:N?.cacheHitPct??null,avgCostUsd:V,totalCostUsd:N?.totalCostUsd??0})}return k.sort((y,N)=>{if(y.isDisabled!==N.isDisabled)return y.isDisabled?1:-1;const M=y.accessMode==="blocked",C=N.accessMode==="blocked";if(M!==C)return M?1:-1;if(y.online===!1!=(N.online===!1))return y.online===!1?1:-1;const $=y.toolCallOk===!0,j=N.toolCallOk===!0;return $!==j?$?-1:1:N.score!==y.score?N.score-y.score:N.calls!==y.calls?N.calls-y.calls:(y.pingLatencyMs??999999)-(N.pingLatencyMs??999999)}),k.forEach((y,N)=>{y.rank=N+1}),k},b=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],h={};let g=[];for(const S of b){const x=f(S);S===r&&(g=x);const k=i.tierPins[S],y=k?x.find(M=>M.model===k&&!M.isDisabled&&!M.autoAssignBlocked&&M.online!==!1):void 0,N=y||x.find(M=>M.eligibleForAuto)||x.find(M=>!M.isDisabled&&!M.autoAssignBlocked&&M.online!==!1)||null;h[S]=N?{model:N.model,group:N.group,platform:N.platform,score:N.score,pingLatencyMs:N.pingLatencyMs,calls:N.calls,online:N.online,avgCostUsd:N.avgCostUsd,cacheHitPct:N.cacheHitPct,pinned:!!y}:null}const w=t.usageSampleSize>0,_=Object.values(s).some(S=>S.status==="ok"||S.status==="error"),v=w&&_?"gateway_usage+live_probe":w?"gateway_usage":_?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:v,usageSampleSize:t.usageSampleSize,tier:r,policy:i,bestByTier:h,models:g}}async function gr(t,e){var a,o;const n=JSON.stringify({...e,models:e.models.slice(0,80)},null,2);try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,Lu,n)}catch{}const r=t?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(As,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),l=`import base64, os; p=${JSON.stringify(As)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[l]})).exited,!0}catch{}return!1}const Ku=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let $s=!1;function Da(t,e){if(!(!t||typeof t!="object"&&typeof t!="function"))try{return t[e]}catch{return}}function Oa(t){var e,a;const o={foundNames:[]};if(!t||typeof t!="object")return o;const n=[];try{const l=typeof((e=t.reflect)==null?void 0:e.get)=="function"?t.reflect.get("icons"):null;l&&typeof l=="object"&&n.push(l)}catch{}try{const l=typeof((a=t.reflect)==null?void 0:a.get)=="function"?t.reflect.get("ui"):null;if(l&&typeof l=="object"){n.push(l);const d=Da(l,"icons");d&&typeof d=="object"&&n.push(d)}}catch{}const r=Da(t,"ui");if(r&&typeof r=="object"){n.push(r);const l=Da(r,"icons");l&&typeof l=="object"&&n.push(l)}const i=Da(t,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Da(t,"reflect")&&!i&&n.push(t);for(const{brand:l,keys:d}of Ku)for(const s of n){let c=!1;for(const m of d){const p=Da(s,m);if(typeof p=="function"){o[l]=p,o.foundNames.includes(m)||o.foundNames.push(m),c=!0;break}}if(c)break}if(!$s&&n.length>0){$s=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function _a(t){const e=String(t.model||"").trim().toLowerCase(),a=String(t.platform||"").trim().toLowerCase(),o=String(t.groupId||"").trim().toLowerCase(),n=String(t.groupLabel||"").trim().toLowerCase();if(e){if(e.includes("claude")||e.startsWith("anthropic/"))return"claude";if(e.startsWith("gpt-")||e.includes("/gpt-")||/^o[134]($|[-_])/.test(e)||e.includes("codex")||e.startsWith("openai/")||e.includes("chatgpt"))return"openai";if(e.includes("gemma"))return"google";if(e.includes("gemini")||e.includes("imagen"))return"gemini";if(e.startsWith("google/"))return"google";if(e.includes("antigravity"))return"antigravity";if(e.includes("grok")||e.startsWith("xai/")||e.startsWith("x-ai/"))return"grok";if(e.includes("nemotron")||e.startsWith("nvidia/")||e.includes("nvidia-"))return"nvidia";if(e.includes("deepseek"))return"deepseek";if(e.includes("glm")||e.includes("zhipu")||e.startsWith("zai/")||e.startsWith("z-ai/"))return"glm";if(e.includes("kimi")||e.includes("moonshot"))return"kimi";if(e.includes("qwen")||e.includes("qwq"))return"qwen";if(e.includes("minimax"))return"minimax";if(e.includes("mistral")||e.includes("mixtral")||e.includes("codestral")||e.includes("magistral")||e.includes("pixtral"))return"mistral";if(e.includes("llama")||e.startsWith("meta-llama/")||e.startsWith("meta/"))return"llama"}const r=`${a} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const qt=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),Gu=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),wt="#",Wu="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",Vu="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",fr={claude:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("image",{href:Wu,width:32,height:32})),openai:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${wt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),t("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${wt}2D2D2D`,stroke:`${wt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),t("path",{fill:`${wt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),t("polygon",{fill:`${wt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),t("path",{fill:`${wt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("image",{href:Vu,width:48,height:48})),goose:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("rect",{width:800,height:800,rx:120,fill:`${wt}09090b`}),t("path",{fill:`${wt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),t("path",{fill:`${wt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${wt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),t("path",{fill:`${wt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),t("path",{fill:`${wt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),t("path",{fill:`${wt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function Hu(t,e,a,o){const n=e!=="unknown"?Gu[e]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return t("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${a}px`,height:`${a}px`,fontSize:`${Math.max(10,Math.round(a*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const Is=new WeakMap;function Ps(t,e,a){const o=fr[e];if(typeof o!="function")return null;if(typeof t!="function")return o(t,a);let n=Is.get(t);n||(n=new Map,Is.set(t,n));const r=`${e}:${a}`;if(n.has(r))return n.get(r);const i=o(t,a);return n.set(r,i),i}function tt(t,e){const a=t.createElement,o=e.brand||_a({model:e.model,platform:e.platform,groupId:e.groupId,groupLabel:e.groupLabel}),n=typeof e.size=="number"&&Number.isFinite(e.size)?e.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=e.title||qt[o]||"Modelo",l=e.hostIcons||(e.hostUI?Oa(e.hostUI):null),d=l&&(o==="claude"?l.claude:o==="openai"?l.openai:o==="grok"?l.grok:o==="deepseek"?l.deepseek:o==="glm"?l.glm:o==="kimi"?l.kimi:o==="goose"?l.goose:o==="pi"?l.pi:null),s=fr[o],c=typeof d=="function"?a(d,{size:r}):typeof s=="function"?Ps(a,o,r):Hu(a,o,r,String(e.model||e.groupLabel||i));return a("span",{className:e.className?`nm-brand-logo ${e.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof d=="function"?"true":"false","data-official-artwork":typeof s=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const Zo=`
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
`;function Ju(t,e,a=16){const o=t.createElement,n={viewBox:"0 0 24 24",width:a,height:a,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(e){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function dt(t,e){var a,o;const n=t.createElement,r=e["aria-label"],i=e.title||r,l=Ju(t,e.kind,16),d=(a=e.hostUI)==null?void 0:a.IconButton,s=(o=e.hostUI)==null?void 0:o.Tooltip;let c;if(typeof d=="function"){const m=e.destructive?"destructive-quiet":e.active?"tint":"bare";c=n(d,{"aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,icon:l,variant:m,size:"xs",shape:"control",disabled:!!(e.disabled||e.busy),title:i,onClick:e.onClick,...e.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,"data-active":e.active?"true":"false","data-destructive":e.destructive?"true":void 0,"data-busy":e.busy?"true":void 0,"data-icon-action":e.kind,title:i,disabled:!!(e.disabled||e.busy),onClick:e.onClick,...e.dataAttrs||{}},l);return typeof s=="function"&&i?n(s,{content:i},c):c}function vr(t,e,a){const o=t.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":e},...a)}const Fs={live:"ao vivo",stale:"desatualizado",error:"erro"};function yo(t){if(t==null)return null;if(t instanceof Date){const e=t.getTime();return Number.isFinite(e)?e:null}if(typeof t=="number")return Number.isFinite(t)?t<1e12?t*1e3:t:null;if(typeof t=="string"&&t.trim()){const e=Date.parse(t);return Number.isFinite(e)?e:null}return null}function Yo(t,e=Date.now()){const a=yo(t);if(a===null)return"sem leitura";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function hr(t,e){var a;const o=t.createElement,n=e.state??"live",r=yo(e.updatedAt),i=(a=e.hostUI)==null?void 0:a.RelativeTime;let l;return typeof i=="function"&&r!==null?l=o(i,{timestamp:r}):l=e.label??Yo(e.updatedAt,e.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":e.source,title:`${e.source} \xB7 ${Fs[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},Fs[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,e.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},l))}const yr=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function en(t){var e;if(!t||typeof t!="object")return null;try{const a=typeof((e=t.reflect)==null?void 0:e.get)=="function"?t.reflect.get("ui"):null;if(a&&typeof a=="object")return a}catch{}return t.ui&&typeof t.ui=="object"?t.ui:null}function Xu(t){return t?Object.keys(t).filter(e=>typeof t[e]=="function"):[]}const Es="nexusmind_routing_control_plane_cache_v1",Ds="nexusmind_routing_usage_cache_v1",Sa=80,Qu=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],Zu=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],Yu=[25,50];function Ye(t){const e=String(t||"").trim();if(!e)return"";const a=e.split("/").filter(n=>n.length>0);if(a.length<=1)return e;const o=[];for(const n of a){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function tn(t){const e=String(t||"").trim().replace(/^nexusmind_/i,"");if(!e)return"Provedor";const a=_a({platform:e,groupId:t});return a!=="unknown"&&qt[a]?qt[a]:e.charAt(0).toUpperCase()+e.slice(1)}function ec(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Es);if(!a)return null;const o=JSON.parse(a);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function tc(t,e){var a,o;if(!(!t||!Array.isArray(t.models)))try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,Es,JSON.stringify({data:t,cachedAt:e||t.updatedAt||new Date().toISOString()}))}catch{}}function ac(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Ds);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function oc(t,e,a){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Ds,JSON.stringify({sampleSize:t,byModel:e,cachedAt:a||new Date().toISOString()}))}catch{}}function Ut(t){return typeof t=="number"&&Number.isFinite(t)?Math.max(0,Math.round(t)):null}function nc(t){if(!t||typeof t!="object")return"0 auto, 0 VIP, 0 bloq.";const e=Ut(t.autoEligibleCount),a=Ut(t.vipCount),o=Ut(t.blockedCount),n=[];return e!==null&&n.push(`${e} auto`),a!==null&&n.push(`${a} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function La(t){return t==null||!Number.isFinite(t)?"\u2014":t>=1e3?`${(t/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(t)} ms`}function bo(t){return t==null||!Number.isFinite(t)||t<0?"\u2014":t.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function br(t,e){return`US$ ${t.toLocaleString("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e})}`}function Os(t,e){return e!=null&&e.isFree?"Gr\xE1tis":Number.isFinite(t)&&t>0?t<.001?`${br(t*1e3,2)}/1k`:br(t,4):typeof e?.estimatedProbeUsd=="number"&&e.estimatedProbeUsd>0?`~${br(e.estimatedProbeUsd,4)}`:"\u2014"}function xo(t){return t.avgFirstTokenMs??t.avgDurationMs??t.pingLatencyMs??null}function rc(t,e,a){const o=a==="asc"?1:-1;return[...t].sort((n,r)=>{let i=0;switch(e){case"model":i=Ye(n.model).localeCompare(Ye(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const l=xo(n),d=xo(r);if(l===null&&d===null)i=0;else{if(l===null)return 1;if(d===null)return-1;i=l-d}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const l=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,d=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=l-d;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function ic(t,e,a){const o=t.length,n=a===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(e)||1)),l=(i-1)*n,d=t.slice(l,l+n);return{items:d,page:i,totalPages:r,startIdx:o===0?0:l+1,endIdx:l+d.length,total:o}}const Ls=`
${Zo}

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
`;function qs(t,e,a,o){const n=t.createElement,r=yo(a),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):Yo(a,o)}function Us(t,e){const a=t.react,o=a.createElement,n=en(t);return function({models:r,disabledModels:i,modelTests:l,onTestSingleModel:d,onNotify:s,vipPolicy:c,onSetModelAccessMode:m,onQuickProtectVips:p,qualityBench:u,onUpdateQualityBench:f,quarantines:b,initialControlPlane:h,catalogSnapshot:g,hostUI:w,nowMs:_}){var v,S;const x=w!==void 0?w:n,k=a.useMemo(()=>Oa(t),[]),y=_??Date.now(),N=a.useMemo(()=>{if(h)return{data:h,status:"live",fetchedAt:typeof h.updatedAt=="string"?h.updatedAt:new Date(y).toISOString()};const A=ec();return A?{data:A.data,status:"stale",fetchedAt:A.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[h]),M=a.useMemo(()=>ac(),[]),[C,$]=a.useState("geral"),[j,T]=a.useState("all"),[F,G]=a.useState(()=>wa()),[z,H]=a.useState(()=>M?.byModel||{}),[P,Q]=a.useState(()=>M?.sampleSize||0),[O,L]=a.useState(!1),[J,V]=a.useState(!1),[B,le]=a.useState(null),[ae,E]=a.useState(""),[Z,X]=a.useState(null),[R,ge]=a.useState(!1),[oe,be]=a.useState(""),[te,re]=a.useState("rank"),[pe,Ee]=a.useState("asc"),[Se,Xe]=a.useState(25),[Je,q]=a.useState(1),[ve,Ge]=a.useState(null),[Ve,nt]=a.useState(null),[De,I]=a.useState(()=>N.data),[se,he]=a.useState(()=>N.status),[ye,je]=a.useState(()=>N.fetchedAt),ke=a.useCallback(async()=>{const A=t?.host;if(typeof A?.readFile=="function")for(const ie of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const fe=await A.readFile(ie);if(!fe)continue;const Ne=typeof fe=="string"?fe:new TextDecoder("utf-8").decode(fe instanceof Uint8Array?fe:new Uint8Array(fe)),Me=JSON.parse(Ne);if(Me&&Array.isArray(Me.models)){const ze=typeof Me.updatedAt=="string"?Me.updatedAt:new Date().toISOString();I(Me),he("live"),je(ze),tc(Me,ze);return}}catch{}},[]);a.useEffect(()=>{h||ke()},[ke,h]);const Le=A=>{G(ie=>{const fe=A(ie);return qu(fe),fe})},He=a.useMemo(()=>{var A,ie;try{const fe=((ie=(A=t?.agents)==null?void 0:A.snapshot)==null?void 0:ie.call(A))||{},Ne=[],Me=new Set;for(const ze of[fe.running,fe.agents])if(Array.isArray(ze))for(const it of ze)!(it!=null&&it.key)||Me.has(it.key)||(Me.add(it.key),Ne.push(it));return Ne.sort((ze,it)=>String(ze.name||ze.key).localeCompare(String(it.name||it.key)))}catch{return[]}},[r.length,Z]);a.useEffect(()=>{!ae&&He.length>0&&E(He[0].key)},[He,ae]);const Ke=a.useCallback(async()=>{const A=await ra(t);(A.sampleSize>0||Object.keys(A.byModel).length>0)&&(H(A.byModel),Q(A.sampleSize),oc(A.sampleSize,A.byModel))},[]);a.useEffect(()=>{Ke()},[Ke]);const K=a.useMemo(()=>ia({catalogModels:r,groups:e,usageByModel:z,usageSampleSize:P,liveProbes:l,disabledModels:i,tier:C,policy:F,vipPolicy:c,qualityBench:u,quarantines:b,controlPlaneModels:Array.isArray(De?.models)?De.models:void 0,controlPlaneTierLadders:De!=null&&De.tierFallbackGroups&&typeof De.tierFallbackGroups=="object"?De.tierFallbackGroups:void 0,catalogSnapshot:g}),[r,z,P,l,i,C,F,c,u,b,De,g]);a.useEffect(()=>{K.models.length!==0&&gr(t,K)},[K]);const D=a.useMemo(()=>{const A=new Map;let ie=0;for(const fe of K.models){if(fe.isDisabled)continue;ie+=1;const Ne=fe.group||"nexusmind_openai",Me=A.get(Ne);if(Me)Me.count+=1;else{const ze=e[Ne],it=tn(ze?.groupName||Ne),Dt=_a({platform:fe.platform||ze?.platformKey,groupId:Ne,groupLabel:it});A.set(Ne,{id:Ne,label:it,brand:Dt,count:1})}}return{totalActive:ie,providers:Array.from(A.values()).sort((fe,Ne)=>Ne.count-fe.count||fe.label.localeCompare(Ne.label))}},[K.models,e]),ne=a.useMemo(()=>{const A=oe.trim().toLowerCase();return K.models.filter(ie=>{if(ie.isDisabled||j!=="all"&&ie.group!==j||F.forceFree&&!ie.isFree||R&&!ie.eligibleForAuto)return!1;if(A){const fe=Ye(ie.model).toLowerCase();if(!ie.model.toLowerCase().includes(A)&&!fe.includes(A))return!1}return!0})},[K.models,j,F.forceFree,R,oe]),me=a.useMemo(()=>rc(ne,te,pe),[ne,te,pe]),de=a.useMemo(()=>ic(me,Je,Se),[me,Je,Se]);a.useEffect(()=>{Je>de.totalPages&&q(de.totalPages)},[Je,de.totalPages]);const Ce=A=>{te===A?Ee(ie=>ie==="asc"?"desc":"asc"):(re(A),Ee(A==="model"||A==="latency"||A==="cost"||A==="rank"?"asc":"desc")),q(1)},Oe=K.bestByTier[C]||null,ut=F.tierPins[C]||null,rt=A=>{Le(ie=>{const fe=A.toLowerCase(),Ne=ie.autoAssignBlocked.some(Me=>Me.toLowerCase()===fe)?ie.autoAssignBlocked.filter(Me=>Me.toLowerCase()!==fe):[...ie.autoAssignBlocked,A];return{...ie,autoAssignBlocked:Ne}})},Kt=A=>{Le(ie=>{const fe={...ie.tierPins};return fe[C]===A?delete fe[C]:fe[C]=A,{...ie,tierPins:fe}})},St=async()=>{const A=de.items.slice(0,6);if(A.length!==0){L(!0),s({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${A.length} modelos...`});try{await Promise.all(A.map(ie=>d(ie.model))),await Ke(),s({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{L(!1)}}},Gt=async()=>{const A=de.items.slice(0,8);if(A.length!==0){V(!0),le(`Eval 0/${A.length}`),s({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${A.length} modelos...`});try{const ie=A.map(ze=>({model:ze.model,group:e[ze.group]||kt(ze.model,e)})),fe=await ro(t,ie,(ze,it)=>{le(`Eval ${ze}/${it}`)});f?.(fe),await Rn(t,fe),await Ke();const Ne=A.map(ze=>fe[ze.model]).filter(Boolean),Me=Ne.filter(ze=>ze.online&&ze.toolCallOk).length;s({type:"success",text:`Eval conclu\xEDdo: ${Me}/${Ne.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(ie){s({type:"error",text:`Erro no eval manual: ${ie?.message||ie}`})}finally{V(!1),le(null)}}},ft=async(A,ie)=>{const fe=t?.agents,Ne=He.find(Me=>Me.key===ae);if(!Ne||typeof fe?.save!="function"){s({type:"error",text:"Selecione um agente para aplicar o modelo."});return}X(A);try{const Me={...Ne.config&&typeof Ne.config=="object"?Ne.config:{},model:A,provider:ie};await fe.save(Ne.key,{config:Me}),s({type:"success",text:`${Ne.name||Ne.key} atualizado para ${Ye(A)}.`})}catch(Me){s({type:"error",text:`Falha ao aplicar: ${Me?.message||Me}`})}finally{X(null)}},lt=De?.summary||null,Et=Array.isArray(De?.models)?De.models:[],W=Array.isArray(De?.providerHealth)?De.providerHealth:[],Fe=typeof((v=t?.decisions)==null?void 0:v.decide)=="function",Re=Et.filter(A=>A.evalApproved),Ie=Re.length>0?Math.round(Re.reduce((A,ie)=>A+Number(ie.latencyMs||0),0)/Re.length):null,Ct=a.useMemo(()=>Et.length>0?Et.slice(0,8).map(A=>{var ie;return{model:String(A.model||""),displayName:Ye(String(A.model||"")),provider:String(A.provider||""),score:Math.max(0,Math.min(100,Number(A.evalScore??0))),latencyMs:typeof A.latencyMs=="number"?A.latencyMs:null,online:A.online!==!1,evalApproved:!!A.evalApproved,policyState:String(A.policyState||"auto"),prodSuccessPct:typeof((ie=A.prod24h)==null?void 0:ie.successRate24hPct)=="number"?A.prod24h.successRate24hPct:null}}):K.models.filter(A=>!A.isDisabled).slice(0,8).map(A=>({model:A.model,displayName:Ye(A.model),provider:A.group,score:Math.max(0,Math.min(100,Number(A.score??0))),latencyMs:xo(A),online:A.online!==!1,evalApproved:A.score>=Sa&&A.toolCallOk!==!1,policyState:A.accessMode,prodSuccessPct:null})),[Et,K.models]),Ze=a.useMemo(()=>{if(W.length>0)return W.map(ie=>{const fe=Ut(ie.total)??0,Ne=Ut(ie.approved)??0,Me=Ut(ie.online)??0,ze=fe>0?Math.round(Ne/fe*100):Math.max(0,Math.min(100,Number(ie.healthPct??0)));return{provider:String(ie.provider||""),displayName:tn(String(ie.provider||"")),approved:Ne,total:fe,online:Me,healthPct:ze,avgLatencyMs:typeof ie.avgLatencyMs=="number"?ie.avgLatencyMs:null}});const A=new Map;for(const ie of K.models){if(ie.isDisabled)continue;const fe=ie.group||"nexusmind_openai",Ne=A.get(fe)||{total:0,approved:0,online:0,latSum:0,latN:0};Ne.total+=1,ie.score>=Sa&&ie.toolCallOk!==!1&&(Ne.approved+=1),ie.online===!0&&(Ne.online+=1);const Me=xo(ie);typeof Me=="number"&&Me>0&&(Ne.latSum+=Me,Ne.latN+=1),A.set(fe,Ne)}return Array.from(A.entries()).map(([ie,fe])=>({provider:ie,displayName:tn(ie),approved:fe.approved,total:fe.total,online:fe.online,healthPct:fe.total>0?Math.round(fe.approved/fe.total*100):0,avgLatencyMs:fe.latN>0?Math.round(fe.latSum/fe.latN):null}))},[W,K.models]),We=se==="live"?"Ao vivo":se==="stale"?"Em cache":"Atualizando",pt=se==="live"?"ok":se==="stale"?"warn":"neutral",Ta=(A,ie,fe)=>{const Ne=te===ie,Me=Ne?pe==="asc"?"ascending":"descending":"none",ze=Ne?pe==="asc"?"\u2191":"\u2193":"";return o("th",{key:ie,"aria-sort":Me,"data-align":fe,"data-sort-col":ie},o("button",{type:"button",className:"rt-sort-btn","data-active":Ne?"true":"false",onClick:()=>Ce(ie),title:`Ordenar por ${A}`},o("span",null,A),ze?o("span",{"aria-hidden":"true"},ze):null))},ma=Ct.length>0||Ze.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},Ls),lt&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},De!=null&&De.evalVersion?`Eval ${De.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":se},o("span",{className:"rt-dot","data-tone":pt,"aria-hidden":"true"}),o("span",null,We),ye?o("span",{"data-snapshot-age":"true"},qs(a,x,ye,y)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Ut(lt.approvedCount)??0}/${Ut(lt.totalEvaluated)??0}`,sub:nc(lt),tone:"ok"},{label:"Sucesso real em 24h",val:typeof lt.prodSuccessRate24hPct=="number"&&Number.isFinite(lt.prodSuccessRate24hPct)?`${lt.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Ut(lt.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Ut(lt.prodErrors24h)??0} erros`,tone:(lt.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:La(Ie),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:Fe?"Decision API":"Eval-First",sub:F.forceFree?"Modo :free ativo":`Auto #1: ${(S=De?.bestByTier)!=null&&S.geral?Ye(String(De.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map(A=>o("div",{key:A.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},A.label),o("span",{className:"rt-kpi-val","data-tone":A.tone},A.val),o("span",{className:"rt-kpi-sub",title:A.sub},A.sub))))),ma&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>Ge(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!lt&&o("span",{className:"rt-meta-age","data-snapshot-status":se},o("span",{className:"rt-dot","data-tone":pt,"aria-hidden":"true"}),o("span",null,We),ye?o("span",{"data-snapshot-age":"true"},qs(a,x,ye,y)):null)),ve&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},ve.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${bo(ve.score)} / 100 (${ve.score>=Sa?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${La(ve.latencyMs)}${typeof ve.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(ve.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},Ct.map(A=>{const ie=A.online?A.policyState==="blocked"?"warn":A.policyState==="vip"?"accent":A.score>=Sa?"ok":"warn":"danger",fe=ve?.model===A.model;return o("div",{key:A.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":fe?"true":"false","data-chart-model-row":A.model,onMouseEnter:()=>Ge(A),onFocus:()=>Ge(A),onBlur:()=>Ge(null)},o("div",{className:"rt-model-bar-id",title:A.model},tt(a,{model:A.model,groupId:A.provider,size:16,hostIcons:k}),o("span",{className:"rt-model-bar-name"},A.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${bo(A.score)} (limiar de aprova\xE7\xE3o: ${Sa})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(Sa),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":ie,style:{width:`${Math.max(3,Math.min(100,A.score))}%`}})),o("span",{className:"rt-bar-score"},bo(A.score)),o("span",{className:"rt-bar-lat"},La(A.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${Sa} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>nt(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${Ze.length} provedores`)),Ve&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},Ve.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${Ve.approved}/${Ve.total} aprovados (${Ve.healthPct}%), ${Ve.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${La(Ve.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},Ze.map(A=>{const ie=Math.max(0,Math.min(100,A.healthPct)),fe=A.online>0&&ie>=70?"ok":A.online>0||ie>=40?"warn":"danger",Ne=ie>=70?"ok":ie>=40?"warn":"danger",Me=Ve?.provider===A.provider;return o("div",{key:A.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":Me?"true":"false","data-chart-provider-row":A.provider,onMouseEnter:()=>nt(A),onFocus:()=>nt(A),onBlur:()=>nt(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},tt(a,{platform:A.provider,groupId:A.provider,groupLabel:A.displayName,size:16,hostIcons:k}),o("span",{className:"rt-prov-name"},A.displayName),o("span",{className:"nm-led","data-tone":fe,"data-provider-led":A.provider,title:`${A.online} online`,"aria-label":`${A.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${A.approved}/${A.total} aprov.`),o("span",null,La(A.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${A.approved} de ${A.total} aprovados (${ie}%)`},o("div",{className:"rt-track-fill","data-tone":Ne,style:{width:`${Math.max(ie>0?4:0,ie)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},De?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":j==="all"?"true":"false",onClick:()=>{T("all"),q(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(D.totalActive))),D.providers.map(A=>o("button",{key:A.id,type:"button",className:"rt-chip","data-provider-chip":A.id,"data-active":j===A.id?"true":"false",onClick:()=>{T(A.id),q(1)}},tt(a,{brand:A.brand,groupId:A.id,groupLabel:A.label,size:14,hostIcons:k}),o("span",null,A.label),o("span",{className:"rt-chip-count"},String(A.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},p&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:p},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:Gt,disabled:J||O||de.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},J?B||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:St,disabled:O||J},O?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:C,onChange:A=>{$(A.target.value),q(1)}},Qu.map(A=>o("option",{key:A.id,value:A.id},A.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:F.strategy,onChange:A=>{Le(ie=>({...ie,strategy:A.target.value})),q(1)}},Zu.map(A=>o("option",{key:A.id,value:A.id},A.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:F.maxCostPerReqUsd===null?"":String(F.maxCostPerReqUsd),onChange:A=>{const ie=A.target.value?Number(A.target.value):null;Le(fe=>({...fe,maxCostPerReqUsd:ie})),q(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:oe,onChange:A=>{be(A.target.value),q(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":R?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:R,onChange:A=>{ge(!!A.target.checked),q(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":F.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:F.forceFree,onChange:A=>{Le(ie=>({...ie,forceFree:!!A.target.checked})),q(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":Oe?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},Oe!=null&&Oe.pinned?"Fixado":"Auto #1"),Oe&&tt(a,{model:Oe.model,platform:Oe.platform,groupId:Oe.group,size:16,hostIcons:k}),o("span",{className:"rt-winner-name",title:Oe?Oe.model:void 0},Oe?Ye(Oe.model):"Nenhum eleg\xEDvel"),Oe&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${bo(Oe.score)}, ${Oe.calls.toLocaleString("pt-BR")} reqs, ${Os(Oe.avgCostUsd)}`)),He.length>0&&(()=>{var A,ie;const fe=He.find(ze=>ze.key===ae)||He[0],Ne=String(((A=fe?.config)==null?void 0:A.model)||"").trim(),Me=String(((ie=fe?.config)==null?void 0:ie.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:Ne?`Modelo atual: ${Ne}`:"Modelo padr\xE3o"},tt(a,{model:Ne||void 0,groupId:Me||void 0,size:16,hostIcons:k})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:ae,onChange:ze=>E(ze.target.value)},He.map(ze=>o("option",{key:ze.key,value:ze.key},ze.name||ze.key)))),Oe&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>ft(Oe.model,Oe.group),disabled:Z!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),Ta("Modelo","model"),Ta("Nota","score","right"),Ta("Lat\xEAncia p50","latency","right"),Ta("Chamadas","calls","right"),Ta("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,de.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):de.items.map((A,ie)=>{var fe;const Ne=(de.page-1)*Se+ie+1,Me=Ye(A.model),ze=ut===A.model,it=A.quarantined?"danger":A.online===!0?"ok":A.online===!1?"danger":"idle",Dt=A.quarantined?"Quarentena":A.online===!0?"Online":A.online===!1?"Erro":"Sem teste",ci=tn(A.group),za=xo(A),_n=Os(A.avgCostUsd,{isFree:A.isFree,estimatedProbeUsd:((fe=u?.[A.model])==null?void 0:fe.estimatedCostUsd)??null}),Ja=m?vr(a,`Modo de acesso de ${Me}`,[dt(a,{kind:"auto","aria-label":`Auto para ${Me}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:A.accessMode==="auto",hostUI:x,onClick:()=>m(A.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":A.model}}),dt(a,{kind:"vip","aria-label":`VIP para ${Me}`,title:"VIP: reservado para Iris e Conselho",active:A.accessMode==="vip",hostUI:x,onClick:()=>m(A.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":A.model}}),dt(a,{kind:"block","aria-label":`Bloquear ${Me}`,title:"Bloqueado para roteamento autom\xE1tico",active:A.accessMode==="blocked",destructive:!0,hostUI:x,onClick:()=>m(A.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":A.model}})]):dt(a,{kind:A.autoAssignBlocked?"block":"auto","aria-label":A.autoAssignBlocked?`Desbloquear ${Me}`:`Bloquear ${Me} para auto`,title:A.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!A.autoAssignBlocked,destructive:A.autoAssignBlocked,hostUI:x,onClick:()=>rt(A.model)});return o("tr",{key:A.model,"data-ranking-row":A.model,"data-blocked":A.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String(Ne)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},tt(a,{model:A.model,platform:A.platform,groupId:A.group,size:16,hostIcons:k})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:A.model,"data-model-display":"true"},Me),ze&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),A.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,ci),A.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":A.toolCallOk?"true":"false",title:A.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},A.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":it==="idle"?void 0:it,title:A.inLadder?`Ativo na escada${A.ladderTiers.length?` (${A.ladderTiers.join(", ")})`:""}`:A.ladderExclusionReason||Dt},o("span",{className:"nm-led","data-tone":it==="idle"?void 0:it}),Dt))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},bo(A.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},La(za)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},A.calls>0?A.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},_n),o("td",{"data-col":"mode"},Ja),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},dt(a,{kind:"pin","aria-label":ze?`Desafixar ${Me}`:`Fixar ${Me} neste tier`,title:ze?"Desafixar deste tier":`Fixar como padr\xE3o para ${C}`,active:ze,hostUI:x,onClick:()=>Kt(A.model),dataAttrs:{"data-row-action":"pin","data-model":A.model}}),dt(a,{kind:"test","aria-label":`Testar ${Me}`,title:"Testar lat\xEAncia e resposta HTTP 200",hostUI:x,onClick:()=>void d(A.model),dataAttrs:{"data-row-action":"test","data-model":A.model}}),dt(a,{kind:"apply","aria-label":`Aplicar ${Me} no agente`,title:He.length===0?"Nenhum agente selecionado":A.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:He.length===0||A.accessMode==="blocked"||Z===A.model,busy:Z===A.model,hostUI:x,onClick:()=>void ft(A.model,A.group),dataAttrs:{"data-row-action":"apply","data-model":A.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,de.total===0?"0 modelos":`Mostrando ${de.startIdx}\u2013${de.endIdx} de ${de.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},Yu.map(A=>o("button",{key:A,type:"button",className:"nm-seg-btn","data-page-size":String(A),"data-active":Se===A?"true":"false",onClick:()=>{Xe(A),q(1)}},`${A}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:de.page<=1,onClick:()=>q(A=>Math.max(1,A-1))},"Anterior"),o("span",{className:"nm-num"},`${de.page}/${de.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:de.page>=de.totalPages,onClick:()=>q(A=>Math.min(de.totalPages,A+1))},"Pr\xF3xima")))))}}function sc(t,e){var a,o;if(!e)return null;try{const n=t?.agents,r=Array.isArray((o=(a=n?.snapshot)==null?void 0:a.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(e.pubkey||"").trim().toLowerCase(),l=String(e.agentKey||"").trim(),d=String(e.name||"").trim().toLowerCase(),s=(l?r.find(u=>String(u?.key||"")===l):null)||(i?r.find(u=>String(u?.pubkey||"").toLowerCase()===i):null)||(d?r.find(u=>String(u?.name||"").toLowerCase()===d):null)||null;if(!s)return null;const c=(typeof n?.types=="function"?n.types():[]).find(u=>String(u?.key||"")===String(s.type||"")),m=Array.isArray(c?.tabs)?c.tabs:[],p=m.find(u=>u?.role==="activity"&&typeof u?.component=="function")||m.find(u=>typeof u?.component=="function"&&/activity|transcript/i.test(String(u?.id||u?.title||"")))||null;return p!=null&&p.component?{rawAgent:s,ActivityTabComponent:p.component}:null}catch{return null}}function lc(t){const e=t.react,a=e.createElement,o=typeof e?.Component=="function"?class extends e.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?a("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},a("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),a("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,l;e.useEffect(()=>{if(!n)return;const w=_=>{_.key==="Escape"&&r()};return window.addEventListener("keydown",w),()=>window.removeEventListener("keydown",w)},[n,r]);const d=e.useMemo(()=>sc(t,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),s=e.useCallback(()=>{},[]),c=e.useCallback(async()=>{},[]),m=e.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),p=e.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:s}},[n?.channelId,n?.opening,s]);if(!n)return null;const u=d?.rawAgent||null,f=d?.ActivityTabComponent||null,b=u?.name||n.name||n.agentKey||"Agente",h=(i=u?.config)!=null&&i.model?`${((l=u?.config)==null?void 0:l.provider)||"goose"} / ${u.config.model}`:"",g=`${u?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return a("div",{"data-nm-activity-drawer":"true",onClick:w=>{w.target===w.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},a("aside",{role:"complementary","aria-label":`Atividade de ${b}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},a("style",null,`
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
          `),a("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},u!=null&&u.picture?a("img",{src:u.picture,alt:b,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):a("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},b.slice(0,2).toUpperCase()),a("div",{style:{flex:1,minWidth:0}},a("div",{title:`Atividade de ${b}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${b}`),h&&a("div",{title:h,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},h)),a("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),a("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},f&&u?a(o,{resetKey:g},a(f,{key:`${u.key}:${n.channelId||""}:${n.rootId||""}`,agent:u,conversation:m,initialTranscript:p,close:r,save:c})):a("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${b} neste dispositivo.`))))}}const dc=`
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
`;function xr(t){const e=String(t||"").toLowerCase();return e.includes(":free")||e.includes("-free")||e.endsWith("free")}function an(t){return String(t||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function Rs(t){const e=new Date(t);return`${e.getUTCFullYear()}-${String(e.getUTCMonth()+1).padStart(2,"0")}-${String(e.getUTCDate()).padStart(2,"0")}`}function uc(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(t);if(!a)return t;const o=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3]));return Rs(o+e*864e5)}const cc=5*60*1e3;function pc(t,e,a,o,n,r,i){var l,d;if(!t)return null;const s=[];for(let c=1;c<=n;c++){const m=`${so}usage_list_p${c}_${o}_${e}_${a}___`;let p=null;try{p=t.getItem(m)}catch{return null}if(!p)return c===1?null:s;try{const u=JSON.parse(p),f=Date.parse(u?.fetched_at||"");if(!Number.isFinite(f)||Math.abs(r-f)>i)return null;const b=Array.isArray((l=u?.data)==null?void 0:l.items)?u.data.items:[];s.push(...b);const h=typeof((d=u?.data)==null?void 0:d.pages)=="number"?u.data.pages:null;if(b.length<o||h!==null&&c>=h)break}catch{return null}}return s}async function Bs(t,e){var a;const o=String(e.token||"").trim();if(!o||o==="connected")return{};if(!Pt(o,e.preferMcp))return{};try{const n=e.nowMs??Date.now(),r=Rs(n),i=uc(r,-29),l=e.maxPages??5,d=100,s=e.storage!==void 0?e.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=pc(s,i,r,d,l,n,e.cacheTtlMs??cc);if(c!==null)return c.length>0?Ks(c):{};const m=await Ft(t,{getToken:()=>o,storage:s,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:l,pageSize:d}),p=Array.isArray((a=m.data)==null?void 0:a.items)?m.data.items:[];return p.length>0?Ks(p):{}}catch{return{}}}function mc(t){const e=String(t||"").trim();if(!e)return"AG";const a=e.split(/\s+/).filter(Boolean);return a.length>=2?`${a[0].charAt(0)}${a[1].charAt(0)}`.toUpperCase():e.slice(0,2).toUpperCase()}function js(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":`US$ ${t.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function gc(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":Math.trunc(t).toLocaleString("pt-BR")}function fc(t,e=Date.now()){if(!t)return"\u2014";const a=Date.parse(t);if(!Number.isFinite(a))return"\u2014";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function kr(t){const e=String(t||"").trim();return e?e.replace(/\s*\([^)]*\)\s*$/g,"").trim()||e:"padr\xE3o"}function wr(t,e){return String(t||"").trim().toLowerCase().startsWith("tier/")?"unknown":_a({model:t,groupId:e})}function _r(t,e,a){const o=String(e||"").trim().toLowerCase(),n=String(a||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":qt[t]||"Outros"}function Ks(t){const e={};for(const a of t||[]){if(!a||typeof a!="object")continue;const o=Ln(a.session_id);if(!o||o===ea)continue;const n=an(o);if(!n)continue;e[n]||(e[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=e[n];r.requests30d+=1;const i=a.actual_cost??a.total_cost,l=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=l,typeof a.created_at=="string"&&a.created_at.trim()){const d=Date.parse(a.created_at),s=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(d)&&(!Number.isFinite(s)||d>s)&&(r.lastUsedAt=a.created_at)}}return e}function vc(t,e){if(!e||typeof e!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const a=new Set,o=an(t.key),n=an(t.name);t.key&&a.add(t.key),o&&a.add(o),n&&a.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&a.add(r.slice(6)),r.startsWith("agent-")&&a.add(r.slice(6)));for(const r of a){const i=e[r];if(i)return i}for(const[r,i]of Object.entries(e)){const l=an(r);if(l&&a.has(l))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function on(t){var e,a;try{const o=((a=(e=t?.agents)==null?void 0:e.snapshot)==null?void 0:a.call(e))||{},n=new Set(Array.isArray(o.running)?o.running.map(l=>String(l?.key||"")):[]),r=new Set,i=[];for(const l of[o.agents,o.running])if(Array.isArray(l))for(const d of l){const s=String(d?.key||"").trim();if(!s||r.has(s))continue;r.add(s);const c=d!=null&&d.config&&typeof d.config=="object"?d.config:{},m=String(d?.name||c?.name||s).trim()||s,p=typeof d?.picture=="string"&&d.picture.trim()?d.picture.trim():void 0;i.push({key:s,pubkey:typeof d?.pubkey=="string"?d.pubkey:void 0,name:m,picture:p,running:n.has(s)||d?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((l,d)=>l.running!==d.running?l.running?-1:1:l.name.localeCompare(d.name,"pt-BR"))}catch{return[]}}function hc(t,e){const a=t.createElement;return a("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},a("div",{className:"nm-agents-filter-row"},a("input",{type:"search",className:"nm-input nm-agents-search",placeholder:e.searchPlaceholder,"aria-label":e.searchPlaceholder,"data-agent-search":"true",value:e.search,onChange:o=>e.onSearchChange(o.target.value)}),a("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${e.totalCount})`},{id:"online",label:`Online (${e.onlineCount})`},{id:"inactive",label:`Inativo (${e.inactiveCount})`}].map(o=>a("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":e.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":e.statusFilter===o.id?"true":"false",onClick:()=>e.onStatusFilterChange(o.id)},o.label))),a("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:e.sortBy,onChange:o=>e.onSortChange(o.target.value)},a("option",{value:"spend"},"Ordenar: gasto 30 d"),a("option",{value:"name"},"Ordenar: nome"),a("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),a("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},e.chips.map(o=>a("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,a("span",null,o.label),typeof o.count=="number"&&a("span",{className:"nm-filter-chip-count"},`${o.count}`))),e.hasActiveFilters&&a("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:e.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function Gs(t,e){const a=t.react,o=a.createElement,n=lc(t);return function({models:r,disabledModels:i,modelTests:l,onNotify:d,vipPolicy:s,onToggleVipAgent:c,onFailoverAgent:m,agentUsageBySlug:p,renderModelMark:u,hostUI:f,nowMs:b}){const[h,g]=a.useState(()=>on(t)),[w,_]=a.useState(""),[v,S]=a.useState("all"),[x,k]=a.useState(!1),[y,N]=a.useState("all"),[M,C]=a.useState(!1),[$,j]=a.useState("spend"),[T,F]=a.useState(null),[G,z]=a.useState({}),[H,P]=a.useState(null),[Q,O]=a.useState(null),[L,J]=a.useState(!1),V=a.useCallback(()=>{g(on(t))},[]);a.useEffect(()=>{V();const K=t?.agents;if(typeof K?.subscribe=="function")try{const D=K.subscribe(()=>{V()});return()=>{typeof D=="function"&&D()}}catch{}},[V]),a.useEffect(()=>{let K=!0;return ra(t).then(D=>{if(!K)return;const ne=wa(),me=ia({catalogModels:r,groups:e,usageByModel:D.byModel,usageSampleSize:D.sampleSize,liveProbes:l,disabledModels:i,tier:"tier2_balanced",policy:ne}),de=me.bestByTier.tier2_balanced||me.bestByTier.geral;de!=null&&de.model&&de!=null&&de.group&&P({model:de.model,group:de.group})}).catch(()=>{}),()=>{K=!1}},[r,i,l]);const B=a.useMemo(()=>{const K=Oa(t);return K.foundNames.length>0||!f?K:Oa(f)},[f]),le=a.useMemo(()=>{if(!f||typeof f!="object")return null;const K=(me,de)=>{try{return me[de]}catch{return}},D=K(f,"IconButton"),ne=K(f,"Tooltip");return typeof D!="function"&&typeof ne!="function"?null:{IconButton:typeof D=="function"?D:void 0,Tooltip:typeof ne=="function"?ne:void 0}},[f]),ae=p??{},E=a.useMemo(()=>{const K=new Set(i||[]),D=(r||[]).filter(ne=>ne?.id&&!K.has(ne.id)).map(ne=>({id:String(ne.id),group:String(ne.primaryGroup||Array.isArray(ne.groups)&&ne.groups[0]||"")}));return D.length>0?D:Object.values(e||{}).map(ne=>({id:ne.defaultModel,group:ne.id}))},[r,i]),Z=a.useMemo(()=>h.map(K=>{const D=vc(K,ae),ne=D.cost30dUsd>0||D.requests30d>0||!!D.lastUsedAt,me=wr(K.model,K.provider),de=K.model.toLowerCase().startsWith("tier/")||K.provider.toLowerCase()==="nexusmind_router"?"router":me,Ce=_r(me,K.model,K.provider),Oe=D.lastUsedAt?Date.parse(D.lastUsedAt):NaN;return{agent:K,usage:D,hasUsage:ne,brand:me,providerBucket:de,providerLabel:Ce,lastUsedMs:Number.isFinite(Oe)?Oe:0}}),[h,ae]),X=a.useMemo(()=>{const K=new Map;for(const D of Z){const ne=K.get(D.providerBucket);ne?ne.count+=1:K.set(D.providerBucket,{key:D.providerBucket,brand:D.brand,label:D.providerLabel,count:1,sampleModel:D.agent.model})}return Array.from(K.values()).sort((D,ne)=>ne.count!==D.count?ne.count-D.count:D.label.localeCompare(ne.label,"pt-BR"))},[Z]),R=a.useMemo(()=>{const K=w.trim().toLowerCase();return Z.filter(D=>{const{agent:ne,hasUsage:me,providerBucket:de,providerLabel:Ce}=D;return!(v==="online"&&!ne.running||v==="inactive"&&ne.running||x&&!me||y!=="all"&&de!==y||M&&!xr(ne.model)||K&&!ne.name.toLowerCase().includes(K)&&!ne.model.toLowerCase().includes(K)&&!ne.provider.toLowerCase().includes(K)&&!Ce.toLowerCase().includes(K))}).sort((D,ne)=>$==="name"?D.agent.name.localeCompare(ne.agent.name,"pt-BR"):$==="last_used"?ne.lastUsedMs!==D.lastUsedMs?ne.lastUsedMs-D.lastUsedMs:ne.usage.cost30dUsd!==D.usage.cost30dUsd?ne.usage.cost30dUsd-D.usage.cost30dUsd:D.agent.name.localeCompare(ne.agent.name,"pt-BR"):ne.usage.cost30dUsd!==D.usage.cost30dUsd?ne.usage.cost30dUsd-D.usage.cost30dUsd:ne.usage.requests30d!==D.usage.requests30d?ne.usage.requests30d-D.usage.requests30d:D.agent.running!==ne.agent.running?D.agent.running?-1:1:D.agent.name.localeCompare(ne.agent.name,"pt-BR"))},[Z,w,v,x,y,M,$]),ge=w.trim().length>0||v!=="all"||x||y!=="all"||M,oe=a.useMemo(()=>R.filter(K=>K.hasUsage),[R]),be=a.useMemo(()=>R.filter(K=>!K.hasUsage),[R]),te=!ge&&$==="spend"&&oe.length>0&&be.length>0,re=te?oe:R,pe=te?be:[],Ee=L,Se=a.useMemo(()=>h.filter(K=>xr(K.model)).length,[h]),Xe=a.useMemo(()=>h.filter(K=>K.running).length,[h]),Je=Math.max(0,h.length-Xe),q=a.useMemo(()=>Z.filter(K=>K.hasUsage).length,[Z]),ve=a.useMemo(()=>Z.reduce((K,D)=>K+D.usage.cost30dUsd,0),[Z]),Ge=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],Ve=K=>{const D=String(K||"").toLowerCase();return/\biris\b/.test(D)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(D)&&!/arquit/.test(D)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(D)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(D)?"tier/fast":"tier/code"},nt=(K,D,ne)=>{if(String(K||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const me=E.find(de=>de.id===K);if(me!=null&&me.group)return me.group;if(D&&K===D&&ne)return ne},De=K=>{const D=String(K||"").toLowerCase();if(D.startsWith("tier/"))return"nexusmind_router";const ne=E.find(me=>me.id===K);return ne!=null&&ne.group?ne.group:D.includes("grok")?"nexusmind_grok":D.includes("gemini")||D.includes("thinking")?"nexusmind_antigravity":D.includes("claude")?"nexusmind_anthropic":"nexusmind_openai"},[I,se]=a.useState(!1),he=async()=>{const K=t?.agents;if(typeof K?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}se(!0);let D=0;try{const ne=on(t);for(const me of ne){const de=Ve(me.name);if(me.provider.toLowerCase()==="nexusmind_router"&&me.model.toLowerCase()===de)continue;const Ce={...me.config&&typeof me.config=="object"?me.config:{},provider:"nexusmind_router",model:de};try{await K.save(me.key,{config:Ce}),D+=1}catch{}}V(),d({type:"success",text:D>0?`${D} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{se(!1)}},ye=async(K,D,ne)=>{var me,de;const Ce=t?.agents;if(typeof Ce?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const Oe=ne||De(D);F(K.key);try{const ut=on(t).find(Kt=>Kt.key===K.key)||K,rt={...ut.config&&typeof ut.config=="object"?ut.config:{},provider:Oe,model:D};await Ce.save(K.key,{config:rt}),V(),d({type:"success",text:`${K.name} atualizado para ${D} (${Oe.replace("nexusmind_","")}).`});try{(de=(me=t?.notifications)==null?void 0:me.notify)==null||de.call(me,{title:"NexusMind Gateway",body:`${K.name} \u2192 ${D}`})}catch{}}catch(ut){d({type:"error",text:`Falha ao atualizar ${K.name}: ${ut?.message||ut}`})}finally{F(null)}},je=()=>{var K,D;try{(D=(K=t?.navigation)==null?void 0:K.open)==null||D.call(K,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},ke=(K,D,ne=16)=>{if(ne===16&&typeof u=="function")return u(K,D);const me=wr(K,D),de=_r(me,K,D),Ce=String(K||"").toLowerCase().startsWith("tier/")||String(D||"").toLowerCase()==="nexusmind_router";return tt(a,{brand:me,model:Ce?de:K,groupId:D,groupLabel:de,size:ne,hostIcons:B,title:de})},Le=K=>{const{agent:D,usage:ne}=K,me=T===D.key,de=xr(D.model),Ce=G[D.key]??D.model,Oe=nt(Ce,D.model,D.provider),ut=!!(Ce&&Ce!==D.model),rt=!!(s&&Yt(D.name,s)),Kt=!!(H&&!rt&&D.model!==H.model),St=ke(D.model,D.provider,16),Gt=wr(Ce,Oe),ft=_r(Gt,Ce,Oe),lt=String(Ce||"").toLowerCase().startsWith("tier/")||String(Oe||"").toLowerCase()==="nexusmind_router",Et=tt(a,{brand:Gt,model:lt?ft:Ce,groupId:Oe,groupLabel:ft,size:16,hostIcons:B,title:ft}),W=js(ne.cost30dUsd),Fe=gc(ne.requests30d),Re=fc(ne.lastUsedAt,b);return o("div",{key:D.key,className:"nm-agent-row",role:"listitem","data-agent-row":D.key},o("div",{className:"nm-agent-main"},D.picture?o("img",{src:D.picture,alt:D.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},mc(D.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:D.name},D.name),rt&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":D.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:D.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),D.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},St?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},St):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":D.key,title:D.model},D.model),de&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":D.key,title:ne.requests30d>0?`${W} em 30 d (${Fe} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ne.cost30dUsd>0?600:400,color:ne.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},W),o("span",{className:"nm-num","data-agent-last-used":D.key,title:ne.lastUsedAt?`\xDAltimo uso: ${ne.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},Re))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":D.key,"data-agent-picker-brand":Gt},o("span",{"data-agent-picker-mark":D.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Et),o("select",{"data-agent-model-select":D.key,"aria-label":`Modelo de ${D.name}`,title:Ce,value:Ce,onChange:Ie=>z(Ct=>({...Ct,[D.key]:Ie.target.value}))},!Ge.some(Ie=>Ie.id===D.model)&&!E.some(Ie=>Ie.id===D.model)&&o("option",{key:"__current",value:D.model},kr(D.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},Ge.map(Ie=>o("option",{key:Ie.id,value:Ie.id},kr(Ie.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},E.slice(0,80).map(Ie=>o("option",{key:Ie.id,value:Ie.id},kr(Ie.id)))))),ut&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":D.key,onClick:()=>ye(D,Ce),disabled:me,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},me?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":D.key},dt(a,{kind:"test","aria-label":`Atividade de ${D.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${D.name}`,hostUI:le,onClick:()=>{O({agentKey:D.key,pubkey:D.pubkey,name:D.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":D.key}}),c&&s&&dt(a,{kind:"vip","aria-label":rt?`Remover prote\xE7\xE3o VIP de ${D.name}`:`Proteger ${D.name} como VIP`,title:rt?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:rt,hostUI:le,onClick:()=>c(D.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":D.key}}),m&&dt(a,{kind:"power","aria-label":`Failover de ${D.name}`,title:`Failover \u2014 trocar modelo de ${D.name} respeitando isolamento VIP`,disabled:me,busy:me,hostUI:le,onClick:async()=>{F(D.key);try{await m(D.key),V()}finally{F(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":D.key}}),Kt&&dt(a,{kind:"qualify","aria-label":`Usar modelo #1 em ${D.name}`,title:`Usar #1 (${H.model})`,disabled:me,busy:me,hostUI:le,onClick:()=>ye(D,H.model,H.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":D.key}}))))},He=[{id:"used-30d",label:"Com uso em 30 d",count:q,active:x,onClick:()=>k(K=>!K),dataAttrs:{"data-agent-filter-used30d":"true"}},...Se>0?[{id:"only-free",label:"S\xF3 :free",count:Se,active:M,onClick:()=>C(K=>!K),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...X.map(K=>({id:`prov:${K.key}`,label:K.label,count:K.count,icon:tt(a,{brand:K.brand,model:K.key==="router"?K.label:K.sampleModel,groupLabel:K.label,size:14,hostIcons:B,title:K.label}),active:y===K.key,onClick:()=>N(D=>D===K.key?"all":K.key),dataAttrs:{"data-agent-provider-chip":K.key}}))],Ke=()=>{_(""),S("all"),k(!1),N("all"),C(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},Zo),o("style",{"data-nm-agents-v5":"true"},dc),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${h.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Xe} online`),ve>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},js(ve))):h.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),Se>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${Se} usando :free`),H&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${H.model}`},`#1 ${H.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:I,onClick:he,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},I?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:V,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:je,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),hc(a,{search:w,onSearchChange:_,searchPlaceholder:"Buscar agente ou modelo",statusFilter:v,onStatusFilterChange:S,totalCount:h.length,onlineCount:Xe,inactiveCount:Je,sortBy:$,onSortChange:j,chips:He,hasActiveFilters:ge,onClearFilters:Ke}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},re.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},h.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):re.map(Le)),pe.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":Ee?"true":"false",onClick:()=>J(K=>!K),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${pe.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},Ee?"Ocultar":"Mostrar")),Ee&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},pe.map(Le)))),o(n,{target:Q,onClose:()=>O(null)}))}}function Sr(t){const e=t.errorCause||t.reason||"",a=no(e,t.httpStatus),o=t.errorCause?t.errorCause:Un(t.errorKind,t.reason,a);return t.errorKind!=="unknown"&&t.errorKind!=="ok"?{badge:a?`HTTP ${a} \xB7 ${t.errorKind}`:t.errorKind,detail:o}:a?{badge:`HTTP ${a}`,detail:o}:/manual/i.test(e)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const Ws={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},Vs={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},Hs="nexusmind_quarantine_v1",Js="nexusmind_failover_log_v1",Xs="nexusmind_autopilot_cfg_v1",yc="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function nn(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Xs);if(!a)return{...Ws};const o=JSON.parse(a);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...Ws}}}function bc(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,Xs,JSON.stringify(t))}catch{}}function Rt(t=Date.now()){var e,a;try{const o=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,Hs);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,l]of Object.entries(n)){const d=Date.parse(l?.expiresAt||"");Number.isFinite(d)&&d>t&&(r[i]=l)}return r}catch{return{}}}function Cr(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,Hs,JSON.stringify(t))}catch{}}function Qs(t,e,a,o,n,r=Date.now()){const i=ya(a,o),l=Vs[i]||Vs.unknown,d=Rt(r),s=d[t],c={model:t,group:e,reason:String(a||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+l).toISOString(),hitCount:(s?.hitCount||0)+1,lastAgent:n||s?.lastAgent};return d[t]=c,Cr(d),c}function Nr(t){if(!t)return Cr({}),{};const e=Rt();return delete e[t],Cr(e),e}function ko(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Js);if(!a)return[];const o=JSON.parse(a);return Array.isArray(o)?o:[]}catch{return[]}}async function Zs(t,e){var a,o;const n=ko(),r=[e,...n].slice(0,60);try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,Js,JSON.stringify(r))}catch{}const i=t?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(yc,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function Ys(t){var e,a,o,n,r;const i=t.vipPolicy||Zt(),l=t.qualityBench||Ia(),d=t.quarantines||Rt(),s=t.disabledModels||[],c=Yt(t.agentName,i),m=String(t.currentModel||"").trim().toLowerCase(),p=v=>!!d[v],u=v=>{const S=l[v];return!!(S&&!S.online)};if(c){const v=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(y=>{if(!y||ct(y)||y.toLowerCase()===m)return!1;const N=kt(y,t.groups);return!(va(y,N?.id,i,s)==="blocked"||p(y)||u(y))}),S=y=>y.sort((N,M)=>{const C=l[N],$=l[M],j=(C!=null&&C.toolCallOk?50:0)+(C?.qualityScore??0);return($!=null&&$.toolCallOk?50:0)+($?.qualityScore??0)-j}),x=v.filter(y=>!Ot(y));if(x.length>0){S(x);const y=x[0],N=kt(y,t.groups);return{ok:!0,isVip:!0,model:y,group:N?.id||"nexusmind_anthropic",score:((e=l[y])==null?void 0:e.qualityScore)??95,reason:`Failover VIP pago para ${t.agentName}: ${y} (${N?.id||"vip"}).`}}const k=(((a=t.rankingSnapshot)==null?void 0:a.models)||[]).filter(y=>{var N;const M=String(y?.model||"").trim();if(!M||M.toLowerCase()===m||ct(M)||Ot(M)||y.isDisabled||y.online===!1||p(M)||u(M))return!1;const C=y.group||((N=kt(M,t.groups))==null?void 0:N.id);if(va(M,C,i,s)==="blocked")return!1;const $=l[M];return!!(y.evalApproved===!0||y.toolCallOk===!0||$&&$.online&&$.toolCallOk===!0)}).sort((y,N)=>(N.score||0)-(y.score||0));if(k.length>0){const y=k[0];return{ok:!0,isVip:!0,model:y.model,group:y.group||((o=kt(y.model,t.groups))==null?void 0:o.id)||"nexusmind_openai",score:y.score??90,reason:`Failover VIP (pago alternativo) para ${t.agentName}: ${y.model}.`}}if(v.length>0){S(v);const y=v[0],N=kt(y,t.groups);return{ok:!0,isVip:!0,model:y,group:N?.id||"nexusmind_openai",score:((n=l[y])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${t.agentName}: ${y}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${t.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const f=[],b=new Set,h=(v,S,x,k)=>{var y;const N=String(v||"").trim();if(!N||b.has(N.toLowerCase())||N.toLowerCase()===m||ct(N))return;b.add(N.toLowerCase());const M=S||((y=kt(N,t.groups))==null?void 0:y.id)||"nexusmind_openai";if(va(N,M,i,s)!=="auto"||p(N)||u(N))return;const C=l[N],$=!!(k===!0||C&&C.online&&C.toolCallOk===!0);if(C&&C.toolCallOk===!1)return;const j=$?40:0,T=C?C.qualityScore*.65+x*.35:x;f.push({model:N,group:M,score:Number((T+j).toFixed(1)),toolCallOk:C?C.toolCallOk:$?!0:null,evalApproved:$})};for(const v of((r=t.rankingSnapshot)==null?void 0:r.models)||[])v.isDisabled||v.online===!1||h(v.model,v.group,v.score,!!(v.evalApproved??v.toolCallOk));const g=f.some(v=>v.evalApproved);if(!g)for(const v of Object.values(t.groups))v!=null&&v.defaultModel&&h(v.defaultModel,v.id,65,!1);const w=g?f.filter(v=>v.evalApproved):f;w.sort((v,S)=>v.evalApproved!==S.evalApproved?v.evalApproved?-1:1:v.toolCallOk===!0!=(S.toolCallOk===!0)?v.toolCallOk===!0?-1:1:S.score-v.score);const _=w[0];return _?{ok:!0,isVip:!1,model:_.model,group:_.group,score:_.score,reason:`Failover Eval-First para ${t.agentName}: ${_.model} (${_.group}, score ${_.score}${_.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${t.agentName}.`}}async function xc(t,e,a,o,n){if(!o.ok||!o.model)return o;const r=t?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(l=>!l.isDisabled&&l.online!==!1&&(l.evalApproved===!0||l.toolCallOk===!0)).filter(l=>a?l.accessMode!=="blocked":l.accessMode==="auto"||!l.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const l=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${e} (${a?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),d=String(l?.choice||l?.decision||l?.option||"").toLowerCase(),s=i.find(c=>d.includes(String(c.model||"").toLowerCase()));if(s&&s.model!==o.model)return{...o,model:s.model,group:s.group,score:s.score,reason:`${o.reason} [Decision API \u2192 ${s.model}]`}}catch{}return o}async function wo(t,e,a){var o,n,r,i,l;const d=t?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},c=[...s.running||[],...s.agents||[]],m=String(a.agentKeyOrName||"").trim().toLowerCase(),p=c.find(C=>String(C?.key||"").toLowerCase()===m||String(C?.name||"").toLowerCase()===m||String(C?.name||"").toLowerCase().includes(m)),u=p?.name||a.agentKeyOrName,f=p?.key||a.agentKeyOrName,b=((n=p?.config)==null?void 0:n.model)||null,h=((r=p?.config)==null?void 0:r.provider)||((i=kt(b||"",e))==null?void 0:i.id)||"nexusmind_openai",g=a.vipPolicy||Zt(),w=Yt(u,g),_=no(a.errorText,a.httpStatus),v=a.errorText?ya(a.errorText,_):"unknown",S=Un(v,a.errorText||"Failover acionado manualmente",_);if(String(h).toLowerCase()==="nexusmind_router"||String(b||"").toLowerCase().startsWith("tier/")){const C={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:f,agentName:u,isVip:w,fromModel:b,toModel:b,toGroup:"nexusmind_router",reason:a.errorText||"Roteador local ativo",httpStatus:_,errorKind:v,errorCause:S,trigger:a.trigger,applied:!1,wokeAgent:!1,note:`${u} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${b}); failover tratado in-flight.`};return await Zs(t,C),C}b&&a.errorText&&Qs(b,h,a.errorText,a.httpStatus,u);let x=Ys({agentName:u,currentModel:b,rankingSnapshot:a.rankingSnapshot,vipPolicy:g,qualityBench:a.qualityBench,disabledModels:a.disabledModels,groups:e});x=await xc(t,u,w,x,a.rankingSnapshot);let k=!1,y=!1,N=x.reason;if(x.ok&&x.model&&p&&typeof d?.save=="function")try{const C={...p.config&&typeof p.config=="object"?p.config:{},model:x.model,provider:x.group||"nexusmind_openai"};if(await d.save(p.key,{config:C}),k=!0,a.wakeAfter&&typeof d?.wake=="function")try{await d.wake(p.key),y=!0}catch{}if(a.notify&&typeof((l=t?.notifications)==null?void 0:l.send)=="function")try{t.notifications.send({title:w?`Failover VIP \xB7 ${u}`:`Failover Autom\xE1tico \xB7 ${u}`,body:`${b||"anterior"} \u2192 ${x.model} (${v})`})}catch{}}catch(C){N=`Falha ao salvar agente: ${C?.message||C}`}else p||(N=`Agente '${a.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const M={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:f,agentName:u,isVip:w,fromModel:b,toModel:x.model,toGroup:x.group,reason:a.errorText||"Failover acionado manualmente",httpStatus:_,errorKind:v,errorCause:S,trigger:a.trigger,applied:k,wokeAgent:y,note:N};await Zs(t,M);try{const C=globalThis;typeof C?.dispatchEvent=="function"&&typeof C?.CustomEvent=="function"&&C.dispatchEvent(new C.CustomEvent("nexusmind.failover.completed",{detail:M}))}catch{}return M}function el(t){var e,a,o,n,r;const i=[],l=(a=(e=t?.relay)==null?void 0:e.snapshot)==null?void 0:a.call(e),d=(o=l?.session)==null?void 0:o.agentActivity;if(!d||typeof d!="object")return i;const s=((r=(n=t?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...s.running||[],...s.agents||[]],m=new Map;for(const u of c)u!=null&&u.pubkey&&m.set(String(u.pubkey).toLowerCase(),u),u!=null&&u.key&&m.set(String(u.key).toLowerCase(),u);const p=d instanceof Map?Array.from(d.entries()):Object.entries(d);for(const[u,f]of p){const b=Array.isArray(f)?f:f&&typeof f=="object"?[f]:[];for(const h of b){const g=String(h?.error||h?.statusText||h?.message||"");if(!(h?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(g))||!g)continue;const w=ya(g);if(w==="ok"||w==="unknown")continue;const _=String(h?.agentPubkey||h?.pubkey||u||"").toLowerCase(),v=m.get(_),S=v?.key||u,x=v?.name||h?.agentName||u,k=String(h?.turnId||h?.id||h?.updatedAt||""),y=`${S}:${w}:${k||g.slice(0,48)}`;i.push({agentKey:S,agentName:x,errorText:g.slice(0,220),errorKind:w,signature:y})}}return i}function tl(t={}){const e=String(t.monitorHealth||"").trim().toLowerCase(),a=t.routerHealth,o=t.profileStatus,n=t.dashboardStatus,r=Number(t.modelsCount||0);return e==="critical"||e==="down"||e==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:a&&a.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||t.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:e==="warning"||e==="degraded"||a&&typeof a.openCircuits=="number"&&a.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||t.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:e==="healthy"||e==="ok"||a?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function al(t,e){const a=t.createElement;return a("span",{className:"nm-health-pill","data-health":e.state,"data-tone":e.tone,title:e.title||e.label},a("i",{className:"nm-led","data-tone":e.tone,"aria-hidden":"true"}),a("span",null,e.label))}function ol(t,e){var a,o;const n=t.createElement,r=(a=e.hostUI)==null?void 0:a.PanelHeader,i=(o=e.hostUI)==null?void 0:o.Tabs,l=e.tabVariant??"segmented",d=typeof i=="function"&&e.tabsStyle!=="v3",s=e.tabs.map(f=>({value:f.id,label:f.count!==void 0&&f.count!==null&&f.count!==""?`${f.label} (${f.count})`:f.label,disabled:f.disabled})),c=d?n(i,{value:e.activeTab,items:s,label:e.navLabel??e.title,onValueChange:e.onTabChange,variant:l}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":e.navLabel??e.title,"data-variant":l},e.tabs.map(f=>{const b=e.activeTab===f.id,h=f.count!==void 0&&f.count!==null&&f.count!=="";return n("button",{key:f.id,type:"button",role:"tab","aria-selected":b?"true":"false",className:"nm-tab","data-active":b?"true":"false",disabled:!!f.disabled,onClick:()=>e.onTabChange(f.id)},f.label,h?n("span",{className:"nm-tab-count nm-num"},String(f.count)):null)})),m=n("span",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("span",{className:"nm-shell-title"},e.title),e.statusBadge??null),p=typeof r=="function"?n(r,{title:m,actions:e.actions,variant:e.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("h1",{className:"nm-shell-title"},e.title),e.statusBadge??null),e.actions?n("div",{className:"nm-shell-actions"},e.actions):null),u=d?n("div",{className:"nm-shell-nav-wrap"},c):c;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":d?"true":"false"},p,u,e.banner??null,n("div",{className:"nm-shell-body"},e.children))}const kc="https://nexusmind.digital",rn=`${kc}/redeem`,nl="overview";function Mr(t){const e=Number.isFinite(t)?t:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(e).replace(/\u00a0/g," ")}function rl(t={}){const e=Number(t.activeModelsCount||0),a=Number(t.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:e>0?e:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:a>0?a:void 0},...t.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function il(t,e){const a=t.createElement;return a("div",{className:"nm-status-border","data-status":e.status,"data-pulse":e.pulse?"true":"false",role:e.ariaLabel?"region":void 0,"aria-label":e.ariaLabel,style:e.padding?{padding:e.padding}:void 0},e.children)}function qa(t,e){const a=t.createElement,o=e.kind??"custom",n=e.tone??"neutral";return a("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:e.title??`${e.label}: ${e.value}`},a("span",{className:"nm-metric-chip-label"},e.label),a("span",{className:"nm-metric-chip-val"},e.value))}function Ar(t="accent"){switch(t){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function sl(t,e){const a=t.createElement,o=Math.max(40,e.width??112),n=Math.max(16,e.height??28),r=2,i=(e.values||[]).filter(g=>typeof g=="number"&&Number.isFinite(g)),l=Ar(e.tone);if(i.length===0)return a("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Sem dados"},a("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const d=Math.min(...i),s=Math.max(...i)-d||1,c=o-r*2,m=n-r*2,p=i.map((g,w)=>{const _=i.length===1?o/2:r+w/(i.length-1)*c,v=r+(1-(g-d)/s)*m;return[Number(_.toFixed(2)),Number(v.toFixed(2))]}),u=p.map(([g,w],_)=>`${_===0?"M":"L"}${g} ${w}`).join(" "),f=p[p.length-1],b=p[0],h=p.length>1?`${u} L${f[0]} ${n-r} L${b[0]} ${n-r} Z`:"";return a("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Tend\xEAncia"},h&&a("path",{d:h,fill:l,fillOpacity:.14}),p.length>1&&a("path",{d:u,fill:"none",stroke:l,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),a("circle",{cx:f[0],cy:f[1],r:2.3,fill:l}))}let wc=0;function ll(t,e){const a=t.createElement,o=Math.max(120,e.width??360),n=Math.max(64,e.height??110),r=6,i=8,l=(e.points||[]).filter(x=>x&&typeof x.value=="number"&&Number.isFinite(x.value)),d=Ar(e.tone),s=e.formatValue??(x=>String(x));if(l.length===0)return a("div",{className:"nm-area-chart","data-empty":"true"},a("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=l.map(x=>x.value),m=Math.min(...c),p=Math.max(...c),u=p-m||1,f=o-r*2,b=n-i*2,h=l.map((x,k)=>{const y=l.length===1?o/2:r+k/(l.length-1)*f,N=i+(1-(x.value-m)/u)*b;return[Number(y.toFixed(2)),Number(N.toFixed(2)),x]}),g=h.map(([x,k],y)=>`${y===0?"M":"L"}${x} ${k}`).join(" "),w=h[0],_=h[h.length-1],v=h.length>1?`${g} L${_[0]} ${n-i} L${w[0]} ${n-i} Z`:"",S=`nm-area-grad-${++wc}`;return a("div",{className:"nm-area-chart"},a("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":e.ariaLabel??"Gr\xE1fico de \xE1rea"},a("defs",null,a("linearGradient",{id:S,x1:"0",y1:"0",x2:"0",y2:"1"},a("stop",{offset:"0%",style:{stopColor:d,stopOpacity:.24}}),a("stop",{offset:"100%",style:{stopColor:d,stopOpacity:0}}))),[0,.5,1].map((x,k)=>a("line",{key:k,x1:r,y1:Number((i+x*b).toFixed(2)),x2:o-r,y2:Number((i+x*b).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),v&&a("path",{d:v,fill:`url(#${S})`}),h.length>1&&a("path",{d:g,fill:"none",stroke:d,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),h.map(([x,k,y],N)=>a("circle",{key:`${y.label}-${N}`,cx:x,cy:k,r:N===h.length-1?3.5:2,fill:N===h.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":d,stroke:N===h.length-1?d:void 0,style:N===h.length-1?{strokeWidth:2}:void 0}))),a("div",{className:"nm-area-chart-axis"},a("span",null,l[0].label),a("span",null,`m\xEDn ${s(m)} \xB7 m\xE1x ${s(p)}`),a("span",null,l[l.length-1].label)))}function sn(t,e){const a=t.createElement,o=e.items||[];if(o.length===0)return a("div",{className:"nm-bar-list","data-empty":"true"},a("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(e.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return a("div",{className:"nm-bar-list",role:"list","aria-label":e.ariaLabel??"Lista de barras"},o.map((r,i)=>{const l=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),d=Ar(r.tone);return a("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},a("div",{className:"nm-bar-list-head"},a("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,a("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),a("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},a("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?a("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),a("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},a("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),a("rect",{x:0,y:0,width:Number(l.toFixed(2)),height:6,rx:3,fill:d})))}))}let Tr=0;function Ua(t){Tr+=1;const e=String(t||"").replace(/[^a-zA-Z0-9_-]/g,"");return e?`nm-trend-grad-${e}-${Tr}`:`nm-trend-grad-${Tr}`}function _c(t){return t==="ok"?"var(--nm-ok)":t==="warn"?"var(--nm-warn)":t==="danger"?"var(--nm-danger)":t==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function zr(t){const e=t.createElement;return function(a){var o,n;const r=typeof t.useId=="function"?t.useId():"",i=typeof t.useMemo=="function"?t.useMemo(()=>Ua(r),[]):Ua(r),[l,d]=t.useState(null),s=(a.points||[]).filter(ae=>ae&&typeof ae.value=="number"&&Number.isFinite(ae.value));if(s.length===0)return e("div",{className:"ov-chart-empty",...a.wrapperAttr||{}},a.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,a.width??680),m=Math.max(80,a.height??160),p=6,u=6,f=18,b=18,h=c-p-u,g=m-f-b,w=a.accentColor||_c(a.tone),_=a.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",v=a.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",S=a.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",x=a.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",k=a.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",y=s.map(ae=>ae.value),N=typeof a.avgValue=="number"&&Number.isFinite(a.avgValue)&&a.avgValue>0?a.avgValue:null,M=Math.max(...y,N??0,.01),C=s.map((ae,E)=>{const Z=s.length===1?p+h/2:p+E/(s.length-1)*h,X=f+g-ae.value/M*g;return{x:Z,y:X,pt:ae}}),$=C[C.length-1],j=!!($!=null&&$.pt.isPartialToday&&C.length>=2),T=j?C.slice(0,-1):C,F=j?C[C.length-2]:null,G=j?$:null,z=T.map((ae,E)=>`${E===0?"M":"L"}${ae.x.toFixed(1)},${ae.y.toFixed(1)}`).join(" "),H=T.length>0?T:C,P=(f+g).toFixed(1),Q=H.length>=2?`${H.map((ae,E)=>`${E===0?"M":"L"}${ae.x.toFixed(1)},${ae.y.toFixed(1)}`).join(" ")} L${H[H.length-1].x.toFixed(1)},${P} L${H[0].x.toFixed(1)},${P} Z`:"",O=N!==null?f+g-N/M*g:null,L=l!==null&&C[l]?C[l]:null,J=((o=s[0])==null?void 0:o.label)||"",V=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",B=$!=null&&$.pt.isPartialToday?"hoje, parcial":$?.pt.label||"",le=s.length>1?h/(s.length-1):h;return e("div",{className:"ov-chart-wrap",style:{position:"relative",width:"100%",minWidth:0},onMouseLeave:()=>d(null),...a.wrapperAttr||{}},L&&e("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:k,border:`1px solid ${x}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},e("div",{style:{fontWeight:600}},L.pt.tooltipTitle||(L.pt.isPartialToday?`${L.pt.label} (hoje, parcial)`:L.pt.label)),L.pt.tooltipValue&&e("div",null,L.pt.tooltipValue),L.pt.tooltipSub&&e("div",{style:{color:S,fontSize:"11px"}},L.pt.tooltipSub)),e("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${m}`,role:"img","aria-label":a.ariaLabel||"Gr\xE1fico de tend\xEAncia"},e("defs",null,e("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:w,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:w,stopOpacity:0}}))),e("line",{x1:p,y1:f+g,x2:c-u,y2:f+g,stroke:v,style:{strokeWidth:1}}),Q&&e("path",{d:Q,fill:`url(#${i})`}),O!==null&&e("g",{"data-avg-line":"true"},e("line",{x1:p,y1:O.toFixed(1),x2:c-u,y2:O.toFixed(1),stroke:S,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),a.avgLabel&&e("text",{x:(c-u-6).toFixed(1),y:Math.max(12,O-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:S}},a.avgLabel)),z&&e("path",{d:z,fill:"none",stroke:w,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),F&&G&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:F.x.toFixed(1),y1:F.y.toFixed(1),x2:G.x.toFixed(1),y2:G.y.toFixed(1),stroke:w,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:G.x.toFixed(1),cy:G.y.toFixed(1),r:"4",fill:_,stroke:w,style:{strokeWidth:2}})),!j&&$&&e("circle",{cx:$.x.toFixed(1),cy:$.y.toFixed(1),r:"4",fill:_,stroke:w,style:{strokeWidth:2}}),L&&e("g",null,e("line",{x1:L.x.toFixed(1),y1:f,x2:L.x.toFixed(1),y2:f+g,stroke:x,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:L.x.toFixed(1),cy:L.y.toFixed(1),r:"4.5",fill:w,stroke:_,style:{strokeWidth:2}})),C.map((ae,E)=>e("rect",{key:ae.pt.id||`${ae.pt.label}-${E}`,x:Math.max(0,ae.x-le/2).toFixed(1),y:0,width:Math.max(10,le).toFixed(1),height:m,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>d(E),onFocus:()=>d(E),tabIndex:0,"aria-label":ae.pt.tooltipValue?`${ae.pt.tooltipTitle||ae.pt.label}: ${ae.pt.tooltipValue}`:ae.pt.label}))),e("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:S,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},e("span",null,J),V?e("span",null,V):null,e("span",{style:$!=null&&$.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},B)))}}function dl(t){if(t.accentColor)return t.accentColor;switch(t.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function Sc(t){return t==="ok"?"var(--nm-ok)":t==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function ul(t){const e=t.createElement;return function(a){var o,n;const r=typeof t.useId=="function"?t.useId():"",i=(a.series||[]).filter(Boolean),l=(a.points||[]).filter(Boolean),d=typeof t.useMemo=="function"?t.useMemo(()=>{const z={};for(const H of i)z[H.id]=Ua(`${r}-${H.id}`);return z},[i.map(z=>z.id).join("|")]):(()=>{const z={};for(const H of i)z[H.id]=Ua(`${r}-${H.id}`);return z})(),[s,c]=t.useState(null),m=a.activeIndex!==void 0?a.activeIndex:s,p=z=>{a.onActiveIndexChange&&a.onActiveIndexChange(z),a.activeIndex===void 0&&c(z)};if(i.length===0||l.length===0)return e("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...a.wrapperAttr||{}},a.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const u=Math.max(160,a.width??680),f=Math.max(56,a.rowHeight??74),b=6,h=6,g=10,w=10,_=u-b-h,v=f-g-w,S="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",x="var(--ov-border, var(--nm-border, var(--border-primary)))",k="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",y="var(--ov-fg, var(--nm-fg, var(--text-primary)))",N="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",M="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",C=m!==null&&m>=0&&m<l.length?l[m]:null,$=((o=l[0])==null?void 0:o.label)||"",j=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",T=l[l.length-1],F=T!=null&&T.isPartialToday?"hoje, parcial":T?.label||"",G=l.length>1?_/(l.length-1):_;return e("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":m!==null?String(m):"",role:"group","aria-label":a.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>p(null),...a.wrapperAttr||{}},C&&e("div",{className:"nm-trend-sync-readout","data-sync-readout":"true",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"8px 12px",borderRadius:"10px",background:M,border:`1px solid ${N}`,fontSize:"12px",fontVariantNumeric:"tabular-nums"}},e("span",{style:{fontWeight:600,color:y}},C.tooltipTitle||(C.isPartialToday?`${C.label} (hoje, parcial)`:C.label)),e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(z=>{var H,P;const Q=Number(((H=C.values)==null?void 0:H[z.id])??0),O=((P=C.formattedValues)==null?void 0:P[z.id])??z.formatValue(Number.isFinite(Q)?Q:0),L=dl(z);return e("span",{key:z.id,"data-sync-metric":z.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:y}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:L,display:"inline-block",flexShrink:0}}),e("span",{style:{color:k}},z.label),e("strong",{style:{fontWeight:600}},O))}))),i.map((z,H)=>{const P=dl(z),Q=d[z.id]||Ua(z.id),O=l.map(be=>{var te;const re=Number(((te=be.values)==null?void 0:te[z.id])??0);return Number.isFinite(re)?Math.max(0,re):0}),L=Math.max(...O,.01),J=l.map((be,te)=>{const re=l.length===1?b+_/2:b+te/(l.length-1)*_,pe=g+v-O[te]/L*v;return{x:re,y:pe,value:O[te],pt:be}}),V=J[J.length-1],B=!!(V!=null&&V.pt.isPartialToday&&J.length>=2),le=B?J.slice(0,-1):J,ae=B?J[J.length-2]:null,E=B?V:null,Z=le.map((be,te)=>`${te===0?"M":"L"}${be.x.toFixed(1)},${be.y.toFixed(1)}`).join(" "),X=le.length>0?le:J,R=(g+v).toFixed(1),ge=X.length>=2?`${X.map((be,te)=>`${te===0?"M":"L"}${be.x.toFixed(1)},${be.y.toFixed(1)}`).join(" ")} L${X[X.length-1].x.toFixed(1)},${R} L${X[0].x.toFixed(1)},${R} Z`:"",oe=m!==null&&J[m]?J[m]:null;return e("div",{key:z.id,className:"nm-trend-multiple-row","data-multiple-series":z.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:H>0?"8px":"0px",borderTop:H>0?`1px solid ${x}`:"none",minWidth:0}},e("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:P,display:"inline-block"}}),e("span",{style:{fontSize:"12.5px",fontWeight:600,color:y}},z.label)),e("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},e("span",{"data-multiple-total":z.id,style:{fontSize:"14px",fontWeight:600,color:y}},z.totalLabel),z.deltaLabel&&e("span",{"data-multiple-delta":z.id,style:{fontSize:"11.5px",fontWeight:500,color:Sc(z.deltaTone)}},z.deltaLabel))),e("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${u} ${f}`,role:"img","aria-label":`${z.label}: ${z.totalLabel}`},e("defs",null,e("linearGradient",{id:Q,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:P,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:P,stopOpacity:0}}))),e("line",{x1:b,y1:g+v,x2:u-h,y2:g+v,stroke:x,style:{strokeWidth:1}}),ge&&e("path",{d:ge,fill:`url(#${Q})`}),Z&&e("path",{d:Z,fill:"none",stroke:P,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),ae&&E&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:ae.x.toFixed(1),y1:ae.y.toFixed(1),x2:E.x.toFixed(1),y2:E.y.toFixed(1),stroke:P,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:E.x.toFixed(1),cy:E.y.toFixed(1),r:"3.5",fill:S,stroke:P,style:{strokeWidth:2}})),!B&&V&&e("circle",{cx:V.x.toFixed(1),cy:V.y.toFixed(1),r:"3.5",fill:S,stroke:P,style:{strokeWidth:2}}),oe&&e("g",{"data-sync-cursor":"true"},e("line",{x1:oe.x.toFixed(1),y1:g,x2:oe.x.toFixed(1),y2:g+v,stroke:N,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:oe.x.toFixed(1),cy:oe.y.toFixed(1),r:"4",fill:P,stroke:S,style:{strokeWidth:2}})),J.map((be,te)=>{var re;return e("rect",{key:`${z.id}-${be.pt.id}-${te}`,"data-multiple-hit-index":String(te),x:Math.max(0,be.x-G/2).toFixed(1),y:0,width:Math.max(10,G).toFixed(1),height:f,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>p(te),onFocus:()=>p(te),tabIndex:H===0?0:-1,"aria-label":`${z.label} em ${be.pt.tooltipTitle||be.pt.label}: ${((re=be.pt.formattedValues)==null?void 0:re[z.id])??z.formatValue(be.value)}`})})))}),e("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:k,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},e("span",null,$),j?e("span",null,j):null,e("span",{style:T!=null&&T.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},F)))}}function ln(t,e){const a=t.createElement,o=e.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return a("div",{className:o,"data-status":e.status},a("div",{className:"nm-kpi-head"},a("span",{className:"nm-kpi-label"},e.label),e.delta&&a("span",{className:"nm-kpi-delta","data-tone":e.deltaTone??"neutral"},e.delta)),a("div",{className:"nm-kpi-val-row"},a("div",{className:"nm-kpi-val"},e.value),e.sparkline?sl(t,e.sparkline):null),e.subtitle?a("div",{className:"nm-kpi-sub"},e.subtitle):null,e.dataAge?hr(t,{...e.dataAge,hostUI:e.hostUI}):null)}function Mt(t,e){var a;const o=t.createElement,n=(a=e.hostUI)==null?void 0:a.EmptyState;if(typeof n=="function")return o(n,{icon:e.icon,title:e.title,description:e.description,action:e.action,level:e.level??3});const r=e.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},e.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},e.icon):null,o(r,{className:"nm-empty-title"},e.title),e.description?o("p",{className:"nm-empty-desc"},e.description):null,e.action?o("div",null,e.action):null)}function sa(t,e={}){const a=t.createElement,o=Math.max(1,Math.floor(e.count??1)),n=e.width??"100%",r=e.height??14,i=e.radius??8,l=d=>a("span",{key:d,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?a("span",{className:"nm-skeleton",role:"status","aria-label":e.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):a("div",{role:"status","aria-label":e.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${e.gap??8}px`,width:"100%"}},Array.from({length:o},(d,s)=>l(s)))}const Cc="nexusmind_dev_showcase";function cl(t){var e,a,o,n;const r=t??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((e=r.location)==null?void 0:e.search)||""),l=String(((a=r.location)==null?void 0:a.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(l))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,Cc))==="1")return!0}catch{}return!1}const Nc=Object.freeze([180,210,195,160,172,154,148]),Mc=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),Ac=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function pl(t){const e=t.createElement;return function(a){const[o,n]=t.useState("live"),[r,i]=t.useState("ok"),[l,d]=t.useState(!1),s=a.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,m=s-c,p=Xu(a.hostUI??null);return e("div",{className:"nm-shell-body","data-dev-showcase":"true"},e("div",{className:"nm-showcase-banner",role:"note"},e("div",null,e("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),e("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(u=>e("button",{key:u,type:"button",className:"nm-btn","data-variant":o===u?"primary":void 0,onClick:()=>n(u)},`DataAge: ${u}`)),e("button",{type:"button",className:"nm-btn","data-variant":l?"soft":void 0,onClick:()=>d(u=>!u)},l?"Mostrar conte\xFAdo":"Simular Skeleton"))),l?e("div",{className:"nm-kpi-grid"},[0,1,2].map(u=>e("div",{key:u,className:"ui-card-pad"},sa(t,{count:3,height:14,gap:10})))):e("div",{className:"nm-kpi-grid"},ln(t,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:Nc,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"ok",hostUI:a.hostUI}),ln(t,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"degraded",hostUI:a.hostUI}),ln(t,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"failover",hostUI:a.hostUI})),e("div",{className:"nm-showcase-grid"},il(t,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:e("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},e("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),e("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(u=>e("button",{key:u,type:"button",className:"nm-seg-btn","data-active":r===u?"true":"false",onClick:()=>i(u)},u)))),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},qa(t,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),qa(t,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),qa(t,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),qa(t,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),hr(t,{source:"vitrine-exemplo",updatedAt:m,state:o,nowMs:s,hostUI:a.hostUI}))}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),ll(t,{points:Mc,tone:"accent",formatValue:u=>`${u} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),sn(t,{items:Ac,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),e("div",{className:"nm-showcase-grid"},Mt(t,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:e("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:a.hostUI}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),e("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${yr.packageVersion} \xB7 ctx.ui em runtime: ${p.length>0?p.join(", "):"ausente (usando fallback nativo)"}`),e("div",{className:"nm-kpi-sub"},`Design System no pacote (${yr.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const ml=150,$r=25,gl=Object.freeze([25,50,100]);function fl(t,e,a){const o=Number.isFinite(t)?Math.max(0,Math.floor(t)):0,n=Number.isFinite(a)&&a>0?Math.floor(a):$r,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(e)?Math.floor(e):1,l=Math.min(r,Math.max(1,i)),d=o===0?0:(l-1)*n,s=o===0?0:Math.min(o,d+n),c=o===0?0:d+1,m=s,p=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${m} de ${o}`;return{page:l,pageSize:n,totalItems:o,totalPages:r,startIndex:d,endIndex:s,startDisplay:c,endDisplay:m,summaryText:p}}function vl(t,e){if(e<=7){const r=[];for(let i=1;i<=e;i++)r.push(i);return r}const a=[1],o=Math.max(2,t-1),n=Math.min(e-1,t+1);o>2&&a.push("ellipsis");for(let r=o;r<=n;r++)a.push(r);return n<e-1&&a.push("ellipsis"),a.push(e),a}function hl(t,e,a,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...e};const r=n.getItem(t);if(!r)return{...e};const i=JSON.parse(r);return!i||typeof i!="object"?{...e}:a(i,e)}catch{return{...e}}}function yl(t,e,a){try{const o=a??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(t,JSON.stringify(e))}catch{}}const bl=`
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
`;function xl(t,e){const a=t.createElement,o=new Set(e.selectedProviders||[]),n=e.itemNoun||"modelos",r=`${e.matchedCount} de ${e.totalCount} ${n}`,i=Array.isArray(e.facets)&&e.facets.length>0,l=Array.isArray(e.providerChips)&&e.providerChips.length>0,d=Array.isArray(e.groupTabs)&&e.groupTabs.length>0;return a("div",{className:"nm-filterbar","data-filterbar":e.dataFilterBarId||"true"},a("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},a("input",{type:"search",className:"nm-filterbar-search",placeholder:e.searchPlaceholder||"Buscar modelo ou ID","aria-label":e.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:e.searchValue,onChange:s=>{var c;return e.onSearchChange(String(((c=s?.target)==null?void 0:c.value)??""))}}),(i||d)&&e.onToggleFiltersOpen&&a("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":e.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:e.onToggleFiltersOpen},a("span",null,"Filtros"),typeof e.activeFacetCount=="number"&&e.activeFacetCount>0?a("span",{className:"nm-filterbar-badge","data-active-facets":String(e.activeFacetCount)},String(e.activeFacetCount)):null,a("span",{"aria-hidden":"true"},e.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(e.sortOptions)&&e.sortOptions.length>0&&e.onSortChange&&a("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},a("span",{className:"nm-filterbar-select-label"},"Ordenar"),a("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:e.sortValue||e.sortOptions[0].value,onChange:s=>{var c,m;return(m=e.onSortChange)==null?void 0:m.call(e,String(((c=s?.target)==null?void 0:c.value)??""))}},e.sortOptions.map(s=>a("option",{key:s.value,value:s.value,disabled:!!s.disabled},s.label)))),a("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),e.hasActiveFilters&&a("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:e.onClearFilters},"Limpar filtros"),e.trailingActions||null),l&&a("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},a("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),e.providerChips.map(s=>{const c=o.has(s.value);return a("button",{key:s.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var m;s.disabled||(m=e.onToggleProvider)==null||m.call(e,s.value)}},s.brand?tt(t,{brand:s.brand,hostIcons:e.hostIcons,size:14}):null,a("span",null,s.label),a("span",{className:"nm-filterbar-chip-count"},String(s.count)))})),(d||i)&&a("div",{className:"nm-filterbar-facets",hidden:!e.filtersOpen,"data-filter-facets-panel":e.filtersOpen?"open":"closed"},d&&a("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},a("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),a("div",{className:"nm-models-seg-scroll"},a("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},e.groupTabs.map(s=>{const c=e.selectedGroup===s.value;return a("button",{key:s.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var m;s.disabled||(m=e.onSelectGroup)==null||m.call(e,s.value)}},s.brand?tt(t,{brand:s.brand,hostIcons:e.hostIcons,size:15}):null,a("span",null,s.label),a("span",{className:"nm-models-seg-count"},String(s.count)))})))),i&&e.filtersOpen&&a("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},e.facets.map(s=>{const c=s.value!==s.defaultValue;return a("label",{key:s.id,className:"nm-filterbar-select-wrap","data-filter-facet":s.id,"data-active":c?"true":"false"},a("span",{className:"nm-filterbar-select-label"},s.label),a("select",{className:"nm-filterbar-select","aria-label":s.ariaLabel||s.label,"data-filter-select":s.id,value:s.value,onChange:m=>{var p;return s.onChange(String(((p=m?.target)==null?void 0:p.value)??""))}},s.options.map(m=>a("option",{key:m.value,value:m.value,disabled:!!m.disabled},typeof m.count=="number"?`${m.label} (${m.count})`:m.label))))}))))}function kl(t,e){const a=t.createElement,{pagination:o}=e;if(o.totalItems===0)return null;const n=vl(o.page,o.totalPages),r=e.pageSizeOptions||gl;return a("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},a("span",{"data-pagination-summary":"true"},o.summaryText),a("div",{className:"nm-pagination-controls"},a("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},a("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),a("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var l;const d=Number((l=i?.target)==null?void 0:l.value);(d===25||d===50||d===100)&&e.onPageSizeChange(d)}},r.map(i=>a("option",{key:String(i),value:String(i)},String(i))))),a("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>e.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,l)=>i==="ellipsis"?a("span",{key:`el-${l}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):a("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>e.onPageChange(i)},String(i))),a("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>e.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const Tc=`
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
`;function zc(t){const e=Date.parse(t)-Date.now();if(!Number.isFinite(e)||e<=0)return"expirando";const a=Math.ceil(e/6e4);return a>=60?`${Math.floor(a/60)}h ${a%60}m`:`${a}m`}function wl(t){try{return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return t}}function Ir(t){const e=String(t||"").trim();if(!e)return!1;const a=e.toLowerCase();return a!=="padr\xE3o"&&a!=="padrao"&&a!=="default"&&a!=="none"&&a!=="null"}function la(t){return String(t||"").trim().toLowerCase()}function dn(t){const e=new Set,a=[];for(const o of t){if(!Ir(o))continue;const n=o.trim(),r=n.toLowerCase();e.has(r)||(e.add(r),a.push(n))}return a}function _l(t,e){const a=t.react,o=a.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:l,autopilotCfg:d,onUpdateAutopilotCfg:s,quarantines:c,onRefreshQuarantines:m,qualityBench:p,onUpdateQualityBench:u,failoverLog:f,onRefreshFailoverLog:b,rankingSnapshot:h,onNotify:g,hostUI:w}){const[_,v]=a.useState(!1),[S,x]=a.useState(null),[k,y]=a.useState(""),[N,M]=a.useState(null),[C,$]=a.useState("all"),[j,T]=a.useState(null),[F,G]=a.useState(null),[z,H]=a.useState(()=>(i.vipFallbackChain||[]).join(", ")),[P,Q]=a.useState(()=>(i.vipFallbackChain||[]).join(", ")),[O,L]=a.useState(null),J=a.useCallback(async()=>{const I=await zi(t);if(!I)return;G(I);const se=I["tier/vip-iris"].map(ye=>ye.model),he=I["tier/diretoria"].map(ye=>ye.model);se.length>0&&H(se.join(", ")),he.length>0&&Q(he.join(", "))},[]);a.useEffect(()=>{J()},[J]);const V=a.useMemo(()=>{var I,se;try{const he=((se=(I=t?.agents)==null?void 0:I.snapshot)==null?void 0:se.call(I))||{},ye=new Set,je=[];for(const ke of[he.running,he.agents])if(Array.isArray(ke))for(const Le of ke)!(Le!=null&&Le.key)||ye.has(Le.key)||(ye.add(Le.key),je.push(Le));return je.sort((ke,Le)=>String(ke.name||ke.key).localeCompare(String(Le.name||Le.key)))}catch{return[]}},[f.length,j]),B=V.filter(I=>Yt(I.name||I.key,i)),le=V.filter(I=>!Yt(I.name||I.key,i)),ae=a.useMemo(()=>{var I,se;const he=new Map;for(const ye of n||[]){const je=String(ye?.id||"").trim(),ke=ye?.primaryGroup||(Array.isArray(ye?.groups)?ye.groups[0]:void 0);je&&ke&&e[ke]&&he.set(je.toLowerCase(),ke)}for(const ye of V){const je=String(((I=ye?.config)==null?void 0:I.model)||"").trim(),ke=String(((se=ye?.config)==null?void 0:se.provider)||"").trim();Ir(je)&&ke&&e[ke]&&!he.has(je.toLowerCase())&&he.set(je.toLowerCase(),ke)}return he},[n,V]),E=I=>{if(Go(I))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:I,defaultCtx:131072,defaultOut:8192};const se=ae.get(I.toLowerCase());return se&&e[se]?e[se]:(I.includes("/")||I.toLowerCase().includes(":free"))&&e.nexusmind_openai?e.nexusmind_openai:kt(I,e)},Z=a.useMemo(()=>dn(B.map(I=>{var se;return String(((se=I?.config)==null?void 0:se.model)||"")})),[B]),X=a.useMemo(()=>dn(V.map(I=>{var se;return String(((se=I?.config)==null?void 0:se.model)||"")})),[V]),R=a.useMemo(()=>{const I=(F?.["tier/vip-iris"]||[]).map(ye=>ye.model),se=(F?.["tier/diretoria"]||[]).map(ye=>ye.model),he=[...I,...se];return dn([...Z,...he.length>0?he:i.vipFallbackChain||[],...i.vipModels||[]])},[Z,F,i.vipModels,i.vipFallbackChain]),ge=a.useMemo(()=>new Set(R.map(la)),[R]),oe=a.useMemo(()=>new Set(X.map(la)),[X]),be=I=>{if(!Ir(I))return null;const se=p[I.trim()];if(se)return se;const he=I.trim().toLowerCase(),ye=String(I.split("/").pop()||I).trim().toLowerCase();for(const[je,ke]of Object.entries(p||{})){const Le=je.toLowerCase();if(Le===he||Le===ye||String(je.split("/").pop()||je).toLowerCase()===ye)return ke}return null},te=Object.values(c||{}),re=Object.values(p||{}).sort((I,se)=>I.online!==se.online?I.online?-1:1:I.toolCallOk!==se.toolCallOk?I.toolCallOk?-1:1:se.qualityScore-I.qualityScore),pe=re.filter(I=>I.online&&I.toolCallOk).length,Ee=re.filter(I=>!I.online||!I.toolCallOk).length,Se=re.filter(I=>ge.has(la(I.model))).length,Xe=re.filter(I=>oe.has(la(I.model))).length,Je=a.useMemo(()=>re.filter(I=>C==="vip"?ge.has(la(I.model)):C==="in_use"?oe.has(la(I.model)):C==="ok"?I.online&&I.toolCallOk:C==="issues"?!I.online||!I.toolCallOk:!0),[re,C,ge,oe]),q=async I=>{v(!0),x(I);try{let se=[],he="";if(I==="vip_all")se=R,he="VIPs (agentes VIP + marcados + cadeia)";else if(I==="in_use")se=X,he="modelos em uso nos agentes";else{const Ke=(h?.models||[]).filter(K=>K.accessMode==="auto"&&!K.isDisabled).slice(0,8).map(K=>K.model);se=Ke.length>0?Ke:Object.values(e).filter(K=>K.id!=="nexusmind_anthropic").map(K=>K.defaultModel),he="Pool Auto (Top 8)"}if(se.length===0){g({type:"info",text:`Nenhum modelo encontrado para testar em ${he}.`});return}const ye=se.map(Ke=>({model:Ke,group:E(Ke)}));$(I==="vip_all"?"vip":I==="in_use"?"in_use":"all"),y(`Testando 0/${ye.length} (${he})...`);const je=await ro(t,ye,(Ke,K,D)=>{y(`${Ke}/${K} \u2014 ${D.model} (${D.online?D.toolCallOk?`TC OK (${D.qualityScore})`:`Sem TC (${D.qualityScore})`:D.errorKind})`)});u(je),await Rn(t,je);const ke=se.map(Ke=>je[Ke]).filter(Boolean),Le=ke.filter(Ke=>Ke.online&&Ke.toolCallOk).length,He=ke.filter(Ke=>!Ke.online||!Ke.toolCallOk).length;g({type:He>0?"info":"success",text:`Bench ${he}: ${Le}/${ke.length} OK em Tool-Calling${He>0?`, ${He} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{v(!1),x(null),y("")}},ve=async I=>{M(I);try{const se=E(I),he=await jn(t,I,se),ye={...p||{},[I]:he};await Bn(t,ye),await Rn(t,ye),u(ye),g({type:he.online&&he.toolCallOk?"success":"error",text:he.online&&he.toolCallOk?`${I}: OK (Tool-Calling, ${he.latencyMs} ms, ${he.qualityScore}/100).`:`${I}: ${he.errorMsg||he.errorKind} (${he.qualityScore}/100).`})}finally{M(null)}},Ge=async()=>{await Bn(t,{}),u({}),g({type:"info",text:"Hist\xF3rico do benchmark limpo."})},Ve=async I=>{T(I.key);try{const se=await wo(t,e,{agentKeyOrName:I.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:h,vipPolicy:i,qualityBench:p,disabledModels:r,wakeAfter:d.wakeOnFailover,notify:d.notifyOnFailover});m(),b(),g({type:se.applied?"success":"error",text:se.applied?`${se.agentName}: ${se.fromModel||"anterior"} \u2192 ${se.toModel}`:se.note||`N\xE3o foi poss\xEDvel trocar ${se.agentName}.`})}finally{T(null)}},nt=async(I,se)=>{const he=Ai(se,ye=>E(ye).id);if(he.length===0){g({type:"error",text:`Informe ao menos 1 modelo para ${I}.`});return}L(I);try{const ye=await $i(t,I,he);if(!ye.ok){g({type:"error",text:ye.message});return}const je={"tier/vip-iris":I==="tier/vip-iris"?he:F?.["tier/vip-iris"]||[],"tier/diretoria":I==="tier/diretoria"?he:F?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...F?.manualTierGroups||[],ye.groupKey])),updatedAt:new Date().toISOString()};G(je);const ke=dn([...je["tier/vip-iris"].map(Le=>Le.model),...je["tier/diretoria"].map(Le=>Le.model)]);ke.length>0&&l({...i,vipFallbackChain:ke}),g({type:"success",text:ye.message})}finally{L(null)}},De=()=>{const I=Pn(i,n);l(I),g({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},Tc),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":d.enabled?"ok":"warn"},d.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},d.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${d.pollIntervalSec}s, ${f.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${B.length} VIP / ${le.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${R.length} modelos VIP (${Z.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:te.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${te.length} isolado${te.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},te.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},re.length>0?`${pe}/${re.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},k||(Ee>0?`${Ee} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.enabled,onChange:I=>s({...d,enabled:!!I.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.wakeOnFailover,onChange:I=>s({...d,wakeOnFailover:!!I.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:I=>l({...i,autoProtectAnthropic:!!I.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:De},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:_||R.length===0,onClick:()=>q("vip_all"),title:`Testa todos os ${R.length} modelos VIP`},_&&S==="vip_all"?"Testando VIPs...":`Testar VIPs (${R.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:_||X.length===0,onClick:()=>q("in_use"),title:`Testa todos os ${X.length} modelos distintos configurados nos agentes do Buzz agora`},_&&S==="in_use"?"Testando em uso...":`Testar em Uso (${X.length})`),o("button",{type:"button",className:"nm-btn",disabled:_,onClick:()=>q("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},_&&S==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),te.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${te.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{Nr(),m(),g({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),te.map(I=>o("div",{key:I.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},tt(a,{model:I.model,size:14,hostUI:w}),o("span",{style:{fontSize:"12px",fontWeight:600},title:I.model},Ye(I.model)),o("span",{className:"nm-pill","data-tone":"danger"},I.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${zc(I.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${I.reason}${I.lastAgent?` (${I.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{Nr(I.model),m()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},F?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:z,onChange:I=>H(I.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:O==="tier/vip-iris",onClick:()=>nt("tier/vip-iris",z)},O==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:P,onChange:I=>Q(I.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:O==="tier/diretoria",onClick:()=>nt("tier/diretoria",P)},O==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),R.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${R.length})": `),o("span",{className:"nm-mono"},R.join(", "))),V.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},V.map(I=>{var se;const he=Yt(I.name||I.key,i),ye=String(((se=I.config)==null?void 0:se.model)||"padr\xE3o"),je=Ye(ye),ke=be(ye),Le=ke?ke.online?ke.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,He=ke?ke.online?ke.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${ke.latencyMs??"?"} ms, ${ke.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${ke.qualityScore}/100)`:`Falha no Bench: ${ke.errorMsg||ke.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:I.key,className:"nm-surface",title:He,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:ke&&(!ke.online||!ke.toolCallOk)?"var(--nm-danger)":he?"var(--nm-warn-border)":"var(--nm-border)"}},Le&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:Le,flexShrink:0}}),o("span",{style:{fontWeight:600}},I.name||I.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},je),o("button",{type:"button",className:"nm-pill","data-tone":he?"warn":"info",onClick:()=>l(Oo(i,I.name||I.key)),title:he?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},he?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:j===I.key,onClick:()=>Ve(I),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},j===I.key?"...":"Trocar"))}))),re.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${Je.length}/${re.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${re.length})`},{id:"vip",label:`VIPs (${Se})`},{id:"in_use",label:`Em uso (${Xe})`},{id:"ok",label:`TC OK (${pe})`},{id:"issues",label:`Com problema (${Ee})`}].map(I=>o("button",{key:I.id,type:"button",className:"nm-seg-btn","data-active":C===I.id?"true":"false",onClick:()=>$(I.id),style:{fontSize:"10.5px",padding:"3px 7px"}},I.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:Ge,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,Je.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):Je.slice(0,30).map(I=>{const se=ge.has(la(I.model)),he=oe.has(la(I.model)),ye=N===I.model;return o("tr",{key:I.model},o("td",{title:I.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},tt(a,{model:I.model,groupId:I.group,size:14,hostUI:w}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},Ye(I.model)))),o("td",null,se?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):he?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:I.qualityScore>=75?"var(--nm-ok)":I.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${I.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":I.toolCallOk?"ok":"danger"},I.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},I.latencyMs!==null?`${I.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:I.online?"var(--nm-muted)":"var(--nm-danger)"},title:I.errorMsg||"Saud\xE1vel"},I.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:ye||_,onClick:()=>ve(I.model),style:{padding:"3px 7px",fontSize:"10px"}},ye?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},Je.slice(0,30).map(I=>{const se=N===I.model;return o("div",{key:`bcard-${I.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},tt(a,{model:I.model,groupId:I.group,size:14,hostUI:w}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:I.model},Ye(I.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${I.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${I.toolCallOk?"TC OK":"Sem TC"} / ${I.latencyMs!==null?`${I.latencyMs}ms`:"\u2014"} / ${I.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:se||_,onClick:()=>ve(I.model),style:{padding:"2px 7px",fontSize:"10px"}},se?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${f.length})`),f.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(a.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(I=>o("th",{key:I},I)))),o("tbody",null,f.slice(0,15).map(I=>{const se=Sr(I),he=`${I.fromModel?Ye(I.fromModel):"\u2014"} \u2192 ${I.toModel?Ye(I.toModel):"bloqueado"}`;return o("tr",{key:I.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},wl(I.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},I.agentName),I.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${I.fromModel||"\u2014"} \u2192 ${I.toModel||"bloqueado"}`},he),o("td",{title:se.detail},o("span",{className:"nm-pill","data-tone":se.badge==="manual"?"info":"danger"},se.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},I.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":I.applied?"ok":"warn"},I.applied?I.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},f.slice(0,15).map(I=>{const se=Sr(I);return o("div",{key:`fcard-${I.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},I.agentName),o("span",{className:"nm-pill","data-tone":I.applied?"ok":"warn",style:{fontSize:"10px"}},I.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${I.fromModel?Ye(I.fromModel):"\u2014"} \u2192 ${I.toModel?Ye(I.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${wl(I.timestamp)} / ${se.badge} / ${I.trigger}`))})))))}}const $c=`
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
`,Ic=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}],Sl=[{id:"nexusmind_openai",shortLabel:"OpenAI",label:"OpenAI / Nvidia / Mistral (nexusmind_openai)"},{id:"nexusmind_anthropic",shortLabel:"Anthropic",label:"Anthropic Claude (nexusmind_anthropic)"},{id:"nexusmind_antigravity",shortLabel:"Antigravity",label:"Antigravity / Gemini (nexusmind_antigravity)"},{id:"nexusmind_grok",shortLabel:"Grok",label:"xAI Grok (nexusmind_grok)"}];function Pr(t){const e=Sl.find(a=>a.id===t);return e?e.shortLabel:String(t||"OpenAI").replace(/^nexusmind_/,"")}function Pc(t){if(!t||t<0)return"\u2014";if(t<60)return`${Math.round(t)}s`;if(t<3600)return`${Math.floor(t/60)}m ${Math.round(t%60)}s`;const e=Math.floor(t/3600),a=Math.floor(t%3600/60);return`${e}h ${a}m`}function Fr(t){if(!t)return"\u2014";try{return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return t.slice(11,19)||"\u2014"}}function Cl(t){const e=t.react,a=e.createElement;return function(o){const[n,r]=e.useState(null),[i,l]=e.useState(null),[d,s]=e.useState(null),[c,m]=e.useState({}),[p,u]=e.useState(null),[f,b]=e.useState(null),[h,g]=e.useState("nexusmind_anthropic"),[w,_]=e.useState(""),[v,S]=e.useState(""),[x,k]=e.useState("0"),[y,N]=e.useState(null),M=e.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const E=localStorage.getItem("nexusmind_cached_models");return E?JSON.parse(E):[]}catch{return[]}},[o.models]),C=e.useMemo(()=>{const E=M.filter(X=>(Array.isArray(X?.groups)?X.groups:X!=null&&X.primaryGroup?[X.primaryGroup]:[]).includes(h)).map(X=>String(X?.id||"").trim()).filter(Boolean),Z=Array.from(new Set(E)).sort((X,R)=>X.localeCompare(R));return Z.length>0?Z:h==="nexusmind_anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:h==="nexusmind_antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:h==="nexusmind_grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[M,h]);e.useEffect(()=>{C.includes(w)||_(C[0]||"")},[C,w]);const $=e.useCallback(async()=>{const[E,Z]=await Promise.all([Fo(t),Ya(t)]);r(E),l(Z)},[]);e.useEffect(()=>{$();const E=setInterval(()=>{$()},8e3);return()=>clearInterval(E)},[$]);const j=async(E,Z)=>{var X;s(E);try{const R=await Z();(X=o.onNotify)==null||X.call(o,{type:R.ok?"success":"error",text:R.message}),await $()}finally{s(null)}},T=async E=>{var Z;u(E);try{const X=await ki(t,E);m(R=>({...R,[E]:X})),(Z=o.onNotify)==null||Z.call(o,{type:X.ok?"success":"error",text:X.ok?`${E} \u2192 ${X.actualModel||"OK"} (${X.provider||"router"}, hop ${X.hop}, ${X.latencyMs}ms)`:`${E} falhou: ${X.error||`HTTP ${X.status}`}`}),await $()}finally{u(null)}},F=async(E,Z)=>{var X;N(E);try{const R=await wi(t,E,Z);(X=o.onNotify)==null||X.call(o,{type:R.ok?"success":"error",text:R.message}),await $()}finally{N(null)}},G=async(E,Z,X,R)=>{const ge=X+R;if(ge<0||ge>=Z.length)return;const oe=Z.map(te=>({model:te.model,provider:te.provider})),[be]=oe.splice(X,1);oe.splice(ge,0,be),await F(E,oe)},z=async(E,Z,X)=>{var R;if(Z.length<=1){(R=o.onNotify)==null||R.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const ge=Z.filter((oe,be)=>be!==X).map(oe=>({model:oe.model,provider:oe.provider}));await F(E,ge)},H=async(E,Z)=>{var X;const R=v.trim()||w.trim();if(!R){(X=o.onNotify)==null||X.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const ge=Z.filter(be=>!(be.model.toLowerCase()===R.toLowerCase()&&be.provider.toLowerCase()===h.toLowerCase())).map(be=>({model:be.model,provider:be.provider})),oe={model:R,provider:h};if(x==="last")ge.push(oe);else{const be=Math.max(0,Math.min(ge.length,Number(x)||0));ge.splice(be,0,oe)}S(""),await F(E,ge)},P=async E=>{var Z;N(E);try{const X=await Zd(t,E);(Z=o.onNotify)==null||Z.call(o,{type:X.ok?"success":"error",text:X.message}),await $()}finally{N(null)}},Q=!!(n!=null&&n.online),O=n?.open_circuits||{},L=n?.open_provider_circuits||{},J=new Set(n?.manualTierGroups||[]),V=Object.keys(O).length+Object.keys(L).length,B=Object.entries(i?.absorbed_errors||{}),le=B.reduce((E,[,Z])=>E+Number(Z||0),0),ae=(i?.recent_events||[]).slice(0,15);return a("div",{className:"nm-lr-root"},a("style",{"data-local-router-style":"true"},$c),a("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},a("span",{className:"nm-pill","data-tone":Q?"ok":"err",style:{fontSize:"11px",fontWeight:600}},Q?"Online":"Offline"),a("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},Gd),Q&&a("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${n?.version||"2.0"}, PID ${n?.pid||"\u2014"}, uptime ${Pc(n?.uptime_sec)}`)),a("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},a("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:d!==null,onClick:()=>j("start",()=>Vd(t))},d==="start"?"Iniciando...":Q?"Reiniciar":"Iniciar Roteador"),Q&&a("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>j("stop",()=>Hd(t))},d==="stop"?"Parando...":"Parar"),a("button",{type:"button",className:"nm-btn",disabled:d!==null||!Q,onClick:()=>j("reset",()=>bi(t))},d==="reset"?"Limpando...":"Resetar Circuitos"),a("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>j("register",()=>xi(t))},d==="register"?"Registrando...":"Registrar Goose e Pi"),a("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>j("discover",()=>Jd(t,{maxModels:80}))},d==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),a("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>j("launchagent",()=>Xd(t))},d==="launchagent"?"Instalando...":"Auto-Start macOS"),a("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void $()},"Atualizar"))),a("div",{className:"nm-kpi-grid"},a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Taxa de sucesso"),a("div",{className:"nm-kpi-val nm-num"},`${(i?.success_rate_pct??100).toFixed(1)}%`),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${i?.ok_count??0}/${i?.window_size??0} HTTP 200, ${i?.failed_count??0} falhas`)),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),a("div",{className:"nm-kpi-val nm-num"},String(i?.hops_recovered??0)),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${le} erro(s) upstream absorvidos`)),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),a("div",{className:"nm-kpi-val nm-num"},i!=null&&i.p50_latency_ms?`${(i.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Circuitos abertos"),a("div",{className:"nm-kpi-val nm-num"},String(V)),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(O).length} modelo(s), ${Object.keys(L).length} provedor(es)`))),V>0&&a("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},a("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),a("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(L).map(([E,Z])=>a("span",{key:`prov-${E}`,className:"nm-pill nm-num","data-tone":"err",title:Z.reason},`Provedor ${E} (${Math.round(Z.remaining_sec)}s)`)),...Object.entries(O).map(([E,Z])=>a("span",{key:`mod-${E}`,className:"nm-pill nm-num","data-tone":"warn",title:Z.reason},`${Ye(E)} (${Math.round(Z.remaining_sec)}s)`)))),n?.discovery_report&&a("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(n.discovery_report.apis||[]).map(E=>a("span",{key:E.provider,className:"nm-pill nm-num","data-tone":(E.approvedCount||0)>0?"ok":E.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},tt(e,{platform:E.platform,groupId:E.provider,size:12,hostUI:o.hostUI}),`${E.platform}: ${E.approvedCount??0} aprov. / ${E.rawCount} cat.`))),a("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${n.discovery_report.autoApprovedCount??0} auto, ${n.discovery_report.vipApprovedCount??0} VIP (${Fr(n.discovery_report.updatedAt)})`)),a("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),a("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},Ic.map(E=>{var Z;const X=((Z=n?.tierFallbackGroups)==null?void 0:Z[E.groupKey])||[],R=c[E.alias],ge=p===E.alias,oe=f===E.groupKey,be=J.has(E.groupKey),te=y===E.groupKey;return a("div",{key:E.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${oe?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},E.alias),a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},E.label),E.badge&&a("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},E.badge),be&&a("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),a("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},X.length===0?a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):X.slice(0,8).map((re,pe)=>{const Ee=!!O[re.model.toLowerCase()],Se=!!L[re.provider.toLowerCase()],Xe=Ee||Se?"warn":pe===0?"ok":void 0,Je=Ye(re.model);return a("span",{key:`${E.alias}-${re.provider}-${re.model}-${pe}`,className:"nm-pill nm-lr-pill-model","data-tone":Xe,style:{fontSize:"10.5px",padding:oe?"2px 6px":void 0},title:`${re.model} (${re.provider})${Ee?" \u2014 circuito modelo aberto":Se?" \u2014 circuito provedor aberto":""}`},tt(e,{model:re.model,groupId:re.provider,size:12,hostUI:o.hostUI}),a("span",{className:"nm-lr-pill-text"},`#${pe+1} ${Je}`),a("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${Pr(re.provider)})`),oe&&a("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},a("button",{type:"button",disabled:te||pe===0,onClick:()=>void G(E.groupKey,X,pe,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:pe===0?"default":"pointer",opacity:pe===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),a("button",{type:"button",disabled:te||pe===X.length-1,onClick:()=>void G(E.groupKey,X,pe,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:pe===X.length-1?"default":"pointer",opacity:pe===X.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),a("button",{type:"button",disabled:te,onClick:()=>void z(E.groupKey,X,pe),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),a("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},R&&a("span",{className:"nm-pill nm-num","data-tone":R.ok?"ok":"err",style:{fontSize:"10.5px"}},R.ok?`${Ye(R.actualModel||"OK")} (hop ${R.hop}, ${R.latencyMs}ms)`:`HTTP ${R.status||"erro"}`),be&&a("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:te,onClick:()=>void P(E.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),a("button",{type:"button",className:"nm-btn","data-variant":oe?"primary":void 0,onClick:()=>b(oe?null:E.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},oe?"Concluir":"Editar"),a("button",{type:"button",className:"nm-btn",disabled:!Q||ge,onClick:()=>void T(E.alias),style:{fontSize:"11px",padding:"4px 10px"}},ge?"Testando...":"Testar"))),oe&&a("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},a("select",{className:"nm-select",value:h,onChange:re=>g(String(re.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},Sl.map(re=>a("option",{key:re.id,value:re.id},re.label))),a("select",{className:"nm-select",value:w,onChange:re=>_(String(re.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},C.map(re=>a("option",{key:re,value:re},re))),a("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:v,onChange:re=>S(String(re.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),a("select",{className:"nm-select",value:x,onChange:re=>k(String(re.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,X.length)},(re,pe)=>({v:String(pe+1),label:`#${pe+2}`})),{v:"last",label:"\xDAltimo"}].map(re=>a("option",{key:re.v,value:re.v},re.label))),a("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:te,onClick:()=>void H(E.groupKey,X),style:{fontSize:"11px",padding:"5px 12px"}},te?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),a("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),B.length>0&&a("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${B.slice(0,3).map(([E,Z])=>`${E} (${Z}\xD7)`).join(", ")}`)),ae.length===0?a("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):a(e.Fragment,null,a("div",{className:"nm-lr-table-wrap"},a("table",{className:"nm-lr-table"},a("colgroup",null,a("col",{style:{width:"11%"}}),a("col",{style:{width:"17%"}}),a("col",{style:{width:"30%"}}),a("col",{style:{width:"14%"}}),a("col",{style:{width:"10%"}}),a("col",{style:{width:"8%"}}),a("col",{style:{width:"10%"}})),a("thead",null,a("tr",null,a("th",null,"Hora"),a("th",null,"Tier"),a("th",null,"Modelo real"),a("th",null,"Provedor"),a("th",null,"Hop"),a("th",null,"Estado"),a("th",{className:"nm-lr-num"},"Lat\xEAncia"))),a("tbody",null,ae.map((E,Z)=>a("tr",{key:`${E.ts}-${Z}`},a("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},Fr(E.ts)),a("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:E.requested_model},E.requested_model),a("td",{title:E.actual_model||"\u2014"},a("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},E.actual_model&&tt(e,{model:E.actual_model,groupId:E.provider||void 0,size:13,hostUI:o.hostUI}),a("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},E.actual_model?Ye(E.actual_model):"\u2014"))),a("td",{style:{color:"var(--nm-muted)"}},Pr(E.provider)),a("td",null,a("span",{className:"nm-pill nm-num","data-tone":E.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},E.sticky_attempt&&E.sticky_attempt>0?`sticky #${E.sticky_attempt}`:`hop ${E.hop}`)),a("td",null,a("span",{className:"nm-pill nm-num","data-tone":E.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(E.status))),a("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${E.latency_ms}ms`)))))),a("div",{className:"nm-lr-cards"},ae.map((E,Z)=>a("div",{key:`card-${E.ts}-${Z}`,className:"nm-lr-card"},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},E.actual_model&&tt(e,{model:E.actual_model,groupId:E.provider||void 0,size:14,hostUI:o.hostUI}),a("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:E.actual_model||E.requested_model},E.actual_model?Ye(E.actual_model):E.requested_model)),a("span",{className:"nm-pill nm-num","data-tone":E.status===200?"ok":"err",style:{fontSize:"10px"}},String(E.status))),a("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},a("span",{className:"nm-mono"},E.requested_model),a("span",{className:"nm-num"},`${Pr(E.provider)} / hop ${E.hop} / ${E.latency_ms}ms / ${Fr(E.ts)}`))))))))}}const Nl="https://nexusmind.digital/api/v1",Ml="nexusmind_channel_monitor_v2_cache:",Al=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Ra(t,e){const a=new URLSearchParams;if(t!=null&&t.range&&a.set("range",t.range),t!=null&&t.platforms&&t.platforms.length>0){const n=t.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&a.set("platform",n.join(","))}if(t!=null&&t.models&&t.models.length>0){const n=t.models.map(r=>r.trim()).filter(Boolean);n.length>0&&a.set("model",n.join(","))}if(t!=null&&t.group_ids&&t.group_ids.length>0){const n=t.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&a.set("group_id",n.join(","))}e&&a.set("group_by",e);const o=a.toString();return o?`?${o}`:""}function Fc(t){var e,a;try{const o=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,t);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function Ec(t,e,a){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,t,JSON.stringify({data:e,fetched_at:a}))}catch{}}function Dc(t){if(!t||!t.trim())return{ok:!1,error:"Resposta vazia do gateway"};let e;try{e=JSON.parse(t)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(e&&typeof e=="object"&&"code"in e){if(e.code!==0){const a=e.message||e.reason||`Erro API (code=${e.code})`;return{ok:!1,error:String(a)}}return{ok:!0,data:e.data}}return{ok:!0,data:e}}async function _o(t,e,a,o,n,r){var i;const l=(r!=null&&r.now?r.now():new Date).toISOString(),d=`${(r?.baseUrl||Nl).replace(/\/+$/,"")}/channel-monitor-v2/${a}${o}`,s=r?.useCache!==!1,c=`${Ml}${a}${o}`,m=(f,b)=>{if(s){const h=Fc(c);if(h&&h.data!==null&&h.data!==void 0)return{status:"stale",data:h.data,fetched_at:h.fetched_at,http_status:b,error:f,source:"cache"}}return{status:"error",data:null,fetched_at:l,http_status:b,error:f,source:"none"}},p=String(e||"").trim();if(!p)return m("Token de autentica\xE7\xE3o ausente");const u=t?.host;if(!u||typeof u.request!="function")return m("ctx.host.request indispon\xEDvel neste runtime");try{const f=await u.request({url:d,method:"GET",headers:{Authorization:`Bearer ${p}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),b=Number(f?.status||0),h=typeof f?.body=="string"?f.body:"";if(b<200||b>=300){let _=`HTTP ${b||"ERR"}`;try{const v=h?JSON.parse(h):null,S=v?.message||((i=v?.error)==null?void 0:i.message)||v?.reason;S&&(_=`HTTP ${b}: ${String(S)}`)}catch{}return m(_,b||void 0)}const g=Dc(h);if(!g.ok)return m(g.error,b);const w=g.data;return w==null||n(w)?{status:"empty",data:w??null,fetched_at:l,http_status:b,source:"channel-monitor-v2"}:(s&&Ec(c,w,l),{status:"live",data:w,fetched_at:l,http_status:b,source:"channel-monitor-v2"})}catch(f){const b=f!=null&&f.message?String(f.message):String(f||"Falha de rede");return m(b)}}function Oc(t){var e,a,o,n,r,i;if(!t||typeof t!="object")return!0;const l=Array.isArray(t.trend)&&t.trend.length>0,d=t.metrics,s=typeof d?.success_rate=="number"&&(d.success_rate>0||typeof d.error_rate=="number"&&d.error_rate>0),c=((e=d?.ttft)==null?void 0:e.p50_ms)!==null&&((a=d?.ttft)==null?void 0:a.p50_ms)!==void 0||((o=d?.duration)==null?void 0:o.p50_ms)!==null&&((n=d?.duration)==null?void 0:n.p50_ms)!==void 0,m=((r=t.health)==null?void 0:r.score)!==null&&((i=t.health)==null?void 0:i.score)!==void 0;return!l&&!s&&!c&&!m}async function Tl(t,e,a,o){const n=Ra(a);return _o(t,e,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function zl(t,e,a,o){const n=Ra(a);return _o(t,e,"snapshot",n,Oc,o)}async function Er(t,e,a,o){const n=Ra(a);return _o(t,e,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function $l(t,e,a,o="platform_model",n){const r=Ra(a,o);return _o(t,e,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function Il(t,e,a,o){const n=Ra(a);return _o(t,e,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Dr(t,e,a,o="platform_model",n){if(Bo(e)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,l,d,s]=await Promise.all([Tl(t,e,a,n),zl(t,e,a,n),Er(t,e,a,n),$l(t,e,a,o,n),Il(t,e,a,n)]);return{dimensions:r,snapshot:i,models:l,matrix:d,errors:s}}function da(t){if(typeof t!="number"||!Number.isFinite(t))return null;const e=t<=1&&t>=0?t*100:t;return Math.max(0,Math.min(100,e))}function Or(t){const e=da(t);return e===null?"\u2014":`${e.toFixed(1)}%`}function Lr(t){const e=da(t);return e===null?"\u2014":`${e.toFixed(2)}%`}function At(t){return typeof t!="number"||!Number.isFinite(t)?"\u2014":t>=1e3?`${(t/1e3).toFixed(2)}s`:`${Math.round(t)}ms`}function un(t,e=Date.now()){if(!t)return"\u2014";const a=Date.parse(t);if(!Number.isFinite(a))return"\u2014";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function Pl(t,e){var a,o,n,r,i,l;const d=e||{},s=new Map;for(const[p,u]of Object.entries(d))u&&u.model&&(s.set(p.toLowerCase(),u),s.set(u.model.toLowerCase(),u));const c=new Set,m=[];for(const p of t||[]){if(!(p!=null&&p.model))continue;const u=d[p.model]||s.get(p.model.toLowerCase())||null;u!=null&&u.model&&c.add(u.model.toLowerCase());const f=p.metrics,b=typeof f?.success_rate=="number"&&(f.success_rate>0||typeof f.error_rate=="number"&&f.error_rate>0||f.request_count>0);m.push({key:`${p.platform||"unknown"}::${p.model}`,platform:p.platform||"\u2014",model:p.model,availabilityPct:b?da(f.success_rate):null,errorRatePct:b?da(f.error_rate):null,ttftP50Ms:typeof((a=f?.ttft)==null?void 0:a.p50_ms)=="number"?f.ttft.p50_ms:null,ttftP95Ms:typeof((o=f?.ttft)==null?void 0:o.p95_ms)=="number"?f.ttft.p95_ms:null,durationP50Ms:typeof((n=f?.duration)==null?void 0:n.p50_ms)=="number"?f.duration.p50_ms:null,durationP95Ms:typeof((r=f?.duration)==null?void 0:r.p95_ms)=="number"?f.duration.p95_ms:null,healthBand:((i=p.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((l=p.health)==null?void 0:l.score)=="number"?p.health.score:null,hasGatewayData:!0,bench:u})}for(const p of Object.values(d))p!=null&&p.model&&(c.has(p.model.toLowerCase())||m.push({key:`bench::${p.model}`,platform:p.group?p.group.replace(/^nexusmind_/,""):"local",model:p.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:p}));return m}function Fl(t){const e=t.platform||"unknown";return t.group_name?`${e} \xB7 ${t.group_name}`:t.group_id?`${e} #${t.group_id}`:e}function El(t){const e=new Set,a=new Set,o={};for(const n of t?.items||[]){const r=Fl(n),i=n.model||"(todos)";e.add(r),a.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(e).sort((n,r)=>n.localeCompare(r)),models:Array.from(a).sort((n,r)=>n.localeCompare(r)),cells:o}}const Bt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function Ba(t){const e=String(t||"").toLowerCase();return e==="healthy"||e==="ok"?"ok":e==="warning"||e==="degraded"?"warn":e==="critical"||e==="error"?"error":"neutral"}function qr(t){const e=String(t||"").toLowerCase();return e==="healthy"||e==="ok"?"Saud\xE1vel":e==="warning"||e==="degraded"?"Alerta":e==="critical"||e==="error"?"Cr\xEDtico":"Sem amostra"}function Lc(t){return t==="live"?"ok":t==="stale"?"warn":t==="error"?"error":"neutral"}function qc(t){return t==="live"?"Ao vivo":t==="stale"?"Desatualizado":t==="error"?"Erro":"Sem dados"}function So(t){return t==="ok"?Bt.ok:t==="warn"?Bt.warn:t==="error"?Bt.error:"var(--text-secondary)"}const Co={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},Ca={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function Uc(t){if(!t)return{status:"empty",fetched_at:null};const e=[t.models,t.snapshot,t.matrix,t.errors],a=e.find(r=>r.status==="live");if(a)return{status:"live",fetched_at:a.fetched_at,http_status:a.http_status};const o=e.find(r=>r.status==="stale");if(o)return{status:"stale",fetched_at:o.fetched_at,error:o.error,http_status:o.http_status};const n=e.find(r=>r.status==="error");return n?{status:"error",fetched_at:n.fetched_at,error:n.error,http_status:n.http_status}:{status:"empty",fetched_at:t.models.fetched_at||t.snapshot.fetched_at}}function Dl(t){const e=t.react,a=e.createElement;function o(s){const c=So(s.tone);return a("span",{title:s.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${s.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",...Ca}},a("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),s.label)}function n(s){const{aggStatus:c}=s,m=Lc(c.status);return a("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...Co,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),a(o,{tone:m,label:qc(c.status),title:c.error||"Fonte: /api/v1/channel-monitor-v2"}),a("span",{"data-quality-summary-meta":"true",title:"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",...Ca}},`${s.measuredCount} ${s.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${s.lastMeasuredIso?un(s.lastMeasuredIso):"nunca"}, ${s.approvedCount} aprovados e ${s.rejectedCount} reprovados`)),a("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},a("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},Al.map(p=>{const u=s.range===p.value;return a("button",{key:p.value,type:"button","data-range":p.value,"data-active":u?"true":"false",onClick:()=>s.onChangeRange(p.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)"}},p.label)})),s.platforms.length>0&&a("select",{"aria-label":"Filtrar plataforma",value:s.platform,onChange:p=>s.onChangePlatform(String(p.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},a("option",{value:"all"},"Todas plataformas"),s.platforms.map(p=>a("option",{key:p.value,value:p.value},p.label||p.value))),a("button",{type:"button","data-quality-measure-now":"true",disabled:s.measuring||s.loading,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring||s.loading?"not-allowed":"pointer",opacity:s.measuring||s.loading?.65:1,whiteSpace:"nowrap"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora"),a("button",{type:"button",disabled:s.loading||s.measuring,onClick:s.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:s.loading||s.measuring?"not-allowed":"pointer"}},s.loading?"Atualizando...":"Atualizar"))),c.error&&a("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Bt.warn:Bt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Bt.warn:Bt.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${un(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(s){var c,m,p,u,f,b,h,g,w;const _=(c=s.snapshot)==null?void 0:c.data,v=_?.metrics,S=_?.health,x=!!v&&typeof v?.success_rate=="number"&&(v.success_rate>0||typeof v.error_rate=="number"&&v.error_rate>0||v.request_count>0),k=[{label:"Disponibilidade",value:x?Or(v?.success_rate):"\u2014",sub:x?`Erro: ${Lr(v?.error_rate)}`:"Sem amostras no per\xEDodo",tone:Ba(S?.error_rate)},{label:"TTFT p50 / p95",value:v?`${At((m=v.ttft)==null?void 0:m.p50_ms)} / ${At((p=v.ttft)==null?void 0:p.p95_ms)}`:"\u2014",sub:((u=v?.ttft)==null?void 0:u.avg_ms)!==null&&((f=v?.ttft)==null?void 0:f.avg_ms)!==void 0?`M\xE9dia: ${At(v.ttft.avg_ms)}`:"Primeiro token",tone:Ba(S?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:v?`${At((b=v.duration)==null?void 0:b.p50_ms)} / ${At((h=v.duration)==null?void 0:h.p95_ms)}`:"\u2014",sub:((g=v?.duration)==null?void 0:g.avg_ms)!==null&&((w=v?.duration)==null?void 0:w.avg_ms)!==void 0?`M\xE9dia: ${At(v.duration.avg_ms)}`:"Resposta completa"},{label:"Sa\xFAde geral",value:typeof S?.score=="number"?`${Math.round(S.score)}/100`:qr(S?.overall),sub:_!=null&&_.coverage&&typeof _.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${_.coverage.aggregation_lag_seconds}s`:"Monitor de canais",tone:Ba(S?.overall)}];return a("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},k.map(y=>a("div",{key:y.label,className:"ui-card",style:{...Co,borderLeft:y.tone&&y.tone!=="neutral"?`3px solid ${So(y.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},a("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},y.tone&&y.tone!=="neutral"?a("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:So(y.tone),flexShrink:0}}):null,y.label),a("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",...Ca}},y.value),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)",...Ca}},y.sub))))}function i(s){return a("div",{"data-quality-models-table":"true",className:"ui-card",style:{...Co,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${s.rows.length})`),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),s.rows.length===0?a("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},a("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),a("button",{type:"button","data-quality-empty-measure":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora")):a("div",{style:{overflowX:"auto"}},a("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",...Ca}},a("thead",null,a("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>a("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),a("tbody",null,s.rows.map(c=>{const m=Ba(c.healthBand),p=c.bench,u=p?p.toolCallOk&&p.online?"ok":p.online?"warn":"error":"neutral",f=p?p.toolCallOk?`OK (${p.qualityScore}/100)`:`Falha (${p.qualityScore}/100)`:"Sem bench",b=typeof p?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(p.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,h=b===null?"neutral":b>=80?"ok":b>=50?"warn":"error";return a("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},a("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),a("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),a("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},a("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},b!==null&&a("div",{style:{width:`${Math.max(4,b)}%`,height:"100%",borderRadius:"999px",backgroundColor:So(h)}})),a("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},b!==null?`${b}`:"\u2014"))),a("td",{style:{padding:"8px",whiteSpace:"nowrap"}},a("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},a("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&a(o,{tone:m,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:qr(c.healthBand)}))),a("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${At(c.ttftP50Ms)} / ${At(c.ttftP95Ms)}`),a("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},`${At(c.durationP50Ms)} / ${At(c.durationP95Ms)}`),a("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Bt.error:c.errorRatePct!==null&&c.errorRatePct>0?Bt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),a("td",{style:{padding:"8px",whiteSpace:"nowrap"}},a(o,{tone:u,label:f,title:p?`${p.errorMsg||"Tool-calling verificado"} (${un(p.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function l(s){var c;const m=El((c=s.matrixState)==null?void 0:c.data);return a("div",{"data-quality-matrix":"true",className:"ui-card",style:{...Co,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),a("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(p=>{const u=s.groupBy===p.id;return a("button",{key:p.id,type:"button",onClick:()=>s.onChangeGroupBy(p.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:u?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:u?"var(--affordance-selected)":"transparent",color:u?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},p.label)}))),m.channels.length===0||m.models.length===0?a("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):a("div",{style:{overflowX:"auto"}},a("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",...Ca}},a("thead",null,a("tr",null,a("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),m.models.map(p=>a("th",{key:p,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},p)))),a("tbody",null,m.channels.map(p=>a("tr",{key:p},a("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},p),m.models.map(u=>{var f,b,h,g,w,_,v,S;const x=(f=m.cells[p])==null?void 0:f[u];if(!x)return a("td",{key:`${p}::${u}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const k=Ba((b=x.health)==null?void 0:b.overall),y=k==="neutral"?"var(--border-primary)":So(k);return a("td",{key:`${p}::${u}`,title:`${p} / ${u} \u2014 Sa\xFAde: ${qr((h=x.health)==null?void 0:h.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${y}`,whiteSpace:"nowrap"}},a("div",{style:{fontWeight:600,color:"var(--text-primary)"}},Or((g=x.metrics)==null?void 0:g.success_rate)),a("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${At(((_=(w=x.metrics)==null?void 0:w.ttft)==null?void 0:_.p50_ms)??((S=(v=x.metrics)==null?void 0:v.duration)==null?void 0:S.p50_ms))}`))})))))))}function d(s){var c,m;const p=((m=(c=s.errorsState)==null?void 0:c.data)==null?void 0:m.items)||[];return a("div",{"data-quality-errors":"true",className:"ui-card",style:{...Co,display:"flex",flexDirection:"column",gap:"8px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${p.length})`),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),p.length===0?a("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):a("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},p.map(u=>a("div",{key:u.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:u.ignored?.65:1,...Ca}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},u.category),u.ignored&&a(o,{tone:"neutral",label:"Ignorado no score"}),u.details&&u.details.length>0&&a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},u.details.slice(0,2).map(f=>[f.platform,f.model,f.status_code?`HTTP ${f.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),a("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},u.count>0&&a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${u.count}\xD7`),a("span",{style:{fontSize:"12px",fontWeight:600,color:u.ignored?"var(--text-secondary)":Bt.error}},Lr(u.rate)))))))}return function(s){const[c,m]=e.useState("24h"),[p,u]=e.useState("all"),[f,b]=e.useState("platform_model"),[h,g]=e.useState(!1),[w,_]=e.useState(!1),[v,S]=e.useState(null),[x,k]=e.useState(()=>s.initialBundle??null),y=e.useCallback(async()=>{if(!(s.initialBundle&&!s.token&&!s.loadToken)){g(!0);try{let T=String(s.token||"").trim();!T&&typeof s.loadToken=="function"&&(T=String(await s.loadToken()||"").trim());const F={range:c,...p!=="all"?{platforms:[p]}:{}},G=await Dr(t,T,F,f);k(G)}finally{g(!1)}}},[c,p,f,s.token]),N=e.useCallback(async()=>{if(!w){_(!0),S("Medindo...");try{typeof s.onMeasureNow=="function"&&await s.onMeasureNow(T=>S(T)),await y()}finally{_(!1),S(null)}}},[w,s.onMeasureNow,y]);e.useEffect(()=>{s.initialBundle||y()},[y,s.initialBundle]);const M=e.useMemo(()=>{var T,F,G,z;const H=((F=(T=x?.dimensions)==null?void 0:T.data)==null?void 0:F.platforms)||[];return H.length>0?H.map(P=>({value:P.value,label:P.label||P.value})):Array.from(new Set((((z=(G=x?.models)==null?void 0:G.data)==null?void 0:z.items)||[]).map(P=>P.platform).filter(Boolean))).map(P=>({value:P,label:P}))},[x]),C=e.useMemo(()=>{var T,F;return Pl((F=(T=x?.models)==null?void 0:T.data)==null?void 0:F.items,s.qualityBench)},[x,s.qualityBench]),$=e.useMemo(()=>Uc(x),[x]),j=e.useMemo(()=>{let T=0,F=0,G=0,z=$.fetched_at||null;if(z){const H=Date.parse(z);Number.isFinite(H)&&(G=H)}for(const H of C){const P=H.bench;if(P!=null&&P.testedAt){const Q=Date.parse(P.testedAt);Number.isFinite(Q)&&Q>G&&(G=Q,z=P.testedAt)}if(P)P.online&&P.toolCallOk?T+=1:F+=1;else{const Q=Ba(H.healthBand);Q==="ok"?T+=1:Q==="error"&&(F+=1)}}return{measuredCount:C.length,approvedCount:T,rejectedCount:F,lastMeasuredIso:z}},[C,$.fetched_at]);return a("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},a(n,{range:c,onChangeRange:m,platform:p,platforms:M,onChangePlatform:u,loading:h,measuring:w,measureProgress:v,onMeasureNow:()=>void N(),onRefresh:()=>void y(),aggStatus:$,measuredCount:j.measuredCount,approvedCount:j.approvedCount,rejectedCount:j.rejectedCount,lastMeasuredIso:j.lastMeasuredIso}),a(r,{snapshot:x?.snapshot??null}),a(i,{rows:C,modelsState:x?.models??null,measuring:w,measureProgress:v,onMeasureNow:()=>void N()}),a(l,{matrixState:x?.matrix??null,groupBy:f,onChangeGroupBy:b}),a(d,{errorsState:x?.errors??null}))}}const cn=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function Ol(t,e){var a;const o=t.createElement,n=(a=e.hostUI)==null?void 0:a.Tabs,r=Number(e.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,l=cn.map(s=>({value:s.id,label:s.id==="autopilot"&&i>0?`${s.label} (${i})`:s.label})),d={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:d},o(n,{value:e.active,items:l,label:"Subse\xE7\xF5es de Roteamento",onValueChange:e.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:d},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},l.map(s=>{const c=e.active===s.value;return o("button",{key:s.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>e.onChange(s.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},s.label)})))}function Ll(t){const e=t.react,a=e.createElement;return function(o){const[n,r]=e.useState(o.initialSubsection??"ranking"),i=cn.find(d=>d.id===n)??cn[0],l=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return a("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},Ol(e,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),a("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),a("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),l)}}const ql="overview_snapshot_v1";function Rc(t){const e=ss(t,ql);return e!=null&&e.data?{snapshot:e.data,fetched_at:e.fetched_at}:null}function Ur(t,e){Yn(t,ql,e,e.generatedAt,"overview:snapshot")}const Bc=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],jc=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function Be(t){if(typeof t=="number"&&Number.isFinite(t))return t;if(typeof t=="string"&&t.trim()!==""){const e=Number(t);if(Number.isFinite(e))return e}return null}function Na(t){const e=Be(t);if(e===null)return"\u2014";const a=Math.abs(e),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a);return e<0?`-US$ ${o}`:`US$ ${o}`}function Vt(t){const e=Be(t);return e===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(e))}function pn(t){const e=Be(t);if(e===null)return"\u2014";const a=Math.abs(e),o=e<0?"-":"";return a>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(a/1e9)}B`:a>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(a/1e6)}M`:a>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(a/1e3)}k`:Vt(e)}function mn(t){const e=Be(t);return e===null||e<0?"\u2014":e>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)} s`:`${Math.round(e)} ms`}function No(t,e=1){const a=Be(t);return a===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(a)}%`}function Rr(t){const e=t.getUTCDate(),a=Bc[t.getUTCMonth()]??"";return`${e} de ${a}`}function Kc(t){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(t||"").trim());if(!e)return String(t||"");const a=Number(e[3]),o=Number(e[2])-1,n=jc[o]??e[2];return`${a} ${n}`}function Ul(t){const e=new Date(t),a=e.getUTCFullYear(),o=String(e.getUTCMonth()+1).padStart(2,"0"),n=String(e.getUTCDate()).padStart(2,"0");return`${a}-${o}-${n}`}function Gc(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})/.exec(t);if(!a)return t;const o=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3]));return Ul(o+e*864e5)}function Ma(t,e){const a=e?.http_status??null,o=String(e?.message||"").trim();return xa(a,o)||o===xt?xt:a===403?`N\xE3o foi poss\xEDvel carregar ${t}: sem permiss\xE3o (HTTP 403).`:typeof a=="number"&&a>0?`N\xE3o foi poss\xEDvel carregar ${t}: HTTP ${a}.`:o?`N\xE3o foi poss\xEDvel carregar ${t}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${t}.`}function Br(t,e){if(!Array.isArray(t)||t.length===0)return[];const a=new Map;for(const o of t){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>e)continue;const r=Math.max(0,Be(o.actual_cost)??Be(o.cost)??0),i=Math.max(0,Be(o.total_tokens)??(Be(o.input_tokens)??0)+(Be(o.output_tokens)??0)),l=Math.max(0,Be(o.requests)??0),d=a.get(n);d?(d.cost+=r,d.tokens+=i,d.requests+=l):a.set(n,{date:n,labelShort:Kc(n),cost:r,tokens:i,requests:l,isPartialToday:n===e})}return Array.from(a.values()).sort((o,n)=>o.date.localeCompare(n.date))}function jr(t,e,a=7){const o=t.filter(p=>!p.isPartialToday&&p.date<e).sort((p,u)=>p.date.localeCompare(u.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,a)),r=n.length,i=n.reduce((p,u)=>p+u.cost,0),l=n.reduce((p,u)=>p+u.tokens,0),d=n.reduce((p,u)=>p+u.requests,0),s=i/r,c=l/r,m=d/r;return{avgDailyCost:s,avgDailyTokens:c,avgDailyRequests:m,completeDaysUsed:r,hasHistory:s>0}}function Kr(t,e,a=Date.now()){if(t===null||!Number.isFinite(t))return{days:null,avgDailyCost:e,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(e===null||!Number.isFinite(e)||e<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,t)/e,n=Math.floor(o),r=Na(e);if(n<=0)return{days:0,avgDailyCost:e,estimatedDateLabel:Rr(new Date(a)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(a+n*864e5),l=Rr(i),d=n===1?"dia":"dias";return{days:n,avgDailyCost:e,estimatedDateLabel:l,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${Vt(n)} ${d} \u2014 at\xE9 ${l}.`,hasHistory:!0}}const Wc=2*60*60*1e3,Vc=24*60*60*1e3;function Aa(t,e,a=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<Wc)return{pct:null,label:"",tone:"neutral"};if(t===null||e===null||!Number.isFinite(t)||!Number.isFinite(e)||e<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/Vc),l=e*i;if(l<=0)return{pct:null,label:"",tone:"neutral"};const d=(t-l)/l*100,s=Math.round(d),c=`${s>0?"+":s<0?"\u2212":""}${Math.abs(s)}% contra o mesmo hor\xE1rio`;let m="neutral";return a?m=s<=0?"ok":"warn":m=s>=0?"ok":"warn",{pct:d,label:c,tone:m}}function Gr(t){var e,a,o;const n=new Map,r=(u,f)=>{const b=String(f||u).trim()||u,h=b.toLowerCase();let g=n.get(h);return g||(g={id:u,name:b,costUsd:0,requests:0,tokens:0},n.set(h,g)),g};if(Array.isArray(t.snapshotGroups)&&t.snapshotGroups.length>0)for(const u of t.snapshotGroups){const f=String(u.group_name||(u.group_id?`Grupo #${u.group_id}`:"Sem grupo")).trim(),b=r(String(u.group_id??f),f);b.costUsd+=Math.max(0,Be(u.actual_cost)??Be(u.cost)??0),b.requests+=Math.max(0,Be(u.requests)??0),b.tokens+=Math.max(0,Be(u.total_tokens)??0)}else if(Array.isArray(t.apiKeys)&&t.apiKeys.length>0&&(e=t.apiKeysUsage)!=null&&e.stats)for(const u of t.apiKeys){const f=String(((a=u.group)==null?void 0:a.name)||(u.group_id?`Grupo #${u.group_id}`:u.name||`Chave #${u.id}`)),b=r(String(u.group_id??u.id),f),h=t.apiKeysUsage.stats[String(u.id)];h&&(b.costUsd+=Math.max(0,Be(h.total_actual_cost)??0))}if(Array.isArray(t.catalogGroups))for(const u of t.catalogGroups){const f=String(u?.name||"").trim();f&&r(String(u.id??u.provider_id??f),f)}if(Array.isArray(t.apiKeys))for(const u of t.apiKeys)(o=u.group)!=null&&o.name&&r(String(u.group_id??u.group.id??u.group.name),u.group.name);if(Array.isArray(t.availableChannels))for(const u of t.availableChannels){const f=String(u.name||u.platform||"").trim();f&&r(String(u.id??f),f)}const i=Array.from(n.values()).sort((u,f)=>f.costUsd!==u.costUsd?f.costUsd-u.costUsd:u.name.localeCompare(f.name)),l=i.reduce((u,f)=>u+f.costUsd,0),d=i.map(u=>{const f=u.costUsd<=0&&u.requests<=0,b=l>0?u.costUsd/l*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:b,unused:f,subtitle:f?"sem uso":u.requests>0?`${Vt(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),s=new Map;if(Array.isArray(t.snapshotModels))for(const u of t.snapshotModels){const f=String(u.model||"").trim();if(!f)continue;const b=f.toLowerCase();let h=s.get(b);h||(h={id:f,name:f,costUsd:0,requests:0,tokens:0},s.set(b,h)),h.costUsd+=Math.max(0,Be(u.actual_cost)??Be(u.cost)??0),h.requests+=Math.max(0,Be(u.requests)??0),h.tokens+=Math.max(0,Be(u.total_tokens)??0)}const c=Array.from(s.values()).sort((u,f)=>f.costUsd!==u.costUsd?f.costUsd-u.costUsd:u.name.localeCompare(f.name)),m=c.reduce((u,f)=>u+f.costUsd,0),p=c.map(u=>{const f=u.costUsd<=0&&u.requests<=0,b=m>0?u.costUsd/m*100:0;return{id:u.id,name:u.name,costUsd:u.costUsd,requests:u.requests,tokens:u.tokens,sharePct:b,unused:f,subtitle:f?"sem uso":u.requests>0?`${Vt(u.requests)} ${u.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:d,models:p,totalGroupCostUsd:l,totalModelCostUsd:m}}function Hc(t,e){const a=String(t||"").toLowerCase();return a==="critical"||a==="error"?"err":a==="warning"||a==="degraded"?"warn":a==="healthy"||a==="ok"?"ok":typeof e=="number"?e<95?"err":e<99?"warn":"ok":"ok"}function Rl(t){return t==="err"?"Cr\xEDtico":t==="warn"?"Inst\xE1vel":"Est\xE1vel"}function Jc(t,e,a,o){const n=t.toLowerCase();if(Array.isArray(e)&&e.length>0){for(const i of e){if(i.ignored)continue;const l=(i.details||[]).find(d=>d.platform&&d.platform.toLowerCase()===n);if(l){const d=l.status_code?`HTTP ${l.status_code}`:"",s=i.category||"erro upstream";return d?`${s} (${d})`:s}}const r=e.find(i=>!i.ignored);if(r&&a!==null&&a>0)return`${r.category} (${No(da(r.rate),1)})`}return a!==null&&a>=1?`Taxa de erro elevada (${No(a,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${mn(o)})`:null}function Bl(t){var e,a,o,n,r,i,l,d,s,c,m,p,u,f,b,h,g,w;if(!t)return[];const _=((a=(e=t.errors)==null?void 0:e.data)==null?void 0:a.items)||[],v=((n=(o=t.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],S=((i=(r=t.models)==null?void 0:r.data)==null?void 0:i.items)||[],x=new Map,k={ok:0,warn:1,err:2},y=(N,M,C,$,j,T,F,G)=>{const z=M.toLowerCase(),H=Math.max(1,$||1),P=da(j),Q=da(T),O=Hc(G,P);let L=x.get(z);L||(L={id:N,name:M,platform:C,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:O},x.set(z,L)),L.weightSum+=H,P!==null&&(L.successWeighted+=P*H),Q!==null&&(L.errorWeighted+=Q*H),typeof F=="number"&&Number.isFinite(F)&&L.ttftValues.push(F),k[O]>k[L.worstTone]&&(L.worstTone=O)};if(v.length>0)for(const N of v){const M=N.group_name||N.platform||"Grupo";y(String(N.group_id??N.platform??M),M,N.platform||M,((l=N.metrics)==null?void 0:l.request_count)||0,(d=N.metrics)==null?void 0:d.success_rate,(s=N.metrics)==null?void 0:s.error_rate,(m=(c=N.metrics)==null?void 0:c.ttft)==null?void 0:m.p50_ms,(p=N.health)==null?void 0:p.overall)}else if(S.length>0)for(const N of S){const M=N.platform||"Gateway";y(M,M,M,((u=N.metrics)==null?void 0:u.request_count)||0,(f=N.metrics)==null?void 0:f.success_rate,(b=N.metrics)==null?void 0:b.error_rate,(g=(h=N.metrics)==null?void 0:h.ttft)==null?void 0:g.p50_ms,(w=N.health)==null?void 0:w.overall)}return Array.from(x.values()).map(N=>{const M=N.weightSum>0?N.successWeighted/N.weightSum:null,C=N.weightSum>0?N.errorWeighted/N.weightSum:null,$=N.ttftValues.length>0?N.ttftValues.reduce((T,F)=>T+F,0)/N.ttftValues.length:null,j=N.worstTone!=="ok"?Jc(N.platform,_,C,$):null;return{id:N.id,name:N.name,tone:N.worstTone,statusLabel:Rl(N.worstTone),availabilityPct:M,ttftP50Ms:$,errorRatePct:C,cause:j}}).sort((N,M)=>k[M.tone]!==k[N.tone]?k[M.tone]-k[N.tone]:N.name.localeCompare(M.name))}function Wr(t){if(!t||typeof t!="object")return t;const e=t.host;return!e||typeof e.request!="function"?t:{...t,host:{...e,request:a=>e.request(a)}}}function gt(t,e){const a=e instanceof Error?e.message:String(e||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:t,error:{http_status:null,message:a}}}function Vr(t,e){return{status:t.status,data:t.data?e(t.data):null,fetched_at:t.fetched_at,source:t.source,route:t.route,error:t.error}}function Xc(t){return t.map(e=>{const a=e.availabilityPct,o=a===null?"ok":a<95?"err":a<99?"warn":"ok",n=a!==null?Math.max(0,Math.round((100-a)*10)/10):null;return{id:e.id,name:e.label,tone:o,statusLabel:Rl(o),availabilityPct:a,ttftP50Ms:e.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${No(n,1)}`:null}})}async function Qc(t,e,a,o,n,r){var i,l,d,s;const c=Ft(t,{mcpUrl:e.mcpUrl,getToken:()=>r,storage:e.storage,now:()=>a,userAgent:"BuzzDesktop/3.0"}),[m,p,u,f,b,h,g]=await Promise.all([c.getProfile().catch(B=>gt("mcp:user_get_profile",B)),c.getDashboard().catch(B=>gt("mcp:user_get_dashboard",B)),c.fetchDailyUsageCurve({start_date:n,end_date:o,todayDateKey:o}).catch(B=>gt("mcp:user_get_usage_stats",B)),c.listGroups().catch(B=>gt("mcp:user_list_groups",B)),c.listApiKeys({page:1,page_size:100}).catch(B=>gt("mcp:user_list_api_keys",B)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,maxPages:e.usageMaxPages??5,pageSize:100}).catch(B=>gt("mcp:user_list_usage",B)),ms(t,{now:()=>a}).catch(B=>gt("local:router-telemetry",B))]),w=Be((i=m.data)==null?void 0:i.balance),_=w!==null&&m.data?Vr(m,B=>{var le;return{balanceUsd:w,username:B.username??null,email:B.email??null,activeApiKeys:Be(((le=p.data)==null?void 0:le.active_api_keys)??B.active_api_keys)}}):m.status==="error"?{status:"error",data:null,fetched_at:m.fetched_at,source:m.source,route:m.route,error:m.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:m.fetched_at,source:m.source,route:"mcp:user_get_profile"},v=Br((l=u.data)==null?void 0:l.trend,o),S=jr(v,o,7),x=Kr(((d=_.data)==null?void 0:d.balanceUsd)??null,S.avgDailyCost,a),k=u.status==="error"&&v.length===0?{status:"error",data:null,fetched_at:u.fetched_at,source:u.source,route:u.route,error:u.error}:{status:v.length===0&&u.status==="live"?"empty":u.status,data:{points:v,average7d:S,runway:x},fetched_at:u.fetched_at,source:u.source,route:u.route,error:u.error},y=v.find(B=>B.isPartialToday)??null,N=p.status==="error"&&!y?{status:"error",data:null,fetched_at:p.fetched_at,source:p.source,route:p.route,error:p.error}:(()=>{const B=p.data,le=Be(B?.today_actual_cost)??Be(B?.today_cost)??(y?y.cost:null),ae=Be(B?.today_tokens)??(y?y.tokens:null),E=Be(B?.today_requests)??(y?y.requests:null),Z=Be(B?.average_duration_ms);return{status:p.status==="error"?"stale":p.status,data:{costUsd:le,tokens:ae,requests:E,ttftMs:Z,costDelta:Aa(le,S.avgDailyCost,!0,a),tokensDelta:Aa(ae,S.avgDailyTokens,!0,a),requestsDelta:Aa(E,S.avgDailyRequests,!0,a)},fetched_at:p.fetched_at??k.fetched_at,source:p.source,route:p.route,error:p.error}})(),M=na(e.catalogSnapshot??sr()),C={},$=[];for(const B of M)typeof B.id=="number"&&B.name&&(C[B.id]=B.name);for(const B of Array.isArray(f.data)?f.data:[])B&&typeof B.id=="number"&&B.name&&!C[B.id]&&(C[B.id]=String(B.name)),B&&(B.name||B.platform)&&$.push({name:String(B.name||B.platform),description:String(B.description||""),platforms:[]});const j=Array.isArray((s=b.data)==null?void 0:s.items)?b.data.items:[],T=h.data,F=(T?.byGroup||[]).map(B=>({group_id:B.group_id??0,group_name:B.group_id&&C[B.group_id]||B.group_name,requests:B.requests,total_tokens:B.total_tokens,cost:B.cost,actual_cost:B.actual_cost})),G=T?.byModel||[],z={...Gr({snapshotGroups:F,snapshotModels:G,apiKeys:j,availableChannels:$,catalogGroups:M}),sampleNotice:T?.notice??null},H=z.groups.length>0||z.models.length>0,P=h.status==="error"&&!H?{status:"error",data:null,fetched_at:h.fetched_at,source:h.source,route:h.route,error:h.error}:{status:H?h.status==="error"?"stale":h.status:"empty",data:z,fetched_at:h.fetched_at??f.fetched_at,source:h.source!=="none"?h.source:f.source,route:"mcp:user_list_usage",error:h.error},Q=Array.isArray(g.data)?g.data:[],O=Xc(Q),L={status:O.length>0?"live":"empty",data:O,fetched_at:g.fetched_at,source:O.length>0?"mcp":"none",route:"local:router-telemetry"};let J;if(h.status==="error"&&!T)J={status:"error",data:null,fetched_at:h.fetched_at,source:h.source,route:h.route,error:h.error};else{const B=T?.byAgent??oo([]),le=B.totals.attributed_requests>0;J={status:le?h.status==="stale"?"stale":"live":"empty",data:{report:B,hasAttributedAgents:le,sampleNotice:T?.notice??null},fetched_at:h.fetched_at,source:h.source,route:"mcp:user_list_usage",error:h.error}}const V={generatedAt:new Date(a).toISOString(),todayDateKey:o,balance:_,trend:k,today:N,money:P,health:L,agents:J};return Ur(e.storage,V),V}async function jl(t,e){var a,o,n,r,i,l,d,s,c,m,p,u,f,b;const h=e.nowMs??Date.now(),g=Ul(h),w=Gc(g,-29),_=String(e.token||"").trim();if(!e.client&&Pt(_,e.preferMcp))return Qc(t,e,h,g,w,_);const v=e.client??ha(t,{getToken:()=>_,baseUrl:e.baseUrl,storage:e.storage,now:()=>new Date(h),userAgent:"BuzzDesktop/3.0"}),S=Wr(t),x=e.channelMonitorFetcher??Dr,[k,y,N,M,C,$,j,T]=await Promise.all([v.getUserProfile().catch(te=>gt("/user/profile",te)),v.getWalletBalance().catch(te=>gt("/wallet/balance",te)),v.getDashboardStats().catch(te=>gt("/usage/dashboard/stats",te)),v.getDashboardSnapshotV2({start_date:w,end_date:g,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(te=>gt("/usage/dashboard/snapshot-v2",te)),v.listApiKeys({page:1,page_size:100}).catch(te=>gt("/keys",te)),v.listAvailableChannels().catch(te=>gt("/groups/available",te)),v.listUsage({start_date:w,end_date:g,page:1,page_size:200}).catch(te=>gt("/usage",te)),x(S,_,{range:"24h"},"platform_group_model").catch(te=>({__error:te}))]);let F=null;(M.status==="error"||!M.data||!Array.isArray(M.data.trend))&&(F=await v.getDashboardTrend({start_date:w,end_date:g,granularity:"day"}).catch(()=>null));const G=Array.isArray((a=C.data)==null?void 0:a.items)?C.data.items:[];let z=null;if((!((o=M.data)!=null&&o.groups)||M.data.groups.length===0)&&G.length>0){const te=G.map(re=>re.id).filter(re=>typeof re=="number"&&re>0).slice(0,100);if(te.length>0){const re=await v.getApiKeysUsage(te).catch(()=>null);re!=null&&re.data&&(z=re.data)}}let H;const P=Be((n=k.data)==null?void 0:n.balance),Q=Be((r=y.data)==null?void 0:r.balance_usd);P!==null&&k.data?H=Vr(k,te=>({balanceUsd:P,username:te.username??null,email:te.email??null,activeApiKeys:Be(te.active_api_keys)})):Q!==null&&y.data?H=Vr(y,()=>{var te,re,pe;return{balanceUsd:Q,username:((te=k.data)==null?void 0:te.username)??null,email:((re=k.data)==null?void 0:re.email)??null,activeApiKeys:Be((pe=k.data)==null?void 0:pe.active_api_keys)}}):k.status==="error"?H={status:"error",data:null,fetched_at:k.fetched_at,source:k.source,route:k.route,error:k.error}:y.status==="error"?H={status:"error",data:null,fetched_at:y.fetched_at,source:y.source,route:y.route,error:y.error}:H={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:k.fetched_at??y.fetched_at,source:k.source,route:"/user/profile"};const O=(i=M.data)!=null&&i.trend&&M.data.trend.length>0?M.data.trend:((l=F?.data)==null?void 0:l.trend)??null,L=(d=M.data)!=null&&d.trend&&M.data.trend.length>0?M:F??M;Array.isArray(O)&&O.length>0&&Zn(e.storage,O,{},L.fetched_at||new Date(h).toISOString(),L.route);const J=Br(O,g),V=jr(J,g,7),B=Kr(((s=H.data)==null?void 0:s.balanceUsd)??null,V.avgDailyCost,h),le=L.status==="error"&&J.length===0?{status:"error",data:null,fetched_at:L.fetched_at,source:L.source,route:L.route,error:L.error}:{status:J.length===0&&L.status==="live"?"empty":L.status,data:{points:J,average7d:V,runway:B},fetched_at:L.fetched_at,source:L.source,route:L.route,error:L.error},ae=J.find(te=>te.isPartialToday)??null,E=N.status==="error"&&!ae?{status:"error",data:null,fetched_at:N.fetched_at,source:N.source,route:N.route,error:N.error}:(()=>{var te,re,pe,Ee;const Se=N.data,Xe=Be(Se?.today_actual_cost)??Be(Se?.today_cost)??(ae?ae.cost:null),Je=Be(Se?.today_tokens)??(ae?ae.tokens:null),q=Be(Se?.today_requests)??(ae?ae.requests:null),ve=(T&&!T.__error?Be((Ee=(pe=(re=(te=T.snapshot)==null?void 0:te.data)==null?void 0:re.metrics)==null?void 0:pe.ttft)==null?void 0:Ee.p50_ms):null)??Be(Se?.average_duration_ms);return{status:N.status==="error"?"stale":N.status,data:{costUsd:Xe,tokens:Je,requests:q,ttftMs:ve,costDelta:Aa(Xe,V.avgDailyCost,!0,h),tokensDelta:Aa(Je,V.avgDailyTokens,!0,h),requestsDelta:Aa(q,V.avgDailyRequests,!0,h)},fetched_at:N.fetched_at??le.fetched_at,source:N.source,route:N.route,error:N.error}})(),Z=Gr({snapshotGroups:(c=M.data)==null?void 0:c.groups,snapshotModels:(m=M.data)==null?void 0:m.models,apiKeys:G,apiKeysUsage:z,availableChannels:$.data??void 0}),X=Z.groups.length>0||Z.models.length>0,R=M.status==="error"&&!X?{status:"error",data:null,fetched_at:M.fetched_at,source:M.source,route:M.route,error:M.error}:{status:X?M.status:"empty",data:Z,fetched_at:M.fetched_at??C.fetched_at,source:M.source,route:M.route,error:M.error};let ge;if(T&&T.__error)ge=gt("/channel-monitor-v2/matrix",T.__error);else{const te=T,re=Bl(te),pe=((p=te.matrix)==null?void 0:p.status)!=="empty"?te.matrix:te.models,Ee=((u=te.matrix)==null?void 0:u.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";re.length===0&&pe?.status==="error"?ge={status:"error",data:null,fetched_at:pe.fetched_at,source:"none",route:Ee,error:{http_status:pe.http_status??null,message:pe.error||"Falha ao carregar sa\xFAde dos grupos"}}:ge={status:re.length===0?"empty":pe?.status==="stale"?"stale":"live",data:re,fetched_at:pe?.fetched_at??((f=te.snapshot)==null?void 0:f.fetched_at)??null,source:pe?.status==="stale"?"cache":"channel-monitor-v2",route:Ee,error:pe!=null&&pe.error?{http_status:pe.http_status??null,message:pe.error}:void 0}}let oe;if(j.status==="error"&&!j.data)oe={status:"error",data:null,fetched_at:j.fetched_at,source:j.source,route:j.route,error:j.error};else{const te=Array.isArray((b=j.data)==null?void 0:b.items)?j.data.items:[],re=oo(te),pe=re.totals.attributed_requests>0;oe={status:pe?j.status==="stale"?"stale":"live":"empty",data:{report:re,hasAttributedAgents:pe},fetched_at:j.fetched_at,source:j.source,route:j.route,error:j.error}}const be={generatedAt:new Date(h).toISOString(),todayDateKey:g,balance:H,trend:le,today:E,money:R,health:ge,agents:oe};return Ur(e.storage,be),be}const jt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),Kl=`
[data-overview-tab] {
  --ov-ok: var(--green-11, ${jt.dark.ok});
  --ov-warn: var(--amber-11, ${jt.dark.warn});
  --ov-err: var(--red-11, ${jt.dark.err});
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
    --ov-ok: var(--green-11, ${jt.light.ok});
    --ov-warn: var(--amber-11, ${jt.light.warn});
    --ov-err: var(--red-11, ${jt.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${jt.light.ok});
  --ov-warn: var(--amber-11, ${jt.light.warn});
  --ov-err: var(--red-11, ${jt.light.err});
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
`;function Zc(t,e,a,o){const n=t.createElement,r=yo(a),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):Yo(a,o)}function Gl(t,e){return e==="tokens"?t.tokens:e==="requests"?t.requests:t.cost}function Wl(t,e){return e==="tokens"?pn(t):e==="requests"?Vt(t):Na(t)}function Yc(t,e){var a;const o=(a=t?.trend.data)==null?void 0:a.average7d;return o?e==="tokens"?o.avgDailyTokens:e==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function Vl(t){const e=t.react,a=e.createElement,o=en(t);function n(l){var d,s;const c=((d=l.block)==null?void 0:d.status)??"empty",m=c==="live"?"ok":c==="stale"?"warn":c==="error"?"err":"neutral",p=c==="live"?"Ao vivo":c==="stale"?"Em cache":c==="error"?"Erro":"Sem leitura";return a("span",{className:"ov-meta-line","data-block-status":c,title:l.sourceLabel},a("span",{className:"ov-meta-status"},a("span",{className:"ov-dot","data-tone":m,"aria-hidden":"true"}),a("span",null,p)),((s=l.block)==null?void 0:s.fetched_at)&&a("span",{className:"ov-num"},Zc(e,o,l.block.fetched_at,l.nowMs)))}const r=zr(e);function i(l){const d=e.useMemo(()=>l.points.length<=l.range?l.points:l.points.slice(-l.range),[l.points,l.range]).map(c=>({id:c.date,label:c.labelShort,value:Gl(c,l.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:Wl(Gl(c,l.metric),l.metric),tooltipSub:`${pn(c.tokens)} tokens, ${Vt(c.requests)} requisi\xE7\xF5es`})),s=l.avgValue!==null&&Number.isFinite(l.avgValue)&&l.avgValue>0?`m\xE9dia 7d ${Wl(l.avgValue,l.metric)}`:void 0;return a(r,{points:d,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:l.avgValue,avgLabel:s,ariaLabel:`Curva de ${l.metric} dos \xFAltimos ${l.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(l){var d,s,c,m,p,u;const[f,b]=e.useState(()=>l.initialSnapshot??null),[h,g]=e.useState(()=>l.initialLoading??(!l.initialSnapshot&&!!(l.token||l.loadToken))),[w,_]=e.useState("cost"),[v,S]=e.useState(30),[x,k]=e.useState("group"),y=l.nowMs??Date.now(),N=e.useCallback(async()=>{if(!(l.initialSnapshot&&!l.token&&!l.loadToken)){g(!0);try{let R=String(l.token||"").trim();!R&&typeof l.loadToken=="function"&&(R=String(await l.loadToken()||"").trim());const ge=await jl(t,{token:R,nowMs:l.nowMs,catalogSnapshot:l.catalogSnapshot});b(ge),typeof l.onRefresh=="function"&&l.onRefresh()}finally{g(!1)}}},[l.token,l.loadToken,l.initialSnapshot,l.nowMs,l.catalogSnapshot]);e.useEffect(()=>{if(l.initialSnapshot){b(l.initialSnapshot),g(!!l.initialLoading);return}!l.token&&!l.loadToken||N()},[l.initialSnapshot,l.initialLoading,l.token,N]);const M=h&&!f,C=f?.balance??null,$=f?.trend??null,j=Yc(f,w),T=((d=$?.data)==null?void 0:d.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",F=a("section",{className:"ov-card","data-overview-block":"autonomy"},M?a(e.Fragment,null,a("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),a("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),a("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),a("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):a(e.Fragment,null,a("div",{className:"ov-hero-top"},a("div",{className:"ov-hero-balance-wrap"},a("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),C?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"balance"},Ma("o saldo",C.error)):a("div",{className:"ov-hero-balance","data-overview-balance":"true"},Na(((s=C?.data)==null?void 0:s.balanceUsd)??null)),a("p",{className:"ov-hero-sentence","data-overview-runway":"true"},T)),a("div",{className:"ov-controls-row"},a("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(R=>a("button",{key:R.id,type:"button",className:"ov-seg-btn","data-metric":R.id,"data-active":w===R.id?"true":"false",onClick:()=>_(R.id)},R.label))),a("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(R=>a("button",{key:R.id,type:"button",className:"ov-seg-btn","data-range":String(R.id),"data-active":v===R.id?"true":"false",onClick:()=>S(R.id)},R.label))),a("button",{type:"button",className:"ov-refresh-btn",disabled:h,onClick:()=>void N()},h?"Atualizando...":"Atualizar"))),$?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"trend"},Ma("a curva de gasto",$.error)):a(i,{points:((c=$?.data)==null?void 0:c.points)||[],metric:w,range:v,avgValue:j}),a("div",{className:"ov-hero-foot"},a(n,{block:$??C,sourceLabel:"NexusMind API",nowMs:y}),(C?.status==="stale"||$?.status==="stale")&&a("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),G=f?.today??null,z=G?.data??null,H=a("section",{className:"ov-today-wrap","data-overview-block":"today"},a("div",{className:"ov-today-head"},a("h2",{className:"ov-section-title"},"Hoje"),a(n,{block:G,sourceLabel:"dashboard/stats",nowMs:y})),M?a("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(R=>a("span",{key:R,className:"ov-skel",style:{height:"54px"}}))):G?.status==="error"?a("div",{style:{padding:"14px 18px"}},a("div",{className:"ov-block-error","data-block-error":"today"},Ma("os dados de hoje",G.error))):a("div",{className:"ov-today"},a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),a("span",{className:"ov-today-val"},Na(z?.costUsd??null)),z!=null&&z.costDelta.label?a("span",{className:"ov-today-delta","data-tone":z.costDelta.tone},z.costDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Tokens"),a("span",{className:"ov-today-val"},pn(z?.tokens??null)),z!=null&&z.tokensDelta.label?a("span",{className:"ov-today-delta","data-tone":z.tokensDelta.tone},z.tokensDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),a("span",{className:"ov-today-val"},Vt(z?.requests??null)),z!=null&&z.requestsDelta.label?a("span",{className:"ov-today-delta","data-tone":z.requestsDelta.tone},z.requestsDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),a("span",{className:"ov-today-val"},mn(z?.ttftMs??null)),a("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),P=f?.money??null,Q=x==="group"?((m=P?.data)==null?void 0:m.groups)||[]:((p=P?.data)==null?void 0:p.models)||[],O=Q.reduce((R,ge)=>Math.max(R,ge.costUsd),0),L=a("section",{className:"ov-card","data-overview-block":"money"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),a("span",{className:"ov-hint"},(u=P?.data)!=null&&u.sampleNotice?`\xDAltimos 30 dias (${P.data.sampleNotice})`:"\xDAltimos 30 dias")),a("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(R=>a("button",{key:R.id,type:"button",className:"ov-seg-btn","data-money-mode":R.id,"data-active":x===R.id?"true":"false",onClick:()=>k(R.id)},R.label)))),M?a("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(R=>a("span",{key:R,className:"ov-skel",style:{height:"28px"}}))):P?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"money"},Ma("a distribui\xE7\xE3o de gasto",P.error)):Q.length===0?a("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):a("div",{className:"ov-bars"},Q.slice(0,8).map(R=>{const ge=O>0&&R.costUsd>0?Math.max(3,Math.min(100,R.costUsd/O*100)):0;return a("div",{key:R.id,className:"ov-bar-row","data-money-item":R.name},a("div",{className:"ov-bar-head"},a("span",{className:"ov-bar-name","data-unused":R.unused?"true":"false"},R.name),a("span",{className:"ov-bar-right"},!R.unused&&a("span",{className:"ov-bar-cost"},Na(R.costUsd)),a("span",{className:"ov-bar-sub"},R.subtitle))),a("div",{className:"ov-bar-track"},a("div",{className:"ov-bar-fill",style:{width:`${ge.toFixed(1)}%`}})))}))),J=f?.health??null,V=J?.data||[],B=a("section",{className:"ov-card","data-overview-block":"health"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),a("span",{className:"ov-hint"},"\xDAltimas 24 horas")),a(n,{block:J,sourceLabel:"channel-monitor-v2",nowMs:y})),M?a("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(R=>a("span",{key:R,className:"ov-skel",style:{height:"30px"}}))):J?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"health"},Ma("a sa\xFAde dos grupos",J.error)):V.length===0?a("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):a("div",{className:"ov-health-list"},V.map(R=>a("div",{key:R.id,className:"ov-health-row","data-health-group":R.name},a("div",{className:"ov-health-main"},a("span",{className:"ov-health-name-wrap"},a("span",{className:"ov-dot","data-tone":R.tone,"aria-hidden":"true"}),a("span",{className:"ov-health-name"},R.name)),a("span",{className:"ov-health-metrics"},a("span",null,No(R.availabilityPct,1)),a("span",{style:{color:"var(--ov-fg-ter)"}},mn(R.ttftP50Ms)))),R.cause&&a("div",{className:"ov-health-cause","data-tone":R.tone},R.cause))))),le=f?.agents??null,ae=le?.data??null,E=(ae?.report.agents||[]).filter(R=>R.agent!==ea),Z=E.reduce((R,ge)=>Math.max(R,ge.actual_cost),0),X=a("section",{className:"ov-card","data-overview-block":"agents"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Gasto por agente"),a("span",{className:"ov-hint"},ae!=null&&ae.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${ae.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),a(n,{block:le,sourceLabel:"usage",nowMs:y})),M?a("span",{className:"ov-skel",style:{height:"72px"}}):le?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"agents"},Ma("o gasto por agente",le.error)):!(ae!=null&&ae.hasAttributedAgents)||E.length===0?a("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},a("p",null,a("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),a("div",{className:"ov-empty-agents-cta"},a("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),a("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):a("div",{className:"ov-bars"},E.map(R=>{const ge=Z>0&&R.actual_cost>0?Math.max(3,Math.min(100,R.actual_cost/Z*100)):0;return a("div",{key:R.agent,className:"ov-bar-row","data-agent-row":R.agent},a("div",{className:"ov-bar-head"},a("span",{className:"ov-bar-name"},R.agent),a("span",{className:"ov-bar-right"},a("span",{className:"ov-bar-cost"},Na(R.actual_cost)),a("span",{className:"ov-bar-sub"},`${Vt(R.requests)} ${R.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),a("div",{className:"ov-bar-track"},a("div",{className:"ov-bar-fill",style:{width:`${ge.toFixed(1)}%`}})))})));return a("div",{className:"ov-root","data-overview-tab":"true"},a("style",{"data-overview-tab-css":"true"},Kl),F,H,a("div",{className:"ov-grid2"},L,B),X)}}const Hl="nexusmind.models.filters.v1",Jl=5*60*1e3,gn=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:$r}),ep=new Set(["active","disabled","all"]),tp=new Set(["all","auto","vip","blocked"]),ap=new Set(["all","approved","rejected","unmeasured"]),op=new Set(["all","free","up_to_1","up_to_5","above_5"]),np=new Set(["most_used_30d","name","cost","latency","score"]),rp=new Set([25,50,100]);function Xl(t,e={...gn,providers:[]}){const a=Array.isArray(t.providers)?Array.from(new Set(t.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in qt))):[...e.providers],o=ep.has(t.state)?t.state:e.state,n=tp.has(t.designation)?t.designation:e.designation,r=ap.has(t.quality)?t.quality:e.quality,i=op.has(t.cost)?t.cost:e.cost,l=np.has(t.sort)?t.sort:e.sort,d=Number(t.pageSize),s=rp.has(d)?d:e.pageSize;return{search:typeof t.search=="string"?t.search:e.search,providers:a,group:typeof t.group=="string"&&t.group.trim()?t.group.trim():e.group,state:o,designation:n,quality:r,cost:i,sort:l,pageSize:s}}function Ql(t){return t.search.trim()!==""||t.providers.length>0||t.group!=="all"||t.state!=="active"||t.designation!=="all"||t.quality!=="all"||t.cost!=="all"||t.sort!=="most_used_30d"}function Hr(t){let e=0;return t.group!=="all"&&(e+=1),t.state!=="active"&&(e+=1),t.designation!=="all"&&(e+=1),t.quality!=="all"&&(e+=1),t.cost!=="all"&&(e+=1),e}const fn=new Map;function Zl(t){const e=t.trim();return e?`${e.slice(0,12)}:${e.length}`:""}function Jr(t,e=Date.now()){const a=Zl(t);if(!a)return null;const o=fn.get(a);return o?e-o.fetchedAt>Jl?(fn.delete(a),null):o:null}function Yl(t,e,a=Date.now()){const o=Zl(t);o&&fn.set(o,{...e,fetchedAt:a})}function ip(){fn.clear()}const Xr=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados",destructive:!0,confirmTitle:"Desativar modelos filtrados?",confirmDescription:"Os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo e removidos na pr\xF3xima sincroniza\xE7\xE3o."},{id:"disable_free",label:"Desativar modelos :free",destructive:!0,confirmTitle:"Desativar modelos :free?",confirmDescription:"Todos os modelos gratuitos (:free) do cat\xE1logo ser\xE3o desativados para evitar limites de taxa."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Desativar com erro",destructive:!0,confirmTitle:"Desativar modelos com falha no teste?",confirmDescription:"Modelos que falharam nos testes recentes ser\xE3o desativados do cat\xE1logo local."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),ed=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function td(t){const e=Number.isFinite(t)?Math.max(0,Math.floor(t)):0;return e===0?"Ainda n\xE3o usado":e===1?"Usado por 1 agente":`Usado por ${e} agentes`}function ad(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":Mr(t)}function od(t){return typeof t!="number"||!Number.isFinite(t)||t<0?"\u2014":t===0?"Gr\xE1tis":`${Mr(t)}/M`}function nd(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":t<1e3?`${Math.round(t)} ms`:`${(t/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function rd(t,e){const a=Math.max(0,Math.floor(t));return e?{text:a===1?"1 modelo desativado exibido ao final da lista.":`${a} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:a===1?"1 modelo desativado est\xE1 oculto.":`${a} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function vn(t){var e,a;const o={};try{const n=((a=(e=t?.agents)==null?void 0:e.snapshot)==null?void 0:a.call(e))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const l of i){const d=String(l?.key||"");if(!d||r.has(d))continue;r.add(d);const s=l!=null&&l.config&&typeof l.config=="object"?l.config:{},c=String(s?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function id(t,e,a,o){var n;const r=String(t?.id||"").trim().toLowerCase();if(r.includes(":free")||r.endsWith("-free")||r.endsWith("/free"))return 0;if(a){const l=pr(t.id,o||t.primaryGroup,a);if(l)return l.source==="none"||l.input_per_mtok===null?null:l.output_per_mtok!==null?l.input_per_mtok*.7+l.output_per_mtok*.3:l.input_per_mtok}const i=[t.costPerMillion,t.price_per_m,(n=t.pricing)==null?void 0:n.per_million];for(const l of i){const d=typeof l=="string"?Number(l):l;if(typeof d=="number"&&Number.isFinite(d)&&d>=0)return d}if(t.pricing&&(t.pricing.prompt!==void 0||t.pricing.completion!==void 0)){const l=Number(t.pricing.prompt??0),d=Number(t.pricing.completion??0);if(Number.isFinite(l)&&Number.isFinite(d)&&l>=0&&d>=0){if(l===0&&d===0)return 0;const s=d>0?l*.7+d*.3:l;return s<.01?s*1e6:s}}if(e&&typeof e=="object"){const l=Number(e.costPerMillion??e.cost_per_m);if(Number.isFinite(l)&&l>=0)return l;const d=Number(e.actual_cost??e.cost),s=Number(e.total_tokens??e.tokens);if(Number.isFinite(d)&&Number.isFinite(s)&&s>0&&d>=0)return d/s*1e6}return null}function sd(t){return t===null||!Number.isFinite(t)?"unknown":t<=0?"free":t<=1?"up_to_1":t<=5?"up_to_5":"above_5"}function ld(t,e){const a=typeof t?.score=="number"&&Number.isFinite(t.score)?t.score:typeof e?.qualityScore=="number"&&Number.isFinite(e.qualityScore)?e.qualityScore:null;return t?.status==="approved"||e?.toolCallOk===!0?{bucket:"approved",score:a}:t?.status==="rejected"||e?.toolCallOk===!1||e&&e.online===!1?{bucket:"rejected",score:a}:{bucket:"unmeasured",score:a}}function dd(t){var e,a,o,n,r,i,l,d,s;if(t.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((e=t.testRes)==null?void 0:e.status)==="testing"||((a=t.qualRes)==null?void 0:a.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=t.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:t.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=t.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:t.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=t.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),m=typeof((i=t.monitor)==null?void 0:i.errorRate)=="number"?t.monitor.errorRate:0,p=(l=t.quarantine)!=null&&l.expiresAt?Date.parse(t.quarantine.expiresAt):NaN,u=!!(t.quarantine&&(!Number.isFinite(p)||p>Date.now())),f=!!(t.qualityBench&&(!t.qualityBench.online||t.qualityBench.toolCallOk===!1));return u||c==="degraded"||c==="warning"||c==="critical"||m>=.05||f?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:u?((d=t.quarantine)==null?void 0:d.reason)||"Modelo em quarentena tempor\xE1ria":m>=.05?`Taxa de erro de ${Math.round(m*100)}% nas \xFAltimas 24 h`:f?((s=t.qualityBench)==null?void 0:s.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function hn(t,e){const a=e[t],o=String(a?.groupName||a?.platformLabel||t.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||a?.platformLabel||o||"Geral"}function ud(t,e,a){switch(a){case"name":return t.id.localeCompare(e.id);case"cost":{const o=t.costPerMillionUsd===null?Number.POSITIVE_INFINITY:t.costPerMillionUsd,n=e.costPerMillionUsd===null?Number.POSITIVE_INFINITY:e.costPerMillionUsd;return o!==n?o-n:t.id.localeCompare(e.id)}case"latency":{const o=t.latencyP50Ms===null?Number.POSITIVE_INFINITY:t.latencyP50Ms,n=e.latencyP50Ms===null?Number.POSITIVE_INFINITY:e.latencyP50Ms;return o!==n?o-n:t.id.localeCompare(e.id)}case"score":{const o=t.qualityScore===null?Number.NEGATIVE_INFINITY:t.qualityScore,n=e.qualityScore===null?Number.NEGATIVE_INFINITY:e.qualityScore;return n!==o?n-o:t.id.localeCompare(e.id)}case"most_used_30d":default:{const o=t.spend30dUsd??0,n=e.spend30dUsd??0;return n!==o?n-o:e.agentCount!==t.agentCount?e.agentCount-t.agentCount:t.id.localeCompare(e.id)}}}function cd(t){const e=new Set(t.disabledModels||[]),a=t.spendByModel||{},o=t.monitorByModel||{},n=t.agentCountsByModel||{},r=t.usageByModelCache||{},i=t.modelTests||{},l=t.modelQualifications||{},d=t.qualityBench||{},s=t.quarantines||{},c=String(t.searchQuery||"").trim().toLowerCase(),m=Array.isArray(t.selectedProviders)?t.selectedProviders:[],p=new Set(m),u=t.stateFilter??(t.showDisabled?"all":"active"),f=t.designationFilter??"all",b=t.qualityFilter??"all",h=t.costFilter??"all",g=t.sortBy??"most_used_30d",w=t.catalogSnapshot?na(t.catalogSnapshot):[],_=w.length>0,v=_?ho(w):t.activeGroups,S=_?Object.fromEntries(v.map(O=>[O.id,O])):t.activeGroupsMap;let x=t.models||[];if(_&&t.catalogSnapshot){const O=new Map;for(const L of w)for(const J of vo(L.provider_id,t.catalogSnapshot)){const V=O.get(J.id);if(V){const B=Array.isArray(V.groups)?[...V.groups]:[];B.includes(L.provider_id)||B.push(L.provider_id),V.groups=B}else O.set(J.id,{id:J.id,name:J.name,primaryGroup:L.provider_id,groups:[L.provider_id]})}x=Array.from(O.values())}const k=[],y={};for(const O of x){const L=String(O?.id||"").trim();if(!L)continue;const J=_&&Array.isArray(O.groups)&&O.groups.length>0?O.groups:t.getModelGroups(O,S),V=e.has(L),B=(t.selectedGroup!=="all"&&J.includes(t.selectedGroup)?t.selectedGroup:null)||(O.primaryGroup&&S[O.primaryGroup]?O.primaryGroup:null)||J[0]||"nexusmind_openai",le=hn(B,S),ae=S[B],E=_a({model:L,platform:ae?.platformKey,groupId:B,groupLabel:le});y[E]=(y[E]??0)+1;const Z=Number(n[L]??0),X=r[L],R=typeof a[L]=="number"?a[L]:typeof X?.actual_cost=="number"?X.actual_cost:typeof X?.cost=="number"?X.cost:null,ge=typeof R=="number"&&Number.isFinite(R)&&R>0?R:null,oe=id(O,X,t.catalogSnapshot,B),be=sd(oe),te=i[L],re=l[L],pe=o[L],Ee=d[L],Se=typeof pe?.p50Ms=="number"&&pe.p50Ms>0?pe.p50Ms:typeof te?.latency=="number"&&te.latency>0?te.latency:typeof Ee?.latencyMs=="number"&&Ee.latencyMs>0?Ee.latencyMs:typeof X?.avgLatencyMs=="number"&&X.avgLatencyMs>0?X.avgLatencyMs:null,Xe=ld(re,Ee),Je=dd({isDisabled:V,testRes:te,qualRes:re,monitor:pe,qualityBench:Ee,quarantine:s[L]}),q=t.vipPolicy?va(L,B,t.vipPolicy,t.disabledModels):V?"blocked":"auto";k.push({id:L,item:O,brand:E,isDisabled:V,groupId:B,groups:J,groupLabel:le,agentCount:Z,usageSubtext:td(Z),spend30dUsd:ge,costPerMillionUsd:oe,costBucket:be,latencyP50Ms:Se,qualityBucket:Xe.bucket,qualityScore:Xe.score,status:Je,accessMode:q,testRes:te,qualRes:re})}const N=O=>!c||O.id.toLowerCase().includes(c)||O.groupLabel.toLowerCase().includes(c)||(qt[O.brand]||"").toLowerCase().includes(c),M=O=>p.size===0||p.has(O.brand),C=O=>t.selectedGroup==="all"||O.groups.includes(t.selectedGroup),$=O=>u==="all"||(u==="active"?!O.isDisabled:O.isDisabled),j=O=>f==="all"||O.accessMode===f,T=O=>b==="all"||O.qualityBucket===b,F=O=>h==="all"||O.costBucket===h,G={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const O of v)G.groups[O.id]=0;const z=[],H=[];for(const O of k){const L=N(O),J=M(O),V=C(O),B=$(O),le=j(O),ae=T(O),E=F(O);if(L&&V&&B&&le&&ae&&E&&(G.providers[O.brand]=(G.providers[O.brand]??0)+1),L&&J&&B&&le&&ae&&E){G.groups.all+=1;for(const Z of O.groups)G.groups[Z]=(G.groups[Z]??0)+1}L&&J&&V&&le&&ae&&E&&(G.state.all+=1,O.isDisabled?G.state.disabled+=1:G.state.active+=1),L&&J&&V&&B&&ae&&E&&(G.designation.all+=1,G.designation[O.accessMode]+=1),L&&J&&V&&B&&le&&E&&(G.quality.all+=1,G.quality[O.qualityBucket]+=1),L&&J&&V&&B&&le&&ae&&(G.cost.all+=1,O.costBucket!=="unknown"&&(G.cost[O.costBucket]+=1)),L&&J&&V&&le&&ae&&E&&(O.isDisabled?H.push(O):z.push(O))}z.sort((O,L)=>ud(O,L,g)),H.sort((O,L)=>g==="most_used_30d"?O.id.localeCompare(L.id):ud(O,L,g));let P;u==="disabled"?P=[...H]:u==="all"?P=[...z,...H]:P=[...z];const Q=Object.keys(y).sort((O,L)=>{const J=G.providers[O]??0,V=G.providers[L]??0;if(V!==J)return V-J;const B=y[O]??0,le=y[L]??0;return le!==B?le-B:(qt[O]||O).localeCompare(qt[L]||L)});return{visibleRows:P,activeRows:z,disabledRows:H,activeCount:z.length,disabledCount:H.length,totalInScope:z.length+H.length,totalCatalogCount:k.length,groupCounts:G.groups,facetCounts:G,availableProviders:Q}}function sp(t=new Date){const e=new Date(t.getTime()),a=new Date(t.getTime());a.setDate(a.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(a),end_date:o(e)}}const pd=`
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
`+bl+Zo;function lp(t,e){if(t.confirmAction!==e.confirmAction||t.hostUI!==e.hostUI||t.hostIcons!==e.hostIcons)return!1;const a=t.row,o=e.row;return a.id===o.id&&a.brand===o.brand&&a.isDisabled===o.isDisabled&&a.groupLabel===o.groupLabel&&a.agentCount===o.agentCount&&a.spend30dUsd===o.spend30dUsd&&a.costPerMillionUsd===o.costPerMillionUsd&&a.latencyP50Ms===o.latencyP50Ms&&a.status.state===o.status.state&&a.status.label===o.status.label&&a.status.tone===o.status.tone&&a.status.detail===o.status.detail&&a.accessMode===o.accessMode&&a.testRes===o.testRes&&a.qualRes===o.qualRes}function md(t){const e=t.react,a=e.createElement;function o(i){var l,d,s,c,m,p,u,f,b,h;const{row:g,confirmAction:w,hostIcons:_,hostUI:v}=i,S=ad(g.spend30dUsd),x=nd(g.latencyP50Ms),k=g.status.tone==="ok"?"ok":g.status.tone==="warn"?"warn":g.status.tone==="danger"?"danger":void 0;return a("div",{key:g.id,className:`nm-models-row nm-num${g.isDisabled?" is-disabled":""}`,"data-model-row":g.id,"data-model-disabled":g.isDisabled?"true":"false","data-model-state":g.status.state,"data-model-brand":g.brand,"data-model-price":od(g.costPerMillionUsd)},a("div",{className:"nm-models-name-wrap"},tt(e,{brand:g.brand,model:g.id,platform:g.groupLabel,hostIcons:_,size:18}),a("div",{className:"nm-models-name-col"},a("div",{className:"nm-models-name-line"},a("span",{className:"nm-models-name",title:g.id},g.id),g.accessMode==="vip"&&!g.isDisabled&&a("span",{className:"nm-pill","data-tone":"warn"},"VIP")),a("span",{className:"nm-models-sub"},g.usageSubtext))),a("span",{className:"nm-models-col-group nm-models-cell-muted",title:g.groupLabel},g.groupLabel),a("span",{className:"nm-models-col-spend"},S),a("span",{className:"nm-models-col-latency nm-models-cell-muted"},x),a("span",{className:"nm-models-col-status nm-models-status",title:g.status.detail||g.status.label},a("i",{className:"nm-led","data-tone":k,"aria-hidden":"true"}),a("span",null,g.status.label)),a("div",{className:"nm-models-row-actions"},w?a("div",{className:"nm-models-row-confirm","data-row-confirm":g.id},a("span",null,w==="block"?"Bloquear?":"Desativar?"),a("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),a("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":w,onClick:()=>i.onAcceptConfirm(g.id,w)},"Confirmar")):a(e.Fragment,null,dt(e,{kind:"test","aria-label":((l=g.testRes)==null?void 0:l.status)==="testing"?"Testando modelo":"Testar modelo",title:((d=g.testRes)==null?void 0:d.status)==="ok"&&typeof g.testRes.latency=="number"?`Testado (${g.testRes.latency} ms)`:((s=g.testRes)==null?void 0:s.status)==="error"?g.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=g.testRes)==null?void 0:c.status)==="ok",busy:((m=g.testRes)==null?void 0:m.status)==="testing",hostUI:v,dataAttrs:{"data-row-action":"test","data-model-id":g.id},onClick:()=>i.onTest(g.id)}),dt(e,{kind:"qualify","aria-label":((p=g.qualRes)==null?void 0:p.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((u=g.qualRes)==null?void 0:u.status)==="approved"?`Qualificado (${g.qualRes.score??100} pts)`:((f=g.qualRes)==null?void 0:f.status)==="rejected"?g.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((b=g.qualRes)==null?void 0:b.status)==="approved",busy:((h=g.qualRes)==null?void 0:h.status)==="testing",hostUI:v,dataAttrs:{"data-row-action":"qualify","data-model-id":g.id},onClick:()=>i.onQualify(g.id)}),vr(e,`Modo de acesso de ${g.id}`,[dt(e,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:g.accessMode==="auto",hostUI:v,dataAttrs:{"data-row-mode":"auto","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"auto")}),dt(e,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:g.accessMode==="vip",hostUI:v,dataAttrs:{"data-row-mode":"vip","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"vip")}),dt(e,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:g.accessMode==="blocked",destructive:!0,hostUI:v,dataAttrs:{"data-row-mode":"blocked","data-model-id":g.id},onClick:()=>{g.accessMode!=="blocked"&&i.onRequestConfirm(g.id,"block")}})]),dt(e,{kind:"power","aria-label":g.isDisabled?"Ativar modelo":"Desativar modelo",title:g.isDisabled?"Ativar modelo":"Desativar modelo",active:!g.isDisabled,destructive:!g.isDisabled,hostUI:v,dataAttrs:{"data-row-action":"toggle","data-model-id":g.id},onClick:()=>{g.isDisabled?i.onToggleEnable(g.id):i.onRequestConfirm(g.id,"toggle")}}))),a("div",{className:"nm-models-mobile-meta"},a("span",null,g.groupLabel),a("span",null,S),a("span",null,x),a("span",{className:"nm-models-status"},a("i",{className:"nm-led","data-tone":k,"aria-hidden":"true"}),a("span",null,g.status.label))))}const n=typeof e.memo=="function",r=n?e.memo(o,lp):o;return function(i){const l=i.storageKey||Hl,d=i.persistFilters!==!1,[s,c]=e.useState(()=>{const q={...gn,providers:[],state:i.initialShowDisabled?"all":"active"},ve=d?hl(l,q,Xl):q;return typeof i.initialShowDisabled=="boolean"&&(ve.state=i.initialShowDisabled?"all":"active"),ve}),[m,p]=e.useState(s.search),[u,f]=e.useState(1),[b,h]=e.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:Hr(s)>0),[g,w]=e.useState(!!i.initialBulkMenuOpen),[_,v]=e.useState(null),[S,x]=e.useState(i.initialPendingConfirmAction??null),k=e.useMemo(()=>Oa(t),[]);e.useEffect(()=>{if(m===s.search)return;const q=setTimeout(()=>{c(ve=>ve.search===m?ve:{...ve,search:m}),f(1)},ml);return()=>clearTimeout(q)},[m,s.search]),e.useEffect(()=>{d&&yl(l,s)},[d,l,s]);const y=!i.initialSpendByModel&&i.token?Jr(i.token):null,[N,M]=e.useState(()=>i.initialSpendByModel||y?.spendByModel||{}),[C,$]=e.useState(()=>i.initialMonitorByModel||y?.monitorByModel||{}),[j,T]=e.useState(()=>y?.telemetryNote??null),[F,G]=e.useState(()=>i.initialAgentCountsByModel||vn(t));e.useEffect(()=>{if(i.initialAgentCountsByModel)return;G(vn(t));const q=t?.agents;if(typeof q?.subscribe=="function")try{const ve=q.subscribe(()=>{G(vn(t))});return()=>{typeof ve=="function"&&ve()}}catch{}},[i.initialAgentCountsByModel]),e.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let q=!1;return(async()=>{var ve,Ge,Ve,nt,De,I;let se=String(i.token||"").trim();if(!se&&typeof i.loadToken=="function")try{se=String(await i.loadToken()||"").trim()}catch{}if(!se||q)return;const he=Jr(se);if(he){M(he.spendByModel),$(he.monitorByModel),T(he.telemetryNote);return}const{start_date:ye,end_date:je}=sp();let ke={},Le={},He=null;if(Pt(se)){const Ke=Ft(t,{getToken:()=>se}),[K,D]=await Promise.all([Ke.fetchPaginatedUsageLogs({start_date:ye,end_date:je,pageSize:100,maxPages:5}).catch(()=>null),Ya(t).catch(()=>null)]);if(q)return;if(K!=null&&K.data&&Array.isArray(K.data.byModel)){for(const me of K.data.byModel){if(!(me!=null&&me.model))continue;const de=typeof me.actual_cost=="number"?me.actual_cost:me.cost;typeof de=="number"&&Number.isFinite(de)&&(ke[me.model]=de)}K.data.notice?He=`Gasto de 30 dias (${K.data.notice})`:K.status==="stale"&&(He="Gasto de 30 dias em cache local")}const ne=D?.by_model;if(ne&&typeof ne=="object")for(const[me,de]of Object.entries(ne)){const Ce=typeof de?.p50_latency_ms=="number"?de.p50_latency_ms:null,Oe=typeof de?.total=="number"?de.total:0,ut=typeof de?.ok=="number"?de.ok:Oe,rt=Oe>0?Math.max(0,(Oe-ut)/Oe):null;Le[me]={p50Ms:Ce,health:rt!==null&&rt>=.05?"degraded":"healthy",errorRate:rt}}}else{const Ke=ha(t,{getToken:()=>se}),K=Wr(t),[D,ne]=await Promise.all([Ke.getDashboardModels({start_date:ye,end_date:je}).catch(()=>null),Er(K,se,{range:"24h"}).catch(()=>null)]);if(q)return;if(D!=null&&D.data&&Array.isArray(D.data.models)){for(const me of D.data.models){if(!(me!=null&&me.model))continue;const de=typeof me.actual_cost=="number"?me.actual_cost:me.cost;typeof de=="number"&&Number.isFinite(de)&&(ke[me.model]=de)}D.status==="stale"&&(He="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(ne!=null&&ne.data&&Array.isArray(ne.data.items))for(const me of ne.data.items){const de=String(me?.model||"").trim();if(!de)continue;const Ce=typeof((Ge=(ve=me?.metrics)==null?void 0:ve.ttft)==null?void 0:Ge.p50_ms)=="number"?me.metrics.ttft.p50_ms:typeof((nt=(Ve=me?.metrics)==null?void 0:Ve.duration)==null?void 0:nt.p50_ms)=="number"?me.metrics.duration.p50_ms:null;Le[de]={p50Ms:Ce,health:((De=me?.health)==null?void 0:De.overall)??null,errorRate:typeof((I=me?.metrics)==null?void 0:I.error_rate)=="number"?me.metrics.error_rate:null}}}Yl(se,{spendByModel:ke,monitorByModel:Le,telemetryNote:He}),M(ke),$(Le),T(He)})(),()=>{q=!0}},[i.token]);const[z,H]=e.useState({}),P=e.useMemo(()=>i.catalogSnapshot?na(i.catalogSnapshot):[],[i.catalogSnapshot]),Q=e.useMemo(()=>P.filter(q=>q.needs_key_paste),[P]),O=e.useMemo(()=>new Set(Q.map(q=>q.provider_id)),[Q]),L=e.useMemo(()=>P.length>0?ho(P):i.activeGroups,[P,i.activeGroups]),J=e.useMemo(()=>{if(P.length===0)return i.activeGroupsMap;const q={};for(const ve of L)q[ve.id]=ve;return q},[P.length,L,i.activeGroupsMap]),V=e.useMemo(()=>cd({models:i.models,disabledModels:i.disabledModels,activeGroups:L,activeGroupsMap:J,getModelGroups:i.getModelGroups,selectedGroup:s.group,searchQuery:s.search,showDisabled:s.state==="all",selectedProviders:s.providers,stateFilter:s.state,designationFilter:s.designation,qualityFilter:s.quality,costFilter:s.cost,sortBy:s.sort,spendByModel:N,monitorByModel:C,agentCountsByModel:F,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy,catalogSnapshot:i.catalogSnapshot}),[i.models,i.disabledModels,L,J,i.getModelGroups,s,N,C,F,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy,i.catalogSnapshot]),B=e.useMemo(()=>fl(V.visibleRows.length,u,s.pageSize),[V.visibleRows.length,u,s.pageSize]),le=e.useMemo(()=>V.visibleRows.slice(B.startIndex,B.endIndex),[V.visibleRows,B.startIndex,B.endIndex]),ae=e.useRef(i);ae.current=i;const E=e.useMemo(()=>({onTest:q=>void ae.current.onTestSingleModel(q),onQualify:q=>void ae.current.onQualifySingleModel(q),onSetAccessMode:(q,ve)=>{v(null),ae.current.onSetModelAccessMode(q,ve)},onRequestConfirm:(q,ve)=>{w(!1),v({modelId:q,action:ve})},onCancelConfirm:()=>v(null),onAcceptConfirm:(q,ve)=>{v(null),ve==="block"?ae.current.onSetModelAccessMode(q,"blocked"):ae.current.onToggleModel(q)},onToggleEnable:q=>{w(!1),ae.current.onToggleModel(q)}}),[]),Z=(q,ve)=>{c(Ge=>({...Ge,[q]:ve})),f(1)},X=q=>{const ve=q;c(Ge=>{const Ve=Ge.providers.includes(ve)?Ge.providers.filter(nt=>nt!==ve):[...Ge.providers,ve];return{...Ge,providers:Ve}}),f(1)},R=()=>{p(""),c(q=>({...gn,providers:[],pageSize:q.pageSize})),f(1)},ge=q=>{const ve=[...V.activeRows,...V.disabledRows].map(Ve=>Ve.id),Ge=V.activeRows.map(Ve=>Ve.id);switch(w(!1),x(null),q){case"enable_filtered":i.onEnableFilteredBulk(ve);break;case"disable_filtered":i.onDisableFilteredBulk(Ge.length>0?Ge:ve);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(Ge);break;case"qualify_visible":i.onBatchQualifyVisible(Ge);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},oe=q=>{if(w(!1),q.destructive){x(q.id);return}ge(q.id)},be=V.availableProviders.map(q=>({value:q,label:qt[q]||q,brand:q,count:V.facetCounts.providers[q]??0})),te=[{value:"all",label:"Todos",count:V.facetCounts.groups.all??0},...L.map(q=>{const ve=O.has(q.id);return{value:q.id,label:hn(q.id,J),brand:_a({platform:q.platformKey,groupId:q.id,groupLabel:q.groupName}),count:V.facetCounts.groups[q.id]??0,disabled:!q.enabled&&!ve,title:!q.enabled&&q.disabledReason?q.disabledReason:hn(q.id,J)}})],re=[{id:"state",label:"Estado",value:s.state,defaultValue:"active",onChange:q=>Z("state",q),options:[{value:"active",label:"Ativos",count:V.facetCounts.state.active},{value:"disabled",label:"Desativados",count:V.facetCounts.state.disabled},{value:"all",label:"Todos",count:V.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:s.designation,defaultValue:"all",onChange:q=>Z("designation",q),options:[{value:"all",label:"Todas",count:V.facetCounts.designation.all},{value:"auto",label:"Auto",count:V.facetCounts.designation.auto},{value:"vip",label:"VIP",count:V.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:V.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:s.quality,defaultValue:"all",onChange:q=>Z("quality",q),options:[{value:"all",label:"Todas",count:V.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:V.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:V.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:V.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:s.cost,defaultValue:"all",onChange:q=>Z("cost",q),options:[{value:"all",label:"Todos",count:V.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:V.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:V.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:V.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:V.facetCounts.cost.above_5}]}],pe=m.trim()!==""||Ql(s),Ee=a(e.Fragment,null,i.isOfflineGroups&&a("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),a("div",{className:"nm-models-actions-anchor"},a("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":g?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{v(null),w(q=>!q)}},"A\xE7\xF5es \u25BE"),g&&a("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},Xr.map((q,ve)=>a(e.Fragment,{key:q.id},ve===3||ve===6?a("div",{className:"nm-models-menu-sep"}):null,a("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":q.id,"data-destructive":q.destructive?"true":void 0,onClick:()=>oe(q)},q.label)))))),Se=S&&Xr.find(q=>q.id===S)||null,Xe=V.disabledCount>0&&s.state!=="disabled",Je=rd(V.disabledCount,s.state==="all");return a("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},a("style",{"data-models-tab-css":"true"},pd),xl(e,{dataFilterBarId:"models",searchValue:m,onSearchChange:q=>p(q),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:be,selectedProviders:s.providers,onToggleProvider:X,groupTabs:te,selectedGroup:s.group,onSelectGroup:q=>Z("group",q),facets:re,filtersOpen:b,onToggleFiltersOpen:()=>h(q=>!q),activeFacetCount:Hr(s),sortValue:s.sort,sortOptions:ed,onSortChange:q=>Z("sort",q),matchedCount:V.visibleRows.length,totalCount:V.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:pe,onClearFilters:R,trailingActions:Ee,hostIcons:k}),Q.length>0&&a("div",{className:"nm-missing-secrets-list","data-missing-secrets-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...Q.map(q=>{const ve=z[q.provider_id]||"",Ge=i.savingLocalSecretGroup===q.provider_id;return a("div",{key:q.provider_id,className:"nm-status-banner","data-tone":"warn","data-missing-secret-group":q.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--border, currentColor)",background:"var(--surface-2, transparent)"}},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},a("strong",{style:{fontSize:"13px"}},q.name),a("span",{style:{fontSize:"12px",opacity:.9}},`${q.warning||go} \xB7 ${q.models.length} modelos no cat\xE1logo`)),a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("input",{type:"password",className:"nm-input","data-paste-secret-input":q.provider_id,"aria-label":`Colar chave do grupo ${q.name}`,placeholder:"sk-...",value:ve,onChange:Ve=>H(nt=>{var De;return{...nt,[q.provider_id]:String(((De=Ve?.target)==null?void 0:De.value)??"")}}),style:{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}),a("button",{type:"button",className:"nm-btn","data-variant":"primary","data-save-secret-btn":q.provider_id,disabled:Ge||!ve.trim(),onClick:()=>{i.onSaveGroupLocalSecret&&ve.trim()&&i.onSaveGroupLocalSecret(q.provider_id,ve.trim())}},Ge?"Salvando...":"Salvar chave")))})),Se&&a("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":Se.confirmTitle||Se.label,"data-models-confirm-dialog":Se.id},a("div",{className:"nm-models-confirm-text"},a("span",{className:"nm-models-confirm-title"},Se.confirmTitle||Se.label),a("span",{className:"nm-models-confirm-desc"},Se.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),a("div",{className:"nm-models-confirm-btns"},a("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>x(null)},"Cancelar"),a("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":Se.id,onClick:()=>ge(Se.id)},"Confirmar"))),a("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},a("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},a("span",null,"Modelo"),a("span",null,"Grupo"),a("span",null,"Gasto 30 d"),a("span",null,"Lat\xEAncia"),a("span",null,"Estado"),a("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&i.models.length===0?[0,1,2,3,4].map(q=>a("div",{key:`skel-${q}`,className:"nm-models-skel-row"},a("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),a("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):le.length===0?a("div",{className:"nm-models-empty","data-models-empty":"true"},a("span",{className:"nm-models-empty-title"},i.models.length===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),a("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},pe&&a("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:R},"Limpar filtros"),V.disabledCount>0&&s.state==="active"&&a("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>Z("state","all")},"Mostrar desativados"),i.models.length===0&&i.onPullModels&&a("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var q;return void((q=i.onPullModels)==null?void 0:q.call(i))}},"Atualizar cat\xE1logo"))):le.map(q=>{const ve={row:q,confirmAction:_&&_.modelId===q.id?_.action:null,hostIcons:k,hostUI:i.hostUI,onTest:E.onTest,onQualify:E.onQualify,onSetAccessMode:E.onSetAccessMode,onRequestConfirm:E.onRequestConfirm,onCancelConfirm:E.onCancelConfirm,onAcceptConfirm:E.onAcceptConfirm,onToggleEnable:E.onToggleEnable};return n?a(r,{key:q.id,...ve}):o(ve)}),kl(e,{pagination:B,onPageChange:q=>f(q),onPageSizeChange:q=>Z("pageSize",q)}),Xe&&a("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},a("span",{className:"nm-num"},Je.text),a("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>Z("state",s.state==="all"?"active":"all")},Je.actionLabel))),j&&a("div",{className:"nm-models-source-note"},j))}}const dp=`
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
`,ja=["actual_cost","requests","total_tokens"],Qr=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function Zr(t,e){if(e==="all")return[...ja];const a=new Set(t.length>0?t:ja);if(a.has(e)){if(a.size===1)return[e];a.delete(e)}else a.add(e);return ja.filter(o=>a.has(o))}function yn(t){return t<10?`0${t}`:String(t)}function gd(t){return`${t.getFullYear()}-${yn(t.getMonth()+1)}-${yn(t.getDate())}`}function fd(){try{const t=Intl.DateTimeFormat().resolvedOptions().timeZone;if(t&&typeof t=="string")return t}catch{}return"UTC"}function Ka(t,e=new Date,a=fd()){const o=new Date(e.getTime()),n=new Date(e.getTime());let r="day";return t==="today"?r="hour":t==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:t,start_date:gd(n),end_date:gd(o),granularity:r,timezone:a}}function Yr(t){const e=xn(t.start_date),a=xn(t.end_date);if(!e||!a)return{...t};const o=Date.UTC(e.year,e.month-1,e.day),n=Date.UTC(a.year,a.month-1,a.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,l=i-(r-1)*864e5,d=s=>{const c=new Date(s);return`${c.getUTCFullYear()}-${yn(c.getUTCMonth()+1)}-${yn(c.getUTCDate())}`};return{period:t.period,start_date:d(l),end_date:d(i),granularity:t.granularity,timezone:t.timezone}}function bn(t,e,a=!0){if(typeof t!="number"||!Number.isFinite(t)||typeof e!="number"||!Number.isFinite(e)||e<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((t-e)/e*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":a?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const up=new Intl.PluralRules("pt-BR");function Ht(t){return typeof t!="number"||!Number.isFinite(t)?"\u2014":Math.round(t).toLocaleString("pt-BR")}function Ga(t,e,a){const o=typeof t=="number"&&Number.isFinite(t)?Math.abs(Math.round(t)):0;return up.select(o)==="one"&&o===1?e:a}function Mo(t,e,a){return`${Ht(t)} ${Ga(t,e,a)}`}function Tt(t){if(typeof t!="number"||!Number.isFinite(t))return"\u2014";const e=Math.abs(t),a=t<0?"-":"";return e>=1e9?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e6)}M`:e>=1e3?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)}k`:Ht(t)}function _t(t){if(typeof t!="number"||!Number.isFinite(t))return"\u2014";const e=Math.abs(t),a=e>0&&e<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:a,maximumFractionDigits:a}).format(e);return t<0?`-US$ ${o}`:`US$ ${o}`}function ei(t){return typeof t!="number"||!Number.isFinite(t)||t<0?"\u2014":t>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e3)} s`:`${Math.round(t)} ms`}function vd(t){if(!t)return"\u2014";const e=Date.parse(t);if(!Number.isFinite(e))return"\u2014";try{return new Date(e).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return t.slice(0,16).replace("T"," ")}}const hd=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function xn(t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim());return e?{year:Number(e[1]),month:Number(e[2]),day:Number(e[3])}:null}function ti(t,e){const a=xn(t),o=xn(e);if(!a||!o)return t&&e&&t===e?t:`${t} a ${e}`;const n=hd[a.month-1]||String(a.month),r=hd[o.month-1]||String(o.month);return a.year===o.year&&a.month===o.month&&a.day===o.day?`${a.day} de ${n}`:a.year===o.year&&a.month===o.month?`${a.day} a ${o.day} de ${r}`:a.year===o.year?`${a.day} de ${n} a ${o.day} de ${r}`:`${a.day} de ${n} de ${a.year} a ${o.day} de ${r} de ${o.year}`}function ht(t){var e,a,o,n;return!t||t.status!=="error"?null:xa((e=t.error)==null?void 0:e.http_status,(a=t.error)==null?void 0:a.message)?xt:(o=t.error)!=null&&o.http_status?`erro: ${t.error.http_status}`:`erro: ${((n=t.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function Wa(t){return t?t.status==="live"||t.status==="empty"?"live":t.status==="stale"?"stale":"error":"stale"}function yd(t){if(!Array.isArray(t)||t.length===0)return[];const e=new Map;for(const a of t){const o=typeof a?.status_code=="number"&&Number.isFinite(a.status_code)?a.status_code:0;let n=e.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},e.set(o,n)),n.count+=1;const r=(a?.category||a?.error_type||a?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,a!=null&&a.created_at&&(!n.latest_at||a.created_at>n.latest_at)&&(n.latest_at=a.created_at),!n.sample_message&&a!=null&&a.message&&a.message.trim()&&(n.sample_message=a.message.trim())}return Array.from(e.values()).sort((a,o)=>o.count-a.count||o.status_code-a.status_code)}function bd(t,e){if(!Array.isArray(t)||t.length===0)return[];const a=e&&typeof e=="object"?e:null;return t.map(o=>{var n;const r=a?a[String(o.id)]:void 0,i=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:null,l=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:null,d=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,s=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:i,total_cost:l,quota:d,quota_used:s,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const l=o.today_cost??-1,d=n.today_cost??-1;return d!==l?d-l:o.name.localeCompare(n.name)})}function xd(t){var e,a,o;if(!t)return[];const n=(e=t.snapshot.data)==null?void 0:e.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(a=t.trendFallback)==null?void 0:a.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function kd(t){var e;const a=(e=t?.snapshot.data)==null?void 0:e.models;return!Array.isArray(a)||a.length===0?[]:[...a].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function wd(t,e){if(!t)return"";if(e==="hour"){const o=t.match(/(\d{2}:\d{2})/);return o?o[1]:t.slice(-5)}const a=t.match(/(\d{4})-(\d{2})-(\d{2})/);return a?`${a[3]}/${a[2]}`:t}function _d(t){return t>=500?"danger":t===429||t>=400?"warn":"info"}function cp(t){const e=t.toLowerCase();return e==="active"?"ok":e==="inactive"||e==="disabled"?"warn":e==="revoked"||e==="expired"?"danger":"neutral"}function Ao(t,e){var a;const o=e.state==="live"?"ok":e.state==="stale"?"warn":"danger",n=e.label||(e.state==="live"?"Ao vivo":e.state==="stale"?e.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=yo(e.updatedAt),i=(a=e.hostUI)==null?void 0:a.RelativeTime,l=e.updatedAt&&typeof i=="function"&&r!==null?t.createElement(i,{timestamp:r}):e.updatedAt?`atualizado ${Yo(e.updatedAt)}`:null;return t.createElement("span",{className:"ut-meta","data-state":e.state,title:e.source},t.createElement("span",{className:"ut-meta-status"},t.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),t.createElement("span",null,n)),l?t.createElement("span",{className:"nm-num"},l):null)}function ai(t,e,a){return`usage_above_fold_v1:${t}:${e}:${a}`}function ua(t,e){return{status:"empty",data:e,fetched_at:null,source:"none",route:t}}function pp(t){let e=0,a=0,o=0,n=0,r=0,i=0,l=0,d=0,s=0;for(const c of t){const m=Number(c.cache_creation_tokens||0),p=Number(c.cache_read_tokens||0);e+=Number(c.requests||0),a+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=m,r+=p,i+=m+p,l+=Number(c.total_tokens||0),d+=Number(c.cost||0),s+=Number(c.actual_cost??c.cost??0)}return{total_requests:e,total_input_tokens:a,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:l,total_cost:d,total_actual_cost:s,average_duration_ms:0}}function oi(t,e,a){var o,n,r;const i=a?.now||new Date,l=Ka(e,i,a?.timezone),d=a?.granularity||l.granularity,s=is(t,{start_date:l.start_date,end_date:l.end_date,timezone:l.timezone}),c=ss(t,ai(e,l.start_date,l.end_date));if(!s&&!(c!=null&&c.data))return null;const m=s?.points||[],p=s?.fetched_at||c?.fetched_at||i.toISOString(),u=((o=c?.data)==null?void 0:o.stats)??(m.length>0?pp(m):null),f=((n=c?.data)==null?void 0:n.previousStats)??null,b=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:e,granularity:d,range:l,stats:{status:u?"stale":"empty",data:u,fetched_at:p,source:"cache",route:"cache:shared"},previousStats:f?{status:"stale",data:f,fetched_at:p,source:"cache",route:"cache:shared"}:null,snapshot:{status:m.length>0||b.length>0?"stale":"empty",data:{generated_at:p,start_date:l.start_date,end_date:l.end_date,granularity:d,trend:m,models:b},fetched_at:p,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:ua("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:ua("lazy:api_keys_usage",{stats:{}}),errors:ua("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:ua("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function ni(t,e,a){var o;const n=a?.now||new Date,r=Ka(e,n,a?.timezone),i=Yr(r),l=a?.granularity||r.granularity,d=a?.mcpClient||Ft(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>n.getTime()}),s={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=uo(n.getTime()),[m,p,u]=await Promise.all([d.getUsageStats({...s,todayDateKey:c}),d.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:a?.maxConcurrency??6,todayDateKey:c}),d.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),f=((o=p.data)==null?void 0:o.trend)||[],b=p.status==="error"?"error":p.status==="stale"?"stale":f.length>0?"live":"empty",h={status:b,data:b==="error"?null:{generated_at:p.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:l,trend:f,models:[]},fetched_at:p.fetched_at||m.fetched_at,source:p.source,route:"mcp:user_get_usage_stats(above_fold)",error:b==="error"?p.error:void 0};return(m.data||u.data)&&Yn(a?.storage,ai(e,r.start_date,r.end_date),{stats:m.data,previousStats:u.data},m.fetched_at||p.fetched_at||n.toISOString(),"mcp:above_fold"),{period:e,granularity:l,range:r,stats:m,previousStats:u,snapshot:h,trendFallback:null}}async function ri(t,e,a){var o,n,r,i,l,d,s;const c=a?.now||new Date,m=a?.mcpClient||Ft(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>c.getTime()}),p={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[u,f]=await Promise.all([m.fetchPaginatedUsageLogs({...p,pageSize:100,maxPages:a?.maxLogPages??5}),m.listApiKeys({page:1,page_size:100})]),b=((o=u.data)==null?void 0:o.byModel)||[],h={},g=((n=u.data)==null?void 0:n.byApiKey)||{};for(const[S,x]of Object.entries(g))h[S]={api_key_id:Number(S),today_actual_cost:x.actual_cost,total_actual_cost:x.actual_cost};const w={status:f.status==="error"?"error":Object.keys(h).length>0?u.status==="stale"?"stale":"live":"empty",data:f.status==="error"?null:{stats:h},fetched_at:u.fetched_at||f.fetched_at,source:u.source,route:"mcp:user_list_usage",error:f.status==="error"?f.error:void 0},_={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:u.fetched_at||f.fetched_at,source:u.source,route:"mcp:unavailable"},v=u.status==="error"?{status:"error",data:null,fetched_at:u.fetched_at,source:u.source,route:u.route,error:u.error}:{status:u.status,data:{items:((r=u.data)==null?void 0:r.items)||[],total:((i=u.data)==null?void 0:i.total)||0,page:1,page_size:((l=u.data)==null?void 0:l.pageSize)||100,pages:((d=u.data)==null?void 0:d.pagesFetched)||1},fetched_at:u.fetched_at,source:u.source,route:u.route,error:u.error};return{models:b,apiKeys:f,apiKeysUsage:w,errors:_,logs:v,logsNotice:((s=u.data)==null?void 0:s.notice)??null,fetchedAt:u.fetched_at||f.fetched_at||c.toISOString()}}async function ii(t,e,a){var o,n,r,i,l;const d=a?.now||new Date,s=Ka(e,d,a?.timezone),c=Yr(s),m=a?.granularity||s.granularity,p={start_date:s.start_date,end_date:s.end_date,timezone:s.timezone},[u,f,b]=await Promise.all([t.getUsageStats(p),t.getDashboardSnapshotV2({...p,granularity:m,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),t.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let h=null;f.status!=="error"&&(!Array.isArray((o=f.data)==null?void 0:o.trend)||f.data.trend.length===0)&&(h=await t.getDashboardTrend({...p,granularity:m}));const g=(r=(n=f.data)==null?void 0:n.trend)!=null&&r.length?f.data.trend:(i=h?.data)==null?void 0:i.trend;return m==="day"&&Array.isArray(g)&&g.length>0&&Zn(a?.storage,g,{timezone:s.timezone},f.fetched_at||h?.fetched_at||d.toISOString(),f.route),(u.data||b.data)&&Yn(a?.storage,ai(e,s.start_date,s.end_date),{stats:u.data,previousStats:b.data,models:((l=f.data)==null?void 0:l.models)||[]},u.fetched_at||f.fetched_at||d.toISOString(),"rest:above_fold"),{period:e,granularity:m,range:s,stats:u,previousStats:b,snapshot:f,trendFallback:h}}async function si(t,e){var a;const o={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[n,r,i]=await Promise.all([t.listApiKeys({page:1,page_size:100}),t.listUsageErrors({...o,page:1,page_size:100}),t.listUsage({...o,page:1,page_size:100})]);let l;const d=Array.isArray((a=n.data)==null?void 0:a.items)?n.data.items.map(s=>s.id).filter(s=>typeof s=="number"&&Number.isFinite(s)):[];return d.length>0?l=await t.getApiKeysUsage(d):l={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:l,errors:r,logs:i,logsNotice:null,fetchedAt:l.fetched_at||i.fetched_at||r.fetched_at}}async function mp(t,e,a){const o=Ka(e,a?.now,a?.timezone),[n,r]=await Promise.all([ii(t,e,a),si(t,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function gp(t,e,a){var o;const n=a?.now||new Date,r=Ka(e,n,a?.timezone),i=a?.mcpClient||Ft(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>n.getTime()}),[l,d]=await Promise.all([ni(t,e,{granularity:a?.granularity,now:n,timezone:a?.timezone,mcpClient:i,storage:a?.storage,maxConcurrency:a?.maxConcurrency}),ri(t,r,{now:n,mcpClient:i,storage:a?.storage,maxLogPages:a?.maxLogPages})]),s=((o=l.snapshot.data)==null?void 0:o.trend)||[],c=d.models,m=l.snapshot.status==="error"&&d.logs.status==="error"?"error":l.snapshot.status==="stale"||d.logs.status==="stale"?"stale":s.length>0||c.length>0?"live":"empty",p={status:m,data:m==="error"?null:{generated_at:l.snapshot.fetched_at||d.fetchedAt||n.toISOString(),start_date:l.range.start_date,end_date:l.range.end_date,granularity:l.granularity,trend:s,models:c},fetched_at:l.snapshot.fetched_at||d.fetchedAt||l.stats.fetched_at,source:l.snapshot.source!=="none"?l.snapshot.source:d.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:m==="error"?l.snapshot.error||d.logs.error:void 0};return{period:l.period,granularity:l.granularity,range:l.range,stats:l.stats,previousStats:l.previousStats,snapshot:p,trendFallback:null,apiKeys:d.apiKeys,apiKeysUsage:d.apiKeysUsage,errors:d.errors,logs:d.logs,logsNotice:d.logsNotice,belowFoldLoaded:!0}}function Sd(t){const e=t?.react,a=zr(e),o=ul(e);return function(n){var r,i,l,d,s,c,m,p,u,f,b;const{token:h,loadToken:g,hostUI:w=null,apiClient:_,mcpClient:v,storage:S,now:x}=n,k=x||(()=>new Date),[y,N]=e.useState("7d"),[M,C]=e.useState(null),[$,j]=e.useState(()=>[...ja]),[T,F]=e.useState(()=>oi(S,"7d",{now:k()})),[G,z]=e.useState(!1),[H,P]=e.useState(!1),[Q,O]=e.useState(()=>typeof IntersectionObserver>"u"),L=e.useRef(null),J=e.useRef(0),V=M||(y==="today"?"hour":"day"),B=e.useCallback(async()=>h&&h.trim()?h.trim():g?g():null,[h,g]),le=e.useRef(null);le.current?_&&le.current!==_&&(le.current=_):le.current=_||ha(t,{getToken:B,storage:S}),e.useEffect(()=>{if(Q)return;if(typeof IntersectionObserver>"u"){O(!0);return}const W=L.current;if(!W)return;const Fe=new IntersectionObserver(Re=>{Re.some(Ie=>Ie.isIntersecting)&&(O(!0),Fe.disconnect())},{rootMargin:"120px 0px"});return Fe.observe(W),()=>Fe.disconnect()},[Q]);const ae=e.useCallback(async(W,Fe)=>{P(!0);try{let Re;if(!_&&(v||Pt(await B()))){const Ie=v?null:await B();Re=await ri(t,W,{now:k(),getToken:()=>Ie,mcpClient:v,storage:S})}else if(le.current)Re=await si(le.current,W);else return;if(J.current!==Fe)return;F(Ie=>{var Ct;if(!Ie)return Ie;const Ze=((Ct=Ie.snapshot.data)==null?void 0:Ct.models)||[],We=Re.models.length>0?Re.models:Ze,pt=Ie.snapshot.data?{...Ie.snapshot.data,models:We}:We.length>0?{generated_at:Re.fetchedAt||k().toISOString(),start_date:Ie.range.start_date,end_date:Ie.range.end_date,granularity:Ie.granularity,trend:[],models:We}:null;return{...Ie,snapshot:{...Ie.snapshot,data:pt},apiKeys:Re.apiKeys,apiKeysUsage:Re.apiKeysUsage,errors:Re.errors,logs:Re.logs,logsNotice:Re.logsNotice,belowFoldLoaded:!0}})}finally{J.current===Fe&&P(!1)}},[_,v,B,S]),E=e.useCallback(async(W,Fe)=>{const Re=++J.current,Ie=k(),Ct=oi(S,W,{granularity:Fe,now:Ie});Ct&&F(Ct),z(!0);try{let Ze;if(!_&&(v||Pt(await B()))){const We=v?null:await B();Ze=await ni(t,W,{granularity:Fe,now:Ie,getToken:()=>We,mcpClient:v,storage:S})}else if(le.current)Ze=await ii(le.current,W,{granularity:Fe,now:Ie,storage:S});else return;if(J.current!==Re)return;F(We=>({period:Ze.period,granularity:Ze.granularity,range:Ze.range,stats:Ze.stats,previousStats:Ze.previousStats,snapshot:Ze.snapshot,trendFallback:Ze.trendFallback,apiKeys:We!=null&&We.belowFoldLoaded&&We.period===Ze.period?We.apiKeys:ua("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:We!=null&&We.belowFoldLoaded&&We.period===Ze.period?We.apiKeysUsage:ua("lazy:api_keys_usage",{stats:{}}),errors:We!=null&&We.belowFoldLoaded&&We.period===Ze.period?We.errors:ua("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:We!=null&&We.belowFoldLoaded&&We.period===Ze.period?We.logs:ua("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:We!=null&&We.belowFoldLoaded&&We.period===Ze.period?We.logsNotice:null,belowFoldLoaded:!1})),Q&&ae(Ze.range,Re)}finally{J.current===Re&&z(!1)}},[_,v,B,S,Q,ae]);e.useEffect(()=>{E(y,V)},[y,V,E]),e.useEffect(()=>{!Q||!T||T.belowFoldLoaded||H||ae(T.range,J.current)},[Q,T?.range.start_date,T?.range.end_date,T?.belowFoldLoaded,H,ae]);const Z=W=>{N(W==="today"||W==="30d"?W:"7d"),C(null)},X=T?.stats||null,R=((r=T?.previousStats)==null?void 0:r.data)||null,ge=T?.snapshot||null,oe=X?.data||null,be=xd(T),te=kd(T),re=bd((i=T?.apiKeys.data)==null?void 0:i.items,(l=T?.apiKeysUsage.data)==null?void 0:l.stats),pe=yd((d=T?.errors.data)==null?void 0:d.items),Ee=e.useMemo(()=>{var W;return oo(((W=T?.logs.data)==null?void 0:W.items)||[])},[(s=T?.logs.data)==null?void 0:s.items]),Se=ht(X)||ht(ge),Xe=Se?"error":Wa(X||ge),Je=X?.fetched_at||ge?.fetched_at||null,q=uo(k().getTime()),ve=w!=null&&w.Tabs?e.createElement(w.Tabs,{items:Qr.map(W=>({id:W.id,label:W.label})),value:y,onChange:Z,variant:"segmented"}):e.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...Qr.map(W=>e.createElement("button",{key:W.id,type:"button",role:"tab","aria-selected":y===W.id,className:"nm-seg-btn","data-active":y===W.id?"true":"false",onClick:()=>Z(W.id)},W.label))),Ge=e.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h3",{className:"nm-shell-title"},"Uso"),Se?e.createElement("span",{className:"nm-pill","data-tone":"danger"},Se):null),Ao(e,{source:"Sub2API",updatedAt:Je,state:Xe,label:Se||void 0,revalidating:G&&Xe==="stale",hostUI:w})),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},ve,e.createElement("button",{type:"button",className:"nm-btn",disabled:G,onClick:()=>void E(y,V)},G?"Atualizando\u2026":"Atualizar"))),Ve=oe&&typeof oe.total_cache_tokens=="number"?oe.total_cache_tokens:oe&&(typeof oe.total_cache_creation_tokens=="number"||typeof oe.total_cache_read_tokens=="number")?(oe.total_cache_creation_tokens||0)+(oe.total_cache_read_tokens||0):null,nt=G&&!T?sa(e,{count:4,height:76}):e.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},e.createElement("div",{className:"ut-summary-hero"},e.createElement("div",null,e.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),e.createElement("div",{className:"ut-summary-cost"},_t(oe?.total_actual_cost)),e.createElement("div",{className:"ut-summary-sub"},oe&&typeof oe.total_cost=="number"?`Pre\xE7o de tabela: ${_t(oe.total_cost)}`:T?`Janela ${ti(T.range.start_date,T.range.end_date)}`:"Sem leitura no per\xEDodo")),T?e.createElement("span",{className:"ut-strip-sub"},ti(T.range.start_date,T.range.end_date)):null),e.createElement("div",{className:"ut-summary-strip"},e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),e.createElement("span",{className:"ut-strip-val"},Ht(oe?.total_requests)),e.createElement("span",{className:"ut-strip-sub"},X?.status==="stale"?"Cache local":"Chamadas contabilizadas")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Tokens"),e.createElement("span",{className:"ut-strip-val"},Tt(oe?.total_tokens)),e.createElement("span",{className:"ut-strip-sub"},oe?`Entrada ${Tt(oe.total_input_tokens)}, sa\xEDda ${Tt(oe.total_output_tokens)}, cache ${Tt(Ve)}`:"Entrada, sa\xEDda e cache")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),e.createElement("span",{className:"ut-strip-val"},ei(oe?.average_duration_ms)),e.createElement("span",{className:"ut-strip-sub"},X?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),De=ht(ge)||ht(T?.trendFallback),I=$.length===ja.length,se=$.length===1,he=$[0]||"actual_cost",ye=oe&&typeof oe.total_actual_cost=="number"?oe.total_actual_cost:be.reduce((W,Fe)=>W+Number(Fe.actual_cost||0),0),je=oe&&typeof oe.total_requests=="number"?oe.total_requests:be.reduce((W,Fe)=>W+Number(Fe.requests||0),0),ke=oe&&typeof oe.total_tokens=="number"?oe.total_tokens:be.reduce((W,Fe)=>W+Number(Fe.total_tokens||0),0),Le=bn(ye,R?.total_actual_cost,!0),He=bn(je,R?.total_requests,!1),Ke=bn(ke,R?.total_tokens,!1),K={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:_t(ye),deltaLabel:Le.label,deltaTone:Le.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:_t},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Ht(je),deltaLabel:He.label,deltaTone:He.tone,tone:"info",formatValue:Ht},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:Tt(ke),deltaLabel:Ke.label,deltaTone:Ke.tone,tone:"ok",formatValue:Tt}},D=$.map(W=>K[W]),ne=be.map(W=>{const Fe=wd(W.date,V),Re=V==="day"&&String(W.date||"").slice(0,10)===q;return{id:W.date,label:Fe,tooltipTitle:Re?`${Fe} (hoje, parcial)`:Fe,isPartialToday:Re,values:{actual_cost:Number(W.actual_cost||0),requests:Number(W.requests||0),total_tokens:Number(W.total_tokens||0)},formattedValues:{actual_cost:_t(W.actual_cost),requests:Ht(W.requests),total_tokens:Tt(W.total_tokens)}}}),me=W=>he==="requests"?Ht(W):he==="total_tokens"?Tt(W):_t(W),de=be.map(W=>{const Fe=wd(W.date,V),Re=V==="day"&&String(W.date||"").slice(0,10)===q,Ie=he==="requests"?W.requests:he==="total_tokens"?W.total_tokens:W.actual_cost;return{id:W.date,label:Fe,value:Ie,isPartialToday:Re,tooltipTitle:Re?`${Fe} (hoje, parcial)`:Fe,tooltipValue:me(Ie),tooltipSub:`${Tt(W.total_tokens)} ${Ga(W.total_tokens,"token","tokens")}, ${Mo(W.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Ce=e.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":se?"single":"multiples","data-selected-metrics":$.join(",")},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),e.createElement("span",{className:"nm-pill"},V==="hour"?"por hora":"por dia"),De?e.createElement("span",{className:"nm-pill","data-tone":"danger"},De):null),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},e.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":I?"true":"false","aria-pressed":I,onClick:()=>j(W=>Zr(W,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(W=>{const Fe=!I&&$.includes(W.id);return e.createElement("button",{key:W.id,type:"button",className:"nm-seg-btn","data-metric-chip":W.id,"data-active":Fe?"true":"false","aria-pressed":Fe,onClick:()=>j(Re=>Zr(Re,W.id))},W.label)})),e.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(W=>e.createElement("button",{key:W.id,type:"button",className:"nm-seg-btn","data-granularity-btn":W.id,"data-active":V===W.id?"true":"false",onClick:()=>C(W.id)},W.label))))),De?Mt(e,{title:`Falha ao carregar tend\xEAncia (${De})`,description:((c=ge?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:w}):G&&be.length===0?sa(e,{count:3,height:68}):be.length>0?se?e.createElement(a,{points:de,width:680,height:160,tone:he==="actual_cost"?"accent":he==="requests"?"info":"ok",accentColor:he==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",ariaLabel:`Gr\xE1fico de tend\xEAncia de ${K[he].label}`}):e.createElement(o,{series:D,points:ne,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Mt(e,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:w})),Oe=!Q||H&&!(T!=null&&T.belowFoldLoaded),ut=e.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),T!=null&&T.logsNotice?e.createElement("span",{className:"nm-pill"},T.logsNotice):null),Ao(e,{source:"snapshot-v2",updatedAt:ge?.fetched_at||null,state:Wa(ge),label:ht(ge)||void 0,hostUI:w})),Oe&&te.length===0?sa(e,{count:4,height:32}):ht(ge)?Mt(e,{title:`Ranking indispon\xEDvel (${ht(ge)})`,description:(m=ge?.error)==null?void 0:m.message,hostUI:w}):te.length===0?Mt(e,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:w}):sn(e,{items:te.slice(0,12).map(W=>({id:W.model,label:W.model,leading:tt(e,{model:W.model,size:16,hostUI:w}),value:W.actual_cost>0?W.actual_cost:W.requests,valueLabel:`${_t(W.actual_cost)} (${Mo(W.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Tt(W.total_tokens)} ${Ga(W.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:"Ranking de modelos por custo cobrado"})),rt=ht(T?.apiKeys)||ht(T?.apiKeysUsage),Kt=e.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},e.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Chaves de API"),rt?e.createElement("span",{className:"nm-pill","data-tone":"danger"},rt):null),Ao(e,{source:"api-keys-usage",updatedAt:T?.apiKeysUsage.fetched_at||T?.apiKeys.fetched_at||null,state:rt?"error":Wa(T?.apiKeys),label:rt||void 0,hostUI:w})),Oe&&re.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},sa(e,{count:3,height:34})):ht(T?.apiKeys)?e.createElement("div",{style:{padding:"0 16px 16px"}},Mt(e,{title:`Chaves indispon\xEDveis (${ht(T?.apiKeys)})`,description:(p=T?.apiKeys.error)==null?void 0:p.message,hostUI:w})):re.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},Mt(e,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:w})):e.createElement("div",{style:{width:"100%",overflowX:"auto"}},e.createElement("table",{className:"nm-table"},e.createElement("thead",null,e.createElement("tr",null,e.createElement("th",null,"Chave"),e.createElement("th",null,"Status"),e.createElement("th",null,"Hoje"),e.createElement("th",null,"Acumulado"),e.createElement("th",null,"Cota"),e.createElement("th",null,"\xDAltimo uso"))),e.createElement("tbody",null,...re.map(W=>{const Fe=W.quota!==null&&W.quota>0?`${_t(W.quota_used)} / ${_t(W.quota)}`:W.quota===0?"ilimitada":"\u2014";return e.createElement("tr",{key:W.id},e.createElement("td",null,e.createElement("div",{style:{fontWeight:600}},W.name),W.group_name?e.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},W.group_name):null),e.createElement("td",null,e.createElement("span",{className:"nm-pill","data-tone":cp(W.status)},W.status)),e.createElement("td",{className:"nm-num"},_t(W.today_cost)),e.createElement("td",{className:"nm-num"},_t(W.total_cost)),e.createElement("td",{className:"nm-num"},Fe),e.createElement("td",{className:"nm-num"},vd(W.last_used_at)))}))))),St=ht(T?.errors),Gt=e.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),St?e.createElement("span",{className:"nm-pill","data-tone":"danger"},St):null),Ao(e,{source:"/usage/errors",updatedAt:T?.errors.fetched_at||null,state:Wa(T?.errors),label:St||void 0,hostUI:w})),Oe&&pe.length===0?sa(e,{count:3,height:32}):St?Mt(e,{title:`Falha ao consultar erros (${St})`,description:((u=T?.errors.error)==null?void 0:u.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(f=T?.errors.error)==null?void 0:f.message,hostUI:w}):pe.length===0?Mt(e,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:w}):e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...pe.map(W=>{const Fe=Object.entries(W.categories).sort((Re,Ie)=>Ie[1]-Re[1]).map(([Re,Ie])=>`${Re} (${Ie})`).join(", ");return e.createElement("div",{key:W.status_code,className:"nm-list-row",style:{padding:"8px 0"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("span",{className:"nm-pill","data-tone":_d(W.status_code)},`HTTP ${W.status_code}`),e.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},Fe)),W.sample_message?e.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},W.sample_message):null),qa(e,{kind:"custom",label:Ga(W.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Ht(W.count),tone:_d(W.status_code)}))}))),ft=ht(T?.logs),lt=Ee.totals.attributed_requests>0,Et=e.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Por agente"),e.createElement("span",{className:"nm-pill nm-mono"},`${$a}<slug>`),T!=null&&T.logsNotice?e.createElement("span",{className:"nm-pill"},T.logsNotice):null,ft?e.createElement("span",{className:"nm-pill","data-tone":"danger"},ft):null),Ao(e,{source:"/usage",updatedAt:T?.logs.fetched_at||null,state:Wa(T?.logs),label:ft||void 0,hostUI:w})),Oe&&!lt?sa(e,{count:3,height:32}):ft?Mt(e,{title:`Logs de uso indispon\xEDveis (${ft})`,description:(b=T?.logs.error)==null?void 0:b.message,hostUI:w}):lt?e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},sn(e,{items:Ee.agents.map(W=>{const Fe=W.agent!==ea;return{id:W.agent,label:W.agent,value:W.actual_cost>0?W.actual_cost:W.requests,valueLabel:`${_t(W.actual_cost)} (${Mo(W.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Tt(W.tokens.total)} ${Ga(W.tokens.total,"token","tokens")}, p50 ${ei(W.duration_ms.p50)}`,tone:Fe?"accent":"info"}}),ariaLabel:"Consumo agrupado por agente"})):Mt(e,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:Ee.totals.unattributed_requests>0?`${Mo(Ee.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${Ee.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${$a}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${$a}<slug>" neste per\xEDodo.`,hostUI:w}));return e.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":y},e.createElement("style",{"data-usage-tab-css":"true"},dp),Ge,nt,Ce,e.createElement("div",{ref:L,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":Q?"true":"false","data-below-fold-loaded":T!=null&&T.belowFoldLoaded?"true":"false"},e.createElement("div",{className:"ut-grid2"},ut,Gt),Kt,Et))}}const To=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),li=`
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
  --nm-ok: var(--green-11, ${To.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${To.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${To.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${To.info});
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
`,kn=40;function Cd(t){var e;const a=Math.max(1,t.limit??kn),o=t.usageByModel||{},n=t.liveProbes||{},r=wa(),i=t.groups&&Object.keys(t.groups).length>0?t.groups:zt(),l={};for(const[p,u]of Object.entries(n))(u?.status==="ok"||u?.status==="error")&&(l[p]={status:u.status,latency:u.latency,errorMsg:u.errorMsg});const d=ia({catalogModels:t.catalogModels||[],groups:i,usageByModel:o,usageSampleSize:t.usageSampleSize||0,liveProbes:l,tier:"geral",avoidFree:!r.forceFree,policy:r}),s=new Map,c=new Map;for(const p of d.models||[])p!=null&&p.model&&(s.set(p.model,typeof p.score=="number"?p.score:0),c.set(p.model,typeof p.calls=="number"?p.calls:0));const m={};for(const[p,u]of Object.entries(t.groupModelsMap)){const f=Array.from(new Set((u||[]).filter(Boolean))),b=(e=i[p])==null?void 0:e.defaultModel,h=f.map(g=>{var w;const _=g.toLowerCase(),v=l[g],S=c.get(g)??Number(((w=o[g])==null?void 0:w.calls)||0),x=Uo(g,"tier2_balanced"),k=s.get(g)??x.capability+x.tierMatch,y=_.includes(":free")||_.includes("-free")||_.endsWith("free");let N=k;return b&&g===b&&(N+=80),v?.status==="ok"?N+=200:v?.status==="error"&&(N-=150),S>0&&(N+=Math.min(60,Math.log10(S+1)*20)),y&&!r.forceFree&&(N-=40),{mid:g,priority:N,calls:S}});h.sort((g,w)=>w.priority!==g.priority?w.priority-g.priority:w.calls!==g.calls?w.calls-g.calls:g.mid.localeCompare(w.mid)),m[p]=h.slice(0,a).map(g=>g.mid)}return m}const fp=`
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
`,Va={openai:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...t},t.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),t.h("polyline",{points:"2 17 12 22 22 17"}),t.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("rect",{x:3,y:3,width:7,height:7,rx:1}),t.h("rect",{x:14,y:3,width:7,height:7,rx:1}),t.h("rect",{x:14,y:14,width:7,height:7,rx:1}),t.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),t.h("polyline",{points:"7 10 12 15 17 10"}),t.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("circle",{cx:11,cy:11,r:8}),t.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("polyline",{points:"20 6 9 17 4 12"})),cross:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("line",{x1:18,y1:6,x2:6,y2:18}),t.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"9 18 15 12 9 6"})),external:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),t.h("polyline",{points:"15 3 21 3 21 9"}),t.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),t.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("rect",{x:2,y:4,width:20,height:16,rx:2}),t.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...t},t.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),t.h("circle",{cx:12,cy:7,r:4})),filter:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),t.h("line",{x1:12,y1:2,x2:12,y2:12}))},vp=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],hp="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),wn={nexusmind_openai:{id:"nexusmind_openai",platformKey:"openai",groupName:"Saldo OpenAI",displayName:"NexusMind OpenAI",defaultKey:"",defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,accentColor:"#10a37f",logoKey:"openai"},nexusmind_anthropic:{id:"nexusmind_anthropic",platformKey:"anthropic",groupName:"Saldo Claude",displayName:"NexusMind Anthropic",defaultKey:"",defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,accentColor:"#d97706",logoKey:"claude"},nexusmind_antigravity:{id:"nexusmind_antigravity",platformKey:"antigravity",groupName:"Antigravity-Saldo",displayName:"NexusMind Anti-Gravity",defaultKey:"",defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,accentColor:"#0284c7",logoKey:"gemini"},nexusmind_grok:{id:"nexusmind_grok",platformKey:"grok",groupName:"Grok",displayName:"NexusMind Grok",defaultKey:"",defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,accentColor:"#a855f7",logoKey:"grok"}},di=["/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let ca=null;async function pa(t,e){var a,o,n;if(!e)return"";if(typeof((a=t?.host)==null?void 0:a.readFile)=="function")for(const r of di)try{const i=await t.host.readFile(r);if(!i)continue;const l=typeof i=="string"?i:new TextDecoder().decode(i),d=JSON.parse(l),s=d?.[e],c=s&&typeof s.key=="string"?s.key:"";if(c)return c}catch{}if(typeof((o=t?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!ca||r-ca.ts>6e4){const d=["import os, json","for p in [os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let s="";await(await t.host.spawn("python",{args:[d],onStdout:m=>{s+=m}})).exited;const c=s.trim()?JSON.parse(s.trim()):null;c&&typeof c=="object"&&(ca={ts:r,data:c})}const i=(n=ca?.data)==null?void 0:n[e],l=i&&typeof i.key=="string"?i.key:"";if(l)return l}catch{}return""}let zo=ar();function Nd(){return zo}function zt(){return or(zo)}function ui(t){if(!(!Array.isArray(t)||t.length===0)){zo=t;for(const e of t){const a=wn[e.id];a&&e.defaultKey&&(a.defaultKey=e.defaultKey)}}}async function Ha(t){var e,a;const o={};if(typeof((e=t?.host)==null?void 0:e.readFile)=="function")for(const n of di)try{const r=await t.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),l=JSON.parse(i);if(l&&typeof l=="object")for(const[d,s]of Object.entries(l)){const c=s&&typeof s.key=="string"?s.key:"";c&&!o[d]&&(o[d]=c)}}catch{}if(Object.keys(o).length===0&&typeof((a=t?.host)==null?void 0:a.spawn)=="function")try{if(await pa(t,"nexusmind_openai"),ca!=null&&ca.data)for(const[n,r]of Object.entries(ca.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function Md(t){const e=await Ha(t).catch(()=>({}));for(const a of Object.values(wn))try{a.defaultKey=e[a.id]||await pa(t,a.id)}catch{}zo=zo.map(a=>{const o=e[a.id]||a.defaultKey;return o&&o!==a.defaultKey?{...a,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:a})}const Ad=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),Td=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function Jt(t,e){if(!t)return[];if(Array.isArray(t.groups)&&t.groups.length>0)return t.groups;const a=typeof t=="string"?t:t.id||"",o=a.toLowerCase();if(!o)return[];const n=e||zt(),r=[];if(o.includes("grok")&&r.push("nexusmind_grok"),o.includes("gemini")){const i=Object.values(n).find(l=>l?.platformKey==="gemini"||l?.id==="nexusmind_gemini");i&&!r.includes(i.id)&&r.push(i.id),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")}return(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&(r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")),o.includes("claude")&&(Td.has(a)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"):Ad.has(a)||o.includes("2025")||o.includes("mythos")?r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"):(r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&(r.includes("nexusmind_openai")||r.push("nexusmind_openai")),r.length===0&&r.push("nexusmind_openai"),r}const yp=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:co,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];function bp(t){var e,a,o;const n=t.react,r=n.createElement;Md(t);function i({isSettingsCard:b=!1}){const[h,g]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[w,_]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[v,S]=n.useState(()=>On("/user/profile","user_profile")),[x,k]=n.useState(()=>On("/usage/dashboard/stats","dashboard_stats")),[y,N]=n.useState(null),M=v.data;x.data;const[C,$]=n.useState(!1),[j,T]=n.useState(""),[F,G]=n.useState(""),[z,H]=n.useState(()=>{try{const U=localStorage.getItem("nexusmind_cached_models");return U?JSON.parse(U):[]}catch{return[]}}),[P,Q]=n.useState(()=>{try{const U=localStorage.getItem("nexusmind_disabled_models");return U?JSON.parse(U):[]}catch{return[]}}),[O,L]=n.useState({}),[J,V]=n.useState({}),[B,le]=n.useState(nl),[ae,E]=n.useState(null),Z=n.useMemo(()=>en(t),[t]),X=n.useMemo(()=>cl(),[]),[R,ge]=n.useState(!1),[oe,be]=n.useState(()=>Zt()),[te,re]=n.useState(()=>nn()),[pe,Ee]=n.useState(()=>Rt()),[Se,Xe]=n.useState(()=>Ia()),[Je,q]=n.useState(()=>ko()),[ve,Ge]=n.useState({}),[Ve,nt]=n.useState(0),[De,I]=n.useState({});n.useRef(new Set);const se=n.useMemo(()=>Vl(t),[]),he=n.useMemo(()=>Ll(t),[]),[ye,je]=n.useState(()=>({status:"empty",data:Nd(),fetched_at:null,source:"none",route:"/groups/available"})),[ke,Le]=n.useState(()=>sr()),[He,Ke]=n.useState({}),[K,D]=n.useState(null),ne=n.useMemo(()=>Ms(t,{getToken:()=>ba(t),getLocalKeys:()=>Ha(t).catch(()=>({}))}),[]);n.useEffect(()=>{const U=ne.subscribe(ee=>{if(ee.snapshot&&(Le(ee.snapshot),ee.snapshot.groups.length>0)){const Y=ho(ee.snapshot.groups);ui(Y),je({status:"live",data:Y,fetched_at:ee.snapshot.synced_at,source:ee.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})}ee.banner&&Te({type:"success",text:ee.banner})});return w?ne.startAutoRefresh():ne.stopAutoRefresh(),()=>{U(),ne.stopAutoRefresh()}},[ne,w]);const me=async(U,ee)=>{const Y=String(ee??He[U]??"").trim();if(!Y){Te({type:"error",text:"Cole a chave sk-... do grupo antes de salvar."});return}D(U);try{t.host&&t.host.spawn&&await t.host.spawn("python",{args:[`
import json, os, sys
provider_id = sys.argv[1]
secret = sys.argv[2]
auth_path = os.path.expanduser("~/.buzz/.pi/auth.json")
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
data[provider_id] = {"type": "api_key", "key": secret}
tmp_path = auth_path + ".tmp"
with open(tmp_path, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)
os.chmod(tmp_path, 0o600)
os.replace(tmp_path, auth_path)
os.chmod(auth_path, 0o600)
`,U,Y]}),Ke(xe=>{const _e={...xe};return delete _e[U],_e});const ue=await ne.notifyKeyChanged();ue.banner?Te({type:"success",text:ue.banner}):Te({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(ue){Te({type:"error",text:`Erro ao salvar chave local: ${ue?.message||"falha desconhecida"}`})}finally{D(null)}},de=n.useMemo(()=>Array.isArray(ye.data)&&ye.data.length>0?ye.data:ar(),[ye.data]),Ce=n.useMemo(()=>or(de),[de]),Oe=n.useMemo(()=>de.some(U=>U.isOfflineFallback),[de]),ut=n.useMemo(()=>Us(t,Ce),[Ce]),rt=n.useMemo(()=>Cl(t),[]),Kt=n.useMemo(()=>Gs(t,Ce),[Ce]),St=n.useMemo(()=>_l(t,Ce),[Ce]),Gt=n.useMemo(()=>pl(n),[]),ft=n.useMemo(()=>Dl(t),[]),lt=n.useMemo(()=>Sd(t),[]),Et=n.useMemo(()=>md(t),[]);n.useEffect(()=>{w&&Fo(t).then(U=>{if(U&&typeof U=="object"){const ee=Object.keys(U.open_circuits||{}).length+Object.keys(U.open_provider_circuits||{}).length;E({ok:!!U.online,status:U.online?"online":"offline",openCircuits:ee})}}).catch(()=>{})},[w]),n.useEffect(()=>{ra(t).then(U=>{Ge(U.byModel),nt(U.sampleSize)}).catch(()=>{})},[z.length]),n.useEffect(()=>{if(!w||B!=="agents")return;let U=!1;return(async()=>{const ee=h&&h!=="connected"?h:await ba(t).catch(()=>null)||"";if(!ee||U)return;const Y=await Bs(t,{token:ee});!U&&Y&&typeof Y=="object"&&I(Y)})().catch(()=>{}),()=>{U=!0}},[w,h,B]);const W=n.useMemo(()=>ia({catalogModels:z,groups:Ce,usageByModel:ve,usageSampleSize:Ve,liveProbes:O,disabledModels:P,tier:"geral",policy:wa(),vipPolicy:oe,qualityBench:Se,quarantines:pe,catalogSnapshot:ke}),[z,Ce,ve,Ve,O,P,oe,Se,pe,ke]),Fe=U=>{be(U),eo(t,U,P)};n.useEffect(()=>{eo(t,oe,P)},[P]);const Re=(U,ee)=>{const Y=Do(oe,U,ee);if(Fe(Y),ee!=="blocked"&&P.includes(U)){const ue=P.filter(xe=>xe!==U);Q(ue);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ue))}catch{}}Te({type:"info",text:ee==="vip"?`${U} travado como VIP (exclusivo Iris e Conselho).`:ee==="blocked"?`${U} bloqueado para roteamento autom\xE1tico.`:`${U} liberado no pool Auto dos agentes.`})},Ie=()=>{const U=Pn(oe,z);Fe(U),Te({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},Ct=U=>{const ee=Oo(oe,U);Fe(ee)},Ze=async(U,ee,Y="manual")=>{const ue=await wo(t,Ce,{agentKeyOrName:U,errorText:ee,trigger:Y,rankingSnapshot:W,vipPolicy:oe,qualityBench:Se,disabledModels:P,wakeAfter:te.wakeOnFailover,notify:te.notifyOnFailover});Ee(Rt()),q(ko()),Te({type:ue.applied?"success":"error",text:ue.applied?`Failover: ${ue.agentName} (${ue.fromModel||"anterior"} \u2192 ${ue.toModel})`:ue.note||`N\xE3o foi poss\xEDvel trocar ${ue.agentName}.`})};n.useEffect(()=>{const U=ee=>{const Y=ee?.detail;Ee(Rt()),q(ko()),Y!=null&&Y.applied&&Y!=null&&Y.agentName&&Te({type:"success",text:`Autopiloto: ${Y.agentName} (${Y.fromModel||"anterior"} \u2192 ${Y.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",U)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",U)}catch{}}},[]);const We=n.useMemo(()=>{var U,ee;try{const Y=((ee=(U=t?.agents)==null?void 0:U.snapshot)==null?void 0:ee.call(U))||{},ue=new Set;for(const xe of[Y.agents,Y.running])if(Array.isArray(xe))for(const _e of xe)_e!=null&&_e.key&&ue.add(String(_e.key));return ue.size}catch{return 0}},[B,z.length]),[pt,Ta]=n.useState("all"),[ma,A]=n.useState("all"),[ie,fe]=n.useState(!1),[Ne,Me]=n.useState(!1),[ze,it]=n.useState(""),[Dt,ci]=n.useState(15),[za,_n]=n.useState(1),[Ja,pi]=n.useState(!1),[$o,Sn]=n.useState(!1),[Xa,Te]=n.useState(null),[xp,zd]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[kp,wp]=n.useState(null),Io=async U=>{var ee,Y,ue,xe;let _e=U.trim();if(!_e||_e==="connected")return;const qe=Lt(t),at=await Ha(t).catch(()=>({})),mt=async we=>{if(Pt(we)){const $t=Ft(t,{getToken:async()=>await qe.getAccessToken()||we,sessionManager:qe,userAgent:"BuzzDesktop/2.3"}),[ga,Tn,Po]=await Promise.all([$t.getProfile(),$t.getDashboard(),nr(t,{getToken:async()=>await qe.getAccessToken()||we,localKeys:at,preferMcp:!0})]);return{profRes:ga,dashRes:Tn,groupsRes:Po}}const Ue=ha(t,{getToken:()=>we,userAgent:"BuzzDesktop/2.3"}),[$e,Ae,et]=await Promise.all([Ue.getUserProfile(),Ue.getDashboardStats(),nr(t,{getToken:()=>we,localKeys:at})]);return{profRes:$e,dashRes:Ae,groupsRes:et}};try{let{profRes:we,dashRes:Ue,groupsRes:$e}=await mt(_e);if(Pt(_e)){const Ae=await qe.getAccessToken().catch(()=>null);Ae&&Ae!==_e&&g(Ae)}else if(((ee=we.error)==null?void 0:ee.http_status)===401||((Y=Ue.error)==null?void 0:Y.http_status)===401||((ue=$e.error)==null?void 0:ue.http_status)===401){const Ae=await u(!0).catch(()=>null);if(Ae&&Ae!==_e){_e=Ae,g(Ae);const et=await mt(_e);we=et.profRes,Ue=et.dashRes,$e=et.groupsRes}}if(S(we),k(Ue),je($e),Array.isArray($e.data)&&$e.data.length>0&&ui($e.data),we.status==="live"&&we.data){const Ae={...typeof we.data.id=="number"?{id:we.data.id}:{},...we.data.username?{username:we.data.username}:{},...we.data.email?{email:we.data.email}:{}};(Ae.username||Ae.email||Ae.id!==void 0)&&(N(et=>({...et||{},...Ae})),qe.saveAccountIdentity(we.data).catch(()=>{}))}if(qe.getState().expired&&Te({type:"error",text:ta}),Ue.status==="live"&&Ue.data)try{(xe=t.host)!=null&&xe.writeFile&&t.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:Ue.fetched_at||new Date().toISOString(),...Ue.data},null,2))}catch{}}catch(we){const Ue=we!=null&&we.message?String(we.message):"falha inesperada ao consultar telemetria";S($e=>$e.data&&$e.fetched_at?{...$e,status:"stale",error:{http_status:null,message:Ue}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:Ue}}),k($e=>$e.data&&$e.fetched_at?{...$e,status:"stale",error:{http_status:null,message:Ue}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:Ue}})}};n.useEffect(()=>{if(!w)return;z.length===0&&Cn();const U=Lt(t);let ee=!1;return(async()=>{const Y=await U.getSavedAccount().catch(()=>null);!ee&&Y&&N(Y);const ue=await U.getAccessTokenResult().catch(()=>null);if(ee)return;if(ue!=null&&ue.account&&N(ue.account),ue!=null&&ue.expired){Te({type:"error",text:ta});return}const xe=ue?.token||(h&&h!=="connected"?h:null);xe&&(g(xe),Io(xe))})().catch(()=>{}),()=>{ee=!0}},[w]);const $d=async()=>{$(!0),Te({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{t.host&&t.host.spawn&&(await t.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:U=>{const ee=U.split(`
`);for(const Y of ee)if(Y.trim())try{const ue=JSON.parse(Y.trim());ue.type==="auth_url_ready"&&ue.auth_url?(T(ue.auth_url),Te({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):ue.type==="authorized"&&ue.token&&(g(ue.token),Lt(t).syncAuthorizedSession({access_token:ue.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),_(!0),$(!1),Te({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),Io(ue.token),ne.notifyKeyChanged())}catch{}}})).exited.then(async U=>{if($(!1),U===0)try{const ee=Lt(t);ee.reset();const Y=await ee.getAccessTokenResult();if(Y.account&&N(Y.account),Y.token){g(Y.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),_(!0),Io(Y.token),ne.notifyKeyChanged()}}catch{}})}catch(U){$(!1),Te({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${U.message}`})}},Id=async()=>{const U=j||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(U))try{t.host&&t.host.spawn&&await t.host.spawn("open",{args:[U]})}catch{window.open(U,"_blank")}},Pd=async()=>{const U=j||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(U),Te({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Te({type:"info",text:`Copie manualmente: ${U}`})}},Fd=async()=>{const U=F.trim();if(!U){Te({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}g(U),await Lt(t).syncAuthorizedSession({access_token:U,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),_(!0),Io(U),ne.notifyKeyChanged(),Te({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),z.length===0&&Cn()},Ed=()=>{as(t),g(""),N(null),_(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Te({type:"info",text:"Desconectado do NexusMind Gateway."})},Cn=async()=>{pi(!0);const U=await Ha(t).catch(()=>({})),ee=[];for(const Y of de){const ue=Y.defaultKey||U[Y.id]||await pa(t,Y.id);ue&&ee.push({gid:Y.id,key:ue,baseUrl:`${ot}/models`})}Te({type:"info",text:`Consultando cat\xE1logo de modelos em tempo real nos ${ee.length} grupos ativos da conta...`});try{const Y=new Map,ue=ee.map(async({gid:_e,key:qe,baseUrl:at})=>{try{const mt=await t.host.request({url:at,method:"GET",headers:{Authorization:`Bearer ${qe}`,"User-Agent":"BuzzDesktop/2.3"},timeoutMs:14e3});if(mt.status===200){const we=JSON.parse(mt.body).data||[];for(const Ue of we){const $e=Ue.id;if($e)if(!Y.has($e))Y.set($e,{...Ue,groups:[_e],primaryGroup:_e});else{const Ae=Y.get($e);Ae.groups.includes(_e)||Ae.groups.push(_e)}}}}catch(mt){console.warn(`Erro ao puxar grupo ${_e}:`,mt)}});await Promise.all(ue);const xe=Array.from(Y.values()).sort((_e,qe)=>(_e.id||"").localeCompare(qe.id||""));if(xe.length>0)H(xe),localStorage.setItem("nexusmind_cached_models",JSON.stringify(xe)),Te({type:"success",text:`${xe.length} modelos recuperados dos ${ee.length} grupos ativos da conta com sucesso!`});else throw new Error("Nenhum modelo foi retornado pelos provedores ativos.")}catch(Y){Te({type:"error",text:`Erro ao buscar modelos do NexusMind: ${Y.message}`})}finally{pi(!1)}},mi=U=>{var ee,Y;if(pt!=="all"&&pt in Ce&&U.includes(pt))return pt;const ue=U.find(_e=>{var qe;return(qe=Ce[_e])==null?void 0:qe.enabled});return ue||U.find(_e=>_e in Ce)||((ee=de.find(_e=>_e.enabled))==null?void 0:ee.id)||((Y=de[0])==null?void 0:Y.id)||"nexusmind_openai"},Nn=async U=>{var ee;if(Go(U)){L(Ae=>({...Ae,[U]:{status:"testing"}}));const $e=await ki(t,U);$e.ok?L(Ae=>({...Ae,[U]:{status:"ok",latency:$e.latencyMs}})):L(Ae=>({...Ae,[U]:{status:"error",errorMsg:$e.error||`HTTP ${$e.status||"ERR"}`,latency:$e.latencyMs}}));return}const Y=z.find($e=>$e.id===U),ue=Jt(Y||U,Ce),xe=mi(ue),_e=Ce[xe],qe=_e?.defaultKey||await pa(t,xe),at=_e?.platformKey==="anthropic"||xe==="nexusmind_anthropic",mt=at?`${Nt}/v1/messages`:`${ot}/chat/completions`,we=at?{"x-api-key":qe,Authorization:`Bearer ${qe}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${qe}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};L($e=>({...$e,[U]:{status:"testing"}}));const Ue=Date.now();try{const $e=await t.host.request({url:mt,method:"POST",headers:we,body:JSON.stringify({model:U,messages:[{role:"user",content:"oi"}],max_tokens:at?16:5}),timeoutMs:14e3}),Ae=Date.now()-Ue;if($e.status===200)L(et=>({...et,[U]:{status:"ok",latency:Ae}}));else{let et=`Status ${$e.status}`;try{const $t=JSON.parse($e.body),ga=((ee=$t.error)==null?void 0:ee.message)||$t.message;ga&&(et=`HTTP ${$e.status}: ${ga}`)}catch{}L($t=>({...$t,[U]:{status:"error",errorMsg:et,latency:Ae}}))}}catch($e){const Ae=Date.now()-Ue;L(et=>({...et,[U]:{status:"error",errorMsg:$e.message,latency:Ae}}))}},gi=async U=>{const ee=z.find(_e=>_e.id===U),Y=Jt(ee||U,Ce),ue=mi(Y);V(_e=>({..._e,[U]:{status:"testing"}}));const xe=await Yd(t,U,ue);if(xe.ok&&xe.evalApproved){V(qe=>({...qe,[U]:{status:"approved",score:xe.evalScore,latencyMs:xe.latencyMs,qualifiedTiers:xe.qualifiedTiers,error:null}})),L(qe=>({...qe,[U]:{status:"ok",latency:xe.latencyMs??void 0}}));const _e=xe.qualifiedTiers.length>0?` Entrou nos Tiers: ${xe.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Te({type:"success",text:`${U} qualificado com ${xe.evalScore} pts (${xe.latencyMs??"-"}ms).${_e}`})}else{const _e=xe.error||(xe.online?xe.toolCallOk?`score ${xe.evalScore} < 70`:"falhou em tool-calling/schema":"offline");V(qe=>({...qe,[U]:{status:"rejected",score:xe.evalScore,latencyMs:xe.latencyMs,qualifiedTiers:[],error:_e}})),xe.online||L(qe=>({...qe,[U]:{status:"error",errorMsg:_e,latency:xe.latencyMs??void 0}})),Te({type:"error",text:`${U} n\xE3o qualificado para Tier: ${_e}.`})}},Dd=async U=>{const ee=Array.isArray(U)?U.filter(Y=>Y&&!P.includes(Y)):fi.filter(Y=>!P.includes(Y.id)).map(Y=>Y.id);if(ee.length!==0){Te({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${ee.length} modelo(s) vis\xEDveis...`});for(const Y of ee)await gi(Y);Te({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${ee.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},Od=async U=>{const ee=Array.isArray(U)?U.filter(Y=>Y&&!P.includes(Y)):fi.filter(Y=>!P.includes(Y.id)).map(Y=>Y.id);if(ee.length!==0){Te({type:"info",text:`Executando healthcheck em lote para ${ee.length} modelos vis\xEDveis...`});for(const Y of ee)await Nn(Y);Te({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},Ld=()=>{const U=Object.entries(O).filter(([Y,ue])=>ue.status==="error").map(([Y])=>Y);if(U.length===0){Te({type:"info",text:"Nenhum modelo com erro identificado nos testes recentes."});return}const ee=Array.from(new Set([...P,...U]));Q(ee),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ee)),Te({type:"success",text:`${U.length} modelo(s) indispon\xEDvel(is) foram desativados do cat\xE1logo local.`})},qd=U=>{let ee;P.includes(U)?ee=P.filter(Y=>Y!==U):ee=[...P,U],Q(ee),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ee))},Ud=U=>{const ee=new Set(Array.isArray(U)?U.filter(Boolean):Qa.map(ue=>ue.id));if(ee.size===0)return;const Y=P.filter(ue=>!ee.has(ue));Q(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y)),Te({type:"success",text:`${ee.size} modelo(s) filtrado(s) ativados em massa.`})},Rd=U=>{const ee=(Array.isArray(U)?U:Qa.map(ue=>ue.id)).filter(Boolean);if(ee.length===0)return;const Y=Array.from(new Set([...P,...ee]));Q(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y)),Te({type:"info",text:`${ee.length} modelo(s) filtrado(s) desativados em massa.`})},Bd=()=>{const U=z.map(Y=>Y.id).filter(Y=>{const ue=String(Y||"").toLowerCase();return ue.includes(":free")||ue.includes("-free")||ue.endsWith("free")});if(U.length===0)return;const ee=Array.from(new Set([...P,...U]));Q(ee),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ee)),Te({type:"info",text:`${U.length} modelo(s) :free desativados em massa.`})},Mn=async()=>{var U,ee,Y,ue;Sn(!0),Te({type:"info",text:"Sincronizando cat\xE1logo din\xE2mico e modelos validados com Goose e Pi..."});try{const xe=await ne.sync({force:!0,reason:"manual"});if(xe.snapshot&&xe.status!=="error"){Le(xe.snapshot),xe.banner?Te({type:"success",text:xe.banner}):xe.unchanged?Te({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Te({type:"success",text:"Cat\xE1logo sincronizado com Goose e Pi."}),Sn(!1);return}const _e=await Ha(t).catch(()=>({})),qe=Object.values(vs(de)),at={};for(const Pe of de)at[Pe.id]=Pe.defaultKey||_e[Pe.id]||await pa(t,Pe.id);at.nexusmind_openai&&!qe.some(Pe=>Pe.id==="nexusmind_responses")&&(qe.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:`${Nt}/responses`,display_name:"NexusMind Responses",description:"OpenAI Responses API e WebSocket streaming via NexusMind",default_ctx:131072,default_out:8192,default_model:"gpt-5",pi_api:"openai-compatible",pi_baseUrl:`${Nt}/responses`,platform:"openai",rate_multiplier:1,enabled:!0}),at.nexusmind_responses=at.nexusmind_openai);const mt=new Set,we=new Set;if(typeof((U=t?.host)==null?void 0:U.readFile)=="function")for(const Pe of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const Qe=await t.host.readFile(Pe);if(!Qe)continue;const vt=typeof Qe=="string"?Qe:new TextDecoder().decode(Qe),fa=JSON.parse(vt);if(Array.isArray(fa?.models)){for(const Xt of fa.models){const Za=String(Xt?.model||"").trim().toLowerCase();Za&&(Xt.policyState==="blocked"||Xt.online===!1?we.add(Za):Xt.evalApproved&&Xt.online&&mt.add(Za))}break}}catch{}const Ue=new Set(mt),$e=new Set(we);for(const[Pe,Qe]of Object.entries(Se||{})){const vt=String(Pe||"").trim().toLowerCase();vt&&(Qe!=null&&Qe.online&&Qe!=null&&Qe.toolCallOk?Ue.add(vt):Qe&&(!Qe.online||Qe.toolCallOk===!1)&&$e.add(vt))}for(const[Pe,Qe]of Object.entries(O||{})){const vt=String(Pe||"").trim().toLowerCase();vt&&(Qe?.status==="ok"?Ue.add(vt):Qe?.status==="error"&&$e.add(vt))}const Ae={};for(const Pe of qe)Ae[Pe.id]=[];const et=new Set;for(const Pe of z)Pe!=null&&Pe.id&&et.add(String(Pe.id));for(const Pe of Object.keys(Se||{}))et.add(Pe);for(const Pe of Object.keys(O||{}))et.add(Pe);for(const Pe of mt){const Qe=((ee=z.find(vt=>String(vt?.id||"").toLowerCase()===Pe))==null?void 0:ee.id)||Pe;et.add(Qe)}for(const Pe of et){if(!Pe||P.includes(Pe)||ct(Pe))continue;const Qe=Pe.toLowerCase();if($e.has(Qe))continue;const vt=z.find(Qt=>Qt?.id===Pe)||{id:Pe},fa=Jt(vt,Ce),Xt=fa[0];if(va(Pe,Xt,oe,P)==="blocked")continue;const Za=fa.some(Qt=>{var yi;return((yi=Ce[Qt])==null?void 0:yi.platformKey)==="gemini"});if(!(Ue.size>0&&!Ue.has(Qe)&&!Za))for(const Qt of fa)Ae[Qt]&&!Ae[Qt].includes(Pe)&&Ae[Qt].push(Pe)}for(const Pe of qe)(!Ae[Pe.id]||Ae[Pe.id].length===0)&&(Ae[Pe.id]=[Pe.default_model]);let $t={byModel:{},sampleSize:0};try{$t=await ra(t)}catch{}const ga=Cd({groupModelsMap:Ae,groups:Ce,catalogModels:z,usageByModel:$t.byModel,usageSampleSize:$t.sampleSize,liveProbes:O,limit:kn}),Tn=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify({effectiveKeys:at,providers:qe,groupModels:Ae,gooseModels:ga}))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;t.host&&t.host.spawn&&(await(await t.host.spawn("python",{args:[Tn]})).exited,await xi(t).catch(()=>{}));const Po=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});zd(Po),localStorage.setItem("nexusmind_last_sync_time",Po);const vi=z.filter(Pe=>!P.includes(Pe.id)).length,hi=Object.values(ga).reduce((Pe,Qe)=>Pe+Qe.length,0);Te({type:"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${qe.length} provedores)! Goose: ${hi} modelos (top ${kn} por provedor). Pi: ${vi} ativos (${P.length} desativados expurgados).`});try{(ue=(Y=t?.notifications)==null?void 0:Y.notify)==null||ue.call(Y,{title:"NexusMind Gateway",body:`Sincronizado (${qe.length} provedores): ${hi} modelos no Goose e ${vi} ativos no Pi.`})}catch{}}catch(xe){Te({type:"error",text:`Erro ao sincronizar com Buzz: ${xe.message}`})}finally{Sn(!1)}};n.useMemo(()=>{const U={all:z.length};for(const ee of de)U[ee.id]=0;for(const ee of z){const Y=Jt(ee,Ce);for(const ue of Y)U[ue]=(U[ue]??0)+1}return U},[z,de,Ce]),n.useMemo(()=>{const U=z.filter(_e=>!(pt!=="all"&&!Jt(_e).includes(pt)));let ee=0,Y=0,ue=0,xe=0;for(const _e of U){const qe=_e.id||"";P.includes(qe)?Y++:ee++;const at=O[qe];at?.status==="ok"?ue++:at?.status==="error"&&xe++}return{all:U.length,active:ee,disabled:Y,online:ue,error:xe}},[z,pt,P,O]);const Qa=n.useMemo(()=>z.filter(U=>{var ee;const Y=U.id||"",ue=Y.toLowerCase();if(pt!=="all"&&!Jt(U).includes(pt))return!1;const xe=P.includes(Y),_e=(ee=O[Y])==null?void 0:ee.status;return!(ma==="active"&&xe||ma==="disabled"&&!xe||ma==="online"&&_e!=="ok"||ma==="error"&&_e!=="error"||ie&&!ue.includes(":free")&&!ue.includes("free")||Ne&&!ue.includes("reasoning")&&!ue.includes("think")&&!ue.includes("r1")&&!ue.includes("luna")||ze.trim()&&!ue.includes(ze.trim().toLowerCase()))}),[z,pt,ma,P,O,ie,Ne,ze]),An=Dt===0?1:Math.max(1,Math.ceil(Qa.length/(Dt||15)));n.useEffect(()=>{za>An&&_n(An)},[An,za]);const fi=Dt===0?Qa:Qa.slice((za-1)*Dt,za*Dt);if(b){const U=()=>{var ee,Y;try{if((ee=t.navigation)!=null&&ee.open){t.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((Y=t.navigation)!=null&&Y.navigate){t.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},li),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},Va.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Gn(M,y)} \xB7 ${M&&typeof M.balance=="number"?`$${M.balance.toFixed(2)}${v.status==="stale"?` (${Dn(v)})`:""}`:Dn(v)} \xB7 ${z.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:U},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:Cn,disabled:Ja},Ja?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Mn,disabled:$o},$o?"Sincronizando...":"Sincronizar no Buzz")))}const jd=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},Va.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:$d,disabled:C,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},Va.plug({h:r,width:15,height:15}),C?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:Id,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Va.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:Pd,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Va.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:F,onChange:U=>G(U.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Fd,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},li),w?r("div",{className:"nm-container"},(()=>{const U=z.filter(we=>!P.includes(we.id)).length,ee=rl({activeModelsCount:U,agentsCount:We,devShowcaseEnabled:X}),Y=tl({routerHealth:ae,profileStatus:v.status,dashboardStatus:x.status,modelsCount:z.length}),ue=async()=>{try{if(t.host&&t.host.spawn){await t.host.spawn("open",{args:[rn]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(rn,"_blank")}catch{}},xe=Gn(M,y),_e=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:xe},xe,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:Ed,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:ue,title:`Abrir recarga (${rn})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Mn,disabled:$o},Va.sync({h:r,width:13,height:13}),$o?"Sincronizando...":"Sincronizar modelos")),qe=(ke?.groups||[]).filter(we=>we.needs_key_paste),at=Xa||qe.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},Xa?r("div",{className:"nm-status-banner",role:"status","data-tone":Xa.type==="success"?"ok":Xa.type==="error"?"danger":"info"},r("span",null,Xa.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Te(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...qe.map(we=>r("div",{key:`missing-secret-${we.id}`,className:"nm-status-banner",role:"status","data-tone":"warn"},r("span",null,`${we.name}: ${we.warning||go}`),r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("input",{type:"password",placeholder:"Colar chave sk-... (uma vez)",value:He[we.provider_id]||"",onChange:Ue=>Ke($e=>{var Ae;return{...$e,[we.provider_id]:((Ae=Ue?.target)==null?void 0:Ae.value)??""}}),style:{width:"200px",padding:"4px 8px",fontSize:"12px"}}),r("button",{type:"button",disabled:K===we.provider_id,onClick:()=>void me(we.provider_id),style:{padding:"4px 10px",fontSize:"12px"}},K===we.provider_id?"Salvando...":"Salvar chave"))))):null,mt=B==="overview"?r(se,{token:h!=="connected"?h:"",loadToken:()=>ba(t),catalogSnapshot:ke}):B==="showcase"&&X?r(Gt,{hostUI:Z}):B==="routing"?r(he,{hostUI:Z,quarantinesCount:Object.keys(pe).length,rankingElement:r(ut,{models:z,disabledModels:P,modelTests:O,onTestSingleModel:Nn,onNotify:Te,vipPolicy:oe,onSetModelAccessMode:Re,onQuickProtectVips:Ie,qualityBench:Se,onUpdateQualityBench:Xe,quarantines:pe,catalogSnapshot:ke,hostUI:Z}),routerElement:r(rt,{models:z,onNotify:Te,hostUI:Z}),autopilotElement:r(St,{models:z,disabledModels:P,vipPolicy:oe,onUpdateVipPolicy:Fe,autopilotCfg:te,onUpdateAutopilotCfg:we=>{re(we),bc(we)},quarantines:pe,onRefreshQuarantines:()=>Ee(Rt()),qualityBench:Se,onUpdateQualityBench:Xe,failoverLog:Je,onRefreshFailoverLog:()=>q(ko()),rankingSnapshot:W,onNotify:Te,hostUI:Z})}):B==="usage"?r(lt,{token:h!=="connected"?h:"",loadToken:()=>ba(t),hostUI:Z,onNotify:we=>Te({type:"info",text:we})}):B==="quality"?r(ft,{token:h!=="connected"?h:"",loadToken:()=>ba(t),qualityBench:Se,onNotify:Te,onMeasureNow:async we=>{const Ue=(W?.models||[]).filter(Ae=>!Ae.isDisabled).slice(0,8).map(Ae=>({model:Ae.model,group:Ce[Ae.group]||de[0]}));if(Ue.length===0)return;we(`Medindo 0/${Ue.length}...`);const $e=await ro(t,Ue,(Ae,et)=>we(`Medindo ${Ae}/${et}...`));Xe($e),Te({type:"success",text:`Medi\xE7\xE3o conclu\xEDda para ${Ue.length} modelos.`})}}):B==="agents"?r(Kt,{models:z,disabledModels:P,modelTests:O,onNotify:Te,vipPolicy:oe,onToggleVipAgent:Ct,onFailoverAgent:we=>Ze(we,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:De,hostUI:Z,renderModelMark:(we,Ue)=>tt(n,{model:we,groupId:Ue,size:16,hostUI:Z})}):r(Et,{models:z,disabledModels:P,activeGroups:de,activeGroupsMap:Ce,isOfflineGroups:Oe,getModelGroups:Jt,modelTests:O,modelQualifications:J,qualityBench:Se,quarantines:pe,vipPolicy:oe,usageByModelCache:ve,loadingCatalog:Ja,token:h!=="connected"?h:"",loadToken:()=>ba(t),hostUI:Z,onToggleModel:qd,onTestSingleModel:Nn,onQualifySingleModel:gi,onSetModelAccessMode:Re,onEnableFilteredBulk:Ud,onDisableFilteredBulk:Rd,onDisableFreeBulk:Bd,onBatchTestVisible:Od,onBatchQualifyVisible:Dd,onQuickProtectVips:Ie,onBatchDisableUnavailable:Ld,onPullModels:Mn,catalogSnapshot:ke,onSaveGroupLocalSecret:(we,Ue)=>me(we,Ue),savingLocalSecretGroup:K});return ol(n,{title:"NexusMind",icon:"N",statusBadge:al(n,Y),tabs:ee,activeTab:B,onTabChange:we=>le(we),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:_e,banner:at,hostUI:Z,children:mt})})()):r("div",{className:"nm-container"},jd()))}t.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:hp,component:function(){return r(i,{isSettingsCard:!1})}}),t.settingsCards&&t.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const l=new Set,d=new Set,s=async(b,h,g,w)=>{const _=String(b||"").trim().toLowerCase();if(!(!_||d.has(_))){d.add(_);try{const v=nn(),S=Zt(),x=Ia();let k=[],y=[];try{const $=localStorage.getItem("nexusmind_cached_models");$&&(k=JSON.parse($));const j=localStorage.getItem("nexusmind_disabled_models");j&&(y=JSON.parse(j))}catch{}const N=await ra(t).catch(()=>({byModel:{},sampleSize:0})),M=zt(),C=ia({catalogModels:k,groups:M,usageByModel:N.byModel,usageSampleSize:N.sampleSize,disabledModels:y,tier:"geral",policy:wa(),vipPolicy:S,qualityBench:x,quarantines:Rt()});await wo(t,M,{agentKeyOrName:b,errorText:h,httpStatus:w,trigger:g,rankingSnapshot:C,vipPolicy:S,qualityBench:x,disabledModels:y,wakeAfter:v.wakeOnFailover,notify:v.notifyOnFailover})}catch(v){console.warn("[NEXUSMIND] Falha no failover em background:",v)}finally{d.delete(_)}}},c=b=>{const h=b?.detail||b||{},g=h.agentKey||h.agente||h.agentName||h.agent_pubkey;if(!g)return;const w=Number(h.httpStatus??h.status??h.statusCode),_=Number.isFinite(w)&&w>=100&&w<=599?w:void 0;s(String(g),String(h.error||h.reason||"orgfy.failover.requested"),"orgfy_event",_)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const b=t?.events||t?.bus;typeof b?.on=="function"&&b.on("orgfy.failover.requested",c)}catch{}let m=null;(()=>{m&&clearInterval(m);const b=nn(),h=Math.max(5,b.pollIntervalSec||12)*1e3;m=setInterval(()=>{if(!nn().enabled)return;const g=el(t);for(const w of g)l.has(w.signature)||(l.add(w.signature),s(w.agentKey,w.errorText,"watchdog"))},h),typeof m?.unref=="function"&&m.unref()})(),typeof t?.on=="function"&&t.on("dispose",()=>{m&&(clearInterval(m),m=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const b=t?.events||t?.bus;typeof b?.off=="function"&&b.off("orgfy.failover.requested",c)}catch{}});const p=async(b,h,g=1e4)=>{var w;if(!((w=t?.host)!=null&&w.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const _=performance.now(),v=await t.host.request({url:b,method:"GET",headers:{Authorization:`Bearer ${h}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:g}),S=Math.round(performance.now()-_);let x=null;try{x=v.body?JSON.parse(v.body):null}catch{x=null}return{status:v.status,body:v.body,json:x,latencyMs:S}},u=async(b=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Lt(t).getAccessToken({force:b})},f=async()=>{const b=Lt(t);let h=await u(!1);if(!h)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:b.getState().expired?ta:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const g=async _=>{var v,S,x;const k=performance.now(),y=Pt(_)?await Ft(t,{getToken:()=>_,sessionManager:b,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await ha(t,{getToken:()=>_,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),N=Math.round(performance.now()-k);if(y.status==="live"&&y.data){const M=y.data,C=typeof M.balance=="number"?M.balance:null;return{status:C!==null?"active":"partial",source:y.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:N,balanceUsd:C,currency:"USD",accountHolder:M.username||M.email||null,role:M.role||null}}return{status:((v=y.error)==null?void 0:v.http_status)===401?"unauthorized":"error",httpStatus:((S=y.error)==null?void 0:S.http_status)??null,error:((x=y.error)==null?void 0:x.message)||"Erro ao consultar perfil"}};let w=await g(h);if(!Pt(h)&&(!w||w.httpStatus===401)){const _=await u(!0);_&&_!==h&&(h=_,w=await g(h))}return w&&(w.status==="active"||w.status==="partial")?w:{status:"unavailable",source:"live_api_error",httpStatus:w?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:w?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((e=t.decisions)!=null&&e.registerProvider)try{const b=t.decisions.registerProvider(Oi(t,zt()));t.on&&typeof b=="function"&&t.on("dispose",()=>{try{b()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(b){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",b)}if((a=t.agents)!=null&&a.addInstructions)try{t.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(b){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",b)}if((o=t.agents)!=null&&o.addTool)try{t.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(b,h,g)=>{const w=g?.group||"all",_=zt(),v=Object.entries(_).filter(([C,$])=>w==="all"||C===w||$.platformKey===w),S={},x=new Map;await Promise.all(v.map(async([C,$])=>{var j,T,F,G;const z=performance.now(),H=$.defaultKey||await pa(t,$.id||C);if(!H){S[C]={status:"disabled",reason:$.disabledReason||"Sem chave ativa configurada"};return}try{const P=await p(`${ot}/models`,H,1e4);if(P.status<200||P.status>=300){const O=((T=(j=P.json)==null?void 0:j.error)==null?void 0:T.message)||((F=P.json)==null?void 0:F.message)||`HTTP ${P.status}`;S[C]={status:"error",httpStatus:P.status,error:O,latencyMs:P.latencyMs};return}const Q=Array.isArray((G=P.json)==null?void 0:G.data)?P.json.data:[];S[C]={status:"operational",httpStatus:P.status,latencyMs:P.latencyMs,totalModels:Q.length};for(const O of Q){const L=O?.id;if(!L)continue;const J=x.get(L);J?(J.groups.includes(C)||J.groups.push(C),J.latencyMs=Math.min(J.latencyMs,P.latencyMs)):x.set(L,{id:L,displayName:O.display_name||L,group:C,groups:[C],platform:$.platformKey,baseUrl:ot,status:"active",latencyMs:P.latencyMs,createdAt:O.created_at??O.created??null})}}catch(P){const Q=Math.round(performance.now()-z);S[C]={status:"error",httpStatus:null,error:P?.message||String(P),latencyMs:Q}}}));const k=Array.from(x.values()).sort((C,$)=>C.id.localeCompare($.id)),y=Object.values(S),N=y.some(C=>C.status==="error"),M=y.length===0||y.every(C=>C.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:M?"error":N?"degraded":"operational",filter:w,totalGroups:v.length,groups:S,totalModels:k.length,models:k},null,2)}}),t.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(b,h)=>{const g=zt(),w={};let _=0,v=0;const[,S]=await Promise.all([Promise.all(Object.entries(g).map(async([N,M])=>{var C,$,j,T;const F=performance.now(),G=M.defaultKey||await pa(t,M.id||N);if(!G){w[N]={groupName:M.groupName,platform:M.platformKey,status:"disabled",reason:M.disabledReason||"Sem chave ativa configurada"};return}try{const z=await p(`${ot}/models`,G,1e4);if(z.status>=200&&z.status<300){const H=Array.isArray((C=z.json)==null?void 0:C.data)?z.json.data.length:0;w[N]={groupName:M.groupName,platform:M.platformKey,status:"operational",httpStatus:z.status,latencyMs:z.latencyMs,activeModels:H,defaultModel:M.defaultModel},_+=z.latencyMs,v++}else{const H=((j=($=z.json)==null?void 0:$.error)==null?void 0:j.message)||((T=z.json)==null?void 0:T.message)||`HTTP ${z.status}`;w[N]={groupName:M.groupName,platform:M.platformKey,status:"error",httpStatus:z.status,error:H,latencyMs:z.latencyMs}}}catch(z){const H=Math.round(performance.now()-F);w[N]={groupName:M.groupName,platform:M.platformKey,status:"offline",httpStatus:null,error:z?.message||String(z),latencyMs:H}}})),f()]),x=v>0,k=v>0?Math.round(_/v):null,y=v===Object.keys(g).length?"operational":v>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:x,status:y,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:k,activeGroupsCount:`${v}/${Object.keys(g).length}`,groups:w,syncedWithHarness:!0,quota:S},null,2)}}),t.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(b,h,g)=>{const w=await to(t,zt(),{tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free),avoid_free:g?.avoid_free!==!1,max_probes:typeof g?.max_probes=="number"?g.max_probes:void 0});return JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(b,h,g)=>{const w=await Fi(t,zt(),{agente:String(g?.agente||""),tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free)});return JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(b,h,g)=>{const w=g?.tier||"geral",_=g?.avoid_free!==!1,v=Math.max(1,Math.min(50,Number(g?.limit||15))),S=await ra(t),x={},k=zt();if(g!=null&&g.live_probe){const C=await to(t,k,{tier:w==="geral"?"tier2_balanced":w,avoid_free:_,max_probes:6});for(const $ of C.ranking)x[$.model]={status:$.online?"ok":"error",latency:$.latencyMs??void 0,errorMsg:$.error}}let y=[];try{const C=localStorage.getItem("nexusmind_cached_models");C&&(y=JSON.parse(C))}catch{}const N=wa(),M=ia({catalogModels:y,groups:k,usageByModel:S.byModel,usageSampleSize:S.sampleSize,liveProbes:x,tier:w,avoidFree:N.forceFree?!1:_,policy:N});return await gr(t,M),JSON.stringify({...M,models:M.models.slice(0,v)},null,2)}}),t.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(b,h,g)=>{const w=await ra(t);let _=[];try{const N=localStorage.getItem("nexusmind_cached_models");N&&(_=JSON.parse(N))}catch{}const v=Zt(),S=Ia(),x=zt(),k=ia({catalogModels:_,groups:x,usageByModel:w.byModel,usageSampleSize:w.sampleSize,tier:"geral",policy:wa(),vipPolicy:v,qualityBench:S,quarantines:Rt()}),y=await wo(t,x,{agentKeyOrName:String(g?.agente||""),errorText:g!=null&&g.erro?String(g.erro):void 0,trigger:"tool",rankingSnapshot:k,vipPolicy:v,qualityBench:S,wakeAfter:g?.wake!==!1,notify:!0});return JSON.stringify(y,null,2)}}),t.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(b,h,g)=>{const w=zt(),_=Object.values(w),v=w.nexusmind_openai||_[0]||wn.nexusmind_openai,S=(Array.isArray(g?.modelos)&&g.modelos.length>0?g.modelos.map(String):_.filter(k=>k.enabled!==!1).map(k=>k.defaultModel)).slice(0,8).map(k=>({model:k,group:w[Jt(k)[0]]||v})),x=await ro(t,S);return JSON.stringify({tested:S.length,results:x},null,2)}}),t.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(b,h,g)=>{let w=Zt();return g?.action==="set_model_mode"&&g!=null&&g.model&&g!=null&&g.mode?(w=Do(w,String(g.model),g.mode),await eo(t,w)):g?.action==="toggle_vip_agent"&&g!=null&&g.agent&&(w=Oo(w,String(g.agent)),await eo(t,w)),JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(b,h,g)=>{const w=String(g?.action||"status");if(w==="reset_circuits")return JSON.stringify(await bi(t),null,2);if(w==="metrics")return JSON.stringify(await Ya(t),null,2);const[_,v]=await Promise.all([Fo(t),Ya(t)]);return JSON.stringify({health:_,metrics:v},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(b){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",b)}}export{ja as ALL_USAGE_TREND_METRICS,Ad as ANTHROPIC_ONLY_CLAUDE,Td as ANTIGRAVITY_ONLY_CLAUDE,qt as BRAND_DISPLAY_NAMES,wn as CANONICAL_GROUPS,ys as CATALOG_POLL_INTERVAL_MS,hs as CATALOG_STALE_MS,Ml as CHANNEL_MONITOR_CACHE_PREFIX,Nl as CHANNEL_MONITOR_DEFAULT_BASE_URL,Al as CHANNEL_MONITOR_RANGES,qo as DECISION_CONTEXT_MAX_CHARS,es as DEFAULT_ACCOUNT_LABEL,gn as DEFAULT_MODELS_FILTER_STATE,$r as DEFAULT_PAGE_SIZE,Yi as DEFAULT_TOKEN_LIFETIME_SEC,nl as DEFAULT_WORKSPACE_SECTION,bl as FILTER_BAR_CSS,ml as FILTER_SEARCH_DEBOUNCE_MS,Nt as GATEWAY_ANTHROPIC_BASE_URL,co as GATEWAY_GEMINI_NATIVE_BASE_URL,ot as GATEWAY_OPENAI_BASE_URL,kn as GOOSE_MAX_MODELS_PER_GROUP,fp as GOOSE_SECRETS_MERGE_PY,yr as HOST_UI_AUDIT,Zo as ICON_ACTION_CSS,Vi as LOCAL_ROUTER_BASE_URL,yu as MCP_EMPTY_HEALTH_MESSAGE,xt as MCP_SESSION_EXPIRED_MESSAGE,go as MISSING_LOCAL_SECRET_WARNING,Hl as MODELS_FILTERS_STORAGE_KEY,Jl as MODELS_METRICS_CACHE_TTL_MS,ed as MODELS_SORT_OPTIONS,Xr as MODELS_TAB_BULK_ACTIONS,pd as MODELS_TAB_CSS,rr as MODEL_CATALOG_STORAGE_KEY,Ro as NEXUSMIND_API_BASE_URL,di as NEXUSMIND_AUTH_JSON_PATHS,En as NEXUSMIND_CACHE_PREFIX,os as NEXUSMIND_MCP_API_URL,su as NEXUSMIND_MCP_ENDPOINT,rn as NEXUSMIND_RECHARGE_URL,li as NEXUSMIND_THEME_CSS,Qi as OAUTH_TOKEN_URL,fr as OFFICIAL_ARTWORK,yp as OFFICIAL_ENDPOINTS,jt as OVERVIEW_SEMANTIC_COLORS,Kl as OVERVIEW_TAB_CSS,gl as PAGE_SIZE_OPTIONS,bs as PI_RESTART_NOTICE,gs as PLATFORM_PRESENTATION_MAP,Zi as PROACTIVE_REFRESH_MARGIN_SEC,Ls as ROUTING_RANKING_CSS,cn as ROUTING_SUBSECTIONS,To as SEMANTIC_HEX_ALLOWLIST,ta as SESSION_EXPIRED_MESSAGE,Kn as SESSION_FILE_PATHS,$a as SESSION_ID_PREFIX,ea as UNATTRIBUTED_AGENT,Qr as USAGE_PERIOD_OPTIONS,_i as VIP_TIER_GROUP_MAP,or as accountGroupsToMap,Gr as aggregateMoneyDistribution,oo as aggregateUsageByAgent,us as aggregateUsageLogsByApiKey,ds as aggregateUsageLogsByGroup,ls as aggregateUsageLogsByModel,bp as apply,Fi as applyBestModelToAgent,Pn as applyQuickVipPreset,Mi as applyVipLaddersToControlPlane,fs as buildAccountGroupsFromApi,El as buildChannelModelMatrixGrid,Ra as buildChannelMonitorQuery,Qo as buildDailyUsageCacheKey,vs as buildDynamicSyncProviders,Ns as buildGooseProvidersPayload,Bl as buildGroupHealthRows,ia as buildModelRankingSnapshot,Cs as buildPiCatalogJson,rl as buildV3ShellTabs,vl as buildVisiblePageNumbers,ho as catalogGroupsToAccountGroups,ya as classifyGatewayError,sd as classifyModelCostBucket,ip as clearModelsMetricsCache,jr as computeAverageDailySpend,Kr as computeBalanceRunway,_s as computeCatalogDiff,dr as computeCatalogHash,fl as computePagination,ao as computePercentile,bn as computePeriodDelta,Aa as computeTodayDeltaVsAverage,Hr as countActiveSecondaryFacets,vn as countAgentsByModelFromSnapshot,Hn as createAccountSessionManager,_l as createAutopilotFailoverTabComponent,pl as createDevShowcaseTabComponent,On as createInitialResourceState,Cl as createLocalRouterTabComponent,Ms as createModelCatalogService,Us as createModelRankingTabComponent,md as createModelsTabComponent,Gs as createNexusMindAgentsTabComponent,ha as createNexusMindApiClient,Oi as createNexusMindDecisionProvider,Ft as createNexusMindMcpClient,Vl as createOverviewTabComponent,Dl as createQualityTabComponent,Ll as createRoutingTabComponent,zr as createTrendAreaChartComponent,ul as createTrendMultiplesChartComponent,Sd as createUsageTabComponent,tl as deriveGatewayHealth,mo as deriveProviderIdForGroup,Oa as detectHostBrandIcons,Qn as enumerateDateRange,wo as executeAgentFailover,io as extractAccountIdentity,Ln as extractAgentFromSessionId,no as extractHttpStatusFromText,kd as extractModelStats,xd as extractTrendPoints,Ni as extractVipLaddersFromControlPlane,Dr as fetchChannelMonitorBundle,Tl as fetchChannelMonitorDimensions,Il as fetchChannelMonitorErrors,$l as fetchChannelMonitorMatrix,Er as fetchChannelMonitorModels,zl as fetchChannelMonitorSnapshot,ii as fetchUsageAboveFold,ni as fetchUsageAboveFoldViaMcp,si as fetchUsageBelowFold,ri as fetchUsageBelowFoldViaMcp,mp as fetchUsageTabBundle,gp as fetchUsageTabBundleViaMcp,Or as formatAvailabilityPct,Ma as formatBlockErrorMessage,Ss as formatCatalogDiffBanner,pn as formatCompactTokensPtBr,Na as formatCurrencyPtBr,jo as formatDataAge,Rr as formatDayMonthLongPtBr,Lr as formatErrorRatePct,Sr as formatFailoverErrorDisplay,rd as formatHiddenDisabledNotice,Vt as formatIntegerPtBr,At as formatLatencyMs,mn as formatLatencyPtBr,Fl as formatMatrixChannelLabel,od as formatModelCostPerMillionPtBr,nd as formatModelLatencyP50PtBr,ad as formatModelSpend30dPtBr,td as formatModelUsageSubtext,No as formatPercentPtBr,Su as formatRateMultiplier,un as formatRelativeAge,Dn as formatResourceStatusLabel,Un as formatTelemetryErrorCause,cs as formatTruncationNotice,_t as formatUsageCostUsd,Mo as formatUsageCountPtBr,vd as formatUsageDateTimeShort,ei as formatUsageDurationMs,ht as formatUsageErrorTag,Ht as formatUsageNumber,ti as formatUsagePeriodLabelPtBr,Ga as formatUsagePluralWord,Tt as formatUsageTokens,Mr as formatUsdPtBr,Lt as getAccountSessionManager,Nd as getActiveAccountGroups,sr as getActiveCatalogSnapshot,zt as getActiveGroupsMap,Ps as getCachedOfficialBrandSvg,va as getModelAccessMode,Jt as getModelGroups,Jr as getModelsMetricsCacheEntry,ar as getOfflineFallbackGroups,po as getPlatformPresentation,uo as getTodayDateKey,yd as groupUsageErrorsByStatus,na as groupsWithModels,Ql as hasActiveModelsFilters,Md as hydrateCanonicalGroupKeys,kt as inferCanonicalGroupForModel,vp as inject,cl as isDevShowcaseEnabled,Go as isLocalRouterTierModel,Bo as isMcpToken,xa as isMcpUnauthorizedError,ji as isUsageLogError,Yt as isVipAgent,nr as loadAccountGroups,Bs as loadAgentUsage30dFromMcp,ra as loadGatewayUsageByModel,ms as loadLocalGroupHealth,jl as loadOverviewData,ba as loadPersistedAccountToken,hl as loadPersistedFilters,Rt as loadQuarantines,zi as loadVipLaddersFromControlPlane,Zt as loadVipPolicy,Wa as mapResourceStateToDataAge,bd as mergeApiKeysWithUsage,Pl as mergeModelsWithQualityBench,vo as modelsByGroup,Ua as nextTrendGradientId,ws as normalizeMcpCatalogPayload,ns as normalizeMcpErrorMessage,aa as normalizePlatformKey,Br as normalizeTrendPoints,Xn as parseMcpToolResponse,Ai as parseVipLadderInput,gr as persistModelRankingSnapshot,Ys as pickFailoverCandidate,cd as prepareModelsList,pr as priceOf,Qs as quarantineModel,da as rateToPercent,Ha as readAllLocalGroupKeys,is as readCachedDailyUsageCurve,Rc as readCachedOverviewSnapshot,oi as readCachedUsageTabBundle,Wn as readPrivateSessionFile,Nr as releaseQuarantine,ol as renderAppShell,ll as renderAreaChart,sn as renderBarList,tt as renderBrandIcon,hr as renderDataAge,Mt as renderEmptyState,xl as renderFilterBar,al as renderGatewayHealthPill,dt as renderIconAction,vr as renderIconActionGroup,ln as renderKpiTile,qa as renderMetricChip,kl as renderPaginationBar,Ol as renderRoutingSubnav,sa as renderSkeleton,sl as renderSparkline,il as renderStatusBorder,as as resetAccountSessionManager,Gn as resolveAccountDisplayLabel,_a as resolveBrandFromModelOrPlatform,pa as resolveGroupKey,en as resolveHostUI,fd as resolveLocalTimezone,id as resolveModelCostPerMillionUsd,ld as resolveModelQualityInfo,dd as resolveModelRowStatus,Yr as resolvePreviousUsagePeriodRange,Hi as resolveQualityProbeEndpoint,hn as resolveShortGroupLabel,Ka as resolveUsagePeriodRange,ro as runBatchQualityBench,jn as runModelQualityProbe,er as runWithConcurrencyLimit,Ye as sanitizeDisplayModelName,Xl as sanitizeModelsFilterState,yl as savePersistedFilters,$i as saveVipLadderToControlPlane,eo as saveVipPolicy,el as scanLiveAgentErrors,Uo as scoreModelForTier,Zn as seedCachedDailyUsageCurve,to as selectBestModelByTier,Cd as selectTopGooseModelsByGroup,ui as setActiveAccountGroups,fo as setActiveCatalogSnapshot,Do as setModelAccessMode,Yl as setModelsMetricsCacheEntry,Pt as shouldUseMcp,Ii as sliceDecisionContext,tr as slugifyGroupSegment,Zr as toggleUsageTrendMetric,Oo as toggleVipAgent,Li as unwrapApiEnvelope,Wr as wrapHostContextForChannelMonitor,Ur as writeCachedOverviewSnapshot,Wo as writePrivateSessionData};
