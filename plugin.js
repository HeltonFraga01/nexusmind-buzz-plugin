const jd="127.0.0.1",Wd=`http://${jd}:4199`,Gd="~/.buzz/.scratch/router-telemetry.jsonl";function zt(t){if(!t)return null;try{return JSON.parse(t)}catch{return null}}async function yt(t,e){var a;if(!((a=t?.host)!=null&&a.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(e)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await t.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function Io(t){try{const{stdout:e}=await yt(t,["--health-json"]),a=zt(e),o=a?.body;return a!=null&&a.ok&&a?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:a?.error||"Roteador local offline na porta 4199"}}catch(e){return{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:e?.message||"Roteador local offline na porta 4199"}}}async function Ja(t){var e;try{const{stdout:a}=await yt(t,["--metrics-json"]),o=zt(a),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((e=t?.host)==null?void 0:e.readFile)=="function")for(const a of[Gd,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await t.host.readFile(a);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(d=>d.trim().length>0).slice(-300),r=[];for(const d of n){const v=zt(d);v&&r.push(v)}const i=r.filter(d=>Number(d.status)===200).length,l=r.filter(d=>Number(d.status)===200&&Number(d.hop)>0).length,u=r.map(d=>Number(d.latency_ms||0)).filter(d=>d>0).sort((d,v)=>d-v),s=u.length>0?u[Math.floor(u.length/2)]:0,c={},m={},p={};for(const d of r){const v=String(d.requested_model||"unknown");if(c[v]=(c[v]||0)+1,d.actual_model){const b=`${d.actual_model} (${d.provider||"nexusmind"})`;m[b]=(m[b]||0)+1}for(const b of d.failed_attempts||[]){const h=`${b.model} HTTP ${b.status}`;p[h]=(p[h]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:l,p50_latency_ms:s,by_tier:c,by_model:m,absorbed_errors:p,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}async function vi(t){try{const{stdout:e}=await yt(t,["--reset-circuits"]),a=zt(e),o=a?.body;return a!=null&&a.ok&&a?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:a?.error||"Falha ao limpar circuitos."}}catch(e){return{ok:!1,message:e?.message||"Roteador local n\xE3o respondeu."}}}async function Kd(t){try{const{code:e}=await yt(t,["--start-daemon"]);if(e!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${e}).`};await new Promise(o=>setTimeout(o,900));const a=await Io(t);return a.online?{ok:!0,message:`Roteador Local v${a.version||"2.0"} ativo na porta 4199 (PID ${a.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(e){return{ok:!1,message:`Erro ao iniciar roteador: ${e?.message||String(e)}`}}}async function Vd(t){try{const{code:e}=await yt(t,["--stop-daemon"]);return e===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao parar roteador: ${e?.message||String(e)}`}}}async function hi(t){try{const{code:e,stdout:a}=await yt(t,["--register-provider"]);return e===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${e}): ${a.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao registrar provedor: ${e?.message||String(e)}`}}}async function Hd(t,e={}){try{const a=["--discover-and-eval","--max-models",String(e.maxModels??80)];e.force&&a.push("--force");const{code:o,stdout:n}=await yt(t,a),r=zt(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(a){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${a?.message||String(a)}`}}}async function Qd(t){try{const{code:e,stdout:a}=await yt(t,["--install-launchagent"]),o=zt(a);return e===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${e?.message||String(e)}`}}}async function yi(t,e){const a=Date.now();try{const{stdout:o}=await yt(t,["--probe-tier",e]),n=zt(o),r=n?.headers||{};return{tier:e,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-a),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:e,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-a,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function Jd(t,e){const a=Date.now(),{stdout:o}=await yt(t,["--probe-quality-tier",e]),n=zt(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-a,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-a),error:n.error?String(n.error):void 0}}async function bi(t,e,a){try{const{code:o,stdout:n}=await yt(t,["--set-tier-ladder",e,JSON.stringify(a)]),r=zt(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${e} (${a.length} modelo${a.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function Xd(t,e){try{const{code:a,stdout:o}=await yt(t,["--clear-tier-ladder",e]),n=zt(o);return a===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${e} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${a}).`}}catch(a){return{ok:!1,message:`Erro ao restaurar tier: ${a?.message||String(a)}`}}}async function Zd(t,e,a){try{const{code:o,stdout:n}=await yt(t,["--qualify-model",e,a]),r=zt(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||e),provider:String(r.provider||a),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:e,provider:a,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:e,provider:a,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const xi={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},ki=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],wi="nexusmind_vip_policy_v1",Yd="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",Cn=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],$o=["OrgFy Iris","OrgFy Bento","Conselho *"],Mn=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],An={version:1,vipModels:[...Cn],blockedModels:[],vipAgentPatterns:[...$o],vipFallbackChain:[...Mn],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function bt(t){return String(t||"").trim().toLowerCase()}function rt(t){const e=new Set,a=[];for(const o of t){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();e.has(r)||(e.add(r),a.push(n))}return a}function eu(t,e){const a=bt(t);return a?e==="nexusmind_anthropic"?!0:a==="gpt-6.1-terra"||a.startsWith("claude-opus")||a.startsWith("claude-sonnet-5")||a==="claude-sonnet-4-6"||a.startsWith("gpt-6")||a.startsWith("gpt-5"):!1}function Xt(){var t,e,a,o;try{const n=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,wi);if(!n){const i=[];try{const l=(o=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:o.call(a,"nexusmind_routing_policy");if(l){const u=JSON.parse(l);Array.isArray(u?.autoAssignBlocked)&&i.push(...u.autoAssignBlocked.map(String))}}catch{}return{...An,blockedModels:rt(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?rt(r.vipModels):[...Cn],blockedModels:Array.isArray(r?.blockedModels)?rt(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?rt([...r.vipAgentPatterns,"OrgFy Bento"]):[...$o],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?rt(r.vipFallbackChain):[...Mn],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?rt(r.explicitAutoOverrides):[]}}catch{return{...An}}}async function Xa(t,e,a){var o,n,r,i;const l={version:1,vipModels:rt(e.vipModels||[]),blockedModels:rt(e.blockedModels||[]),vipAgentPatterns:rt(e.vipAgentPatterns||$o),vipFallbackChain:rt(e.vipFallbackChain||Mn),autoProtectAnthropic:e.autoProtectAnthropic!==!1,explicitAutoOverrides:rt(e.explicitAutoOverrides||[])};let u=Array.isArray(a)?rt(a):[];if(!Array.isArray(a))try{const d=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(d){const v=JSON.parse(d);Array.isArray(v)&&(u=rt(v.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,wi,JSON.stringify(l))}catch{}const s={updatedAt:new Date().toISOString(),vipModels:l.vipModels,blockedModels:rt([...l.blockedModels,...u]),disabledModels:u,vipPolicy:l},c=JSON.stringify(s,null,2)+`
`,m=t?.host;let p=!1;if(typeof m?.writeFile=="function")try{await m.writeFile(Yd,c),p=!0}catch{}if(!p&&typeof m?.spawn=="function")try{const d=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await m.spawn("python",{args:[d]})).exited}catch{}}function Zt(t,e=An){const a=bt(t);if(!a)return!1;for(const o of e.vipAgentPatterns||$o){const n=bt(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(a.startsWith(r)||a.includes(r)))return!0}else if(a===n||a.includes(n))return!0}}return!1}function ga(t,e,a,o){const n=bt(t);return!n||(o||[]).some(r=>bt(r)===n)||(a.blockedModels||[]).some(r=>bt(r)===n)?"blocked":(a.explicitAutoOverrides||[]).some(r=>bt(r)===n)?"auto":(a.vipModels||[]).some(r=>bt(r)===n)||a.autoProtectAnthropic&&e==="nexusmind_anthropic"?"vip":"auto"}function zo(t,e,a){const o=bt(e),n=u=>(u||[]).filter(s=>bt(s)!==o),r=n(t.vipModels),i=n(t.blockedModels),l=n(t.explicitAutoOverrides);return a==="vip"?r.push(e):a==="blocked"?i.push(e):l.push(e),{...t,vipModels:rt(r),blockedModels:rt(i),explicitAutoOverrides:rt(l)}}function Tn(t,e){let a={...t,autoProtectAnthropic:!0,vipModels:rt([...t.vipModels,...Cn])};for(const o of e||[])eu(o.id,o.primaryGroup)&&(a=zo(a,o.id,"vip"));return a}function Fo(t,e){const a=String(e||"").trim();if(!a)return t;const o=bt(a);return(t.vipAgentPatterns||[]).some(n=>bt(n)===o)?{...t,vipAgentPatterns:t.vipAgentPatterns.filter(n=>bt(n)!==o)}:{...t,vipAgentPatterns:rt([...t.vipAgentPatterns,a])}}function Po(t){if(!Array.isArray(t))return[];const e=new Set,a=[];for(const o of t){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;e.has(i)||(e.add(i),a.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return a}function _i(t){const e=(t&&typeof t=="object"?t.tierFallbackGroups:null)||{};return{"tier/vip-iris":Po(e["group/vip-iris"]),"tier/diretoria":Po(e["group/vip-leadership"]),manualTierGroups:Array.isArray(t?.manualTierGroups)?t.manualTierGroups.map(String):[],updatedAt:typeof t?.updatedAt=="string"?t.updatedAt:void 0}}function Si(t,e,a){const o=t&&typeof t=="object"?{...t}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Po(a).map(l=>({...l,manual:!0}));n[e]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(e),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function Ni(t,e){const a=String(t||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of a){let i=r,l="";const u=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(u)i=u[1].trim(),l=u[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,m]=r.split("@",2);i=c.trim(),l=m.trim()}if(!i)continue;l||(l=String(e(i)||"nexusmind_openai").trim()),l.startsWith("nexusmind_")||(l=`nexusmind_${l}`);const s=i.toLowerCase();o.has(s)||(o.add(s),n.push({model:i,provider:l,manual:!0}))}return n}async function Ci(t){const e=t?.host;if(typeof e?.readFile=="function")for(const a of ki)try{const o=await e.readFile(a);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof e?.spawn=="function")try{const a=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await e.spawn("python",{args:[a],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function Mi(t){const e=await Ci(t);return e?_i(e):null}async function Ai(t,e,a){const o=xi[e],n=Po(a).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${e}.`,groupKey:o};const r=t?.host;if(typeof r?.spawn=="function"){const i=await bi(t,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await Ci(t)||{},l=Si(i,o,n);return await r.writeFile(ki[1],JSON.stringify(l,null,2)+`
`),{ok:!0,message:`Escada ${e} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const Lo=48e3;function Ti(t,e=Lo){const a=String(t??""),o=Math.max(256,Math.floor(Number(e)||Lo));if(a.length<=o)return a;const n=p=>`

[... ${p} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(a.length),i=Math.max(64,o-r.length),l=Math.floor(i*.4),u=i-l,s=Math.max(0,a.length-l-u),c=n(s),m=a.slice(0,l)+c+a.slice(a.length-u);return m.length<=o?m:m.slice(0,o)}function Et(t){const e=String(t||"").trim().toLowerCase();return e.includes(":free")||e.includes("-free")||e.includes("/free")||e.endsWith("free")||e.startsWith("pol/")||e.startsWith("pollinations/")}function mt(t){const e=String(t||"").trim().toLowerCase();return e?e==="haiku"||e==="flash"||e==="nex-n2-pro"||e==="grok-4.5"||e==="grok-4.5-latest"||e.startsWith("pol/")||e.startsWith("pollinations/")||e.includes("pol/community/")||e.includes("pollinations/community/")||e.includes("gemini-3.8-flash-medium")||e.includes("gemini-4-hydrogen-medium")||e.includes("mistral-large-4-1t-a52b")||e.includes("gemini-3-pro-low")||e.includes("gemini-3-pro-high")||e.includes("claude-sonnet-5-5")||e.includes("claude-opus-5-5")||e.includes("minimax-m3.1-flash")||e.startsWith("auto/")||e.includes("tab_flash")||e.includes("tab_jump")||e.includes("autocomplete")||e.includes("fim-")||e.includes("embedding")||e.includes("rerank")||e.includes("whisper")||e.includes("tts")||e.includes("imagen")||e.includes("-image")||e.includes("dall-e")||e.includes("moderation")||e.includes("safety-guard")||e.endsWith(":batch"):!0}function Eo(t,e){const a=String(t||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(a)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(a)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(a)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(a)&&(o=58),e==="decision"||e==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(a)?n=95:/(sonnet|mistral-large)/.test(a)?n=70:/(opus|thinking|r1)/.test(a)&&(n=35):e==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(a)?n=95:/(pro|opus|flash)/.test(a)&&(n=75):e==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(a)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(a)?n=82:/(nano|tiny|mini|lite)/.test(a)&&(n=25):e==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(a)?n=98:/(sonnet|pro|grok-4)/.test(a)&&(n=75)),{capability:o,tierMatch:n}}function tu(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_disabled_models");if(!a)return new Set;const o=JSON.parse(a);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function Ii(t,e,a){const o=t?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=a.platformKey==="anthropic"||a.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":a.defaultKey,Authorization:`Bearer ${a.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${a.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},l=Date.now();try{const u=n?{model:e,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:e,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},s=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(u),timeoutMs:9e3}),c=Date.now()-l;return s?.status>=200&&s?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${s?.status??"err"}`}}catch(u){return{online:!1,latencyMs:Date.now()-l,error:String(u?.message||u).slice(0,100)}}}async function Za(t,e,a={}){var o,n;const r=a.tier||"tier2_balanced";let i={};try{const f=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");f&&(i=JSON.parse(f)||{})}catch{}const l=!!a.is_vip,u=l?!1:a.prefer_free!==void 0?!!a.prefer_free:!!i.forceFree,s=l?!0:a.avoid_free!==!1&&!u,c=Math.max(1,Math.min(8,Number(a.max_probes||5))),m=tu(),p=new Set((i.autoAssignBlocked||[]).map(f=>String(f||"").trim().toLowerCase()).filter(Boolean)),d=new Set([...(a.exclude_models||[]).map(f=>String(f||"").trim().toLowerCase()).filter(Boolean),...p]),v=t?.host,b=new Map;if(typeof v?.request=="function"&&await Promise.all(Object.values(e).filter(f=>!!f.defaultKey).map(async f=>{try{const N=await v.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${f.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(N?.status>=200&&N?.status<300&&N!=null&&N.body){const _=JSON.parse(N.body);for(const x of Array.isArray(_?.data)?_.data:[]){const y=String(x?.id||"").trim();!y||mt(y)||m.has(y)||d.has(y.toLowerCase())||b.has(y)||b.set(y,{id:y,group:f})}}}catch{}})),b.size===0)for(const f of Object.values(e))!m.has(f.defaultModel)&&!d.has(f.defaultModel.toLowerCase())&&b.set(f.defaultModel,{id:f.defaultModel,group:f});let h=Array.from(b.values());if(u){const f=h.filter(N=>Et(N.id));f.length>0&&(h=f)}else if(s){const f=h.filter(N=>!Et(N.id));f.length>0&&(h=f)}const g=h.map(f=>{const{capability:N,tierMatch:_}=Eo(f.id,r),x=_*.65+N*.35;return{...f,capability:N,tierMatch:_,preScore:x}}).sort((f,N)=>N.preScore-f.preScore).slice(0,c),w=await Promise.all(g.map(async f=>{const N=await Ii(t,f.id,f.group),_=r==="decision"||r==="tier1_fast"?8:3.5,x=N.latencyMs!==null?Math.min(35,N.latencyMs/1e3*_):35,y=N.online?Number((f.preScore-x).toFixed(2)):-1;return{model:f.id,group:f.group.id,platform:f.group.platformKey,tierMatch:f.tierMatch,capabilityScore:f.capability,latencyMs:N.latencyMs,combinedScore:y,online:N.online,isFree:Et(f.id),error:N.error}}));w.sort((f,N)=>f.online!==N.online?f.online?-1:1:N.combinedScore!==f.combinedScore?N.combinedScore-f.combinedScore:(f.latencyMs??999999)-(N.latencyMs??999999));const S=w.find(f=>f.online)||null;return{ok:!!S,tier:r,selectedModel:S?.model||null,selectedGroup:S?.group||null,selectedPlatform:S?.platform||null,selectedLatencyMs:S?.latencyMs??null,selectedScore:S?.combinedScore??null,candidatesTested:w.length,ranking:w,message:S?`Melhor modelo para '${r}': ${S.model} (${S.group}, ${S.latencyMs}ms, score ${S.combinedScore}).`:`Nenhum dos ${w.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function $i(t,e,a){var o,n,r;const i=a.is_vip??Zt(a.agente,Xt()),l=await Za(t,e,{...a,is_vip:i});if(!l.ok||!l.selectedModel)return{...l,applied:!1,agentKey:null,previousModel:null};const u=t?.agents,s=((o=u?.snapshot)==null?void 0:o.call(u))||{},c=[...s.running||[],...s.agents||[]],m=String(a.agente||"").trim().toLowerCase(),p=c.find(b=>String(b?.key||"").toLowerCase()===m||String(b?.name||"").toLowerCase()===m||String(b?.name||"").toLowerCase().includes(m));if(!p||typeof u?.save!="function")return{...l,applied:!1,agentKey:p?.key||null,previousModel:((n=p?.config)==null?void 0:n.model)||null,message:`${l.message} (Agente '${a.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const d=((r=p?.config)==null?void 0:r.model)||null,v={...p.config&&typeof p.config=="object"?p.config:{},model:l.selectedModel,provider:l.selectedGroup||"nexusmind_antigravity"};return await u.save(p.key,{config:v}),{...l,applied:!0,agentKey:p.key,previousModel:d,message:`Agente '${p.name||p.key}' atualizado de '${d||"padr\xE3o"}' para '${l.selectedModel}' (${l.selectedGroup}, ${l.selectedLatencyMs}ms).`}}const zi="nexusmind_decisions_config_v1",au="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function In(t){var e,a;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,zi);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),l=i&&!mt(i)?i:o.primaryModel,u=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(m=>String(m||"").trim()).filter(m=>!!m&&!mt(m)&&m!=="gpt-6.1-terra"&&m!=="grok-4.1-fast"):[],s=u.length>0?u:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:l,fallbackModels:s,autoRankFallback:c}}catch{return o}}function ou(t,e){var a,o;try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,zi,JSON.stringify(e))}catch{}try{const n=t?.host;typeof n?.writeFile=="function"&&n.writeFile(au,JSON.stringify(e,null,2))}catch{}}function Fi(t,e,a){const o=String(t||"").toLowerCase(),n=Object.values(e),r=i=>n.find(l=>l.platformKey===i&&l.defaultKey)||n.find(l=>l.platformKey===i);if(o.includes("grok")){const i=e.nexusmind_grok||r("grok");if(i)return i}if(o.includes("claude")){const i=e.nexusmind_anthropic||r("anthropic");if(i)return i}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const i=e.nexusmind_antigravity||r("antigravity");if(i)return i}if(o.includes("gemini")){const i=e.nexusmind_gemini||r("gemini")||e.nexusmind_antigravity||r("antigravity");if(i)return i}return e.nexusmind_openai?e.nexusmind_openai:n.find(i=>!!i.defaultKey)||a}function nu(t){var e,a,o,n;const r=new Set;for(const i of Object.values(t))i!=null&&i.defaultModel&&!mt(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,"nexusmind_model_ranking");if(i){const l=JSON.parse(i);for(const u of Array.isArray(l?.models)?l.models:[])u!=null&&u.model&&!mt(u.model)&&u?.online!==!1&&!(u!=null&&u.isDisabled)&&!Et(u.model)&&r.add(String(u.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const l=JSON.parse(i);for(const u of Array.isArray(l)?l:[])u!=null&&u.id&&!mt(u.id)&&!Et(u.id)&&r.add(String(u.id))}}catch{}return Array.from(r)}function ru(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_model_ranking");if(!a)return[];const o=JSON.parse(a);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Et(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function Pi(t,e){const a=e.nexusmind_antigravity||Object.values(e)[0],o=a?.defaultModel||"gemini-3.8-flash-medium",n=new Set,r=()=>{for(const u of Array.from(n))try{u()}catch{}},i=t?.react,l=i!=null&&i.createElement?function(){const u=i.createElement,[s,c]=i.useState(()=>In()),[m,p]=i.useState(()=>In().fallbackModels.join(", ")),[d,v]=i.useState(""),[b,h]=i.useState({busy:!1,text:""}),g=i.useMemo(()=>nu(e),[]),w=(x,y)=>{c(x),p(x.fallbackModels.join(", ")),ou(t,x),r(),v(y)},S=()=>{const x=String(s.primaryModel||"").trim()||o,y=m.split(/[,\n]+/).map(C=>C.trim()).filter(C=>!!C&&C.toLowerCase()!==x.toLowerCase());w({primaryModel:x,fallbackModels:Array.from(new Set(y)),autoRankFallback:s.autoRankFallback},`Salvo: ${x} (+ ${y.length} fallback${y.length===1?"":"s"})`)},f=async()=>{h({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const x=await Za(t,e,{tier:"decision",max_probes:5});if(x.ok&&x.selectedModel){const y=x.ranking.filter(T=>T.online&&T.model!==x.selectedModel).map(T=>T.model),C=Array.from(new Set([...y,...s.fallbackModels])).filter(T=>T!==x.selectedModel);w({primaryModel:x.selectedModel,fallbackModels:C.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${x.selectedModel} (${x.selectedLatencyMs}ms)`),h({busy:!1,ok:!0,text:`Online: ${x.selectedModel} (${x.selectedLatencyMs}ms)`})}else h({busy:!1,ok:!1,text:x.message})}catch(x){h({busy:!1,ok:!1,text:`Erro ao testar: ${x?.message||x}`})}},N=async()=>{const x=String(s.primaryModel||"").trim()||o,y=Fi(x,e,a);h({busy:!0,text:`Pingando ${x} via ${y.id}...`});const C=await Ii(t,x,y);h({busy:!1,ok:C.online,text:C.online?`OK \xB7 ${x} respondeu em ${C.latencyMs}ms (${y.id})`:`FALHA \xB7 ${x} (${C.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},_={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return u("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},u("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},u("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),u("input",{type:"text",value:s.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:x=>{v(""),c({...s,primaryModel:x.target.value})},style:_}),u("select",{value:g.includes(s.primaryModel)?s.primaryModel:"",onChange:x=>{x.target.value&&(v(""),c({...s,primaryModel:x.target.value}))},style:{..._,cursor:"pointer"}},u("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...g.map(x=>u("option",{key:x,value:x},x)))),u("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},u("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),u("input",{type:"text",value:m,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:x=>{v(""),p(x.target.value)},style:_})),u("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},u("input",{type:"checkbox",checked:s.autoRankFallback,onChange:x=>{v(""),c({...s,autoRankFallback:!!x.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),u("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},u("button",{type:"button",onClick:S,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),u("button",{type:"button",onClick:N,disabled:b.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:b.busy?"wait":"pointer"}},b.busy?"Testando...":"Testar Modelo"),u("button",{type:"button",onClick:f,disabled:b.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:b.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),d&&u("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},d),b.text&&u("div",{style:{fontSize:"11px",color:b.ok===!1?"#fca5a5":b.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},b.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>a!=null&&a.defaultKey?"ready":"needs-setup",subscribe:u=>(n.add(u),()=>{n.delete(u)}),...l?{Settings:l}:{},decide:async(u,s)=>{var c;const m=t?.host;if(typeof m?.request!="function")return{outcome:"failed",reason:"unavailable"};const p=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(u.questions||{}).map(([g,w])=>{var S;return w.type==="yes_no"?`- "${g}" (yes_no): ${w.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:w.type==="choice"?`- "${g}" (choice): ${w.instructions} | opcoes: ${JSON.stringify(w.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${g}" (score): ${w.instructions} | niveis 0..${(((S=w.levels)==null?void 0:S.length)||2)-1}: ${JSON.stringify(w.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",Ti(u.state,Lo)].join(`
`),d=async(g,w)=>{var S,f,N,_,x,y,C,T,k;if((S=s?.signal)!=null&&S.aborted)return{outcome:"failed",reason:"timeout"};const P=g.platformKey==="anthropic"||g.id==="nexusmind_anthropic",q=P?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",I=P?{"x-api-key":g.defaultKey,Authorization:`Bearer ${g.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${g.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},E=P?{model:w,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:p}]}:{model:w,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:p}]},L=await m.request({url:q,method:"POST",headers:I,body:JSON.stringify(E),timeoutMs:Math.min(5500,Math.max(2e3,Number(u.timeoutMs||5500)))});if(!L||L.status<200||L.status>=300||!L.body)return null;const M=JSON.parse(L.body),W=(P?String(((_=(N=(f=M?.content)==null?void 0:f.find)==null?void 0:N.call(f,ne=>ne?.type==="text"))==null?void 0:_.text)||((y=(x=M?.content)==null?void 0:x[0])==null?void 0:y.text)||"").trim():String(((k=(T=(C=M?.choices)==null?void 0:C[0])==null?void 0:T.message)==null?void 0:k.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),F=W.indexOf("{"),K=W.lastIndexOf("}"),Q=F>=0&&K>F?W.slice(F,K+1):W,B=JSON.parse(Q);if(!B||typeof B!="object")return null;const Z={};for(const[ne,j]of Object.entries(u.questions||{})){const ce=B[ne];if(!ce||typeof ce!="object")return null;if(j.type==="yes_no"){const ie=Math.max(0,Math.min(1,Number(ce.probability??(ce.answer?1:0))));Z[ne]={type:"yes_no",probability:Number.isFinite(ie)?ie:.5}}else if(j.type==="choice"){const ie=Object.keys(j.options||{}),D=ie.includes(String(ce.choice))?String(ce.choice):ie[0],ee=Number(ce.confidence??.8),J=Number.isFinite(ee)?Math.max(0,Math.min(1,ee)):.8,R={};if(ce.probabilities&&typeof ce.probabilities=="object"){for(const[se,te]of Object.entries(ce.probabilities))if(ie.includes(se)){const fe=Number(te);Number.isFinite(fe)&&(R[se]=Math.max(0,Math.min(1,fe)))}}Object.keys(R).length===0&&D&&(R[D]=J),Z[ne]={type:"choice",choice:D,confidence:J,probabilities:R}}else if(j.type==="score"){const ie=Array.isArray(j.levels)?j.levels.map(String):[],D=Math.max(1,ie.length-1),ee=Number(ce.score??0),J=Number.isFinite(ee)?Math.max(0,Math.min(D,ee)):0,R=Number(ce.confidence??.8),se=Number.isFinite(R)?Math.max(0,Math.min(1,R)):.8,te={};if(ce.probabilities&&typeof ce.probabilities=="object")for(const[fe,z]of Object.entries(ce.probabilities)){const V=Number(z);if(!Number.isFinite(V))continue;const re=Math.max(0,Math.min(1,V));if(/^\d+$/.test(fe)&&Number(fe)>=0&&Number(fe)<=D)te[fe]=re;else{const Pe=ie.findIndex(Te=>Te.toLowerCase()===fe.toLowerCase());Pe>=0&&(te[String(Pe)]=re)}}Object.keys(te).length===0&&(te[String(Math.round(J))]=se),Z[ne]={type:"score",score:J,confidence:se,probabilities:te}}}return{outcome:"answered",model:w,answers:Z}},v=In(),b=[v.primaryModel,...v.fallbackModels,...v.autoRankFallback?ru():[],...Object.values(e).map(g=>g.defaultModel)].map(g=>String(g||"").trim()).filter(Boolean),h=Array.from(new Set(b)).slice(0,6);try{for(const g of h){if((c=s?.signal)!=null&&c.aborted)return{outcome:"failed",reason:"timeout"};const w=Fi(g,e,a);try{const S=await d(w,g);if(S)return S}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const $n={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},Li="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",iu=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],su=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],lu="nexusmind_model_ranking",Ei="nexusmind_routing_policy";function fa(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Ei);if(!a)return{...$n};const o=JSON.parse(a);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...$n}}}function du(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,Ei,JSON.stringify(t))}catch{}}function Di(t){return typeof t=="string"?t:t instanceof Uint8Array?new TextDecoder("utf-8").decode(t):t instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(t)):ArrayBuffer.isView(t)?new TextDecoder("utf-8").decode(new Uint8Array(t.buffer,t.byteOffset,t.byteLength)):String(t??"")}function xt(t,e){const a=String(t||"").toLowerCase(),o=Object.values(e),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(a.includes("grok")){const r=e.nexusmind_grok||n("grok");if(r)return r}if(a.includes("/")||a.includes(":free")){const r=e.nexusmind_openai||n("openai");if(r)return r}if(a.includes("antigravity")||a.includes("thinking")||a.includes("-high")||a.includes("-medium")||a.includes("-low")){const r=e.nexusmind_antigravity||n("antigravity");if(r)return r}if(a.includes("gemini")){const r=e.nexusmind_gemini||n("gemini")||e.nexusmind_antigravity||n("antigravity");if(r)return r}if(a.includes("claude")){const r=e.nexusmind_anthropic||n("anthropic");if(r)return r}return e.nexusmind_openai?e.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function Yt(t){var e;const a=t?.host;if(typeof a?.readFile!="function")return{sampleSize:0,byModel:{}};for(const o of iu)try{const n=await a.readFile(o);if(!n)continue;const r=JSON.parse(Di(n));if(r&&typeof r.byModel=="object"&&r.sampleSize>0)return{sampleSize:Number(r.sampleSize||0),byModel:r.byModel}}catch{}for(const o of su)try{const n=await a.readFile(o);if(!n||(typeof n=="string"?n.length:n?.byteLength??0)>12e6)continue;const r=JSON.parse(Di(n)),i=Array.isArray((e=r?.data)==null?void 0:e.items)?r.data.items:Array.isArray(r?.items)?r.items:Array.isArray(r)?r:[];if(i.length===0)continue;const l=new Map;for(const s of i){const c=String(s?.model||"").trim();if(!c)continue;let m=l.get(c);m||(m={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},l.set(c,m)),m.calls+=1;const p=Number(s?.actual_cost??s?.total_cost??0);Number.isFinite(p)&&p>=0&&(m.cost+=p);const d=Number(s?.duration_ms);Number.isFinite(d)&&d>0&&d<6e5&&(m.durSum+=d,m.durN+=1);const v=Number(s?.first_token_ms);Number.isFinite(v)&&v>0&&v<12e4&&(m.ttftSum+=v,m.ttftN+=1);const b=Number(s?.input_tokens??0),h=Number(s?.cache_read_tokens??0);Number.isFinite(b)&&b>0&&(m.inputTok+=b),Number.isFinite(h)&&h>0&&(m.cacheReadTok+=h),typeof s?.created_at=="string"&&(!m.lastSeen||s.created_at>m.lastSeen)&&(m.lastSeen=s.created_at)}const u={};for(const[s,c]of l.entries()){const m=c.inputTok+c.cacheReadTok;u[s]={calls:c.calls,avgDurationMs:c.durN>0?Math.round(c.durSum/c.durN):null,avgFirstTokenMs:c.ttftN>0?Math.round(c.ttftSum/c.ttftN):null,totalCostUsd:Number(c.cost.toFixed(4)),avgCostUsd:c.calls>0?Number((c.cost/c.calls).toFixed(6)):0,cacheHitPct:m>0?Number((c.cacheReadTok/m*100).toFixed(1)):null,lastSeenAt:c.lastSeen}}return{sampleSize:i.length,byModel:u}}catch{}return{sampleSize:0,byModel:{}}}function uu(t,e,a,o,n){const r=e==="geral"?"tier2_balanced":e,{capability:i,tierMatch:l}=Eo(t,r),u=a?.calls??0,s=u>0?Math.min(100,Math.round(Math.log10(u+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):a!=null&&a.avgFirstTokenMs&&a.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-a.avgFirstTokenMs/1e3*8))):a!=null&&a.avgDurationMs&&a.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-a.avgDurationMs/1e3*1.4))));const m=a?.avgCostUsd??0,p=m<=0?100:Math.max(10,Math.round(100-Math.min(90,m*1800)));let d;n.strategy==="speed"||e==="tier1_fast"||e==="decision"?d=c*.4+l*.3+s*.15+i*.15:n.strategy==="quality"||e==="tier3_frontier"||e==="reasoning"?d=i*.48+l*.32+s*.1+c*.1:n.strategy==="cost"?d=p*.4+l*.25+s*.2+i*.15:d=i*.32+l*.28+s*.22+c*.18,a!=null&&a.cacheHitPct&&a.cacheHitPct>=50&&(d+=Math.min(5,(a.cacheHitPct-40)/12));const v=Et(t);return n.forceFree?d+=v?18:-25:v&&(d-=20),o?.status==="ok"?d+=8:o?.status==="error"&&(d-=60),{score:Number(Math.max(0,Math.min(100,d)).toFixed(1)),capabilityScore:i,tierMatchScore:l,adoptionScore:s,speedScore:c}}const cu=["group/frontier","group/reasoning","group/code","group/fast"],pu={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function mu(t){const{modelId:e,targetTier:a,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:l}=t,u=e.toLowerCase(),s=l,c=[];if(s&&typeof s=="object")for(const m of cu){const p=s[m];Array.isArray(p)&&p.some(d=>String(d?.model||"").trim().toLowerCase()===u)&&c.push(m)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const m=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${m}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const m=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(r.online===!1){const m=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${m}`}}if(s&&typeof s=="object"){const m=pu[a];if(m?c.includes(m):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const p=c.map(d=>d.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${p})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function ea(t){var e,a,o;const n=t.tier||"geral",r={...$n,...t.policy||{},forceFree:((e=t.policy)==null?void 0:e.forceFree)??t.avoidFree===!1,autoAssignBlocked:Array.isArray((a=t.policy)==null?void 0:a.autoAssignBlocked)?t.policy.autoAssignBlocked:[],tierPins:(o=t.policy)!=null&&o.tierPins?{...t.policy.tierPins}:{}},i=new Set(t.disabledModels||[]),l=new Set(r.autoAssignBlocked.map(f=>f.toLowerCase())),u=t.liveProbes||{},s=t.qualityBench||{},c=t.quarantines||{},m=new Map;for(const f of t.controlPlaneModels||[]){const N=String(f?.model||"").trim();N&&m.set(N.toLowerCase(),f)}const p=new Map;for(const f of t.controlPlaneModels||[]){const N=String(f?.model||"").trim();if(!N||mt(N))continue;const _=f.provider&&t.groups[f.provider]||xt(N,t.groups);p.set(N,{id:N,group:_})}for(const f of t.catalogModels||[]){const N=String(f?.id||"").trim();if(!N||mt(N)||p.has(N))continue;const _=f.primaryGroup&&t.groups[f.primaryGroup]||Array.isArray(f.groups)&&f.groups[0]&&t.groups[f.groups[0]]||xt(N,t.groups);p.set(N,{id:N,group:_})}for(const f of Object.keys(t.usageByModel||{}))!mt(f)&&!p.has(f)&&p.set(f,{id:f,group:xt(f,t.groups)});for(const f of Object.values(t.groups))f.defaultModel&&!mt(f.defaultModel)&&!p.has(f.defaultModel)&&p.set(f.defaultModel,{id:f.defaultModel,group:f});const d=f=>{var N;const _=[];for(const x of p.values()){const y=t.usageByModel[x.id],C=u[x.id],T=s[x.id],k=m.get(x.id.toLowerCase()),P=c[x.id],q=i.has(x.id),I=mt(x.id);if(I)continue;const E=k?.policyState==="blocked",L=t.vipPolicy?ga(x.id,x.group.id,t.vipPolicy,t.disabledModels):q||E||l.has(x.id.toLowerCase())?"blocked":k?.policyState==="vip"?"vip":"auto",M=I||E||l.has(x.id.toLowerCase())||L!=="auto",W=!!(k!=null&&k.quarantined)||!!(k!=null&&k.quarantineReason),F=!!P||W,K=k?.quarantineReason||P?.reason,Q=mu({modelId:x.id,targetTier:f,isDisabled:q,accessMode:L,cpRow:k,qEntry:P,controlPlaneTierLadders:t.controlPlaneTierLadders}),B=Et(x.id),Z=y?.avgCostUsd??k?.avgCostUsd??0,ne=r.maxCostPerReqUsd!==null&&Z>0&&Z>r.maxCostPerReqUsd,j=r.forceFree?!B:!1,ce=C?.status==="ok"?!0:C?.status==="error"?!1:typeof k?.online=="boolean"?k.online:T?T.online:null,ie=typeof k?.toolCallOk=="boolean"?k.toolCallOk:T?T.toolCallOk:null,D=!q&&!M&&!F&&ce!==!1&&ie!==!1&&!ne&&!j,ee=uu(x.id,f,y,C,r);let J=ee.score;if(k&&typeof k.evalScore=="number"){const R=(N=k.tierScores)==null?void 0:N[f];J=Number(Math.max(0,Math.min(100,typeof R=="number"?R:k.evalScore)).toFixed(1))}else T&&(J=T.online?Number(Math.max(0,Math.min(100,ee.score*.55+T.qualityScore*.45+(T.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((ee.score-50).toFixed(1))));F&&(J=Math.max(0,Number((J-45).toFixed(1)))),L==="blocked"&&(J=0),_.push({rank:0,model:x.id,group:x.group.id,platform:x.group.platformKey,isFree:B,isDisabled:q,autoAssignBlocked:M,accessMode:L,quarantined:F,quarantineReason:K,inLadder:Q.inLadder,ladderTiers:Q.ladderTiers,ladderExclusionReason:Q.ladderExclusionReason,qualityScore:typeof k?.qualityScore=="number"?k.qualityScore:T?T.qualityScore:null,toolCallOk:ie,eligibleForAuto:D,score:q?-1:J,capabilityScore:ee.capabilityScore,tierMatchScore:ee.tierMatchScore,adoptionScore:ee.adoptionScore,speedScore:ee.speedScore,online:ce,pingLatencyMs:typeof C?.latency=="number"?C.latency:k?.latencyMs??T?.latencyMs??null,pingError:C?.errorMsg||(T!=null&&T.online||T==null?void 0:T.errorMsg),calls:y?.calls??k?.calls??0,avgDurationMs:y?.avgDurationMs??null,avgFirstTokenMs:y?.avgFirstTokenMs??null,cacheHitPct:y?.cacheHitPct??null,avgCostUsd:Z,totalCostUsd:y?.totalCostUsd??0})}return _.sort((x,y)=>{if(x.isDisabled!==y.isDisabled)return x.isDisabled?1:-1;const C=x.accessMode==="blocked",T=y.accessMode==="blocked";if(C!==T)return C?1:-1;if(x.online===!1!=(y.online===!1))return x.online===!1?1:-1;const k=x.toolCallOk===!0,P=y.toolCallOk===!0;return k!==P?k?-1:1:y.score!==x.score?y.score-x.score:y.calls!==x.calls?y.calls-x.calls:(x.pingLatencyMs??999999)-(y.pingLatencyMs??999999)}),_.forEach((x,y)=>{x.rank=y+1}),_},v=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],b={};let h=[];for(const f of v){const N=d(f);f===n&&(h=N);const _=r.tierPins[f],x=_?N.find(C=>C.model===_&&!C.isDisabled&&!C.autoAssignBlocked&&C.online!==!1):void 0,y=x||N.find(C=>C.eligibleForAuto)||N.find(C=>!C.isDisabled&&!C.autoAssignBlocked&&C.online!==!1)||null;b[f]=y?{model:y.model,group:y.group,platform:y.platform,score:y.score,pingLatencyMs:y.pingLatencyMs,calls:y.calls,online:y.online,avgCostUsd:y.avgCostUsd,cacheHitPct:y.cacheHitPct,pinned:!!x}:null}const g=t.usageSampleSize>0,w=Object.values(u).some(f=>f.status==="ok"||f.status==="error"),S=g&&w?"gateway_usage+live_probe":g?"gateway_usage":w?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:S,usageSampleSize:t.usageSampleSize,tier:n,policy:r,bestByTier:b,models:h}}async function zn(t,e){var a,o;const n=JSON.stringify({...e,models:e.models.slice(0,80)},null,2);try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,lu,n)}catch{}const r=t?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(Li,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),l=`import base64, os; p=${JSON.stringify(Li)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[l]})).exited,!0}catch{}return!1}const Oi="http://127.0.0.1:4199";function Do(t,e){const a=String(t||"").trim().toLowerCase(),o=String(e||"").trim().toLowerCase();return a.startsWith("tier/")||o==="nexusmind_router"}function Ui(t,e){if(Do(t,e?.id))return{url:`${Oi}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const a=e?.id==="nexusmind_anthropic";return{url:a?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:a,groupId:e?.id||"nexusmind_openai"}}function Ya(t,e){if(typeof e=="number"&&Number.isFinite(e)&&e>0)return e;const a=String(t||""),o=a.match(/\bHTTP\s*(\d{3})\b/i)||a.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function Fn(t,e,a){const o=Ya(e,a),n=String(e||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(t!=="unknown"&&t!=="ok"){const i=o?`HTTP ${o} (${t})`:t;return!n||n.toLowerCase()===t?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function gu(t,e,a){const o=String(t||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(e)&&!Number.isFinite(a))return null;const n=Math.max(0,Number(e||0)),r=Math.max(0,Number(a||0));if(n===0&&r===0)return null;let i=1,l=3;return o.includes("opus")?(i=15,l=75):o.includes("sonnet")?(i=3,l=15):o.includes("haiku")?(i=.8,l=4):o.includes("flash")?(i=.15,l=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,l=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,l=10):o.includes("grok")&&(i=.5,l=1.5),Number((n/1e6*i+r/1e6*l).toFixed(6))}const qi="nexusmind_quality_bench_v1",fu="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",vu="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function Ri(t,e,a){const o=t?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(e,a),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(a))),r=`import base64, os; p=${JSON.stringify(e)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function hu(t){const e=Object.values(t).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),a=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of e){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",l=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",u=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";a.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${l} | ${u} |`)}return a.join(`
`)+`
`}async function Pn(t,e){if(!e||Object.keys(e).length===0)return!1;const a=hu(e);return Ri(t,vu,a)}function va(t,e){const a=String(t||"").toLowerCase();return a.includes("weekly limit")||a.includes("limit")&&a.includes("resets")?"weekly_limit":a.includes("malformed_function_call")||a.includes("malformed function")||a.includes("invalid tool")||a.includes("tool_use")&&a.includes("invalid")?"malformed_tool":a.includes("stream ended")||a.includes("upstream response stream")||a.includes("unexpected eof")||a.includes("premature close")?"stream_cut":e===404||a.includes("resource not found")||a.includes("(404)")||a.includes("model not found")?"not_found":e===429||a.includes("429")||a.includes("rate limit")||a.includes("too many requests")||a.includes("quota")?"rate_limit":e===401||e===403||a.includes("unauthorized")||a.includes("invalid api key")||a.includes("forbidden")?"auth_error":a.includes("timeout")||a.includes("timed out")||a.includes("aborted")||a.includes("etimedout")?"timeout":typeof e=="number"&&e>=500||/\b50[0234]\b/.test(a)||a.includes("server error")||a.includes("bad gateway")?"server_error":"unknown"}function Aa(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,qi);if(!a)return{};const o=JSON.parse(a);return o&&typeof o=="object"?o:{}}catch{return{}}}async function Ln(t,e){var a,o;try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,qi,JSON.stringify(e))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(e).length,results:e},null,2);await Ri(t,fu,n)}async function En(t,e,a){var o,n,r,i;const l=new Date().toISOString(),u=t?.host,s=Ui(e,a),{url:c,isLocalRouter:m,isAnthropic:p,groupId:d}=s;if(m&&typeof u?.spawn!="function"&&typeof u?.request!="function")return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!m&&typeof u?.request!="function")return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const v=m?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:p?{"x-api-key":a.defaultKey,Authorization:`Bearer ${a.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${a.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},b=p?{model:e,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:e,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},h=Date.now();try{let g=0,w="",S=null,f=0,N=null,_=null;if(m&&typeof u?.spawn=="function"){const E=await Jd(t,e);g=E.status,f=E.latencyMs,N=((o=E.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,_=((n=E.headers)==null?void 0:n["x-nexusmind-provider"])||null,E.body&&typeof E.body=="object"?(S=E.body,w=JSON.stringify(E.body)):typeof E.body=="string"?w=E.body:E.error&&(w=E.error)}else{const E=await u.request({url:c,method:"POST",headers:v,body:JSON.stringify(b),timeoutMs:m?25e3:14e3});f=Date.now()-h,g=Number(E?.status||0),w=String(E?.body||"");const L=E?.headers||{};N=L["x-nexusmind-actual-model"]||L["X-NexusMind-Actual-Model"]||null,_=L["x-nexusmind-provider"]||L["X-NexusMind-Provider"]||null}if(!g||g<200||g>=300){const E=va(w,g||void 0);return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:f,qualityScore:0,httpStatus:g||void 0,endpoint:c,resolvedModel:N,resolvedProvider:_,errorKind:E,errorMsg:`HTTP ${g||"err"} \xB7 ${w.slice(0,140)}`}}if(!S)try{S=JSON.parse(w)}catch{return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:f,qualityScore:0,httpStatus:g,endpoint:c,resolvedModel:N,resolvedProvider:_,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(S!=null&&S.error){const E=typeof S.error=="string"?S.error:JSON.stringify(S.error),L=va(E,g);return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:f,qualityScore:0,httpStatus:g,endpoint:c,resolvedModel:N,resolvedProvider:_,errorKind:L,errorMsg:E.slice(0,140)}}let x=!1,y=!1;if(p){const E=Array.isArray(S?.content)?S.content:[],L=E.find(M=>M?.type==="tool_use"&&M?.name==="check_status");L&&L.input&&typeof L.input=="object"?(x=!0,y=!0):E.some(M=>M?.type==="text"&&String(M?.text||"").trim().length>0)&&(y=!0)}else{const E=(i=(r=S?.choices)==null?void 0:r[0])==null?void 0:i.message,L=(Array.isArray(E?.tool_calls)?E.tool_calls:[]).find(M=>{var W;return((W=M?.function)==null?void 0:W.name)==="check_status"});if(L)try{const M=typeof L.function.arguments=="string"?JSON.parse(L.function.arguments):L.function.arguments;M&&typeof M=="object"&&(x=!0,y=!0)}catch{x=!1,y=!0}else typeof E?.content=="string"&&E.content.trim().length>0&&(y=!0)}const C=Math.max(0,Math.min(25,Math.round(25-f/1e3*2.5))),T=(x?45:0)+(y?30:0)+C,k=S?.usage||{},P=Number(k.input_tokens??k.prompt_tokens??0)||0,q=Number(k.output_tokens??k.completion_tokens??0)||0,I=gu(N||e,P,q);return{model:e,group:d,testedAt:l,online:!0,toolCallOk:x,streamOk:y,latencyMs:f,qualityScore:T,inputTokens:P,outputTokens:q,estimatedCostUsd:I,httpStatus:g,endpoint:c,resolvedModel:N,resolvedProvider:_,errorKind:"ok",...x?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(g){const w=Date.now()-h,S=String(g?.message||g),f=Ya(S);return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:w,qualityScore:0,httpStatus:f,endpoint:c,errorKind:va(S,f),errorMsg:S.slice(0,140)}}}async function eo(t,e,a){const o={...Aa()},n=e.length;let r=0;const i=[...e],l=async()=>{for(;i.length>0;){const u=i.shift();if(!u)break;const s=await En(t,u.model,u.group);o[u.model]=s,r+=1;try{a?.(r,n,s)}catch{}}};return await Promise.all([l(),l()]),await Ln(t,o),o}const yu=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let Bi=!1;function Ta(t,e){if(!(!t||typeof t!="object"&&typeof t!="function"))try{return t[e]}catch{return}}function Ia(t){var e,a;const o={foundNames:[]};if(!t||typeof t!="object")return o;const n=[];try{const l=typeof((e=t.reflect)==null?void 0:e.get)=="function"?t.reflect.get("icons"):null;l&&typeof l=="object"&&n.push(l)}catch{}try{const l=typeof((a=t.reflect)==null?void 0:a.get)=="function"?t.reflect.get("ui"):null;if(l&&typeof l=="object"){n.push(l);const u=Ta(l,"icons");u&&typeof u=="object"&&n.push(u)}}catch{}const r=Ta(t,"ui");if(r&&typeof r=="object"){n.push(r);const l=Ta(r,"icons");l&&typeof l=="object"&&n.push(l)}const i=Ta(t,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Ta(t,"reflect")&&!i&&n.push(t);for(const{brand:l,keys:u}of yu)for(const s of n){let c=!1;for(const m of u){const p=Ta(s,m);if(typeof p=="function"){o[l]=p,o.foundNames.includes(m)||o.foundNames.push(m),c=!0;break}}if(c)break}if(!Bi&&n.length>0){Bi=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function ha(t){const e=String(t.model||"").trim().toLowerCase(),a=String(t.platform||"").trim().toLowerCase(),o=String(t.groupId||"").trim().toLowerCase(),n=String(t.groupLabel||"").trim().toLowerCase();if(e){if(e.includes("claude")||e.startsWith("anthropic/"))return"claude";if(e.startsWith("gpt-")||e.includes("/gpt-")||/^o[134]($|[-_])/.test(e)||e.includes("codex")||e.startsWith("openai/")||e.includes("chatgpt"))return"openai";if(e.includes("gemma"))return"google";if(e.includes("gemini")||e.includes("imagen"))return"gemini";if(e.startsWith("google/"))return"google";if(e.includes("antigravity"))return"antigravity";if(e.includes("grok")||e.startsWith("xai/")||e.startsWith("x-ai/"))return"grok";if(e.includes("nemotron")||e.startsWith("nvidia/")||e.includes("nvidia-"))return"nvidia";if(e.includes("deepseek"))return"deepseek";if(e.includes("glm")||e.includes("zhipu")||e.startsWith("zai/")||e.startsWith("z-ai/"))return"glm";if(e.includes("kimi")||e.includes("moonshot"))return"kimi";if(e.includes("qwen")||e.includes("qwq"))return"qwen";if(e.includes("minimax"))return"minimax";if(e.includes("mistral")||e.includes("mixtral")||e.includes("codestral")||e.includes("magistral")||e.includes("pixtral"))return"mistral";if(e.includes("llama")||e.startsWith("meta-llama/")||e.startsWith("meta/"))return"llama"}const r=`${a} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const Dt=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),bu=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),kt="#",xu="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",ku="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",Dn={claude:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("image",{href:xu,width:32,height:32})),openai:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${kt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),t("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${kt}2D2D2D`,stroke:`${kt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),t("path",{fill:`${kt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),t("polygon",{fill:`${kt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),t("path",{fill:`${kt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("image",{href:ku,width:48,height:48})),goose:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("rect",{width:800,height:800,rx:120,fill:`${kt}09090b`}),t("path",{fill:`${kt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),t("path",{fill:`${kt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${kt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),t("path",{fill:`${kt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),t("path",{fill:`${kt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),t("path",{fill:`${kt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function wu(t,e,a,o){const n=e!=="unknown"?bu[e]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return t("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${a}px`,height:`${a}px`,fontSize:`${Math.max(10,Math.round(a*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const ji=new WeakMap;function Wi(t,e,a){const o=Dn[e];if(typeof o!="function")return null;if(typeof t!="function")return o(t,a);let n=ji.get(t);n||(n=new Map,ji.set(t,n));const r=`${e}:${a}`;if(n.has(r))return n.get(r);const i=o(t,a);return n.set(r,i),i}function et(t,e){const a=t.createElement,o=e.brand||ha({model:e.model,platform:e.platform,groupId:e.groupId,groupLabel:e.groupLabel}),n=typeof e.size=="number"&&Number.isFinite(e.size)?e.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=e.title||Dt[o]||"Modelo",l=e.hostIcons||(e.hostUI?Ia(e.hostUI):null),u=l&&(o==="claude"?l.claude:o==="openai"?l.openai:o==="grok"?l.grok:o==="deepseek"?l.deepseek:o==="glm"?l.glm:o==="kimi"?l.kimi:o==="goose"?l.goose:o==="pi"?l.pi:null),s=Dn[o],c=typeof u=="function"?a(u,{size:r}):typeof s=="function"?Wi(a,o,r):wu(a,o,r,String(e.model||e.groupLabel||i));return a("span",{className:e.className?`nm-brand-logo ${e.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof u=="function"?"true":"false","data-official-artwork":typeof s=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const Oo=`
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
`;function _u(t,e,a=16){const o=t.createElement,n={viewBox:"0 0 24 24",width:a,height:a,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(e){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function st(t,e){var a,o;const n=t.createElement,r=e["aria-label"],i=e.title||r,l=_u(t,e.kind,16),u=(a=e.hostUI)==null?void 0:a.IconButton,s=(o=e.hostUI)==null?void 0:o.Tooltip;let c;if(typeof u=="function"){const m=e.destructive?"destructive-quiet":e.active?"tint":"bare";c=n(u,{"aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,icon:l,variant:m,size:"xs",shape:"control",disabled:!!(e.disabled||e.busy),title:i,onClick:e.onClick,...e.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,"data-active":e.active?"true":"false","data-destructive":e.destructive?"true":void 0,"data-busy":e.busy?"true":void 0,"data-icon-action":e.kind,title:i,disabled:!!(e.disabled||e.busy),onClick:e.onClick,...e.dataAttrs||{}},l);return typeof s=="function"&&i?n(s,{content:i},c):c}function On(t,e,a){const o=t.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":e},...a)}const Gi={live:"ao vivo",stale:"desatualizado",error:"erro"};function to(t){if(t==null)return null;if(t instanceof Date){const e=t.getTime();return Number.isFinite(e)?e:null}if(typeof t=="number")return Number.isFinite(t)?t<1e12?t*1e3:t:null;if(typeof t=="string"&&t.trim()){const e=Date.parse(t);return Number.isFinite(e)?e:null}return null}function Uo(t,e=Date.now()){const a=to(t);if(a===null)return"sem leitura";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function Un(t,e){var a;const o=t.createElement,n=e.state??"live",r=to(e.updatedAt),i=(a=e.hostUI)==null?void 0:a.RelativeTime;let l;return typeof i=="function"&&r!==null?l=o(i,{timestamp:r}):l=e.label??Uo(e.updatedAt,e.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":e.source,title:`${e.source} \xB7 ${Gi[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},Gi[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,e.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},l))}const qn=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function qo(t){var e;if(!t||typeof t!="object")return null;try{const a=typeof((e=t.reflect)==null?void 0:e.get)=="function"?t.reflect.get("ui"):null;if(a&&typeof a=="object")return a}catch{}return t.ui&&typeof t.ui=="object"?t.ui:null}function Su(t){return t?Object.keys(t).filter(e=>typeof t[e]=="function"):[]}const Ki="nexusmind_routing_control_plane_cache_v1",Vi="nexusmind_routing_usage_cache_v1",ya=80,Nu=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],Cu=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],Mu=[25,50];function Qe(t){const e=String(t||"").trim();if(!e)return"";const a=e.split("/").filter(n=>n.length>0);if(a.length<=1)return e;const o=[];for(const n of a){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function Ro(t){const e=String(t||"").trim().replace(/^nexusmind_/i,"");if(!e)return"Provedor";const a=ha({platform:e,groupId:t});return a!=="unknown"&&Dt[a]?Dt[a]:e.charAt(0).toUpperCase()+e.slice(1)}function Au(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Ki);if(!a)return null;const o=JSON.parse(a);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function Tu(t,e){var a,o;if(!(!t||!Array.isArray(t.models)))try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,Ki,JSON.stringify({data:t,cachedAt:e||t.updatedAt||new Date().toISOString()}))}catch{}}function Iu(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Vi);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function $u(t,e,a){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Vi,JSON.stringify({sampleSize:t,byModel:e,cachedAt:a||new Date().toISOString()}))}catch{}}function Ot(t){return typeof t=="number"&&Number.isFinite(t)?Math.max(0,Math.round(t)):null}function zu(t){if(!t||typeof t!="object")return"0 auto, 0 VIP, 0 bloq.";const e=Ot(t.autoEligibleCount),a=Ot(t.vipCount),o=Ot(t.blockedCount),n=[];return e!==null&&n.push(`${e} auto`),a!==null&&n.push(`${a} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function $a(t){return t==null||!Number.isFinite(t)?"\u2014":t>=1e3?`${(t/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(t)} ms`}function ao(t){return t==null||!Number.isFinite(t)||t<0?"\u2014":t.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function Rn(t,e){return`US$ ${t.toLocaleString("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e})}`}function Hi(t,e){return e!=null&&e.isFree?"Gr\xE1tis":Number.isFinite(t)&&t>0?t<.001?`${Rn(t*1e3,2)}/1k`:Rn(t,4):typeof e?.estimatedProbeUsd=="number"&&e.estimatedProbeUsd>0?`~${Rn(e.estimatedProbeUsd,4)}`:"\u2014"}function oo(t){return t.avgFirstTokenMs??t.avgDurationMs??t.pingLatencyMs??null}function Fu(t,e,a){const o=a==="asc"?1:-1;return[...t].sort((n,r)=>{let i=0;switch(e){case"model":i=Qe(n.model).localeCompare(Qe(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const l=oo(n),u=oo(r);if(l===null&&u===null)i=0;else{if(l===null)return 1;if(u===null)return-1;i=l-u}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const l=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,u=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=l-u;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function Pu(t,e,a){const o=t.length,n=a===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(e)||1)),l=(i-1)*n,u=t.slice(l,l+n);return{items:u,page:i,totalPages:r,startIdx:o===0?0:l+1,endIdx:l+u.length,total:o}}const Qi=`
${Oo}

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
`;function Ji(t,e,a,o){const n=t.createElement,r=to(a),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):Uo(a,o)}function Xi(t,e){const a=t.react,o=a.createElement,n=qo(t);return function({models:r,disabledModels:i,modelTests:l,onTestSingleModel:u,onNotify:s,vipPolicy:c,onSetModelAccessMode:m,onQuickProtectVips:p,qualityBench:d,onUpdateQualityBench:v,quarantines:b,initialControlPlane:h,hostUI:g,nowMs:w}){var S,f;const N=g!==void 0?g:n,_=a.useMemo(()=>Ia(t),[]),x=w??Date.now(),y=a.useMemo(()=>{if(h)return{data:h,status:"live",fetchedAt:typeof h.updatedAt=="string"?h.updatedAt:new Date(x).toISOString()};const A=Au();return A?{data:A.data,status:"stale",fetchedAt:A.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[h]),C=a.useMemo(()=>Iu(),[]),[T,k]=a.useState("geral"),[P,q]=a.useState("all"),[I,E]=a.useState(()=>fa()),[L,M]=a.useState(()=>C?.byModel||{}),[W,F]=a.useState(()=>C?.sampleSize||0),[K,Q]=a.useState(!1),[B,Z]=a.useState(!1),[ne,j]=a.useState(null),[ce,ie]=a.useState(""),[D,ee]=a.useState(null),[J,R]=a.useState(!1),[se,te]=a.useState(""),[fe,z]=a.useState("rank"),[V,re]=a.useState("asc"),[Pe,Te]=a.useState(25),[Ge,je]=a.useState(1),[Re,Ve]=a.useState(null),[tt,dt]=a.useState(null),[Oe,lt]=a.useState(()=>y.data),[$,me]=a.useState(()=>y.status),[pe,ve]=a.useState(()=>y.fetchedAt),Le=a.useCallback(async()=>{const A=t?.host;if(typeof A?.readFile=="function")for(const ae of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const ge=await A.readFile(ae);if(!ge)continue;const Se=typeof ge=="string"?ge:new TextDecoder("utf-8").decode(ge instanceof Uint8Array?ge:new Uint8Array(ge)),we=JSON.parse(Se);if(we&&Array.isArray(we.models)){const ze=typeof we.updatedAt=="string"?we.updatedAt:new Date().toISOString();lt(we),me("live"),ve(ze),Tu(we,ze);return}}catch{}},[]);a.useEffect(()=>{h||Le()},[Le,h]);const le=A=>{E(ae=>{const ge=A(ae);return du(ge),ge})},be=a.useMemo(()=>{var A,ae;try{const ge=((ae=(A=t?.agents)==null?void 0:A.snapshot)==null?void 0:ae.call(A))||{},Se=[],we=new Set;for(const ze of[ge.running,ge.agents])if(Array.isArray(ze))for(const Ze of ze)!(Ze!=null&&Ze.key)||we.has(Ze.key)||(we.add(Ze.key),Se.push(Ze));return Se.sort((ze,Ze)=>String(ze.name||ze.key).localeCompare(String(Ze.name||Ze.key)))}catch{return[]}},[r.length,D]);a.useEffect(()=>{!ce&&be.length>0&&ie(be[0].key)},[be,ce]);const Je=a.useCallback(async()=>{const A=await Yt(t);(A.sampleSize>0||Object.keys(A.byModel).length>0)&&(M(A.byModel),F(A.sampleSize),$u(A.sampleSize,A.byModel))},[]);a.useEffect(()=>{Je()},[Je]);const Ee=a.useMemo(()=>ea({catalogModels:r,groups:e,usageByModel:L,usageSampleSize:W,liveProbes:l,disabledModels:i,tier:T,policy:I,vipPolicy:c,qualityBench:d,quarantines:b,controlPlaneModels:Array.isArray(Oe?.models)?Oe.models:void 0,controlPlaneTierLadders:Oe!=null&&Oe.tierFallbackGroups&&typeof Oe.tierFallbackGroups=="object"?Oe.tierFallbackGroups:void 0}),[r,L,W,l,i,T,I,c,d,b,Oe]);a.useEffect(()=>{Ee.models.length!==0&&zn(t,Ee)},[Ee]);const H=a.useMemo(()=>{const A=new Map;let ae=0;for(const ge of Ee.models){if(ge.isDisabled)continue;ae+=1;const Se=ge.group||"nexusmind_openai",we=A.get(Se);if(we)we.count+=1;else{const ze=e[Se],Ze=Ro(ze?.groupName||Se),Ka=ha({platform:ge.platform||ze?.platformKey,groupId:Se,groupLabel:Ze});A.set(Se,{id:Se,label:Ze,brand:Ka,count:1})}}return{totalActive:ae,providers:Array.from(A.values()).sort((ge,Se)=>Se.count-ge.count||ge.label.localeCompare(Se.label))}},[Ee.models,e]),O=a.useMemo(()=>{const A=se.trim().toLowerCase();return Ee.models.filter(ae=>{if(ae.isDisabled||P!=="all"&&ae.group!==P||I.forceFree&&!ae.isFree||J&&!ae.eligibleForAuto)return!1;if(A){const ge=Qe(ae.model).toLowerCase();if(!ae.model.toLowerCase().includes(A)&&!ge.includes(A))return!1}return!0})},[Ee.models,P,I.forceFree,J,se]),oe=a.useMemo(()=>Fu(O,fe,V),[O,fe,V]),ye=a.useMemo(()=>Pu(oe,Ge,Pe),[oe,Ge,Pe]);a.useEffect(()=>{Ge>ye.totalPages&&je(ye.totalPages)},[Ge,ye.totalPages]);const Ie=A=>{fe===A?re(ae=>ae==="asc"?"desc":"asc"):(z(A),re(A==="model"||A==="latency"||A==="cost"||A==="rank"?"asc":"desc")),je(1)},he=Ee.bestByTier[T]||null,nt=I.tierPins[T]||null,ct=A=>{le(ae=>{const ge=A.toLowerCase(),Se=ae.autoAssignBlocked.some(we=>we.toLowerCase()===ge)?ae.autoAssignBlocked.filter(we=>we.toLowerCase()!==ge):[...ae.autoAssignBlocked,A];return{...ae,autoAssignBlocked:Se}})},ut=A=>{le(ae=>{const ge={...ae.tierPins};return ge[T]===A?delete ge[T]:ge[T]=A,{...ae,tierPins:ge}})},jt=async()=>{const A=ye.items.slice(0,6);if(A.length!==0){Q(!0),s({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${A.length} modelos...`});try{await Promise.all(A.map(ae=>u(ae.model))),await Je(),s({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{Q(!1)}}},St=async()=>{const A=ye.items.slice(0,8);if(A.length!==0){Z(!0),j(`Eval 0/${A.length}`),s({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${A.length} modelos...`});try{const ae=A.map(ze=>({model:ze.model,group:e[ze.group]||xt(ze.model,e)})),ge=await eo(t,ae,(ze,Ze)=>{j(`Eval ${ze}/${Ze}`)});v?.(ge),await Pn(t,ge),await Je();const Se=A.map(ze=>ge[ze.model]).filter(Boolean),we=Se.filter(ze=>ze.online&&ze.toolCallOk).length;s({type:"success",text:`Eval conclu\xEDdo: ${we}/${Se.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(ae){s({type:"error",text:`Erro no eval manual: ${ae?.message||ae}`})}finally{Z(!1),j(null)}}},Lt=async(A,ae)=>{const ge=t?.agents,Se=be.find(we=>we.key===ce);if(!Se||typeof ge?.save!="function"){s({type:"error",text:"Selecione um agente para aplicar o modelo."});return}ee(A);try{const we={...Se.config&&typeof Se.config=="object"?Se.config:{},model:A,provider:ae};await ge.save(Se.key,{config:we}),s({type:"success",text:`${Se.name||Se.key} atualizado para ${Qe(A)}.`})}catch(we){s({type:"error",text:`Falha ao aplicar: ${we?.message||we}`})}finally{ee(null)}},He=Oe?.summary||null,It=Array.isArray(Oe?.models)?Oe.models:[],Wt=Array.isArray(Oe?.providerHealth)?Oe.providerHealth:[],G=typeof((S=t?.decisions)==null?void 0:S.decide)=="function",$e=It.filter(A=>A.evalApproved),Be=$e.length>0?Math.round($e.reduce((A,ae)=>A+Number(ae.latencyMs||0),0)/$e.length):null,Ae=a.useMemo(()=>It.length>0?It.slice(0,8).map(A=>{var ae;return{model:String(A.model||""),displayName:Qe(String(A.model||"")),provider:String(A.provider||""),score:Math.max(0,Math.min(100,Number(A.evalScore??0))),latencyMs:typeof A.latencyMs=="number"?A.latencyMs:null,online:A.online!==!1,evalApproved:!!A.evalApproved,policyState:String(A.policyState||"auto"),prodSuccessPct:typeof((ae=A.prod24h)==null?void 0:ae.successRate24hPct)=="number"?A.prod24h.successRate24hPct:null}}):Ee.models.filter(A=>!A.isDisabled).slice(0,8).map(A=>({model:A.model,displayName:Qe(A.model),provider:A.group,score:Math.max(0,Math.min(100,Number(A.score??0))),latencyMs:oo(A),online:A.online!==!1,evalApproved:A.score>=ya&&A.toolCallOk!==!1,policyState:A.accessMode,prodSuccessPct:null})),[It,Ee.models]),ht=a.useMemo(()=>{if(Wt.length>0)return Wt.map(ae=>{const ge=Ot(ae.total)??0,Se=Ot(ae.approved)??0,we=Ot(ae.online)??0,ze=ge>0?Math.round(Se/ge*100):Math.max(0,Math.min(100,Number(ae.healthPct??0)));return{provider:String(ae.provider||""),displayName:Ro(String(ae.provider||"")),approved:Se,total:ge,online:we,healthPct:ze,avgLatencyMs:typeof ae.avgLatencyMs=="number"?ae.avgLatencyMs:null}});const A=new Map;for(const ae of Ee.models){if(ae.isDisabled)continue;const ge=ae.group||"nexusmind_openai",Se=A.get(ge)||{total:0,approved:0,online:0,latSum:0,latN:0};Se.total+=1,ae.score>=ya&&ae.toolCallOk!==!1&&(Se.approved+=1),ae.online===!0&&(Se.online+=1);const we=oo(ae);typeof we=="number"&&we>0&&(Se.latSum+=we,Se.latN+=1),A.set(ge,Se)}return Array.from(A.entries()).map(([ae,ge])=>({provider:ae,displayName:Ro(ae),approved:ge.approved,total:ge.total,online:ge.online,healthPct:ge.total>0?Math.round(ge.approved/ge.total*100):0,avgLatencyMs:ge.latN>0?Math.round(ge.latSum/ge.latN):null}))},[Wt,Ee.models]),Xe=$==="live"?"Ao vivo":$==="stale"?"Em cache":"Atualizando",We=$==="live"?"ok":$==="stale"?"warn":"neutral",it=(A,ae,ge)=>{const Se=fe===ae,we=Se?V==="asc"?"ascending":"descending":"none",ze=Se?V==="asc"?"\u2191":"\u2193":"";return o("th",{key:ae,"aria-sort":we,"data-align":ge,"data-sort-col":ae},o("button",{type:"button",className:"rt-sort-btn","data-active":Se?"true":"false",onClick:()=>Ie(ae),title:`Ordenar por ${A}`},o("span",null,A),ze?o("span",{"aria-hidden":"true"},ze):null))},ii=Ae.length>0||ht.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},Qi),He&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},Oe!=null&&Oe.evalVersion?`Eval ${Oe.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":$},o("span",{className:"rt-dot","data-tone":We,"aria-hidden":"true"}),o("span",null,Xe),pe?o("span",{"data-snapshot-age":"true"},Ji(a,N,pe,x)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Ot(He.approvedCount)??0}/${Ot(He.totalEvaluated)??0}`,sub:zu(He),tone:"ok"},{label:"Sucesso real em 24h",val:typeof He.prodSuccessRate24hPct=="number"&&Number.isFinite(He.prodSuccessRate24hPct)?`${He.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Ot(He.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Ot(He.prodErrors24h)??0} erros`,tone:(He.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:$a(Be),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:G?"Decision API":"Eval-First",sub:I.forceFree?"Modo :free ativo":`Auto #1: ${(f=Oe?.bestByTier)!=null&&f.geral?Qe(String(Oe.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map(A=>o("div",{key:A.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},A.label),o("span",{className:"rt-kpi-val","data-tone":A.tone},A.val),o("span",{className:"rt-kpi-sub",title:A.sub},A.sub))))),ii&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>Ve(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!He&&o("span",{className:"rt-meta-age","data-snapshot-status":$},o("span",{className:"rt-dot","data-tone":We,"aria-hidden":"true"}),o("span",null,Xe),pe?o("span",{"data-snapshot-age":"true"},Ji(a,N,pe,x)):null)),Re&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},Re.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${ao(Re.score)} / 100 (${Re.score>=ya?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${$a(Re.latencyMs)}${typeof Re.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(Re.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},Ae.map(A=>{const ae=A.online?A.policyState==="blocked"?"warn":A.policyState==="vip"?"accent":A.score>=ya?"ok":"warn":"danger",ge=Re?.model===A.model;return o("div",{key:A.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":ge?"true":"false","data-chart-model-row":A.model,onMouseEnter:()=>Ve(A),onFocus:()=>Ve(A),onBlur:()=>Ve(null)},o("div",{className:"rt-model-bar-id",title:A.model},et(a,{model:A.model,groupId:A.provider,size:16,hostIcons:_}),o("span",{className:"rt-model-bar-name"},A.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${ao(A.score)} (limiar de aprova\xE7\xE3o: ${ya})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(ya),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":ae,style:{width:`${Math.max(3,Math.min(100,A.score))}%`}})),o("span",{className:"rt-bar-score"},ao(A.score)),o("span",{className:"rt-bar-lat"},$a(A.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${ya} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>dt(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${ht.length} provedores`)),tt&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},tt.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${tt.approved}/${tt.total} aprovados (${tt.healthPct}%), ${tt.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${$a(tt.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},ht.map(A=>{const ae=Math.max(0,Math.min(100,A.healthPct)),ge=A.online>0&&ae>=70?"ok":A.online>0||ae>=40?"warn":"danger",Se=ae>=70?"ok":ae>=40?"warn":"danger",we=tt?.provider===A.provider;return o("div",{key:A.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":we?"true":"false","data-chart-provider-row":A.provider,onMouseEnter:()=>dt(A),onFocus:()=>dt(A),onBlur:()=>dt(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},et(a,{platform:A.provider,groupId:A.provider,groupLabel:A.displayName,size:16,hostIcons:_}),o("span",{className:"rt-prov-name"},A.displayName),o("span",{className:"nm-led","data-tone":ge,"data-provider-led":A.provider,title:`${A.online} online`,"aria-label":`${A.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${A.approved}/${A.total} aprov.`),o("span",null,$a(A.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${A.approved} de ${A.total} aprovados (${ae}%)`},o("div",{className:"rt-track-fill","data-tone":Se,style:{width:`${Math.max(ae>0?4:0,ae)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},Oe?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":P==="all"?"true":"false",onClick:()=>{q("all"),je(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(H.totalActive))),H.providers.map(A=>o("button",{key:A.id,type:"button",className:"rt-chip","data-provider-chip":A.id,"data-active":P===A.id?"true":"false",onClick:()=>{q(A.id),je(1)}},et(a,{brand:A.brand,groupId:A.id,groupLabel:A.label,size:14,hostIcons:_}),o("span",null,A.label),o("span",{className:"rt-chip-count"},String(A.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},p&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:p},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:St,disabled:B||K||ye.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},B?ne||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:jt,disabled:K||B},K?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:T,onChange:A=>{k(A.target.value),je(1)}},Nu.map(A=>o("option",{key:A.id,value:A.id},A.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:I.strategy,onChange:A=>{le(ae=>({...ae,strategy:A.target.value})),je(1)}},Cu.map(A=>o("option",{key:A.id,value:A.id},A.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:I.maxCostPerReqUsd===null?"":String(I.maxCostPerReqUsd),onChange:A=>{const ae=A.target.value?Number(A.target.value):null;le(ge=>({...ge,maxCostPerReqUsd:ae})),je(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:se,onChange:A=>{te(A.target.value),je(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":J?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:J,onChange:A=>{R(!!A.target.checked),je(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":I.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:I.forceFree,onChange:A=>{le(ae=>({...ae,forceFree:!!A.target.checked})),je(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":he?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},he!=null&&he.pinned?"Fixado":"Auto #1"),he&&et(a,{model:he.model,platform:he.platform,groupId:he.group,size:16,hostIcons:_}),o("span",{className:"rt-winner-name",title:he?he.model:void 0},he?Qe(he.model):"Nenhum eleg\xEDvel"),he&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${ao(he.score)}, ${he.calls.toLocaleString("pt-BR")} reqs, ${Hi(he.avgCostUsd)}`)),be.length>0&&(()=>{var A,ae;const ge=be.find(ze=>ze.key===ce)||be[0],Se=String(((A=ge?.config)==null?void 0:A.model)||"").trim(),we=String(((ae=ge?.config)==null?void 0:ae.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:Se?`Modelo atual: ${Se}`:"Modelo padr\xE3o"},et(a,{model:Se||void 0,groupId:we||void 0,size:16,hostIcons:_})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:ce,onChange:ze=>ie(ze.target.value)},be.map(ze=>o("option",{key:ze.key,value:ze.key},ze.name||ze.key)))),he&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>Lt(he.model,he.group),disabled:D!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),it("Modelo","model"),it("Nota","score","right"),it("Lat\xEAncia p50","latency","right"),it("Chamadas","calls","right"),it("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,ye.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):ye.items.map((A,ae)=>{var ge;const Se=(ye.page-1)*Pe+ae+1,we=Qe(A.model),ze=nt===A.model,Ze=A.quarantined?"danger":A.online===!0?"ok":A.online===!1?"danger":"idle",Ka=A.quarantined?"Quarentena":A.online===!0?"Online":A.online===!1?"Erro":"Sem teste",ca=Ro(A.group),si=oo(A),Ma=Hi(A.avgCostUsd,{isFree:A.isFree,estimatedProbeUsd:((ge=d?.[A.model])==null?void 0:ge.estimatedCostUsd)??null}),xn=m?On(a,`Modo de acesso de ${we}`,[st(a,{kind:"auto","aria-label":`Auto para ${we}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:A.accessMode==="auto",hostUI:N,onClick:()=>m(A.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":A.model}}),st(a,{kind:"vip","aria-label":`VIP para ${we}`,title:"VIP: reservado para Iris e Conselho",active:A.accessMode==="vip",hostUI:N,onClick:()=>m(A.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":A.model}}),st(a,{kind:"block","aria-label":`Bloquear ${we}`,title:"Bloqueado para roteamento autom\xE1tico",active:A.accessMode==="blocked",destructive:!0,hostUI:N,onClick:()=>m(A.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":A.model}})]):st(a,{kind:A.autoAssignBlocked?"block":"auto","aria-label":A.autoAssignBlocked?`Desbloquear ${we}`:`Bloquear ${we} para auto`,title:A.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!A.autoAssignBlocked,destructive:A.autoAssignBlocked,hostUI:N,onClick:()=>ct(A.model)});return o("tr",{key:A.model,"data-ranking-row":A.model,"data-blocked":A.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String(Se)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},et(a,{model:A.model,platform:A.platform,groupId:A.group,size:16,hostIcons:_})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:A.model,"data-model-display":"true"},we),ze&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),A.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,ca),A.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":A.toolCallOk?"true":"false",title:A.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},A.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":Ze==="idle"?void 0:Ze,title:A.inLadder?`Ativo na escada${A.ladderTiers.length?` (${A.ladderTiers.join(", ")})`:""}`:A.ladderExclusionReason||Ka},o("span",{className:"nm-led","data-tone":Ze==="idle"?void 0:Ze}),Ka))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},ao(A.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},$a(si)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},A.calls>0?A.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},Ma),o("td",{"data-col":"mode"},xn),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},st(a,{kind:"pin","aria-label":ze?`Desafixar ${we}`:`Fixar ${we} neste tier`,title:ze?"Desafixar deste tier":`Fixar como padr\xE3o para ${T}`,active:ze,hostUI:N,onClick:()=>ut(A.model),dataAttrs:{"data-row-action":"pin","data-model":A.model}}),st(a,{kind:"test","aria-label":`Testar ${we}`,title:"Testar lat\xEAncia e resposta HTTP 200",hostUI:N,onClick:()=>void u(A.model),dataAttrs:{"data-row-action":"test","data-model":A.model}}),st(a,{kind:"apply","aria-label":`Aplicar ${we} no agente`,title:be.length===0?"Nenhum agente selecionado":A.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:be.length===0||A.accessMode==="blocked"||D===A.model,busy:D===A.model,hostUI:N,onClick:()=>void Lt(A.model,A.group),dataAttrs:{"data-row-action":"apply","data-model":A.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,ye.total===0?"0 modelos":`Mostrando ${ye.startIdx}\u2013${ye.endIdx} de ${ye.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},Mu.map(A=>o("button",{key:A,type:"button",className:"nm-seg-btn","data-page-size":String(A),"data-active":Pe===A?"true":"false",onClick:()=>{Te(A),je(1)}},`${A}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:ye.page<=1,onClick:()=>je(A=>Math.max(1,A-1))},"Anterior"),o("span",{className:"nm-num"},`${ye.page}/${ye.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:ye.page>=ye.totalPages,onClick:()=>je(A=>Math.min(ye.totalPages,A+1))},"Pr\xF3xima")))))}}const Bo="https://nexusmind.digital/api/v1",Lu=`${Bo}/mcp`,Bn="nm_api_cache_v2:";function jo(t){if(!t)return!1;const e=t.trim();return e.startsWith("mcp_at_")||e.startsWith("mcp_")}function Gt(t){if(!t)return"";const e=[];for(const[a,o]of Object.entries(t))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;e.push(`${encodeURIComponent(a)}=${encodeURIComponent(n.map(String).join(","))}`)}else e.push(`${encodeURIComponent(a)}=${encodeURIComponent(String(o))}`);return e.length>0?`?${e.join("&")}`:""}function Zi(t,e){let a;try{a=t?JSON.parse(t):null}catch{return{ok:!1,error:{http_status:e,message:e>=200&&e<300?"Resposta JSON inv\xE1lida da API":`HTTP ${e}`}}}if(e<200||e>=300){const o=a&&typeof a.message=="string"&&a.message||a?.error&&typeof a.error.message=="string"&&a.error.message||`HTTP ${e}`;return{ok:!1,error:{http_status:e,message:o,code:typeof a?.code=="number"?a.code:void 0}}}if(a&&typeof a=="object"&&"code"in a){const o=Number(a.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:e,code:o,message:typeof a.message=="string"&&a.message?a.message:`Erro da API (code ${o})`}};if("data"in a)return{ok:!0,data:a.data}}return{ok:!0,data:a}}function Eu(t,e){var a,o,n,r,i,l,u;if(e<200||e>=300)return{ok:!1,error:{http_status:e,message:`MCP HTTP ${e}`}};let s=t.trim();if(s.startsWith("event:")||s.startsWith("data:")){const p=s.split(/\r?\n/).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(Boolean);p.length>0&&(s=p[p.length-1])}let c;try{c=JSON.parse(s)}catch{return{ok:!1,error:{http_status:e,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:e,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((a=c?.result)!=null&&a.isError){const p=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:e,message:String(p)}}}const m=(u=(l=(i=c?.result)==null?void 0:i.content)==null?void 0:l[0])==null?void 0:u.text;if(typeof m=="string"&&m.trim())try{const p=JSON.parse(m);if(p&&typeof p=="object")return"result"in p&&p.result&&typeof p.result=="object"&&"data"in p.result?{ok:!0,data:p.result.data}:"code"in p&&Number(p.code)!==0?{ok:!1,error:{http_status:e,code:Number(p.code),message:p.message||`MCP erro code ${p.code}`}}:"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}catch{return{ok:!1,error:{http_status:e,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const p=c.result.structuredContent;return p&&typeof p=="object"&&"data"in p?{ok:!0,data:p.data}:{ok:!0,data:p}}return{ok:!1,error:{http_status:e,message:"Resposta MCP sem payload"}}}function Wo(t,e=Date.now()){if(!t)return"sem data";const a=Date.parse(t);if(!Number.isFinite(a))return"sem data";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function jn(t,e=Date.now()){var a,o,n;if(t.status==="live"){const r=Wo(t.fetched_at,e),i=t.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(t.status==="stale"){const r=Wo(t.fetched_at,e),i=(a=t.error)!=null&&a.http_status?` \xB7 HTTP ${t.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(t.status==="empty"){const r=Wo(t.fetched_at,e);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=t.error)!=null&&o.http_status?`erro HTTP ${t.error.http_status}`:(n=t.error)!=null&&n.message?`erro: ${t.error.message}`:"indispon\xEDvel"}function Wn(t,e,a){const o=Yi(a);if(e&&o){const n=es(o,e);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:t}}return{status:"empty",data:null,fetched_at:null,source:"none",route:t}}function Yi(t){if(t!==void 0)return t;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function es(t,e){if(!t)return null;try{const a=t.getItem(`${Bn}${e}`);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Du(t,e,a){if(t)try{t.setItem(`${Bn}${e}`,JSON.stringify(a))}catch{}}function ba(t,e){const a=(e.baseUrl||Bo).replace(/\/+$/,""),o=e.mcpUrl||`${a}/mcp`,n=e.timeoutMs??1e4,r=e.now||(()=>new Date),i=e.userAgent||"BuzzDesktop/NexusMindPlugin-v2",l=Yi(e.storage);async function u(s){var c;const m=Gt(s.query),p=`${s.path}${m}`,d=`${a}${p}`,v=es(l,s.cacheKey),b=_=>v?{status:"stale",data:v.data,fetched_at:v.fetched_at,source:"cache",route:p,error:_}:{status:"error",data:null,fetched_at:null,source:"none",route:p,error:_},h=(_,x)=>{const y=r().toISOString();return Du(l,s.cacheKey,{data:_,fetched_at:y,source:x}),{status:_==null||s.isEmpty&&s.isEmpty(_)?"empty":"live",data:_,fetched_at:y,source:x,route:p}};if(!((c=t?.host)!=null&&c.request))return b({http_status:null,message:"ctx.host.request indispon\xEDvel"});const g=await e.getToken(),w=typeof g=="string"?g.trim():"";if(!w)return b({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const S={Authorization:`Bearer ${w}`,Accept:"application/json","User-Agent":i};let f;s.method==="POST"&&s.body!==void 0&&(S["Content-Type"]="application/json",f=JSON.stringify(s.body));let N=null;try{const _=await t.host.request({url:d,method:s.method,headers:S,body:f,timeoutMs:n}),x=Zi(_.body,_.status);if(x.ok)return h(x.data,"rest");N=x.error}catch(_){N={http_status:null,message:_!=null&&_.message?String(_.message):"Erro de rede ao consultar NexusMind"}}if(s.mcpFallback&&(N.http_status===401||N.http_status===403)&&jo(w)&&s.mcpFallback)try{const _=s.mcpFallback.buildArguments?s.mcpFallback.buildArguments():{},x=await t.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${w}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:s.mcpFallback.toolName,arguments:_}}),timeoutMs:n}),y=Eu(x.body,x.status);return y.ok?h(y.data,"mcp"):b(y.error)}catch(_){return b({http_status:N.http_status,message:_!=null&&_.message?String(_.message):N.message})}return b(N)}return{getUserProfile(){return u({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return u({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return u({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:s=>!Array.isArray(s?.platform_quotas)||s.platform_quotas.length===0})},getDashboardSnapshotV2(s){const c=Gt(s);return u({method:"GET",path:"/usage/dashboard/snapshot-v2",query:s,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return u({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(s){const c=Gt(s);return u({method:"GET",path:"/usage/dashboard/trend",query:s,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.trend)||m.trend.length===0})},getDashboardModels(s){const c=Gt(s);return u({method:"GET",path:"/usage/dashboard/models",query:s,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.models)||m.models.length===0})},getUsageStats(s){const c=Gt(s);return u({method:"GET",path:"/usage/stats",query:s,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>s?{query:s}:{}}})},listUsage(s){const c=Gt(s);return u({method:"GET",path:"/usage",query:s,cacheKey:`usage_list:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>s?{query:s}:{}}})},listUsageErrors(s){const c=Gt(s);return u({method:"GET",path:"/usage/errors",query:s,cacheKey:`usage_errors:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},listApiKeys(s){const c=Gt(s);return u({method:"GET",path:"/keys",query:s,cacheKey:`api_keys:${c||"default"}`,isEmpty:m=>!Array.isArray(m?.items)||m.items.length===0})},listAvailableGroups(){return u({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getUserGroupRates(){return u({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:s=>!s||typeof s!="object"||Object.keys(s).length===0})},getApiKeysUsage(s){const c=[...s].sort((m,p)=>m-p);return u({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:s},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:m=>!(m!=null&&m.stats)||Object.keys(m.stats).length===0})},listAvailableChannels(){return u({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getSubscriptionsSummary(){return u({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:s=>!Array.isArray(s?.subscriptions)||s.subscriptions.length===0})},getChannelMonitorV2Snapshot(s){const c=Gt(s);return u({method:"GET",path:"/channel-monitor-v2/snapshot",query:s,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const za="buzz-agent:",ta="n\xE3o atribu\xEDdo";function Gn(t){if(typeof t!="string")return ta;const e=t.trim();if(!e||!e.toLowerCase().startsWith(za))return ta;const a=e.slice(za.length),o=a.indexOf(":");return(o===-1?a:a.slice(0,o)).trim().toLowerCase()||ta}function no(t,e){if(!Array.isArray(t)||t.length===0)return null;const a=[...t].sort((i,l)=>i-l),o=a.length,n=Math.max(0,Math.min(o-1,Math.ceil(e/100*o)-1)),r=a[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function Go(t){if(typeof t=="boolean"||t==null)return 0;const e=Number(t);return!Number.isFinite(e)||e<=0?0:Math.trunc(e)}function ts(t){if(typeof t=="boolean"||t==null)return 0;const e=Number(t);return!Number.isFinite(e)||e<=0?0:e}function as(t){if(typeof t=="boolean"||t==null)return null;const e=Number(t);return!Number.isFinite(e)||e<0?null:e}function Kn(t){return Math.round(t*1e6)/1e6}function os(t){if(!t||typeof t!="object")return!1;if(t.is_error===!0||typeof t.error=="string"&&t.error.trim().length>0||t.error&&typeof t.error=="object"&&Object.keys(t.error).length>0)return!0;const e=String(t.status||"").trim().toLowerCase();if(e==="error"||e==="failed"||e==="failure")return!0;for(const a of[t.status_code,t.http_status])if(typeof a=="number"&&Number.isFinite(a)&&a>=400)return!0;return!1}function ns(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function rs(t,e){t.requests+=1,os(e)&&(t.errorCount+=1),t.inputTokens+=Go(e.input_tokens),t.outputTokens+=Go(e.output_tokens),t.cacheCreationTokens+=Go(e.cache_creation_tokens),t.cacheReadTokens+=Go(e.cache_read_tokens),t.actualCost+=ts(e.actual_cost),t.totalCost+=ts(e.total_cost);const a=as(e.duration_ms);a!==null&&t.durations.push(a);const o=as(e.first_token_ms);o!==null&&t.firstTokens.push(o)}function is(t){const e=t.requests,a=t.errorCount,o=t.cacheCreationTokens+t.cacheReadTokens,n=t.inputTokens+t.outputTokens+o;return{requests:e,error_count:a,error_rate:e>0?Kn(a/e):0,tokens:{input:t.inputTokens,output:t.outputTokens,cache_creation:t.cacheCreationTokens,cache_read:t.cacheReadTokens,cache:o,total:n},actual_cost:Kn(t.actualCost),total_cost:Kn(t.totalCost),duration_ms:{p50:no(t.durations,50),p95:no(t.durations,95)},first_token_ms:{p50:no(t.firstTokens,50),p95:no(t.firstTokens,95)}}}function ro(t){const e=new Map,a=ns();let o=0,n=0;for(const l of t||[]){if(!l||typeof l!="object")continue;const u=Gn(l.session_id);u===ta?n+=1:o+=1;let s=e.get(u);s||(s=ns(),e.set(u,s)),rs(s,l),rs(a,l)}const r=Array.from(e.entries()).map(([l,u])=>({agent:l,...is(u)}));r.sort((l,u)=>u.actual_cost!==l.actual_cost?u.actual_cost-l.actual_cost:u.requests!==l.requests?u.requests-l.requests:l.agent<u.agent?-1:l.agent>u.agent?1:0);const i=is(a);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const ss="https://nexusmind.digital/api/v1/mcp/oauth/token",ls=90,ds=600,aa="Sess\xE3o expirada. Clique em Conectar conta",us="Conta NexusMind",Vn=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function io(t){if(!t||typeof t!="object")return null;const e=t.account&&typeof t.account=="object"?t.account:t,a=typeof e.id=="number"&&Number.isFinite(e.id)?e.id:void 0,o=typeof e.username=="string"&&e.username.trim().length>0?e.username.trim():void 0,n=typeof e.email=="string"&&e.email.trim().length>0?e.email.trim():void 0,r=typeof e.updated_at=="number"&&Number.isFinite(e.updated_at)?e.updated_at:void 0;return a===void 0&&!o&&!n?null:{...a!==void 0?{id:a}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function Hn(t,e){const a=[t?.username,t?.email,e?.username,e?.email];for(const o of a)if(typeof o=="string"&&o.trim().length>0)return o.trim();return us}async function Qn(t){var e;if(!((e=t?.host)!=null&&e.readFile))return null;for(const a of Vn)try{const o=await t.host.readFile(a);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:a,data:r}}catch{}return null}async function Ko(t,e){var a,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(e,null,2);if((a=t?.host)!=null&&a.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await t.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of Vn)try{if((o=t?.host)!=null&&o.writeFile)return await t.host.writeFile(r,n),!0}catch{}return!1}function Ou(t){var e;const a=t?.access_token||t?.token||((e=t?.token_data)==null?void 0:e.access_token);return typeof a=="string"?a.trim():""}function Vo(t){var e;const a=((e=t?.token_data)==null?void 0:e.refresh_token)||t?.refresh_token;return typeof a=="string"?a.trim():""}function Uu(t){var e;const a=t?.client_id||((e=t?.token_data)==null?void 0:e.client_id);return typeof a=="string"?a.trim():""}function Jn(t){var e;const a=[(e=t?.token_data)==null?void 0:e.updated_at,t?.updated_at,t?.started_at];for(const o of a){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function cs(t){var e;const a=((e=t?.token_data)==null?void 0:e.expires_in)??t?.expires_in,o=Number(a);return Number.isFinite(o)&&o>0?o:ds}function qu(t,e){if(t!==400&&t!==401)return!1;const a=String(e||"").trim();if(!a)return!1;try{const o=JSON.parse(a),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return a.toLowerCase().includes("invalid_grant")}function Xn(t,e={}){const a=e.tokenUrl||ss,o=e.proactiveMarginSec??ls,n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/NexusMindPlugin",i=e.now??(()=>Date.now());let l=null,u=null,s=!1,c=null;const m=new Set;async function p(){const _=await Qn(t),x=_?.data??null;if(x&&u){const y=Jn(x),C=Jn(u),T=Vo(x),k=Vo(u);return(y>C||T&&T!==k&&!m.has(T))&&(u=x),u}return x?(u=x,x):u}function d(_){if(!s||!_)return;const x=Vo(_);x&&x!==c&&!m.has(x)&&(s=!1,c=null)}async function v(_,x,y){var C,T;const k=io(_);if(!((C=t?.host)!=null&&C.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:k};const P=new URLSearchParams({grant_type:"refresh_token",refresh_token:x,client_id:y}).toString();try{const q=await t.host.request({url:a,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:P,timeoutMs:n});if(q.status>=200&&q.status<300&&q.body){let I=null;try{I=JSON.parse(q.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:q.status,refreshed:!1,account:k}}const E=typeof I?.access_token=="string"?I.access_token.trim():"";if(!E)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:q.status,refreshed:!1,account:k};const L=typeof I?.refresh_token=="string"&&I.refresh_token.trim().length>0?I.refresh_token.trim():x,M=typeof I?.expires_in=="number"&&I.expires_in>0?I.expires_in:cs(_),W=Math.floor(i()/1e3);L!==x&&m.add(x);const F={..._,status:"authorized",client_id:y,access_token:E,token:E,updated_at:W,token_data:{..._.token_data&&typeof _.token_data=="object"?_.token_data:{},access_token:E,refresh_token:L,expires_in:M,token_type:I?.token_type||((T=_?.token_data)==null?void 0:T.token_type)||"Bearer",updated_at:W},...k?{account:k}:{}};return await Ko(t,F),u=F,s=!1,c=null,{token:E,expired:!1,error:null,transientError:!1,httpStatus:q.status,refreshed:!0,account:k}}return qu(q.status,q.body)?(m.add(x),s=!0,c=x,{token:null,expired:!0,error:aa,transientError:!1,httpStatus:q.status,refreshed:!1,account:k}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${q.status})`,transientError:!0,httpStatus:q.status,refreshed:!1,account:k}}catch(q){return{token:null,expired:!1,error:q!=null&&q.message?String(q.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:k}}}async function b(_={}){if(l)return l;const x=await p();d(x);const y=io(x);if(s)return{token:null,expired:!0,error:aa,transientError:!1,httpStatus:401,refreshed:!1,account:y};if(!x)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const C=Ou(x),T=Vo(x),k=Uu(x),P=Jn(x),q=cs(x),I=Math.floor(i()/1e3),E=q-(I-P),L=typeof _.failedToken=="string"?_.failedToken.trim():"";if(_.force&&L&&C&&C!==L&&E>=o)return{token:C,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:y};const M=!!(T&&k),W=M&&E<o;if(!(_.force||W))return{token:C||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:y};if(!M)return{token:_.force?null:C||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:y};if(m.has(T))return{token:null,expired:s,error:s?aa:"Refresh token j\xE1 utilizado",transientError:!s,httpStatus:s?401:null,refreshed:!1,account:y};if(l)return l;const F=v(x,T,k).finally(()=>{l===F&&(l=null)});return l=F,F}async function h(_={}){return(await b(_)).token}async function g(_){if(!_||typeof _!="object")return!1;const x=typeof _.id=="number"&&Number.isFinite(_.id)?_.id:void 0,y=typeof _.username=="string"&&_.username.trim().length>0?_.username.trim():void 0,C=typeof _.email=="string"&&_.email.trim().length>0?_.email.trim():void 0;if(x===void 0&&!y&&!C)return!1;if(l)try{await l}catch{}const T=await p();if(!T||typeof T!="object")return!1;const k=io(T),P={...k?.id!==void 0?{id:k.id}:{},...k!=null&&k.username?{username:k.username}:{},...k!=null&&k.email?{email:k.email}:{},...x!==void 0?{id:x}:{},...y?{username:y}:{},...C?{email:C}:{},updated_at:Math.floor(i()/1e3)};if(k&&k.id===P.id&&k.username===P.username&&k.email===P.email)return!0;const q={...T,account:P},I=await Ko(t,q);return I&&(u=q),I}async function w(){const _=await p();return io(_)}async function S(_){var x;if(l)try{await l}catch{}const y=((x=await Qn(t))==null?void 0:x.data)||{},C=Math.floor(i()/1e3),T={...y.token_data&&typeof y.token_data=="object"?y.token_data:{},access_token:_.access_token,..._.refresh_token?{refresh_token:_.refresh_token}:{},..._.expires_in?{expires_in:_.expires_in}:{},updated_at:C},k={...y,status:"authorized",access_token:_.access_token,token:_.access_token,..._.client_id?{client_id:_.client_id}:{},..._.source?{source:_.source}:{},updated_at:C,token_data:T};s=!1,c=null,m.clear();const P=await Ko(t,k);return u=k,P}function f(){l=null,u=null,s=!1,c=null,m.clear()}function N(){return{expired:s,error:s?aa:null,inFlight:!!l}}return{getAccessToken:h,getAccessTokenResult:b,saveAccountIdentity:g,getSavedAccount:w,syncAuthorizedSession:S,reset:f,getState:N}}const Ho=new WeakMap;function Ut(t,e){if(t&&(typeof t=="object"||typeof t=="function")){let a=Ho.get(t);return a||(a=Xn(t,e),Ho.set(t,a)),a}return Xn(t,e)}function ps(t){if(t&&(typeof t=="object"||typeof t=="function")){const e=Ho.get(t);e&&e.reset(),Ho.delete(t)}}async function xa(t){return Ut(t).getAccessToken()}const ms="https://api.nexusmind.digital/api/v1/mcp",so="nm_mcp_v1:",Ru="nm_mcp_day_v1:",wt="Sess\xE3o expirada. Clique em Conectar conta",Bu="Sem medi\xE7\xE3o de sa\xFAde ainda",Zn=6,ju=5,Qo=100;function lo(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Fa(t,e){if(!t)return null;try{const a=t.getItem(e);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Jo(t,e,a){if(t)try{t.setItem(e,JSON.stringify(a))}catch{}}function gs(t,e){const a=String(e||"").trim(),o=a.toLowerCase();return t===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?wt:t===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":t&&t>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${t}).`:a||(t?`Falha na consulta MCP (HTTP ${t}).`:"Falha ao consultar NexusMind via MCP.")}function ka(t,e){if(t===401)return!0;const a=String(e||"").toLowerCase();return a.includes("invalid token")||a.includes("unauthorized")||a.includes("token expired")||a.includes("expired token")||a.includes("invalid_token")}function Wu(t,e){if(t===404||t===501)return!0;const a=String(e||"").toLowerCase();return a.includes("unknown tool")||a.includes("tool not found")||a.includes("method not found")||a.includes("not found: user_get_model_catalog")||a.includes("unrecognized tool")||a.includes("unsupported tool")}function Ft(t,e){return typeof e=="boolean"?e:jo(t)}function Yn(t){var e,a;const o=String(t||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const l=o.split(/\r?\n/).map(u=>u.trim()).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(u=>u.length>0&&u!=="[DONE]");for(let u=l.length-1;u>=0;u--)try{n=JSON.parse(l[u]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const l=String(((e=n.error)==null?void 0:e.message)||"Erro JSON-RPC no servidor MCP"),u=Number((a=n.error)==null?void 0:a.code)===401||ka(null,l);return{ok:!1,message:u?wt:l,isUnauthorized:u}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const l=(Array.isArray(r.content)?r.content.map(s=>s?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),u=ka(null,l);return{ok:!1,message:u?wt:l,isUnauthorized:u}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const l=r.content.find(u=>typeof u?.text=="string"&&u.text.trim().length>0);if(l)try{i=JSON.parse(l.text)}catch{i=l.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const l=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),u=i.code===401||ka(null,l);return{ok:!1,message:u?wt:l,isUnauthorized:u}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function er(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e||"").trim());if(!a||!o)return[];const n=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],l=864e5,u=366;for(let s=n,c=0;s<=r&&c<u;s+=l,c++){const m=new Date(s),p=m.getUTCFullYear(),d=String(m.getUTCMonth()+1).padStart(2,"0"),v=String(m.getUTCDate()).padStart(2,"0");i.push(`${p}-${d}-${v}`)}return i}function uo(t=Date.now()){const e=new Date(t);return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`}function fs(){try{const t=Intl.DateTimeFormat().resolvedOptions().timeZone;if(t)return t}catch{}return"UTC"}function Xo(t,e={}){const a=fs(),o=e.timezone&&e.timezone!==a?e.timezone:"",n=[e.api_key_id?`k${e.api_key_id}`:"",e.group_id?`g${e.group_id}`:"",e.model?`m${e.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${Ru}${n?`${n}:`:""}${t}`}function vs(t,e){const a=t!==void 0?t:lo();if(!a)return null;const o=er(e.start_date,e.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const l=Xo(i,e),u=Fa(a,l);u!=null&&u.data&&(n.push(u.data),(!r||u.fetched_at>r)&&(r=u.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function tr(t,e,a={},o=new Date().toISOString(),n="shared:daily_curve"){const r=t!==void 0?t:lo();if(!(!r||!Array.isArray(e)))for(const i of e){const l=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(l))continue;const u=Xo(l,a);Jo(r,u,{fetched_at:o,data:{...i,date:l},route:n})}}function hs(t,e){const a=t!==void 0?t:lo();return a?Fa(a,`${so}${e}`):null}function ar(t,e,a,o=new Date().toISOString(),n="shared:cache"){const r=t!==void 0?t:lo();r&&Jo(r,`${so}${e}`,{fetched_at:o,data:a,route:n})}async function or(t,e,a){const o=Math.max(1,Math.floor(e||1)),n=new Array(t.length);let r=0;const i=Array.from({length:Math.min(o,t.length)},async()=>{for(;;){const l=r++;if(l>=t.length)break;n[l]=await a(t[l],l)}});return await Promise.all(i),n}function de(t,e=0){const a=Number(t);return Number.isFinite(a)?a:e}function ys(t){const e=new Map;for(const a of t||[]){const o=String(a?.model||"").trim()||"desconhecido";let n=e.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},e.set(o,n));const r=de(a?.input_tokens),i=de(a?.output_tokens),l=de(a?.cache_read_tokens),u=de(a?.cache_creation_tokens),s=de(a?.total_tokens,r+i+l+u),c=de(a?.total_cost??a?.cost),m=de(a?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=u,n.cache_read_tokens+=l,n.total_tokens+=s,n.cost+=c,n.actual_cost+=m}return Array.from(e.values()).sort((a,o)=>o.actual_cost!==a.actual_cost?o.actual_cost-a.actual_cost:o.requests!==a.requests?o.requests-a.requests:a.model.localeCompare(o.model))}function bs(t,e={}){var a;const o=new Map;for(const n of t||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,l=String(n?.group_name||((a=n?.group)==null?void 0:a.name)||"").trim()||(i!==null&&e[i]?e[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),u=i!==null?`id:${i}`:`name:${l.toLowerCase()}`;let s=o.get(u);s||(s={group_id:i,group_name:l,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(u,s));const c=de(n?.input_tokens),m=de(n?.output_tokens),p=de(n?.cache_read_tokens),d=de(n?.cache_creation_tokens),v=de(n?.total_tokens,c+m+p+d),b=de(n?.total_cost??n?.cost),h=de(n?.actual_cost,b);s.requests+=1,s.total_tokens+=v,s.cost+=b,s.actual_cost+=h}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function xs(t){const e={};for(const a of t||[]){const o=Number(a?.api_key_id);if(!Number.isFinite(o)||o<=0)continue;e[o]||(e[o]={requests:0,tokens:0,cost:0,actual_cost:0});const n=de(a?.input_tokens),r=de(a?.output_tokens),i=de(a?.total_tokens,n+r),l=de(a?.total_cost??a?.cost),u=de(a?.actual_cost,l);e[o].requests+=1,e[o].tokens+=i,e[o].cost+=l,e[o].actual_cost+=u}return e}function ks(t){return`amostra das \xFAltimas ${Math.max(0,Math.floor(t))} requisi\xE7\xF5es`}function wa(t){const e={};for(const[a,o]of Object.entries(t))o==null||o===""||(e[a]=o);return e}function Pt(t,e){const a=(e.mcpUrl||ms).replace(/\/+$/,""),o=e.storage!==void 0?e.storage:lo(),n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/2.3",i=e.now??(()=>Date.now()),l=e.sessionManager??Ut(t);let u=1;const s=async()=>{var m;const p=await e.getToken();if(typeof p=="string"&&p.trim().length>0)return p.trim();if((m=t?.host)!=null&&m.readFile){const d=await l.getAccessToken().catch(()=>null);if(typeof d=="string"&&d.trim().length>0)return d.trim()}return""};async function c(m,p={},d={}){var v,b;const h=`mcp:${m}`,g=d.cacheKey?`${so}${d.cacheKey}`:null,w=g&&!d.bypassCache?Fa(o,g):null,S=(_,x)=>{const y=gs(_,x),C=ka(_,x);return!C&&w?{status:"stale",data:w.data,fetched_at:w.fetched_at,source:"cache",route:h,error:{http_status:_,message:y}}:{status:"error",data:null,fetched_at:null,source:"none",route:h,error:{http_status:C?401:_,message:y}}};if(!((v=t?.host)!=null&&v.request))return S(null,"ctx.host.request indispon\xEDvel neste runtime");const f=async _=>{const x=u++;return t.host.request({url:a,method:"POST",headers:{Authorization:`Bearer ${_}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:x,method:"tools/call",params:{name:m,arguments:p}}),timeoutMs:n})};let N=await s();if(!N)return S(401,wt);try{let _=!1,x=await f(N);if((k=>{if(k.status===401)return!0;if(k.status>=200&&k.status<300){const P=Yn(k.body);if(!P.ok&&P.isUnauthorized)return!0}return!1})(x)&&!_)if(_=!0,e.refreshToken){const k=await e.refreshToken(N).catch(()=>null);if(typeof k=="string"&&k.trim().length>0&&k.trim()!==N)N=k.trim(),x=await f(N);else return S(401,wt)}else{const k=await l.getAccessTokenResult({force:!0,failedToken:N}).catch(()=>null);if(k!=null&&k.expired)return S(401,wt);if(k!=null&&k.transientError)return S(k.httpStatus,k.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(k!=null&&k.token&&k.token!==N)N=k.token,x=await f(N);else return S(401,wt)}if(x.status===401)return S(401,wt);if(x.status<200||x.status>=300){let k=`HTTP ${x.status}`;try{const P=x.body?JSON.parse(x.body):null;k=((b=P?.error)==null?void 0:b.message)||P?.message||P?.error||k}catch{}return S(x.status,String(k))}const y=Yn(x.body);if(!y.ok)return S(y.isUnauthorized?401:x.status,y.message);const C=d.transform?d.transform(y.data):y.data,T=new Date(i()).toISOString();return g&&Jo(o,g,{fetched_at:T,data:C,route:h}),d.isEmpty&&d.isEmpty(C)?{status:"empty",data:C,fetched_at:T,source:"mcp",route:h}:{status:"live",data:C,fetched_at:T,source:"mcp",route:h}}catch(_){return S(null,_!=null&&_.message?String(_.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:a,callTool:c,getProfile:async m=>{const p=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:m?.bypassCache,transform:d=>{const v=d!=null&&d.user&&typeof d.user=="object"?d.user:d||{};return{id:typeof v.id=="number"?v.id:void 0,username:v.username||v.name||void 0,email:v.email||void 0,balance:typeof v.balance=="number"?v.balance:void 0,role:v.role||void 0,status:v.status||void 0,allowed_groups:Array.isArray(v.allowed_groups)?v.allowed_groups:void 0,concurrency:typeof v.concurrency=="number"?v.concurrency:void 0}}});return p.status==="live"&&p.data&&l.saveAccountIdentity(p.data).catch(()=>{}),p},getDashboard:m=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:m?.bypassCache,transform:p=>{const d=p&&typeof p=="object"?p:{};return{total_api_keys:de(d.total_api_keys),active_api_keys:de(d.active_api_keys),total_requests:de(d.total_requests),total_input_tokens:de(d.total_input_tokens),total_output_tokens:de(d.total_output_tokens),total_cache_creation_tokens:de(d.total_cache_creation_tokens),total_cache_read_tokens:de(d.total_cache_read_tokens),total_cache_tokens:de(d.total_cache_tokens),total_tokens:de(d.total_tokens),total_cost:de(d.total_cost),total_actual_cost:de(d.total_actual_cost,de(d.total_cost)),today_requests:de(d.today_requests),today_input_tokens:de(d.today_input_tokens),today_output_tokens:de(d.today_output_tokens),today_cache_creation_tokens:de(d.today_cache_creation_tokens),today_cache_read_tokens:de(d.today_cache_read_tokens),today_cache_tokens:de(d.today_cache_tokens),today_tokens:de(d.today_tokens),today_cost:de(d.today_cost),today_actual_cost:de(d.today_actual_cost,de(d.today_cost)),average_duration_ms:de(d.average_duration_ms),rpm:de(d.rpm),tpm:de(d.tpm)}}}),getUsageStats:async(m={},p)=>{const d=wa({api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream}),v=fs(),b=wa({...d,timezone:m.timezone&&m.timezone!==v?m.timezone:void 0}),h=`usage_stats:${JSON.stringify(b)}`,g=m.todayDateKey||uo(i());if(m.end_date&&m.end_date<g&&!(p!=null&&p.bypassCache)){const w=Fa(o,`${so}${h}`);if(w!=null&&w.data){const S=w.data;return{status:de(S.total_requests)===0&&de(S.total_tokens)===0&&de(S.total_actual_cost)===0?"empty":"live",data:S,fetched_at:w.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(d).length>0?{query:d}:{},{cacheKey:h,bypassCache:p?.bypassCache,transform:w=>{const S=w&&typeof w=="object"?w:{},f=de(S.total_cost??S.cost),N=de(S.total_actual_cost??S.actual_cost,f);return{...S,total_requests:de(S.total_requests??S.requests),total_input_tokens:de(S.total_input_tokens??S.input_tokens),total_output_tokens:de(S.total_output_tokens??S.output_tokens),total_cache_tokens:de(S.total_cache_tokens??S.cache_tokens),total_tokens:de(S.total_tokens??S.tokens),total_cost:f,total_actual_cost:N,average_duration_ms:de(S.average_duration_ms??S.avg_duration_ms)}},isEmpty:w=>de(w.total_requests)===0&&de(w.total_tokens)===0&&de(w.total_actual_cost)===0})},listUsage:(m={},p)=>{const d=Math.min(Qo,Math.max(1,Number(m.page_size||100))),v=wa({page:m.page??1,page_size:d,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,stream:m.stream});return c("user_list_usage",{query:v},{cacheKey:`usage_list:${JSON.stringify(v)}`,bypassCache:p?.bypassCache,transform:b=>{const h=Array.isArray(b)?b:Array.isArray(b?.items)?b.items:Array.isArray(b?.data)?b.data:[],g=de(b?.total,h.length),w=de(b?.page_size,d)||d;return{items:h,total:g,page:de(b?.page,Number(m.page||1)),page_size:w,pages:b?.pages!==void 0?de(b.pages):Math.max(1,Math.ceil(g/w))}},isEmpty:b=>!Array.isArray(b.items)||b.items.length===0})},listApiKeys:(m={},p)=>{const d=Math.min(Qo,Math.max(1,Number(m.page_size||100))),v=wa({page:m.page??1,page_size:d,search:m.search,status:m.status,group_id:m.group_id});return c("user_list_api_keys",{query:v},{cacheKey:`api_keys:${JSON.stringify(v)}`,bypassCache:p?.bypassCache,transform:b=>{const h=Array.isArray(b)?b:Array.isArray(b?.items)?b.items:Array.isArray(b?.keys)?b.keys:Array.isArray(b?.data)?b.data:[],g=de(b?.total,h.length),w=de(b?.page_size,d)||d;return{items:h,total:g,page:de(b?.page,Number(m.page||1)),page_size:w,pages:b?.pages!==void 0?de(b.pages):Math.max(1,Math.ceil(g/w))}},isEmpty:b=>!Array.isArray(b.items)||b.items.length===0})},listGroups:m=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:m?.bypassCache,transform:p=>Array.isArray(p)?p:Array.isArray(p?.groups)?p.groups:Array.isArray(p?.items)?p.items:Array.isArray(p?.data)?p.data:[],isEmpty:p=>!Array.isArray(p)||p.length===0}),getPlatformQuotas:m=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:m?.bypassCache,transform:p=>{if(Array.isArray(p))return{platform_quotas:p,quotas:p};const d=p&&typeof p=="object"?p:{},v=Array.isArray(d.platform_quotas)?d.platform_quotas:Array.isArray(d.quotas)?d.quotas:Array.isArray(d.items)?d.items:[];return{...d,platform_quotas:v}}}),getModelCatalog:(m={},p)=>{const d=wa({if_none_match:m.if_none_match});return c("user_get_model_catalog",Object.keys(d).length>0?{query:d}:{},{bypassCache:p?.bypassCache??!0})},fetchDailyUsageCurve:async m=>{const p="mcp:user_get_usage_stats(daily_curve)",d=er(m.start_date,m.end_date);if(d.length===0)return{status:"empty",data:{trend:[],start_date:m.start_date,end_date:m.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:p};const v=m.todayDateKey||uo(i()),b=Math.min(Zn,Math.max(1,Number(m.concurrency??Zn)));let h=null,g=!1,w=!1,S=null,f=null;const N=await or(d,b,async k=>{var P,q;const I=k<v,E=Xo(k,m);if(I&&!m.bypassCache){const Q=Fa(o,E);if(Q!=null&&Q.data)return w=!0,(!f||Q.fetched_at>f)&&(f=Q.fetched_at),{ok:!0,point:Q.data}}if(h)return{ok:!1,error:h};const L=wa({start_date:k,end_date:k,timezone:m.timezone,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model}),M=await c("user_get_usage_stats",{query:L},{bypassCache:!0});if(M.status==="error"){if(((P=M.error)==null?void 0:P.http_status)===401?h=M.error:!S&&M.error&&(S=M.error),((q=M.error)==null?void 0:q.http_status)!==401){const Q=Fa(o,E);if(Q!=null&&Q.data)return w=!0,{ok:!0,point:Q.data}}return{ok:!1,error:M.error||{http_status:null,message:"Erro ao consultar dia"}}}const W=M.data||{},F={date:k,requests:de(W.total_requests),input_tokens:de(W.total_input_tokens),output_tokens:de(W.total_output_tokens),cache_creation_tokens:de(W.total_cache_creation_tokens),cache_read_tokens:de(W.total_cache_read_tokens,de(W.total_cache_tokens)),total_tokens:de(W.total_tokens),cost:de(W.total_cost),actual_cost:de(W.total_actual_cost,de(W.total_cost))},K=M.fetched_at||new Date(i()).toISOString();return g=!0,(!f||K>f)&&(f=K),Jo(o,E,{fetched_at:K,data:F,route:p}),{ok:!0,point:F}});if(h)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:h};const _=[];let x=0;for(const k of N)k.ok?_.push(k.point):x+=1;if(_.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:p,error:S||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const y={trend:_,start_date:m.start_date,end_date:m.end_date,granularity:"day"},C=_.some(k=>k.requests>0||k.total_tokens>0||k.actual_cost>0),T=f||new Date(i()).toISOString();return x>0&&!g?{status:"stale",data:y,fetched_at:T,source:"cache",route:p,error:S||void 0}:{status:C?"live":"empty",data:y,fetched_at:T,source:g?"mcp":w?"cache":"mcp",route:p,...S&&x>0?{error:S}:{}}},fetchPaginatedUsageLogs:async(m={},p={})=>{var d,v,b,h,g,w;const S="mcp:user_list_usage(paginated)",f=Math.min(Qo,Math.max(1,Number(m.pageSize??Qo))),N=Math.max(1,Number(m.maxPages??ju)),_=F=>c("user_list_usage",{query:wa({page:F,page_size:f,start_date:m.start_date,end_date:m.end_date,timezone:m.timezone,period:m.period,api_key_id:m.api_key_id,group_id:m.group_id,model:m.model,stream:m.stream})},{cacheKey:`usage_list_p${F}_${f}_${m.start_date||""}_${m.end_date||""}_${m.model||""}_${m.api_key_id||""}_${m.group_id||""}`,bypassCache:m.bypassCache,transform:K=>{const Q=Array.isArray(K)?K:Array.isArray(K?.items)?K.items:Array.isArray(K?.data)?K.data:[],B=de(K?.total,Q.length),Z=de(K?.page_size,f)||f;return{items:Q,total:B,page:de(K?.page,F),page_size:Z,pages:K?.pages!==void 0?de(K.pages):Math.max(1,Math.ceil(B/Z))}}}),x=[];let y=0,C=0,T=!1,k=null,P=!1;const q=await _(1);if(q.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:S,error:q.error};q.status==="stale"&&(P=!0),q.fetched_at&&(k=q.fetched_at);const I=Array.isArray((d=q.data)==null?void 0:d.items)?q.data.items:[];x.push(...I),C=1,typeof((v=q.data)==null?void 0:v.total)=="number"&&q.data.total>y&&(y=q.data.total);const E=typeof((b=q.data)==null?void 0:b.pages)=="number"&&q.data.pages>0?q.data.pages:y>0?Math.ceil(y/f):null;if(I.length>=f&&N>1&&(E===null||E>1)){const F=E!==null?Math.min(N,E):N,K=[];for(let Q=2;Q<=F;Q++)K.push(Q);if(K.length>0){const Q=await or(K,Zn,B=>_(B));for(let B=0;B<Q.length;B++){const Z=Q[B];if(Z.status==="error"){if(((h=Z.error)==null?void 0:h.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:S,error:Z.error};T=!0;break}Z.status==="stale"&&(P=!0),Z.fetched_at&&(!k||Z.fetched_at>k)&&(k=Z.fetched_at);const ne=Array.isArray((g=Z.data)==null?void 0:g.items)?Z.data.items:[];if(x.push(...ne),C+=1,typeof((w=Z.data)==null?void 0:w.total)=="number"&&Z.data.total>y&&(y=Z.data.total),ne.length<f)break}}}(y>x.length||E!==null&&E>N||C===N&&x.length>=N*f)&&(T=!0);const L=Math.max(y,x.length);L>x.length&&(T=!0);const M={items:x,total:L,pagesFetched:C,maxPages:N,pageSize:f,truncated:T,sampleSize:x.length,notice:T&&x.length>0?ks(x.length):null,byModel:ys(x),byGroup:bs(x,p),byApiKey:xs(x),byAgent:ro(x)},W=k||new Date(i()).toISOString();return x.length===0?{status:"empty",data:M,fetched_at:W,source:P?"cache":"mcp",route:S}:{status:P?"stale":"live",data:M,fetched_at:W,source:P?"cache":"mcp",route:S}}}}function ws(t){const e=String(t||"").trim().toLowerCase();return e?e.includes("openai")?"OpenAI":e.includes("anthropic")||e.includes("claude")?"Claude":e.includes("antigravity")?"Antigravity":e.includes("gemini")?"Gemini":e.includes("grok")?"Grok":t.replace(/^nexusmind_/,""):"Roteador local"}function Gu(t){if(t.length===0)return null;const e=[...t].sort((a,o)=>a-o);return e[Math.floor(e.length/2)]}async function _s(t,e={}){const a=e.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const l=await Ja(t),u=Array.isArray(l?.recent_events)?l.recent_events:[];for(const s of u){const c=String(s.provider||"nexusmind_router").trim()||"nexusmind_router";let m=n.get(c);m||(m={id:c,label:ws(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,m)),m.total+=1,Number(s.status)>=200&&Number(s.status)<300&&(m.ok+=1);const p=Number(s.latency_ms);Number.isFinite(p)&&p>0&&m.latencies.push(p)}}catch{}try{const l=e.qualityBench??Aa();for(const u of Object.values(l||{})){if(!u||typeof u!="object")continue;const s=String(u.group||"quality_bench").trim()||"quality_bench";let c=n.get(s);c||(c={id:s,label:ws(s),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(s,c)),c.total+=1,u.online&&u.toolCallOk!==!1&&(c.ok+=1),typeof u.latencyMs=="number"&&Number.isFinite(u.latencyMs)&&u.latencyMs>0&&c.latencies.push(u.latencyMs)}}catch{}const r=Array.from(n.values()).filter(l=>l.total>0).map(l=>({id:l.id,label:l.label,availabilityPct:Math.round(l.ok/l.total*1e3)/10,p50Ms:Gu(l.latencies),requests:l.total,source:l.source})).sort((l,u)=>u.requests-l.requests),i=new Date(a()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function Ku(t,e){var a,o;if(!e)return null;try{const n=t?.agents,r=Array.isArray((o=(a=n?.snapshot)==null?void 0:a.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(e.pubkey||"").trim().toLowerCase(),l=String(e.agentKey||"").trim(),u=String(e.name||"").trim().toLowerCase(),s=(l?r.find(d=>String(d?.key||"")===l):null)||(i?r.find(d=>String(d?.pubkey||"").toLowerCase()===i):null)||(u?r.find(d=>String(d?.name||"").toLowerCase()===u):null)||null;if(!s)return null;const c=(typeof n?.types=="function"?n.types():[]).find(d=>String(d?.key||"")===String(s.type||"")),m=Array.isArray(c?.tabs)?c.tabs:[],p=m.find(d=>d?.role==="activity"&&typeof d?.component=="function")||m.find(d=>typeof d?.component=="function"&&/activity|transcript/i.test(String(d?.id||d?.title||"")))||null;return p!=null&&p.component?{rawAgent:s,ActivityTabComponent:p.component}:null}catch{return null}}function Vu(t){const e=t.react,a=e.createElement,o=typeof e?.Component=="function"?class extends e.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?a("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},a("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),a("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,l;e.useEffect(()=>{if(!n)return;const w=S=>{S.key==="Escape"&&r()};return window.addEventListener("keydown",w),()=>window.removeEventListener("keydown",w)},[n,r]);const u=e.useMemo(()=>Ku(t,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),s=e.useCallback(()=>{},[]),c=e.useCallback(async()=>{},[]),m=e.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),p=e.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:s}},[n?.channelId,n?.opening,s]);if(!n)return null;const d=u?.rawAgent||null,v=u?.ActivityTabComponent||null,b=d?.name||n.name||n.agentKey||"Agente",h=(i=d?.config)!=null&&i.model?`${((l=d?.config)==null?void 0:l.provider)||"goose"} / ${d.config.model}`:"",g=`${d?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return a("div",{"data-nm-activity-drawer":"true",onClick:w=>{w.target===w.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},a("aside",{role:"complementary","aria-label":`Atividade de ${b}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},a("style",null,`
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
          `),a("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},d!=null&&d.picture?a("img",{src:d.picture,alt:b,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):a("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},b.slice(0,2).toUpperCase()),a("div",{style:{flex:1,minWidth:0}},a("div",{title:`Atividade de ${b}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${b}`),h&&a("div",{title:h,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},h)),a("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),a("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},v&&d?a(o,{resetKey:g},a(v,{key:`${d.key}:${n.channelId||""}:${n.rootId||""}`,agent:d,conversation:m,initialTranscript:p,close:r,save:c})):a("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${b} neste dispositivo.`))))}}const Hu=`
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
`;function nr(t){const e=String(t||"").toLowerCase();return e.includes(":free")||e.includes("-free")||e.endsWith("free")}function Zo(t){return String(t||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function Ss(t){const e=new Date(t);return`${e.getUTCFullYear()}-${String(e.getUTCMonth()+1).padStart(2,"0")}-${String(e.getUTCDate()).padStart(2,"0")}`}function Qu(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(t);if(!a)return t;const o=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3]));return Ss(o+e*864e5)}const Ju=5*60*1e3;function Xu(t,e,a,o,n,r,i){var l,u;if(!t)return null;const s=[];for(let c=1;c<=n;c++){const m=`${so}usage_list_p${c}_${o}_${e}_${a}___`;let p=null;try{p=t.getItem(m)}catch{return null}if(!p)return c===1?null:s;try{const d=JSON.parse(p),v=Date.parse(d?.fetched_at||"");if(!Number.isFinite(v)||Math.abs(r-v)>i)return null;const b=Array.isArray((l=d?.data)==null?void 0:l.items)?d.data.items:[];s.push(...b);const h=typeof((u=d?.data)==null?void 0:u.pages)=="number"?d.data.pages:null;if(b.length<o||h!==null&&c>=h)break}catch{return null}}return s}async function Ns(t,e){var a;const o=String(e.token||"").trim();if(!o||o==="connected")return{};if(!Ft(o,e.preferMcp))return{};try{const n=e.nowMs??Date.now(),r=Ss(n),i=Qu(r,-29),l=e.maxPages??5,u=100,s=e.storage!==void 0?e.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=Xu(s,i,r,u,l,n,e.cacheTtlMs??Ju);if(c!==null)return c.length>0?Ms(c):{};const m=await Pt(t,{getToken:()=>o,storage:s,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:l,pageSize:u}),p=Array.isArray((a=m.data)==null?void 0:a.items)?m.data.items:[];return p.length>0?Ms(p):{}}catch{return{}}}function Zu(t){const e=String(t||"").trim();if(!e)return"AG";const a=e.split(/\s+/).filter(Boolean);return a.length>=2?`${a[0].charAt(0)}${a[1].charAt(0)}`.toUpperCase():e.slice(0,2).toUpperCase()}function Cs(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":`US$ ${t.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function Yu(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":Math.trunc(t).toLocaleString("pt-BR")}function ec(t,e=Date.now()){if(!t)return"\u2014";const a=Date.parse(t);if(!Number.isFinite(a))return"\u2014";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function rr(t){const e=String(t||"").trim();return e?e.replace(/\s*\([^)]*\)\s*$/g,"").trim()||e:"padr\xE3o"}function ir(t,e){return String(t||"").trim().toLowerCase().startsWith("tier/")?"unknown":ha({model:t,groupId:e})}function sr(t,e,a){const o=String(e||"").trim().toLowerCase(),n=String(a||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":Dt[t]||"Outros"}function Ms(t){const e={};for(const a of t||[]){if(!a||typeof a!="object")continue;const o=Gn(a.session_id);if(!o||o===ta)continue;const n=Zo(o);if(!n)continue;e[n]||(e[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=e[n];r.requests30d+=1;const i=a.actual_cost??a.total_cost,l=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=l,typeof a.created_at=="string"&&a.created_at.trim()){const u=Date.parse(a.created_at),s=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(u)&&(!Number.isFinite(s)||u>s)&&(r.lastUsedAt=a.created_at)}}return e}function tc(t,e){if(!e||typeof e!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const a=new Set,o=Zo(t.key),n=Zo(t.name);t.key&&a.add(t.key),o&&a.add(o),n&&a.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&a.add(r.slice(6)),r.startsWith("agent-")&&a.add(r.slice(6)));for(const r of a){const i=e[r];if(i)return i}for(const[r,i]of Object.entries(e)){const l=Zo(r);if(l&&a.has(l))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function Yo(t){var e,a;try{const o=((a=(e=t?.agents)==null?void 0:e.snapshot)==null?void 0:a.call(e))||{},n=new Set(Array.isArray(o.running)?o.running.map(l=>String(l?.key||"")):[]),r=new Set,i=[];for(const l of[o.agents,o.running])if(Array.isArray(l))for(const u of l){const s=String(u?.key||"").trim();if(!s||r.has(s))continue;r.add(s);const c=u!=null&&u.config&&typeof u.config=="object"?u.config:{},m=String(u?.name||c?.name||s).trim()||s,p=typeof u?.picture=="string"&&u.picture.trim()?u.picture.trim():void 0;i.push({key:s,pubkey:typeof u?.pubkey=="string"?u.pubkey:void 0,name:m,picture:p,running:n.has(s)||u?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((l,u)=>l.running!==u.running?l.running?-1:1:l.name.localeCompare(u.name,"pt-BR"))}catch{return[]}}function ac(t,e){const a=t.createElement;return a("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},a("div",{className:"nm-agents-filter-row"},a("input",{type:"search",className:"nm-input nm-agents-search",placeholder:e.searchPlaceholder,"aria-label":e.searchPlaceholder,"data-agent-search":"true",value:e.search,onChange:o=>e.onSearchChange(o.target.value)}),a("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${e.totalCount})`},{id:"online",label:`Online (${e.onlineCount})`},{id:"inactive",label:`Inativo (${e.inactiveCount})`}].map(o=>a("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":e.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":e.statusFilter===o.id?"true":"false",onClick:()=>e.onStatusFilterChange(o.id)},o.label))),a("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:e.sortBy,onChange:o=>e.onSortChange(o.target.value)},a("option",{value:"spend"},"Ordenar: gasto 30 d"),a("option",{value:"name"},"Ordenar: nome"),a("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),a("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},e.chips.map(o=>a("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,a("span",null,o.label),typeof o.count=="number"&&a("span",{className:"nm-filter-chip-count"},`${o.count}`))),e.hasActiveFilters&&a("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:e.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function As(t,e){const a=t.react,o=a.createElement,n=Vu(t);return function({models:r,disabledModels:i,modelTests:l,onNotify:u,vipPolicy:s,onToggleVipAgent:c,onFailoverAgent:m,agentUsageBySlug:p,renderModelMark:d,hostUI:v,nowMs:b}){const[h,g]=a.useState(()=>Yo(t)),[w,S]=a.useState(""),[f,N]=a.useState("all"),[_,x]=a.useState(!1),[y,C]=a.useState("all"),[T,k]=a.useState(!1),[P,q]=a.useState("spend"),[I,E]=a.useState(null),[L,M]=a.useState({}),[W,F]=a.useState(null),[K,Q]=a.useState(null),[B,Z]=a.useState(!1),ne=a.useCallback(()=>{g(Yo(t))},[]);a.useEffect(()=>{ne();const H=t?.agents;if(typeof H?.subscribe=="function")try{const O=H.subscribe(()=>{ne()});return()=>{typeof O=="function"&&O()}}catch{}},[ne]),a.useEffect(()=>{let H=!0;return Yt(t).then(O=>{if(!H)return;const oe=fa(),ye=ea({catalogModels:r,groups:e,usageByModel:O.byModel,usageSampleSize:O.sampleSize,liveProbes:l,disabledModels:i,tier:"tier2_balanced",policy:oe}),Ie=ye.bestByTier.tier2_balanced||ye.bestByTier.geral;Ie!=null&&Ie.model&&Ie!=null&&Ie.group&&F({model:Ie.model,group:Ie.group})}).catch(()=>{}),()=>{H=!1}},[r,i,l]);const j=a.useMemo(()=>{const H=Ia(t);return H.foundNames.length>0||!v?H:Ia(v)},[v]),ce=a.useMemo(()=>{if(!v||typeof v!="object")return null;const H=(ye,Ie)=>{try{return ye[Ie]}catch{return}},O=H(v,"IconButton"),oe=H(v,"Tooltip");return typeof O!="function"&&typeof oe!="function"?null:{IconButton:typeof O=="function"?O:void 0,Tooltip:typeof oe=="function"?oe:void 0}},[v]),ie=p??{},D=a.useMemo(()=>{const H=new Set(i||[]),O=(r||[]).filter(oe=>oe?.id&&!H.has(oe.id)).map(oe=>({id:String(oe.id),group:String(oe.primaryGroup||Array.isArray(oe.groups)&&oe.groups[0]||"")}));return O.length>0?O:Object.values(e||{}).map(oe=>({id:oe.defaultModel,group:oe.id}))},[r,i]),ee=a.useMemo(()=>h.map(H=>{const O=tc(H,ie),oe=O.cost30dUsd>0||O.requests30d>0||!!O.lastUsedAt,ye=ir(H.model,H.provider),Ie=H.model.toLowerCase().startsWith("tier/")||H.provider.toLowerCase()==="nexusmind_router"?"router":ye,he=sr(ye,H.model,H.provider),nt=O.lastUsedAt?Date.parse(O.lastUsedAt):NaN;return{agent:H,usage:O,hasUsage:oe,brand:ye,providerBucket:Ie,providerLabel:he,lastUsedMs:Number.isFinite(nt)?nt:0}}),[h,ie]),J=a.useMemo(()=>{const H=new Map;for(const O of ee){const oe=H.get(O.providerBucket);oe?oe.count+=1:H.set(O.providerBucket,{key:O.providerBucket,brand:O.brand,label:O.providerLabel,count:1,sampleModel:O.agent.model})}return Array.from(H.values()).sort((O,oe)=>oe.count!==O.count?oe.count-O.count:O.label.localeCompare(oe.label,"pt-BR"))},[ee]),R=a.useMemo(()=>{const H=w.trim().toLowerCase();return ee.filter(O=>{const{agent:oe,hasUsage:ye,providerBucket:Ie,providerLabel:he}=O;return!(f==="online"&&!oe.running||f==="inactive"&&oe.running||_&&!ye||y!=="all"&&Ie!==y||T&&!nr(oe.model)||H&&!oe.name.toLowerCase().includes(H)&&!oe.model.toLowerCase().includes(H)&&!oe.provider.toLowerCase().includes(H)&&!he.toLowerCase().includes(H))}).sort((O,oe)=>P==="name"?O.agent.name.localeCompare(oe.agent.name,"pt-BR"):P==="last_used"?oe.lastUsedMs!==O.lastUsedMs?oe.lastUsedMs-O.lastUsedMs:oe.usage.cost30dUsd!==O.usage.cost30dUsd?oe.usage.cost30dUsd-O.usage.cost30dUsd:O.agent.name.localeCompare(oe.agent.name,"pt-BR"):oe.usage.cost30dUsd!==O.usage.cost30dUsd?oe.usage.cost30dUsd-O.usage.cost30dUsd:oe.usage.requests30d!==O.usage.requests30d?oe.usage.requests30d-O.usage.requests30d:O.agent.running!==oe.agent.running?O.agent.running?-1:1:O.agent.name.localeCompare(oe.agent.name,"pt-BR"))},[ee,w,f,_,y,T,P]),se=w.trim().length>0||f!=="all"||_||y!=="all"||T,te=a.useMemo(()=>R.filter(H=>H.hasUsage),[R]),fe=a.useMemo(()=>R.filter(H=>!H.hasUsage),[R]),z=!se&&P==="spend"&&te.length>0&&fe.length>0,V=z?te:R,re=z?fe:[],Pe=B,Te=a.useMemo(()=>h.filter(H=>nr(H.model)).length,[h]),Ge=a.useMemo(()=>h.filter(H=>H.running).length,[h]),je=Math.max(0,h.length-Ge),Re=a.useMemo(()=>ee.filter(H=>H.hasUsage).length,[ee]),Ve=a.useMemo(()=>ee.reduce((H,O)=>H+O.usage.cost30dUsd,0),[ee]),tt=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],dt=H=>{const O=String(H||"").toLowerCase();return/\biris\b/.test(O)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(O)&&!/arquit/.test(O)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(O)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(O)?"tier/fast":"tier/code"},Oe=(H,O,oe)=>{if(String(H||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const ye=D.find(Ie=>Ie.id===H);if(ye!=null&&ye.group)return ye.group;if(O&&H===O&&oe)return oe},lt=H=>{const O=String(H||"").toLowerCase();if(O.startsWith("tier/"))return"nexusmind_router";const oe=D.find(ye=>ye.id===H);return oe!=null&&oe.group?oe.group:O.includes("grok")?"nexusmind_grok":O.includes("gemini")||O.includes("thinking")?"nexusmind_antigravity":O.includes("claude")?"nexusmind_anthropic":"nexusmind_openai"},[$,me]=a.useState(!1),pe=async()=>{const H=t?.agents;if(typeof H?.save!="function"){u({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}me(!0);let O=0;try{const oe=Yo(t);for(const ye of oe){const Ie=dt(ye.name);if(ye.provider.toLowerCase()==="nexusmind_router"&&ye.model.toLowerCase()===Ie)continue;const he={...ye.config&&typeof ye.config=="object"?ye.config:{},provider:"nexusmind_router",model:Ie};try{await H.save(ye.key,{config:he}),O+=1}catch{}}ne(),u({type:"success",text:O>0?`${O} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{me(!1)}},ve=async(H,O,oe)=>{var ye,Ie;const he=t?.agents;if(typeof he?.save!="function"){u({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const nt=oe||lt(O);E(H.key);try{const ct=Yo(t).find(jt=>jt.key===H.key)||H,ut={...ct.config&&typeof ct.config=="object"?ct.config:{},provider:nt,model:O};await he.save(H.key,{config:ut}),ne(),u({type:"success",text:`${H.name} atualizado para ${O} (${nt.replace("nexusmind_","")}).`});try{(Ie=(ye=t?.notifications)==null?void 0:ye.notify)==null||Ie.call(ye,{title:"NexusMind Gateway",body:`${H.name} \u2192 ${O}`})}catch{}}catch(ct){u({type:"error",text:`Falha ao atualizar ${H.name}: ${ct?.message||ct}`})}finally{E(null)}},Le=()=>{var H,O;try{(O=(H=t?.navigation)==null?void 0:H.open)==null||O.call(H,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},le=(H,O,oe=16)=>{if(oe===16&&typeof d=="function")return d(H,O);const ye=ir(H,O),Ie=sr(ye,H,O),he=String(H||"").toLowerCase().startsWith("tier/")||String(O||"").toLowerCase()==="nexusmind_router";return et(a,{brand:ye,model:he?Ie:H,groupId:O,groupLabel:Ie,size:oe,hostIcons:j,title:Ie})},be=H=>{const{agent:O,usage:oe}=H,ye=I===O.key,Ie=nr(O.model),he=L[O.key]??O.model,nt=Oe(he,O.model,O.provider),ct=!!(he&&he!==O.model),ut=!!(s&&Zt(O.name,s)),jt=!!(W&&!ut&&O.model!==W.model),St=le(O.model,O.provider,16),Lt=ir(he,nt),He=sr(Lt,he,nt),It=String(he||"").toLowerCase().startsWith("tier/")||String(nt||"").toLowerCase()==="nexusmind_router",Wt=et(a,{brand:Lt,model:It?He:he,groupId:nt,groupLabel:He,size:16,hostIcons:j,title:He}),G=Cs(oe.cost30dUsd),$e=Yu(oe.requests30d),Be=ec(oe.lastUsedAt,b);return o("div",{key:O.key,className:"nm-agent-row",role:"listitem","data-agent-row":O.key},o("div",{className:"nm-agent-main"},O.picture?o("img",{src:O.picture,alt:O.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},Zu(O.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:O.name},O.name),ut&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":O.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:O.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),O.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},St?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},St):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":O.key,title:O.model},O.model),Ie&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":O.key,title:oe.requests30d>0?`${G} em 30 d (${$e} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:oe.cost30dUsd>0?600:400,color:oe.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},G),o("span",{className:"nm-num","data-agent-last-used":O.key,title:oe.lastUsedAt?`\xDAltimo uso: ${oe.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},Be))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":O.key,"data-agent-picker-brand":Lt},o("span",{"data-agent-picker-mark":O.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Wt),o("select",{"data-agent-model-select":O.key,"aria-label":`Modelo de ${O.name}`,title:he,value:he,onChange:Ae=>M(ht=>({...ht,[O.key]:Ae.target.value}))},!tt.some(Ae=>Ae.id===O.model)&&!D.some(Ae=>Ae.id===O.model)&&o("option",{key:"__current",value:O.model},rr(O.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},tt.map(Ae=>o("option",{key:Ae.id,value:Ae.id},rr(Ae.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},D.slice(0,80).map(Ae=>o("option",{key:Ae.id,value:Ae.id},rr(Ae.id)))))),ct&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":O.key,onClick:()=>ve(O,he),disabled:ye,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},ye?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":O.key},st(a,{kind:"test","aria-label":`Atividade de ${O.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${O.name}`,hostUI:ce,onClick:()=>{Q({agentKey:O.key,pubkey:O.pubkey,name:O.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":O.key}}),c&&s&&st(a,{kind:"vip","aria-label":ut?`Remover prote\xE7\xE3o VIP de ${O.name}`:`Proteger ${O.name} como VIP`,title:ut?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:ut,hostUI:ce,onClick:()=>c(O.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":O.key}}),m&&st(a,{kind:"power","aria-label":`Failover de ${O.name}`,title:`Failover \u2014 trocar modelo de ${O.name} respeitando isolamento VIP`,disabled:ye,busy:ye,hostUI:ce,onClick:async()=>{E(O.key);try{await m(O.key),ne()}finally{E(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":O.key}}),jt&&st(a,{kind:"qualify","aria-label":`Usar modelo #1 em ${O.name}`,title:`Usar #1 (${W.model})`,disabled:ye,busy:ye,hostUI:ce,onClick:()=>ve(O,W.model,W.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":O.key}}))))},Je=[{id:"used-30d",label:"Com uso em 30 d",count:Re,active:_,onClick:()=>x(H=>!H),dataAttrs:{"data-agent-filter-used30d":"true"}},...Te>0?[{id:"only-free",label:"S\xF3 :free",count:Te,active:T,onClick:()=>k(H=>!H),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...J.map(H=>({id:`prov:${H.key}`,label:H.label,count:H.count,icon:et(a,{brand:H.brand,model:H.key==="router"?H.label:H.sampleModel,groupLabel:H.label,size:14,hostIcons:j,title:H.label}),active:y===H.key,onClick:()=>C(O=>O===H.key?"all":H.key),dataAttrs:{"data-agent-provider-chip":H.key}}))],Ee=()=>{S(""),N("all"),x(!1),C("all"),k(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},Oo),o("style",{"data-nm-agents-v5":"true"},Hu),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${h.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Ge} online`),Ve>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},Cs(Ve))):h.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),Te>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${Te} usando :free`),W&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${W.model}`},`#1 ${W.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:$,onClick:pe,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},$?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:ne,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Le,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),ac(a,{search:w,onSearchChange:S,searchPlaceholder:"Buscar agente ou modelo",statusFilter:f,onStatusFilterChange:N,totalCount:h.length,onlineCount:Ge,inactiveCount:je,sortBy:P,onSortChange:q,chips:Je,hasActiveFilters:se,onClearFilters:Ee}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},V.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},h.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):V.map(be)),re.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":Pe?"true":"false",onClick:()=>Z(H=>!H),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${re.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},Pe?"Ocultar":"Mostrar")),Pe&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},re.map(be)))),o(n,{target:K,onClose:()=>Q(null)}))}}function lr(t){const e=t.errorCause||t.reason||"",a=Ya(e,t.httpStatus),o=t.errorCause?t.errorCause:Fn(t.errorKind,t.reason,a);return t.errorKind!=="unknown"&&t.errorKind!=="ok"?{badge:a?`HTTP ${a} \xB7 ${t.errorKind}`:t.errorKind,detail:o}:a?{badge:`HTTP ${a}`,detail:o}:/manual/i.test(e)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const Ts={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},Is={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},$s="nexusmind_quarantine_v1",zs="nexusmind_failover_log_v1",Fs="nexusmind_autopilot_cfg_v1",oc="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function en(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Fs);if(!a)return{...Ts};const o=JSON.parse(a);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...Ts}}}function nc(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,Fs,JSON.stringify(t))}catch{}}function qt(t=Date.now()){var e,a;try{const o=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,$s);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,l]of Object.entries(n)){const u=Date.parse(l?.expiresAt||"");Number.isFinite(u)&&u>t&&(r[i]=l)}return r}catch{return{}}}function dr(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,$s,JSON.stringify(t))}catch{}}function Ps(t,e,a,o,n,r=Date.now()){const i=va(a,o),l=Is[i]||Is.unknown,u=qt(r),s=u[t],c={model:t,group:e,reason:String(a||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+l).toISOString(),hitCount:(s?.hitCount||0)+1,lastAgent:n||s?.lastAgent};return u[t]=c,dr(u),c}function ur(t){if(!t)return dr({}),{};const e=qt();return delete e[t],dr(e),e}function co(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,zs);if(!a)return[];const o=JSON.parse(a);return Array.isArray(o)?o:[]}catch{return[]}}async function Ls(t,e){var a,o;const n=co(),r=[e,...n].slice(0,60);try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,zs,JSON.stringify(r))}catch{}const i=t?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(oc,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function Es(t){var e,a,o,n,r;const i=t.vipPolicy||Xt(),l=t.qualityBench||Aa(),u=t.quarantines||qt(),s=t.disabledModels||[],c=Zt(t.agentName,i),m=String(t.currentModel||"").trim().toLowerCase(),p=f=>!!u[f],d=f=>{const N=l[f];return!!(N&&!N.online)};if(c){const f=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(y=>{if(!y||mt(y)||y.toLowerCase()===m)return!1;const C=xt(y,t.groups);return!(ga(y,C?.id,i,s)==="blocked"||p(y)||d(y))}),N=y=>y.sort((C,T)=>{const k=l[C],P=l[T],q=(k!=null&&k.toolCallOk?50:0)+(k?.qualityScore??0);return(P!=null&&P.toolCallOk?50:0)+(P?.qualityScore??0)-q}),_=f.filter(y=>!Et(y));if(_.length>0){N(_);const y=_[0],C=xt(y,t.groups);return{ok:!0,isVip:!0,model:y,group:C?.id||"nexusmind_anthropic",score:((e=l[y])==null?void 0:e.qualityScore)??95,reason:`Failover VIP pago para ${t.agentName}: ${y} (${C?.id||"vip"}).`}}const x=(((a=t.rankingSnapshot)==null?void 0:a.models)||[]).filter(y=>{var C;const T=String(y?.model||"").trim();if(!T||T.toLowerCase()===m||mt(T)||Et(T)||y.isDisabled||y.online===!1||p(T)||d(T))return!1;const k=y.group||((C=xt(T,t.groups))==null?void 0:C.id);if(ga(T,k,i,s)==="blocked")return!1;const P=l[T];return!!(y.evalApproved===!0||y.toolCallOk===!0||P&&P.online&&P.toolCallOk===!0)}).sort((y,C)=>(C.score||0)-(y.score||0));if(x.length>0){const y=x[0];return{ok:!0,isVip:!0,model:y.model,group:y.group||((o=xt(y.model,t.groups))==null?void 0:o.id)||"nexusmind_openai",score:y.score??90,reason:`Failover VIP (pago alternativo) para ${t.agentName}: ${y.model}.`}}if(f.length>0){N(f);const y=f[0],C=xt(y,t.groups);return{ok:!0,isVip:!0,model:y,group:C?.id||"nexusmind_openai",score:((n=l[y])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${t.agentName}: ${y}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${t.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const v=[],b=new Set,h=(f,N,_,x)=>{var y;const C=String(f||"").trim();if(!C||b.has(C.toLowerCase())||C.toLowerCase()===m||mt(C))return;b.add(C.toLowerCase());const T=N||((y=xt(C,t.groups))==null?void 0:y.id)||"nexusmind_openai";if(ga(C,T,i,s)!=="auto"||p(C)||d(C))return;const k=l[C],P=!!(x===!0||k&&k.online&&k.toolCallOk===!0);if(k&&k.toolCallOk===!1)return;const q=P?40:0,I=k?k.qualityScore*.65+_*.35:_;v.push({model:C,group:T,score:Number((I+q).toFixed(1)),toolCallOk:k?k.toolCallOk:P?!0:null,evalApproved:P})};for(const f of((r=t.rankingSnapshot)==null?void 0:r.models)||[])f.isDisabled||f.online===!1||h(f.model,f.group,f.score,!!(f.evalApproved??f.toolCallOk));const g=v.some(f=>f.evalApproved);if(!g)for(const f of Object.values(t.groups))f!=null&&f.defaultModel&&h(f.defaultModel,f.id,65,!1);const w=g?v.filter(f=>f.evalApproved):v;w.sort((f,N)=>f.evalApproved!==N.evalApproved?f.evalApproved?-1:1:f.toolCallOk===!0!=(N.toolCallOk===!0)?f.toolCallOk===!0?-1:1:N.score-f.score);const S=w[0];return S?{ok:!0,isVip:!1,model:S.model,group:S.group,score:S.score,reason:`Failover Eval-First para ${t.agentName}: ${S.model} (${S.group}, score ${S.score}${S.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${t.agentName}.`}}async function rc(t,e,a,o,n){if(!o.ok||!o.model)return o;const r=t?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(l=>!l.isDisabled&&l.online!==!1&&(l.evalApproved===!0||l.toolCallOk===!0)).filter(l=>a?l.accessMode!=="blocked":l.accessMode==="auto"||!l.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const l=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${e} (${a?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),u=String(l?.choice||l?.decision||l?.option||"").toLowerCase(),s=i.find(c=>u.includes(String(c.model||"").toLowerCase()));if(s&&s.model!==o.model)return{...o,model:s.model,group:s.group,score:s.score,reason:`${o.reason} [Decision API \u2192 ${s.model}]`}}catch{}return o}async function po(t,e,a){var o,n,r,i,l;const u=t?.agents,s=((o=u?.snapshot)==null?void 0:o.call(u))||{},c=[...s.running||[],...s.agents||[]],m=String(a.agentKeyOrName||"").trim().toLowerCase(),p=c.find(k=>String(k?.key||"").toLowerCase()===m||String(k?.name||"").toLowerCase()===m||String(k?.name||"").toLowerCase().includes(m)),d=p?.name||a.agentKeyOrName,v=p?.key||a.agentKeyOrName,b=((n=p?.config)==null?void 0:n.model)||null,h=((r=p?.config)==null?void 0:r.provider)||((i=xt(b||"",e))==null?void 0:i.id)||"nexusmind_openai",g=a.vipPolicy||Xt(),w=Zt(d,g),S=Ya(a.errorText,a.httpStatus),f=a.errorText?va(a.errorText,S):"unknown",N=Fn(f,a.errorText||"Failover acionado manualmente",S);if(String(h).toLowerCase()==="nexusmind_router"||String(b||"").toLowerCase().startsWith("tier/")){const k={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:v,agentName:d,isVip:w,fromModel:b,toModel:b,toGroup:"nexusmind_router",reason:a.errorText||"Roteador local ativo",httpStatus:S,errorKind:f,errorCause:N,trigger:a.trigger,applied:!1,wokeAgent:!1,note:`${d} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${b}); failover tratado in-flight.`};return await Ls(t,k),k}b&&a.errorText&&Ps(b,h,a.errorText,a.httpStatus,d);let _=Es({agentName:d,currentModel:b,rankingSnapshot:a.rankingSnapshot,vipPolicy:g,qualityBench:a.qualityBench,disabledModels:a.disabledModels,groups:e});_=await rc(t,d,w,_,a.rankingSnapshot);let x=!1,y=!1,C=_.reason;if(_.ok&&_.model&&p&&typeof u?.save=="function")try{const k={...p.config&&typeof p.config=="object"?p.config:{},model:_.model,provider:_.group||"nexusmind_openai"};if(await u.save(p.key,{config:k}),x=!0,a.wakeAfter&&typeof u?.wake=="function")try{await u.wake(p.key),y=!0}catch{}if(a.notify&&typeof((l=t?.notifications)==null?void 0:l.send)=="function")try{t.notifications.send({title:w?`Failover VIP \xB7 ${d}`:`Failover Autom\xE1tico \xB7 ${d}`,body:`${b||"anterior"} \u2192 ${_.model} (${f})`})}catch{}}catch(k){C=`Falha ao salvar agente: ${k?.message||k}`}else p||(C=`Agente '${a.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const T={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:v,agentName:d,isVip:w,fromModel:b,toModel:_.model,toGroup:_.group,reason:a.errorText||"Failover acionado manualmente",httpStatus:S,errorKind:f,errorCause:N,trigger:a.trigger,applied:x,wokeAgent:y,note:C};await Ls(t,T);try{const k=globalThis;typeof k?.dispatchEvent=="function"&&typeof k?.CustomEvent=="function"&&k.dispatchEvent(new k.CustomEvent("nexusmind.failover.completed",{detail:T}))}catch{}return T}function Ds(t){var e,a,o,n,r;const i=[],l=(a=(e=t?.relay)==null?void 0:e.snapshot)==null?void 0:a.call(e),u=(o=l?.session)==null?void 0:o.agentActivity;if(!u||typeof u!="object")return i;const s=((r=(n=t?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...s.running||[],...s.agents||[]],m=new Map;for(const d of c)d!=null&&d.pubkey&&m.set(String(d.pubkey).toLowerCase(),d),d!=null&&d.key&&m.set(String(d.key).toLowerCase(),d);const p=u instanceof Map?Array.from(u.entries()):Object.entries(u);for(const[d,v]of p){const b=Array.isArray(v)?v:v&&typeof v=="object"?[v]:[];for(const h of b){const g=String(h?.error||h?.statusText||h?.message||"");if(!(h?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(g))||!g)continue;const w=va(g);if(w==="ok"||w==="unknown")continue;const S=String(h?.agentPubkey||h?.pubkey||d||"").toLowerCase(),f=m.get(S),N=f?.key||d,_=f?.name||h?.agentName||d,x=String(h?.turnId||h?.id||h?.updatedAt||""),y=`${N}:${w}:${x||g.slice(0,48)}`;i.push({agentKey:N,agentName:_,errorText:g.slice(0,220),errorKind:w,signature:y})}}return i}function Os(t={}){const e=String(t.monitorHealth||"").trim().toLowerCase(),a=t.routerHealth,o=t.profileStatus,n=t.dashboardStatus,r=Number(t.modelsCount||0);return e==="critical"||e==="down"||e==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:a&&a.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||t.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:e==="warning"||e==="degraded"||a&&typeof a.openCircuits=="number"&&a.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||t.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:e==="healthy"||e==="ok"||a?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function Us(t,e){const a=t.createElement;return a("span",{className:"nm-health-pill","data-health":e.state,"data-tone":e.tone,title:e.title||e.label},a("i",{className:"nm-led","data-tone":e.tone,"aria-hidden":"true"}),a("span",null,e.label))}function qs(t,e){var a,o;const n=t.createElement,r=(a=e.hostUI)==null?void 0:a.PanelHeader,i=(o=e.hostUI)==null?void 0:o.Tabs,l=e.tabVariant??"segmented",u=typeof i=="function"&&e.tabsStyle!=="v3",s=e.tabs.map(v=>({value:v.id,label:v.count!==void 0&&v.count!==null&&v.count!==""?`${v.label} (${v.count})`:v.label,disabled:v.disabled})),c=u?n(i,{value:e.activeTab,items:s,label:e.navLabel??e.title,onValueChange:e.onTabChange,variant:l}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":e.navLabel??e.title,"data-variant":l},e.tabs.map(v=>{const b=e.activeTab===v.id,h=v.count!==void 0&&v.count!==null&&v.count!=="";return n("button",{key:v.id,type:"button",role:"tab","aria-selected":b?"true":"false",className:"nm-tab","data-active":b?"true":"false",disabled:!!v.disabled,onClick:()=>e.onTabChange(v.id)},v.label,h?n("span",{className:"nm-tab-count nm-num"},String(v.count)):null)})),m=n("span",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("span",{className:"nm-shell-title"},e.title),e.statusBadge??null),p=typeof r=="function"?n(r,{title:m,actions:e.actions,variant:e.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("h1",{className:"nm-shell-title"},e.title),e.statusBadge??null),e.actions?n("div",{className:"nm-shell-actions"},e.actions):null),d=u?n("div",{className:"nm-shell-nav-wrap"},c):c;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":u?"true":"false"},p,d,e.banner??null,n("div",{className:"nm-shell-body"},e.children))}const ic="https://nexusmind.digital",tn=`${ic}/redeem`,Rs="overview";function Bs(t){const e=Number.isFinite(t)?t:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(e).replace(/\u00a0/g," ")}function js(t={}){const e=Number(t.activeModelsCount||0),a=Number(t.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:e>0?e:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:a>0?a:void 0},...t.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function Ws(t,e){const a=t.createElement;return a("div",{className:"nm-status-border","data-status":e.status,"data-pulse":e.pulse?"true":"false",role:e.ariaLabel?"region":void 0,"aria-label":e.ariaLabel,style:e.padding?{padding:e.padding}:void 0},e.children)}function Pa(t,e){const a=t.createElement,o=e.kind??"custom",n=e.tone??"neutral";return a("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:e.title??`${e.label}: ${e.value}`},a("span",{className:"nm-metric-chip-label"},e.label),a("span",{className:"nm-metric-chip-val"},e.value))}function cr(t="accent"){switch(t){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function Gs(t,e){const a=t.createElement,o=Math.max(40,e.width??112),n=Math.max(16,e.height??28),r=2,i=(e.values||[]).filter(g=>typeof g=="number"&&Number.isFinite(g)),l=cr(e.tone);if(i.length===0)return a("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Sem dados"},a("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const u=Math.min(...i),s=Math.max(...i)-u||1,c=o-r*2,m=n-r*2,p=i.map((g,w)=>{const S=i.length===1?o/2:r+w/(i.length-1)*c,f=r+(1-(g-u)/s)*m;return[Number(S.toFixed(2)),Number(f.toFixed(2))]}),d=p.map(([g,w],S)=>`${S===0?"M":"L"}${g} ${w}`).join(" "),v=p[p.length-1],b=p[0],h=p.length>1?`${d} L${v[0]} ${n-r} L${b[0]} ${n-r} Z`:"";return a("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Tend\xEAncia"},h&&a("path",{d:h,fill:l,fillOpacity:.14}),p.length>1&&a("path",{d,fill:"none",stroke:l,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),a("circle",{cx:v[0],cy:v[1],r:2.3,fill:l}))}let sc=0;function Ks(t,e){const a=t.createElement,o=Math.max(120,e.width??360),n=Math.max(64,e.height??110),r=6,i=8,l=(e.points||[]).filter(_=>_&&typeof _.value=="number"&&Number.isFinite(_.value)),u=cr(e.tone),s=e.formatValue??(_=>String(_));if(l.length===0)return a("div",{className:"nm-area-chart","data-empty":"true"},a("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=l.map(_=>_.value),m=Math.min(...c),p=Math.max(...c),d=p-m||1,v=o-r*2,b=n-i*2,h=l.map((_,x)=>{const y=l.length===1?o/2:r+x/(l.length-1)*v,C=i+(1-(_.value-m)/d)*b;return[Number(y.toFixed(2)),Number(C.toFixed(2)),_]}),g=h.map(([_,x],y)=>`${y===0?"M":"L"}${_} ${x}`).join(" "),w=h[0],S=h[h.length-1],f=h.length>1?`${g} L${S[0]} ${n-i} L${w[0]} ${n-i} Z`:"",N=`nm-area-grad-${++sc}`;return a("div",{className:"nm-area-chart"},a("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":e.ariaLabel??"Gr\xE1fico de \xE1rea"},a("defs",null,a("linearGradient",{id:N,x1:"0",y1:"0",x2:"0",y2:"1"},a("stop",{offset:"0%",style:{stopColor:u,stopOpacity:.24}}),a("stop",{offset:"100%",style:{stopColor:u,stopOpacity:0}}))),[0,.5,1].map((_,x)=>a("line",{key:x,x1:r,y1:Number((i+_*b).toFixed(2)),x2:o-r,y2:Number((i+_*b).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),f&&a("path",{d:f,fill:`url(#${N})`}),h.length>1&&a("path",{d:g,fill:"none",stroke:u,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),h.map(([_,x,y],C)=>a("circle",{key:`${y.label}-${C}`,cx:_,cy:x,r:C===h.length-1?3.5:2,fill:C===h.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":u,stroke:C===h.length-1?u:void 0,style:C===h.length-1?{strokeWidth:2}:void 0}))),a("div",{className:"nm-area-chart-axis"},a("span",null,l[0].label),a("span",null,`m\xEDn ${s(m)} \xB7 m\xE1x ${s(p)}`),a("span",null,l[l.length-1].label)))}function an(t,e){const a=t.createElement,o=e.items||[];if(o.length===0)return a("div",{className:"nm-bar-list","data-empty":"true"},a("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(e.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return a("div",{className:"nm-bar-list",role:"list","aria-label":e.ariaLabel??"Lista de barras"},o.map((r,i)=>{const l=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),u=cr(r.tone);return a("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},a("div",{className:"nm-bar-list-head"},a("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,a("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),a("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},a("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?a("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),a("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},a("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),a("rect",{x:0,y:0,width:Number(l.toFixed(2)),height:6,rx:3,fill:u})))}))}let pr=0;function La(t){pr+=1;const e=String(t||"").replace(/[^a-zA-Z0-9_-]/g,"");return e?`nm-trend-grad-${e}-${pr}`:`nm-trend-grad-${pr}`}function lc(t){return t==="ok"?"var(--nm-ok)":t==="warn"?"var(--nm-warn)":t==="danger"?"var(--nm-danger)":t==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function mr(t){const e=t.createElement;return function(a){var o,n;const r=typeof t.useId=="function"?t.useId():"",i=typeof t.useMemo=="function"?t.useMemo(()=>La(r),[]):La(r),[l,u]=t.useState(null),s=(a.points||[]).filter(ie=>ie&&typeof ie.value=="number"&&Number.isFinite(ie.value));if(s.length===0)return e("div",{className:"ov-chart-empty",...a.wrapperAttr||{}},a.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,a.width??680),m=Math.max(80,a.height??160),p=6,d=6,v=18,b=18,h=c-p-d,g=m-v-b,w=a.accentColor||lc(a.tone),S=a.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",f=a.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",N=a.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",_=a.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",x=a.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",y=s.map(ie=>ie.value),C=typeof a.avgValue=="number"&&Number.isFinite(a.avgValue)&&a.avgValue>0?a.avgValue:null,T=Math.max(...y,C??0,.01),k=s.map((ie,D)=>{const ee=s.length===1?p+h/2:p+D/(s.length-1)*h,J=v+g-ie.value/T*g;return{x:ee,y:J,pt:ie}}),P=k[k.length-1],q=!!(P!=null&&P.pt.isPartialToday&&k.length>=2),I=q?k.slice(0,-1):k,E=q?k[k.length-2]:null,L=q?P:null,M=I.map((ie,D)=>`${D===0?"M":"L"}${ie.x.toFixed(1)},${ie.y.toFixed(1)}`).join(" "),W=I.length>0?I:k,F=(v+g).toFixed(1),K=W.length>=2?`${W.map((ie,D)=>`${D===0?"M":"L"}${ie.x.toFixed(1)},${ie.y.toFixed(1)}`).join(" ")} L${W[W.length-1].x.toFixed(1)},${F} L${W[0].x.toFixed(1)},${F} Z`:"",Q=C!==null?v+g-C/T*g:null,B=l!==null&&k[l]?k[l]:null,Z=((o=s[0])==null?void 0:o.label)||"",ne=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",j=P!=null&&P.pt.isPartialToday?"hoje, parcial":P?.pt.label||"",ce=s.length>1?h/(s.length-1):h;return e("div",{className:"ov-chart-wrap",style:{position:"relative",width:"100%",minWidth:0},onMouseLeave:()=>u(null),...a.wrapperAttr||{}},B&&e("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:x,border:`1px solid ${_}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},e("div",{style:{fontWeight:600}},B.pt.tooltipTitle||(B.pt.isPartialToday?`${B.pt.label} (hoje, parcial)`:B.pt.label)),B.pt.tooltipValue&&e("div",null,B.pt.tooltipValue),B.pt.tooltipSub&&e("div",{style:{color:N,fontSize:"11px"}},B.pt.tooltipSub)),e("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${m}`,role:"img","aria-label":a.ariaLabel||"Gr\xE1fico de tend\xEAncia"},e("defs",null,e("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:w,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:w,stopOpacity:0}}))),e("line",{x1:p,y1:v+g,x2:c-d,y2:v+g,stroke:f,style:{strokeWidth:1}}),K&&e("path",{d:K,fill:`url(#${i})`}),Q!==null&&e("g",{"data-avg-line":"true"},e("line",{x1:p,y1:Q.toFixed(1),x2:c-d,y2:Q.toFixed(1),stroke:N,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),a.avgLabel&&e("text",{x:(c-d-6).toFixed(1),y:Math.max(12,Q-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:N}},a.avgLabel)),M&&e("path",{d:M,fill:"none",stroke:w,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),E&&L&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:E.x.toFixed(1),y1:E.y.toFixed(1),x2:L.x.toFixed(1),y2:L.y.toFixed(1),stroke:w,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:L.x.toFixed(1),cy:L.y.toFixed(1),r:"4",fill:S,stroke:w,style:{strokeWidth:2}})),!q&&P&&e("circle",{cx:P.x.toFixed(1),cy:P.y.toFixed(1),r:"4",fill:S,stroke:w,style:{strokeWidth:2}}),B&&e("g",null,e("line",{x1:B.x.toFixed(1),y1:v,x2:B.x.toFixed(1),y2:v+g,stroke:_,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:B.x.toFixed(1),cy:B.y.toFixed(1),r:"4.5",fill:w,stroke:S,style:{strokeWidth:2}})),k.map((ie,D)=>e("rect",{key:ie.pt.id||`${ie.pt.label}-${D}`,x:Math.max(0,ie.x-ce/2).toFixed(1),y:0,width:Math.max(10,ce).toFixed(1),height:m,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>u(D),onFocus:()=>u(D),tabIndex:0,"aria-label":ie.pt.tooltipValue?`${ie.pt.tooltipTitle||ie.pt.label}: ${ie.pt.tooltipValue}`:ie.pt.label}))),e("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:N,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},e("span",null,Z),ne?e("span",null,ne):null,e("span",{style:P!=null&&P.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},j)))}}function Vs(t){if(t.accentColor)return t.accentColor;switch(t.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function dc(t){return t==="ok"?"var(--nm-ok)":t==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function Hs(t){const e=t.createElement;return function(a){var o,n;const r=typeof t.useId=="function"?t.useId():"",i=(a.series||[]).filter(Boolean),l=(a.points||[]).filter(Boolean),u=typeof t.useMemo=="function"?t.useMemo(()=>{const M={};for(const W of i)M[W.id]=La(`${r}-${W.id}`);return M},[i.map(M=>M.id).join("|")]):(()=>{const M={};for(const W of i)M[W.id]=La(`${r}-${W.id}`);return M})(),[s,c]=t.useState(null),m=a.activeIndex!==void 0?a.activeIndex:s,p=M=>{a.onActiveIndexChange&&a.onActiveIndexChange(M),a.activeIndex===void 0&&c(M)};if(i.length===0||l.length===0)return e("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...a.wrapperAttr||{}},a.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const d=Math.max(160,a.width??680),v=Math.max(56,a.rowHeight??74),b=6,h=6,g=10,w=10,S=d-b-h,f=v-g-w,N="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",_="var(--ov-border, var(--nm-border, var(--border-primary)))",x="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",y="var(--ov-fg, var(--nm-fg, var(--text-primary)))",C="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",T="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",k=m!==null&&m>=0&&m<l.length?l[m]:null,P=((o=l[0])==null?void 0:o.label)||"",q=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",I=l[l.length-1],E=I!=null&&I.isPartialToday?"hoje, parcial":I?.label||"",L=l.length>1?S/(l.length-1):S;return e("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":m!==null?String(m):"",role:"group","aria-label":a.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>p(null),...a.wrapperAttr||{}},k&&e("div",{className:"nm-trend-sync-readout","data-sync-readout":"true",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"8px 12px",borderRadius:"10px",background:T,border:`1px solid ${C}`,fontSize:"12px",fontVariantNumeric:"tabular-nums"}},e("span",{style:{fontWeight:600,color:y}},k.tooltipTitle||(k.isPartialToday?`${k.label} (hoje, parcial)`:k.label)),e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(M=>{var W,F;const K=Number(((W=k.values)==null?void 0:W[M.id])??0),Q=((F=k.formattedValues)==null?void 0:F[M.id])??M.formatValue(Number.isFinite(K)?K:0),B=Vs(M);return e("span",{key:M.id,"data-sync-metric":M.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:y}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:B,display:"inline-block",flexShrink:0}}),e("span",{style:{color:x}},M.label),e("strong",{style:{fontWeight:600}},Q))}))),i.map((M,W)=>{const F=Vs(M),K=u[M.id]||La(M.id),Q=l.map(fe=>{var z;const V=Number(((z=fe.values)==null?void 0:z[M.id])??0);return Number.isFinite(V)?Math.max(0,V):0}),B=Math.max(...Q,.01),Z=l.map((fe,z)=>{const V=l.length===1?b+S/2:b+z/(l.length-1)*S,re=g+f-Q[z]/B*f;return{x:V,y:re,value:Q[z],pt:fe}}),ne=Z[Z.length-1],j=!!(ne!=null&&ne.pt.isPartialToday&&Z.length>=2),ce=j?Z.slice(0,-1):Z,ie=j?Z[Z.length-2]:null,D=j?ne:null,ee=ce.map((fe,z)=>`${z===0?"M":"L"}${fe.x.toFixed(1)},${fe.y.toFixed(1)}`).join(" "),J=ce.length>0?ce:Z,R=(g+f).toFixed(1),se=J.length>=2?`${J.map((fe,z)=>`${z===0?"M":"L"}${fe.x.toFixed(1)},${fe.y.toFixed(1)}`).join(" ")} L${J[J.length-1].x.toFixed(1)},${R} L${J[0].x.toFixed(1)},${R} Z`:"",te=m!==null&&Z[m]?Z[m]:null;return e("div",{key:M.id,className:"nm-trend-multiple-row","data-multiple-series":M.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:W>0?"8px":"0px",borderTop:W>0?`1px solid ${_}`:"none",minWidth:0}},e("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:F,display:"inline-block"}}),e("span",{style:{fontSize:"12.5px",fontWeight:600,color:y}},M.label)),e("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},e("span",{"data-multiple-total":M.id,style:{fontSize:"14px",fontWeight:600,color:y}},M.totalLabel),M.deltaLabel&&e("span",{"data-multiple-delta":M.id,style:{fontSize:"11.5px",fontWeight:500,color:dc(M.deltaTone)}},M.deltaLabel))),e("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${d} ${v}`,role:"img","aria-label":`${M.label}: ${M.totalLabel}`},e("defs",null,e("linearGradient",{id:K,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:F,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:F,stopOpacity:0}}))),e("line",{x1:b,y1:g+f,x2:d-h,y2:g+f,stroke:_,style:{strokeWidth:1}}),se&&e("path",{d:se,fill:`url(#${K})`}),ee&&e("path",{d:ee,fill:"none",stroke:F,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),ie&&D&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:ie.x.toFixed(1),y1:ie.y.toFixed(1),x2:D.x.toFixed(1),y2:D.y.toFixed(1),stroke:F,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:D.x.toFixed(1),cy:D.y.toFixed(1),r:"3.5",fill:N,stroke:F,style:{strokeWidth:2}})),!j&&ne&&e("circle",{cx:ne.x.toFixed(1),cy:ne.y.toFixed(1),r:"3.5",fill:N,stroke:F,style:{strokeWidth:2}}),te&&e("g",{"data-sync-cursor":"true"},e("line",{x1:te.x.toFixed(1),y1:g,x2:te.x.toFixed(1),y2:g+f,stroke:C,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:te.x.toFixed(1),cy:te.y.toFixed(1),r:"4",fill:F,stroke:N,style:{strokeWidth:2}})),Z.map((fe,z)=>{var V;return e("rect",{key:`${M.id}-${fe.pt.id}-${z}`,"data-multiple-hit-index":String(z),x:Math.max(0,fe.x-L/2).toFixed(1),y:0,width:Math.max(10,L).toFixed(1),height:v,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>p(z),onFocus:()=>p(z),tabIndex:W===0?0:-1,"aria-label":`${M.label} em ${fe.pt.tooltipTitle||fe.pt.label}: ${((V=fe.pt.formattedValues)==null?void 0:V[M.id])??M.formatValue(fe.value)}`})})))}),e("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:x,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},e("span",null,P),q?e("span",null,q):null,e("span",{style:I!=null&&I.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},E)))}}function on(t,e){const a=t.createElement,o=e.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return a("div",{className:o,"data-status":e.status},a("div",{className:"nm-kpi-head"},a("span",{className:"nm-kpi-label"},e.label),e.delta&&a("span",{className:"nm-kpi-delta","data-tone":e.deltaTone??"neutral"},e.delta)),a("div",{className:"nm-kpi-val-row"},a("div",{className:"nm-kpi-val"},e.value),e.sparkline?Gs(t,e.sparkline):null),e.subtitle?a("div",{className:"nm-kpi-sub"},e.subtitle):null,e.dataAge?Un(t,{...e.dataAge,hostUI:e.hostUI}):null)}function Nt(t,e){var a;const o=t.createElement,n=(a=e.hostUI)==null?void 0:a.EmptyState;if(typeof n=="function")return o(n,{icon:e.icon,title:e.title,description:e.description,action:e.action,level:e.level??3});const r=e.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},e.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},e.icon):null,o(r,{className:"nm-empty-title"},e.title),e.description?o("p",{className:"nm-empty-desc"},e.description):null,e.action?o("div",null,e.action):null)}function oa(t,e={}){const a=t.createElement,o=Math.max(1,Math.floor(e.count??1)),n=e.width??"100%",r=e.height??14,i=e.radius??8,l=u=>a("span",{key:u,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?a("span",{className:"nm-skeleton",role:"status","aria-label":e.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):a("div",{role:"status","aria-label":e.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${e.gap??8}px`,width:"100%"}},Array.from({length:o},(u,s)=>l(s)))}const uc="nexusmind_dev_showcase";function Qs(t){var e,a,o,n;const r=t??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((e=r.location)==null?void 0:e.search)||""),l=String(((a=r.location)==null?void 0:a.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(l))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,uc))==="1")return!0}catch{}return!1}const cc=Object.freeze([180,210,195,160,172,154,148]),pc=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),mc=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function Js(t){const e=t.createElement;return function(a){const[o,n]=t.useState("live"),[r,i]=t.useState("ok"),[l,u]=t.useState(!1),s=a.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,m=s-c,p=Su(a.hostUI??null);return e("div",{className:"nm-shell-body","data-dev-showcase":"true"},e("div",{className:"nm-showcase-banner",role:"note"},e("div",null,e("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),e("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(d=>e("button",{key:d,type:"button",className:"nm-btn","data-variant":o===d?"primary":void 0,onClick:()=>n(d)},`DataAge: ${d}`)),e("button",{type:"button",className:"nm-btn","data-variant":l?"soft":void 0,onClick:()=>u(d=>!d)},l?"Mostrar conte\xFAdo":"Simular Skeleton"))),l?e("div",{className:"nm-kpi-grid"},[0,1,2].map(d=>e("div",{key:d,className:"ui-card-pad"},oa(t,{count:3,height:14,gap:10})))):e("div",{className:"nm-kpi-grid"},on(t,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:cc,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"ok",hostUI:a.hostUI}),on(t,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"degraded",hostUI:a.hostUI}),on(t,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:m,state:o,nowMs:s},status:"failover",hostUI:a.hostUI})),e("div",{className:"nm-showcase-grid"},Ws(t,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:e("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},e("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),e("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(d=>e("button",{key:d,type:"button",className:"nm-seg-btn","data-active":r===d?"true":"false",onClick:()=>i(d)},d)))),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},Pa(t,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),Pa(t,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),Pa(t,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),Pa(t,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),Un(t,{source:"vitrine-exemplo",updatedAt:m,state:o,nowMs:s,hostUI:a.hostUI}))}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),Ks(t,{points:pc,tone:"accent",formatValue:d=>`${d} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),an(t,{items:mc,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),e("div",{className:"nm-showcase-grid"},Nt(t,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:e("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:a.hostUI}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),e("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${qn.packageVersion} \xB7 ctx.ui em runtime: ${p.length>0?p.join(", "):"ausente (usando fallback nativo)"}`),e("div",{className:"nm-kpi-sub"},`Design System no pacote (${qn.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const Xs=150,gr=25,Zs=Object.freeze([25,50,100]);function Ys(t,e,a){const o=Number.isFinite(t)?Math.max(0,Math.floor(t)):0,n=Number.isFinite(a)&&a>0?Math.floor(a):gr,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(e)?Math.floor(e):1,l=Math.min(r,Math.max(1,i)),u=o===0?0:(l-1)*n,s=o===0?0:Math.min(o,u+n),c=o===0?0:u+1,m=s,p=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${m} de ${o}`;return{page:l,pageSize:n,totalItems:o,totalPages:r,startIndex:u,endIndex:s,startDisplay:c,endDisplay:m,summaryText:p}}function el(t,e){if(e<=7){const r=[];for(let i=1;i<=e;i++)r.push(i);return r}const a=[1],o=Math.max(2,t-1),n=Math.min(e-1,t+1);o>2&&a.push("ellipsis");for(let r=o;r<=n;r++)a.push(r);return n<e-1&&a.push("ellipsis"),a.push(e),a}function tl(t,e,a,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...e};const r=n.getItem(t);if(!r)return{...e};const i=JSON.parse(r);return!i||typeof i!="object"?{...e}:a(i,e)}catch{return{...e}}}function al(t,e,a){try{const o=a??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(t,JSON.stringify(e))}catch{}}const ol=`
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
`;function nl(t,e){const a=t.createElement,o=new Set(e.selectedProviders||[]),n=e.itemNoun||"modelos",r=`${e.matchedCount} de ${e.totalCount} ${n}`,i=Array.isArray(e.facets)&&e.facets.length>0,l=Array.isArray(e.providerChips)&&e.providerChips.length>0,u=Array.isArray(e.groupTabs)&&e.groupTabs.length>0;return a("div",{className:"nm-filterbar","data-filterbar":e.dataFilterBarId||"true"},a("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},a("input",{type:"search",className:"nm-filterbar-search",placeholder:e.searchPlaceholder||"Buscar modelo ou ID","aria-label":e.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:e.searchValue,onChange:s=>{var c;return e.onSearchChange(String(((c=s?.target)==null?void 0:c.value)??""))}}),(i||u)&&e.onToggleFiltersOpen&&a("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":e.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:e.onToggleFiltersOpen},a("span",null,"Filtros"),typeof e.activeFacetCount=="number"&&e.activeFacetCount>0?a("span",{className:"nm-filterbar-badge","data-active-facets":String(e.activeFacetCount)},String(e.activeFacetCount)):null,a("span",{"aria-hidden":"true"},e.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(e.sortOptions)&&e.sortOptions.length>0&&e.onSortChange&&a("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},a("span",{className:"nm-filterbar-select-label"},"Ordenar"),a("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:e.sortValue||e.sortOptions[0].value,onChange:s=>{var c,m;return(m=e.onSortChange)==null?void 0:m.call(e,String(((c=s?.target)==null?void 0:c.value)??""))}},e.sortOptions.map(s=>a("option",{key:s.value,value:s.value,disabled:!!s.disabled},s.label)))),a("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),e.hasActiveFilters&&a("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:e.onClearFilters},"Limpar filtros"),e.trailingActions||null),l&&a("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},a("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),e.providerChips.map(s=>{const c=o.has(s.value);return a("button",{key:s.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var m;s.disabled||(m=e.onToggleProvider)==null||m.call(e,s.value)}},s.brand?et(t,{brand:s.brand,hostIcons:e.hostIcons,size:14}):null,a("span",null,s.label),a("span",{className:"nm-filterbar-chip-count"},String(s.count)))})),(u||i)&&a("div",{className:"nm-filterbar-facets",hidden:!e.filtersOpen,"data-filter-facets-panel":e.filtersOpen?"open":"closed"},u&&a("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},a("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),a("div",{className:"nm-models-seg-scroll"},a("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},e.groupTabs.map(s=>{const c=e.selectedGroup===s.value;return a("button",{key:s.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var m;s.disabled||(m=e.onSelectGroup)==null||m.call(e,s.value)}},s.brand?et(t,{brand:s.brand,hostIcons:e.hostIcons,size:15}):null,a("span",null,s.label),a("span",{className:"nm-models-seg-count"},String(s.count)))})))),i&&e.filtersOpen&&a("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},e.facets.map(s=>{const c=s.value!==s.defaultValue;return a("label",{key:s.id,className:"nm-filterbar-select-wrap","data-filter-facet":s.id,"data-active":c?"true":"false"},a("span",{className:"nm-filterbar-select-label"},s.label),a("select",{className:"nm-filterbar-select","aria-label":s.ariaLabel||s.label,"data-filter-select":s.id,value:s.value,onChange:m=>{var p;return s.onChange(String(((p=m?.target)==null?void 0:p.value)??""))}},s.options.map(m=>a("option",{key:m.value,value:m.value,disabled:!!m.disabled},typeof m.count=="number"?`${m.label} (${m.count})`:m.label))))}))))}function rl(t,e){const a=t.createElement,{pagination:o}=e;if(o.totalItems===0)return null;const n=el(o.page,o.totalPages),r=e.pageSizeOptions||Zs;return a("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},a("span",{"data-pagination-summary":"true"},o.summaryText),a("div",{className:"nm-pagination-controls"},a("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},a("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),a("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var l;const u=Number((l=i?.target)==null?void 0:l.value);(u===25||u===50||u===100)&&e.onPageSizeChange(u)}},r.map(i=>a("option",{key:String(i),value:String(i)},String(i))))),a("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>e.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,l)=>i==="ellipsis"?a("span",{key:`el-${l}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):a("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>e.onPageChange(i)},String(i))),a("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>e.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const gc=`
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
`;function fc(t){const e=Date.parse(t)-Date.now();if(!Number.isFinite(e)||e<=0)return"expirando";const a=Math.ceil(e/6e4);return a>=60?`${Math.floor(a/60)}h ${a%60}m`:`${a}m`}function il(t){try{return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return t}}function fr(t){const e=String(t||"").trim();if(!e)return!1;const a=e.toLowerCase();return a!=="padr\xE3o"&&a!=="padrao"&&a!=="default"&&a!=="none"&&a!=="null"}function na(t){return String(t||"").trim().toLowerCase()}function nn(t){const e=new Set,a=[];for(const o of t){if(!fr(o))continue;const n=o.trim(),r=n.toLowerCase();e.has(r)||(e.add(r),a.push(n))}return a}function sl(t,e){const a=t.react,o=a.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:l,autopilotCfg:u,onUpdateAutopilotCfg:s,quarantines:c,onRefreshQuarantines:m,qualityBench:p,onUpdateQualityBench:d,failoverLog:v,onRefreshFailoverLog:b,rankingSnapshot:h,onNotify:g,hostUI:w}){const[S,f]=a.useState(!1),[N,_]=a.useState(null),[x,y]=a.useState(""),[C,T]=a.useState(null),[k,P]=a.useState("all"),[q,I]=a.useState(null),[E,L]=a.useState(null),[M,W]=a.useState(()=>(i.vipFallbackChain||[]).join(", ")),[F,K]=a.useState(()=>(i.vipFallbackChain||[]).join(", ")),[Q,B]=a.useState(null),Z=a.useCallback(async()=>{const $=await Mi(t);if(!$)return;L($);const me=$["tier/vip-iris"].map(ve=>ve.model),pe=$["tier/diretoria"].map(ve=>ve.model);me.length>0&&W(me.join(", ")),pe.length>0&&K(pe.join(", "))},[]);a.useEffect(()=>{Z()},[Z]);const ne=a.useMemo(()=>{var $,me;try{const pe=((me=($=t?.agents)==null?void 0:$.snapshot)==null?void 0:me.call($))||{},ve=new Set,Le=[];for(const le of[pe.running,pe.agents])if(Array.isArray(le))for(const be of le)!(be!=null&&be.key)||ve.has(be.key)||(ve.add(be.key),Le.push(be));return Le.sort((le,be)=>String(le.name||le.key).localeCompare(String(be.name||be.key)))}catch{return[]}},[v.length,q]),j=ne.filter($=>Zt($.name||$.key,i)),ce=ne.filter($=>!Zt($.name||$.key,i)),ie=a.useMemo(()=>{var $,me;const pe=new Map;for(const ve of n||[]){const Le=String(ve?.id||"").trim(),le=ve?.primaryGroup||(Array.isArray(ve?.groups)?ve.groups[0]:void 0);Le&&le&&e[le]&&pe.set(Le.toLowerCase(),le)}for(const ve of ne){const Le=String((($=ve?.config)==null?void 0:$.model)||"").trim(),le=String(((me=ve?.config)==null?void 0:me.provider)||"").trim();fr(Le)&&le&&e[le]&&!pe.has(Le.toLowerCase())&&pe.set(Le.toLowerCase(),le)}return pe},[n,ne]),D=$=>{if(Do($))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:$,defaultCtx:131072,defaultOut:8192};const me=ie.get($.toLowerCase());return me&&e[me]?e[me]:($.includes("/")||$.toLowerCase().includes(":free"))&&e.nexusmind_openai?e.nexusmind_openai:xt($,e)},ee=a.useMemo(()=>nn(j.map($=>{var me;return String(((me=$?.config)==null?void 0:me.model)||"")})),[j]),J=a.useMemo(()=>nn(ne.map($=>{var me;return String(((me=$?.config)==null?void 0:me.model)||"")})),[ne]),R=a.useMemo(()=>{const $=(E?.["tier/vip-iris"]||[]).map(ve=>ve.model),me=(E?.["tier/diretoria"]||[]).map(ve=>ve.model),pe=[...$,...me];return nn([...ee,...pe.length>0?pe:i.vipFallbackChain||[],...i.vipModels||[]])},[ee,E,i.vipModels,i.vipFallbackChain]),se=a.useMemo(()=>new Set(R.map(na)),[R]),te=a.useMemo(()=>new Set(J.map(na)),[J]),fe=$=>{if(!fr($))return null;const me=p[$.trim()];if(me)return me;const pe=$.trim().toLowerCase(),ve=String($.split("/").pop()||$).trim().toLowerCase();for(const[Le,le]of Object.entries(p||{})){const be=Le.toLowerCase();if(be===pe||be===ve||String(Le.split("/").pop()||Le).toLowerCase()===ve)return le}return null},z=Object.values(c||{}),V=Object.values(p||{}).sort(($,me)=>$.online!==me.online?$.online?-1:1:$.toolCallOk!==me.toolCallOk?$.toolCallOk?-1:1:me.qualityScore-$.qualityScore),re=V.filter($=>$.online&&$.toolCallOk).length,Pe=V.filter($=>!$.online||!$.toolCallOk).length,Te=V.filter($=>se.has(na($.model))).length,Ge=V.filter($=>te.has(na($.model))).length,je=a.useMemo(()=>V.filter($=>k==="vip"?se.has(na($.model)):k==="in_use"?te.has(na($.model)):k==="ok"?$.online&&$.toolCallOk:k==="issues"?!$.online||!$.toolCallOk:!0),[V,k,se,te]),Re=async $=>{f(!0),_($);try{let me=[],pe="";if($==="vip_all")me=R,pe="VIPs (agentes VIP + marcados + cadeia)";else if($==="in_use")me=J,pe="modelos em uso nos agentes";else{const Ee=(h?.models||[]).filter(H=>H.accessMode==="auto"&&!H.isDisabled).slice(0,8).map(H=>H.model);me=Ee.length>0?Ee:Object.values(e).filter(H=>H.id!=="nexusmind_anthropic").map(H=>H.defaultModel),pe="Pool Auto (Top 8)"}if(me.length===0){g({type:"info",text:`Nenhum modelo encontrado para testar em ${pe}.`});return}const ve=me.map(Ee=>({model:Ee,group:D(Ee)}));P($==="vip_all"?"vip":$==="in_use"?"in_use":"all"),y(`Testando 0/${ve.length} (${pe})...`);const Le=await eo(t,ve,(Ee,H,O)=>{y(`${Ee}/${H} \u2014 ${O.model} (${O.online?O.toolCallOk?`TC OK (${O.qualityScore})`:`Sem TC (${O.qualityScore})`:O.errorKind})`)});d(Le),await Pn(t,Le);const le=me.map(Ee=>Le[Ee]).filter(Boolean),be=le.filter(Ee=>Ee.online&&Ee.toolCallOk).length,Je=le.filter(Ee=>!Ee.online||!Ee.toolCallOk).length;g({type:Je>0?"info":"success",text:`Bench ${pe}: ${be}/${le.length} OK em Tool-Calling${Je>0?`, ${Je} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{f(!1),_(null),y("")}},Ve=async $=>{T($);try{const me=D($),pe=await En(t,$,me),ve={...p||{},[$]:pe};await Ln(t,ve),await Pn(t,ve),d(ve),g({type:pe.online&&pe.toolCallOk?"success":"error",text:pe.online&&pe.toolCallOk?`${$}: OK (Tool-Calling, ${pe.latencyMs} ms, ${pe.qualityScore}/100).`:`${$}: ${pe.errorMsg||pe.errorKind} (${pe.qualityScore}/100).`})}finally{T(null)}},tt=async()=>{await Ln(t,{}),d({}),g({type:"info",text:"Hist\xF3rico do benchmark limpo."})},dt=async $=>{I($.key);try{const me=await po(t,e,{agentKeyOrName:$.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:h,vipPolicy:i,qualityBench:p,disabledModels:r,wakeAfter:u.wakeOnFailover,notify:u.notifyOnFailover});m(),b(),g({type:me.applied?"success":"error",text:me.applied?`${me.agentName}: ${me.fromModel||"anterior"} \u2192 ${me.toModel}`:me.note||`N\xE3o foi poss\xEDvel trocar ${me.agentName}.`})}finally{I(null)}},Oe=async($,me)=>{const pe=Ni(me,ve=>D(ve).id);if(pe.length===0){g({type:"error",text:`Informe ao menos 1 modelo para ${$}.`});return}B($);try{const ve=await Ai(t,$,pe);if(!ve.ok){g({type:"error",text:ve.message});return}const Le={"tier/vip-iris":$==="tier/vip-iris"?pe:E?.["tier/vip-iris"]||[],"tier/diretoria":$==="tier/diretoria"?pe:E?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...E?.manualTierGroups||[],ve.groupKey])),updatedAt:new Date().toISOString()};L(Le);const le=nn([...Le["tier/vip-iris"].map(be=>be.model),...Le["tier/diretoria"].map(be=>be.model)]);le.length>0&&l({...i,vipFallbackChain:le}),g({type:"success",text:ve.message})}finally{B(null)}},lt=()=>{const $=Tn(i,n);l($),g({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},gc),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":u.enabled?"ok":"warn"},u.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},u.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${u.pollIntervalSec}s, ${v.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${j.length} VIP / ${ce.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${R.length} modelos VIP (${ee.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:z.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${z.length} isolado${z.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},z.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},V.length>0?`${re}/${V.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},x||(Pe>0?`${Pe} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:u.enabled,onChange:$=>s({...u,enabled:!!$.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:u.wakeOnFailover,onChange:$=>s({...u,wakeOnFailover:!!$.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:$=>l({...i,autoProtectAnthropic:!!$.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:lt},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:S||R.length===0,onClick:()=>Re("vip_all"),title:`Testa todos os ${R.length} modelos VIP`},S&&N==="vip_all"?"Testando VIPs...":`Testar VIPs (${R.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:S||J.length===0,onClick:()=>Re("in_use"),title:`Testa todos os ${J.length} modelos distintos configurados nos agentes do Buzz agora`},S&&N==="in_use"?"Testando em uso...":`Testar em Uso (${J.length})`),o("button",{type:"button",className:"nm-btn",disabled:S,onClick:()=>Re("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},S&&N==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),z.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${z.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{ur(),m(),g({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),z.map($=>o("div",{key:$.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},et(a,{model:$.model,size:14,hostUI:w}),o("span",{style:{fontSize:"12px",fontWeight:600},title:$.model},Qe($.model)),o("span",{className:"nm-pill","data-tone":"danger"},$.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${fc($.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${$.reason}${$.lastAgent?` (${$.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{ur($.model),m()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},E?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:M,onChange:$=>W($.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:Q==="tier/vip-iris",onClick:()=>Oe("tier/vip-iris",M)},Q==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:F,onChange:$=>K($.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:Q==="tier/diretoria",onClick:()=>Oe("tier/diretoria",F)},Q==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),R.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${R.length})": `),o("span",{className:"nm-mono"},R.join(", "))),ne.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},ne.map($=>{var me;const pe=Zt($.name||$.key,i),ve=String(((me=$.config)==null?void 0:me.model)||"padr\xE3o"),Le=Qe(ve),le=fe(ve),be=le?le.online?le.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,Je=le?le.online?le.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${le.latencyMs??"?"} ms, ${le.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${le.qualityScore}/100)`:`Falha no Bench: ${le.errorMsg||le.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:$.key,className:"nm-surface",title:Je,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:le&&(!le.online||!le.toolCallOk)?"var(--nm-danger)":pe?"var(--nm-warn-border)":"var(--nm-border)"}},be&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:be,flexShrink:0}}),o("span",{style:{fontWeight:600}},$.name||$.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Le),o("button",{type:"button",className:"nm-pill","data-tone":pe?"warn":"info",onClick:()=>l(Fo(i,$.name||$.key)),title:pe?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},pe?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:q===$.key,onClick:()=>dt($),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},q===$.key?"...":"Trocar"))}))),V.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${je.length}/${V.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${V.length})`},{id:"vip",label:`VIPs (${Te})`},{id:"in_use",label:`Em uso (${Ge})`},{id:"ok",label:`TC OK (${re})`},{id:"issues",label:`Com problema (${Pe})`}].map($=>o("button",{key:$.id,type:"button",className:"nm-seg-btn","data-active":k===$.id?"true":"false",onClick:()=>P($.id),style:{fontSize:"10.5px",padding:"3px 7px"}},$.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:tt,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,je.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):je.slice(0,30).map($=>{const me=se.has(na($.model)),pe=te.has(na($.model)),ve=C===$.model;return o("tr",{key:$.model},o("td",{title:$.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},et(a,{model:$.model,groupId:$.group,size:14,hostUI:w}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},Qe($.model)))),o("td",null,me?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):pe?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:$.qualityScore>=75?"var(--nm-ok)":$.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${$.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":$.toolCallOk?"ok":"danger"},$.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},$.latencyMs!==null?`${$.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:$.online?"var(--nm-muted)":"var(--nm-danger)"},title:$.errorMsg||"Saud\xE1vel"},$.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:ve||S,onClick:()=>Ve($.model),style:{padding:"3px 7px",fontSize:"10px"}},ve?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},je.slice(0,30).map($=>{const me=C===$.model;return o("div",{key:`bcard-${$.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},et(a,{model:$.model,groupId:$.group,size:14,hostUI:w}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:$.model},Qe($.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${$.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${$.toolCallOk?"TC OK":"Sem TC"} / ${$.latencyMs!==null?`${$.latencyMs}ms`:"\u2014"} / ${$.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:me||S,onClick:()=>Ve($.model),style:{padding:"2px 7px",fontSize:"10px"}},me?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${v.length})`),v.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(a.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map($=>o("th",{key:$},$)))),o("tbody",null,v.slice(0,15).map($=>{const me=lr($),pe=`${$.fromModel?Qe($.fromModel):"\u2014"} \u2192 ${$.toModel?Qe($.toModel):"bloqueado"}`;return o("tr",{key:$.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},il($.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},$.agentName),$.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${$.fromModel||"\u2014"} \u2192 ${$.toModel||"bloqueado"}`},pe),o("td",{title:me.detail},o("span",{className:"nm-pill","data-tone":me.badge==="manual"?"info":"danger"},me.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},$.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":$.applied?"ok":"warn"},$.applied?$.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},v.slice(0,15).map($=>{const me=lr($);return o("div",{key:`fcard-${$.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},$.agentName),o("span",{className:"nm-pill","data-tone":$.applied?"ok":"warn",style:{fontSize:"10px"}},$.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${$.fromModel?Qe($.fromModel):"\u2014"} \u2192 ${$.toModel?Qe($.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${il($.timestamp)} / ${me.badge} / ${$.trigger}`))})))))}}const vc=`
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
`,hc=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}],ll=[{id:"nexusmind_openai",shortLabel:"OpenAI",label:"OpenAI / Nvidia / Mistral (nexusmind_openai)"},{id:"nexusmind_anthropic",shortLabel:"Anthropic",label:"Anthropic Claude (nexusmind_anthropic)"},{id:"nexusmind_antigravity",shortLabel:"Antigravity",label:"Antigravity / Gemini (nexusmind_antigravity)"},{id:"nexusmind_grok",shortLabel:"Grok",label:"xAI Grok (nexusmind_grok)"}];function vr(t){const e=ll.find(a=>a.id===t);return e?e.shortLabel:String(t||"OpenAI").replace(/^nexusmind_/,"")}function yc(t){if(!t||t<0)return"\u2014";if(t<60)return`${Math.round(t)}s`;if(t<3600)return`${Math.floor(t/60)}m ${Math.round(t%60)}s`;const e=Math.floor(t/3600),a=Math.floor(t%3600/60);return`${e}h ${a}m`}function hr(t){if(!t)return"\u2014";try{return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return t.slice(11,19)||"\u2014"}}function dl(t){const e=t.react,a=e.createElement;return function(o){const[n,r]=e.useState(null),[i,l]=e.useState(null),[u,s]=e.useState(null),[c,m]=e.useState({}),[p,d]=e.useState(null),[v,b]=e.useState(null),[h,g]=e.useState("nexusmind_anthropic"),[w,S]=e.useState(""),[f,N]=e.useState(""),[_,x]=e.useState("0"),[y,C]=e.useState(null),T=e.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const D=localStorage.getItem("nexusmind_cached_models");return D?JSON.parse(D):[]}catch{return[]}},[o.models]),k=e.useMemo(()=>{const D=T.filter(J=>(Array.isArray(J?.groups)?J.groups:J!=null&&J.primaryGroup?[J.primaryGroup]:[]).includes(h)).map(J=>String(J?.id||"").trim()).filter(Boolean),ee=Array.from(new Set(D)).sort((J,R)=>J.localeCompare(R));return ee.length>0?ee:h==="nexusmind_anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:h==="nexusmind_antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:h==="nexusmind_grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[T,h]);e.useEffect(()=>{k.includes(w)||S(k[0]||"")},[k,w]);const P=e.useCallback(async()=>{const[D,ee]=await Promise.all([Io(t),Ja(t)]);r(D),l(ee)},[]);e.useEffect(()=>{P();const D=setInterval(()=>{P()},8e3);return()=>clearInterval(D)},[P]);const q=async(D,ee)=>{var J;s(D);try{const R=await ee();(J=o.onNotify)==null||J.call(o,{type:R.ok?"success":"error",text:R.message}),await P()}finally{s(null)}},I=async D=>{var ee;d(D);try{const J=await yi(t,D);m(R=>({...R,[D]:J})),(ee=o.onNotify)==null||ee.call(o,{type:J.ok?"success":"error",text:J.ok?`${D} \u2192 ${J.actualModel||"OK"} (${J.provider||"router"}, hop ${J.hop}, ${J.latencyMs}ms)`:`${D} falhou: ${J.error||`HTTP ${J.status}`}`}),await P()}finally{d(null)}},E=async(D,ee)=>{var J;C(D);try{const R=await bi(t,D,ee);(J=o.onNotify)==null||J.call(o,{type:R.ok?"success":"error",text:R.message}),await P()}finally{C(null)}},L=async(D,ee,J,R)=>{const se=J+R;if(se<0||se>=ee.length)return;const te=ee.map(z=>({model:z.model,provider:z.provider})),[fe]=te.splice(J,1);te.splice(se,0,fe),await E(D,te)},M=async(D,ee,J)=>{var R;if(ee.length<=1){(R=o.onNotify)==null||R.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const se=ee.filter((te,fe)=>fe!==J).map(te=>({model:te.model,provider:te.provider}));await E(D,se)},W=async(D,ee)=>{var J;const R=f.trim()||w.trim();if(!R){(J=o.onNotify)==null||J.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const se=ee.filter(fe=>!(fe.model.toLowerCase()===R.toLowerCase()&&fe.provider.toLowerCase()===h.toLowerCase())).map(fe=>({model:fe.model,provider:fe.provider})),te={model:R,provider:h};if(_==="last")se.push(te);else{const fe=Math.max(0,Math.min(se.length,Number(_)||0));se.splice(fe,0,te)}N(""),await E(D,se)},F=async D=>{var ee;C(D);try{const J=await Xd(t,D);(ee=o.onNotify)==null||ee.call(o,{type:J.ok?"success":"error",text:J.message}),await P()}finally{C(null)}},K=!!(n!=null&&n.online),Q=n?.open_circuits||{},B=n?.open_provider_circuits||{},Z=new Set(n?.manualTierGroups||[]),ne=Object.keys(Q).length+Object.keys(B).length,j=Object.entries(i?.absorbed_errors||{}),ce=j.reduce((D,[,ee])=>D+Number(ee||0),0),ie=(i?.recent_events||[]).slice(0,15);return a("div",{className:"nm-lr-root"},a("style",{"data-local-router-style":"true"},vc),a("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},a("span",{className:"nm-pill","data-tone":K?"ok":"err",style:{fontSize:"11px",fontWeight:600}},K?"Online":"Offline"),a("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},Wd),K&&a("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${n?.version||"2.0"}, PID ${n?.pid||"\u2014"}, uptime ${yc(n?.uptime_sec)}`)),a("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},a("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:u!==null,onClick:()=>q("start",()=>Kd(t))},u==="start"?"Iniciando...":K?"Reiniciar":"Iniciar Roteador"),K&&a("button",{type:"button",className:"nm-btn",disabled:u!==null,onClick:()=>q("stop",()=>Vd(t))},u==="stop"?"Parando...":"Parar"),a("button",{type:"button",className:"nm-btn",disabled:u!==null||!K,onClick:()=>q("reset",()=>vi(t))},u==="reset"?"Limpando...":"Resetar Circuitos"),a("button",{type:"button",className:"nm-btn",disabled:u!==null,onClick:()=>q("register",()=>hi(t))},u==="register"?"Registrando...":"Registrar Goose e Pi"),a("button",{type:"button",className:"nm-btn",disabled:u!==null,onClick:()=>q("discover",()=>Hd(t,{maxModels:80}))},u==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),a("button",{type:"button",className:"nm-btn",disabled:u!==null,onClick:()=>q("launchagent",()=>Qd(t))},u==="launchagent"?"Instalando...":"Auto-Start macOS"),a("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void P()},"Atualizar"))),a("div",{className:"nm-kpi-grid"},a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Taxa de sucesso"),a("div",{className:"nm-kpi-val nm-num"},`${(i?.success_rate_pct??100).toFixed(1)}%`),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${i?.ok_count??0}/${i?.window_size??0} HTTP 200, ${i?.failed_count??0} falhas`)),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),a("div",{className:"nm-kpi-val nm-num"},String(i?.hops_recovered??0)),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${ce} erro(s) upstream absorvidos`)),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),a("div",{className:"nm-kpi-val nm-num"},i!=null&&i.p50_latency_ms?`${(i.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Circuitos abertos"),a("div",{className:"nm-kpi-val nm-num"},String(ne)),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(Q).length} modelo(s), ${Object.keys(B).length} provedor(es)`))),ne>0&&a("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},a("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),a("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(B).map(([D,ee])=>a("span",{key:`prov-${D}`,className:"nm-pill nm-num","data-tone":"err",title:ee.reason},`Provedor ${D} (${Math.round(ee.remaining_sec)}s)`)),...Object.entries(Q).map(([D,ee])=>a("span",{key:`mod-${D}`,className:"nm-pill nm-num","data-tone":"warn",title:ee.reason},`${Qe(D)} (${Math.round(ee.remaining_sec)}s)`)))),n?.discovery_report&&a("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(n.discovery_report.apis||[]).map(D=>a("span",{key:D.provider,className:"nm-pill nm-num","data-tone":(D.approvedCount||0)>0?"ok":D.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},et(e,{platform:D.platform,groupId:D.provider,size:12,hostUI:o.hostUI}),`${D.platform}: ${D.approvedCount??0} aprov. / ${D.rawCount} cat.`))),a("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${n.discovery_report.autoApprovedCount??0} auto, ${n.discovery_report.vipApprovedCount??0} VIP (${hr(n.discovery_report.updatedAt)})`)),a("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),a("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},hc.map(D=>{var ee;const J=((ee=n?.tierFallbackGroups)==null?void 0:ee[D.groupKey])||[],R=c[D.alias],se=p===D.alias,te=v===D.groupKey,fe=Z.has(D.groupKey),z=y===D.groupKey;return a("div",{key:D.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${te?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},D.alias),a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},D.label),D.badge&&a("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},D.badge),fe&&a("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),a("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},J.length===0?a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):J.slice(0,8).map((V,re)=>{const Pe=!!Q[V.model.toLowerCase()],Te=!!B[V.provider.toLowerCase()],Ge=Pe||Te?"warn":re===0?"ok":void 0,je=Qe(V.model);return a("span",{key:`${D.alias}-${V.provider}-${V.model}-${re}`,className:"nm-pill nm-lr-pill-model","data-tone":Ge,style:{fontSize:"10.5px",padding:te?"2px 6px":void 0},title:`${V.model} (${V.provider})${Pe?" \u2014 circuito modelo aberto":Te?" \u2014 circuito provedor aberto":""}`},et(e,{model:V.model,groupId:V.provider,size:12,hostUI:o.hostUI}),a("span",{className:"nm-lr-pill-text"},`#${re+1} ${je}`),a("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${vr(V.provider)})`),te&&a("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},a("button",{type:"button",disabled:z||re===0,onClick:()=>void L(D.groupKey,J,re,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:re===0?"default":"pointer",opacity:re===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),a("button",{type:"button",disabled:z||re===J.length-1,onClick:()=>void L(D.groupKey,J,re,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:re===J.length-1?"default":"pointer",opacity:re===J.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),a("button",{type:"button",disabled:z,onClick:()=>void M(D.groupKey,J,re),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),a("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},R&&a("span",{className:"nm-pill nm-num","data-tone":R.ok?"ok":"err",style:{fontSize:"10.5px"}},R.ok?`${Qe(R.actualModel||"OK")} (hop ${R.hop}, ${R.latencyMs}ms)`:`HTTP ${R.status||"erro"}`),fe&&a("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:z,onClick:()=>void F(D.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),a("button",{type:"button",className:"nm-btn","data-variant":te?"primary":void 0,onClick:()=>b(te?null:D.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},te?"Concluir":"Editar"),a("button",{type:"button",className:"nm-btn",disabled:!K||se,onClick:()=>void I(D.alias),style:{fontSize:"11px",padding:"4px 10px"}},se?"Testando...":"Testar"))),te&&a("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},a("select",{className:"nm-select",value:h,onChange:V=>g(String(V.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},ll.map(V=>a("option",{key:V.id,value:V.id},V.label))),a("select",{className:"nm-select",value:w,onChange:V=>S(String(V.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},k.map(V=>a("option",{key:V,value:V},V))),a("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:f,onChange:V=>N(String(V.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),a("select",{className:"nm-select",value:_,onChange:V=>x(String(V.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,J.length)},(V,re)=>({v:String(re+1),label:`#${re+2}`})),{v:"last",label:"\xDAltimo"}].map(V=>a("option",{key:V.v,value:V.v},V.label))),a("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:z,onClick:()=>void W(D.groupKey,J),style:{fontSize:"11px",padding:"5px 12px"}},z?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),a("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),j.length>0&&a("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${j.slice(0,3).map(([D,ee])=>`${D} (${ee}\xD7)`).join(", ")}`)),ie.length===0?a("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):a(e.Fragment,null,a("div",{className:"nm-lr-table-wrap"},a("table",{className:"nm-lr-table"},a("colgroup",null,a("col",{style:{width:"11%"}}),a("col",{style:{width:"17%"}}),a("col",{style:{width:"30%"}}),a("col",{style:{width:"14%"}}),a("col",{style:{width:"10%"}}),a("col",{style:{width:"8%"}}),a("col",{style:{width:"10%"}})),a("thead",null,a("tr",null,a("th",null,"Hora"),a("th",null,"Tier"),a("th",null,"Modelo real"),a("th",null,"Provedor"),a("th",null,"Hop"),a("th",null,"Estado"),a("th",{className:"nm-lr-num"},"Lat\xEAncia"))),a("tbody",null,ie.map((D,ee)=>a("tr",{key:`${D.ts}-${ee}`},a("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},hr(D.ts)),a("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:D.requested_model},D.requested_model),a("td",{title:D.actual_model||"\u2014"},a("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},D.actual_model&&et(e,{model:D.actual_model,groupId:D.provider||void 0,size:13,hostUI:o.hostUI}),a("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},D.actual_model?Qe(D.actual_model):"\u2014"))),a("td",{style:{color:"var(--nm-muted)"}},vr(D.provider)),a("td",null,a("span",{className:"nm-pill nm-num","data-tone":D.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},D.sticky_attempt&&D.sticky_attempt>0?`sticky #${D.sticky_attempt}`:`hop ${D.hop}`)),a("td",null,a("span",{className:"nm-pill nm-num","data-tone":D.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(D.status))),a("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${D.latency_ms}ms`)))))),a("div",{className:"nm-lr-cards"},ie.map((D,ee)=>a("div",{key:`card-${D.ts}-${ee}`,className:"nm-lr-card"},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},D.actual_model&&et(e,{model:D.actual_model,groupId:D.provider||void 0,size:14,hostUI:o.hostUI}),a("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:D.actual_model||D.requested_model},D.actual_model?Qe(D.actual_model):D.requested_model)),a("span",{className:"nm-pill nm-num","data-tone":D.status===200?"ok":"err",style:{fontSize:"10px"}},String(D.status))),a("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},a("span",{className:"nm-mono"},D.requested_model),a("span",{className:"nm-num"},`${vr(D.provider)} / hop ${D.hop} / ${D.latency_ms}ms / ${hr(D.ts)}`))))))))}}const ul="https://nexusmind.digital/api/v1",cl="nexusmind_channel_monitor_v2_cache:",pl=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Ea(t,e){const a=new URLSearchParams;if(t!=null&&t.range&&a.set("range",t.range),t!=null&&t.platforms&&t.platforms.length>0){const n=t.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&a.set("platform",n.join(","))}if(t!=null&&t.models&&t.models.length>0){const n=t.models.map(r=>r.trim()).filter(Boolean);n.length>0&&a.set("model",n.join(","))}if(t!=null&&t.group_ids&&t.group_ids.length>0){const n=t.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&a.set("group_id",n.join(","))}e&&a.set("group_by",e);const o=a.toString();return o?`?${o}`:""}function bc(t){var e,a;try{const o=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,t);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function xc(t,e,a){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,t,JSON.stringify({data:e,fetched_at:a}))}catch{}}function kc(t){if(!t||!t.trim())return{ok:!1,error:"Resposta vazia do gateway"};let e;try{e=JSON.parse(t)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(e&&typeof e=="object"&&"code"in e){if(e.code!==0){const a=e.message||e.reason||`Erro API (code=${e.code})`;return{ok:!1,error:String(a)}}return{ok:!0,data:e.data}}return{ok:!0,data:e}}async function mo(t,e,a,o,n,r){var i;const l=(r!=null&&r.now?r.now():new Date).toISOString(),u=`${(r?.baseUrl||ul).replace(/\/+$/,"")}/channel-monitor-v2/${a}${o}`,s=r?.useCache!==!1,c=`${cl}${a}${o}`,m=(v,b)=>{if(s){const h=bc(c);if(h&&h.data!==null&&h.data!==void 0)return{status:"stale",data:h.data,fetched_at:h.fetched_at,http_status:b,error:v,source:"cache"}}return{status:"error",data:null,fetched_at:l,http_status:b,error:v,source:"none"}},p=String(e||"").trim();if(!p)return m("Token de autentica\xE7\xE3o ausente");const d=t?.host;if(!d||typeof d.request!="function")return m("ctx.host.request indispon\xEDvel neste runtime");try{const v=await d.request({url:u,method:"GET",headers:{Authorization:`Bearer ${p}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),b=Number(v?.status||0),h=typeof v?.body=="string"?v.body:"";if(b<200||b>=300){let S=`HTTP ${b||"ERR"}`;try{const f=h?JSON.parse(h):null,N=f?.message||((i=f?.error)==null?void 0:i.message)||f?.reason;N&&(S=`HTTP ${b}: ${String(N)}`)}catch{}return m(S,b||void 0)}const g=kc(h);if(!g.ok)return m(g.error,b);const w=g.data;return w==null||n(w)?{status:"empty",data:w??null,fetched_at:l,http_status:b,source:"channel-monitor-v2"}:(s&&xc(c,w,l),{status:"live",data:w,fetched_at:l,http_status:b,source:"channel-monitor-v2"})}catch(v){const b=v!=null&&v.message?String(v.message):String(v||"Falha de rede");return m(b)}}function wc(t){var e,a,o,n,r,i;if(!t||typeof t!="object")return!0;const l=Array.isArray(t.trend)&&t.trend.length>0,u=t.metrics,s=typeof u?.success_rate=="number"&&(u.success_rate>0||typeof u.error_rate=="number"&&u.error_rate>0),c=((e=u?.ttft)==null?void 0:e.p50_ms)!==null&&((a=u?.ttft)==null?void 0:a.p50_ms)!==void 0||((o=u?.duration)==null?void 0:o.p50_ms)!==null&&((n=u?.duration)==null?void 0:n.p50_ms)!==void 0,m=((r=t.health)==null?void 0:r.score)!==null&&((i=t.health)==null?void 0:i.score)!==void 0;return!l&&!s&&!c&&!m}async function ml(t,e,a,o){const n=Ea(a);return mo(t,e,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function gl(t,e,a,o){const n=Ea(a);return mo(t,e,"snapshot",n,wc,o)}async function yr(t,e,a,o){const n=Ea(a);return mo(t,e,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function fl(t,e,a,o="platform_model",n){const r=Ea(a,o);return mo(t,e,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function vl(t,e,a,o){const n=Ea(a);return mo(t,e,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function br(t,e,a,o="platform_model",n){if(jo(e)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,l,u,s]=await Promise.all([ml(t,e,a,n),gl(t,e,a,n),yr(t,e,a,n),fl(t,e,a,o,n),vl(t,e,a,n)]);return{dimensions:r,snapshot:i,models:l,matrix:u,errors:s}}function ra(t){if(typeof t!="number"||!Number.isFinite(t))return null;const e=t<=1&&t>=0?t*100:t;return Math.max(0,Math.min(100,e))}function xr(t){const e=ra(t);return e===null?"\u2014":`${e.toFixed(1)}%`}function kr(t){const e=ra(t);return e===null?"\u2014":`${e.toFixed(2)}%`}function Ct(t){return typeof t!="number"||!Number.isFinite(t)?"\u2014":t>=1e3?`${(t/1e3).toFixed(2)}s`:`${Math.round(t)}ms`}function rn(t,e=Date.now()){if(!t)return"\u2014";const a=Date.parse(t);if(!Number.isFinite(a))return"\u2014";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function hl(t,e){var a,o,n,r,i,l;const u=e||{},s=new Map;for(const[p,d]of Object.entries(u))d&&d.model&&(s.set(p.toLowerCase(),d),s.set(d.model.toLowerCase(),d));const c=new Set,m=[];for(const p of t||[]){if(!(p!=null&&p.model))continue;const d=u[p.model]||s.get(p.model.toLowerCase())||null;d!=null&&d.model&&c.add(d.model.toLowerCase());const v=p.metrics,b=typeof v?.success_rate=="number"&&(v.success_rate>0||typeof v.error_rate=="number"&&v.error_rate>0||v.request_count>0);m.push({key:`${p.platform||"unknown"}::${p.model}`,platform:p.platform||"\u2014",model:p.model,availabilityPct:b?ra(v.success_rate):null,errorRatePct:b?ra(v.error_rate):null,ttftP50Ms:typeof((a=v?.ttft)==null?void 0:a.p50_ms)=="number"?v.ttft.p50_ms:null,ttftP95Ms:typeof((o=v?.ttft)==null?void 0:o.p95_ms)=="number"?v.ttft.p95_ms:null,durationP50Ms:typeof((n=v?.duration)==null?void 0:n.p50_ms)=="number"?v.duration.p50_ms:null,durationP95Ms:typeof((r=v?.duration)==null?void 0:r.p95_ms)=="number"?v.duration.p95_ms:null,healthBand:((i=p.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((l=p.health)==null?void 0:l.score)=="number"?p.health.score:null,hasGatewayData:!0,bench:d})}for(const p of Object.values(u))p!=null&&p.model&&(c.has(p.model.toLowerCase())||m.push({key:`bench::${p.model}`,platform:p.group?p.group.replace(/^nexusmind_/,""):"local",model:p.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:p}));return m}function yl(t){const e=t.platform||"unknown";return t.group_name?`${e} \xB7 ${t.group_name}`:t.group_id?`${e} #${t.group_id}`:e}function bl(t){const e=new Set,a=new Set,o={};for(const n of t?.items||[]){const r=yl(n),i=n.model||"(todos)";e.add(r),a.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(e).sort((n,r)=>n.localeCompare(r)),models:Array.from(a).sort((n,r)=>n.localeCompare(r)),cells:o}}const Rt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function Da(t){const e=String(t||"").toLowerCase();return e==="healthy"||e==="ok"?"ok":e==="warning"||e==="degraded"?"warn":e==="critical"||e==="error"?"error":"neutral"}function wr(t){const e=String(t||"").toLowerCase();return e==="healthy"||e==="ok"?"Saud\xE1vel":e==="warning"||e==="degraded"?"Alerta":e==="critical"||e==="error"?"Cr\xEDtico":"Sem amostra"}function _c(t){return t==="live"?"ok":t==="stale"?"warn":t==="error"?"error":"neutral"}function Sc(t){return t==="live"?"Ao vivo":t==="stale"?"Desatualizado":t==="error"?"Erro":"Sem dados"}function go(t){return t==="ok"?Rt.ok:t==="warn"?Rt.warn:t==="error"?Rt.error:"var(--text-secondary)"}const fo={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},_a={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function Nc(t){if(!t)return{status:"empty",fetched_at:null};const e=[t.models,t.snapshot,t.matrix,t.errors],a=e.find(r=>r.status==="live");if(a)return{status:"live",fetched_at:a.fetched_at,http_status:a.http_status};const o=e.find(r=>r.status==="stale");if(o)return{status:"stale",fetched_at:o.fetched_at,error:o.error,http_status:o.http_status};const n=e.find(r=>r.status==="error");return n?{status:"error",fetched_at:n.fetched_at,error:n.error,http_status:n.http_status}:{status:"empty",fetched_at:t.models.fetched_at||t.snapshot.fetched_at}}function xl(t){const e=t.react,a=e.createElement;function o(s){const c=go(s.tone);return a("span",{title:s.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${s.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",..._a}},a("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),s.label)}function n(s){const{aggStatus:c}=s,m=_c(c.status);return a("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...fo,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),a(o,{tone:m,label:Sc(c.status),title:c.error||"Fonte: /api/v1/channel-monitor-v2"}),a("span",{"data-quality-summary-meta":"true",title:"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",..._a}},`${s.measuredCount} ${s.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${s.lastMeasuredIso?rn(s.lastMeasuredIso):"nunca"}, ${s.approvedCount} aprovados e ${s.rejectedCount} reprovados`)),a("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},a("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},pl.map(p=>{const d=s.range===p.value;return a("button",{key:p.value,type:"button","data-range":p.value,"data-active":d?"true":"false",onClick:()=>s.onChangeRange(p.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:d?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:d?"var(--affordance-selected)":"transparent",color:d?"var(--text-primary)":"var(--text-secondary)"}},p.label)})),s.platforms.length>0&&a("select",{"aria-label":"Filtrar plataforma",value:s.platform,onChange:p=>s.onChangePlatform(String(p.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},a("option",{value:"all"},"Todas plataformas"),s.platforms.map(p=>a("option",{key:p.value,value:p.value},p.label||p.value))),a("button",{type:"button","data-quality-measure-now":"true",disabled:s.measuring||s.loading,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring||s.loading?"not-allowed":"pointer",opacity:s.measuring||s.loading?.65:1,whiteSpace:"nowrap"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora"),a("button",{type:"button",disabled:s.loading||s.measuring,onClick:s.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:s.loading||s.measuring?"not-allowed":"pointer"}},s.loading?"Atualizando...":"Atualizar"))),c.error&&a("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Rt.warn:Rt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Rt.warn:Rt.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${rn(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(s){var c,m,p,d,v,b,h,g,w;const S=(c=s.snapshot)==null?void 0:c.data,f=S?.metrics,N=S?.health,_=!!f&&typeof f?.success_rate=="number"&&(f.success_rate>0||typeof f.error_rate=="number"&&f.error_rate>0||f.request_count>0),x=[{label:"Disponibilidade",value:_?xr(f?.success_rate):"\u2014",sub:_?`Erro: ${kr(f?.error_rate)}`:"Sem amostras no per\xEDodo",tone:Da(N?.error_rate)},{label:"TTFT p50 / p95",value:f?`${Ct((m=f.ttft)==null?void 0:m.p50_ms)} / ${Ct((p=f.ttft)==null?void 0:p.p95_ms)}`:"\u2014",sub:((d=f?.ttft)==null?void 0:d.avg_ms)!==null&&((v=f?.ttft)==null?void 0:v.avg_ms)!==void 0?`M\xE9dia: ${Ct(f.ttft.avg_ms)}`:"Primeiro token",tone:Da(N?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:f?`${Ct((b=f.duration)==null?void 0:b.p50_ms)} / ${Ct((h=f.duration)==null?void 0:h.p95_ms)}`:"\u2014",sub:((g=f?.duration)==null?void 0:g.avg_ms)!==null&&((w=f?.duration)==null?void 0:w.avg_ms)!==void 0?`M\xE9dia: ${Ct(f.duration.avg_ms)}`:"Resposta completa"},{label:"Sa\xFAde geral",value:typeof N?.score=="number"?`${Math.round(N.score)}/100`:wr(N?.overall),sub:S!=null&&S.coverage&&typeof S.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${S.coverage.aggregation_lag_seconds}s`:"Monitor de canais",tone:Da(N?.overall)}];return a("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},x.map(y=>a("div",{key:y.label,className:"ui-card",style:{...fo,borderLeft:y.tone&&y.tone!=="neutral"?`3px solid ${go(y.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},a("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},y.tone&&y.tone!=="neutral"?a("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:go(y.tone),flexShrink:0}}):null,y.label),a("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",..._a}},y.value),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)",..._a}},y.sub))))}function i(s){return a("div",{"data-quality-models-table":"true",className:"ui-card",style:{...fo,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${s.rows.length})`),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),s.rows.length===0?a("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},a("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),a("button",{type:"button","data-quality-empty-measure":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora")):a("div",{style:{overflowX:"auto"}},a("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",..._a}},a("thead",null,a("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>a("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),a("tbody",null,s.rows.map(c=>{const m=Da(c.healthBand),p=c.bench,d=p?p.toolCallOk&&p.online?"ok":p.online?"warn":"error":"neutral",v=p?p.toolCallOk?`OK (${p.qualityScore}/100)`:`Falha (${p.qualityScore}/100)`:"Sem bench",b=typeof p?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(p.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,h=b===null?"neutral":b>=80?"ok":b>=50?"warn":"error";return a("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},a("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),a("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),a("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},a("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},b!==null&&a("div",{style:{width:`${Math.max(4,b)}%`,height:"100%",borderRadius:"999px",backgroundColor:go(h)}})),a("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},b!==null?`${b}`:"\u2014"))),a("td",{style:{padding:"8px",whiteSpace:"nowrap"}},a("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},a("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&a(o,{tone:m,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:wr(c.healthBand)}))),a("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${Ct(c.ttftP50Ms)} / ${Ct(c.ttftP95Ms)}`),a("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},`${Ct(c.durationP50Ms)} / ${Ct(c.durationP95Ms)}`),a("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Rt.error:c.errorRatePct!==null&&c.errorRatePct>0?Rt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),a("td",{style:{padding:"8px",whiteSpace:"nowrap"}},a(o,{tone:d,label:v,title:p?`${p.errorMsg||"Tool-calling verificado"} (${rn(p.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function l(s){var c;const m=bl((c=s.matrixState)==null?void 0:c.data);return a("div",{"data-quality-matrix":"true",className:"ui-card",style:{...fo,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),a("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(p=>{const d=s.groupBy===p.id;return a("button",{key:p.id,type:"button",onClick:()=>s.onChangeGroupBy(p.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:d?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:d?"var(--affordance-selected)":"transparent",color:d?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},p.label)}))),m.channels.length===0||m.models.length===0?a("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):a("div",{style:{overflowX:"auto"}},a("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",..._a}},a("thead",null,a("tr",null,a("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),m.models.map(p=>a("th",{key:p,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},p)))),a("tbody",null,m.channels.map(p=>a("tr",{key:p},a("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},p),m.models.map(d=>{var v,b,h,g,w,S,f,N;const _=(v=m.cells[p])==null?void 0:v[d];if(!_)return a("td",{key:`${p}::${d}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const x=Da((b=_.health)==null?void 0:b.overall),y=x==="neutral"?"var(--border-primary)":go(x);return a("td",{key:`${p}::${d}`,title:`${p} / ${d} \u2014 Sa\xFAde: ${wr((h=_.health)==null?void 0:h.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${y}`,whiteSpace:"nowrap"}},a("div",{style:{fontWeight:600,color:"var(--text-primary)"}},xr((g=_.metrics)==null?void 0:g.success_rate)),a("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${Ct(((S=(w=_.metrics)==null?void 0:w.ttft)==null?void 0:S.p50_ms)??((N=(f=_.metrics)==null?void 0:f.duration)==null?void 0:N.p50_ms))}`))})))))))}function u(s){var c,m;const p=((m=(c=s.errorsState)==null?void 0:c.data)==null?void 0:m.items)||[];return a("div",{"data-quality-errors":"true",className:"ui-card",style:{...fo,display:"flex",flexDirection:"column",gap:"8px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${p.length})`),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),p.length===0?a("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):a("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},p.map(d=>a("div",{key:d.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:d.ignored?.65:1,..._a}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},d.category),d.ignored&&a(o,{tone:"neutral",label:"Ignorado no score"}),d.details&&d.details.length>0&&a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},d.details.slice(0,2).map(v=>[v.platform,v.model,v.status_code?`HTTP ${v.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),a("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},d.count>0&&a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${d.count}\xD7`),a("span",{style:{fontSize:"12px",fontWeight:600,color:d.ignored?"var(--text-secondary)":Rt.error}},kr(d.rate)))))))}return function(s){const[c,m]=e.useState("24h"),[p,d]=e.useState("all"),[v,b]=e.useState("platform_model"),[h,g]=e.useState(!1),[w,S]=e.useState(!1),[f,N]=e.useState(null),[_,x]=e.useState(()=>s.initialBundle??null),y=e.useCallback(async()=>{if(!(s.initialBundle&&!s.token&&!s.loadToken)){g(!0);try{let I=String(s.token||"").trim();!I&&typeof s.loadToken=="function"&&(I=String(await s.loadToken()||"").trim());const E={range:c,...p!=="all"?{platforms:[p]}:{}},L=await br(t,I,E,v);x(L)}finally{g(!1)}}},[c,p,v,s.token]),C=e.useCallback(async()=>{if(!w){S(!0),N("Medindo...");try{typeof s.onMeasureNow=="function"&&await s.onMeasureNow(I=>N(I)),await y()}finally{S(!1),N(null)}}},[w,s.onMeasureNow,y]);e.useEffect(()=>{s.initialBundle||y()},[y,s.initialBundle]);const T=e.useMemo(()=>{var I,E,L,M;const W=((E=(I=_?.dimensions)==null?void 0:I.data)==null?void 0:E.platforms)||[];return W.length>0?W.map(F=>({value:F.value,label:F.label||F.value})):Array.from(new Set((((M=(L=_?.models)==null?void 0:L.data)==null?void 0:M.items)||[]).map(F=>F.platform).filter(Boolean))).map(F=>({value:F,label:F}))},[_]),k=e.useMemo(()=>{var I,E;return hl((E=(I=_?.models)==null?void 0:I.data)==null?void 0:E.items,s.qualityBench)},[_,s.qualityBench]),P=e.useMemo(()=>Nc(_),[_]),q=e.useMemo(()=>{let I=0,E=0,L=0,M=P.fetched_at||null;if(M){const W=Date.parse(M);Number.isFinite(W)&&(L=W)}for(const W of k){const F=W.bench;if(F!=null&&F.testedAt){const K=Date.parse(F.testedAt);Number.isFinite(K)&&K>L&&(L=K,M=F.testedAt)}if(F)F.online&&F.toolCallOk?I+=1:E+=1;else{const K=Da(W.healthBand);K==="ok"?I+=1:K==="error"&&(E+=1)}}return{measuredCount:k.length,approvedCount:I,rejectedCount:E,lastMeasuredIso:M}},[k,P.fetched_at]);return a("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},a(n,{range:c,onChangeRange:m,platform:p,platforms:T,onChangePlatform:d,loading:h,measuring:w,measureProgress:f,onMeasureNow:()=>void C(),onRefresh:()=>void y(),aggStatus:P,measuredCount:q.measuredCount,approvedCount:q.approvedCount,rejectedCount:q.rejectedCount,lastMeasuredIso:q.lastMeasuredIso}),a(r,{snapshot:_?.snapshot??null}),a(i,{rows:k,modelsState:_?.models??null,measuring:w,measureProgress:f,onMeasureNow:()=>void C()}),a(l,{matrixState:_?.matrix??null,groupBy:v,onChangeGroupBy:b}),a(u,{errorsState:_?.errors??null}))}}const sn=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function kl(t,e){var a;const o=t.createElement,n=(a=e.hostUI)==null?void 0:a.Tabs,r=Number(e.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,l=sn.map(s=>({value:s.id,label:s.id==="autopilot"&&i>0?`${s.label} (${i})`:s.label})),u={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:u},o(n,{value:e.active,items:l,label:"Subse\xE7\xF5es de Roteamento",onValueChange:e.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:u},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},l.map(s=>{const c=e.active===s.value;return o("button",{key:s.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>e.onChange(s.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},s.label)})))}function wl(t){const e=t.react,a=e.createElement;return function(o){const[n,r]=e.useState(o.initialSubsection??"ranking"),i=sn.find(u=>u.id===n)??sn[0],l=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return a("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},kl(e,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),a("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),a("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),l)}}function Cc(){try{const t=new URL(Bo),e=t.hostname.startsWith("api.")?t.hostname:`api.${t.hostname}`;return`${t.protocol}//${e}`}catch{return"https://api.nexusmind.digital"}}const Mt=Cc(),ot=`${Mt}/v1`,vo=`${Mt}/v1beta`;function Oa(t){return`${t}_API_KEY`}const _l=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Oa("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:Mt,piApi:"anthropic-messages",piBaseUrl:Mt,apiKeyEnv:Oa("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,nativeBaseUrl:vo,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Oa("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Oa("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Oa("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),Mc=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function ia(t,e){const a=String(t||"").trim().toLowerCase();if(a==="claude")return"anthropic";if(a==="xai")return"grok";if(a==="google"||a==="google-ai"||a==="vertex-gemini")return"gemini";if(a)return a;const o=String(e||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function _r(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function ho(t,e){const a=ia(t,e),o=_l[a];if(o)return o;const n=a==="custom"?String(e||"").trim()||"Grupo":a.charAt(0).toUpperCase()+a.slice(1),r=_r(a==="custom"?e||"custom":a).toUpperCase();return{platformKey:a,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:ot,piApi:"openai-compatible",piBaseUrl:ot,apiKeyEnv:Oa(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function yo(t,e){const a=ia(t.platform,t.name),o=Mc[a];if(o&&!e.has(o))return e.add(o),o;const n=_r(t.name||a),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!e.has(r))return e.add(r),r;const i=`${r}_${t.id}`;return e.add(i),i}function Ac(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"1x":`${Number(t.toFixed(2))}x`}function Sl(t){const e=Array.isArray(t.keys)?t.keys:[],a=t.rates&&typeof t.rates=="object"?t.rates:{},o=t.localKeys&&typeof t.localKeys=="object"?t.localKeys:{},n=new Map;for(const c of Array.isArray(t.groups)?t.groups:[])c&&typeof c.id=="number"&&n.set(c.id,c);for(const c of e)c!=null&&c.group&&typeof c.group.id=="number"&&!n.has(c.group.id)&&n.set(c.group.id,c.group);const r=new Map;for(const c of e)!c||typeof c.group_id!="number"||String(c.status||"active").toLowerCase()!=="active"||r.has(c.group_id)||r.set(c.group_id,c);const i={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},l=Array.from(n.values()).sort((c,m)=>{const p=i[ia(c.platform,c.name)]??99,d=i[ia(m.platform,m.name)]??99;return p!==d?p-d:String(c.name||"").localeCompare(String(m.name||""))}),u=new Set,s=[];for(const c of l){const m=yo(c,u),p=ho(c.platform,c.name),d=r.get(c.id)||null,v=typeof o[m]=="string"?o[m].trim():"",b=(typeof d?.key=="string"?d.key.trim():"")||v,h=!!(d||v),g=String(c.status||"active").toLowerCase(),w=g==="active",S=w&&h;let f=null;w?h||(f="Sem chave ativa vinculada a este grupo"):f=`Grupo inativo na conta (${g})`;const N=a[String(c.id)],_=typeof N=="number"&&Number.isFinite(N)&&N>0?N:typeof c.rate_multiplier=="number"&&Number.isFinite(c.rate_multiplier)&&c.rate_multiplier>0?c.rate_multiplier:1,x=String(c.name||p.label).trim()||p.label,y=x.toLowerCase().startsWith("nexusmind")?x:`NexusMind ${x}`;s.push({id:m,groupId:c.id,platformKey:p.platformKey,platformLabel:p.label,groupName:x,displayName:y,description:String(c.description||"").trim()||`Grupo ${x} (${p.label}) via NexusMind Gateway`,logoKey:p.logoKey,accentToken:p.accentToken,accentSoftToken:p.accentSoftToken,accentBorderToken:p.accentBorderToken,rateMultiplier:_,subscriptionType:String(c.subscription_type||"standard"),isExclusive:!!c.is_exclusive,status:g,hasActiveKey:h,enabled:S,disabledReason:f,activeKeyId:d?.id??null,activeKeyName:d?.name??null,defaultKey:b,defaultModel:p.defaultModel,defaultCtx:p.defaultCtx,defaultOut:p.defaultOut,engine:p.engine,baseUrl:p.baseUrl,nativeBaseUrl:p.nativeBaseUrl,piApi:p.piApi,piBaseUrl:p.piBaseUrl,apiKeyEnv:p.apiKeyEnv,isGenericPlatform:p.isGeneric,isOfflineFallback:!1})}return s}function Sr(t={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(e=>{const a=ho(e.platform,e.name),o=typeof t[e.id]=="string"?t[e.id].trim():"",n=!!o;return{id:e.id,groupId:null,platformKey:a.platformKey,platformLabel:a.label,groupName:e.name,displayName:`NexusMind ${e.name}`,description:`${e.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:a.logoKey,accentToken:a.accentToken,accentSoftToken:a.accentSoftToken,accentBorderToken:a.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:o,defaultModel:a.defaultModel,defaultCtx:a.defaultCtx,defaultOut:a.defaultOut,engine:a.engine,baseUrl:a.baseUrl,nativeBaseUrl:a.nativeBaseUrl,piApi:a.piApi,piBaseUrl:a.piBaseUrl,apiKeyEnv:a.apiKeyEnv,isGenericPlatform:a.isGeneric,isOfflineFallback:!0}})}function Nr(t){const e={};for(const a of t)a!=null&&a.id&&(e[a.id]=a);return e}async function Cr(t,e){var a;const o=await e.getToken(),n=Ft(o,e.preferMcp);let r,i,l=null;if(n){const d=Pt(t,{mcpUrl:e.mcpUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now?()=>e.now().getTime():void 0}),[v,b]=await Promise.all([d.listGroups(),d.listApiKeys({page:1,page_size:100})]);r=v,i=b}else{const d=ba(t,{baseUrl:e.baseUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now}),[v,b,h]=await Promise.all([d.listAvailableGroups(),d.listApiKeys({page:1,page_size:100}),d.getUserGroupRates()]);r=v,i=b,l=h}const u=Array.isArray(r.data)?r.data:[],s=Array.isArray((a=i.data)==null?void 0:a.items)?i.data.items:[],c=l!=null&&l.data&&typeof l.data=="object"?l.data:null;if((r.status==="error"||r.status==="empty")&&u.length===0&&s.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_groups":"/groups/available",error:r.error||i.error};const m=Sl({groups:u,keys:s,rates:c,localKeys:e.localKeys}),p=r.status==="stale"||i.status==="stale";return{status:m.length===0?"empty":p?"stale":"live",data:m,fetched_at:r.fetched_at||i.fetched_at||(e.now?e.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_groups":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function Nl(t){const e={};for(const a of t)a!=null&&a.id&&(e[a.id]={id:a.id,groupName:a.groupName,platform:a.platformKey,engine:a.engine,api_key_env:a.apiKeyEnv,base_url:a.baseUrl,...a.nativeBaseUrl?{native_base_url:a.nativeBaseUrl}:{},display_name:a.displayName,description:a.description,default_ctx:a.defaultCtx,default_out:a.defaultOut,default_model:a.defaultModel,pi_api:a.piApi,pi_baseUrl:a.piBaseUrl,rate_multiplier:a.rateMultiplier,enabled:a.enabled});return e}const Mr="nm_model_catalog_snapshot_v1",Cl=5*60*1e3,Ml=10*60*1e3,ln="chave sem segredo neste computador",Al="o Pi v\xEA as mudan\xE7as depois de reiniciar o Buzz";let Ar=null;function bo(t){Ar=t}function Tr(){return Ar}const Tc=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function Ic(t){if(typeof TextEncoder<"u")return new TextEncoder().encode(t);const e=[];for(let a=0;a<t.length;a++){let o=t.charCodeAt(a);o<128?e.push(o):o<2048?e.push(192|o>>6,128|o&63):e.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(e)}function $c(t){const e=Ic(t),a=e.length*8,o=Math.ceil((e.length+9)/64)*64,n=new Uint8Array(o);n.set(e),n[e.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(a/4294967296),!1),r.setUint32(o-4,a>>>0,!1);let i=1779033703,l=3144134277,u=1013904242,s=2773480762,c=1359893119,m=2600822924,p=528734635,d=1541459225;const v=new Uint32Array(64);for(let b=0;b<o;b+=64){for(let y=0;y<16;y++)v[y]=r.getUint32(b+y*4,!1);for(let y=16;y<64;y++){const C=(v[y-15]>>>7|v[y-15]<<25)^(v[y-15]>>>18|v[y-15]<<14)^v[y-15]>>>3,T=(v[y-2]>>>17|v[y-2]<<15)^(v[y-2]>>>19|v[y-2]<<13)^v[y-2]>>>10;v[y]=v[y-16]+C+v[y-7]+T>>>0}let h=i,g=l,w=u,S=s,f=c,N=m,_=p,x=d;for(let y=0;y<64;y++){const C=(f>>>6|f<<26)^(f>>>11|f<<21)^(f>>>25|f<<7),T=f&N^~f&_,k=x+C+T+Tc[y]+v[y]>>>0,P=(h>>>2|h<<30)^(h>>>13|h<<19)^(h>>>22|h<<10),q=h&g^h&w^g&w,I=P+q>>>0;x=_,_=N,N=f,f=S+k>>>0,S=w,w=g,g=h,h=k+I>>>0}i=i+h>>>0,l=l+g>>>0,u=u+w>>>0,s=s+S>>>0,c=c+f>>>0,m=m+N>>>0,p=p+_>>>0,d=d+x>>>0}return[i,l,u,s,c,m,p,d].map(b=>b.toString(16).padStart(8,"0")).join("")}function Ir(t){if(t===null||typeof t!="object")return JSON.stringify(t);if(Array.isArray(t))return`[${t.map(a=>Ir(a)).join(",")}]`;const e=t;return`{${Object.keys(e).sort().map(a=>`${JSON.stringify(a)}:${Ir(e[a])}`).join(",")}}`}function $r(t){const e={keys:[...t.keys].sort((a,o)=>a.id-o.id).map(a=>({id:a.id,name:a.name,status:a.status,group_id:a.group_id,expires_at:a.expires_at})),groups:[...t.groups].sort((a,o)=>a.id-o.id||a.provider_id.localeCompare(o.provider_id)).map(a=>({id:a.id,provider_id:a.provider_id,name:a.name,platform:a.platform,rate_multiplier:a.rate_multiplier,has_key:a.has_key,has_local_secret:a.has_local_secret,accounts:a.accounts,models:[...a.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return $c(Ir(e))}function sa(t){if(t==null||t==="")return null;const e=Number(t);return Number.isFinite(e)?e:null}function zr(t,e=1){const a=Number(t);return Number.isFinite(a)&&a>0?a:e}function zc(t){const e=String(t||"").trim().toLowerCase();return e==="litellm"||e==="models.dev"||e==="openrouter"||e==="override"||e==="channel"||e==="none"?e:"none"}function Fc(t,e){if(!t||typeof t!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:e};const a=zc(t.source),o=sa(t.input_per_mtok),n=sa(t.output_per_mtok),r=sa(t.cache_read_per_mtok),i=sa(t.cache_write_per_mtok),l=zr(t.effective_multiplier,e);return a==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:l}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:a,effective_multiplier:l}}function Pc(t,e){const a=String(typeof t=="string"?t:t?.id||"").trim();if(!a)return null;const o=typeof t=="object"&&t!==null?t:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:a,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:Fc(o.price,e),context_window:sa(o.context_window??o.contextWindow),max_output:sa(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function Tl(t){const e=new Map,a=new Map,o=new Map;if(!t)return{byProviderId:e,byGroupId:a,byKeyId:o};if(Array.isArray(t)){for(const n of t){const r=String(n?.secret||"").trim();r&&(n.providerId&&e.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&a.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:e,byGroupId:a,byKeyId:o}}for(const[n,r]of Object.entries(t)){const i=String(r||"").trim();i&&e.set(n.trim(),i)}return{byProviderId:e,byGroupId:a,byKeyId:o}}function Il(t,e){if(e&&String(e).trim())return String(e).trim();const a=String(t||"").trim();return a?a.length<=10?`${a.slice(0,3)}\u2026`:`${a.slice(0,6)}\u2026${a.slice(-4)}`:""}function $l(t,e={}){const a=e.nowIso||new Date().toISOString(),o=Tl(e.localKeys),n=Array.isArray(t?.keys)?t.keys:[],r=Array.isArray(t?.groups)?t.groups:[],i=new Set,l=new Map,u=[...r].sort((d,v)=>Number(d?.id??0)-Number(v?.id??0));for(const d of u){const v=Number(d?.id);if(!Number.isFinite(v))continue;const b=typeof d?.provider_id=="string"&&d.provider_id.trim()?d.provider_id.trim():null;if(b&&!i.has(b))i.add(b),l.set(v,b);else{const h=yo({id:v,name:String(d?.name||""),platform:String(d?.platform||"")},i);l.set(v,h)}}const s=n.filter(d=>d&&typeof d=="object").map(d=>{const v=Number(d.id),b=typeof d.group_id=="number"&&Number.isFinite(d.group_id)?d.group_id:null,h=b!==null?l.get(b):void 0,g=!!(o.byKeyId.has(v)||b!==null&&o.byGroupId.has(b)||h&&o.byProviderId.has(h));return{id:Number.isFinite(v)?v:0,name:String(d.name||"").trim()||`Chave #${v}`,status:String(d.status||"active").trim().toLowerCase(),key_hint:Il(null,d.key_hint),group_id:b,expires_at:typeof d.expires_at=="string"?d.expires_at:null,has_local_secret:g}}),c=new Map;for(const d of s){if(d.group_id===null)continue;const v=c.get(d.group_id)||[];v.push(d),c.set(d.group_id,v)}const m=u.filter(d=>d&&typeof d=="object").map(d=>{const v=Number(d.id),b=String(d.name||"").trim()||`Grupo #${v}`,h=ia(d.platform,b),g=l.get(v)||yo({id:v,name:b,platform:h},i),w=zr(d.rate_multiplier,1),S=c.get(v)||[],f=S.some(E=>E.status==="active"),N=typeof d.has_key=="boolean"?d.has_key:f,_=!!(o.byProviderId.has(g)||o.byGroupId.has(v)||S.some(E=>E.has_local_secret)),x=N&&!_,y=x?ln:null,C=Array.isArray(d.models)?d.models:[],T=new Map;for(const E of C){const L=Pc(E,w);L&&!T.has(L.id)&&T.set(L.id,L)}const k=d.endpoints&&typeof d.endpoints=="object"?d.endpoints:{},P={openai:typeof k.openai=="string"&&k.openai.trim()?k.openai.trim():ot,anthropic:typeof k.anthropic=="string"&&k.anthropic.trim()?k.anthropic.trim():Mt,...typeof k.gemini=="string"&&k.gemini.trim()?{gemini:k.gemini.trim()}:h==="gemini"?{gemini:vo}:{}},q=d.accounts&&typeof d.accounts=="object"?d.accounts:null,I=q?{active:Math.max(0,Number(q.active)||0),rate_limited:Math.max(0,Number(q.rate_limited)||0),error:Math.max(0,Number(q.error)||0)}:null;return{id:Number.isFinite(v)?v:0,provider_id:g,name:b,platform:h,rate_multiplier:w,has_key:N,has_local_secret:_,warning:y,needs_key_paste:x,endpoints:P,accounts:I,models:Array.from(T.values()).sort((E,L)=>E.id.localeCompare(L.id)),keys:S}}),p=(typeof t?.hash=="string"&&t.hash.trim()?t.hash.trim():"")||$r({keys:s,groups:m});return{generated_at:typeof t?.generated_at=="string"&&t.generated_at.trim()?t.generated_at.trim():a,synced_at:a,hash:p,source:e.source??"mcp",keys:s,groups:m}}function Ua(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function Lc(t,e){return t.input_per_mtok!==e.input_per_mtok||t.output_per_mtok!==e.output_per_mtok||t.cache_read_per_mtok!==e.cache_read_per_mtok||t.cache_write_per_mtok!==e.cache_write_per_mtok||t.source!==e.source}function zl(t,e){if(!t){const g=e.groups.map(N=>({id:N.id,providerId:N.provider_id,name:N.name,modelCount:N.models.length})),w=e.keys.map(N=>({id:N.id,name:N.name,groupId:N.group_id})),S=e.groups.reduce((N,_)=>N+_.models.length,0),f=e.groups.reduce((N,_)=>N+_.models.filter(x=>!x.available).length,0);return{hasChanges:g.length>0||w.length>0||S>0,affectsPi:S>0||g.length>0,groupsAdded:g,groupsRemoved:[],keysAdded:w,keysRemoved:[],groupDiffs:[],totalModelsAdded:S,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:f}}const a=new Map;for(const g of t.groups)a.set(g.id,g);const o=new Map;for(const g of e.groups)o.set(g.id,g);const n=new Map;for(const g of t.keys)n.set(g.id,g);const r=new Map;for(const g of e.keys)r.set(g.id,g);const i=[],l=[],u=[],s=[],c=[];for(const g of e.keys)n.has(g.id)||u.push({id:g.id,name:g.name,groupId:g.group_id});for(const g of t.keys)r.has(g.id)||s.push({id:g.id,name:g.name,groupId:g.group_id});let m=0,p=0,d=0,v=0;for(const g of e.groups){const w=a.get(g.id);if(!w){i.push({id:g.id,providerId:g.provider_id,name:g.name,modelCount:g.models.length}),m+=g.models.length,v+=g.models.filter(T=>!T.available).length;continue}const S=new Map;for(const T of w.models)S.set(T.id,T);const f=new Map;for(const T of g.models)f.set(T.id,T);const N=[],_=[],x=[],y=[],C=[];for(const T of g.models){const k=S.get(T.id);k?(Lc(k.price,T.price)&&x.push({modelId:T.id,beforeInput:k.price.input_per_mtok,afterInput:T.price.input_per_mtok,beforeOutput:k.price.output_per_mtok,afterOutput:T.price.output_per_mtok}),k.available&&!T.available?y.push(T.id):!k.available&&T.available&&C.push(T.id)):(N.push(T.id),T.available||y.push(T.id))}for(const T of w.models)f.has(T.id)||_.push(T.id);(N.length>0||_.length>0||x.length>0||y.length>0||C.length>0)&&(c.push({groupId:g.id,providerId:g.provider_id,groupName:g.name,modelsAdded:N,modelsRemoved:_,priceChanges:x,becameUnavailable:y,becameAvailable:C}),m+=N.length,p+=_.length,d+=x.length,v+=y.length)}for(const g of t.groups)o.has(g.id)||(l.push({id:g.id,providerId:g.provider_id,name:g.name}),p+=g.models.length);const b=i.length>0||l.length>0||u.length>0||s.length>0||c.length>0,h=i.length>0||l.length>0||m>0||p>0||d>0||c.some(g=>g.becameUnavailable.length>0||g.becameAvailable.length>0);return{hasChanges:b,affectsPi:h,groupsAdded:i,groupsRemoved:l,keysAdded:u,keysRemoved:s,groupDiffs:c,totalModelsAdded:m,totalModelsRemoved:p,totalPriceChanges:d,totalUnavailable:v}}function Fl(t){if(!t.hasChanges)return null;const e=[];for(const o of t.groupsAdded)e.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of t.groupsRemoved)e.push(`-grupo ${o.name}`);for(const o of t.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&e.push(`${o.groupName}: ${n.join(", ")}`)}if(e.length===0&&(t.keysAdded.length>0&&e.push(`+${t.keysAdded.length} ${t.keysAdded.length===1?"chave":"chaves"}`),t.keysRemoved.length>0&&e.push(`-${t.keysRemoved.length} ${t.keysRemoved.length===1?"chave":"chaves"}`)),e.length===0)return null;const a=e.slice(0,3).join(" \xB7 ")+(e.length>3?` (+${e.length-3})`:"");return t.affectsPi?`${a} \u2014 ${Al}`:a}function Pl(t,e={}){const a=[];for(const o of t.groups){if(!o.models||o.models.length===0)continue;const n=ia(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||Mt:o.endpoints.openai||ot,l=o.models.filter(s=>s.available!==!1).map(s=>{const c={id:s.id,name:s.name||s.id};return typeof s.context_window=="number"&&Number.isFinite(s.context_window)&&s.context_window>0&&(c.contextWindow=s.context_window),typeof s.max_output=="number"&&Number.isFinite(s.max_output)&&s.max_output>0&&(c.maxTokens=s.max_output),typeof s.reasoning=="boolean"&&(c.reasoning=s.reasoning),Array.isArray(s.thinking_levels)&&s.thinking_levels.length>0&&(c.thinkingLevels=[...s.thinking_levels]),Array.isArray(s.input)&&s.input.length>0&&(c.input=[...s.input]),s.price.source!=="none"&&s.price.input_per_mtok!==null&&s.price.output_per_mtok!==null&&(c.cost={input:s.price.input_per_mtok,output:s.price.output_per_mtok,...s.price.cache_read_per_mtok!==null?{cacheRead:s.price.cache_read_per_mtok}:{},...s.price.cache_write_per_mtok!==null?{cacheWrite:s.price.cache_write_per_mtok}:{}}),typeof s.tier=="string"&&s.tier.trim()&&(c.tier=s.tier.trim()),c});if(l.length===0)continue;const u=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;a.push({id:o.provider_id,name:u,api:r,baseUrl:i,models:l})}return{version:1,generatedAt:t.generated_at,source:e.sourceVersion||"nexusmind-buzz-plugin",providers:a}}function Ll(t){const e={};for(const a of t.groups){if(!a.models||a.models.length===0)continue;const o=ho(a.platform,a.name),n=o.engine,r=n==="anthropic"?a.endpoints.anthropic||Mt:a.endpoints.openai||ot,i=a.models.filter(u=>u.available!==!1).map(u=>{const s={name:u.id};return typeof u.context_window=="number"&&Number.isFinite(u.context_window)&&u.context_window>0&&(s.context_limit=u.context_window),u.price.source!=="none"&&u.price.input_per_mtok!==null&&u.price.output_per_mtok!==null&&(s.input_token_cost=u.price.input_per_mtok/1e6,s.output_token_cost=u.price.output_per_mtok/1e6),s});if(i.length===0)continue;const l=a.name.toLowerCase().startsWith("nexusmind")?a.name:`NexusMind ${a.name}`;e[`custom_${a.provider_id}`]={name:`custom_${a.provider_id}`,engine:n,display_name:l,description:`Grupo ${a.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return e}function Ec(t,e={}){return async({piCatalog:a,gooseProviders:o})=>{var n;if(!((n=t?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(e.piAgentDir||"~/.pi/agent/extensions/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=e.gooseConfigDir||"~/.config/goose/custom_providers";let l=!1,u=!1;const s=[];try{await t.host.writeFile(r,`${JSON.stringify(a,null,2)}
`),l=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,m]of Object.entries(o)){const p=`${i.replace(/\/+$/,"")}/${c}.json`;await t.host.writeFile(p,`${JSON.stringify(m,null,2)}
`),s.push(p)}u=s.length>0}catch(c){return{piWritten:l,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:l,gooseWritten:u,piPath:r,goosePaths:s}}}function Dc(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Oc(t){if(!t)return null;try{const e=t.getItem(Mr);if(!e)return null;const a=JSON.parse(e);if(a&&typeof a=="object"&&typeof a.hash=="string"&&Array.isArray(a.groups))return a}catch{}return null}function Fr(t,e){if(t)try{t.setItem(Mr,JSON.stringify(e))}catch{}}async function Uc(t,e,a,o){var n,r,i,l;const[u,s]=await Promise.all([e.listApiKeys({page:1,page_size:100},{bypassCache:!0}),e.listGroups({bypassCache:!0})]),c=Array.isArray((n=u.data)==null?void 0:n.items)?u.data.items:[],m=Array.isArray(s.data)?s.data:[];if(u.status==="error"&&s.status==="error"&&c.length===0&&m.length===0)return{ok:!1,error:((r=u.error)==null?void 0:r.message)||((i=s.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const p=new Map;for(const S of m)S&&typeof S.id=="number"&&p.set(S.id,S);for(const S of c)S!=null&&S.group&&typeof S.group.id=="number"&&!p.has(S.group.id)?p.set(S.group.id,S.group):typeof S?.group_id=="number"&&!p.has(S.group_id)&&p.set(S.group_id,{id:S.group_id,name:S.name||`Grupo #${S.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const d=Tl(a),v=new Set,b=Array.from(p.values()).sort((S,f)=>S.id-f.id),h=[],g=[];for(const S of b){const f=ia(S.platform,S.name),N=yo(S,v),_=zr(S.rate_multiplier,1),x=c.filter(E=>E&&E.group_id===S.id);let y=d.byProviderId.get(N)||d.byGroupId.get(S.id)||"";const C=x.map(E=>{const L=d.byKeyId.get(E.id)||(typeof E.key=="string"&&E.key.trim()?E.key.trim():"")||y;!y&&L&&(y=L);const M={id:E.id,name:String(E.name||`Chave #${E.id}`),status:String(E.status||"active").toLowerCase(),key_hint:Il(E.key,E.key_hint),group_id:S.id,expires_at:typeof E.expires_at=="string"?E.expires_at:null,has_local_secret:!!L};return h.push(M),M}),T=C.some(E=>E.status==="active")||!!y,k=!!y,P=T&&!k,q=P?ln:null;let I=[];if(k&&(l=t?.host)!=null&&l.request)try{const E=await t.host.request({url:`${ot}/models`,method:"GET",headers:{Authorization:`Bearer ${y}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if(E.status>=200&&E.status<300&&E.body){const L=JSON.parse(E.body),M=Array.isArray(L?.data)?L.data:Array.isArray(L)?L:[],W=new Set;for(const F of M){const K=String(typeof F=="string"?F:F?.id||"").trim();!K||W.has(K)||(W.add(K),I.push({id:K,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:_},context_window:sa(F?.context_window??F?.context_length),max_output:sa(F?.max_output??F?.max_completion_tokens),input:Array.isArray(F?.input)?F.input:[],reasoning:typeof F?.reasoning=="boolean"?F.reasoning:null,available:!0}))}I.sort((F,K)=>F.id.localeCompare(K.id))}}catch{}g.push({id:S.id,provider_id:N,name:String(S.name||`Grupo #${S.id}`).trim(),platform:f,rate_multiplier:_,has_key:T,has_local_secret:k,warning:q,needs_key_paste:P,endpoints:{openai:ot,anthropic:Mt,...f==="gemini"?{gemini:vo}:{}},accounts:null,models:I,keys:C})}const w=$r({keys:h,groups:g});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:w,source:"fallback",keys:h,groups:g}}}function xo(t){const e=t!==void 0?t:Ar;return!e||!Array.isArray(e.groups)?[]:e.groups}function Pr(t,e){const a=xo(e).find(o=>{if(typeof t=="number")return o.id===t;const n=String(t||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return a?a.models:[]}function El(t,e,a){const o=String(t||"").trim();if(!o)return null;if(e!=null&&e!==""){const n=Pr(e,a).find(r=>r.id===o);return n?n.price:null}for(const n of xo(a)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function Dl(t,e={}){return(t||[]).map(a=>{var o,n,r;const i=ho(a.platform,a.name),l=a.keys.find(p=>p.status==="active")||a.keys[0]||null,u=typeof e[a.provider_id]=="string"?e[a.provider_id].trim():"",s=a.has_key,c=a.has_key?a.warning||null:"Sem chave ativa vinculada a este grupo",m=a.name.toLowerCase().startsWith("nexusmind")?a.name:`NexusMind ${a.name}`;return{id:a.provider_id,groupId:a.id,platformKey:i.platformKey,platformLabel:i.label,groupName:a.name,displayName:m,description:`Grupo ${a.name} (${i.label}) \xB7 ${a.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:a.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:a.has_key,enabled:s,disabledReason:c,activeKeyId:l?.id??null,activeKeyName:l?.name??null,defaultKey:u,defaultModel:((o=a.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=a.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=a.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:a.endpoints.openai||i.baseUrl,nativeBaseUrl:a.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?a.endpoints.anthropic||i.piBaseUrl:a.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1}})}function Ol(t,e={}){const a=e.storage!==void 0?e.storage:Dc(),o=e.staleMs??Cl,n=e.pollIntervalMs??Ml,r=e.now??(()=>Date.now()),i=e.targetWriter??Ec(t,{piAgentDir:e.piAgentDir,gooseConfigDir:e.gooseConfigDir}),l=e.mcpClient??Pt(t,{mcpUrl:e.mcpUrl,getToken:e.getToken??(()=>null),storage:a,now:r});let u=Oc(a);u&&bo(u);let s=null,c=null;const m=new Set,p=f=>{for(const N of m)try{N(f)}catch{}},d=()=>{if(!(u!=null&&u.synced_at))return!0;const f=Date.parse(u.synced_at);return Number.isFinite(f)?r()-f>=o:!0};async function v(f={}){var N,_,x;const y=!!f.force,C=f.reason??(y?"manual":"open");if(C==="open"&&!y&&u&&!d())return{status:"fresh",reason:C,source:"cache",unchanged:!0,filesWritten:!1,snapshot:u,diff:Ua(),banner:null,writeResult:null};const T=new Date(r()).toISOString(),k=e.getLocalKeys?await Promise.resolve(e.getLocalKeys()).catch(()=>({})):{},P=u,q=!y&&P!=null&&P.hash?P.hash:void 0;let I=null,E=!1;if(e.forceFallback)E=!0;else{const B=await l.getModelCatalog(q?{if_none_match:q}:{},{bypassCache:!0});if(B.status==="live"&&B.data){const Z=B.data;if(Z&&typeof Z=="object"&&Z.unchanged===!0&&P){const ne={...P,synced_at:T};u=ne,bo(ne),Fr(a,ne);const j={status:"unchanged",reason:C,source:"mcp",unchanged:!0,filesWritten:!1,snapshot:ne,diff:Ua(),banner:null,writeResult:null};return p(j),j}I=$l(Z,{localKeys:k,nowIso:T,source:"mcp"})}else if(B.status==="error"&&Wu((N=B.error)==null?void 0:N.http_status,(_=B.error)==null?void 0:_.message))E=!0;else{const Z={status:"error",reason:C,source:"none",unchanged:!0,filesWritten:!1,snapshot:P,diff:Ua(),banner:null,writeResult:null,error:((x=B.error)==null?void 0:x.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return p(Z),Z}}if(E){const B=await Uc(t,l,k,T);if(!B.ok){const Z={status:"error",reason:C,source:"none",unchanged:!0,filesWritten:!1,snapshot:P,diff:Ua(),banner:null,writeResult:null,error:B.error};return p(Z),Z}I=B.snapshot}if(!I){const B={status:"error",reason:C,source:"none",unchanged:!0,filesWritten:!1,snapshot:P,diff:Ua(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return p(B),B}if(P&&P.hash===I.hash){const B={...P,synced_at:T};u=B,bo(B),Fr(a,B);const Z={status:"unchanged",reason:C,source:I.source,unchanged:!0,filesWritten:!1,snapshot:B,diff:Ua(),banner:null,writeResult:null};return p(Z),Z}const L=zl(P,I),M=Pl(I,{sourceVersion:e.sourceVersion}),W=Ll(I),F=await i({snapshot:I,piCatalog:M,gooseProviders:W});u=I,bo(I),Fr(a,I);const K=Fl(L),Q={status:"updated",reason:C,source:I.source,unchanged:!1,filesWritten:!!(F!=null&&F.piWritten||F!=null&&F.gooseWritten),snapshot:I,diff:L,banner:K,writeResult:F,...F!=null&&F.error?{error:F.error}:{}};return p(Q),Q}function b(f={}){return s||(s=v(f).finally(()=>{s=null}),s)}function h(){return g(),b({force:!1,reason:"open"}),c=setInterval(()=>{b({force:!1,reason:"interval"})},n),()=>g()}function g(){c!==null&&(clearInterval(c),c=null)}function w(){return b({force:!0,reason:"key_change"})}function S(f){return m.add(f),()=>{m.delete(f)}}return{sync:b,startAutoRefresh:h,stopAutoRefresh:g,notifyKeyChanged:w,subscribe:S,isStale:d,getSnapshot:()=>u,groupsWithModels:()=>xo(u),modelsByGroup:f=>Pr(f,u),priceOf:(f,N)=>El(f,N,u)}}const Ul="overview_snapshot_v1";function qc(t){const e=hs(t,Ul);return e!=null&&e.data?{snapshot:e.data,fetched_at:e.fetched_at}:null}function Lr(t,e){ar(t,Ul,e,e.generatedAt,"overview:snapshot")}const Rc=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],Bc=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function Ue(t){if(typeof t=="number"&&Number.isFinite(t))return t;if(typeof t=="string"&&t.trim()!==""){const e=Number(t);if(Number.isFinite(e))return e}return null}function Sa(t){const e=Ue(t);if(e===null)return"\u2014";const a=Math.abs(e),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a);return e<0?`-US$ ${o}`:`US$ ${o}`}function Kt(t){const e=Ue(t);return e===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(e))}function dn(t){const e=Ue(t);if(e===null)return"\u2014";const a=Math.abs(e),o=e<0?"-":"";return a>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(a/1e9)}B`:a>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(a/1e6)}M`:a>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(a/1e3)}k`:Kt(e)}function un(t){const e=Ue(t);return e===null||e<0?"\u2014":e>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)} s`:`${Math.round(e)} ms`}function ko(t,e=1){const a=Ue(t);return a===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(a)}%`}function Er(t){const e=t.getUTCDate(),a=Rc[t.getUTCMonth()]??"";return`${e} de ${a}`}function jc(t){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(t||"").trim());if(!e)return String(t||"");const a=Number(e[3]),o=Number(e[2])-1,n=Bc[o]??e[2];return`${a} ${n}`}function ql(t){const e=new Date(t),a=e.getUTCFullYear(),o=String(e.getUTCMonth()+1).padStart(2,"0"),n=String(e.getUTCDate()).padStart(2,"0");return`${a}-${o}-${n}`}function Wc(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})/.exec(t);if(!a)return t;const o=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3]));return ql(o+e*864e5)}function Na(t,e){const a=e?.http_status??null,o=String(e?.message||"").trim();return ka(a,o)||o===wt?wt:a===403?`N\xE3o foi poss\xEDvel carregar ${t}: sem permiss\xE3o (HTTP 403).`:typeof a=="number"&&a>0?`N\xE3o foi poss\xEDvel carregar ${t}: HTTP ${a}.`:o?`N\xE3o foi poss\xEDvel carregar ${t}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${t}.`}function Dr(t,e){if(!Array.isArray(t)||t.length===0)return[];const a=new Map;for(const o of t){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>e)continue;const r=Math.max(0,Ue(o.actual_cost)??Ue(o.cost)??0),i=Math.max(0,Ue(o.total_tokens)??(Ue(o.input_tokens)??0)+(Ue(o.output_tokens)??0)),l=Math.max(0,Ue(o.requests)??0),u=a.get(n);u?(u.cost+=r,u.tokens+=i,u.requests+=l):a.set(n,{date:n,labelShort:jc(n),cost:r,tokens:i,requests:l,isPartialToday:n===e})}return Array.from(a.values()).sort((o,n)=>o.date.localeCompare(n.date))}function Or(t,e,a=7){const o=t.filter(p=>!p.isPartialToday&&p.date<e).sort((p,d)=>p.date.localeCompare(d.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,a)),r=n.length,i=n.reduce((p,d)=>p+d.cost,0),l=n.reduce((p,d)=>p+d.tokens,0),u=n.reduce((p,d)=>p+d.requests,0),s=i/r,c=l/r,m=u/r;return{avgDailyCost:s,avgDailyTokens:c,avgDailyRequests:m,completeDaysUsed:r,hasHistory:s>0}}function Ur(t,e,a=Date.now()){if(t===null||!Number.isFinite(t))return{days:null,avgDailyCost:e,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(e===null||!Number.isFinite(e)||e<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,t)/e,n=Math.floor(o),r=Sa(e);if(n<=0)return{days:0,avgDailyCost:e,estimatedDateLabel:Er(new Date(a)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(a+n*864e5),l=Er(i),u=n===1?"dia":"dias";return{days:n,avgDailyCost:e,estimatedDateLabel:l,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${Kt(n)} ${u} \u2014 at\xE9 ${l}.`,hasHistory:!0}}const Gc=2*60*60*1e3,Kc=24*60*60*1e3;function Ca(t,e,a=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<Gc)return{pct:null,label:"",tone:"neutral"};if(t===null||e===null||!Number.isFinite(t)||!Number.isFinite(e)||e<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/Kc),l=e*i;if(l<=0)return{pct:null,label:"",tone:"neutral"};const u=(t-l)/l*100,s=Math.round(u),c=`${s>0?"+":s<0?"\u2212":""}${Math.abs(s)}% contra o mesmo hor\xE1rio`;let m="neutral";return a?m=s<=0?"ok":"warn":m=s>=0?"ok":"warn",{pct:u,label:c,tone:m}}function qr(t){var e,a,o;const n=new Map,r=(d,v)=>{const b=String(v||d).trim()||d,h=b.toLowerCase();let g=n.get(h);return g||(g={id:d,name:b,costUsd:0,requests:0,tokens:0},n.set(h,g)),g};if(Array.isArray(t.snapshotGroups)&&t.snapshotGroups.length>0)for(const d of t.snapshotGroups){const v=String(d.group_name||(d.group_id?`Grupo #${d.group_id}`:"Sem grupo")).trim(),b=r(String(d.group_id??v),v);b.costUsd+=Math.max(0,Ue(d.actual_cost)??Ue(d.cost)??0),b.requests+=Math.max(0,Ue(d.requests)??0),b.tokens+=Math.max(0,Ue(d.total_tokens)??0)}else if(Array.isArray(t.apiKeys)&&t.apiKeys.length>0&&(e=t.apiKeysUsage)!=null&&e.stats)for(const d of t.apiKeys){const v=String(((a=d.group)==null?void 0:a.name)||(d.group_id?`Grupo #${d.group_id}`:d.name||`Chave #${d.id}`)),b=r(String(d.group_id??d.id),v),h=t.apiKeysUsage.stats[String(d.id)];h&&(b.costUsd+=Math.max(0,Ue(h.total_actual_cost)??0))}if(Array.isArray(t.catalogGroups))for(const d of t.catalogGroups){const v=String(d?.name||"").trim();v&&r(String(d.id??d.provider_id??v),v)}if(Array.isArray(t.apiKeys))for(const d of t.apiKeys)(o=d.group)!=null&&o.name&&r(String(d.group_id??d.group.id??d.group.name),d.group.name);if(Array.isArray(t.availableChannels))for(const d of t.availableChannels){const v=String(d.name||d.platform||"").trim();v&&r(String(d.id??v),v)}const i=Array.from(n.values()).sort((d,v)=>v.costUsd!==d.costUsd?v.costUsd-d.costUsd:d.name.localeCompare(v.name)),l=i.reduce((d,v)=>d+v.costUsd,0),u=i.map(d=>{const v=d.costUsd<=0&&d.requests<=0,b=l>0?d.costUsd/l*100:0;return{id:d.id,name:d.name,costUsd:d.costUsd,requests:d.requests,tokens:d.tokens,sharePct:b,unused:v,subtitle:v?"sem uso":d.requests>0?`${Kt(d.requests)} ${d.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),s=new Map;if(Array.isArray(t.snapshotModels))for(const d of t.snapshotModels){const v=String(d.model||"").trim();if(!v)continue;const b=v.toLowerCase();let h=s.get(b);h||(h={id:v,name:v,costUsd:0,requests:0,tokens:0},s.set(b,h)),h.costUsd+=Math.max(0,Ue(d.actual_cost)??Ue(d.cost)??0),h.requests+=Math.max(0,Ue(d.requests)??0),h.tokens+=Math.max(0,Ue(d.total_tokens)??0)}const c=Array.from(s.values()).sort((d,v)=>v.costUsd!==d.costUsd?v.costUsd-d.costUsd:d.name.localeCompare(v.name)),m=c.reduce((d,v)=>d+v.costUsd,0),p=c.map(d=>{const v=d.costUsd<=0&&d.requests<=0,b=m>0?d.costUsd/m*100:0;return{id:d.id,name:d.name,costUsd:d.costUsd,requests:d.requests,tokens:d.tokens,sharePct:b,unused:v,subtitle:v?"sem uso":d.requests>0?`${Kt(d.requests)} ${d.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:u,models:p,totalGroupCostUsd:l,totalModelCostUsd:m}}function Vc(t,e){const a=String(t||"").toLowerCase();return a==="critical"||a==="error"?"err":a==="warning"||a==="degraded"?"warn":a==="healthy"||a==="ok"?"ok":typeof e=="number"?e<95?"err":e<99?"warn":"ok":"ok"}function Rl(t){return t==="err"?"Cr\xEDtico":t==="warn"?"Inst\xE1vel":"Est\xE1vel"}function Hc(t,e,a,o){const n=t.toLowerCase();if(Array.isArray(e)&&e.length>0){for(const i of e){if(i.ignored)continue;const l=(i.details||[]).find(u=>u.platform&&u.platform.toLowerCase()===n);if(l){const u=l.status_code?`HTTP ${l.status_code}`:"",s=i.category||"erro upstream";return u?`${s} (${u})`:s}}const r=e.find(i=>!i.ignored);if(r&&a!==null&&a>0)return`${r.category} (${ko(ra(r.rate),1)})`}return a!==null&&a>=1?`Taxa de erro elevada (${ko(a,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${un(o)})`:null}function Bl(t){var e,a,o,n,r,i,l,u,s,c,m,p,d,v,b,h,g,w;if(!t)return[];const S=((a=(e=t.errors)==null?void 0:e.data)==null?void 0:a.items)||[],f=((n=(o=t.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],N=((i=(r=t.models)==null?void 0:r.data)==null?void 0:i.items)||[],_=new Map,x={ok:0,warn:1,err:2},y=(C,T,k,P,q,I,E,L)=>{const M=T.toLowerCase(),W=Math.max(1,P||1),F=ra(q),K=ra(I),Q=Vc(L,F);let B=_.get(M);B||(B={id:C,name:T,platform:k,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:Q},_.set(M,B)),B.weightSum+=W,F!==null&&(B.successWeighted+=F*W),K!==null&&(B.errorWeighted+=K*W),typeof E=="number"&&Number.isFinite(E)&&B.ttftValues.push(E),x[Q]>x[B.worstTone]&&(B.worstTone=Q)};if(f.length>0)for(const C of f){const T=C.group_name||C.platform||"Grupo";y(String(C.group_id??C.platform??T),T,C.platform||T,((l=C.metrics)==null?void 0:l.request_count)||0,(u=C.metrics)==null?void 0:u.success_rate,(s=C.metrics)==null?void 0:s.error_rate,(m=(c=C.metrics)==null?void 0:c.ttft)==null?void 0:m.p50_ms,(p=C.health)==null?void 0:p.overall)}else if(N.length>0)for(const C of N){const T=C.platform||"Gateway";y(T,T,T,((d=C.metrics)==null?void 0:d.request_count)||0,(v=C.metrics)==null?void 0:v.success_rate,(b=C.metrics)==null?void 0:b.error_rate,(g=(h=C.metrics)==null?void 0:h.ttft)==null?void 0:g.p50_ms,(w=C.health)==null?void 0:w.overall)}return Array.from(_.values()).map(C=>{const T=C.weightSum>0?C.successWeighted/C.weightSum:null,k=C.weightSum>0?C.errorWeighted/C.weightSum:null,P=C.ttftValues.length>0?C.ttftValues.reduce((I,E)=>I+E,0)/C.ttftValues.length:null,q=C.worstTone!=="ok"?Hc(C.platform,S,k,P):null;return{id:C.id,name:C.name,tone:C.worstTone,statusLabel:Rl(C.worstTone),availabilityPct:T,ttftP50Ms:P,errorRatePct:k,cause:q}}).sort((C,T)=>x[T.tone]!==x[C.tone]?x[T.tone]-x[C.tone]:C.name.localeCompare(T.name))}function Rr(t){if(!t||typeof t!="object")return t;const e=t.host;return!e||typeof e.request!="function"?t:{...t,host:{...e,request:a=>e.request(a)}}}function gt(t,e){const a=e instanceof Error?e.message:String(e||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:t,error:{http_status:null,message:a}}}function Br(t,e){return{status:t.status,data:t.data?e(t.data):null,fetched_at:t.fetched_at,source:t.source,route:t.route,error:t.error}}function Qc(t){return t.map(e=>{const a=e.availabilityPct,o=a===null?"ok":a<95?"err":a<99?"warn":"ok",n=a!==null?Math.max(0,Math.round((100-a)*10)/10):null;return{id:e.id,name:e.label,tone:o,statusLabel:Rl(o),availabilityPct:a,ttftP50Ms:e.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${ko(n,1)}`:null}})}async function Jc(t,e,a,o,n,r){var i,l,u,s;const c=Pt(t,{mcpUrl:e.mcpUrl,getToken:()=>r,storage:e.storage,now:()=>a,userAgent:"BuzzDesktop/3.0"}),[m,p,d,v,b,h,g]=await Promise.all([c.getProfile().catch(j=>gt("mcp:user_get_profile",j)),c.getDashboard().catch(j=>gt("mcp:user_get_dashboard",j)),c.fetchDailyUsageCurve({start_date:n,end_date:o,todayDateKey:o}).catch(j=>gt("mcp:user_get_usage_stats",j)),c.listGroups().catch(j=>gt("mcp:user_list_groups",j)),c.listApiKeys({page:1,page_size:100}).catch(j=>gt("mcp:user_list_api_keys",j)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,maxPages:e.usageMaxPages??5,pageSize:100}).catch(j=>gt("mcp:user_list_usage",j)),_s(t,{now:()=>a}).catch(j=>gt("local:router-telemetry",j))]),w=Ue((i=m.data)==null?void 0:i.balance),S=w!==null&&m.data?Br(m,j=>{var ce;return{balanceUsd:w,username:j.username??null,email:j.email??null,activeApiKeys:Ue(((ce=p.data)==null?void 0:ce.active_api_keys)??j.active_api_keys)}}):m.status==="error"?{status:"error",data:null,fetched_at:m.fetched_at,source:m.source,route:m.route,error:m.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:m.fetched_at,source:m.source,route:"mcp:user_get_profile"},f=Dr((l=d.data)==null?void 0:l.trend,o),N=Or(f,o,7),_=Ur(((u=S.data)==null?void 0:u.balanceUsd)??null,N.avgDailyCost,a),x=d.status==="error"&&f.length===0?{status:"error",data:null,fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error}:{status:f.length===0&&d.status==="live"?"empty":d.status,data:{points:f,average7d:N,runway:_},fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error},y=f.find(j=>j.isPartialToday)??null,C=p.status==="error"&&!y?{status:"error",data:null,fetched_at:p.fetched_at,source:p.source,route:p.route,error:p.error}:(()=>{const j=p.data,ce=Ue(j?.today_actual_cost)??Ue(j?.today_cost)??(y?y.cost:null),ie=Ue(j?.today_tokens)??(y?y.tokens:null),D=Ue(j?.today_requests)??(y?y.requests:null),ee=Ue(j?.average_duration_ms);return{status:p.status==="error"?"stale":p.status,data:{costUsd:ce,tokens:ie,requests:D,ttftMs:ee,costDelta:Ca(ce,N.avgDailyCost,!0,a),tokensDelta:Ca(ie,N.avgDailyTokens,!0,a),requestsDelta:Ca(D,N.avgDailyRequests,!0,a)},fetched_at:p.fetched_at??x.fetched_at,source:p.source,route:p.route,error:p.error}})(),T=xo(e.catalogSnapshot??Tr()),k={},P=[];for(const j of T)typeof j.id=="number"&&j.name&&(k[j.id]=j.name);for(const j of Array.isArray(v.data)?v.data:[])j&&typeof j.id=="number"&&j.name&&!k[j.id]&&(k[j.id]=String(j.name)),j&&(j.name||j.platform)&&P.push({name:String(j.name||j.platform),description:String(j.description||""),platforms:[]});const q=Array.isArray((s=b.data)==null?void 0:s.items)?b.data.items:[],I=h.data,E=(I?.byGroup||[]).map(j=>({group_id:j.group_id??0,group_name:j.group_id&&k[j.group_id]||j.group_name,requests:j.requests,total_tokens:j.total_tokens,cost:j.cost,actual_cost:j.actual_cost})),L=I?.byModel||[],M={...qr({snapshotGroups:E,snapshotModels:L,apiKeys:q,availableChannels:P,catalogGroups:T}),sampleNotice:I?.notice??null},W=M.groups.length>0||M.models.length>0,F=h.status==="error"&&!W?{status:"error",data:null,fetched_at:h.fetched_at,source:h.source,route:h.route,error:h.error}:{status:W?h.status==="error"?"stale":h.status:"empty",data:M,fetched_at:h.fetched_at??v.fetched_at,source:h.source!=="none"?h.source:v.source,route:"mcp:user_list_usage",error:h.error},K=Array.isArray(g.data)?g.data:[],Q=Qc(K),B={status:Q.length>0?"live":"empty",data:Q,fetched_at:g.fetched_at,source:Q.length>0?"mcp":"none",route:"local:router-telemetry"};let Z;if(h.status==="error"&&!I)Z={status:"error",data:null,fetched_at:h.fetched_at,source:h.source,route:h.route,error:h.error};else{const j=I?.byAgent??ro([]),ce=j.totals.attributed_requests>0;Z={status:ce?h.status==="stale"?"stale":"live":"empty",data:{report:j,hasAttributedAgents:ce,sampleNotice:I?.notice??null},fetched_at:h.fetched_at,source:h.source,route:"mcp:user_list_usage",error:h.error}}const ne={generatedAt:new Date(a).toISOString(),todayDateKey:o,balance:S,trend:x,today:C,money:F,health:B,agents:Z};return Lr(e.storage,ne),ne}async function jl(t,e){var a,o,n,r,i,l,u,s,c,m,p,d,v,b;const h=e.nowMs??Date.now(),g=ql(h),w=Wc(g,-29),S=String(e.token||"").trim();if(!e.client&&Ft(S,e.preferMcp))return Jc(t,e,h,g,w,S);const f=e.client??ba(t,{getToken:()=>S,baseUrl:e.baseUrl,storage:e.storage,now:()=>new Date(h),userAgent:"BuzzDesktop/3.0"}),N=Rr(t),_=e.channelMonitorFetcher??br,[x,y,C,T,k,P,q,I]=await Promise.all([f.getUserProfile().catch(z=>gt("/user/profile",z)),f.getWalletBalance().catch(z=>gt("/wallet/balance",z)),f.getDashboardStats().catch(z=>gt("/usage/dashboard/stats",z)),f.getDashboardSnapshotV2({start_date:w,end_date:g,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(z=>gt("/usage/dashboard/snapshot-v2",z)),f.listApiKeys({page:1,page_size:100}).catch(z=>gt("/keys",z)),f.listAvailableChannels().catch(z=>gt("/groups/available",z)),f.listUsage({start_date:w,end_date:g,page:1,page_size:200}).catch(z=>gt("/usage",z)),_(N,S,{range:"24h"},"platform_group_model").catch(z=>({__error:z}))]);let E=null;(T.status==="error"||!T.data||!Array.isArray(T.data.trend))&&(E=await f.getDashboardTrend({start_date:w,end_date:g,granularity:"day"}).catch(()=>null));const L=Array.isArray((a=k.data)==null?void 0:a.items)?k.data.items:[];let M=null;if((!((o=T.data)!=null&&o.groups)||T.data.groups.length===0)&&L.length>0){const z=L.map(V=>V.id).filter(V=>typeof V=="number"&&V>0).slice(0,100);if(z.length>0){const V=await f.getApiKeysUsage(z).catch(()=>null);V!=null&&V.data&&(M=V.data)}}let W;const F=Ue((n=x.data)==null?void 0:n.balance),K=Ue((r=y.data)==null?void 0:r.balance_usd);F!==null&&x.data?W=Br(x,z=>({balanceUsd:F,username:z.username??null,email:z.email??null,activeApiKeys:Ue(z.active_api_keys)})):K!==null&&y.data?W=Br(y,()=>{var z,V,re;return{balanceUsd:K,username:((z=x.data)==null?void 0:z.username)??null,email:((V=x.data)==null?void 0:V.email)??null,activeApiKeys:Ue((re=x.data)==null?void 0:re.active_api_keys)}}):x.status==="error"?W={status:"error",data:null,fetched_at:x.fetched_at,source:x.source,route:x.route,error:x.error}:y.status==="error"?W={status:"error",data:null,fetched_at:y.fetched_at,source:y.source,route:y.route,error:y.error}:W={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:x.fetched_at??y.fetched_at,source:x.source,route:"/user/profile"};const Q=(i=T.data)!=null&&i.trend&&T.data.trend.length>0?T.data.trend:((l=E?.data)==null?void 0:l.trend)??null,B=(u=T.data)!=null&&u.trend&&T.data.trend.length>0?T:E??T;Array.isArray(Q)&&Q.length>0&&tr(e.storage,Q,{},B.fetched_at||new Date(h).toISOString(),B.route);const Z=Dr(Q,g),ne=Or(Z,g,7),j=Ur(((s=W.data)==null?void 0:s.balanceUsd)??null,ne.avgDailyCost,h),ce=B.status==="error"&&Z.length===0?{status:"error",data:null,fetched_at:B.fetched_at,source:B.source,route:B.route,error:B.error}:{status:Z.length===0&&B.status==="live"?"empty":B.status,data:{points:Z,average7d:ne,runway:j},fetched_at:B.fetched_at,source:B.source,route:B.route,error:B.error},ie=Z.find(z=>z.isPartialToday)??null,D=C.status==="error"&&!ie?{status:"error",data:null,fetched_at:C.fetched_at,source:C.source,route:C.route,error:C.error}:(()=>{var z,V,re,Pe;const Te=C.data,Ge=Ue(Te?.today_actual_cost)??Ue(Te?.today_cost)??(ie?ie.cost:null),je=Ue(Te?.today_tokens)??(ie?ie.tokens:null),Re=Ue(Te?.today_requests)??(ie?ie.requests:null),Ve=(I&&!I.__error?Ue((Pe=(re=(V=(z=I.snapshot)==null?void 0:z.data)==null?void 0:V.metrics)==null?void 0:re.ttft)==null?void 0:Pe.p50_ms):null)??Ue(Te?.average_duration_ms);return{status:C.status==="error"?"stale":C.status,data:{costUsd:Ge,tokens:je,requests:Re,ttftMs:Ve,costDelta:Ca(Ge,ne.avgDailyCost,!0,h),tokensDelta:Ca(je,ne.avgDailyTokens,!0,h),requestsDelta:Ca(Re,ne.avgDailyRequests,!0,h)},fetched_at:C.fetched_at??ce.fetched_at,source:C.source,route:C.route,error:C.error}})(),ee=qr({snapshotGroups:(c=T.data)==null?void 0:c.groups,snapshotModels:(m=T.data)==null?void 0:m.models,apiKeys:L,apiKeysUsage:M,availableChannels:P.data??void 0}),J=ee.groups.length>0||ee.models.length>0,R=T.status==="error"&&!J?{status:"error",data:null,fetched_at:T.fetched_at,source:T.source,route:T.route,error:T.error}:{status:J?T.status:"empty",data:ee,fetched_at:T.fetched_at??k.fetched_at,source:T.source,route:T.route,error:T.error};let se;if(I&&I.__error)se=gt("/channel-monitor-v2/matrix",I.__error);else{const z=I,V=Bl(z),re=((p=z.matrix)==null?void 0:p.status)!=="empty"?z.matrix:z.models,Pe=((d=z.matrix)==null?void 0:d.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";V.length===0&&re?.status==="error"?se={status:"error",data:null,fetched_at:re.fetched_at,source:"none",route:Pe,error:{http_status:re.http_status??null,message:re.error||"Falha ao carregar sa\xFAde dos grupos"}}:se={status:V.length===0?"empty":re?.status==="stale"?"stale":"live",data:V,fetched_at:re?.fetched_at??((v=z.snapshot)==null?void 0:v.fetched_at)??null,source:re?.status==="stale"?"cache":"channel-monitor-v2",route:Pe,error:re!=null&&re.error?{http_status:re.http_status??null,message:re.error}:void 0}}let te;if(q.status==="error"&&!q.data)te={status:"error",data:null,fetched_at:q.fetched_at,source:q.source,route:q.route,error:q.error};else{const z=Array.isArray((b=q.data)==null?void 0:b.items)?q.data.items:[],V=ro(z),re=V.totals.attributed_requests>0;te={status:re?q.status==="stale"?"stale":"live":"empty",data:{report:V,hasAttributedAgents:re},fetched_at:q.fetched_at,source:q.source,route:q.route,error:q.error}}const fe={generatedAt:new Date(h).toISOString(),todayDateKey:g,balance:W,trend:ce,today:D,money:R,health:se,agents:te};return Lr(e.storage,fe),fe}const Bt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),Wl=`
[data-overview-tab] {
  --ov-ok: var(--green-11, ${Bt.dark.ok});
  --ov-warn: var(--amber-11, ${Bt.dark.warn});
  --ov-err: var(--red-11, ${Bt.dark.err});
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
    --ov-ok: var(--green-11, ${Bt.light.ok});
    --ov-warn: var(--amber-11, ${Bt.light.warn});
    --ov-err: var(--red-11, ${Bt.light.err});
  }
}

[data-theme="light"] [data-overview-tab],
[data-overview-tab][data-theme="light"] {
  --ov-ok: var(--green-11, ${Bt.light.ok});
  --ov-warn: var(--amber-11, ${Bt.light.warn});
  --ov-err: var(--red-11, ${Bt.light.err});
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
`;function Xc(t,e,a,o){const n=t.createElement,r=to(a),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):Uo(a,o)}function Gl(t,e){return e==="tokens"?t.tokens:e==="requests"?t.requests:t.cost}function Kl(t,e){return e==="tokens"?dn(t):e==="requests"?Kt(t):Sa(t)}function Zc(t,e){var a;const o=(a=t?.trend.data)==null?void 0:a.average7d;return o?e==="tokens"?o.avgDailyTokens:e==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function Vl(t){const e=t.react,a=e.createElement,o=qo(t);function n(l){var u,s;const c=((u=l.block)==null?void 0:u.status)??"empty",m=c==="live"?"ok":c==="stale"?"warn":c==="error"?"err":"neutral",p=c==="live"?"Ao vivo":c==="stale"?"Em cache":c==="error"?"Erro":"Sem leitura";return a("span",{className:"ov-meta-line","data-block-status":c,title:l.sourceLabel},a("span",{className:"ov-meta-status"},a("span",{className:"ov-dot","data-tone":m,"aria-hidden":"true"}),a("span",null,p)),((s=l.block)==null?void 0:s.fetched_at)&&a("span",{className:"ov-num"},Xc(e,o,l.block.fetched_at,l.nowMs)))}const r=mr(e);function i(l){const u=e.useMemo(()=>l.points.length<=l.range?l.points:l.points.slice(-l.range),[l.points,l.range]).map(c=>({id:c.date,label:c.labelShort,value:Gl(c,l.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:Kl(Gl(c,l.metric),l.metric),tooltipSub:`${dn(c.tokens)} tokens, ${Kt(c.requests)} requisi\xE7\xF5es`})),s=l.avgValue!==null&&Number.isFinite(l.avgValue)&&l.avgValue>0?`m\xE9dia 7d ${Kl(l.avgValue,l.metric)}`:void 0;return a(r,{points:u,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:l.avgValue,avgLabel:s,ariaLabel:`Curva de ${l.metric} dos \xFAltimos ${l.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(l){var u,s,c,m,p,d;const[v,b]=e.useState(()=>l.initialSnapshot??null),[h,g]=e.useState(()=>l.initialLoading??(!l.initialSnapshot&&!!(l.token||l.loadToken))),[w,S]=e.useState("cost"),[f,N]=e.useState(30),[_,x]=e.useState("group"),y=l.nowMs??Date.now(),C=e.useCallback(async()=>{if(!(l.initialSnapshot&&!l.token&&!l.loadToken)){g(!0);try{let R=String(l.token||"").trim();!R&&typeof l.loadToken=="function"&&(R=String(await l.loadToken()||"").trim());const se=await jl(t,{token:R,nowMs:l.nowMs,catalogSnapshot:l.catalogSnapshot});b(se),typeof l.onRefresh=="function"&&l.onRefresh()}finally{g(!1)}}},[l.token,l.loadToken,l.initialSnapshot,l.nowMs,l.catalogSnapshot]);e.useEffect(()=>{if(l.initialSnapshot){b(l.initialSnapshot),g(!!l.initialLoading);return}!l.token&&!l.loadToken||C()},[l.initialSnapshot,l.initialLoading,l.token,C]);const T=h&&!v,k=v?.balance??null,P=v?.trend??null,q=Zc(v,w),I=((u=P?.data)==null?void 0:u.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",E=a("section",{className:"ov-card","data-overview-block":"autonomy"},T?a(e.Fragment,null,a("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),a("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),a("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),a("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):a(e.Fragment,null,a("div",{className:"ov-hero-top"},a("div",{className:"ov-hero-balance-wrap"},a("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),k?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"balance"},Na("o saldo",k.error)):a("div",{className:"ov-hero-balance","data-overview-balance":"true"},Sa(((s=k?.data)==null?void 0:s.balanceUsd)??null)),a("p",{className:"ov-hero-sentence","data-overview-runway":"true"},I)),a("div",{className:"ov-controls-row"},a("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(R=>a("button",{key:R.id,type:"button",className:"ov-seg-btn","data-metric":R.id,"data-active":w===R.id?"true":"false",onClick:()=>S(R.id)},R.label))),a("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(R=>a("button",{key:R.id,type:"button",className:"ov-seg-btn","data-range":String(R.id),"data-active":f===R.id?"true":"false",onClick:()=>N(R.id)},R.label))),a("button",{type:"button",className:"ov-refresh-btn",disabled:h,onClick:()=>void C()},h?"Atualizando...":"Atualizar"))),P?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"trend"},Na("a curva de gasto",P.error)):a(i,{points:((c=P?.data)==null?void 0:c.points)||[],metric:w,range:f,avgValue:q}),a("div",{className:"ov-hero-foot"},a(n,{block:P??k,sourceLabel:"NexusMind API",nowMs:y}),(k?.status==="stale"||P?.status==="stale")&&a("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),L=v?.today??null,M=L?.data??null,W=a("section",{className:"ov-today-wrap","data-overview-block":"today"},a("div",{className:"ov-today-head"},a("h2",{className:"ov-section-title"},"Hoje"),a(n,{block:L,sourceLabel:"dashboard/stats",nowMs:y})),T?a("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(R=>a("span",{key:R,className:"ov-skel",style:{height:"54px"}}))):L?.status==="error"?a("div",{style:{padding:"14px 18px"}},a("div",{className:"ov-block-error","data-block-error":"today"},Na("os dados de hoje",L.error))):a("div",{className:"ov-today"},a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),a("span",{className:"ov-today-val"},Sa(M?.costUsd??null)),M!=null&&M.costDelta.label?a("span",{className:"ov-today-delta","data-tone":M.costDelta.tone},M.costDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Tokens"),a("span",{className:"ov-today-val"},dn(M?.tokens??null)),M!=null&&M.tokensDelta.label?a("span",{className:"ov-today-delta","data-tone":M.tokensDelta.tone},M.tokensDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),a("span",{className:"ov-today-val"},Kt(M?.requests??null)),M!=null&&M.requestsDelta.label?a("span",{className:"ov-today-delta","data-tone":M.requestsDelta.tone},M.requestsDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),a("span",{className:"ov-today-val"},un(M?.ttftMs??null)),a("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),F=v?.money??null,K=_==="group"?((m=F?.data)==null?void 0:m.groups)||[]:((p=F?.data)==null?void 0:p.models)||[],Q=K.reduce((R,se)=>Math.max(R,se.costUsd),0),B=a("section",{className:"ov-card","data-overview-block":"money"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),a("span",{className:"ov-hint"},(d=F?.data)!=null&&d.sampleNotice?`\xDAltimos 30 dias (${F.data.sampleNotice})`:"\xDAltimos 30 dias")),a("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(R=>a("button",{key:R.id,type:"button",className:"ov-seg-btn","data-money-mode":R.id,"data-active":_===R.id?"true":"false",onClick:()=>x(R.id)},R.label)))),T?a("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(R=>a("span",{key:R,className:"ov-skel",style:{height:"28px"}}))):F?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"money"},Na("a distribui\xE7\xE3o de gasto",F.error)):K.length===0?a("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):a("div",{className:"ov-bars"},K.slice(0,8).map(R=>{const se=Q>0&&R.costUsd>0?Math.max(3,Math.min(100,R.costUsd/Q*100)):0;return a("div",{key:R.id,className:"ov-bar-row","data-money-item":R.name},a("div",{className:"ov-bar-head"},a("span",{className:"ov-bar-name","data-unused":R.unused?"true":"false"},R.name),a("span",{className:"ov-bar-right"},!R.unused&&a("span",{className:"ov-bar-cost"},Sa(R.costUsd)),a("span",{className:"ov-bar-sub"},R.subtitle))),a("div",{className:"ov-bar-track"},a("div",{className:"ov-bar-fill",style:{width:`${se.toFixed(1)}%`}})))}))),Z=v?.health??null,ne=Z?.data||[],j=a("section",{className:"ov-card","data-overview-block":"health"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),a("span",{className:"ov-hint"},"\xDAltimas 24 horas")),a(n,{block:Z,sourceLabel:"channel-monitor-v2",nowMs:y})),T?a("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(R=>a("span",{key:R,className:"ov-skel",style:{height:"30px"}}))):Z?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"health"},Na("a sa\xFAde dos grupos",Z.error)):ne.length===0?a("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):a("div",{className:"ov-health-list"},ne.map(R=>a("div",{key:R.id,className:"ov-health-row","data-health-group":R.name},a("div",{className:"ov-health-main"},a("span",{className:"ov-health-name-wrap"},a("span",{className:"ov-dot","data-tone":R.tone,"aria-hidden":"true"}),a("span",{className:"ov-health-name"},R.name)),a("span",{className:"ov-health-metrics"},a("span",null,ko(R.availabilityPct,1)),a("span",{style:{color:"var(--ov-fg-ter)"}},un(R.ttftP50Ms)))),R.cause&&a("div",{className:"ov-health-cause","data-tone":R.tone},R.cause))))),ce=v?.agents??null,ie=ce?.data??null,D=(ie?.report.agents||[]).filter(R=>R.agent!==ta),ee=D.reduce((R,se)=>Math.max(R,se.actual_cost),0),J=a("section",{className:"ov-card","data-overview-block":"agents"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Gasto por agente"),a("span",{className:"ov-hint"},ie!=null&&ie.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${ie.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),a(n,{block:ce,sourceLabel:"usage",nowMs:y})),T?a("span",{className:"ov-skel",style:{height:"72px"}}):ce?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"agents"},Na("o gasto por agente",ce.error)):!(ie!=null&&ie.hasAttributedAgents)||D.length===0?a("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},a("p",null,a("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),a("div",{className:"ov-empty-agents-cta"},a("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),a("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):a("div",{className:"ov-bars"},D.map(R=>{const se=ee>0&&R.actual_cost>0?Math.max(3,Math.min(100,R.actual_cost/ee*100)):0;return a("div",{key:R.agent,className:"ov-bar-row","data-agent-row":R.agent},a("div",{className:"ov-bar-head"},a("span",{className:"ov-bar-name"},R.agent),a("span",{className:"ov-bar-right"},a("span",{className:"ov-bar-cost"},Sa(R.actual_cost)),a("span",{className:"ov-bar-sub"},`${Kt(R.requests)} ${R.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),a("div",{className:"ov-bar-track"},a("div",{className:"ov-bar-fill",style:{width:`${se.toFixed(1)}%`}})))})));return a("div",{className:"ov-root","data-overview-tab":"true"},a("style",{"data-overview-tab-css":"true"},Wl),E,W,a("div",{className:"ov-grid2"},B,j),J)}}const Hl="nexusmind.models.filters.v1",Ql=5*60*1e3,cn=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:gr}),Yc=new Set(["active","disabled","all"]),ep=new Set(["all","auto","vip","blocked"]),tp=new Set(["all","approved","rejected","unmeasured"]),ap=new Set(["all","free","up_to_1","up_to_5","above_5"]),op=new Set(["most_used_30d","name","cost","latency","score"]),np=new Set([25,50,100]);function Jl(t,e={...cn,providers:[]}){const a=Array.isArray(t.providers)?Array.from(new Set(t.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in Dt))):[...e.providers],o=Yc.has(t.state)?t.state:e.state,n=ep.has(t.designation)?t.designation:e.designation,r=tp.has(t.quality)?t.quality:e.quality,i=ap.has(t.cost)?t.cost:e.cost,l=op.has(t.sort)?t.sort:e.sort,u=Number(t.pageSize),s=np.has(u)?u:e.pageSize;return{search:typeof t.search=="string"?t.search:e.search,providers:a,group:typeof t.group=="string"&&t.group.trim()?t.group.trim():e.group,state:o,designation:n,quality:r,cost:i,sort:l,pageSize:s}}function Xl(t){return t.search.trim()!==""||t.providers.length>0||t.group!=="all"||t.state!=="active"||t.designation!=="all"||t.quality!=="all"||t.cost!=="all"||t.sort!=="most_used_30d"}function jr(t){let e=0;return t.group!=="all"&&(e+=1),t.state!=="active"&&(e+=1),t.designation!=="all"&&(e+=1),t.quality!=="all"&&(e+=1),t.cost!=="all"&&(e+=1),e}const pn=new Map;function Zl(t){const e=t.trim();return e?`${e.slice(0,12)}:${e.length}`:""}function Wr(t,e=Date.now()){const a=Zl(t);if(!a)return null;const o=pn.get(a);return o?e-o.fetchedAt>Ql?(pn.delete(a),null):o:null}function Yl(t,e,a=Date.now()){const o=Zl(t);o&&pn.set(o,{...e,fetchedAt:a})}function rp(){pn.clear()}const Gr=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados",destructive:!0,confirmTitle:"Desativar modelos filtrados?",confirmDescription:"Os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo e removidos na pr\xF3xima sincroniza\xE7\xE3o."},{id:"disable_free",label:"Desativar modelos :free",destructive:!0,confirmTitle:"Desativar modelos :free?",confirmDescription:"Todos os modelos gratuitos (:free) do cat\xE1logo ser\xE3o desativados para evitar limites de taxa."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Desativar com erro",destructive:!0,confirmTitle:"Desativar modelos com falha no teste?",confirmDescription:"Modelos que falharam nos testes recentes ser\xE3o desativados do cat\xE1logo local."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),ed=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function td(t){const e=Number.isFinite(t)?Math.max(0,Math.floor(t)):0;return e===0?"Ainda n\xE3o usado":e===1?"Usado por 1 agente":`Usado por ${e} agentes`}function ad(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":Bs(t)}function od(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":t<1e3?`${Math.round(t)} ms`:`${(t/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function nd(t,e){const a=Math.max(0,Math.floor(t));return e?{text:a===1?"1 modelo desativado exibido ao final da lista.":`${a} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:a===1?"1 modelo desativado est\xE1 oculto.":`${a} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function mn(t){var e,a;const o={};try{const n=((a=(e=t?.agents)==null?void 0:e.snapshot)==null?void 0:a.call(e))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const l of i){const u=String(l?.key||"");if(!u||r.has(u))continue;r.add(u);const s=l!=null&&l.config&&typeof l.config=="object"?l.config:{},c=String(s?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function rd(t,e){var a;const o=String(t?.id||"").trim().toLowerCase();if(o.includes(":free")||o.endsWith("-free")||o.endsWith("/free"))return 0;const n=[t.costPerMillion,t.price_per_m,(a=t.pricing)==null?void 0:a.per_million];for(const r of n){const i=typeof r=="string"?Number(r):r;if(typeof i=="number"&&Number.isFinite(i)&&i>=0)return i}if(t.pricing&&(t.pricing.prompt!==void 0||t.pricing.completion!==void 0)){const r=Number(t.pricing.prompt??0),i=Number(t.pricing.completion??0);if(Number.isFinite(r)&&Number.isFinite(i)&&r>=0&&i>=0){if(r===0&&i===0)return 0;const l=i>0?r*.7+i*.3:r;return l<.01?l*1e6:l}}if(e&&typeof e=="object"){const r=Number(e.costPerMillion??e.cost_per_m);if(Number.isFinite(r)&&r>=0)return r;const i=Number(e.actual_cost??e.cost),l=Number(e.total_tokens??e.tokens);if(Number.isFinite(i)&&Number.isFinite(l)&&l>0&&i>=0)return i/l*1e6}return null}function id(t){return t===null||!Number.isFinite(t)?"unknown":t<=0?"free":t<=1?"up_to_1":t<=5?"up_to_5":"above_5"}function sd(t,e){const a=typeof t?.score=="number"&&Number.isFinite(t.score)?t.score:typeof e?.qualityScore=="number"&&Number.isFinite(e.qualityScore)?e.qualityScore:null;return t?.status==="approved"||e?.toolCallOk===!0?{bucket:"approved",score:a}:t?.status==="rejected"||e?.toolCallOk===!1||e&&e.online===!1?{bucket:"rejected",score:a}:{bucket:"unmeasured",score:a}}function ld(t){var e,a,o,n,r,i,l,u,s;if(t.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((e=t.testRes)==null?void 0:e.status)==="testing"||((a=t.qualRes)==null?void 0:a.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=t.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:t.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=t.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:t.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=t.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),m=typeof((i=t.monitor)==null?void 0:i.errorRate)=="number"?t.monitor.errorRate:0,p=(l=t.quarantine)!=null&&l.expiresAt?Date.parse(t.quarantine.expiresAt):NaN,d=!!(t.quarantine&&(!Number.isFinite(p)||p>Date.now())),v=!!(t.qualityBench&&(!t.qualityBench.online||t.qualityBench.toolCallOk===!1));return d||c==="degraded"||c==="warning"||c==="critical"||m>=.05||v?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:d?((u=t.quarantine)==null?void 0:u.reason)||"Modelo em quarentena tempor\xE1ria":m>=.05?`Taxa de erro de ${Math.round(m*100)}% nas \xFAltimas 24 h`:v?((s=t.qualityBench)==null?void 0:s.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function gn(t,e){const a=e[t],o=String(a?.groupName||a?.platformLabel||t.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||a?.platformLabel||o||"Geral"}function dd(t,e,a){switch(a){case"name":return t.id.localeCompare(e.id);case"cost":{const o=t.costPerMillionUsd===null?Number.POSITIVE_INFINITY:t.costPerMillionUsd,n=e.costPerMillionUsd===null?Number.POSITIVE_INFINITY:e.costPerMillionUsd;return o!==n?o-n:t.id.localeCompare(e.id)}case"latency":{const o=t.latencyP50Ms===null?Number.POSITIVE_INFINITY:t.latencyP50Ms,n=e.latencyP50Ms===null?Number.POSITIVE_INFINITY:e.latencyP50Ms;return o!==n?o-n:t.id.localeCompare(e.id)}case"score":{const o=t.qualityScore===null?Number.NEGATIVE_INFINITY:t.qualityScore,n=e.qualityScore===null?Number.NEGATIVE_INFINITY:e.qualityScore;return n!==o?n-o:t.id.localeCompare(e.id)}case"most_used_30d":default:{const o=t.spend30dUsd??0,n=e.spend30dUsd??0;return n!==o?n-o:e.agentCount!==t.agentCount?e.agentCount-t.agentCount:t.id.localeCompare(e.id)}}}function ud(t){const e=new Set(t.disabledModels||[]),a=t.spendByModel||{},o=t.monitorByModel||{},n=t.agentCountsByModel||{},r=t.usageByModelCache||{},i=t.modelTests||{},l=t.modelQualifications||{},u=t.qualityBench||{},s=t.quarantines||{},c=String(t.searchQuery||"").trim().toLowerCase(),m=Array.isArray(t.selectedProviders)?t.selectedProviders:[],p=new Set(m),d=t.stateFilter??(t.showDisabled?"all":"active"),v=t.designationFilter??"all",b=t.qualityFilter??"all",h=t.costFilter??"all",g=t.sortBy??"most_used_30d",w=[],S={};for(const L of t.models||[]){const M=String(L?.id||"").trim();if(!M)continue;const W=t.getModelGroups(L,t.activeGroupsMap),F=e.has(M),K=(t.selectedGroup!=="all"&&W.includes(t.selectedGroup)?t.selectedGroup:null)||(L.primaryGroup&&t.activeGroupsMap[L.primaryGroup]?L.primaryGroup:null)||W[0]||"nexusmind_openai",Q=gn(K,t.activeGroupsMap),B=t.activeGroupsMap[K],Z=ha({model:M,platform:B?.platformKey,groupId:K,groupLabel:Q});S[Z]=(S[Z]??0)+1;const ne=Number(n[M]??0),j=r[M],ce=typeof a[M]=="number"?a[M]:typeof j?.actual_cost=="number"?j.actual_cost:typeof j?.cost=="number"?j.cost:null,ie=typeof ce=="number"&&Number.isFinite(ce)&&ce>0?ce:null,D=rd(L,j),ee=id(D),J=i[M],R=l[M],se=o[M],te=u[M],fe=typeof se?.p50Ms=="number"&&se.p50Ms>0?se.p50Ms:typeof J?.latency=="number"&&J.latency>0?J.latency:typeof te?.latencyMs=="number"&&te.latencyMs>0?te.latencyMs:typeof j?.avgLatencyMs=="number"&&j.avgLatencyMs>0?j.avgLatencyMs:null,z=sd(R,te),V=ld({isDisabled:F,testRes:J,qualRes:R,monitor:se,qualityBench:te,quarantine:s[M]}),re=t.vipPolicy?ga(M,K,t.vipPolicy,t.disabledModels):F?"blocked":"auto";w.push({id:M,item:L,brand:Z,isDisabled:F,groupId:K,groups:W,groupLabel:Q,agentCount:ne,usageSubtext:td(ne),spend30dUsd:ie,costPerMillionUsd:D,costBucket:ee,latencyP50Ms:fe,qualityBucket:z.bucket,qualityScore:z.score,status:V,accessMode:re,testRes:J,qualRes:R})}const f=L=>!c||L.id.toLowerCase().includes(c)||L.groupLabel.toLowerCase().includes(c)||(Dt[L.brand]||"").toLowerCase().includes(c),N=L=>p.size===0||p.has(L.brand),_=L=>t.selectedGroup==="all"||L.groups.includes(t.selectedGroup),x=L=>d==="all"||(d==="active"?!L.isDisabled:L.isDisabled),y=L=>v==="all"||L.accessMode===v,C=L=>b==="all"||L.qualityBucket===b,T=L=>h==="all"||L.costBucket===h,k={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const L of t.activeGroups)k.groups[L.id]=0;const P=[],q=[];for(const L of w){const M=f(L),W=N(L),F=_(L),K=x(L),Q=y(L),B=C(L),Z=T(L);if(M&&F&&K&&Q&&B&&Z&&(k.providers[L.brand]=(k.providers[L.brand]??0)+1),M&&W&&K&&Q&&B&&Z){k.groups.all+=1;for(const ne of L.groups)k.groups[ne]=(k.groups[ne]??0)+1}M&&W&&F&&Q&&B&&Z&&(k.state.all+=1,L.isDisabled?k.state.disabled+=1:k.state.active+=1),M&&W&&F&&K&&B&&Z&&(k.designation.all+=1,k.designation[L.accessMode]+=1),M&&W&&F&&K&&Q&&Z&&(k.quality.all+=1,k.quality[L.qualityBucket]+=1),M&&W&&F&&K&&Q&&B&&(k.cost.all+=1,L.costBucket!=="unknown"&&(k.cost[L.costBucket]+=1)),M&&W&&F&&Q&&B&&Z&&(L.isDisabled?q.push(L):P.push(L))}P.sort((L,M)=>dd(L,M,g)),q.sort((L,M)=>g==="most_used_30d"?L.id.localeCompare(M.id):dd(L,M,g));let I;d==="disabled"?I=[...q]:d==="all"?I=[...P,...q]:I=[...P];const E=Object.keys(S).sort((L,M)=>{const W=k.providers[L]??0,F=k.providers[M]??0;if(F!==W)return F-W;const K=S[L]??0,Q=S[M]??0;return Q!==K?Q-K:(Dt[L]||L).localeCompare(Dt[M]||M)});return{visibleRows:I,activeRows:P,disabledRows:q,activeCount:P.length,disabledCount:q.length,totalInScope:P.length+q.length,totalCatalogCount:w.length,groupCounts:k.groups,facetCounts:k,availableProviders:E}}function ip(t=new Date){const e=new Date(t.getTime()),a=new Date(t.getTime());a.setDate(a.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(a),end_date:o(e)}}const cd=`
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
`+ol+Oo;function sp(t,e){if(t.confirmAction!==e.confirmAction||t.hostUI!==e.hostUI||t.hostIcons!==e.hostIcons)return!1;const a=t.row,o=e.row;return a.id===o.id&&a.brand===o.brand&&a.isDisabled===o.isDisabled&&a.groupLabel===o.groupLabel&&a.agentCount===o.agentCount&&a.spend30dUsd===o.spend30dUsd&&a.latencyP50Ms===o.latencyP50Ms&&a.status.state===o.status.state&&a.status.label===o.status.label&&a.status.tone===o.status.tone&&a.status.detail===o.status.detail&&a.accessMode===o.accessMode&&a.testRes===o.testRes&&a.qualRes===o.qualRes}function pd(t){const e=t.react,a=e.createElement;function o(i){var l,u,s,c,m,p,d,v,b,h;const{row:g,confirmAction:w,hostIcons:S,hostUI:f}=i,N=ad(g.spend30dUsd),_=od(g.latencyP50Ms),x=g.status.tone==="ok"?"ok":g.status.tone==="warn"?"warn":g.status.tone==="danger"?"danger":void 0;return a("div",{key:g.id,className:`nm-models-row nm-num${g.isDisabled?" is-disabled":""}`,"data-model-row":g.id,"data-model-disabled":g.isDisabled?"true":"false","data-model-state":g.status.state,"data-model-brand":g.brand},a("div",{className:"nm-models-name-wrap"},et(e,{brand:g.brand,model:g.id,platform:g.groupLabel,hostIcons:S,size:18}),a("div",{className:"nm-models-name-col"},a("div",{className:"nm-models-name-line"},a("span",{className:"nm-models-name",title:g.id},g.id),g.accessMode==="vip"&&!g.isDisabled&&a("span",{className:"nm-pill","data-tone":"warn"},"VIP")),a("span",{className:"nm-models-sub"},g.usageSubtext))),a("span",{className:"nm-models-col-group nm-models-cell-muted",title:g.groupLabel},g.groupLabel),a("span",{className:"nm-models-col-spend"},N),a("span",{className:"nm-models-col-latency nm-models-cell-muted"},_),a("span",{className:"nm-models-col-status nm-models-status",title:g.status.detail||g.status.label},a("i",{className:"nm-led","data-tone":x,"aria-hidden":"true"}),a("span",null,g.status.label)),a("div",{className:"nm-models-row-actions"},w?a("div",{className:"nm-models-row-confirm","data-row-confirm":g.id},a("span",null,w==="block"?"Bloquear?":"Desativar?"),a("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),a("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":w,onClick:()=>i.onAcceptConfirm(g.id,w)},"Confirmar")):a(e.Fragment,null,st(e,{kind:"test","aria-label":((l=g.testRes)==null?void 0:l.status)==="testing"?"Testando modelo":"Testar modelo",title:((u=g.testRes)==null?void 0:u.status)==="ok"&&typeof g.testRes.latency=="number"?`Testado (${g.testRes.latency} ms)`:((s=g.testRes)==null?void 0:s.status)==="error"?g.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=g.testRes)==null?void 0:c.status)==="ok",busy:((m=g.testRes)==null?void 0:m.status)==="testing",hostUI:f,dataAttrs:{"data-row-action":"test","data-model-id":g.id},onClick:()=>i.onTest(g.id)}),st(e,{kind:"qualify","aria-label":((p=g.qualRes)==null?void 0:p.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((d=g.qualRes)==null?void 0:d.status)==="approved"?`Qualificado (${g.qualRes.score??100} pts)`:((v=g.qualRes)==null?void 0:v.status)==="rejected"?g.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((b=g.qualRes)==null?void 0:b.status)==="approved",busy:((h=g.qualRes)==null?void 0:h.status)==="testing",hostUI:f,dataAttrs:{"data-row-action":"qualify","data-model-id":g.id},onClick:()=>i.onQualify(g.id)}),On(e,`Modo de acesso de ${g.id}`,[st(e,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:g.accessMode==="auto",hostUI:f,dataAttrs:{"data-row-mode":"auto","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"auto")}),st(e,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:g.accessMode==="vip",hostUI:f,dataAttrs:{"data-row-mode":"vip","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"vip")}),st(e,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:g.accessMode==="blocked",destructive:!0,hostUI:f,dataAttrs:{"data-row-mode":"blocked","data-model-id":g.id},onClick:()=>{g.accessMode!=="blocked"&&i.onRequestConfirm(g.id,"block")}})]),st(e,{kind:"power","aria-label":g.isDisabled?"Ativar modelo":"Desativar modelo",title:g.isDisabled?"Ativar modelo":"Desativar modelo",active:!g.isDisabled,destructive:!g.isDisabled,hostUI:f,dataAttrs:{"data-row-action":"toggle","data-model-id":g.id},onClick:()=>{g.isDisabled?i.onToggleEnable(g.id):i.onRequestConfirm(g.id,"toggle")}}))),a("div",{className:"nm-models-mobile-meta"},a("span",null,g.groupLabel),a("span",null,N),a("span",null,_),a("span",{className:"nm-models-status"},a("i",{className:"nm-led","data-tone":x,"aria-hidden":"true"}),a("span",null,g.status.label))))}const n=typeof e.memo=="function",r=n?e.memo(o,sp):o;return function(i){const l=i.storageKey||Hl,u=i.persistFilters!==!1,[s,c]=e.useState(()=>{const z={...cn,providers:[],state:i.initialShowDisabled?"all":"active"},V=u?tl(l,z,Jl):z;return typeof i.initialShowDisabled=="boolean"&&(V.state=i.initialShowDisabled?"all":"active"),V}),[m,p]=e.useState(s.search),[d,v]=e.useState(1),[b,h]=e.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:jr(s)>0),[g,w]=e.useState(!!i.initialBulkMenuOpen),[S,f]=e.useState(null),[N,_]=e.useState(i.initialPendingConfirmAction??null),x=e.useMemo(()=>Ia(t),[]);e.useEffect(()=>{if(m===s.search)return;const z=setTimeout(()=>{c(V=>V.search===m?V:{...V,search:m}),v(1)},Xs);return()=>clearTimeout(z)},[m,s.search]),e.useEffect(()=>{u&&al(l,s)},[u,l,s]);const y=!i.initialSpendByModel&&i.token?Wr(i.token):null,[C,T]=e.useState(()=>i.initialSpendByModel||y?.spendByModel||{}),[k,P]=e.useState(()=>i.initialMonitorByModel||y?.monitorByModel||{}),[q,I]=e.useState(()=>y?.telemetryNote??null),[E,L]=e.useState(()=>i.initialAgentCountsByModel||mn(t));e.useEffect(()=>{if(i.initialAgentCountsByModel)return;L(mn(t));const z=t?.agents;if(typeof z?.subscribe=="function")try{const V=z.subscribe(()=>{L(mn(t))});return()=>{typeof V=="function"&&V()}}catch{}},[i.initialAgentCountsByModel]),e.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let z=!1;return(async()=>{var V,re,Pe,Te,Ge,je;let Re=String(i.token||"").trim();if(!Re&&typeof i.loadToken=="function")try{Re=String(await i.loadToken()||"").trim()}catch{}if(!Re||z)return;const Ve=Wr(Re);if(Ve){T(Ve.spendByModel),P(Ve.monitorByModel),I(Ve.telemetryNote);return}const{start_date:tt,end_date:dt}=ip();let Oe={},lt={},$=null;if(Ft(Re)){const me=Pt(t,{getToken:()=>Re}),[pe,ve]=await Promise.all([me.fetchPaginatedUsageLogs({start_date:tt,end_date:dt,pageSize:100,maxPages:5}).catch(()=>null),Ja(t).catch(()=>null)]);if(z)return;if(pe!=null&&pe.data&&Array.isArray(pe.data.byModel)){for(const le of pe.data.byModel){if(!(le!=null&&le.model))continue;const be=typeof le.actual_cost=="number"?le.actual_cost:le.cost;typeof be=="number"&&Number.isFinite(be)&&(Oe[le.model]=be)}pe.data.notice?$=`Gasto de 30 dias (${pe.data.notice})`:pe.status==="stale"&&($="Gasto de 30 dias em cache local")}const Le=ve?.by_model;if(Le&&typeof Le=="object")for(const[le,be]of Object.entries(Le)){const Je=typeof be?.p50_latency_ms=="number"?be.p50_latency_ms:null,Ee=typeof be?.total=="number"?be.total:0,H=typeof be?.ok=="number"?be.ok:Ee,O=Ee>0?Math.max(0,(Ee-H)/Ee):null;lt[le]={p50Ms:Je,health:O!==null&&O>=.05?"degraded":"healthy",errorRate:O}}}else{const me=ba(t,{getToken:()=>Re}),pe=Rr(t),[ve,Le]=await Promise.all([me.getDashboardModels({start_date:tt,end_date:dt}).catch(()=>null),yr(pe,Re,{range:"24h"}).catch(()=>null)]);if(z)return;if(ve!=null&&ve.data&&Array.isArray(ve.data.models)){for(const le of ve.data.models){if(!(le!=null&&le.model))continue;const be=typeof le.actual_cost=="number"?le.actual_cost:le.cost;typeof be=="number"&&Number.isFinite(be)&&(Oe[le.model]=be)}ve.status==="stale"&&($="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(Le!=null&&Le.data&&Array.isArray(Le.data.items))for(const le of Le.data.items){const be=String(le?.model||"").trim();if(!be)continue;const Je=typeof((re=(V=le?.metrics)==null?void 0:V.ttft)==null?void 0:re.p50_ms)=="number"?le.metrics.ttft.p50_ms:typeof((Te=(Pe=le?.metrics)==null?void 0:Pe.duration)==null?void 0:Te.p50_ms)=="number"?le.metrics.duration.p50_ms:null;lt[be]={p50Ms:Je,health:((Ge=le?.health)==null?void 0:Ge.overall)??null,errorRate:typeof((je=le?.metrics)==null?void 0:je.error_rate)=="number"?le.metrics.error_rate:null}}}Yl(Re,{spendByModel:Oe,monitorByModel:lt,telemetryNote:$}),T(Oe),P(lt),I($)})(),()=>{z=!0}},[i.token]);const M=e.useMemo(()=>ud({models:i.models,disabledModels:i.disabledModels,activeGroups:i.activeGroups,activeGroupsMap:i.activeGroupsMap,getModelGroups:i.getModelGroups,selectedGroup:s.group,searchQuery:s.search,showDisabled:s.state==="all",selectedProviders:s.providers,stateFilter:s.state,designationFilter:s.designation,qualityFilter:s.quality,costFilter:s.cost,sortBy:s.sort,spendByModel:C,monitorByModel:k,agentCountsByModel:E,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy}),[i.models,i.disabledModels,i.activeGroups,i.activeGroupsMap,i.getModelGroups,s,C,k,E,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy]),W=e.useMemo(()=>Ys(M.visibleRows.length,d,s.pageSize),[M.visibleRows.length,d,s.pageSize]),F=e.useMemo(()=>M.visibleRows.slice(W.startIndex,W.endIndex),[M.visibleRows,W.startIndex,W.endIndex]),K=e.useRef(i);K.current=i;const Q=e.useMemo(()=>({onTest:z=>void K.current.onTestSingleModel(z),onQualify:z=>void K.current.onQualifySingleModel(z),onSetAccessMode:(z,V)=>{f(null),K.current.onSetModelAccessMode(z,V)},onRequestConfirm:(z,V)=>{w(!1),f({modelId:z,action:V})},onCancelConfirm:()=>f(null),onAcceptConfirm:(z,V)=>{f(null),V==="block"?K.current.onSetModelAccessMode(z,"blocked"):K.current.onToggleModel(z)},onToggleEnable:z=>{w(!1),K.current.onToggleModel(z)}}),[]),B=(z,V)=>{c(re=>({...re,[z]:V})),v(1)},Z=z=>{const V=z;c(re=>{const Pe=re.providers.includes(V)?re.providers.filter(Te=>Te!==V):[...re.providers,V];return{...re,providers:Pe}}),v(1)},ne=()=>{p(""),c(z=>({...cn,providers:[],pageSize:z.pageSize})),v(1)},j=z=>{const V=[...M.activeRows,...M.disabledRows].map(Pe=>Pe.id),re=M.activeRows.map(Pe=>Pe.id);switch(w(!1),_(null),z){case"enable_filtered":i.onEnableFilteredBulk(V);break;case"disable_filtered":i.onDisableFilteredBulk(re.length>0?re:V);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(re);break;case"qualify_visible":i.onBatchQualifyVisible(re);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},ce=z=>{if(w(!1),z.destructive){_(z.id);return}j(z.id)},ie=M.availableProviders.map(z=>({value:z,label:Dt[z]||z,brand:z,count:M.facetCounts.providers[z]??0})),D=[{value:"all",label:"Todos",count:M.facetCounts.groups.all??0},...i.activeGroups.map(z=>({value:z.id,label:gn(z.id,i.activeGroupsMap),brand:ha({platform:z.platformKey,groupId:z.id,groupLabel:z.groupName}),count:M.facetCounts.groups[z.id]??0,disabled:!z.enabled,title:!z.enabled&&z.disabledReason?z.disabledReason:gn(z.id,i.activeGroupsMap)}))],ee=[{id:"state",label:"Estado",value:s.state,defaultValue:"active",onChange:z=>B("state",z),options:[{value:"active",label:"Ativos",count:M.facetCounts.state.active},{value:"disabled",label:"Desativados",count:M.facetCounts.state.disabled},{value:"all",label:"Todos",count:M.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:s.designation,defaultValue:"all",onChange:z=>B("designation",z),options:[{value:"all",label:"Todas",count:M.facetCounts.designation.all},{value:"auto",label:"Auto",count:M.facetCounts.designation.auto},{value:"vip",label:"VIP",count:M.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:M.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:s.quality,defaultValue:"all",onChange:z=>B("quality",z),options:[{value:"all",label:"Todas",count:M.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:M.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:M.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:M.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:s.cost,defaultValue:"all",onChange:z=>B("cost",z),options:[{value:"all",label:"Todos",count:M.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:M.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:M.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:M.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:M.facetCounts.cost.above_5}]}],J=m.trim()!==""||Xl(s),R=a(e.Fragment,null,i.isOfflineGroups&&a("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),a("div",{className:"nm-models-actions-anchor"},a("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":g?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{f(null),w(z=>!z)}},"A\xE7\xF5es \u25BE"),g&&a("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},Gr.map((z,V)=>a(e.Fragment,{key:z.id},V===3||V===6?a("div",{className:"nm-models-menu-sep"}):null,a("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":z.id,"data-destructive":z.destructive?"true":void 0,onClick:()=>ce(z)},z.label)))))),se=N&&Gr.find(z=>z.id===N)||null,te=M.disabledCount>0&&s.state!=="disabled",fe=nd(M.disabledCount,s.state==="all");return a("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},a("style",{"data-models-tab-css":"true"},cd),nl(e,{dataFilterBarId:"models",searchValue:m,onSearchChange:z=>p(z),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:ie,selectedProviders:s.providers,onToggleProvider:Z,groupTabs:D,selectedGroup:s.group,onSelectGroup:z=>B("group",z),facets:ee,filtersOpen:b,onToggleFiltersOpen:()=>h(z=>!z),activeFacetCount:jr(s),sortValue:s.sort,sortOptions:ed,onSortChange:z=>B("sort",z),matchedCount:M.visibleRows.length,totalCount:M.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:J,onClearFilters:ne,trailingActions:R,hostIcons:x}),se&&a("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":se.confirmTitle||se.label,"data-models-confirm-dialog":se.id},a("div",{className:"nm-models-confirm-text"},a("span",{className:"nm-models-confirm-title"},se.confirmTitle||se.label),a("span",{className:"nm-models-confirm-desc"},se.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),a("div",{className:"nm-models-confirm-btns"},a("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>_(null)},"Cancelar"),a("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":se.id,onClick:()=>j(se.id)},"Confirmar"))),a("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},a("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},a("span",null,"Modelo"),a("span",null,"Grupo"),a("span",null,"Gasto 30 d"),a("span",null,"Lat\xEAncia"),a("span",null,"Estado"),a("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&i.models.length===0?[0,1,2,3,4].map(z=>a("div",{key:`skel-${z}`,className:"nm-models-skel-row"},a("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),a("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):F.length===0?a("div",{className:"nm-models-empty","data-models-empty":"true"},a("span",{className:"nm-models-empty-title"},i.models.length===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),a("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},J&&a("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:ne},"Limpar filtros"),M.disabledCount>0&&s.state==="active"&&a("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>B("state","all")},"Mostrar desativados"),i.models.length===0&&i.onPullModels&&a("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var z;return void((z=i.onPullModels)==null?void 0:z.call(i))}},"Atualizar cat\xE1logo"))):F.map(z=>{const V={row:z,confirmAction:S&&S.modelId===z.id?S.action:null,hostIcons:x,hostUI:i.hostUI,onTest:Q.onTest,onQualify:Q.onQualify,onSetAccessMode:Q.onSetAccessMode,onRequestConfirm:Q.onRequestConfirm,onCancelConfirm:Q.onCancelConfirm,onAcceptConfirm:Q.onAcceptConfirm,onToggleEnable:Q.onToggleEnable};return n?a(r,{key:z.id,...V}):o(V)}),rl(e,{pagination:W,onPageChange:z=>v(z),onPageSizeChange:z=>B("pageSize",z)}),te&&a("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},a("span",{className:"nm-num"},fe.text),a("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>B("state",s.state==="all"?"active":"all")},fe.actionLabel))),q&&a("div",{className:"nm-models-source-note"},q))}}const lp=`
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
`,qa=["actual_cost","requests","total_tokens"],Kr=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function Vr(t,e){if(e==="all")return[...qa];const a=new Set(t.length>0?t:qa);if(a.has(e)){if(a.size===1)return[e];a.delete(e)}else a.add(e);return qa.filter(o=>a.has(o))}function fn(t){return t<10?`0${t}`:String(t)}function md(t){return`${t.getFullYear()}-${fn(t.getMonth()+1)}-${fn(t.getDate())}`}function gd(){try{const t=Intl.DateTimeFormat().resolvedOptions().timeZone;if(t&&typeof t=="string")return t}catch{}return"UTC"}function Ra(t,e=new Date,a=gd()){const o=new Date(e.getTime()),n=new Date(e.getTime());let r="day";return t==="today"?r="hour":t==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:t,start_date:md(n),end_date:md(o),granularity:r,timezone:a}}function Hr(t){const e=hn(t.start_date),a=hn(t.end_date);if(!e||!a)return{...t};const o=Date.UTC(e.year,e.month-1,e.day),n=Date.UTC(a.year,a.month-1,a.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,l=i-(r-1)*864e5,u=s=>{const c=new Date(s);return`${c.getUTCFullYear()}-${fn(c.getUTCMonth()+1)}-${fn(c.getUTCDate())}`};return{period:t.period,start_date:u(l),end_date:u(i),granularity:t.granularity,timezone:t.timezone}}function vn(t,e,a=!0){if(typeof t!="number"||!Number.isFinite(t)||typeof e!="number"||!Number.isFinite(e)||e<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((t-e)/e*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":a?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const dp=new Intl.PluralRules("pt-BR");function Vt(t){return typeof t!="number"||!Number.isFinite(t)?"\u2014":Math.round(t).toLocaleString("pt-BR")}function Ba(t,e,a){const o=typeof t=="number"&&Number.isFinite(t)?Math.abs(Math.round(t)):0;return dp.select(o)==="one"&&o===1?e:a}function wo(t,e,a){return`${Vt(t)} ${Ba(t,e,a)}`}function At(t){if(typeof t!="number"||!Number.isFinite(t))return"\u2014";const e=Math.abs(t),a=t<0?"-":"";return e>=1e9?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e6)}M`:e>=1e3?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)}k`:Vt(t)}function _t(t){if(typeof t!="number"||!Number.isFinite(t))return"\u2014";const e=Math.abs(t),a=e>0&&e<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:a,maximumFractionDigits:a}).format(e);return t<0?`-US$ ${o}`:`US$ ${o}`}function Qr(t){return typeof t!="number"||!Number.isFinite(t)||t<0?"\u2014":t>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e3)} s`:`${Math.round(t)} ms`}function fd(t){if(!t)return"\u2014";const e=Date.parse(t);if(!Number.isFinite(e))return"\u2014";try{return new Date(e).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return t.slice(0,16).replace("T"," ")}}const vd=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function hn(t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim());return e?{year:Number(e[1]),month:Number(e[2]),day:Number(e[3])}:null}function Jr(t,e){const a=hn(t),o=hn(e);if(!a||!o)return t&&e&&t===e?t:`${t} a ${e}`;const n=vd[a.month-1]||String(a.month),r=vd[o.month-1]||String(o.month);return a.year===o.year&&a.month===o.month&&a.day===o.day?`${a.day} de ${n}`:a.year===o.year&&a.month===o.month?`${a.day} a ${o.day} de ${r}`:a.year===o.year?`${a.day} de ${n} a ${o.day} de ${r}`:`${a.day} de ${n} de ${a.year} a ${o.day} de ${r} de ${o.year}`}function vt(t){var e,a,o,n;return!t||t.status!=="error"?null:ka((e=t.error)==null?void 0:e.http_status,(a=t.error)==null?void 0:a.message)?wt:(o=t.error)!=null&&o.http_status?`erro: ${t.error.http_status}`:`erro: ${((n=t.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function ja(t){return t?t.status==="live"||t.status==="empty"?"live":t.status==="stale"?"stale":"error":"stale"}function hd(t){if(!Array.isArray(t)||t.length===0)return[];const e=new Map;for(const a of t){const o=typeof a?.status_code=="number"&&Number.isFinite(a.status_code)?a.status_code:0;let n=e.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},e.set(o,n)),n.count+=1;const r=(a?.category||a?.error_type||a?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,a!=null&&a.created_at&&(!n.latest_at||a.created_at>n.latest_at)&&(n.latest_at=a.created_at),!n.sample_message&&a!=null&&a.message&&a.message.trim()&&(n.sample_message=a.message.trim())}return Array.from(e.values()).sort((a,o)=>o.count-a.count||o.status_code-a.status_code)}function yd(t,e){if(!Array.isArray(t)||t.length===0)return[];const a=e&&typeof e=="object"?e:null;return t.map(o=>{var n;const r=a?a[String(o.id)]:void 0,i=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:null,l=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:null,u=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,s=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:i,total_cost:l,quota:u,quota_used:s,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const l=o.today_cost??-1,u=n.today_cost??-1;return u!==l?u-l:o.name.localeCompare(n.name)})}function bd(t){var e,a,o;if(!t)return[];const n=(e=t.snapshot.data)==null?void 0:e.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(a=t.trendFallback)==null?void 0:a.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function xd(t){var e;const a=(e=t?.snapshot.data)==null?void 0:e.models;return!Array.isArray(a)||a.length===0?[]:[...a].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function kd(t,e){if(!t)return"";if(e==="hour"){const o=t.match(/(\d{2}:\d{2})/);return o?o[1]:t.slice(-5)}const a=t.match(/(\d{4})-(\d{2})-(\d{2})/);return a?`${a[3]}/${a[2]}`:t}function wd(t){return t>=500?"danger":t===429||t>=400?"warn":"info"}function up(t){const e=t.toLowerCase();return e==="active"?"ok":e==="inactive"||e==="disabled"?"warn":e==="revoked"||e==="expired"?"danger":"neutral"}function _o(t,e){var a;const o=e.state==="live"?"ok":e.state==="stale"?"warn":"danger",n=e.label||(e.state==="live"?"Ao vivo":e.state==="stale"?e.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=to(e.updatedAt),i=(a=e.hostUI)==null?void 0:a.RelativeTime,l=e.updatedAt&&typeof i=="function"&&r!==null?t.createElement(i,{timestamp:r}):e.updatedAt?`atualizado ${Uo(e.updatedAt)}`:null;return t.createElement("span",{className:"ut-meta","data-state":e.state,title:e.source},t.createElement("span",{className:"ut-meta-status"},t.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),t.createElement("span",null,n)),l?t.createElement("span",{className:"nm-num"},l):null)}function Xr(t,e,a){return`usage_above_fold_v1:${t}:${e}:${a}`}function la(t,e){return{status:"empty",data:e,fetched_at:null,source:"none",route:t}}function cp(t){let e=0,a=0,o=0,n=0,r=0,i=0,l=0,u=0,s=0;for(const c of t){const m=Number(c.cache_creation_tokens||0),p=Number(c.cache_read_tokens||0);e+=Number(c.requests||0),a+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=m,r+=p,i+=m+p,l+=Number(c.total_tokens||0),u+=Number(c.cost||0),s+=Number(c.actual_cost??c.cost??0)}return{total_requests:e,total_input_tokens:a,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:l,total_cost:u,total_actual_cost:s,average_duration_ms:0}}function Zr(t,e,a){var o,n,r;const i=a?.now||new Date,l=Ra(e,i,a?.timezone),u=a?.granularity||l.granularity,s=vs(t,{start_date:l.start_date,end_date:l.end_date,timezone:l.timezone}),c=hs(t,Xr(e,l.start_date,l.end_date));if(!s&&!(c!=null&&c.data))return null;const m=s?.points||[],p=s?.fetched_at||c?.fetched_at||i.toISOString(),d=((o=c?.data)==null?void 0:o.stats)??(m.length>0?cp(m):null),v=((n=c?.data)==null?void 0:n.previousStats)??null,b=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:e,granularity:u,range:l,stats:{status:d?"stale":"empty",data:d,fetched_at:p,source:"cache",route:"cache:shared"},previousStats:v?{status:"stale",data:v,fetched_at:p,source:"cache",route:"cache:shared"}:null,snapshot:{status:m.length>0||b.length>0?"stale":"empty",data:{generated_at:p,start_date:l.start_date,end_date:l.end_date,granularity:u,trend:m,models:b},fetched_at:p,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:la("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:la("lazy:api_keys_usage",{stats:{}}),errors:la("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:la("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function Yr(t,e,a){var o;const n=a?.now||new Date,r=Ra(e,n,a?.timezone),i=Hr(r),l=a?.granularity||r.granularity,u=a?.mcpClient||Pt(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>n.getTime()}),s={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=uo(n.getTime()),[m,p,d]=await Promise.all([u.getUsageStats({...s,todayDateKey:c}),u.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:a?.maxConcurrency??6,todayDateKey:c}),u.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),v=((o=p.data)==null?void 0:o.trend)||[],b=p.status==="error"?"error":p.status==="stale"?"stale":v.length>0?"live":"empty",h={status:b,data:b==="error"?null:{generated_at:p.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:l,trend:v,models:[]},fetched_at:p.fetched_at||m.fetched_at,source:p.source,route:"mcp:user_get_usage_stats(above_fold)",error:b==="error"?p.error:void 0};return(m.data||d.data)&&ar(a?.storage,Xr(e,r.start_date,r.end_date),{stats:m.data,previousStats:d.data},m.fetched_at||p.fetched_at||n.toISOString(),"mcp:above_fold"),{period:e,granularity:l,range:r,stats:m,previousStats:d,snapshot:h,trendFallback:null}}async function ei(t,e,a){var o,n,r,i,l,u,s;const c=a?.now||new Date,m=a?.mcpClient||Pt(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>c.getTime()}),p={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[d,v]=await Promise.all([m.fetchPaginatedUsageLogs({...p,pageSize:100,maxPages:a?.maxLogPages??5}),m.listApiKeys({page:1,page_size:100})]),b=((o=d.data)==null?void 0:o.byModel)||[],h={},g=((n=d.data)==null?void 0:n.byApiKey)||{};for(const[N,_]of Object.entries(g))h[N]={api_key_id:Number(N),today_actual_cost:_.actual_cost,total_actual_cost:_.actual_cost};const w={status:v.status==="error"?"error":Object.keys(h).length>0?d.status==="stale"?"stale":"live":"empty",data:v.status==="error"?null:{stats:h},fetched_at:d.fetched_at||v.fetched_at,source:d.source,route:"mcp:user_list_usage",error:v.status==="error"?v.error:void 0},S={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:d.fetched_at||v.fetched_at,source:d.source,route:"mcp:unavailable"},f=d.status==="error"?{status:"error",data:null,fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error}:{status:d.status,data:{items:((r=d.data)==null?void 0:r.items)||[],total:((i=d.data)==null?void 0:i.total)||0,page:1,page_size:((l=d.data)==null?void 0:l.pageSize)||100,pages:((u=d.data)==null?void 0:u.pagesFetched)||1},fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error};return{models:b,apiKeys:v,apiKeysUsage:w,errors:S,logs:f,logsNotice:((s=d.data)==null?void 0:s.notice)??null,fetchedAt:d.fetched_at||v.fetched_at||c.toISOString()}}async function ti(t,e,a){var o,n,r,i,l;const u=a?.now||new Date,s=Ra(e,u,a?.timezone),c=Hr(s),m=a?.granularity||s.granularity,p={start_date:s.start_date,end_date:s.end_date,timezone:s.timezone},[d,v,b]=await Promise.all([t.getUsageStats(p),t.getDashboardSnapshotV2({...p,granularity:m,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),t.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let h=null;v.status!=="error"&&(!Array.isArray((o=v.data)==null?void 0:o.trend)||v.data.trend.length===0)&&(h=await t.getDashboardTrend({...p,granularity:m}));const g=(r=(n=v.data)==null?void 0:n.trend)!=null&&r.length?v.data.trend:(i=h?.data)==null?void 0:i.trend;return m==="day"&&Array.isArray(g)&&g.length>0&&tr(a?.storage,g,{timezone:s.timezone},v.fetched_at||h?.fetched_at||u.toISOString(),v.route),(d.data||b.data)&&ar(a?.storage,Xr(e,s.start_date,s.end_date),{stats:d.data,previousStats:b.data,models:((l=v.data)==null?void 0:l.models)||[]},d.fetched_at||v.fetched_at||u.toISOString(),"rest:above_fold"),{period:e,granularity:m,range:s,stats:d,previousStats:b,snapshot:v,trendFallback:h}}async function ai(t,e){var a;const o={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[n,r,i]=await Promise.all([t.listApiKeys({page:1,page_size:100}),t.listUsageErrors({...o,page:1,page_size:100}),t.listUsage({...o,page:1,page_size:100})]);let l;const u=Array.isArray((a=n.data)==null?void 0:a.items)?n.data.items.map(s=>s.id).filter(s=>typeof s=="number"&&Number.isFinite(s)):[];return u.length>0?l=await t.getApiKeysUsage(u):l={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:l,errors:r,logs:i,logsNotice:null,fetchedAt:l.fetched_at||i.fetched_at||r.fetched_at}}async function pp(t,e,a){const o=Ra(e,a?.now,a?.timezone),[n,r]=await Promise.all([ti(t,e,a),ai(t,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function mp(t,e,a){var o;const n=a?.now||new Date,r=Ra(e,n,a?.timezone),i=a?.mcpClient||Pt(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>n.getTime()}),[l,u]=await Promise.all([Yr(t,e,{granularity:a?.granularity,now:n,timezone:a?.timezone,mcpClient:i,storage:a?.storage,maxConcurrency:a?.maxConcurrency}),ei(t,r,{now:n,mcpClient:i,storage:a?.storage,maxLogPages:a?.maxLogPages})]),s=((o=l.snapshot.data)==null?void 0:o.trend)||[],c=u.models,m=l.snapshot.status==="error"&&u.logs.status==="error"?"error":l.snapshot.status==="stale"||u.logs.status==="stale"?"stale":s.length>0||c.length>0?"live":"empty",p={status:m,data:m==="error"?null:{generated_at:l.snapshot.fetched_at||u.fetchedAt||n.toISOString(),start_date:l.range.start_date,end_date:l.range.end_date,granularity:l.granularity,trend:s,models:c},fetched_at:l.snapshot.fetched_at||u.fetchedAt||l.stats.fetched_at,source:l.snapshot.source!=="none"?l.snapshot.source:u.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:m==="error"?l.snapshot.error||u.logs.error:void 0};return{period:l.period,granularity:l.granularity,range:l.range,stats:l.stats,previousStats:l.previousStats,snapshot:p,trendFallback:null,apiKeys:u.apiKeys,apiKeysUsage:u.apiKeysUsage,errors:u.errors,logs:u.logs,logsNotice:u.logsNotice,belowFoldLoaded:!0}}function _d(t){const e=t?.react,a=mr(e),o=Hs(e);return function(n){var r,i,l,u,s,c,m,p,d,v,b;const{token:h,loadToken:g,hostUI:w=null,apiClient:S,mcpClient:f,storage:N,now:_}=n,x=_||(()=>new Date),[y,C]=e.useState("7d"),[T,k]=e.useState(null),[P,q]=e.useState(()=>[...qa]),[I,E]=e.useState(()=>Zr(N,"7d",{now:x()})),[L,M]=e.useState(!1),[W,F]=e.useState(!1),[K,Q]=e.useState(()=>typeof IntersectionObserver>"u"),B=e.useRef(null),Z=e.useRef(0),ne=T||(y==="today"?"hour":"day"),j=e.useCallback(async()=>h&&h.trim()?h.trim():g?g():null,[h,g]),ce=e.useRef(null);ce.current?S&&ce.current!==S&&(ce.current=S):ce.current=S||ba(t,{getToken:j,storage:N}),e.useEffect(()=>{if(K)return;if(typeof IntersectionObserver>"u"){Q(!0);return}const G=B.current;if(!G)return;const $e=new IntersectionObserver(Be=>{Be.some(Ae=>Ae.isIntersecting)&&(Q(!0),$e.disconnect())},{rootMargin:"120px 0px"});return $e.observe(G),()=>$e.disconnect()},[K]);const ie=e.useCallback(async(G,$e)=>{F(!0);try{let Be;if(!S&&(f||Ft(await j()))){const Ae=f?null:await j();Be=await ei(t,G,{now:x(),getToken:()=>Ae,mcpClient:f,storage:N})}else if(ce.current)Be=await ai(ce.current,G);else return;if(Z.current!==$e)return;E(Ae=>{var ht;if(!Ae)return Ae;const Xe=((ht=Ae.snapshot.data)==null?void 0:ht.models)||[],We=Be.models.length>0?Be.models:Xe,it=Ae.snapshot.data?{...Ae.snapshot.data,models:We}:We.length>0?{generated_at:Be.fetchedAt||x().toISOString(),start_date:Ae.range.start_date,end_date:Ae.range.end_date,granularity:Ae.granularity,trend:[],models:We}:null;return{...Ae,snapshot:{...Ae.snapshot,data:it},apiKeys:Be.apiKeys,apiKeysUsage:Be.apiKeysUsage,errors:Be.errors,logs:Be.logs,logsNotice:Be.logsNotice,belowFoldLoaded:!0}})}finally{Z.current===$e&&F(!1)}},[S,f,j,N]),D=e.useCallback(async(G,$e)=>{const Be=++Z.current,Ae=x(),ht=Zr(N,G,{granularity:$e,now:Ae});ht&&E(ht),M(!0);try{let Xe;if(!S&&(f||Ft(await j()))){const We=f?null:await j();Xe=await Yr(t,G,{granularity:$e,now:Ae,getToken:()=>We,mcpClient:f,storage:N})}else if(ce.current)Xe=await ti(ce.current,G,{granularity:$e,now:Ae,storage:N});else return;if(Z.current!==Be)return;E(We=>({period:Xe.period,granularity:Xe.granularity,range:Xe.range,stats:Xe.stats,previousStats:Xe.previousStats,snapshot:Xe.snapshot,trendFallback:Xe.trendFallback,apiKeys:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.apiKeys:la("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.apiKeysUsage:la("lazy:api_keys_usage",{stats:{}}),errors:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.errors:la("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.logs:la("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.logsNotice:null,belowFoldLoaded:!1})),K&&ie(Xe.range,Be)}finally{Z.current===Be&&M(!1)}},[S,f,j,N,K,ie]);e.useEffect(()=>{D(y,ne)},[y,ne,D]),e.useEffect(()=>{!K||!I||I.belowFoldLoaded||W||ie(I.range,Z.current)},[K,I?.range.start_date,I?.range.end_date,I?.belowFoldLoaded,W,ie]);const ee=G=>{C(G==="today"||G==="30d"?G:"7d"),k(null)},J=I?.stats||null,R=((r=I?.previousStats)==null?void 0:r.data)||null,se=I?.snapshot||null,te=J?.data||null,fe=bd(I),z=xd(I),V=yd((i=I?.apiKeys.data)==null?void 0:i.items,(l=I?.apiKeysUsage.data)==null?void 0:l.stats),re=hd((u=I?.errors.data)==null?void 0:u.items),Pe=e.useMemo(()=>{var G;return ro(((G=I?.logs.data)==null?void 0:G.items)||[])},[(s=I?.logs.data)==null?void 0:s.items]),Te=vt(J)||vt(se),Ge=Te?"error":ja(J||se),je=J?.fetched_at||se?.fetched_at||null,Re=uo(x().getTime()),Ve=w!=null&&w.Tabs?e.createElement(w.Tabs,{items:Kr.map(G=>({id:G.id,label:G.label})),value:y,onChange:ee,variant:"segmented"}):e.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...Kr.map(G=>e.createElement("button",{key:G.id,type:"button",role:"tab","aria-selected":y===G.id,className:"nm-seg-btn","data-active":y===G.id?"true":"false",onClick:()=>ee(G.id)},G.label))),tt=e.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h3",{className:"nm-shell-title"},"Uso"),Te?e.createElement("span",{className:"nm-pill","data-tone":"danger"},Te):null),_o(e,{source:"Sub2API",updatedAt:je,state:Ge,label:Te||void 0,revalidating:L&&Ge==="stale",hostUI:w})),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},Ve,e.createElement("button",{type:"button",className:"nm-btn",disabled:L,onClick:()=>void D(y,ne)},L?"Atualizando\u2026":"Atualizar"))),dt=te&&typeof te.total_cache_tokens=="number"?te.total_cache_tokens:te&&(typeof te.total_cache_creation_tokens=="number"||typeof te.total_cache_read_tokens=="number")?(te.total_cache_creation_tokens||0)+(te.total_cache_read_tokens||0):null,Oe=L&&!I?oa(e,{count:4,height:76}):e.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},e.createElement("div",{className:"ut-summary-hero"},e.createElement("div",null,e.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),e.createElement("div",{className:"ut-summary-cost"},_t(te?.total_actual_cost)),e.createElement("div",{className:"ut-summary-sub"},te&&typeof te.total_cost=="number"?`Pre\xE7o de tabela: ${_t(te.total_cost)}`:I?`Janela ${Jr(I.range.start_date,I.range.end_date)}`:"Sem leitura no per\xEDodo")),I?e.createElement("span",{className:"ut-strip-sub"},Jr(I.range.start_date,I.range.end_date)):null),e.createElement("div",{className:"ut-summary-strip"},e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),e.createElement("span",{className:"ut-strip-val"},Vt(te?.total_requests)),e.createElement("span",{className:"ut-strip-sub"},J?.status==="stale"?"Cache local":"Chamadas contabilizadas")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Tokens"),e.createElement("span",{className:"ut-strip-val"},At(te?.total_tokens)),e.createElement("span",{className:"ut-strip-sub"},te?`Entrada ${At(te.total_input_tokens)}, sa\xEDda ${At(te.total_output_tokens)}, cache ${At(dt)}`:"Entrada, sa\xEDda e cache")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),e.createElement("span",{className:"ut-strip-val"},Qr(te?.average_duration_ms)),e.createElement("span",{className:"ut-strip-sub"},J?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),lt=vt(se)||vt(I?.trendFallback),$=P.length===qa.length,me=P.length===1,pe=P[0]||"actual_cost",ve=te&&typeof te.total_actual_cost=="number"?te.total_actual_cost:fe.reduce((G,$e)=>G+Number($e.actual_cost||0),0),Le=te&&typeof te.total_requests=="number"?te.total_requests:fe.reduce((G,$e)=>G+Number($e.requests||0),0),le=te&&typeof te.total_tokens=="number"?te.total_tokens:fe.reduce((G,$e)=>G+Number($e.total_tokens||0),0),be=vn(ve,R?.total_actual_cost,!0),Je=vn(Le,R?.total_requests,!1),Ee=vn(le,R?.total_tokens,!1),H={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:_t(ve),deltaLabel:be.label,deltaTone:be.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:_t},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Vt(Le),deltaLabel:Je.label,deltaTone:Je.tone,tone:"info",formatValue:Vt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:At(le),deltaLabel:Ee.label,deltaTone:Ee.tone,tone:"ok",formatValue:At}},O=P.map(G=>H[G]),oe=fe.map(G=>{const $e=kd(G.date,ne),Be=ne==="day"&&String(G.date||"").slice(0,10)===Re;return{id:G.date,label:$e,tooltipTitle:Be?`${$e} (hoje, parcial)`:$e,isPartialToday:Be,values:{actual_cost:Number(G.actual_cost||0),requests:Number(G.requests||0),total_tokens:Number(G.total_tokens||0)},formattedValues:{actual_cost:_t(G.actual_cost),requests:Vt(G.requests),total_tokens:At(G.total_tokens)}}}),ye=G=>pe==="requests"?Vt(G):pe==="total_tokens"?At(G):_t(G),Ie=fe.map(G=>{const $e=kd(G.date,ne),Be=ne==="day"&&String(G.date||"").slice(0,10)===Re,Ae=pe==="requests"?G.requests:pe==="total_tokens"?G.total_tokens:G.actual_cost;return{id:G.date,label:$e,value:Ae,isPartialToday:Be,tooltipTitle:Be?`${$e} (hoje, parcial)`:$e,tooltipValue:ye(Ae),tooltipSub:`${At(G.total_tokens)} ${Ba(G.total_tokens,"token","tokens")}, ${wo(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),he=e.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":me?"single":"multiples","data-selected-metrics":P.join(",")},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),e.createElement("span",{className:"nm-pill"},ne==="hour"?"por hora":"por dia"),lt?e.createElement("span",{className:"nm-pill","data-tone":"danger"},lt):null),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},e.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":$?"true":"false","aria-pressed":$,onClick:()=>q(G=>Vr(G,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(G=>{const $e=!$&&P.includes(G.id);return e.createElement("button",{key:G.id,type:"button",className:"nm-seg-btn","data-metric-chip":G.id,"data-active":$e?"true":"false","aria-pressed":$e,onClick:()=>q(Be=>Vr(Be,G.id))},G.label)})),e.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(G=>e.createElement("button",{key:G.id,type:"button",className:"nm-seg-btn","data-granularity-btn":G.id,"data-active":ne===G.id?"true":"false",onClick:()=>k(G.id)},G.label))))),lt?Nt(e,{title:`Falha ao carregar tend\xEAncia (${lt})`,description:((c=se?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:w}):L&&fe.length===0?oa(e,{count:3,height:68}):fe.length>0?me?e.createElement(a,{points:Ie,width:680,height:160,tone:pe==="actual_cost"?"accent":pe==="requests"?"info":"ok",accentColor:pe==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",ariaLabel:`Gr\xE1fico de tend\xEAncia de ${H[pe].label}`}):e.createElement(o,{series:O,points:oe,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Nt(e,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:w})),nt=!K||W&&!(I!=null&&I.belowFoldLoaded),ct=e.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),I!=null&&I.logsNotice?e.createElement("span",{className:"nm-pill"},I.logsNotice):null),_o(e,{source:"snapshot-v2",updatedAt:se?.fetched_at||null,state:ja(se),label:vt(se)||void 0,hostUI:w})),nt&&z.length===0?oa(e,{count:4,height:32}):vt(se)?Nt(e,{title:`Ranking indispon\xEDvel (${vt(se)})`,description:(m=se?.error)==null?void 0:m.message,hostUI:w}):z.length===0?Nt(e,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:w}):an(e,{items:z.slice(0,12).map(G=>({id:G.model,label:G.model,leading:et(e,{model:G.model,size:16,hostUI:w}),value:G.actual_cost>0?G.actual_cost:G.requests,valueLabel:`${_t(G.actual_cost)} (${wo(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${At(G.total_tokens)} ${Ba(G.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:"Ranking de modelos por custo cobrado"})),ut=vt(I?.apiKeys)||vt(I?.apiKeysUsage),jt=e.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},e.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Chaves de API"),ut?e.createElement("span",{className:"nm-pill","data-tone":"danger"},ut):null),_o(e,{source:"api-keys-usage",updatedAt:I?.apiKeysUsage.fetched_at||I?.apiKeys.fetched_at||null,state:ut?"error":ja(I?.apiKeys),label:ut||void 0,hostUI:w})),nt&&V.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},oa(e,{count:3,height:34})):vt(I?.apiKeys)?e.createElement("div",{style:{padding:"0 16px 16px"}},Nt(e,{title:`Chaves indispon\xEDveis (${vt(I?.apiKeys)})`,description:(p=I?.apiKeys.error)==null?void 0:p.message,hostUI:w})):V.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},Nt(e,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:w})):e.createElement("div",{style:{width:"100%",overflowX:"auto"}},e.createElement("table",{className:"nm-table"},e.createElement("thead",null,e.createElement("tr",null,e.createElement("th",null,"Chave"),e.createElement("th",null,"Status"),e.createElement("th",null,"Hoje"),e.createElement("th",null,"Acumulado"),e.createElement("th",null,"Cota"),e.createElement("th",null,"\xDAltimo uso"))),e.createElement("tbody",null,...V.map(G=>{const $e=G.quota!==null&&G.quota>0?`${_t(G.quota_used)} / ${_t(G.quota)}`:G.quota===0?"ilimitada":"\u2014";return e.createElement("tr",{key:G.id},e.createElement("td",null,e.createElement("div",{style:{fontWeight:600}},G.name),G.group_name?e.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},G.group_name):null),e.createElement("td",null,e.createElement("span",{className:"nm-pill","data-tone":up(G.status)},G.status)),e.createElement("td",{className:"nm-num"},_t(G.today_cost)),e.createElement("td",{className:"nm-num"},_t(G.total_cost)),e.createElement("td",{className:"nm-num"},$e),e.createElement("td",{className:"nm-num"},fd(G.last_used_at)))}))))),St=vt(I?.errors),Lt=e.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),St?e.createElement("span",{className:"nm-pill","data-tone":"danger"},St):null),_o(e,{source:"/usage/errors",updatedAt:I?.errors.fetched_at||null,state:ja(I?.errors),label:St||void 0,hostUI:w})),nt&&re.length===0?oa(e,{count:3,height:32}):St?Nt(e,{title:`Falha ao consultar erros (${St})`,description:((d=I?.errors.error)==null?void 0:d.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(v=I?.errors.error)==null?void 0:v.message,hostUI:w}):re.length===0?Nt(e,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:w}):e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...re.map(G=>{const $e=Object.entries(G.categories).sort((Be,Ae)=>Ae[1]-Be[1]).map(([Be,Ae])=>`${Be} (${Ae})`).join(", ");return e.createElement("div",{key:G.status_code,className:"nm-list-row",style:{padding:"8px 0"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("span",{className:"nm-pill","data-tone":wd(G.status_code)},`HTTP ${G.status_code}`),e.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},$e)),G.sample_message?e.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},G.sample_message):null),Pa(e,{kind:"custom",label:Ba(G.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Vt(G.count),tone:wd(G.status_code)}))}))),He=vt(I?.logs),It=Pe.totals.attributed_requests>0,Wt=e.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Por agente"),e.createElement("span",{className:"nm-pill nm-mono"},`${za}<slug>`),I!=null&&I.logsNotice?e.createElement("span",{className:"nm-pill"},I.logsNotice):null,He?e.createElement("span",{className:"nm-pill","data-tone":"danger"},He):null),_o(e,{source:"/usage",updatedAt:I?.logs.fetched_at||null,state:ja(I?.logs),label:He||void 0,hostUI:w})),nt&&!It?oa(e,{count:3,height:32}):He?Nt(e,{title:`Logs de uso indispon\xEDveis (${He})`,description:(b=I?.logs.error)==null?void 0:b.message,hostUI:w}):It?e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},an(e,{items:Pe.agents.map(G=>{const $e=G.agent!==ta;return{id:G.agent,label:G.agent,value:G.actual_cost>0?G.actual_cost:G.requests,valueLabel:`${_t(G.actual_cost)} (${wo(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${At(G.tokens.total)} ${Ba(G.tokens.total,"token","tokens")}, p50 ${Qr(G.duration_ms.p50)}`,tone:$e?"accent":"info"}}),ariaLabel:"Consumo agrupado por agente"})):Nt(e,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:Pe.totals.unattributed_requests>0?`${wo(Pe.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${Pe.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${za}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${za}<slug>" neste per\xEDodo.`,hostUI:w}));return e.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":y},e.createElement("style",{"data-usage-tab-css":"true"},lp),tt,Oe,he,e.createElement("div",{ref:B,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":K?"true":"false","data-below-fold-loaded":I!=null&&I.belowFoldLoaded?"true":"false"},e.createElement("div",{className:"ut-grid2"},ct,Lt),jt,Wt))}}const So=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),oi=`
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
  --nm-ok: var(--green-11, ${So.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${So.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${So.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${So.info});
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
`,yn=40;function Sd(t){var e;const a=Math.max(1,t.limit??yn),o=t.usageByModel||{},n=t.liveProbes||{},r=fa(),i=t.groups&&Object.keys(t.groups).length>0?t.groups:Tt(),l={};for(const[p,d]of Object.entries(n))(d?.status==="ok"||d?.status==="error")&&(l[p]={status:d.status,latency:d.latency,errorMsg:d.errorMsg});const u=ea({catalogModels:t.catalogModels||[],groups:i,usageByModel:o,usageSampleSize:t.usageSampleSize||0,liveProbes:l,tier:"geral",avoidFree:!r.forceFree,policy:r}),s=new Map,c=new Map;for(const p of u.models||[])p!=null&&p.model&&(s.set(p.model,typeof p.score=="number"?p.score:0),c.set(p.model,typeof p.calls=="number"?p.calls:0));const m={};for(const[p,d]of Object.entries(t.groupModelsMap)){const v=Array.from(new Set((d||[]).filter(Boolean))),b=(e=i[p])==null?void 0:e.defaultModel,h=v.map(g=>{var w;const S=g.toLowerCase(),f=l[g],N=c.get(g)??Number(((w=o[g])==null?void 0:w.calls)||0),_=Eo(g,"tier2_balanced"),x=s.get(g)??_.capability+_.tierMatch,y=S.includes(":free")||S.includes("-free")||S.endsWith("free");let C=x;return b&&g===b&&(C+=80),f?.status==="ok"?C+=200:f?.status==="error"&&(C-=150),N>0&&(C+=Math.min(60,Math.log10(N+1)*20)),y&&!r.forceFree&&(C-=40),{mid:g,priority:C,calls:N}});h.sort((g,w)=>w.priority!==g.priority?w.priority-g.priority:w.calls!==g.calls?w.calls-g.calls:g.mid.localeCompare(w.mid)),m[p]=h.slice(0,a).map(g=>g.mid)}return m}const gp=`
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
`,Wa={openai:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...t},t.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),t.h("polyline",{points:"2 17 12 22 22 17"}),t.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("rect",{x:3,y:3,width:7,height:7,rx:1}),t.h("rect",{x:14,y:3,width:7,height:7,rx:1}),t.h("rect",{x:14,y:14,width:7,height:7,rx:1}),t.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),t.h("polyline",{points:"7 10 12 15 17 10"}),t.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("circle",{cx:11,cy:11,r:8}),t.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("polyline",{points:"20 6 9 17 4 12"})),cross:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("line",{x1:18,y1:6,x2:6,y2:18}),t.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"9 18 15 12 9 6"})),external:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),t.h("polyline",{points:"15 3 21 3 21 9"}),t.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),t.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("rect",{x:2,y:4,width:20,height:16,rx:2}),t.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...t},t.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),t.h("circle",{cx:12,cy:7,r:4})),filter:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),t.h("line",{x1:12,y1:2,x2:12,y2:12}))},fp=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],vp="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),bn={nexusmind_openai:{id:"nexusmind_openai",platformKey:"openai",groupName:"Saldo OpenAI",displayName:"NexusMind OpenAI",defaultKey:"",defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,accentColor:"#10a37f",logoKey:"openai"},nexusmind_anthropic:{id:"nexusmind_anthropic",platformKey:"anthropic",groupName:"Saldo Claude",displayName:"NexusMind Anthropic",defaultKey:"",defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,accentColor:"#d97706",logoKey:"claude"},nexusmind_antigravity:{id:"nexusmind_antigravity",platformKey:"antigravity",groupName:"Antigravity-Saldo",displayName:"NexusMind Anti-Gravity",defaultKey:"",defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,accentColor:"#0284c7",logoKey:"gemini"},nexusmind_grok:{id:"nexusmind_grok",platformKey:"grok",groupName:"Grok",displayName:"NexusMind Grok",defaultKey:"",defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,accentColor:"#a855f7",logoKey:"grok"}},ni=["/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let da=null;async function ua(t,e){var a,o,n;if(!e)return"";if(typeof((a=t?.host)==null?void 0:a.readFile)=="function")for(const r of ni)try{const i=await t.host.readFile(r);if(!i)continue;const l=typeof i=="string"?i:new TextDecoder().decode(i),u=JSON.parse(l),s=u?.[e],c=s&&typeof s.key=="string"?s.key:"";if(c)return c}catch{}if(typeof((o=t?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!da||r-da.ts>6e4){const u=["import os, json","for p in [os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let s="";await(await t.host.spawn("python",{args:[u],onStdout:m=>{s+=m}})).exited;const c=s.trim()?JSON.parse(s.trim()):null;c&&typeof c=="object"&&(da={ts:r,data:c})}const i=(n=da?.data)==null?void 0:n[e],l=i&&typeof i.key=="string"?i.key:"";if(l)return l}catch{}return""}let No=Sr();function Nd(){return No}function Tt(){return Nr(No)}function ri(t){if(!(!Array.isArray(t)||t.length===0)){No=t;for(const e of t){const a=bn[e.id];a&&e.defaultKey&&(a.defaultKey=e.defaultKey)}}}async function Ga(t){var e,a;const o={};if(typeof((e=t?.host)==null?void 0:e.readFile)=="function")for(const n of ni)try{const r=await t.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),l=JSON.parse(i);if(l&&typeof l=="object")for(const[u,s]of Object.entries(l)){const c=s&&typeof s.key=="string"?s.key:"";c&&!o[u]&&(o[u]=c)}}catch{}if(Object.keys(o).length===0&&typeof((a=t?.host)==null?void 0:a.spawn)=="function")try{if(await ua(t,"nexusmind_openai"),da!=null&&da.data)for(const[n,r]of Object.entries(da.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function Cd(t){const e=await Ga(t).catch(()=>({}));for(const a of Object.values(bn))try{a.defaultKey=e[a.id]||await ua(t,a.id)}catch{}No=No.map(a=>{const o=e[a.id]||a.defaultKey;return o&&o!==a.defaultKey?{...a,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:a})}const Md=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),Ad=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function Ht(t,e){if(!t)return[];if(Array.isArray(t.groups)&&t.groups.length>0)return t.groups;const a=typeof t=="string"?t:t.id||"",o=a.toLowerCase();if(!o)return[];const n=e||Tt(),r=[];if(o.includes("grok")&&r.push("nexusmind_grok"),o.includes("gemini")){const i=Object.values(n).find(l=>l?.platformKey==="gemini"||l?.id==="nexusmind_gemini");i&&!r.includes(i.id)&&r.push(i.id),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")}return(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&(r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")),o.includes("claude")&&(Ad.has(a)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"):Md.has(a)||o.includes("2025")||o.includes("mythos")?r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"):(r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&(r.includes("nexusmind_openai")||r.push("nexusmind_openai")),r.length===0&&r.push("nexusmind_openai"),r}const hp=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:vo,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];function yp(t){var e,a,o;const n=t.react,r=n.createElement;Cd(t);function i({isSettingsCard:b=!1}){const[h,g]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[w,S]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[f,N]=n.useState(()=>Wn("/user/profile","user_profile")),[_,x]=n.useState(()=>Wn("/usage/dashboard/stats","dashboard_stats")),[y,C]=n.useState(null),T=f.data;_.data;const[k,P]=n.useState(!1),[q,I]=n.useState(""),[E,L]=n.useState(""),[M,W]=n.useState(()=>{try{const U=localStorage.getItem("nexusmind_cached_models");return U?JSON.parse(U):[]}catch{return[]}}),[F,K]=n.useState(()=>{try{const U=localStorage.getItem("nexusmind_disabled_models");return U?JSON.parse(U):[]}catch{return[]}}),[Q,B]=n.useState({}),[Z,ne]=n.useState({}),[j,ce]=n.useState(Rs),[ie,D]=n.useState(null),ee=n.useMemo(()=>qo(t),[t]),J=n.useMemo(()=>Qs(),[]),[R,se]=n.useState(!1),[te,fe]=n.useState(()=>Xt()),[z,V]=n.useState(()=>en()),[re,Pe]=n.useState(()=>qt()),[Te,Ge]=n.useState(()=>Aa()),[je,Re]=n.useState(()=>co()),[Ve,tt]=n.useState({}),[dt,Oe]=n.useState(0),[lt,$]=n.useState({});n.useRef(new Set);const me=n.useMemo(()=>Vl(t),[]),pe=n.useMemo(()=>wl(t),[]),[ve,Le]=n.useState(()=>({status:"empty",data:Nd(),fetched_at:null,source:"none",route:"/groups/available"})),[le,be]=n.useState(()=>Tr()),[Je,Ee]=n.useState({}),[H,O]=n.useState(null),oe=n.useMemo(()=>Ol(t,{getToken:()=>xa(t),getLocalKeys:()=>Ga(t).catch(()=>({}))}),[]);n.useEffect(()=>{const U=oe.subscribe(Y=>{if(Y.snapshot&&(be(Y.snapshot),Y.snapshot.groups.length>0)){const X=Dl(Y.snapshot.groups);ri(X),Le({status:"live",data:X,fetched_at:Y.snapshot.synced_at,source:Y.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})}Y.banner&&Ce({type:"success",text:Y.banner})});return w?oe.startAutoRefresh():oe.stopAutoRefresh(),()=>{U(),oe.stopAutoRefresh()}},[oe,w]);const ye=async U=>{const Y=String(Je[U]||"").trim();if(!Y){Ce({type:"error",text:"Cole a chave sk-... do grupo antes de salvar."});return}O(U);try{t.host&&t.host.spawn&&await t.host.spawn("python",{args:[`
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
`,U,Y]}),Ee(ue=>{const xe={...ue};return delete xe[U],xe});const X=await oe.notifyKeyChanged();X.banner?Ce({type:"success",text:X.banner}):Ce({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(X){Ce({type:"error",text:`Erro ao salvar chave local: ${X?.message||"falha desconhecida"}`})}finally{O(null)}},Ie=n.useMemo(()=>Array.isArray(ve.data)&&ve.data.length>0?ve.data:Sr(),[ve.data]),he=n.useMemo(()=>Nr(Ie),[Ie]),nt=n.useMemo(()=>Ie.some(U=>U.isOfflineFallback),[Ie]),ct=n.useMemo(()=>Xi(t,he),[he]),ut=n.useMemo(()=>dl(t),[]),jt=n.useMemo(()=>As(t,he),[he]),St=n.useMemo(()=>sl(t,he),[he]),Lt=n.useMemo(()=>Js(n),[]),He=n.useMemo(()=>xl(t),[]),It=n.useMemo(()=>_d(t),[]),Wt=n.useMemo(()=>pd(t),[]);n.useEffect(()=>{w&&Io(t).then(U=>{if(U&&typeof U=="object"){const Y=Object.keys(U.open_circuits||{}).length+Object.keys(U.open_provider_circuits||{}).length;D({ok:!!U.online,status:U.online?"online":"offline",openCircuits:Y})}}).catch(()=>{})},[w]),n.useEffect(()=>{Yt(t).then(U=>{tt(U.byModel),Oe(U.sampleSize)}).catch(()=>{})},[M.length]),n.useEffect(()=>{if(!w||j!=="agents")return;let U=!1;return(async()=>{const Y=h&&h!=="connected"?h:await xa(t).catch(()=>null)||"";if(!Y||U)return;const X=await Ns(t,{token:Y});!U&&X&&typeof X=="object"&&$(X)})().catch(()=>{}),()=>{U=!0}},[w,h,j]);const G=n.useMemo(()=>ea({catalogModels:M,groups:he,usageByModel:Ve,usageSampleSize:dt,liveProbes:Q,disabledModels:F,tier:"geral",policy:fa(),vipPolicy:te,qualityBench:Te,quarantines:re}),[M,he,Ve,dt,Q,F,te,Te,re]),$e=U=>{fe(U),Xa(t,U,F)};n.useEffect(()=>{Xa(t,te,F)},[F]);const Be=(U,Y)=>{const X=zo(te,U,Y);if($e(X),Y!=="blocked"&&F.includes(U)){const ue=F.filter(xe=>xe!==U);K(ue);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ue))}catch{}}Ce({type:"info",text:Y==="vip"?`${U} travado como VIP (exclusivo Iris e Conselho).`:Y==="blocked"?`${U} bloqueado para roteamento autom\xE1tico.`:`${U} liberado no pool Auto dos agentes.`})},Ae=()=>{const U=Tn(te,M);$e(U),Ce({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},ht=U=>{const Y=Fo(te,U);$e(Y)},Xe=async(U,Y,X="manual")=>{const ue=await po(t,he,{agentKeyOrName:U,errorText:Y,trigger:X,rankingSnapshot:G,vipPolicy:te,qualityBench:Te,disabledModels:F,wakeAfter:z.wakeOnFailover,notify:z.notifyOnFailover});Pe(qt()),Re(co()),Ce({type:ue.applied?"success":"error",text:ue.applied?`Failover: ${ue.agentName} (${ue.fromModel||"anterior"} \u2192 ${ue.toModel})`:ue.note||`N\xE3o foi poss\xEDvel trocar ${ue.agentName}.`})};n.useEffect(()=>{const U=Y=>{const X=Y?.detail;Pe(qt()),Re(co()),X!=null&&X.applied&&X!=null&&X.agentName&&Ce({type:"success",text:`Autopiloto: ${X.agentName} (${X.fromModel||"anterior"} \u2192 ${X.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",U)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",U)}catch{}}},[]);const We=n.useMemo(()=>{var U,Y;try{const X=((Y=(U=t?.agents)==null?void 0:U.snapshot)==null?void 0:Y.call(U))||{},ue=new Set;for(const xe of[X.agents,X.running])if(Array.isArray(xe))for(const _e of xe)_e!=null&&_e.key&&ue.add(String(_e.key));return ue.size}catch{return 0}},[j,M.length]),[it,ii]=n.useState("all"),[A,ae]=n.useState("all"),[ge,Se]=n.useState(!1),[we,ze]=n.useState(!1),[Ze,Ka]=n.useState(""),[ca,si]=n.useState(15),[Ma,xn]=n.useState(1),[kn,li]=n.useState(!1),[Co,wn]=n.useState(!1),[Va,Ce]=n.useState(null),[bp,Td]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[xp,kp]=n.useState(null),Mo=async U=>{var Y,X,ue,xe;let _e=U.trim();if(!_e||_e==="connected")return;const De=Ut(t),at=await Ga(t).catch(()=>({})),pt=async ke=>{if(Ft(ke)){const $t=Pt(t,{getToken:async()=>await De.getAccessToken()||ke,sessionManager:De,userAgent:"BuzzDesktop/2.3"}),[pa,Nn,To]=await Promise.all([$t.getProfile(),$t.getDashboard(),Cr(t,{getToken:async()=>await De.getAccessToken()||ke,localKeys:at,preferMcp:!0})]);return{profRes:pa,dashRes:Nn,groupsRes:To}}const qe=ba(t,{getToken:()=>ke,userAgent:"BuzzDesktop/2.3"}),[Me,Ne,Ye]=await Promise.all([qe.getUserProfile(),qe.getDashboardStats(),Cr(t,{getToken:()=>ke,localKeys:at})]);return{profRes:Me,dashRes:Ne,groupsRes:Ye}};try{let{profRes:ke,dashRes:qe,groupsRes:Me}=await pt(_e);if(Ft(_e)){const Ne=await De.getAccessToken().catch(()=>null);Ne&&Ne!==_e&&g(Ne)}else if(((Y=ke.error)==null?void 0:Y.http_status)===401||((X=qe.error)==null?void 0:X.http_status)===401||((ue=Me.error)==null?void 0:ue.http_status)===401){const Ne=await d(!0).catch(()=>null);if(Ne&&Ne!==_e){_e=Ne,g(Ne);const Ye=await pt(_e);ke=Ye.profRes,qe=Ye.dashRes,Me=Ye.groupsRes}}if(N(ke),x(qe),Le(Me),Array.isArray(Me.data)&&Me.data.length>0&&ri(Me.data),ke.status==="live"&&ke.data){const Ne={...typeof ke.data.id=="number"?{id:ke.data.id}:{},...ke.data.username?{username:ke.data.username}:{},...ke.data.email?{email:ke.data.email}:{}};(Ne.username||Ne.email||Ne.id!==void 0)&&(C(Ye=>({...Ye||{},...Ne})),De.saveAccountIdentity(ke.data).catch(()=>{}))}if(De.getState().expired&&Ce({type:"error",text:aa}),qe.status==="live"&&qe.data)try{(xe=t.host)!=null&&xe.writeFile&&t.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:qe.fetched_at||new Date().toISOString(),...qe.data},null,2))}catch{}}catch(ke){const qe=ke!=null&&ke.message?String(ke.message):"falha inesperada ao consultar telemetria";N(Me=>Me.data&&Me.fetched_at?{...Me,status:"stale",error:{http_status:null,message:qe}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:qe}}),x(Me=>Me.data&&Me.fetched_at?{...Me,status:"stale",error:{http_status:null,message:qe}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:qe}})}};n.useEffect(()=>{if(!w)return;M.length===0&&Ao();const U=Ut(t);let Y=!1;return(async()=>{const X=await U.getSavedAccount().catch(()=>null);!Y&&X&&C(X);const ue=await U.getAccessTokenResult().catch(()=>null);if(Y)return;if(ue!=null&&ue.account&&C(ue.account),ue!=null&&ue.expired){Ce({type:"error",text:aa});return}const xe=ue?.token||(h&&h!=="connected"?h:null);xe&&(g(xe),Mo(xe))})().catch(()=>{}),()=>{Y=!0}},[w]);const Id=async()=>{P(!0),Ce({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{t.host&&t.host.spawn&&(await t.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:U=>{const Y=U.split(`
`);for(const X of Y)if(X.trim())try{const ue=JSON.parse(X.trim());ue.type==="auth_url_ready"&&ue.auth_url?(I(ue.auth_url),Ce({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):ue.type==="authorized"&&ue.token&&(g(ue.token),Ut(t).syncAuthorizedSession({access_token:ue.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),S(!0),P(!1),Ce({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),Mo(ue.token),oe.notifyKeyChanged())}catch{}}})).exited.then(async U=>{if(P(!1),U===0)try{const Y=Ut(t);Y.reset();const X=await Y.getAccessTokenResult();if(X.account&&C(X.account),X.token){g(X.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),S(!0),Mo(X.token),oe.notifyKeyChanged()}}catch{}})}catch(U){P(!1),Ce({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${U.message}`})}},$d=async()=>{const U=q||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(U))try{t.host&&t.host.spawn&&await t.host.spawn("open",{args:[U]})}catch{window.open(U,"_blank")}},zd=async()=>{const U=q||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(U),Ce({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Ce({type:"info",text:`Copie manualmente: ${U}`})}},Fd=async()=>{const U=E.trim();if(!U){Ce({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}g(U),await Ut(t).syncAuthorizedSession({access_token:U,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),S(!0),Mo(U),oe.notifyKeyChanged(),Ce({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),M.length===0&&Ao()},Pd=()=>{ps(t),g(""),C(null),S(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Ce({type:"info",text:"Desconectado do NexusMind Gateway."})},Ao=async()=>{li(!0);const U=await Ga(t).catch(()=>({})),Y=[];for(const X of Ie){const ue=X.defaultKey||U[X.id]||await ua(t,X.id);ue&&Y.push({gid:X.id,key:ue,baseUrl:`${ot}/models`})}Ce({type:"info",text:`Consultando cat\xE1logo de modelos em tempo real nos ${Y.length} grupos ativos da conta...`});try{const X=new Map,ue=Y.map(async({gid:_e,key:De,baseUrl:at})=>{try{const pt=await t.host.request({url:at,method:"GET",headers:{Authorization:`Bearer ${De}`,"User-Agent":"BuzzDesktop/2.3"},timeoutMs:14e3});if(pt.status===200){const ke=JSON.parse(pt.body).data||[];for(const qe of ke){const Me=qe.id;if(Me)if(!X.has(Me))X.set(Me,{...qe,groups:[_e],primaryGroup:_e});else{const Ne=X.get(Me);Ne.groups.includes(_e)||Ne.groups.push(_e)}}}}catch(pt){console.warn(`Erro ao puxar grupo ${_e}:`,pt)}});await Promise.all(ue);const xe=Array.from(X.values()).sort((_e,De)=>(_e.id||"").localeCompare(De.id||""));if(xe.length>0)W(xe),localStorage.setItem("nexusmind_cached_models",JSON.stringify(xe)),Ce({type:"success",text:`${xe.length} modelos recuperados dos ${Y.length} grupos ativos da conta com sucesso!`});else throw new Error("Nenhum modelo foi retornado pelos provedores ativos.")}catch(X){Ce({type:"error",text:`Erro ao buscar modelos do NexusMind: ${X.message}`})}finally{li(!1)}},di=U=>{var Y,X;if(it!=="all"&&it in he&&U.includes(it))return it;const ue=U.find(_e=>{var De;return(De=he[_e])==null?void 0:De.enabled});return ue||U.find(_e=>_e in he)||((Y=Ie.find(_e=>_e.enabled))==null?void 0:Y.id)||((X=Ie[0])==null?void 0:X.id)||"nexusmind_openai"},_n=async U=>{var Y;if(Do(U)){B(Ne=>({...Ne,[U]:{status:"testing"}}));const Me=await yi(t,U);Me.ok?B(Ne=>({...Ne,[U]:{status:"ok",latency:Me.latencyMs}})):B(Ne=>({...Ne,[U]:{status:"error",errorMsg:Me.error||`HTTP ${Me.status||"ERR"}`,latency:Me.latencyMs}}));return}const X=M.find(Me=>Me.id===U),ue=Ht(X||U,he),xe=di(ue),_e=he[xe],De=_e?.defaultKey||await ua(t,xe),at=_e?.platformKey==="anthropic"||xe==="nexusmind_anthropic",pt=at?`${Mt}/v1/messages`:`${ot}/chat/completions`,ke=at?{"x-api-key":De,Authorization:`Bearer ${De}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${De}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};B(Me=>({...Me,[U]:{status:"testing"}}));const qe=Date.now();try{const Me=await t.host.request({url:pt,method:"POST",headers:ke,body:JSON.stringify({model:U,messages:[{role:"user",content:"oi"}],max_tokens:at?16:5}),timeoutMs:14e3}),Ne=Date.now()-qe;if(Me.status===200)B(Ye=>({...Ye,[U]:{status:"ok",latency:Ne}}));else{let Ye=`Status ${Me.status}`;try{const $t=JSON.parse(Me.body),pa=((Y=$t.error)==null?void 0:Y.message)||$t.message;pa&&(Ye=`HTTP ${Me.status}: ${pa}`)}catch{}B($t=>({...$t,[U]:{status:"error",errorMsg:Ye,latency:Ne}}))}}catch(Me){const Ne=Date.now()-qe;B(Ye=>({...Ye,[U]:{status:"error",errorMsg:Me.message,latency:Ne}}))}},ui=async U=>{const Y=M.find(_e=>_e.id===U),X=Ht(Y||U,he),ue=di(X);ne(_e=>({..._e,[U]:{status:"testing"}}));const xe=await Zd(t,U,ue);if(xe.ok&&xe.evalApproved){ne(De=>({...De,[U]:{status:"approved",score:xe.evalScore,latencyMs:xe.latencyMs,qualifiedTiers:xe.qualifiedTiers,error:null}})),B(De=>({...De,[U]:{status:"ok",latency:xe.latencyMs??void 0}}));const _e=xe.qualifiedTiers.length>0?` Entrou nos Tiers: ${xe.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Ce({type:"success",text:`${U} qualificado com ${xe.evalScore} pts (${xe.latencyMs??"-"}ms).${_e}`})}else{const _e=xe.error||(xe.online?xe.toolCallOk?`score ${xe.evalScore} < 70`:"falhou em tool-calling/schema":"offline");ne(De=>({...De,[U]:{status:"rejected",score:xe.evalScore,latencyMs:xe.latencyMs,qualifiedTiers:[],error:_e}})),xe.online||B(De=>({...De,[U]:{status:"error",errorMsg:_e,latency:xe.latencyMs??void 0}})),Ce({type:"error",text:`${U} n\xE3o qualificado para Tier: ${_e}.`})}},Ld=async U=>{const Y=Array.isArray(U)?U.filter(X=>X&&!F.includes(X)):pi.filter(X=>!F.includes(X.id)).map(X=>X.id);if(Y.length!==0){Ce({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${Y.length} modelo(s) vis\xEDveis...`});for(const X of Y)await ui(X);Ce({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${Y.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},Ed=async U=>{const Y=Array.isArray(U)?U.filter(X=>X&&!F.includes(X)):pi.filter(X=>!F.includes(X.id)).map(X=>X.id);if(Y.length!==0){Ce({type:"info",text:`Executando healthcheck em lote para ${Y.length} modelos vis\xEDveis...`});for(const X of Y)await _n(X);Ce({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},Dd=()=>{const U=Object.entries(Q).filter(([X,ue])=>ue.status==="error").map(([X])=>X);if(U.length===0){Ce({type:"info",text:"Nenhum modelo com erro identificado nos testes recentes."});return}const Y=Array.from(new Set([...F,...U]));K(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y)),Ce({type:"success",text:`${U.length} modelo(s) indispon\xEDvel(is) foram desativados do cat\xE1logo local.`})},Od=U=>{let Y;F.includes(U)?Y=F.filter(X=>X!==U):Y=[...F,U],K(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y))},Ud=U=>{const Y=new Set(Array.isArray(U)?U.filter(Boolean):Ha.map(ue=>ue.id));if(Y.size===0)return;const X=F.filter(ue=>!Y.has(ue));K(X),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(X)),Ce({type:"success",text:`${Y.size} modelo(s) filtrado(s) ativados em massa.`})},qd=U=>{const Y=(Array.isArray(U)?U:Ha.map(ue=>ue.id)).filter(Boolean);if(Y.length===0)return;const X=Array.from(new Set([...F,...Y]));K(X),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(X)),Ce({type:"info",text:`${Y.length} modelo(s) filtrado(s) desativados em massa.`})},Rd=()=>{const U=M.map(X=>X.id).filter(X=>{const ue=String(X||"").toLowerCase();return ue.includes(":free")||ue.includes("-free")||ue.endsWith("free")});if(U.length===0)return;const Y=Array.from(new Set([...F,...U]));K(Y),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Y)),Ce({type:"info",text:`${U.length} modelo(s) :free desativados em massa.`})},ci=async()=>{var U,Y,X,ue;wn(!0),Ce({type:"info",text:"Sincronizando cat\xE1logo din\xE2mico e modelos validados com Goose e Pi..."});try{const xe=await oe.sync({force:!0,reason:"manual"});if(xe.snapshot&&xe.status!=="error"){be(xe.snapshot),xe.banner?Ce({type:"success",text:xe.banner}):xe.unchanged?Ce({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Ce({type:"success",text:"Cat\xE1logo sincronizado com Goose e Pi."}),wn(!1);return}const _e=await Ga(t).catch(()=>({})),De=Object.values(Nl(Ie)),at={};for(const Fe of Ie)at[Fe.id]=Fe.defaultKey||_e[Fe.id]||await ua(t,Fe.id);at.nexusmind_openai&&!De.some(Fe=>Fe.id==="nexusmind_responses")&&(De.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:`${Mt}/responses`,display_name:"NexusMind Responses",description:"OpenAI Responses API e WebSocket streaming via NexusMind",default_ctx:131072,default_out:8192,default_model:"gpt-5",pi_api:"openai-compatible",pi_baseUrl:`${Mt}/responses`,platform:"openai",rate_multiplier:1,enabled:!0}),at.nexusmind_responses=at.nexusmind_openai);const pt=new Set,ke=new Set;if(typeof((U=t?.host)==null?void 0:U.readFile)=="function")for(const Fe of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const Ke=await t.host.readFile(Fe);if(!Ke)continue;const ft=typeof Ke=="string"?Ke:new TextDecoder().decode(Ke),ma=JSON.parse(ft);if(Array.isArray(ma?.models)){for(const Qt of ma.models){const Qa=String(Qt?.model||"").trim().toLowerCase();Qa&&(Qt.policyState==="blocked"||Qt.online===!1?ke.add(Qa):Qt.evalApproved&&Qt.online&&pt.add(Qa))}break}}catch{}const qe=new Set(pt),Me=new Set(ke);for(const[Fe,Ke]of Object.entries(Te||{})){const ft=String(Fe||"").trim().toLowerCase();ft&&(Ke!=null&&Ke.online&&Ke!=null&&Ke.toolCallOk?qe.add(ft):Ke&&(!Ke.online||Ke.toolCallOk===!1)&&Me.add(ft))}for(const[Fe,Ke]of Object.entries(Q||{})){const ft=String(Fe||"").trim().toLowerCase();ft&&(Ke?.status==="ok"?qe.add(ft):Ke?.status==="error"&&Me.add(ft))}const Ne={};for(const Fe of De)Ne[Fe.id]=[];const Ye=new Set;for(const Fe of M)Fe!=null&&Fe.id&&Ye.add(String(Fe.id));for(const Fe of Object.keys(Te||{}))Ye.add(Fe);for(const Fe of Object.keys(Q||{}))Ye.add(Fe);for(const Fe of pt){const Ke=((Y=M.find(ft=>String(ft?.id||"").toLowerCase()===Fe))==null?void 0:Y.id)||Fe;Ye.add(Ke)}for(const Fe of Ye){if(!Fe||F.includes(Fe)||mt(Fe))continue;const Ke=Fe.toLowerCase();if(Me.has(Ke))continue;const ft=M.find(Jt=>Jt?.id===Fe)||{id:Fe},ma=Ht(ft,he),Qt=ma[0];if(ga(Fe,Qt,te,F)==="blocked")continue;const Qa=ma.some(Jt=>{var fi;return((fi=he[Jt])==null?void 0:fi.platformKey)==="gemini"});if(!(qe.size>0&&!qe.has(Ke)&&!Qa))for(const Jt of ma)Ne[Jt]&&!Ne[Jt].includes(Fe)&&Ne[Jt].push(Fe)}for(const Fe of De)(!Ne[Fe.id]||Ne[Fe.id].length===0)&&(Ne[Fe.id]=[Fe.default_model]);let $t={byModel:{},sampleSize:0};try{$t=await Yt(t)}catch{}const pa=Sd({groupModelsMap:Ne,groups:he,catalogModels:M,usageByModel:$t.byModel,usageSampleSize:$t.sampleSize,liveProbes:Q,limit:yn}),Nn=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify({effectiveKeys:at,providers:De,groupModels:Ne,gooseModels:pa}))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;t.host&&t.host.spawn&&(await(await t.host.spawn("python",{args:[Nn]})).exited,await hi(t).catch(()=>{}));const To=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Td(To),localStorage.setItem("nexusmind_last_sync_time",To);const mi=M.filter(Fe=>!F.includes(Fe.id)).length,gi=Object.values(pa).reduce((Fe,Ke)=>Fe+Ke.length,0);Ce({type:"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${De.length} provedores)! Goose: ${gi} modelos (top ${yn} por provedor). Pi: ${mi} ativos (${F.length} desativados expurgados).`});try{(ue=(X=t?.notifications)==null?void 0:X.notify)==null||ue.call(X,{title:"NexusMind Gateway",body:`Sincronizado (${De.length} provedores): ${gi} modelos no Goose e ${mi} ativos no Pi.`})}catch{}}catch(xe){Ce({type:"error",text:`Erro ao sincronizar com Buzz: ${xe.message}`})}finally{wn(!1)}};n.useMemo(()=>{const U={all:M.length};for(const Y of Ie)U[Y.id]=0;for(const Y of M){const X=Ht(Y,he);for(const ue of X)U[ue]=(U[ue]??0)+1}return U},[M,Ie,he]),n.useMemo(()=>{const U=M.filter(_e=>!(it!=="all"&&!Ht(_e).includes(it)));let Y=0,X=0,ue=0,xe=0;for(const _e of U){const De=_e.id||"";F.includes(De)?X++:Y++;const at=Q[De];at?.status==="ok"?ue++:at?.status==="error"&&xe++}return{all:U.length,active:Y,disabled:X,online:ue,error:xe}},[M,it,F,Q]);const Ha=n.useMemo(()=>M.filter(U=>{var Y;const X=U.id||"",ue=X.toLowerCase();if(it!=="all"&&!Ht(U).includes(it))return!1;const xe=F.includes(X),_e=(Y=Q[X])==null?void 0:Y.status;return!(A==="active"&&xe||A==="disabled"&&!xe||A==="online"&&_e!=="ok"||A==="error"&&_e!=="error"||ge&&!ue.includes(":free")&&!ue.includes("free")||we&&!ue.includes("reasoning")&&!ue.includes("think")&&!ue.includes("r1")&&!ue.includes("luna")||Ze.trim()&&!ue.includes(Ze.trim().toLowerCase()))}),[M,it,A,F,Q,ge,we,Ze]),Sn=ca===0?1:Math.max(1,Math.ceil(Ha.length/(ca||15)));n.useEffect(()=>{Ma>Sn&&xn(Sn)},[Sn,Ma]);const pi=ca===0?Ha:Ha.slice((Ma-1)*ca,Ma*ca);if(b){const U=()=>{var Y,X;try{if((Y=t.navigation)!=null&&Y.open){t.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((X=t.navigation)!=null&&X.navigate){t.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},oi),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},Wa.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Hn(T,y)} \xB7 ${T&&typeof T.balance=="number"?`$${T.balance.toFixed(2)}${f.status==="stale"?` (${jn(f)})`:""}`:jn(f)} \xB7 ${M.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:U},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:Ao,disabled:kn},kn?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:ci,disabled:Co},Co?"Sincronizando...":"Sincronizar no Buzz")))}const Bd=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},Wa.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Id,disabled:k,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},Wa.plug({h:r,width:15,height:15}),k?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:$d,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Wa.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:zd,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Wa.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:E,onChange:U=>L(U.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Fd,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},oi),w?r("div",{className:"nm-container"},(()=>{const U=M.filter(ke=>!F.includes(ke.id)).length,Y=js({activeModelsCount:U,agentsCount:We,devShowcaseEnabled:J}),X=Os({routerHealth:ie,profileStatus:f.status,dashboardStatus:_.status,modelsCount:M.length}),ue=async()=>{try{if(t.host&&t.host.spawn){await t.host.spawn("open",{args:[tn]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(tn,"_blank")}catch{}},xe=Hn(T,y),_e=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:xe},xe,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:Pd,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:ue,title:`Abrir recarga (${tn})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:ci,disabled:Co},Wa.sync({h:r,width:13,height:13}),Co?"Sincronizando...":"Sincronizar modelos")),De=(le?.groups||[]).filter(ke=>ke.needs_key_paste),at=Va||De.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},Va?r("div",{className:"nm-status-banner",role:"status","data-tone":Va.type==="success"?"ok":Va.type==="error"?"danger":"info"},r("span",null,Va.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Ce(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...De.map(ke=>r("div",{key:`missing-secret-${ke.id}`,className:"nm-status-banner",role:"status","data-tone":"warn"},r("span",null,`${ke.name}: ${ke.warning||ln}`),r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("input",{type:"password",placeholder:"Colar chave sk-... (uma vez)",value:Je[ke.provider_id]||"",onChange:qe=>Ee(Me=>{var Ne;return{...Me,[ke.provider_id]:((Ne=qe?.target)==null?void 0:Ne.value)??""}}),style:{width:"200px",padding:"4px 8px",fontSize:"12px"}}),r("button",{type:"button",disabled:H===ke.provider_id,onClick:()=>void ye(ke.provider_id),style:{padding:"4px 10px",fontSize:"12px"}},H===ke.provider_id?"Salvando...":"Salvar chave"))))):null,pt=j==="overview"?r(me,{token:h!=="connected"?h:"",loadToken:()=>xa(t),catalogSnapshot:le}):j==="showcase"&&J?r(Lt,{hostUI:ee}):j==="routing"?r(pe,{hostUI:ee,quarantinesCount:Object.keys(re).length,rankingElement:r(ct,{models:M,disabledModels:F,modelTests:Q,onTestSingleModel:_n,onNotify:Ce,vipPolicy:te,onSetModelAccessMode:Be,onQuickProtectVips:Ae,qualityBench:Te,onUpdateQualityBench:Ge,quarantines:re,hostUI:ee}),routerElement:r(ut,{models:M,onNotify:Ce,hostUI:ee}),autopilotElement:r(St,{models:M,disabledModels:F,vipPolicy:te,onUpdateVipPolicy:$e,autopilotCfg:z,onUpdateAutopilotCfg:ke=>{V(ke),nc(ke)},quarantines:re,onRefreshQuarantines:()=>Pe(qt()),qualityBench:Te,onUpdateQualityBench:Ge,failoverLog:je,onRefreshFailoverLog:()=>Re(co()),rankingSnapshot:G,onNotify:Ce,hostUI:ee})}):j==="usage"?r(It,{token:h!=="connected"?h:"",loadToken:()=>xa(t),hostUI:ee,onNotify:ke=>Ce({type:"info",text:ke})}):j==="quality"?r(He,{token:h!=="connected"?h:"",loadToken:()=>xa(t),qualityBench:Te,onNotify:Ce,onMeasureNow:async ke=>{const qe=(G?.models||[]).filter(Ne=>!Ne.isDisabled).slice(0,8).map(Ne=>({model:Ne.model,group:he[Ne.group]||Ie[0]}));if(qe.length===0)return;ke(`Medindo 0/${qe.length}...`);const Me=await eo(t,qe,(Ne,Ye)=>ke(`Medindo ${Ne}/${Ye}...`));Ge(Me),Ce({type:"success",text:`Medi\xE7\xE3o conclu\xEDda para ${qe.length} modelos.`})}}):j==="agents"?r(jt,{models:M,disabledModels:F,modelTests:Q,onNotify:Ce,vipPolicy:te,onToggleVipAgent:ht,onFailoverAgent:ke=>Xe(ke,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:lt,hostUI:ee,renderModelMark:(ke,qe)=>et(n,{model:ke,groupId:qe,size:16,hostUI:ee})}):r(Wt,{models:M,disabledModels:F,activeGroups:Ie,activeGroupsMap:he,isOfflineGroups:nt,getModelGroups:Ht,modelTests:Q,modelQualifications:Z,qualityBench:Te,quarantines:re,vipPolicy:te,usageByModelCache:Ve,loadingCatalog:kn,token:h!=="connected"?h:"",loadToken:()=>xa(t),hostUI:ee,onToggleModel:Od,onTestSingleModel:_n,onQualifySingleModel:ui,onSetModelAccessMode:Be,onEnableFilteredBulk:Ud,onDisableFilteredBulk:qd,onDisableFreeBulk:Rd,onBatchTestVisible:Ed,onBatchQualifyVisible:Ld,onQuickProtectVips:Ae,onBatchDisableUnavailable:Dd,onPullModels:Ao});return qs(n,{title:"NexusMind",icon:"N",statusBadge:Us(n,X),tabs:Y,activeTab:j,onTabChange:ke=>ce(ke),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:_e,banner:at,hostUI:ee,children:pt})})()):r("div",{className:"nm-container"},Bd()))}t.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:vp,component:function(){return r(i,{isSettingsCard:!1})}}),t.settingsCards&&t.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const l=new Set,u=new Set,s=async(b,h,g,w)=>{const S=String(b||"").trim().toLowerCase();if(!(!S||u.has(S))){u.add(S);try{const f=en(),N=Xt(),_=Aa();let x=[],y=[];try{const P=localStorage.getItem("nexusmind_cached_models");P&&(x=JSON.parse(P));const q=localStorage.getItem("nexusmind_disabled_models");q&&(y=JSON.parse(q))}catch{}const C=await Yt(t).catch(()=>({byModel:{},sampleSize:0})),T=Tt(),k=ea({catalogModels:x,groups:T,usageByModel:C.byModel,usageSampleSize:C.sampleSize,disabledModels:y,tier:"geral",policy:fa(),vipPolicy:N,qualityBench:_,quarantines:qt()});await po(t,T,{agentKeyOrName:b,errorText:h,httpStatus:w,trigger:g,rankingSnapshot:k,vipPolicy:N,qualityBench:_,disabledModels:y,wakeAfter:f.wakeOnFailover,notify:f.notifyOnFailover})}catch(f){console.warn("[NEXUSMIND] Falha no failover em background:",f)}finally{u.delete(S)}}},c=b=>{const h=b?.detail||b||{},g=h.agentKey||h.agente||h.agentName||h.agent_pubkey;if(!g)return;const w=Number(h.httpStatus??h.status??h.statusCode),S=Number.isFinite(w)&&w>=100&&w<=599?w:void 0;s(String(g),String(h.error||h.reason||"orgfy.failover.requested"),"orgfy_event",S)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const b=t?.events||t?.bus;typeof b?.on=="function"&&b.on("orgfy.failover.requested",c)}catch{}let m=null;(()=>{m&&clearInterval(m);const b=en(),h=Math.max(5,b.pollIntervalSec||12)*1e3;m=setInterval(()=>{if(!en().enabled)return;const g=Ds(t);for(const w of g)l.has(w.signature)||(l.add(w.signature),s(w.agentKey,w.errorText,"watchdog"))},h),typeof m?.unref=="function"&&m.unref()})(),typeof t?.on=="function"&&t.on("dispose",()=>{m&&(clearInterval(m),m=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const b=t?.events||t?.bus;typeof b?.off=="function"&&b.off("orgfy.failover.requested",c)}catch{}});const p=async(b,h,g=1e4)=>{var w;if(!((w=t?.host)!=null&&w.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const S=performance.now(),f=await t.host.request({url:b,method:"GET",headers:{Authorization:`Bearer ${h}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:g}),N=Math.round(performance.now()-S);let _=null;try{_=f.body?JSON.parse(f.body):null}catch{_=null}return{status:f.status,body:f.body,json:_,latencyMs:N}},d=async(b=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Ut(t).getAccessToken({force:b})},v=async()=>{const b=Ut(t);let h=await d(!1);if(!h)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:b.getState().expired?aa:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const g=async S=>{var f,N,_;const x=performance.now(),y=Ft(S)?await Pt(t,{getToken:()=>S,sessionManager:b,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await ba(t,{getToken:()=>S,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),C=Math.round(performance.now()-x);if(y.status==="live"&&y.data){const T=y.data,k=typeof T.balance=="number"?T.balance:null;return{status:k!==null?"active":"partial",source:y.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:C,balanceUsd:k,currency:"USD",accountHolder:T.username||T.email||null,role:T.role||null}}return{status:((f=y.error)==null?void 0:f.http_status)===401?"unauthorized":"error",httpStatus:((N=y.error)==null?void 0:N.http_status)??null,error:((_=y.error)==null?void 0:_.message)||"Erro ao consultar perfil"}};let w=await g(h);if(!Ft(h)&&(!w||w.httpStatus===401)){const S=await d(!0);S&&S!==h&&(h=S,w=await g(h))}return w&&(w.status==="active"||w.status==="partial")?w:{status:"unavailable",source:"live_api_error",httpStatus:w?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:w?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((e=t.decisions)!=null&&e.registerProvider)try{const b=t.decisions.registerProvider(Pi(t,Tt()));t.on&&typeof b=="function"&&t.on("dispose",()=>{try{b()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(b){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",b)}if((a=t.agents)!=null&&a.addInstructions)try{t.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(b){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",b)}if((o=t.agents)!=null&&o.addTool)try{t.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(b,h,g)=>{const w=g?.group||"all",S=Tt(),f=Object.entries(S).filter(([k,P])=>w==="all"||k===w||P.platformKey===w),N={},_=new Map;await Promise.all(f.map(async([k,P])=>{var q,I,E,L;const M=performance.now(),W=P.defaultKey||await ua(t,P.id||k);if(!W){N[k]={status:"disabled",reason:P.disabledReason||"Sem chave ativa configurada"};return}try{const F=await p(`${ot}/models`,W,1e4);if(F.status<200||F.status>=300){const Q=((I=(q=F.json)==null?void 0:q.error)==null?void 0:I.message)||((E=F.json)==null?void 0:E.message)||`HTTP ${F.status}`;N[k]={status:"error",httpStatus:F.status,error:Q,latencyMs:F.latencyMs};return}const K=Array.isArray((L=F.json)==null?void 0:L.data)?F.json.data:[];N[k]={status:"operational",httpStatus:F.status,latencyMs:F.latencyMs,totalModels:K.length};for(const Q of K){const B=Q?.id;if(!B)continue;const Z=_.get(B);Z?(Z.groups.includes(k)||Z.groups.push(k),Z.latencyMs=Math.min(Z.latencyMs,F.latencyMs)):_.set(B,{id:B,displayName:Q.display_name||B,group:k,groups:[k],platform:P.platformKey,baseUrl:ot,status:"active",latencyMs:F.latencyMs,createdAt:Q.created_at??Q.created??null})}}catch(F){const K=Math.round(performance.now()-M);N[k]={status:"error",httpStatus:null,error:F?.message||String(F),latencyMs:K}}}));const x=Array.from(_.values()).sort((k,P)=>k.id.localeCompare(P.id)),y=Object.values(N),C=y.some(k=>k.status==="error"),T=y.length===0||y.every(k=>k.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:T?"error":C?"degraded":"operational",filter:w,totalGroups:f.length,groups:N,totalModels:x.length,models:x},null,2)}}),t.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(b,h)=>{const g=Tt(),w={};let S=0,f=0;const[,N]=await Promise.all([Promise.all(Object.entries(g).map(async([C,T])=>{var k,P,q,I;const E=performance.now(),L=T.defaultKey||await ua(t,T.id||C);if(!L){w[C]={groupName:T.groupName,platform:T.platformKey,status:"disabled",reason:T.disabledReason||"Sem chave ativa configurada"};return}try{const M=await p(`${ot}/models`,L,1e4);if(M.status>=200&&M.status<300){const W=Array.isArray((k=M.json)==null?void 0:k.data)?M.json.data.length:0;w[C]={groupName:T.groupName,platform:T.platformKey,status:"operational",httpStatus:M.status,latencyMs:M.latencyMs,activeModels:W,defaultModel:T.defaultModel},S+=M.latencyMs,f++}else{const W=((q=(P=M.json)==null?void 0:P.error)==null?void 0:q.message)||((I=M.json)==null?void 0:I.message)||`HTTP ${M.status}`;w[C]={groupName:T.groupName,platform:T.platformKey,status:"error",httpStatus:M.status,error:W,latencyMs:M.latencyMs}}}catch(M){const W=Math.round(performance.now()-E);w[C]={groupName:T.groupName,platform:T.platformKey,status:"offline",httpStatus:null,error:M?.message||String(M),latencyMs:W}}})),v()]),_=f>0,x=f>0?Math.round(S/f):null,y=f===Object.keys(g).length?"operational":f>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:_,status:y,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:x,activeGroupsCount:`${f}/${Object.keys(g).length}`,groups:w,syncedWithHarness:!0,quota:N},null,2)}}),t.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(b,h,g)=>{const w=await Za(t,Tt(),{tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free),avoid_free:g?.avoid_free!==!1,max_probes:typeof g?.max_probes=="number"?g.max_probes:void 0});return JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(b,h,g)=>{const w=await $i(t,Tt(),{agente:String(g?.agente||""),tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free)});return JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(b,h,g)=>{const w=g?.tier||"geral",S=g?.avoid_free!==!1,f=Math.max(1,Math.min(50,Number(g?.limit||15))),N=await Yt(t),_={},x=Tt();if(g!=null&&g.live_probe){const k=await Za(t,x,{tier:w==="geral"?"tier2_balanced":w,avoid_free:S,max_probes:6});for(const P of k.ranking)_[P.model]={status:P.online?"ok":"error",latency:P.latencyMs??void 0,errorMsg:P.error}}let y=[];try{const k=localStorage.getItem("nexusmind_cached_models");k&&(y=JSON.parse(k))}catch{}const C=fa(),T=ea({catalogModels:y,groups:x,usageByModel:N.byModel,usageSampleSize:N.sampleSize,liveProbes:_,tier:w,avoidFree:C.forceFree?!1:S,policy:C});return await zn(t,T),JSON.stringify({...T,models:T.models.slice(0,f)},null,2)}}),t.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(b,h,g)=>{const w=await Yt(t);let S=[];try{const C=localStorage.getItem("nexusmind_cached_models");C&&(S=JSON.parse(C))}catch{}const f=Xt(),N=Aa(),_=Tt(),x=ea({catalogModels:S,groups:_,usageByModel:w.byModel,usageSampleSize:w.sampleSize,tier:"geral",policy:fa(),vipPolicy:f,qualityBench:N,quarantines:qt()}),y=await po(t,_,{agentKeyOrName:String(g?.agente||""),errorText:g!=null&&g.erro?String(g.erro):void 0,trigger:"tool",rankingSnapshot:x,vipPolicy:f,qualityBench:N,wakeAfter:g?.wake!==!1,notify:!0});return JSON.stringify(y,null,2)}}),t.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(b,h,g)=>{const w=Tt(),S=Object.values(w),f=w.nexusmind_openai||S[0]||bn.nexusmind_openai,N=(Array.isArray(g?.modelos)&&g.modelos.length>0?g.modelos.map(String):S.filter(x=>x.enabled!==!1).map(x=>x.defaultModel)).slice(0,8).map(x=>({model:x,group:w[Ht(x)[0]]||f})),_=await eo(t,N);return JSON.stringify({tested:N.length,results:_},null,2)}}),t.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(b,h,g)=>{let w=Xt();return g?.action==="set_model_mode"&&g!=null&&g.model&&g!=null&&g.mode?(w=zo(w,String(g.model),g.mode),await Xa(t,w)):g?.action==="toggle_vip_agent"&&g!=null&&g.agent&&(w=Fo(w,String(g.agent)),await Xa(t,w)),JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(b,h,g)=>{const w=String(g?.action||"status");if(w==="reset_circuits")return JSON.stringify(await vi(t),null,2);if(w==="metrics")return JSON.stringify(await Ja(t),null,2);const[S,f]=await Promise.all([Io(t),Ja(t)]);return JSON.stringify({health:S,metrics:f},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(b){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",b)}}export{qa as ALL_USAGE_TREND_METRICS,Md as ANTHROPIC_ONLY_CLAUDE,Ad as ANTIGRAVITY_ONLY_CLAUDE,Dt as BRAND_DISPLAY_NAMES,bn as CANONICAL_GROUPS,Ml as CATALOG_POLL_INTERVAL_MS,Cl as CATALOG_STALE_MS,cl as CHANNEL_MONITOR_CACHE_PREFIX,ul as CHANNEL_MONITOR_DEFAULT_BASE_URL,pl as CHANNEL_MONITOR_RANGES,Lo as DECISION_CONTEXT_MAX_CHARS,us as DEFAULT_ACCOUNT_LABEL,cn as DEFAULT_MODELS_FILTER_STATE,gr as DEFAULT_PAGE_SIZE,ds as DEFAULT_TOKEN_LIFETIME_SEC,Rs as DEFAULT_WORKSPACE_SECTION,ol as FILTER_BAR_CSS,Xs as FILTER_SEARCH_DEBOUNCE_MS,Mt as GATEWAY_ANTHROPIC_BASE_URL,vo as GATEWAY_GEMINI_NATIVE_BASE_URL,ot as GATEWAY_OPENAI_BASE_URL,yn as GOOSE_MAX_MODELS_PER_GROUP,gp as GOOSE_SECRETS_MERGE_PY,qn as HOST_UI_AUDIT,Oo as ICON_ACTION_CSS,Oi as LOCAL_ROUTER_BASE_URL,Bu as MCP_EMPTY_HEALTH_MESSAGE,wt as MCP_SESSION_EXPIRED_MESSAGE,ln as MISSING_LOCAL_SECRET_WARNING,Hl as MODELS_FILTERS_STORAGE_KEY,Ql as MODELS_METRICS_CACHE_TTL_MS,ed as MODELS_SORT_OPTIONS,Gr as MODELS_TAB_BULK_ACTIONS,cd as MODELS_TAB_CSS,Mr as MODEL_CATALOG_STORAGE_KEY,Bo as NEXUSMIND_API_BASE_URL,ni as NEXUSMIND_AUTH_JSON_PATHS,Bn as NEXUSMIND_CACHE_PREFIX,ms as NEXUSMIND_MCP_API_URL,Lu as NEXUSMIND_MCP_ENDPOINT,tn as NEXUSMIND_RECHARGE_URL,oi as NEXUSMIND_THEME_CSS,ss as OAUTH_TOKEN_URL,Dn as OFFICIAL_ARTWORK,hp as OFFICIAL_ENDPOINTS,Bt as OVERVIEW_SEMANTIC_COLORS,Wl as OVERVIEW_TAB_CSS,Zs as PAGE_SIZE_OPTIONS,Al as PI_RESTART_NOTICE,_l as PLATFORM_PRESENTATION_MAP,ls as PROACTIVE_REFRESH_MARGIN_SEC,Qi as ROUTING_RANKING_CSS,sn as ROUTING_SUBSECTIONS,So as SEMANTIC_HEX_ALLOWLIST,aa as SESSION_EXPIRED_MESSAGE,Vn as SESSION_FILE_PATHS,za as SESSION_ID_PREFIX,ta as UNATTRIBUTED_AGENT,Kr as USAGE_PERIOD_OPTIONS,xi as VIP_TIER_GROUP_MAP,Nr as accountGroupsToMap,qr as aggregateMoneyDistribution,ro as aggregateUsageByAgent,xs as aggregateUsageLogsByApiKey,bs as aggregateUsageLogsByGroup,ys as aggregateUsageLogsByModel,yp as apply,$i as applyBestModelToAgent,Tn as applyQuickVipPreset,Si as applyVipLaddersToControlPlane,Sl as buildAccountGroupsFromApi,bl as buildChannelModelMatrixGrid,Ea as buildChannelMonitorQuery,Xo as buildDailyUsageCacheKey,Nl as buildDynamicSyncProviders,Ll as buildGooseProvidersPayload,Bl as buildGroupHealthRows,ea as buildModelRankingSnapshot,Pl as buildPiCatalogJson,js as buildV3ShellTabs,el as buildVisiblePageNumbers,Dl as catalogGroupsToAccountGroups,va as classifyGatewayError,id as classifyModelCostBucket,rp as clearModelsMetricsCache,Or as computeAverageDailySpend,Ur as computeBalanceRunway,zl as computeCatalogDiff,$r as computeCatalogHash,Ys as computePagination,no as computePercentile,vn as computePeriodDelta,Ca as computeTodayDeltaVsAverage,jr as countActiveSecondaryFacets,mn as countAgentsByModelFromSnapshot,Xn as createAccountSessionManager,sl as createAutopilotFailoverTabComponent,Js as createDevShowcaseTabComponent,Wn as createInitialResourceState,dl as createLocalRouterTabComponent,Ol as createModelCatalogService,Xi as createModelRankingTabComponent,pd as createModelsTabComponent,As as createNexusMindAgentsTabComponent,ba as createNexusMindApiClient,Pi as createNexusMindDecisionProvider,Pt as createNexusMindMcpClient,Vl as createOverviewTabComponent,xl as createQualityTabComponent,wl as createRoutingTabComponent,mr as createTrendAreaChartComponent,Hs as createTrendMultiplesChartComponent,_d as createUsageTabComponent,Os as deriveGatewayHealth,yo as deriveProviderIdForGroup,Ia as detectHostBrandIcons,er as enumerateDateRange,po as executeAgentFailover,io as extractAccountIdentity,Gn as extractAgentFromSessionId,Ya as extractHttpStatusFromText,xd as extractModelStats,bd as extractTrendPoints,_i as extractVipLaddersFromControlPlane,br as fetchChannelMonitorBundle,ml as fetchChannelMonitorDimensions,vl as fetchChannelMonitorErrors,fl as fetchChannelMonitorMatrix,yr as fetchChannelMonitorModels,gl as fetchChannelMonitorSnapshot,ti as fetchUsageAboveFold,Yr as fetchUsageAboveFoldViaMcp,ai as fetchUsageBelowFold,ei as fetchUsageBelowFoldViaMcp,pp as fetchUsageTabBundle,mp as fetchUsageTabBundleViaMcp,xr as formatAvailabilityPct,Na as formatBlockErrorMessage,Fl as formatCatalogDiffBanner,dn as formatCompactTokensPtBr,Sa as formatCurrencyPtBr,Wo as formatDataAge,Er as formatDayMonthLongPtBr,kr as formatErrorRatePct,lr as formatFailoverErrorDisplay,nd as formatHiddenDisabledNotice,Kt as formatIntegerPtBr,Ct as formatLatencyMs,un as formatLatencyPtBr,yl as formatMatrixChannelLabel,od as formatModelLatencyP50PtBr,ad as formatModelSpend30dPtBr,td as formatModelUsageSubtext,ko as formatPercentPtBr,Ac as formatRateMultiplier,rn as formatRelativeAge,jn as formatResourceStatusLabel,Fn as formatTelemetryErrorCause,ks as formatTruncationNotice,_t as formatUsageCostUsd,wo as formatUsageCountPtBr,fd as formatUsageDateTimeShort,Qr as formatUsageDurationMs,vt as formatUsageErrorTag,Vt as formatUsageNumber,Jr as formatUsagePeriodLabelPtBr,Ba as formatUsagePluralWord,At as formatUsageTokens,Bs as formatUsdPtBr,Ut as getAccountSessionManager,Nd as getActiveAccountGroups,Tr as getActiveCatalogSnapshot,Tt as getActiveGroupsMap,Wi as getCachedOfficialBrandSvg,ga as getModelAccessMode,Ht as getModelGroups,Wr as getModelsMetricsCacheEntry,Sr as getOfflineFallbackGroups,ho as getPlatformPresentation,uo as getTodayDateKey,hd as groupUsageErrorsByStatus,xo as groupsWithModels,Xl as hasActiveModelsFilters,Cd as hydrateCanonicalGroupKeys,xt as inferCanonicalGroupForModel,fp as inject,Qs as isDevShowcaseEnabled,Do as isLocalRouterTierModel,jo as isMcpToken,ka as isMcpUnauthorizedError,os as isUsageLogError,Zt as isVipAgent,Cr as loadAccountGroups,Ns as loadAgentUsage30dFromMcp,Yt as loadGatewayUsageByModel,_s as loadLocalGroupHealth,jl as loadOverviewData,xa as loadPersistedAccountToken,tl as loadPersistedFilters,qt as loadQuarantines,Mi as loadVipLaddersFromControlPlane,Xt as loadVipPolicy,ja as mapResourceStateToDataAge,yd as mergeApiKeysWithUsage,hl as mergeModelsWithQualityBench,Pr as modelsByGroup,La as nextTrendGradientId,$l as normalizeMcpCatalogPayload,gs as normalizeMcpErrorMessage,ia as normalizePlatformKey,Dr as normalizeTrendPoints,Yn as parseMcpToolResponse,Ni as parseVipLadderInput,zn as persistModelRankingSnapshot,Es as pickFailoverCandidate,ud as prepareModelsList,El as priceOf,Ps as quarantineModel,ra as rateToPercent,Ga as readAllLocalGroupKeys,vs as readCachedDailyUsageCurve,qc as readCachedOverviewSnapshot,Zr as readCachedUsageTabBundle,Qn as readPrivateSessionFile,ur as releaseQuarantine,qs as renderAppShell,Ks as renderAreaChart,an as renderBarList,et as renderBrandIcon,Un as renderDataAge,Nt as renderEmptyState,nl as renderFilterBar,Us as renderGatewayHealthPill,st as renderIconAction,On as renderIconActionGroup,on as renderKpiTile,Pa as renderMetricChip,rl as renderPaginationBar,kl as renderRoutingSubnav,oa as renderSkeleton,Gs as renderSparkline,Ws as renderStatusBorder,ps as resetAccountSessionManager,Hn as resolveAccountDisplayLabel,ha as resolveBrandFromModelOrPlatform,ua as resolveGroupKey,qo as resolveHostUI,gd as resolveLocalTimezone,rd as resolveModelCostPerMillionUsd,sd as resolveModelQualityInfo,ld as resolveModelRowStatus,Hr as resolvePreviousUsagePeriodRange,Ui as resolveQualityProbeEndpoint,gn as resolveShortGroupLabel,Ra as resolveUsagePeriodRange,eo as runBatchQualityBench,En as runModelQualityProbe,or as runWithConcurrencyLimit,Qe as sanitizeDisplayModelName,Jl as sanitizeModelsFilterState,al as savePersistedFilters,Ai as saveVipLadderToControlPlane,Xa as saveVipPolicy,Ds as scanLiveAgentErrors,Eo as scoreModelForTier,tr as seedCachedDailyUsageCurve,Za as selectBestModelByTier,Sd as selectTopGooseModelsByGroup,ri as setActiveAccountGroups,bo as setActiveCatalogSnapshot,zo as setModelAccessMode,Yl as setModelsMetricsCacheEntry,Ft as shouldUseMcp,Ti as sliceDecisionContext,_r as slugifyGroupSegment,Vr as toggleUsageTrendMetric,Fo as toggleVipAgent,Zi as unwrapApiEnvelope,Rr as wrapHostContextForChannelMonitor,Lr as writeCachedOverviewSnapshot,Ko as writePrivateSessionData};
