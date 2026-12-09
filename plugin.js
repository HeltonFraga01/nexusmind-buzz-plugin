const dd="127.0.0.1",cd=`http://${dd}:4199`,ud="~/.buzz/.scratch/router-telemetry.jsonl";function It(t){if(!t)return null;try{return JSON.parse(t)}catch{return null}}async function yt(t,e){var a;if(!((a=t?.host)!=null&&a.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(e)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await t.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function ko(t){try{const{stdout:e}=await yt(t,["--health-json"]),a=It(e),o=a?.body;return a!=null&&a.ok&&a?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:a?.error||"Roteador local offline na porta 4199"}}catch(e){return{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:e?.message||"Roteador local offline na porta 4199"}}}async function Ga(t){var e;try{const{stdout:a}=await yt(t,["--metrics-json"]),o=It(a),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((e=t?.host)==null?void 0:e.readFile)=="function")for(const a of[ud,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await t.host.readFile(a);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(c=>c.trim().length>0).slice(-300),r=[];for(const c of n){const v=It(c);v&&r.push(v)}const i=r.filter(c=>Number(c.status)===200).length,l=r.filter(c=>Number(c.status)===200&&Number(c.hop)>0).length,d=r.map(c=>Number(c.latency_ms||0)).filter(c=>c>0).sort((c,v)=>c-v),s=d.length>0?d[Math.floor(d.length/2)]:0,u={},p={},m={};for(const c of r){const v=String(c.requested_model||"unknown");if(u[v]=(u[v]||0)+1,c.actual_model){const y=`${c.actual_model} (${c.provider||"nexusmind"})`;p[y]=(p[y]||0)+1}for(const y of c.failed_attempts||[]){const h=`${y.model} HTTP ${y.status}`;m[h]=(m[h]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:l,p50_latency_ms:s,by_tier:u,by_model:p,absorbed_errors:m,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}async function Hr(t){try{const{stdout:e}=await yt(t,["--reset-circuits"]),a=It(e),o=a?.body;return a!=null&&a.ok&&a?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:a?.error||"Falha ao limpar circuitos."}}catch(e){return{ok:!1,message:e?.message||"Roteador local n\xE3o respondeu."}}}async function pd(t){try{const{code:e}=await yt(t,["--start-daemon"]);if(e!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${e}).`};await new Promise(o=>setTimeout(o,900));const a=await ko(t);return a.online?{ok:!0,message:`Roteador Local v${a.version||"2.0"} ativo na porta 4199 (PID ${a.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(e){return{ok:!1,message:`Erro ao iniciar roteador: ${e?.message||String(e)}`}}}async function md(t){try{const{code:e}=await yt(t,["--stop-daemon"]);return e===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao parar roteador: ${e?.message||String(e)}`}}}async function Jr(t){try{const{code:e,stdout:a}=await yt(t,["--register-provider"]);return e===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${e}): ${a.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao registrar provedor: ${e?.message||String(e)}`}}}async function gd(t,e={}){try{const a=["--discover-and-eval","--max-models",String(e.maxModels??80)];e.force&&a.push("--force");const{code:o,stdout:n}=await yt(t,a),r=It(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(a){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${a?.message||String(a)}`}}}async function fd(t){try{const{code:e,stdout:a}=await yt(t,["--install-launchagent"]),o=It(a);return e===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${e?.message||String(e)}`}}}async function Xr(t,e){const a=Date.now();try{const{stdout:o}=await yt(t,["--probe-tier",e]),n=It(o),r=n?.headers||{};return{tier:e,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-a),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:e,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-a,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function vd(t,e){const a=Date.now(),{stdout:o}=await yt(t,["--probe-quality-tier",e]),n=It(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-a,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-a),error:n.error?String(n.error):void 0}}async function Qr(t,e,a){try{const{code:o,stdout:n}=await yt(t,["--set-tier-ladder",e,JSON.stringify(a)]),r=It(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${e} (${a.length} modelo${a.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function hd(t,e){try{const{code:a,stdout:o}=await yt(t,["--clear-tier-ladder",e]),n=It(o);return a===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${e} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${a}).`}}catch(a){return{ok:!1,message:`Erro ao restaurar tier: ${a?.message||String(a)}`}}}async function yd(t,e,a){try{const{code:o,stdout:n}=await yt(t,["--qualify-model",e,a]),r=It(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||e),provider:String(r.provider||a),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:e,provider:a,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:e,provider:a,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const Zr={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},Yr=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],ei="nexusmind_vip_policy_v1",bd="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",mn=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],wo=["OrgFy Iris","OrgFy Bento","Conselho *"],gn=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],fn={version:1,vipModels:[...mn],blockedModels:[],vipAgentPatterns:[...wo],vipFallbackChain:[...gn],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function bt(t){return String(t||"").trim().toLowerCase()}function rt(t){const e=new Set,a=[];for(const o of t){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();e.has(r)||(e.add(r),a.push(n))}return a}function xd(t,e){const a=bt(t);return a?e==="nexusmind_anthropic"?!0:a==="gpt-6.1-terra"||a.startsWith("claude-opus")||a.startsWith("claude-sonnet-5")||a==="claude-sonnet-4-6"||a.startsWith("gpt-6")||a.startsWith("gpt-5"):!1}function Xt(){var t,e,a,o;try{const n=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,ei);if(!n){const i=[];try{const l=(o=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:o.call(a,"nexusmind_routing_policy");if(l){const d=JSON.parse(l);Array.isArray(d?.autoAssignBlocked)&&i.push(...d.autoAssignBlocked.map(String))}}catch{}return{...fn,blockedModels:rt(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?rt(r.vipModels):[...mn],blockedModels:Array.isArray(r?.blockedModels)?rt(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?rt([...r.vipAgentPatterns,"OrgFy Bento"]):[...wo],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?rt(r.vipFallbackChain):[...gn],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?rt(r.explicitAutoOverrides):[]}}catch{return{...fn}}}async function Wa(t,e,a){var o,n,r,i;const l={version:1,vipModels:rt(e.vipModels||[]),blockedModels:rt(e.blockedModels||[]),vipAgentPatterns:rt(e.vipAgentPatterns||wo),vipFallbackChain:rt(e.vipFallbackChain||gn),autoProtectAnthropic:e.autoProtectAnthropic!==!1,explicitAutoOverrides:rt(e.explicitAutoOverrides||[])};let d=Array.isArray(a)?rt(a):[];if(!Array.isArray(a))try{const c=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(c){const v=JSON.parse(c);Array.isArray(v)&&(d=rt(v.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,ei,JSON.stringify(l))}catch{}const s={updatedAt:new Date().toISOString(),vipModels:l.vipModels,blockedModels:rt([...l.blockedModels,...d]),disabledModels:d,vipPolicy:l},u=JSON.stringify(s,null,2)+`
`,p=t?.host;let m=!1;if(typeof p?.writeFile=="function")try{await p.writeFile(bd,u),m=!0}catch{}if(!m&&typeof p?.spawn=="function")try{const c=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(u)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await p.spawn("python",{args:[c]})).exited}catch{}}function Qt(t,e=fn){const a=bt(t);if(!a)return!1;for(const o of e.vipAgentPatterns||wo){const n=bt(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(a.startsWith(r)||a.includes(r)))return!0}else if(a===n||a.includes(n))return!0}}return!1}function ua(t,e,a,o){const n=bt(t);return!n||(o||[]).some(r=>bt(r)===n)||(a.blockedModels||[]).some(r=>bt(r)===n)?"blocked":(a.explicitAutoOverrides||[]).some(r=>bt(r)===n)?"auto":(a.vipModels||[]).some(r=>bt(r)===n)||a.autoProtectAnthropic&&e==="nexusmind_anthropic"?"vip":"auto"}function _o(t,e,a){const o=bt(e),n=d=>(d||[]).filter(s=>bt(s)!==o),r=n(t.vipModels),i=n(t.blockedModels),l=n(t.explicitAutoOverrides);return a==="vip"?r.push(e):a==="blocked"?i.push(e):l.push(e),{...t,vipModels:rt(r),blockedModels:rt(i),explicitAutoOverrides:rt(l)}}function vn(t,e){let a={...t,autoProtectAnthropic:!0,vipModels:rt([...t.vipModels,...mn])};for(const o of e||[])xd(o.id,o.primaryGroup)&&(a=_o(a,o.id,"vip"));return a}function So(t,e){const a=String(e||"").trim();if(!a)return t;const o=bt(a);return(t.vipAgentPatterns||[]).some(n=>bt(n)===o)?{...t,vipAgentPatterns:t.vipAgentPatterns.filter(n=>bt(n)!==o)}:{...t,vipAgentPatterns:rt([...t.vipAgentPatterns,a])}}function Co(t){if(!Array.isArray(t))return[];const e=new Set,a=[];for(const o of t){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;e.has(i)||(e.add(i),a.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return a}function ti(t){const e=(t&&typeof t=="object"?t.tierFallbackGroups:null)||{};return{"tier/vip-iris":Co(e["group/vip-iris"]),"tier/diretoria":Co(e["group/vip-leadership"]),manualTierGroups:Array.isArray(t?.manualTierGroups)?t.manualTierGroups.map(String):[],updatedAt:typeof t?.updatedAt=="string"?t.updatedAt:void 0}}function ai(t,e,a){const o=t&&typeof t=="object"?{...t}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Co(a).map(l=>({...l,manual:!0}));n[e]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(e),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function oi(t,e){const a=String(t||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of a){let i=r,l="";const d=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(d)i=d[1].trim(),l=d[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[u,p]=r.split("@",2);i=u.trim(),l=p.trim()}if(!i)continue;l||(l=String(e(i)||"nexusmind_openai").trim()),l.startsWith("nexusmind_")||(l=`nexusmind_${l}`);const s=i.toLowerCase();o.has(s)||(o.add(s),n.push({model:i,provider:l,manual:!0}))}return n}async function ni(t){const e=t?.host;if(typeof e?.readFile=="function")for(const a of Yr)try{const o=await e.readFile(a);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof e?.spawn=="function")try{const a=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await e.spawn("python",{args:[a],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function ri(t){const e=await ni(t);return e?ti(e):null}async function ii(t,e,a){const o=Zr[e],n=Co(a).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${e}.`,groupKey:o};const r=t?.host;if(typeof r?.spawn=="function"){const i=await Qr(t,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await ni(t)||{},l=ai(i,o,n);return await r.writeFile(Yr[1],JSON.stringify(l,null,2)+`
`),{ok:!0,message:`Escada ${e} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const Mo=48e3;function li(t,e=Mo){const a=String(t??""),o=Math.max(256,Math.floor(Number(e)||Mo));if(a.length<=o)return a;const n=m=>`

[... ${m} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(a.length),i=Math.max(64,o-r.length),l=Math.floor(i*.4),d=i-l,s=Math.max(0,a.length-l-d),u=n(s),p=a.slice(0,l)+u+a.slice(a.length-d);return p.length<=o?p:p.slice(0,o)}function Lt(t){const e=String(t||"").trim().toLowerCase();return e.includes(":free")||e.includes("-free")||e.includes("/free")||e.endsWith("free")||e.startsWith("pol/")||e.startsWith("pollinations/")}function mt(t){const e=String(t||"").trim().toLowerCase();return e?e==="haiku"||e==="flash"||e==="nex-n2-pro"||e==="grok-4.5"||e==="grok-4.5-latest"||e.startsWith("pol/")||e.startsWith("pollinations/")||e.includes("pol/community/")||e.includes("pollinations/community/")||e.includes("gemini-3.8-flash-medium")||e.includes("gemini-4-hydrogen-medium")||e.includes("mistral-large-4-1t-a52b")||e.includes("gemini-3-pro-low")||e.includes("gemini-3-pro-high")||e.includes("claude-sonnet-5-5")||e.includes("claude-opus-5-5")||e.includes("minimax-m3.1-flash")||e.startsWith("auto/")||e.includes("tab_flash")||e.includes("tab_jump")||e.includes("autocomplete")||e.includes("fim-")||e.includes("embedding")||e.includes("rerank")||e.includes("whisper")||e.includes("tts")||e.includes("imagen")||e.includes("-image")||e.includes("dall-e")||e.includes("moderation")||e.includes("safety-guard")||e.endsWith(":batch"):!0}function No(t,e){const a=String(t||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(a)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(a)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(a)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(a)&&(o=58),e==="decision"||e==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(a)?n=95:/(sonnet|mistral-large)/.test(a)?n=70:/(opus|thinking|r1)/.test(a)&&(n=35):e==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(a)?n=95:/(pro|opus|flash)/.test(a)&&(n=75):e==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(a)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(a)?n=82:/(nano|tiny|mini|lite)/.test(a)&&(n=25):e==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(a)?n=98:/(sonnet|pro|grok-4)/.test(a)&&(n=75)),{capability:o,tierMatch:n}}function kd(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_disabled_models");if(!a)return new Set;const o=JSON.parse(a);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function si(t,e,a){const o=t?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=a.platformKey==="anthropic"||a.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":a.defaultKey,Authorization:`Bearer ${a.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${a.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},l=Date.now();try{const d=n?{model:e,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:e,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},s=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(d),timeoutMs:9e3}),u=Date.now()-l;return s?.status>=200&&s?.status<300?{online:!0,latencyMs:u}:{online:!1,latencyMs:u,error:`HTTP ${s?.status??"err"}`}}catch(d){return{online:!1,latencyMs:Date.now()-l,error:String(d?.message||d).slice(0,100)}}}async function Va(t,e,a={}){var o,n;const r=a.tier||"tier2_balanced";let i={};try{const f=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");f&&(i=JSON.parse(f)||{})}catch{}const l=!!a.is_vip,d=l?!1:a.prefer_free!==void 0?!!a.prefer_free:!!i.forceFree,s=l?!0:a.avoid_free!==!1&&!d,u=Math.max(1,Math.min(8,Number(a.max_probes||5))),p=kd(),m=new Set((i.autoAssignBlocked||[]).map(f=>String(f||"").trim().toLowerCase()).filter(Boolean)),c=new Set([...(a.exclude_models||[]).map(f=>String(f||"").trim().toLowerCase()).filter(Boolean),...m]),v=t?.host,y=new Map;if(typeof v?.request=="function"&&await Promise.all(Object.values(e).filter(f=>!!f.defaultKey).map(async f=>{try{const N=await v.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${f.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(N?.status>=200&&N?.status<300&&N!=null&&N.body){const _=JSON.parse(N.body);for(const b of Array.isArray(_?.data)?_.data:[]){const x=String(b?.id||"").trim();!x||mt(x)||p.has(x)||c.has(x.toLowerCase())||y.has(x)||y.set(x,{id:x,group:f})}}}catch{}})),y.size===0)for(const f of Object.values(e))!p.has(f.defaultModel)&&!c.has(f.defaultModel.toLowerCase())&&y.set(f.defaultModel,{id:f.defaultModel,group:f});let h=Array.from(y.values());if(d){const f=h.filter(N=>Lt(N.id));f.length>0&&(h=f)}else if(s){const f=h.filter(N=>!Lt(N.id));f.length>0&&(h=f)}const g=h.map(f=>{const{capability:N,tierMatch:_}=No(f.id,r),b=_*.65+N*.35;return{...f,capability:N,tierMatch:_,preScore:b}}).sort((f,N)=>N.preScore-f.preScore).slice(0,u),w=await Promise.all(g.map(async f=>{const N=await si(t,f.id,f.group),_=r==="decision"||r==="tier1_fast"?8:3.5,b=N.latencyMs!==null?Math.min(35,N.latencyMs/1e3*_):35,x=N.online?Number((f.preScore-b).toFixed(2)):-1;return{model:f.id,group:f.group.id,platform:f.group.platformKey,tierMatch:f.tierMatch,capabilityScore:f.capability,latencyMs:N.latencyMs,combinedScore:x,online:N.online,isFree:Lt(f.id),error:N.error}}));w.sort((f,N)=>f.online!==N.online?f.online?-1:1:N.combinedScore!==f.combinedScore?N.combinedScore-f.combinedScore:(f.latencyMs??999999)-(N.latencyMs??999999));const C=w.find(f=>f.online)||null;return{ok:!!C,tier:r,selectedModel:C?.model||null,selectedGroup:C?.group||null,selectedPlatform:C?.platform||null,selectedLatencyMs:C?.latencyMs??null,selectedScore:C?.combinedScore??null,candidatesTested:w.length,ranking:w,message:C?`Melhor modelo para '${r}': ${C.model} (${C.group}, ${C.latencyMs}ms, score ${C.combinedScore}).`:`Nenhum dos ${w.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function di(t,e,a){var o,n,r;const i=a.is_vip??Qt(a.agente,Xt()),l=await Va(t,e,{...a,is_vip:i});if(!l.ok||!l.selectedModel)return{...l,applied:!1,agentKey:null,previousModel:null};const d=t?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},u=[...s.running||[],...s.agents||[]],p=String(a.agente||"").trim().toLowerCase(),m=u.find(y=>String(y?.key||"").toLowerCase()===p||String(y?.name||"").toLowerCase()===p||String(y?.name||"").toLowerCase().includes(p));if(!m||typeof d?.save!="function")return{...l,applied:!1,agentKey:m?.key||null,previousModel:((n=m?.config)==null?void 0:n.model)||null,message:`${l.message} (Agente '${a.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const c=((r=m?.config)==null?void 0:r.model)||null,v={...m.config&&typeof m.config=="object"?m.config:{},model:l.selectedModel,provider:l.selectedGroup||"nexusmind_antigravity"};return await d.save(m.key,{config:v}),{...l,applied:!0,agentKey:m.key,previousModel:c,message:`Agente '${m.name||m.key}' atualizado de '${c||"padr\xE3o"}' para '${l.selectedModel}' (${l.selectedGroup}, ${l.selectedLatencyMs}ms).`}}const ci="nexusmind_decisions_config_v1",wd="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function hn(t){var e,a;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,ci);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),l=i&&!mt(i)?i:o.primaryModel,d=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(p=>String(p||"").trim()).filter(p=>!!p&&!mt(p)&&p!=="gpt-6.1-terra"&&p!=="grok-4.1-fast"):[],s=d.length>0?d:o.fallbackModels,u=r?.autoRankFallback!==!1;return{primaryModel:l,fallbackModels:s,autoRankFallback:u}}catch{return o}}function _d(t,e){var a,o;try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,ci,JSON.stringify(e))}catch{}try{const n=t?.host;typeof n?.writeFile=="function"&&n.writeFile(wd,JSON.stringify(e,null,2))}catch{}}function ui(t,e,a){const o=String(t||"").toLowerCase(),n=Object.values(e),r=i=>n.find(l=>l.platformKey===i&&l.defaultKey)||n.find(l=>l.platformKey===i);if(o.includes("grok")){const i=e.nexusmind_grok||r("grok");if(i)return i}if(o.includes("claude")){const i=e.nexusmind_anthropic||r("anthropic");if(i)return i}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const i=e.nexusmind_antigravity||r("antigravity");if(i)return i}if(o.includes("gemini")){const i=e.nexusmind_gemini||r("gemini")||e.nexusmind_antigravity||r("antigravity");if(i)return i}return e.nexusmind_openai?e.nexusmind_openai:n.find(i=>!!i.defaultKey)||a}function Sd(t){var e,a,o,n;const r=new Set;for(const i of Object.values(t))i!=null&&i.defaultModel&&!mt(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,"nexusmind_model_ranking");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l?.models)?l.models:[])d!=null&&d.model&&!mt(d.model)&&d?.online!==!1&&!(d!=null&&d.isDisabled)&&!Lt(d.model)&&r.add(String(d.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const l=JSON.parse(i);for(const d of Array.isArray(l)?l:[])d!=null&&d.id&&!mt(d.id)&&!Lt(d.id)&&r.add(String(d.id))}}catch{}return Array.from(r)}function Cd(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,"nexusmind_model_ranking");if(!a)return[];const o=JSON.parse(a);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Lt(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function pi(t,e){const a=e.nexusmind_antigravity||Object.values(e)[0],o=a?.defaultModel||"gemini-3.8-flash-medium",n=new Set,r=()=>{for(const d of Array.from(n))try{d()}catch{}},i=t?.react,l=i!=null&&i.createElement?function(){const d=i.createElement,[s,u]=i.useState(()=>hn()),[p,m]=i.useState(()=>hn().fallbackModels.join(", ")),[c,v]=i.useState(""),[y,h]=i.useState({busy:!1,text:""}),g=i.useMemo(()=>Sd(e),[]),w=(b,x)=>{u(b),m(b.fallbackModels.join(", ")),_d(t,b),r(),v(x)},C=()=>{const b=String(s.primaryModel||"").trim()||o,x=p.split(/[,\n]+/).map(A=>A.trim()).filter(A=>!!A&&A.toLowerCase()!==b.toLowerCase());w({primaryModel:b,fallbackModels:Array.from(new Set(x)),autoRankFallback:s.autoRankFallback},`Salvo: ${b} (+ ${x.length} fallback${x.length===1?"":"s"})`)},f=async()=>{h({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const b=await Va(t,e,{tier:"decision",max_probes:5});if(b.ok&&b.selectedModel){const x=b.ranking.filter(T=>T.online&&T.model!==b.selectedModel).map(T=>T.model),A=Array.from(new Set([...x,...s.fallbackModels])).filter(T=>T!==b.selectedModel);w({primaryModel:b.selectedModel,fallbackModels:A.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${b.selectedModel} (${b.selectedLatencyMs}ms)`),h({busy:!1,ok:!0,text:`Online: ${b.selectedModel} (${b.selectedLatencyMs}ms)`})}else h({busy:!1,ok:!1,text:b.message})}catch(b){h({busy:!1,ok:!1,text:`Erro ao testar: ${b?.message||b}`})}},N=async()=>{const b=String(s.primaryModel||"").trim()||o,x=ui(b,e,a);h({busy:!0,text:`Pingando ${b} via ${x.id}...`});const A=await si(t,b,x);h({busy:!1,ok:A.online,text:A.online?`OK \xB7 ${b} respondeu em ${A.latencyMs}ms (${x.id})`:`FALHA \xB7 ${b} (${A.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},_={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return d("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),d("input",{type:"text",value:s.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:b=>{v(""),u({...s,primaryModel:b.target.value})},style:_}),d("select",{value:g.includes(s.primaryModel)?s.primaryModel:"",onChange:b=>{b.target.value&&(v(""),u({...s,primaryModel:b.target.value}))},style:{..._,cursor:"pointer"}},d("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...g.map(b=>d("option",{key:b,value:b},b)))),d("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},d("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),d("input",{type:"text",value:p,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:b=>{v(""),m(b.target.value)},style:_})),d("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},d("input",{type:"checkbox",checked:s.autoRankFallback,onChange:b=>{v(""),u({...s,autoRankFallback:!!b.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),d("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},d("button",{type:"button",onClick:C,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),d("button",{type:"button",onClick:N,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},y.busy?"Testando...":"Testar Modelo"),d("button",{type:"button",onClick:f,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),c&&d("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},c),y.text&&d("div",{style:{fontSize:"11px",color:y.ok===!1?"#fca5a5":y.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},y.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>a!=null&&a.defaultKey?"ready":"needs-setup",subscribe:d=>(n.add(d),()=>{n.delete(d)}),...l?{Settings:l}:{},decide:async(d,s)=>{var u;const p=t?.host;if(typeof p?.request!="function")return{outcome:"failed",reason:"unavailable"};const m=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(d.questions||{}).map(([g,w])=>{var C;return w.type==="yes_no"?`- "${g}" (yes_no): ${w.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:w.type==="choice"?`- "${g}" (choice): ${w.instructions} | opcoes: ${JSON.stringify(w.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${g}" (score): ${w.instructions} | niveis 0..${(((C=w.levels)==null?void 0:C.length)||2)-1}: ${JSON.stringify(w.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",li(d.state,Mo)].join(`
`),c=async(g,w)=>{var C,f,N,_,b,x,A,T,k;if((C=s?.signal)!=null&&C.aborted)return{outcome:"failed",reason:"timeout"};const F=g.platformKey==="anthropic"||g.id==="nexusmind_anthropic",q=F?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",I=F?{"x-api-key":g.defaultKey,Authorization:`Bearer ${g.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${g.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},B=F?{model:w,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:m}]}:{model:w,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:m}]},L=await p.request({url:q,method:"POST",headers:I,body:JSON.stringify(B),timeoutMs:Math.min(5500,Math.max(2e3,Number(d.timeoutMs||5500)))});if(!L||L.status<200||L.status>=300||!L.body)return null;const S=JSON.parse(L.body),W=(F?String(((_=(N=(f=S?.content)==null?void 0:f.find)==null?void 0:N.call(f,R=>R?.type==="text"))==null?void 0:_.text)||((x=(b=S?.content)==null?void 0:b[0])==null?void 0:x.text)||"").trim():String(((k=(T=(A=S?.choices)==null?void 0:A[0])==null?void 0:T.message)==null?void 0:k.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),O=W.indexOf("{"),V=W.lastIndexOf("}"),X=O>=0&&V>O?W.slice(O,V+1):W,H=JSON.parse(X);if(!H||typeof H!="object")return null;const ee={};for(const[R,de]of Object.entries(d.questions||{})){const fe=H[R];if(!fe||typeof fe!="object")return null;if(de.type==="yes_no"){const re=Math.max(0,Math.min(1,Number(fe.probability??(fe.answer?1:0))));ee[R]={type:"yes_no",probability:Number.isFinite(re)?re:.5}}else if(de.type==="choice"){const re=Object.keys(de.options||{}),P=re.includes(String(fe.choice))?String(fe.choice):re[0],Y=Number(fe.confidence??.8),J=Number.isFinite(Y)?Math.max(0,Math.min(1,Y)):.8,U={};if(fe.probabilities&&typeof fe.probabilities=="object"){for(const[ie,Z]of Object.entries(fe.probabilities))if(re.includes(ie)){const ve=Number(Z);Number.isFinite(ve)&&(U[ie]=Math.max(0,Math.min(1,ve)))}}Object.keys(U).length===0&&P&&(U[P]=J),ee[R]={type:"choice",choice:P,confidence:J,probabilities:U}}else if(de.type==="score"){const re=Array.isArray(de.levels)?de.levels.map(String):[],P=Math.max(1,re.length-1),Y=Number(fe.score??0),J=Number.isFinite(Y)?Math.max(0,Math.min(P,Y)):0,U=Number(fe.confidence??.8),ie=Number.isFinite(U)?Math.max(0,Math.min(1,U)):.8,Z={};if(fe.probabilities&&typeof fe.probabilities=="object")for(const[ve,$]of Object.entries(fe.probabilities)){const j=Number($);if(!Number.isFinite(j))continue;const ne=Math.max(0,Math.min(1,j));if(/^\d+$/.test(ve)&&Number(ve)>=0&&Number(ve)<=P)Z[ve]=ne;else{const Te=re.findIndex(Ae=>Ae.toLowerCase()===ve.toLowerCase());Te>=0&&(Z[String(Te)]=ne)}}Object.keys(Z).length===0&&(Z[String(Math.round(J))]=ie),ee[R]={type:"score",score:J,confidence:ie,probabilities:Z}}}return{outcome:"answered",model:w,answers:ee}},v=hn(),y=[v.primaryModel,...v.fallbackModels,...v.autoRankFallback?Cd():[],...Object.values(e).map(g=>g.defaultModel)].map(g=>String(g||"").trim()).filter(Boolean),h=Array.from(new Set(y)).slice(0,6);try{for(const g of h){if((u=s?.signal)!=null&&u.aborted)return{outcome:"failed",reason:"timeout"};const w=ui(g,e,a);try{const C=await c(w,g);if(C)return C}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const yn={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},mi="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",Md=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],Nd=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],Ad="nexusmind_model_ranking",gi="nexusmind_routing_policy";function pa(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,gi);if(!a)return{...yn};const o=JSON.parse(a);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...yn}}}function zd(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,gi,JSON.stringify(t))}catch{}}function fi(t){return typeof t=="string"?t:t instanceof Uint8Array?new TextDecoder("utf-8").decode(t):t instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(t)):ArrayBuffer.isView(t)?new TextDecoder("utf-8").decode(new Uint8Array(t.buffer,t.byteOffset,t.byteLength)):String(t??"")}function xt(t,e){const a=String(t||"").toLowerCase(),o=Object.values(e),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(a.includes("grok")){const r=e.nexusmind_grok||n("grok");if(r)return r}if(a.includes("/")||a.includes(":free")){const r=e.nexusmind_openai||n("openai");if(r)return r}if(a.includes("antigravity")||a.includes("thinking")||a.includes("-high")||a.includes("-medium")||a.includes("-low")){const r=e.nexusmind_antigravity||n("antigravity");if(r)return r}if(a.includes("gemini")){const r=e.nexusmind_gemini||n("gemini")||e.nexusmind_antigravity||n("antigravity");if(r)return r}if(a.includes("claude")){const r=e.nexusmind_anthropic||n("anthropic");if(r)return r}return e.nexusmind_openai?e.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function Zt(t){var e;const a=t?.host;if(typeof a?.readFile!="function")return{sampleSize:0,byModel:{}};for(const o of Md)try{const n=await a.readFile(o);if(!n)continue;const r=JSON.parse(fi(n));if(r&&typeof r.byModel=="object"&&r.sampleSize>0)return{sampleSize:Number(r.sampleSize||0),byModel:r.byModel}}catch{}for(const o of Nd)try{const n=await a.readFile(o);if(!n||(typeof n=="string"?n.length:n?.byteLength??0)>12e6)continue;const r=JSON.parse(fi(n)),i=Array.isArray((e=r?.data)==null?void 0:e.items)?r.data.items:Array.isArray(r?.items)?r.items:Array.isArray(r)?r:[];if(i.length===0)continue;const l=new Map;for(const s of i){const u=String(s?.model||"").trim();if(!u)continue;let p=l.get(u);p||(p={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},l.set(u,p)),p.calls+=1;const m=Number(s?.actual_cost??s?.total_cost??0);Number.isFinite(m)&&m>=0&&(p.cost+=m);const c=Number(s?.duration_ms);Number.isFinite(c)&&c>0&&c<6e5&&(p.durSum+=c,p.durN+=1);const v=Number(s?.first_token_ms);Number.isFinite(v)&&v>0&&v<12e4&&(p.ttftSum+=v,p.ttftN+=1);const y=Number(s?.input_tokens??0),h=Number(s?.cache_read_tokens??0);Number.isFinite(y)&&y>0&&(p.inputTok+=y),Number.isFinite(h)&&h>0&&(p.cacheReadTok+=h),typeof s?.created_at=="string"&&(!p.lastSeen||s.created_at>p.lastSeen)&&(p.lastSeen=s.created_at)}const d={};for(const[s,u]of l.entries()){const p=u.inputTok+u.cacheReadTok;d[s]={calls:u.calls,avgDurationMs:u.durN>0?Math.round(u.durSum/u.durN):null,avgFirstTokenMs:u.ttftN>0?Math.round(u.ttftSum/u.ttftN):null,totalCostUsd:Number(u.cost.toFixed(4)),avgCostUsd:u.calls>0?Number((u.cost/u.calls).toFixed(6)):0,cacheHitPct:p>0?Number((u.cacheReadTok/p*100).toFixed(1)):null,lastSeenAt:u.lastSeen}}return{sampleSize:i.length,byModel:d}}catch{}return{sampleSize:0,byModel:{}}}function Td(t,e,a,o,n){const r=e==="geral"?"tier2_balanced":e,{capability:i,tierMatch:l}=No(t,r),d=a?.calls??0,s=d>0?Math.min(100,Math.round(Math.log10(d+1)*26)):0;let u=60;o?.status==="ok"&&typeof o.latency=="number"?u=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):a!=null&&a.avgFirstTokenMs&&a.avgFirstTokenMs>0?u=Math.max(20,Math.min(98,Math.round(100-a.avgFirstTokenMs/1e3*8))):a!=null&&a.avgDurationMs&&a.avgDurationMs>0&&(u=Math.max(20,Math.min(95,Math.round(100-a.avgDurationMs/1e3*1.4))));const p=a?.avgCostUsd??0,m=p<=0?100:Math.max(10,Math.round(100-Math.min(90,p*1800)));let c;n.strategy==="speed"||e==="tier1_fast"||e==="decision"?c=u*.4+l*.3+s*.15+i*.15:n.strategy==="quality"||e==="tier3_frontier"||e==="reasoning"?c=i*.48+l*.32+s*.1+u*.1:n.strategy==="cost"?c=m*.4+l*.25+s*.2+i*.15:c=i*.32+l*.28+s*.22+u*.18,a!=null&&a.cacheHitPct&&a.cacheHitPct>=50&&(c+=Math.min(5,(a.cacheHitPct-40)/12));const v=Lt(t);return n.forceFree?c+=v?18:-25:v&&(c-=20),o?.status==="ok"?c+=8:o?.status==="error"&&(c-=60),{score:Number(Math.max(0,Math.min(100,c)).toFixed(1)),capabilityScore:i,tierMatchScore:l,adoptionScore:s,speedScore:u}}const Id=["group/frontier","group/reasoning","group/code","group/fast"],$d={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function Fd(t){const{modelId:e,targetTier:a,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:l}=t,d=e.toLowerCase(),s=l,u=[];if(s&&typeof s=="object")for(const p of Id){const m=s[p];Array.isArray(m)&&m.some(c=>String(c?.model||"").trim().toLowerCase()===d)&&u.push(p)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:u,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const p=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:u,ladderExclusionReason:`quarentena: ${p}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:u,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:u,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const p=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:u,ladderExclusionReason:`eval reprovado: ${p}`}}if(r.online===!1){const p=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:u,ladderExclusionReason:`eval reprovado: ${p}`}}if(s&&typeof s=="object"){const p=$d[a];if(p?u.includes(p):u.length>0)return{inLadder:!0,ladderTiers:u,ladderExclusionReason:null};if(u.length>0){const m=u.map(c=>c.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:u,ladderExclusionReason:`fora deste tier (em ${m})`}}return{inLadder:!1,ladderTiers:u,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:u,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function Yt(t){var e,a,o;const n=t.tier||"geral",r={...yn,...t.policy||{},forceFree:((e=t.policy)==null?void 0:e.forceFree)??t.avoidFree===!1,autoAssignBlocked:Array.isArray((a=t.policy)==null?void 0:a.autoAssignBlocked)?t.policy.autoAssignBlocked:[],tierPins:(o=t.policy)!=null&&o.tierPins?{...t.policy.tierPins}:{}},i=new Set(t.disabledModels||[]),l=new Set(r.autoAssignBlocked.map(f=>f.toLowerCase())),d=t.liveProbes||{},s=t.qualityBench||{},u=t.quarantines||{},p=new Map;for(const f of t.controlPlaneModels||[]){const N=String(f?.model||"").trim();N&&p.set(N.toLowerCase(),f)}const m=new Map;for(const f of t.controlPlaneModels||[]){const N=String(f?.model||"").trim();if(!N||mt(N))continue;const _=f.provider&&t.groups[f.provider]||xt(N,t.groups);m.set(N,{id:N,group:_})}for(const f of t.catalogModels||[]){const N=String(f?.id||"").trim();if(!N||mt(N)||m.has(N))continue;const _=f.primaryGroup&&t.groups[f.primaryGroup]||Array.isArray(f.groups)&&f.groups[0]&&t.groups[f.groups[0]]||xt(N,t.groups);m.set(N,{id:N,group:_})}for(const f of Object.keys(t.usageByModel||{}))!mt(f)&&!m.has(f)&&m.set(f,{id:f,group:xt(f,t.groups)});for(const f of Object.values(t.groups))f.defaultModel&&!mt(f.defaultModel)&&!m.has(f.defaultModel)&&m.set(f.defaultModel,{id:f.defaultModel,group:f});const c=f=>{var N;const _=[];for(const b of m.values()){const x=t.usageByModel[b.id],A=d[b.id],T=s[b.id],k=p.get(b.id.toLowerCase()),F=u[b.id],q=i.has(b.id),I=mt(b.id);if(I)continue;const B=k?.policyState==="blocked",L=t.vipPolicy?ua(b.id,b.group.id,t.vipPolicy,t.disabledModels):q||B||l.has(b.id.toLowerCase())?"blocked":k?.policyState==="vip"?"vip":"auto",S=I||B||l.has(b.id.toLowerCase())||L!=="auto",W=!!(k!=null&&k.quarantined)||!!(k!=null&&k.quarantineReason),O=!!F||W,V=k?.quarantineReason||F?.reason,X=Fd({modelId:b.id,targetTier:f,isDisabled:q,accessMode:L,cpRow:k,qEntry:F,controlPlaneTierLadders:t.controlPlaneTierLadders}),H=Lt(b.id),ee=x?.avgCostUsd??k?.avgCostUsd??0,R=r.maxCostPerReqUsd!==null&&ee>0&&ee>r.maxCostPerReqUsd,de=r.forceFree?!H:!1,fe=A?.status==="ok"?!0:A?.status==="error"?!1:typeof k?.online=="boolean"?k.online:T?T.online:null,re=typeof k?.toolCallOk=="boolean"?k.toolCallOk:T?T.toolCallOk:null,P=!q&&!S&&!O&&fe!==!1&&re!==!1&&!R&&!de,Y=Td(b.id,f,x,A,r);let J=Y.score;if(k&&typeof k.evalScore=="number"){const U=(N=k.tierScores)==null?void 0:N[f];J=Number(Math.max(0,Math.min(100,typeof U=="number"?U:k.evalScore)).toFixed(1))}else T&&(J=T.online?Number(Math.max(0,Math.min(100,Y.score*.55+T.qualityScore*.45+(T.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((Y.score-50).toFixed(1))));O&&(J=Math.max(0,Number((J-45).toFixed(1)))),L==="blocked"&&(J=0),_.push({rank:0,model:b.id,group:b.group.id,platform:b.group.platformKey,isFree:H,isDisabled:q,autoAssignBlocked:S,accessMode:L,quarantined:O,quarantineReason:V,inLadder:X.inLadder,ladderTiers:X.ladderTiers,ladderExclusionReason:X.ladderExclusionReason,qualityScore:typeof k?.qualityScore=="number"?k.qualityScore:T?T.qualityScore:null,toolCallOk:re,eligibleForAuto:P,score:q?-1:J,capabilityScore:Y.capabilityScore,tierMatchScore:Y.tierMatchScore,adoptionScore:Y.adoptionScore,speedScore:Y.speedScore,online:fe,pingLatencyMs:typeof A?.latency=="number"?A.latency:k?.latencyMs??T?.latencyMs??null,pingError:A?.errorMsg||(T!=null&&T.online||T==null?void 0:T.errorMsg),calls:x?.calls??k?.calls??0,avgDurationMs:x?.avgDurationMs??null,avgFirstTokenMs:x?.avgFirstTokenMs??null,cacheHitPct:x?.cacheHitPct??null,avgCostUsd:ee,totalCostUsd:x?.totalCostUsd??0})}return _.sort((b,x)=>{if(b.isDisabled!==x.isDisabled)return b.isDisabled?1:-1;const A=b.accessMode==="blocked",T=x.accessMode==="blocked";if(A!==T)return A?1:-1;if(b.online===!1!=(x.online===!1))return b.online===!1?1:-1;const k=b.toolCallOk===!0,F=x.toolCallOk===!0;return k!==F?k?-1:1:x.score!==b.score?x.score-b.score:x.calls!==b.calls?x.calls-b.calls:(b.pingLatencyMs??999999)-(x.pingLatencyMs??999999)}),_.forEach((b,x)=>{b.rank=x+1}),_},v=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],y={};let h=[];for(const f of v){const N=c(f);f===n&&(h=N);const _=r.tierPins[f],b=_?N.find(A=>A.model===_&&!A.isDisabled&&!A.autoAssignBlocked&&A.online!==!1):void 0,x=b||N.find(A=>A.eligibleForAuto)||N.find(A=>!A.isDisabled&&!A.autoAssignBlocked&&A.online!==!1)||null;y[f]=x?{model:x.model,group:x.group,platform:x.platform,score:x.score,pingLatencyMs:x.pingLatencyMs,calls:x.calls,online:x.online,avgCostUsd:x.avgCostUsd,cacheHitPct:x.cacheHitPct,pinned:!!b}:null}const g=t.usageSampleSize>0,w=Object.values(d).some(f=>f.status==="ok"||f.status==="error"),C=g&&w?"gateway_usage+live_probe":g?"gateway_usage":w?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:C,usageSampleSize:t.usageSampleSize,tier:n,policy:r,bestByTier:y,models:h}}async function bn(t,e){var a,o;const n=JSON.stringify({...e,models:e.models.slice(0,80)},null,2);try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,Ad,n)}catch{}const r=t?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(mi,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),l=`import base64, os; p=${JSON.stringify(mi)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[l]})).exited,!0}catch{}return!1}const vi="http://127.0.0.1:4199";function Ao(t,e){const a=String(t||"").trim().toLowerCase(),o=String(e||"").trim().toLowerCase();return a.startsWith("tier/")||o==="nexusmind_router"}function hi(t,e){if(Ao(t,e?.id))return{url:`${vi}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const a=e?.id==="nexusmind_anthropic";return{url:a?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:a,groupId:e?.id||"nexusmind_openai"}}function Ka(t,e){if(typeof e=="number"&&Number.isFinite(e)&&e>0)return e;const a=String(t||""),o=a.match(/\bHTTP\s*(\d{3})\b/i)||a.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function xn(t,e,a){const o=Ka(e,a),n=String(e||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(t!=="unknown"&&t!=="ok"){const i=o?`HTTP ${o} (${t})`:t;return!n||n.toLowerCase()===t?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function Pd(t,e,a){const o=String(t||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(e)&&!Number.isFinite(a))return null;const n=Math.max(0,Number(e||0)),r=Math.max(0,Number(a||0));if(n===0&&r===0)return null;let i=1,l=3;return o.includes("opus")?(i=15,l=75):o.includes("sonnet")?(i=3,l=15):o.includes("haiku")?(i=.8,l=4):o.includes("flash")?(i=.15,l=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,l=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,l=10):o.includes("grok")&&(i=.5,l=1.5),Number((n/1e6*i+r/1e6*l).toFixed(6))}const yi="nexusmind_quality_bench_v1",Ed="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",Ld="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function bi(t,e,a){const o=t?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(e,a),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(a))),r=`import base64, os; p=${JSON.stringify(e)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function Od(t){const e=Object.values(t).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),a=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of e){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",l=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",d=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";a.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${l} | ${d} |`)}return a.join(`
`)+`
`}async function kn(t,e){if(!e||Object.keys(e).length===0)return!1;const a=Od(e);return bi(t,Ld,a)}function ma(t,e){const a=String(t||"").toLowerCase();return a.includes("weekly limit")||a.includes("limit")&&a.includes("resets")?"weekly_limit":a.includes("malformed_function_call")||a.includes("malformed function")||a.includes("invalid tool")||a.includes("tool_use")&&a.includes("invalid")?"malformed_tool":a.includes("stream ended")||a.includes("upstream response stream")||a.includes("unexpected eof")||a.includes("premature close")?"stream_cut":e===404||a.includes("resource not found")||a.includes("(404)")||a.includes("model not found")?"not_found":e===429||a.includes("429")||a.includes("rate limit")||a.includes("too many requests")||a.includes("quota")?"rate_limit":e===401||e===403||a.includes("unauthorized")||a.includes("invalid api key")||a.includes("forbidden")?"auth_error":a.includes("timeout")||a.includes("timed out")||a.includes("aborted")||a.includes("etimedout")?"timeout":typeof e=="number"&&e>=500||/\b50[0234]\b/.test(a)||a.includes("server error")||a.includes("bad gateway")?"server_error":"unknown"}function Sa(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,yi);if(!a)return{};const o=JSON.parse(a);return o&&typeof o=="object"?o:{}}catch{return{}}}async function wn(t,e){var a,o;try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,yi,JSON.stringify(e))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(e).length,results:e},null,2);await bi(t,Ed,n)}async function _n(t,e,a){var o,n,r,i;const l=new Date().toISOString(),d=t?.host,s=hi(e,a),{url:u,isLocalRouter:p,isAnthropic:m,groupId:c}=s;if(p&&typeof d?.spawn!="function"&&typeof d?.request!="function")return{model:e,group:c,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:u,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!p&&typeof d?.request!="function")return{model:e,group:c,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:u,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const v=p?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:m?{"x-api-key":a.defaultKey,Authorization:`Bearer ${a.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${a.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},y=m?{model:e,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:e,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},h=Date.now();try{let g=0,w="",C=null,f=0,N=null,_=null;if(p&&typeof d?.spawn=="function"){const B=await vd(t,e);g=B.status,f=B.latencyMs,N=((o=B.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,_=((n=B.headers)==null?void 0:n["x-nexusmind-provider"])||null,B.body&&typeof B.body=="object"?(C=B.body,w=JSON.stringify(B.body)):typeof B.body=="string"?w=B.body:B.error&&(w=B.error)}else{const B=await d.request({url:u,method:"POST",headers:v,body:JSON.stringify(y),timeoutMs:p?25e3:14e3});f=Date.now()-h,g=Number(B?.status||0),w=String(B?.body||"");const L=B?.headers||{};N=L["x-nexusmind-actual-model"]||L["X-NexusMind-Actual-Model"]||null,_=L["x-nexusmind-provider"]||L["X-NexusMind-Provider"]||null}if(!g||g<200||g>=300){const B=ma(w,g||void 0);return{model:e,group:c,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:f,qualityScore:0,httpStatus:g||void 0,endpoint:u,resolvedModel:N,resolvedProvider:_,errorKind:B,errorMsg:`HTTP ${g||"err"} \xB7 ${w.slice(0,140)}`}}if(!C)try{C=JSON.parse(w)}catch{return{model:e,group:c,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:f,qualityScore:0,httpStatus:g,endpoint:u,resolvedModel:N,resolvedProvider:_,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(C!=null&&C.error){const B=typeof C.error=="string"?C.error:JSON.stringify(C.error),L=ma(B,g);return{model:e,group:c,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:f,qualityScore:0,httpStatus:g,endpoint:u,resolvedModel:N,resolvedProvider:_,errorKind:L,errorMsg:B.slice(0,140)}}let b=!1,x=!1;if(m){const B=Array.isArray(C?.content)?C.content:[],L=B.find(S=>S?.type==="tool_use"&&S?.name==="check_status");L&&L.input&&typeof L.input=="object"?(b=!0,x=!0):B.some(S=>S?.type==="text"&&String(S?.text||"").trim().length>0)&&(x=!0)}else{const B=(i=(r=C?.choices)==null?void 0:r[0])==null?void 0:i.message,L=(Array.isArray(B?.tool_calls)?B.tool_calls:[]).find(S=>{var W;return((W=S?.function)==null?void 0:W.name)==="check_status"});if(L)try{const S=typeof L.function.arguments=="string"?JSON.parse(L.function.arguments):L.function.arguments;S&&typeof S=="object"&&(b=!0,x=!0)}catch{b=!1,x=!0}else typeof B?.content=="string"&&B.content.trim().length>0&&(x=!0)}const A=Math.max(0,Math.min(25,Math.round(25-f/1e3*2.5))),T=(b?45:0)+(x?30:0)+A,k=C?.usage||{},F=Number(k.input_tokens??k.prompt_tokens??0)||0,q=Number(k.output_tokens??k.completion_tokens??0)||0,I=Pd(N||e,F,q);return{model:e,group:c,testedAt:l,online:!0,toolCallOk:b,streamOk:x,latencyMs:f,qualityScore:T,inputTokens:F,outputTokens:q,estimatedCostUsd:I,httpStatus:g,endpoint:u,resolvedModel:N,resolvedProvider:_,errorKind:"ok",...b?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(g){const w=Date.now()-h,C=String(g?.message||g),f=Ka(C);return{model:e,group:c,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:w,qualityScore:0,httpStatus:f,endpoint:u,errorKind:ma(C,f),errorMsg:C.slice(0,140)}}}async function Ha(t,e,a){const o={...Sa()},n=e.length;let r=0;const i=[...e],l=async()=>{for(;i.length>0;){const d=i.shift();if(!d)break;const s=await _n(t,d.model,d.group);o[d.model]=s,r+=1;try{a?.(r,n,s)}catch{}}};return await Promise.all([l(),l()]),await wn(t,o),o}const Dd=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let xi=!1;function Ca(t,e){if(!(!t||typeof t!="object"&&typeof t!="function"))try{return t[e]}catch{return}}function Ma(t){var e,a;const o={foundNames:[]};if(!t||typeof t!="object")return o;const n=[];try{const l=typeof((e=t.reflect)==null?void 0:e.get)=="function"?t.reflect.get("icons"):null;l&&typeof l=="object"&&n.push(l)}catch{}try{const l=typeof((a=t.reflect)==null?void 0:a.get)=="function"?t.reflect.get("ui"):null;if(l&&typeof l=="object"){n.push(l);const d=Ca(l,"icons");d&&typeof d=="object"&&n.push(d)}}catch{}const r=Ca(t,"ui");if(r&&typeof r=="object"){n.push(r);const l=Ca(r,"icons");l&&typeof l=="object"&&n.push(l)}const i=Ca(t,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Ca(t,"reflect")&&!i&&n.push(t);for(const{brand:l,keys:d}of Dd)for(const s of n){let u=!1;for(const p of d){const m=Ca(s,p);if(typeof m=="function"){o[l]=m,o.foundNames.includes(p)||o.foundNames.push(p),u=!0;break}}if(u)break}if(!xi&&n.length>0){xi=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function ga(t){const e=String(t.model||"").trim().toLowerCase(),a=String(t.platform||"").trim().toLowerCase(),o=String(t.groupId||"").trim().toLowerCase(),n=String(t.groupLabel||"").trim().toLowerCase();if(e){if(e.includes("claude")||e.startsWith("anthropic/"))return"claude";if(e.startsWith("gpt-")||e.includes("/gpt-")||/^o[134]($|[-_])/.test(e)||e.includes("codex")||e.startsWith("openai/")||e.includes("chatgpt"))return"openai";if(e.includes("gemma"))return"google";if(e.includes("gemini")||e.includes("imagen"))return"gemini";if(e.startsWith("google/"))return"google";if(e.includes("antigravity"))return"antigravity";if(e.includes("grok")||e.startsWith("xai/")||e.startsWith("x-ai/"))return"grok";if(e.includes("nemotron")||e.startsWith("nvidia/")||e.includes("nvidia-"))return"nvidia";if(e.includes("deepseek"))return"deepseek";if(e.includes("glm")||e.includes("zhipu")||e.startsWith("zai/")||e.startsWith("z-ai/"))return"glm";if(e.includes("kimi")||e.includes("moonshot"))return"kimi";if(e.includes("qwen")||e.includes("qwq"))return"qwen";if(e.includes("minimax"))return"minimax";if(e.includes("mistral")||e.includes("mixtral")||e.includes("codestral")||e.includes("magistral")||e.includes("pixtral"))return"mistral";if(e.includes("llama")||e.startsWith("meta-llama/")||e.startsWith("meta/"))return"llama"}const r=`${a} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const Ot=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),qd=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),kt="#",Ud="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",Bd="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",Sn={claude:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("image",{href:Ud,width:32,height:32})),openai:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${kt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),t("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${kt}2D2D2D`,stroke:`${kt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),t("path",{fill:`${kt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),t("polygon",{fill:`${kt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),t("path",{fill:`${kt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("image",{href:Bd,width:48,height:48})),goose:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("rect",{width:800,height:800,rx:120,fill:`${kt}09090b`}),t("path",{fill:`${kt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),t("path",{fill:`${kt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(t,e)=>t("svg",{width:e,height:e,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{fill:`${kt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),t("path",{fill:`${kt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),t("path",{fill:`${kt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),t("path",{fill:`${kt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(t,e)=>t("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},t("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function Rd(t,e,a,o){const n=e!=="unknown"?qd[e]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return t("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${a}px`,height:`${a}px`,fontSize:`${Math.max(10,Math.round(a*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const ki=new WeakMap;function wi(t,e,a){const o=Sn[e];if(typeof o!="function")return null;if(typeof t!="function")return o(t,a);let n=ki.get(t);n||(n=new Map,ki.set(t,n));const r=`${e}:${a}`;if(n.has(r))return n.get(r);const i=o(t,a);return n.set(r,i),i}function Ye(t,e){const a=t.createElement,o=e.brand||ga({model:e.model,platform:e.platform,groupId:e.groupId,groupLabel:e.groupLabel}),n=typeof e.size=="number"&&Number.isFinite(e.size)?e.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=e.title||Ot[o]||"Modelo",l=e.hostIcons||(e.hostUI?Ma(e.hostUI):null),d=l&&(o==="claude"?l.claude:o==="openai"?l.openai:o==="grok"?l.grok:o==="deepseek"?l.deepseek:o==="glm"?l.glm:o==="kimi"?l.kimi:o==="goose"?l.goose:o==="pi"?l.pi:null),s=Sn[o],u=typeof d=="function"?a(d,{size:r}):typeof s=="function"?wi(a,o,r):Rd(a,o,r,String(e.model||e.groupLabel||i));return a("span",{className:e.className?`nm-brand-logo ${e.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof d=="function"?"true":"false","data-official-artwork":typeof s=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},u)}const zo=`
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
`;function jd(t,e,a=16){const o=t.createElement,n={viewBox:"0 0 24 24",width:a,height:a,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(e){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function dt(t,e){var a,o;const n=t.createElement,r=e["aria-label"],i=e.title||r,l=jd(t,e.kind,16),d=(a=e.hostUI)==null?void 0:a.IconButton,s=(o=e.hostUI)==null?void 0:o.Tooltip;let u;if(typeof d=="function"){const p=e.destructive?"destructive-quiet":e.active?"tint":"bare";u=n(d,{"aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,icon:l,variant:p,size:"xs",shape:"control",disabled:!!(e.disabled||e.busy),title:i,onClick:e.onClick,...e.dataAttrs||{}})}else u=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,"data-active":e.active?"true":"false","data-destructive":e.destructive?"true":void 0,"data-busy":e.busy?"true":void 0,"data-icon-action":e.kind,title:i,disabled:!!(e.disabled||e.busy),onClick:e.onClick,...e.dataAttrs||{}},l);return typeof s=="function"&&i?n(s,{content:i},u):u}function Cn(t,e,a){const o=t.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":e},...a)}const _i={live:"ao vivo",stale:"desatualizado",error:"erro"};function Ja(t){if(t==null)return null;if(t instanceof Date){const e=t.getTime();return Number.isFinite(e)?e:null}if(typeof t=="number")return Number.isFinite(t)?t<1e12?t*1e3:t:null;if(typeof t=="string"&&t.trim()){const e=Date.parse(t);return Number.isFinite(e)?e:null}return null}function To(t,e=Date.now()){const a=Ja(t);if(a===null)return"sem leitura";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function Mn(t,e){var a;const o=t.createElement,n=e.state??"live",r=Ja(e.updatedAt),i=(a=e.hostUI)==null?void 0:a.RelativeTime;let l;return typeof i=="function"&&r!==null?l=o(i,{timestamp:r}):l=e.label??To(e.updatedAt,e.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":e.source,title:`${e.source} \xB7 ${_i[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},_i[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,e.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},l))}const Nn=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function Io(t){var e;if(!t||typeof t!="object")return null;try{const a=typeof((e=t.reflect)==null?void 0:e.get)=="function"?t.reflect.get("ui"):null;if(a&&typeof a=="object")return a}catch{}return t.ui&&typeof t.ui=="object"?t.ui:null}function Gd(t){return t?Object.keys(t).filter(e=>typeof t[e]=="function"):[]}const Si="nexusmind_routing_control_plane_cache_v1",Ci="nexusmind_routing_usage_cache_v1",fa=80,Wd=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],Vd=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],Kd=[25,50];function Ze(t){const e=String(t||"").trim();if(!e)return"";const a=e.split("/").filter(n=>n.length>0);if(a.length<=1)return e;const o=[];for(const n of a){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function $o(t){const e=String(t||"").trim().replace(/^nexusmind_/i,"");if(!e)return"Provedor";const a=ga({platform:e,groupId:t});return a!=="unknown"&&Ot[a]?Ot[a]:e.charAt(0).toUpperCase()+e.slice(1)}function Hd(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Si);if(!a)return null;const o=JSON.parse(a);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function Jd(t,e){var a,o;if(!(!t||!Array.isArray(t.models)))try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,Si,JSON.stringify({data:t,cachedAt:e||t.updatedAt||new Date().toISOString()}))}catch{}}function Xd(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,Ci);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function Qd(t,e,a){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Ci,JSON.stringify({sampleSize:t,byModel:e,cachedAt:a||new Date().toISOString()}))}catch{}}function Dt(t){return typeof t=="number"&&Number.isFinite(t)?Math.max(0,Math.round(t)):null}function Zd(t){if(!t||typeof t!="object")return"0 auto, 0 VIP, 0 bloq.";const e=Dt(t.autoEligibleCount),a=Dt(t.vipCount),o=Dt(t.blockedCount),n=[];return e!==null&&n.push(`${e} auto`),a!==null&&n.push(`${a} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function Na(t){return t==null||!Number.isFinite(t)?"\u2014":t>=1e3?`${(t/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(t)} ms`}function Xa(t){return t==null||!Number.isFinite(t)||t<0?"\u2014":t.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function An(t,e){return`US$ ${t.toLocaleString("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e})}`}function Mi(t,e){return e!=null&&e.isFree?"Gr\xE1tis":Number.isFinite(t)&&t>0?t<.001?`${An(t*1e3,2)}/1k`:An(t,4):typeof e?.estimatedProbeUsd=="number"&&e.estimatedProbeUsd>0?`~${An(e.estimatedProbeUsd,4)}`:"\u2014"}function Qa(t){return t.avgFirstTokenMs??t.avgDurationMs??t.pingLatencyMs??null}function Yd(t,e,a){const o=a==="asc"?1:-1;return[...t].sort((n,r)=>{let i=0;switch(e){case"model":i=Ze(n.model).localeCompare(Ze(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const l=Qa(n),d=Qa(r);if(l===null&&d===null)i=0;else{if(l===null)return 1;if(d===null)return-1;i=l-d}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const l=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,d=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=l-d;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function ec(t,e,a){const o=t.length,n=a===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(e)||1)),l=(i-1)*n,d=t.slice(l,l+n);return{items:d,page:i,totalPages:r,startIdx:o===0?0:l+1,endIdx:l+d.length,total:o}}const Ni=`
${zo}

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
`;function Ai(t,e,a,o){const n=t.createElement,r=Ja(a),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):To(a,o)}function zi(t,e){const a=t.react,o=a.createElement,n=Io(t);return function({models:r,disabledModels:i,modelTests:l,onTestSingleModel:d,onNotify:s,vipPolicy:u,onSetModelAccessMode:p,onQuickProtectVips:m,qualityBench:c,onUpdateQualityBench:v,quarantines:y,initialControlPlane:h,hostUI:g,nowMs:w}){var C,f;const N=g!==void 0?g:n,_=a.useMemo(()=>Ma(t),[]),b=w??Date.now(),x=a.useMemo(()=>{if(h)return{data:h,status:"live",fetchedAt:typeof h.updatedAt=="string"?h.updatedAt:new Date(b).toISOString()};const M=Hd();return M?{data:M.data,status:"stale",fetchedAt:M.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[h]),A=a.useMemo(()=>Xd(),[]),[T,k]=a.useState("geral"),[F,q]=a.useState("all"),[I,B]=a.useState(()=>pa()),[L,S]=a.useState(()=>A?.byModel||{}),[W,O]=a.useState(()=>A?.sampleSize||0),[V,X]=a.useState(!1),[H,ee]=a.useState(!1),[R,de]=a.useState(null),[fe,re]=a.useState(""),[P,Y]=a.useState(null),[J,U]=a.useState(!1),[ie,Z]=a.useState(""),[ve,$]=a.useState("rank"),[j,ne]=a.useState("asc"),[Te,Ae]=a.useState(25),[Ve,Be]=a.useState(1),[qe,He]=a.useState(null),[et,ut]=a.useState(null),[Pe,ct]=a.useState(()=>x.data),[z,ge]=a.useState(()=>x.status),[pe,he]=a.useState(()=>x.fetchedAt),Ie=a.useCallback(async()=>{const M=t?.host;if(typeof M?.readFile=="function")for(const oe of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const me=await M.readFile(oe);if(!me)continue;const _e=typeof me=="string"?me:new TextDecoder("utf-8").decode(me instanceof Uint8Array?me:new Uint8Array(me)),ke=JSON.parse(_e);if(ke&&Array.isArray(ke.models)){const Se=typeof ke.updatedAt=="string"?ke.updatedAt:new Date().toISOString();ct(ke),ge("live"),he(Se),Jd(ke,Se);return}}catch{}},[]);a.useEffect(()=>{h||Ie()},[Ie,h]);const te=M=>{B(oe=>{const me=M(oe);return zd(me),me})},le=a.useMemo(()=>{var M,oe;try{const me=((oe=(M=t?.agents)==null?void 0:M.snapshot)==null?void 0:oe.call(M))||{},_e=[],ke=new Set;for(const Se of[me.running,me.agents])if(Array.isArray(Se))for(const Qe of Se)!(Qe!=null&&Qe.key)||ke.has(Qe.key)||(ke.add(Qe.key),_e.push(Qe));return _e.sort((Se,Qe)=>String(Se.name||Se.key).localeCompare(String(Qe.name||Qe.key)))}catch{return[]}},[r.length,P]);a.useEffect(()=>{!fe&&le.length>0&&re(le[0].key)},[le,fe]);const tt=a.useCallback(async()=>{const M=await Zt(t);(M.sampleSize>0||Object.keys(M.byModel).length>0)&&(S(M.byModel),O(M.sampleSize),Qd(M.sampleSize,M.byModel))},[]);a.useEffect(()=>{tt()},[tt]);const Fe=a.useMemo(()=>Yt({catalogModels:r,groups:e,usageByModel:L,usageSampleSize:W,liveProbes:l,disabledModels:i,tier:T,policy:I,vipPolicy:u,qualityBench:c,quarantines:y,controlPlaneModels:Array.isArray(Pe?.models)?Pe.models:void 0,controlPlaneTierLadders:Pe!=null&&Pe.tierFallbackGroups&&typeof Pe.tierFallbackGroups=="object"?Pe.tierFallbackGroups:void 0}),[r,L,W,l,i,T,I,u,c,y,Pe]);a.useEffect(()=>{Fe.models.length!==0&&bn(t,Fe)},[Fe]);const K=a.useMemo(()=>{const M=new Map;let oe=0;for(const me of Fe.models){if(me.isDisabled)continue;oe+=1;const _e=me.group||"nexusmind_openai",ke=M.get(_e);if(ke)ke.count+=1;else{const Se=e[_e],Qe=$o(Se?.groupName||_e),da=ga({platform:me.platform||Se?.platformKey,groupId:_e,groupLabel:Qe});M.set(_e,{id:_e,label:Qe,brand:da,count:1})}}return{totalActive:oe,providers:Array.from(M.values()).sort((me,_e)=>_e.count-me.count||me.label.localeCompare(_e.label))}},[Fe.models,e]),E=a.useMemo(()=>{const M=ie.trim().toLowerCase();return Fe.models.filter(oe=>{if(oe.isDisabled||F!=="all"&&oe.group!==F||I.forceFree&&!oe.isFree||J&&!oe.eligibleForAuto)return!1;if(M){const me=Ze(oe.model).toLowerCase();if(!oe.model.toLowerCase().includes(M)&&!me.includes(M))return!1}return!0})},[Fe.models,F,I.forceFree,J,ie]),ce=a.useMemo(()=>Yd(E,ve,j),[E,ve,j]),ye=a.useMemo(()=>ec(ce,Ve,Te),[ce,Ve,Te]);a.useEffect(()=>{Ve>ye.totalPages&&Be(ye.totalPages)},[Ve,ye.totalPages]);const Re=M=>{ve===M?ne(oe=>oe==="asc"?"desc":"asc"):($(M),ne(M==="model"||M==="latency"||M==="cost"||M==="rank"?"asc":"desc")),Be(1)},Ce=Fe.bestByTier[T]||null,at=I.tierPins[T]||null,it=M=>{te(oe=>{const me=M.toLowerCase(),_e=oe.autoAssignBlocked.some(ke=>ke.toLowerCase()===me)?oe.autoAssignBlocked.filter(ke=>ke.toLowerCase()!==me):[...oe.autoAssignBlocked,M];return{...oe,autoAssignBlocked:_e}})},ot=M=>{te(oe=>{const me={...oe.tierPins};return me[T]===M?delete me[T]:me[T]=M,{...oe,tierPins:me}})},Ft=async()=>{const M=ye.items.slice(0,6);if(M.length!==0){X(!0),s({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${M.length} modelos...`});try{await Promise.all(M.map(oe=>d(oe.model))),await tt(),s({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{X(!1)}}},ht=async()=>{const M=ye.items.slice(0,8);if(M.length!==0){ee(!0),de(`Eval 0/${M.length}`),s({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${M.length} modelos...`});try{const oe=M.map(Se=>({model:Se.model,group:e[Se.group]||xt(Se.model,e)})),me=await Ha(t,oe,(Se,Qe)=>{de(`Eval ${Se}/${Qe}`)});v?.(me),await kn(t,me),await tt();const _e=M.map(Se=>me[Se.model]).filter(Boolean),ke=_e.filter(Se=>Se.online&&Se.toolCallOk).length;s({type:"success",text:`Eval conclu\xEDdo: ${ke}/${_e.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(oe){s({type:"error",text:`Erro no eval manual: ${oe?.message||oe}`})}finally{ee(!1),de(null)}}},Pt=async(M,oe)=>{const me=t?.agents,_e=le.find(ke=>ke.key===fe);if(!_e||typeof me?.save!="function"){s({type:"error",text:"Selecione um agente para aplicar o modelo."});return}Y(M);try{const ke={..._e.config&&typeof _e.config=="object"?_e.config:{},model:M,provider:oe};await me.save(_e.key,{config:ke}),s({type:"success",text:`${_e.name||_e.key} atualizado para ${Ze(M)}.`})}catch(ke){s({type:"error",text:`Falha ao aplicar: ${ke?.message||ke}`})}finally{Y(null)}},Je=Pe?.summary||null,zt=Array.isArray(Pe?.models)?Pe.models:[],lt=Array.isArray(Pe?.providerHealth)?Pe.providerHealth:[],G=typeof((C=t?.decisions)==null?void 0:C.decide)=="function",Me=zt.filter(M=>M.evalApproved),Ue=Me.length>0?Math.round(Me.reduce((M,oe)=>M+Number(oe.latencyMs||0),0)/Me.length):null,Ne=a.useMemo(()=>zt.length>0?zt.slice(0,8).map(M=>{var oe;return{model:String(M.model||""),displayName:Ze(String(M.model||"")),provider:String(M.provider||""),score:Math.max(0,Math.min(100,Number(M.evalScore??0))),latencyMs:typeof M.latencyMs=="number"?M.latencyMs:null,online:M.online!==!1,evalApproved:!!M.evalApproved,policyState:String(M.policyState||"auto"),prodSuccessPct:typeof((oe=M.prod24h)==null?void 0:oe.successRate24hPct)=="number"?M.prod24h.successRate24hPct:null}}):Fe.models.filter(M=>!M.isDisabled).slice(0,8).map(M=>({model:M.model,displayName:Ze(M.model),provider:M.group,score:Math.max(0,Math.min(100,Number(M.score??0))),latencyMs:Qa(M),online:M.online!==!1,evalApproved:M.score>=fa&&M.toolCallOk!==!1,policyState:M.accessMode,prodSuccessPct:null})),[zt,Fe.models]),St=a.useMemo(()=>{if(lt.length>0)return lt.map(oe=>{const me=Dt(oe.total)??0,_e=Dt(oe.approved)??0,ke=Dt(oe.online)??0,Se=me>0?Math.round(_e/me*100):Math.max(0,Math.min(100,Number(oe.healthPct??0)));return{provider:String(oe.provider||""),displayName:$o(String(oe.provider||"")),approved:_e,total:me,online:ke,healthPct:Se,avgLatencyMs:typeof oe.avgLatencyMs=="number"?oe.avgLatencyMs:null}});const M=new Map;for(const oe of Fe.models){if(oe.isDisabled)continue;const me=oe.group||"nexusmind_openai",_e=M.get(me)||{total:0,approved:0,online:0,latSum:0,latN:0};_e.total+=1,oe.score>=fa&&oe.toolCallOk!==!1&&(_e.approved+=1),oe.online===!0&&(_e.online+=1);const ke=Qa(oe);typeof ke=="number"&&ke>0&&(_e.latSum+=ke,_e.latN+=1),M.set(me,_e)}return Array.from(M.entries()).map(([oe,me])=>({provider:oe,displayName:$o(oe),approved:me.approved,total:me.total,online:me.online,healthPct:me.total>0?Math.round(me.approved/me.total*100):0,avgLatencyMs:me.latN>0?Math.round(me.latSum/me.latN):null}))},[lt,Fe.models]),Xe=z==="live"?"Ao vivo":z==="stale"?"Em cache":"Atualizando",je=z==="live"?"ok":z==="stale"?"warn":"neutral",Tt=(M,oe,me)=>{const _e=ve===oe,ke=_e?j==="asc"?"ascending":"descending":"none",Se=_e?j==="asc"?"\u2191":"\u2193":"";return o("th",{key:oe,"aria-sort":ke,"data-align":me,"data-sort-col":oe},o("button",{type:"button",className:"rt-sort-btn","data-active":_e?"true":"false",onClick:()=>Re(oe),title:`Ordenar por ${M}`},o("span",null,M),Se?o("span",{"aria-hidden":"true"},Se):null))},Ur=Ne.length>0||St.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},Ni),Je&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},Pe!=null&&Pe.evalVersion?`Eval ${Pe.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":z},o("span",{className:"rt-dot","data-tone":je,"aria-hidden":"true"}),o("span",null,Xe),pe?o("span",{"data-snapshot-age":"true"},Ai(a,N,pe,b)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Dt(Je.approvedCount)??0}/${Dt(Je.totalEvaluated)??0}`,sub:Zd(Je),tone:"ok"},{label:"Sucesso real em 24h",val:typeof Je.prodSuccessRate24hPct=="number"&&Number.isFinite(Je.prodSuccessRate24hPct)?`${Je.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Dt(Je.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Dt(Je.prodErrors24h)??0} erros`,tone:(Je.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:Na(Ue),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:G?"Decision API":"Eval-First",sub:I.forceFree?"Modo :free ativo":`Auto #1: ${(f=Pe?.bestByTier)!=null&&f.geral?Ze(String(Pe.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map(M=>o("div",{key:M.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},M.label),o("span",{className:"rt-kpi-val","data-tone":M.tone},M.val),o("span",{className:"rt-kpi-sub",title:M.sub},M.sub))))),Ur&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>He(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!Je&&o("span",{className:"rt-meta-age","data-snapshot-status":z},o("span",{className:"rt-dot","data-tone":je,"aria-hidden":"true"}),o("span",null,Xe),pe?o("span",{"data-snapshot-age":"true"},Ai(a,N,pe,b)):null)),qe&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},qe.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${Xa(qe.score)} / 100 (${qe.score>=fa?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${Na(qe.latencyMs)}${typeof qe.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(qe.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},Ne.map(M=>{const oe=M.online?M.policyState==="blocked"?"warn":M.policyState==="vip"?"accent":M.score>=fa?"ok":"warn":"danger",me=qe?.model===M.model;return o("div",{key:M.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":me?"true":"false","data-chart-model-row":M.model,onMouseEnter:()=>He(M),onFocus:()=>He(M),onBlur:()=>He(null)},o("div",{className:"rt-model-bar-id",title:M.model},Ye(a,{model:M.model,groupId:M.provider,size:16,hostIcons:_}),o("span",{className:"rt-model-bar-name"},M.displayName)),o("div",{className:"rt-track-wrap",title:`Nota ${Xa(M.score)} (limiar de aprova\xE7\xE3o: ${fa})`},o("div",{className:"rt-track-approved-zone","aria-hidden":"true"}),o("div",{className:"rt-track-threshold","data-threshold-marker":String(fa),"aria-hidden":"true"}),o("div",{className:"rt-track-fill","data-tone":oe,style:{width:`${Math.max(3,Math.min(100,M.score))}%`}})),o("span",{className:"rt-bar-score"},Xa(M.score)),o("span",{className:"rt-bar-lat"},Na(M.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${fa} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>ut(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${St.length} provedores`)),et&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},et.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${et.approved}/${et.total} aprovados (${et.healthPct}%), ${et.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${Na(et.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},St.map(M=>{const oe=Math.max(0,Math.min(100,M.healthPct)),me=M.online>0&&oe>=70?"ok":M.online>0||oe>=40?"warn":"danger",_e=oe>=70?"ok":oe>=40?"warn":"danger",ke=et?.provider===M.provider;return o("div",{key:M.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":ke?"true":"false","data-chart-provider-row":M.provider,onMouseEnter:()=>ut(M),onFocus:()=>ut(M),onBlur:()=>ut(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},Ye(a,{platform:M.provider,groupId:M.provider,groupLabel:M.displayName,size:16,hostIcons:_}),o("span",{className:"rt-prov-name"},M.displayName),o("span",{className:"nm-led","data-tone":me,"data-provider-led":M.provider,title:`${M.online} online`,"aria-label":`${M.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${M.approved}/${M.total} aprov.`),o("span",null,Na(M.avgLatencyMs)))),o("div",{className:"rt-track-wrap",title:`${M.approved} de ${M.total} aprovados (${oe}%)`},o("div",{className:"rt-track-fill","data-tone":_e,style:{width:`${Math.max(oe>0?4:0,oe)}%`}})))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},Pe?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":F==="all"?"true":"false",onClick:()=>{q("all"),Be(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(K.totalActive))),K.providers.map(M=>o("button",{key:M.id,type:"button",className:"rt-chip","data-provider-chip":M.id,"data-active":F===M.id?"true":"false",onClick:()=>{q(M.id),Be(1)}},Ye(a,{brand:M.brand,groupId:M.id,groupLabel:M.label,size:14,hostIcons:_}),o("span",null,M.label),o("span",{className:"rt-chip-count"},String(M.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},m&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:m},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:ht,disabled:H||V||ye.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},H?R||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Ft,disabled:V||H},V?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:T,onChange:M=>{k(M.target.value),Be(1)}},Wd.map(M=>o("option",{key:M.id,value:M.id},M.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:I.strategy,onChange:M=>{te(oe=>({...oe,strategy:M.target.value})),Be(1)}},Vd.map(M=>o("option",{key:M.id,value:M.id},M.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:I.maxCostPerReqUsd===null?"":String(I.maxCostPerReqUsd),onChange:M=>{const oe=M.target.value?Number(M.target.value):null;te(me=>({...me,maxCostPerReqUsd:oe})),Be(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:ie,onChange:M=>{Z(M.target.value),Be(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":J?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:J,onChange:M=>{U(!!M.target.checked),Be(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":I.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:I.forceFree,onChange:M=>{te(oe=>({...oe,forceFree:!!M.target.checked})),Be(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":Ce?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},Ce!=null&&Ce.pinned?"Fixado":"Auto #1"),Ce&&Ye(a,{model:Ce.model,platform:Ce.platform,groupId:Ce.group,size:16,hostIcons:_}),o("span",{className:"rt-winner-name",title:Ce?Ce.model:void 0},Ce?Ze(Ce.model):"Nenhum eleg\xEDvel"),Ce&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${Xa(Ce.score)}, ${Ce.calls.toLocaleString("pt-BR")} reqs, ${Mi(Ce.avgCostUsd)}`)),le.length>0&&(()=>{var M,oe;const me=le.find(Se=>Se.key===fe)||le[0],_e=String(((M=me?.config)==null?void 0:M.model)||"").trim(),ke=String(((oe=me?.config)==null?void 0:oe.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:_e?`Modelo atual: ${_e}`:"Modelo padr\xE3o"},Ye(a,{model:_e||void 0,groupId:ke||void 0,size:16,hostIcons:_})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:fe,onChange:Se=>re(Se.target.value)},le.map(Se=>o("option",{key:Se.key,value:Se.key},Se.name||Se.key)))),Ce&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>Pt(Ce.model,Ce.group),disabled:P!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),Tt("Modelo","model"),Tt("Nota","score","right"),Tt("Lat\xEAncia p50","latency","right"),Tt("Chamadas","calls","right"),Tt("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,ye.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):ye.items.map((M,oe)=>{var me;const _e=(ye.page-1)*Te+oe+1,ke=Ze(M.model),Se=at===M.model,Qe=M.quarantined?"danger":M.online===!0?"ok":M.online===!1?"danger":"idle",da=M.quarantined?"Quarentena":M.online===!0?"Online":M.online===!1?"Erro":"Sem teste",wa=$o(M.group),$e=Qa(M),Br=Mi(M.avgCostUsd,{isFree:M.isFree,estimatedProbeUsd:((me=c?.[M.model])==null?void 0:me.estimatedCostUsd)??null}),cn=p?Cn(a,`Modo de acesso de ${ke}`,[dt(a,{kind:"auto","aria-label":`Auto para ${ke}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:M.accessMode==="auto",hostUI:N,onClick:()=>p(M.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":M.model}}),dt(a,{kind:"vip","aria-label":`VIP para ${ke}`,title:"VIP: reservado para Iris e Conselho",active:M.accessMode==="vip",hostUI:N,onClick:()=>p(M.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":M.model}}),dt(a,{kind:"block","aria-label":`Bloquear ${ke}`,title:"Bloqueado para roteamento autom\xE1tico",active:M.accessMode==="blocked",destructive:!0,hostUI:N,onClick:()=>p(M.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":M.model}})]):dt(a,{kind:M.autoAssignBlocked?"block":"auto","aria-label":M.autoAssignBlocked?`Desbloquear ${ke}`:`Bloquear ${ke} para auto`,title:M.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!M.autoAssignBlocked,destructive:M.autoAssignBlocked,hostUI:N,onClick:()=>it(M.model)});return o("tr",{key:M.model,"data-ranking-row":M.model,"data-blocked":M.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String(_e)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},Ye(a,{model:M.model,platform:M.platform,groupId:M.group,size:16,hostIcons:_})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:M.model,"data-model-display":"true"},ke),Se&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),M.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,wa),M.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":M.toolCallOk?"true":"false",title:M.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},M.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":Qe==="idle"?void 0:Qe,title:M.inLadder?`Ativo na escada${M.ladderTiers.length?` (${M.ladderTiers.join(", ")})`:""}`:M.ladderExclusionReason||da},o("span",{className:"nm-led","data-tone":Qe==="idle"?void 0:Qe}),da))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},Xa(M.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},Na($e)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},M.calls>0?M.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},Br),o("td",{"data-col":"mode"},cn),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},dt(a,{kind:"pin","aria-label":Se?`Desafixar ${ke}`:`Fixar ${ke} neste tier`,title:Se?"Desafixar deste tier":`Fixar como padr\xE3o para ${T}`,active:Se,hostUI:N,onClick:()=>ot(M.model),dataAttrs:{"data-row-action":"pin","data-model":M.model}}),dt(a,{kind:"test","aria-label":`Testar ${ke}`,title:"Testar lat\xEAncia e resposta HTTP 200",hostUI:N,onClick:()=>void d(M.model),dataAttrs:{"data-row-action":"test","data-model":M.model}}),dt(a,{kind:"apply","aria-label":`Aplicar ${ke} no agente`,title:le.length===0?"Nenhum agente selecionado":M.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:le.length===0||M.accessMode==="blocked"||P===M.model,busy:P===M.model,hostUI:N,onClick:()=>void Pt(M.model,M.group),dataAttrs:{"data-row-action":"apply","data-model":M.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,ye.total===0?"0 modelos":`Mostrando ${ye.startIdx}\u2013${ye.endIdx} de ${ye.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},Kd.map(M=>o("button",{key:M,type:"button",className:"nm-seg-btn","data-page-size":String(M),"data-active":Te===M?"true":"false",onClick:()=>{Ae(M),Be(1)}},`${M}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:ye.page<=1,onClick:()=>Be(M=>Math.max(1,M-1))},"Anterior"),o("span",{className:"nm-num"},`${ye.page}/${ye.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:ye.page>=ye.totalPages,onClick:()=>Be(M=>Math.min(ye.totalPages,M+1))},"Pr\xF3xima")))))}}const Fo="https://nexusmind.digital/api/v1",tc=`${Fo}/mcp`,zn="nm_api_cache_v2:";function Po(t){if(!t)return!1;const e=t.trim();return e.startsWith("mcp_at_")||e.startsWith("mcp_")}function Gt(t){if(!t)return"";const e=[];for(const[a,o]of Object.entries(t))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;e.push(`${encodeURIComponent(a)}=${encodeURIComponent(n.map(String).join(","))}`)}else e.push(`${encodeURIComponent(a)}=${encodeURIComponent(String(o))}`);return e.length>0?`?${e.join("&")}`:""}function Ti(t,e){let a;try{a=t?JSON.parse(t):null}catch{return{ok:!1,error:{http_status:e,message:e>=200&&e<300?"Resposta JSON inv\xE1lida da API":`HTTP ${e}`}}}if(e<200||e>=300){const o=a&&typeof a.message=="string"&&a.message||a?.error&&typeof a.error.message=="string"&&a.error.message||`HTTP ${e}`;return{ok:!1,error:{http_status:e,message:o,code:typeof a?.code=="number"?a.code:void 0}}}if(a&&typeof a=="object"&&"code"in a){const o=Number(a.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:e,code:o,message:typeof a.message=="string"&&a.message?a.message:`Erro da API (code ${o})`}};if("data"in a)return{ok:!0,data:a.data}}return{ok:!0,data:a}}function ac(t,e){var a,o,n,r,i,l,d;if(e<200||e>=300)return{ok:!1,error:{http_status:e,message:`MCP HTTP ${e}`}};let s=t.trim();if(s.startsWith("event:")||s.startsWith("data:")){const m=s.split(/\r?\n/).filter(c=>c.startsWith("data:")).map(c=>c.slice(5).trim()).filter(Boolean);m.length>0&&(s=m[m.length-1])}let u;try{u=JSON.parse(s)}catch{return{ok:!1,error:{http_status:e,message:"Resposta MCP JSON inv\xE1lida"}}}if(u!=null&&u.error)return{ok:!1,error:{http_status:e,code:typeof u.error.code=="number"?u.error.code:void 0,message:u.error.message||"Erro JSON-RPC MCP"}};if((a=u?.result)!=null&&a.isError){const m=((r=(n=(o=u.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:e,message:String(m)}}}const p=(d=(l=(i=u?.result)==null?void 0:i.content)==null?void 0:l[0])==null?void 0:d.text;if(typeof p=="string"&&p.trim())try{const m=JSON.parse(p);if(m&&typeof m=="object")return"result"in m&&m.result&&typeof m.result=="object"&&"data"in m.result?{ok:!0,data:m.result.data}:"code"in m&&Number(m.code)!==0?{ok:!1,error:{http_status:e,code:Number(m.code),message:m.message||`MCP erro code ${m.code}`}}:"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}catch{return{ok:!1,error:{http_status:e,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(u!=null&&u.result&&typeof u.result=="object"&&"structuredContent"in u.result){const m=u.result.structuredContent;return m&&typeof m=="object"&&"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}return{ok:!1,error:{http_status:e,message:"Resposta MCP sem payload"}}}function Eo(t,e=Date.now()){if(!t)return"sem data";const a=Date.parse(t);if(!Number.isFinite(a))return"sem data";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function Tn(t,e=Date.now()){var a,o,n;if(t.status==="live"){const r=Eo(t.fetched_at,e),i=t.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(t.status==="stale"){const r=Eo(t.fetched_at,e),i=(a=t.error)!=null&&a.http_status?` \xB7 HTTP ${t.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(t.status==="empty"){const r=Eo(t.fetched_at,e);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=t.error)!=null&&o.http_status?`erro HTTP ${t.error.http_status}`:(n=t.error)!=null&&n.message?`erro: ${t.error.message}`:"indispon\xEDvel"}function In(t,e,a){const o=Ii(a);if(e&&o){const n=$i(o,e);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:t}}return{status:"empty",data:null,fetched_at:null,source:"none",route:t}}function Ii(t){if(t!==void 0)return t;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function $i(t,e){if(!t)return null;try{const a=t.getItem(`${zn}${e}`);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function oc(t,e,a){if(t)try{t.setItem(`${zn}${e}`,JSON.stringify(a))}catch{}}function va(t,e){const a=(e.baseUrl||Fo).replace(/\/+$/,""),o=e.mcpUrl||`${a}/mcp`,n=e.timeoutMs??1e4,r=e.now||(()=>new Date),i=e.userAgent||"BuzzDesktop/NexusMindPlugin-v2",l=Ii(e.storage);async function d(s){var u;const p=Gt(s.query),m=`${s.path}${p}`,c=`${a}${m}`,v=$i(l,s.cacheKey),y=_=>v?{status:"stale",data:v.data,fetched_at:v.fetched_at,source:"cache",route:m,error:_}:{status:"error",data:null,fetched_at:null,source:"none",route:m,error:_},h=(_,b)=>{const x=r().toISOString();return oc(l,s.cacheKey,{data:_,fetched_at:x,source:b}),{status:_==null||s.isEmpty&&s.isEmpty(_)?"empty":"live",data:_,fetched_at:x,source:b,route:m}};if(!((u=t?.host)!=null&&u.request))return y({http_status:null,message:"ctx.host.request indispon\xEDvel"});const g=await e.getToken(),w=typeof g=="string"?g.trim():"";if(!w)return y({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const C={Authorization:`Bearer ${w}`,Accept:"application/json","User-Agent":i};let f;s.method==="POST"&&s.body!==void 0&&(C["Content-Type"]="application/json",f=JSON.stringify(s.body));let N=null;try{const _=await t.host.request({url:c,method:s.method,headers:C,body:f,timeoutMs:n}),b=Ti(_.body,_.status);if(b.ok)return h(b.data,"rest");N=b.error}catch(_){N={http_status:null,message:_!=null&&_.message?String(_.message):"Erro de rede ao consultar NexusMind"}}if(s.mcpFallback&&(N.http_status===401||N.http_status===403)&&Po(w)&&s.mcpFallback)try{const _=s.mcpFallback.buildArguments?s.mcpFallback.buildArguments():{},b=await t.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${w}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:s.mcpFallback.toolName,arguments:_}}),timeoutMs:n}),x=ac(b.body,b.status);return x.ok?h(x.data,"mcp"):y(x.error)}catch(_){return y({http_status:N.http_status,message:_!=null&&_.message?String(_.message):N.message})}return y(N)}return{getUserProfile(){return d({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return d({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return d({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:s=>!Array.isArray(s?.platform_quotas)||s.platform_quotas.length===0})},getDashboardSnapshotV2(s){const u=Gt(s);return d({method:"GET",path:"/usage/dashboard/snapshot-v2",query:s,cacheKey:`dashboard_snapshot_v2:${u||"default"}`})},getDashboardStats(){return d({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(s){const u=Gt(s);return d({method:"GET",path:"/usage/dashboard/trend",query:s,cacheKey:`dashboard_trend:${u||"default"}`,isEmpty:p=>!Array.isArray(p?.trend)||p.trend.length===0})},getDashboardModels(s){const u=Gt(s);return d({method:"GET",path:"/usage/dashboard/models",query:s,cacheKey:`dashboard_models:${u||"default"}`,isEmpty:p=>!Array.isArray(p?.models)||p.models.length===0})},getUsageStats(s){const u=Gt(s);return d({method:"GET",path:"/usage/stats",query:s,cacheKey:`usage_stats:${u||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>s?{query:s}:{}}})},listUsage(s){const u=Gt(s);return d({method:"GET",path:"/usage",query:s,cacheKey:`usage_list:${u||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>s?{query:s}:{}}})},listUsageErrors(s){const u=Gt(s);return d({method:"GET",path:"/usage/errors",query:s,cacheKey:`usage_errors:${u||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},listApiKeys(s){const u=Gt(s);return d({method:"GET",path:"/keys",query:s,cacheKey:`api_keys:${u||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},listAvailableGroups(){return d({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getUserGroupRates(){return d({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:s=>!s||typeof s!="object"||Object.keys(s).length===0})},getApiKeysUsage(s){const u=[...s].sort((p,m)=>p-m);return d({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:s},cacheKey:`api_keys_usage:${u.join(",")||"empty"}`,isEmpty:p=>!(p!=null&&p.stats)||Object.keys(p.stats).length===0})},listAvailableChannels(){return d({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getSubscriptionsSummary(){return d({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:s=>!Array.isArray(s?.subscriptions)||s.subscriptions.length===0})},getChannelMonitorV2Snapshot(s){const u=Gt(s);return d({method:"GET",path:"/channel-monitor-v2/snapshot",query:s,cacheKey:`channel_monitor_v2_snapshot:${u||"default"}`})}}}const Aa="buzz-agent:",ea="n\xE3o atribu\xEDdo";function $n(t){if(typeof t!="string")return ea;const e=t.trim();if(!e||!e.toLowerCase().startsWith(Aa))return ea;const a=e.slice(Aa.length),o=a.indexOf(":");return(o===-1?a:a.slice(0,o)).trim().toLowerCase()||ea}function Za(t,e){if(!Array.isArray(t)||t.length===0)return null;const a=[...t].sort((i,l)=>i-l),o=a.length,n=Math.max(0,Math.min(o-1,Math.ceil(e/100*o)-1)),r=a[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function Lo(t){if(typeof t=="boolean"||t==null)return 0;const e=Number(t);return!Number.isFinite(e)||e<=0?0:Math.trunc(e)}function Fi(t){if(typeof t=="boolean"||t==null)return 0;const e=Number(t);return!Number.isFinite(e)||e<=0?0:e}function Pi(t){if(typeof t=="boolean"||t==null)return null;const e=Number(t);return!Number.isFinite(e)||e<0?null:e}function Fn(t){return Math.round(t*1e6)/1e6}function Ei(t){if(!t||typeof t!="object")return!1;if(t.is_error===!0||typeof t.error=="string"&&t.error.trim().length>0||t.error&&typeof t.error=="object"&&Object.keys(t.error).length>0)return!0;const e=String(t.status||"").trim().toLowerCase();if(e==="error"||e==="failed"||e==="failure")return!0;for(const a of[t.status_code,t.http_status])if(typeof a=="number"&&Number.isFinite(a)&&a>=400)return!0;return!1}function Li(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function Oi(t,e){t.requests+=1,Ei(e)&&(t.errorCount+=1),t.inputTokens+=Lo(e.input_tokens),t.outputTokens+=Lo(e.output_tokens),t.cacheCreationTokens+=Lo(e.cache_creation_tokens),t.cacheReadTokens+=Lo(e.cache_read_tokens),t.actualCost+=Fi(e.actual_cost),t.totalCost+=Fi(e.total_cost);const a=Pi(e.duration_ms);a!==null&&t.durations.push(a);const o=Pi(e.first_token_ms);o!==null&&t.firstTokens.push(o)}function Di(t){const e=t.requests,a=t.errorCount,o=t.cacheCreationTokens+t.cacheReadTokens,n=t.inputTokens+t.outputTokens+o;return{requests:e,error_count:a,error_rate:e>0?Fn(a/e):0,tokens:{input:t.inputTokens,output:t.outputTokens,cache_creation:t.cacheCreationTokens,cache_read:t.cacheReadTokens,cache:o,total:n},actual_cost:Fn(t.actualCost),total_cost:Fn(t.totalCost),duration_ms:{p50:Za(t.durations,50),p95:Za(t.durations,95)},first_token_ms:{p50:Za(t.firstTokens,50),p95:Za(t.firstTokens,95)}}}function Ya(t){const e=new Map,a=Li();let o=0,n=0;for(const l of t||[]){if(!l||typeof l!="object")continue;const d=$n(l.session_id);d===ea?n+=1:o+=1;let s=e.get(d);s||(s=Li(),e.set(d,s)),Oi(s,l),Oi(a,l)}const r=Array.from(e.entries()).map(([l,d])=>({agent:l,...Di(d)}));r.sort((l,d)=>d.actual_cost!==l.actual_cost?d.actual_cost-l.actual_cost:d.requests!==l.requests?d.requests-l.requests:l.agent<d.agent?-1:l.agent>d.agent?1:0);const i=Di(a);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const qi="https://nexusmind.digital/api/v1/mcp/oauth/token",Ui=90,Bi=600,ta="Sess\xE3o expirada. Clique em Conectar conta",Ri="Conta NexusMind",Pn=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function eo(t){if(!t||typeof t!="object")return null;const e=t.account&&typeof t.account=="object"?t.account:t,a=typeof e.id=="number"&&Number.isFinite(e.id)?e.id:void 0,o=typeof e.username=="string"&&e.username.trim().length>0?e.username.trim():void 0,n=typeof e.email=="string"&&e.email.trim().length>0?e.email.trim():void 0,r=typeof e.updated_at=="number"&&Number.isFinite(e.updated_at)?e.updated_at:void 0;return a===void 0&&!o&&!n?null:{...a!==void 0?{id:a}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function En(t,e){const a=[t?.username,t?.email,e?.username,e?.email];for(const o of a)if(typeof o=="string"&&o.trim().length>0)return o.trim();return Ri}async function Ln(t){var e;if(!((e=t?.host)!=null&&e.readFile))return null;for(const a of Pn)try{const o=await t.host.readFile(a);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:a,data:r}}catch{}return null}async function Oo(t,e){var a,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(e,null,2);if((a=t?.host)!=null&&a.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await t.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of Pn)try{if((o=t?.host)!=null&&o.writeFile)return await t.host.writeFile(r,n),!0}catch{}return!1}function nc(t){var e;const a=t?.access_token||t?.token||((e=t?.token_data)==null?void 0:e.access_token);return typeof a=="string"?a.trim():""}function Do(t){var e;const a=((e=t?.token_data)==null?void 0:e.refresh_token)||t?.refresh_token;return typeof a=="string"?a.trim():""}function rc(t){var e;const a=t?.client_id||((e=t?.token_data)==null?void 0:e.client_id);return typeof a=="string"?a.trim():""}function On(t){var e;const a=[(e=t?.token_data)==null?void 0:e.updated_at,t?.updated_at,t?.started_at];for(const o of a){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function ji(t){var e;const a=((e=t?.token_data)==null?void 0:e.expires_in)??t?.expires_in,o=Number(a);return Number.isFinite(o)&&o>0?o:Bi}function ic(t,e){if(t!==400&&t!==401)return!1;const a=String(e||"").trim();if(!a)return!1;try{const o=JSON.parse(a),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return a.toLowerCase().includes("invalid_grant")}function Dn(t,e={}){const a=e.tokenUrl||qi,o=e.proactiveMarginSec??Ui,n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/NexusMindPlugin",i=e.now??(()=>Date.now());let l=null,d=null,s=!1,u=null;const p=new Set;async function m(){const _=await Ln(t),b=_?.data??null;if(b&&d){const x=On(b),A=On(d),T=Do(b),k=Do(d);return(x>A||T&&T!==k&&!p.has(T))&&(d=b),d}return b?(d=b,b):d}function c(_){if(!s||!_)return;const b=Do(_);b&&b!==u&&!p.has(b)&&(s=!1,u=null)}async function v(_,b,x){var A,T;const k=eo(_);if(!((A=t?.host)!=null&&A.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:k};const F=new URLSearchParams({grant_type:"refresh_token",refresh_token:b,client_id:x}).toString();try{const q=await t.host.request({url:a,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:F,timeoutMs:n});if(q.status>=200&&q.status<300&&q.body){let I=null;try{I=JSON.parse(q.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:q.status,refreshed:!1,account:k}}const B=typeof I?.access_token=="string"?I.access_token.trim():"";if(!B)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:q.status,refreshed:!1,account:k};const L=typeof I?.refresh_token=="string"&&I.refresh_token.trim().length>0?I.refresh_token.trim():b,S=typeof I?.expires_in=="number"&&I.expires_in>0?I.expires_in:ji(_),W=Math.floor(i()/1e3);L!==b&&p.add(b);const O={..._,status:"authorized",client_id:x,access_token:B,token:B,updated_at:W,token_data:{..._.token_data&&typeof _.token_data=="object"?_.token_data:{},access_token:B,refresh_token:L,expires_in:S,token_type:I?.token_type||((T=_?.token_data)==null?void 0:T.token_type)||"Bearer",updated_at:W},...k?{account:k}:{}};return await Oo(t,O),d=O,s=!1,u=null,{token:B,expired:!1,error:null,transientError:!1,httpStatus:q.status,refreshed:!0,account:k}}return ic(q.status,q.body)?(p.add(b),s=!0,u=b,{token:null,expired:!0,error:ta,transientError:!1,httpStatus:q.status,refreshed:!1,account:k}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${q.status})`,transientError:!0,httpStatus:q.status,refreshed:!1,account:k}}catch(q){return{token:null,expired:!1,error:q!=null&&q.message?String(q.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:k}}}async function y(_={}){if(l)return l;const b=await m();c(b);const x=eo(b);if(s)return{token:null,expired:!0,error:ta,transientError:!1,httpStatus:401,refreshed:!1,account:x};if(!b)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const A=nc(b),T=Do(b),k=rc(b),F=On(b),q=ji(b),I=Math.floor(i()/1e3),B=q-(I-F),L=typeof _.failedToken=="string"?_.failedToken.trim():"";if(_.force&&L&&A&&A!==L&&B>=o)return{token:A,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:x};const S=!!(T&&k),W=S&&B<o;if(!(_.force||W))return{token:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:x};if(!S)return{token:_.force?null:A||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:x};if(p.has(T))return{token:null,expired:s,error:s?ta:"Refresh token j\xE1 utilizado",transientError:!s,httpStatus:s?401:null,refreshed:!1,account:x};if(l)return l;const O=v(b,T,k).finally(()=>{l===O&&(l=null)});return l=O,O}async function h(_={}){return(await y(_)).token}async function g(_){if(!_||typeof _!="object")return!1;const b=typeof _.id=="number"&&Number.isFinite(_.id)?_.id:void 0,x=typeof _.username=="string"&&_.username.trim().length>0?_.username.trim():void 0,A=typeof _.email=="string"&&_.email.trim().length>0?_.email.trim():void 0;if(b===void 0&&!x&&!A)return!1;if(l)try{await l}catch{}const T=await m();if(!T||typeof T!="object")return!1;const k=eo(T),F={...k?.id!==void 0?{id:k.id}:{},...k!=null&&k.username?{username:k.username}:{},...k!=null&&k.email?{email:k.email}:{},...b!==void 0?{id:b}:{},...x?{username:x}:{},...A?{email:A}:{},updated_at:Math.floor(i()/1e3)};if(k&&k.id===F.id&&k.username===F.username&&k.email===F.email)return!0;const q={...T,account:F},I=await Oo(t,q);return I&&(d=q),I}async function w(){const _=await m();return eo(_)}async function C(_){var b;if(l)try{await l}catch{}const x=((b=await Ln(t))==null?void 0:b.data)||{},A=Math.floor(i()/1e3),T={...x.token_data&&typeof x.token_data=="object"?x.token_data:{},access_token:_.access_token,..._.refresh_token?{refresh_token:_.refresh_token}:{},..._.expires_in?{expires_in:_.expires_in}:{},updated_at:A},k={...x,status:"authorized",access_token:_.access_token,token:_.access_token,..._.client_id?{client_id:_.client_id}:{},..._.source?{source:_.source}:{},updated_at:A,token_data:T};s=!1,u=null,p.clear();const F=await Oo(t,k);return d=k,F}function f(){l=null,d=null,s=!1,u=null,p.clear()}function N(){return{expired:s,error:s?ta:null,inFlight:!!l}}return{getAccessToken:h,getAccessTokenResult:y,saveAccountIdentity:g,getSavedAccount:w,syncAuthorizedSession:C,reset:f,getState:N}}const qo=new WeakMap;function qt(t,e){if(t&&(typeof t=="object"||typeof t=="function")){let a=qo.get(t);return a||(a=Dn(t,e),qo.set(t,a)),a}return Dn(t,e)}function Gi(t){if(t&&(typeof t=="object"||typeof t=="function")){const e=qo.get(t);e&&e.reset(),qo.delete(t)}}async function za(t){return qt(t).getAccessToken()}const Wi="https://api.nexusmind.digital/api/v1/mcp",to="nm_mcp_v1:",lc="nm_mcp_day_v1:",wt="Sess\xE3o expirada. Clique em Conectar conta",sc="Sem medi\xE7\xE3o de sa\xFAde ainda",qn=6,dc=5,Uo=100;function ao(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Ta(t,e){if(!t)return null;try{const a=t.getItem(e);if(!a)return null;const o=JSON.parse(a);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Bo(t,e,a){if(t)try{t.setItem(e,JSON.stringify(a))}catch{}}function Vi(t,e){const a=String(e||"").trim(),o=a.toLowerCase();return t===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?wt:t===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":t&&t>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${t}).`:a||(t?`Falha na consulta MCP (HTTP ${t}).`:"Falha ao consultar NexusMind via MCP.")}function ha(t,e){if(t===401)return!0;const a=String(e||"").toLowerCase();return a.includes("invalid token")||a.includes("unauthorized")||a.includes("token expired")||a.includes("expired token")||a.includes("invalid_token")}function $t(t,e){return typeof e=="boolean"?e:Po(t)}function Un(t){var e,a;const o=String(t||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const l=o.split(/\r?\n/).map(d=>d.trim()).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(d=>d.length>0&&d!=="[DONE]");for(let d=l.length-1;d>=0;d--)try{n=JSON.parse(l[d]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const l=String(((e=n.error)==null?void 0:e.message)||"Erro JSON-RPC no servidor MCP"),d=Number((a=n.error)==null?void 0:a.code)===401||ha(null,l);return{ok:!1,message:d?wt:l,isUnauthorized:d}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const l=(Array.isArray(r.content)?r.content.map(s=>s?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),d=ha(null,l);return{ok:!1,message:d?wt:l,isUnauthorized:d}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const l=r.content.find(d=>typeof d?.text=="string"&&d.text.trim().length>0);if(l)try{i=JSON.parse(l.text)}catch{i=l.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const l=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),d=i.code===401||ha(null,l);return{ok:!1,message:d?wt:l,isUnauthorized:d}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function Bn(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e||"").trim());if(!a||!o)return[];const n=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],l=864e5,d=366;for(let s=n,u=0;s<=r&&u<d;s+=l,u++){const p=new Date(s),m=p.getUTCFullYear(),c=String(p.getUTCMonth()+1).padStart(2,"0"),v=String(p.getUTCDate()).padStart(2,"0");i.push(`${m}-${c}-${v}`)}return i}function oo(t=Date.now()){const e=new Date(t);return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`}function Ki(){try{const t=Intl.DateTimeFormat().resolvedOptions().timeZone;if(t)return t}catch{}return"UTC"}function Ro(t,e={}){const a=Ki(),o=e.timezone&&e.timezone!==a?e.timezone:"",n=[e.api_key_id?`k${e.api_key_id}`:"",e.group_id?`g${e.group_id}`:"",e.model?`m${e.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${lc}${n?`${n}:`:""}${t}`}function Hi(t,e){const a=t!==void 0?t:ao();if(!a)return null;const o=Bn(e.start_date,e.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const l=Ro(i,e),d=Ta(a,l);d!=null&&d.data&&(n.push(d.data),(!r||d.fetched_at>r)&&(r=d.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function Rn(t,e,a={},o=new Date().toISOString(),n="shared:daily_curve"){const r=t!==void 0?t:ao();if(!(!r||!Array.isArray(e)))for(const i of e){const l=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(l))continue;const d=Ro(l,a);Bo(r,d,{fetched_at:o,data:{...i,date:l},route:n})}}function Ji(t,e){const a=t!==void 0?t:ao();return a?Ta(a,`${to}${e}`):null}function jn(t,e,a,o=new Date().toISOString(),n="shared:cache"){const r=t!==void 0?t:ao();r&&Bo(r,`${to}${e}`,{fetched_at:o,data:a,route:n})}async function Gn(t,e,a){const o=Math.max(1,Math.floor(e||1)),n=new Array(t.length);let r=0;const i=Array.from({length:Math.min(o,t.length)},async()=>{for(;;){const l=r++;if(l>=t.length)break;n[l]=await a(t[l],l)}});return await Promise.all(i),n}function se(t,e=0){const a=Number(t);return Number.isFinite(a)?a:e}function Xi(t){const e=new Map;for(const a of t||[]){const o=String(a?.model||"").trim()||"desconhecido";let n=e.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},e.set(o,n));const r=se(a?.input_tokens),i=se(a?.output_tokens),l=se(a?.cache_read_tokens),d=se(a?.cache_creation_tokens),s=se(a?.total_tokens,r+i+l+d),u=se(a?.total_cost??a?.cost),p=se(a?.actual_cost,u);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=d,n.cache_read_tokens+=l,n.total_tokens+=s,n.cost+=u,n.actual_cost+=p}return Array.from(e.values()).sort((a,o)=>o.actual_cost!==a.actual_cost?o.actual_cost-a.actual_cost:o.requests!==a.requests?o.requests-a.requests:a.model.localeCompare(o.model))}function Qi(t,e={}){var a;const o=new Map;for(const n of t||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,l=String(n?.group_name||((a=n?.group)==null?void 0:a.name)||"").trim()||(i!==null&&e[i]?e[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),d=i!==null?`id:${i}`:`name:${l.toLowerCase()}`;let s=o.get(d);s||(s={group_id:i,group_name:l,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(d,s));const u=se(n?.input_tokens),p=se(n?.output_tokens),m=se(n?.cache_read_tokens),c=se(n?.cache_creation_tokens),v=se(n?.total_tokens,u+p+m+c),y=se(n?.total_cost??n?.cost),h=se(n?.actual_cost,y);s.requests+=1,s.total_tokens+=v,s.cost+=y,s.actual_cost+=h}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function Zi(t){const e={};for(const a of t||[]){const o=Number(a?.api_key_id);if(!Number.isFinite(o)||o<=0)continue;e[o]||(e[o]={requests:0,tokens:0,cost:0,actual_cost:0});const n=se(a?.input_tokens),r=se(a?.output_tokens),i=se(a?.total_tokens,n+r),l=se(a?.total_cost??a?.cost),d=se(a?.actual_cost,l);e[o].requests+=1,e[o].tokens+=i,e[o].cost+=l,e[o].actual_cost+=d}return e}function Yi(t){return`amostra das \xFAltimas ${Math.max(0,Math.floor(t))} requisi\xE7\xF5es`}function Ia(t){const e={};for(const[a,o]of Object.entries(t))o==null||o===""||(e[a]=o);return e}function Ut(t,e){const a=(e.mcpUrl||Wi).replace(/\/+$/,""),o=e.storage!==void 0?e.storage:ao(),n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/2.3",i=e.now??(()=>Date.now()),l=e.sessionManager??qt(t);let d=1;const s=async()=>{var p;const m=await e.getToken();if(typeof m=="string"&&m.trim().length>0)return m.trim();if((p=t?.host)!=null&&p.readFile){const c=await l.getAccessToken().catch(()=>null);if(typeof c=="string"&&c.trim().length>0)return c.trim()}return""};async function u(p,m={},c={}){var v,y;const h=`mcp:${p}`,g=c.cacheKey?`${to}${c.cacheKey}`:null,w=g&&!c.bypassCache?Ta(o,g):null,C=(_,b)=>{const x=Vi(_,b),A=ha(_,b);return!A&&w?{status:"stale",data:w.data,fetched_at:w.fetched_at,source:"cache",route:h,error:{http_status:_,message:x}}:{status:"error",data:null,fetched_at:null,source:"none",route:h,error:{http_status:A?401:_,message:x}}};if(!((v=t?.host)!=null&&v.request))return C(null,"ctx.host.request indispon\xEDvel neste runtime");const f=async _=>{const b=d++;return t.host.request({url:a,method:"POST",headers:{Authorization:`Bearer ${_}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:b,method:"tools/call",params:{name:p,arguments:m}}),timeoutMs:n})};let N=await s();if(!N)return C(401,wt);try{let _=!1,b=await f(N);if((k=>{if(k.status===401)return!0;if(k.status>=200&&k.status<300){const F=Un(k.body);if(!F.ok&&F.isUnauthorized)return!0}return!1})(b)&&!_)if(_=!0,e.refreshToken){const k=await e.refreshToken(N).catch(()=>null);if(typeof k=="string"&&k.trim().length>0&&k.trim()!==N)N=k.trim(),b=await f(N);else return C(401,wt)}else{const k=await l.getAccessTokenResult({force:!0,failedToken:N}).catch(()=>null);if(k!=null&&k.expired)return C(401,wt);if(k!=null&&k.transientError)return C(k.httpStatus,k.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(k!=null&&k.token&&k.token!==N)N=k.token,b=await f(N);else return C(401,wt)}if(b.status===401)return C(401,wt);if(b.status<200||b.status>=300){let k=`HTTP ${b.status}`;try{const F=b.body?JSON.parse(b.body):null;k=((y=F?.error)==null?void 0:y.message)||F?.message||F?.error||k}catch{}return C(b.status,String(k))}const x=Un(b.body);if(!x.ok)return C(x.isUnauthorized?401:b.status,x.message);const A=c.transform?c.transform(x.data):x.data,T=new Date(i()).toISOString();return g&&Bo(o,g,{fetched_at:T,data:A,route:h}),c.isEmpty&&c.isEmpty(A)?{status:"empty",data:A,fetched_at:T,source:"mcp",route:h}:{status:"live",data:A,fetched_at:T,source:"mcp",route:h}}catch(_){return C(null,_!=null&&_.message?String(_.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:a,callTool:u,getProfile:async p=>{const m=await u("user_get_profile",{},{cacheKey:"user_profile",bypassCache:p?.bypassCache,transform:c=>{const v=c!=null&&c.user&&typeof c.user=="object"?c.user:c||{};return{id:typeof v.id=="number"?v.id:void 0,username:v.username||v.name||void 0,email:v.email||void 0,balance:typeof v.balance=="number"?v.balance:void 0,role:v.role||void 0,status:v.status||void 0,allowed_groups:Array.isArray(v.allowed_groups)?v.allowed_groups:void 0,concurrency:typeof v.concurrency=="number"?v.concurrency:void 0}}});return m.status==="live"&&m.data&&l.saveAccountIdentity(m.data).catch(()=>{}),m},getDashboard:p=>u("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:p?.bypassCache,transform:m=>{const c=m&&typeof m=="object"?m:{};return{total_api_keys:se(c.total_api_keys),active_api_keys:se(c.active_api_keys),total_requests:se(c.total_requests),total_input_tokens:se(c.total_input_tokens),total_output_tokens:se(c.total_output_tokens),total_cache_creation_tokens:se(c.total_cache_creation_tokens),total_cache_read_tokens:se(c.total_cache_read_tokens),total_cache_tokens:se(c.total_cache_tokens),total_tokens:se(c.total_tokens),total_cost:se(c.total_cost),total_actual_cost:se(c.total_actual_cost,se(c.total_cost)),today_requests:se(c.today_requests),today_input_tokens:se(c.today_input_tokens),today_output_tokens:se(c.today_output_tokens),today_cache_creation_tokens:se(c.today_cache_creation_tokens),today_cache_read_tokens:se(c.today_cache_read_tokens),today_cache_tokens:se(c.today_cache_tokens),today_tokens:se(c.today_tokens),today_cost:se(c.today_cost),today_actual_cost:se(c.today_actual_cost,se(c.today_cost)),average_duration_ms:se(c.average_duration_ms),rpm:se(c.rpm),tpm:se(c.tpm)}}}),getUsageStats:async(p={},m)=>{const c=Ia({api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream}),v=Ki(),y=Ia({...c,timezone:p.timezone&&p.timezone!==v?p.timezone:void 0}),h=`usage_stats:${JSON.stringify(y)}`,g=p.todayDateKey||oo(i());if(p.end_date&&p.end_date<g&&!(m!=null&&m.bypassCache)){const w=Ta(o,`${to}${h}`);if(w!=null&&w.data){const C=w.data;return{status:se(C.total_requests)===0&&se(C.total_tokens)===0&&se(C.total_actual_cost)===0?"empty":"live",data:C,fetched_at:w.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return u("user_get_usage_stats",Object.keys(c).length>0?{query:c}:{},{cacheKey:h,bypassCache:m?.bypassCache,transform:w=>{const C=w&&typeof w=="object"?w:{},f=se(C.total_cost??C.cost),N=se(C.total_actual_cost??C.actual_cost,f);return{...C,total_requests:se(C.total_requests??C.requests),total_input_tokens:se(C.total_input_tokens??C.input_tokens),total_output_tokens:se(C.total_output_tokens??C.output_tokens),total_cache_tokens:se(C.total_cache_tokens??C.cache_tokens),total_tokens:se(C.total_tokens??C.tokens),total_cost:f,total_actual_cost:N,average_duration_ms:se(C.average_duration_ms??C.avg_duration_ms)}},isEmpty:w=>se(w.total_requests)===0&&se(w.total_tokens)===0&&se(w.total_actual_cost)===0})},listUsage:(p={},m)=>{const c=Math.min(Uo,Math.max(1,Number(p.page_size||100))),v=Ia({page:p.page??1,page_size:c,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream});return u("user_list_usage",{query:v},{cacheKey:`usage_list:${JSON.stringify(v)}`,bypassCache:m?.bypassCache,transform:y=>{const h=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.data)?y.data:[],g=se(y?.total,h.length),w=se(y?.page_size,c)||c;return{items:h,total:g,page:se(y?.page,Number(p.page||1)),page_size:w,pages:y?.pages!==void 0?se(y.pages):Math.max(1,Math.ceil(g/w))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listApiKeys:(p={},m)=>{const c=Math.min(Uo,Math.max(1,Number(p.page_size||100))),v=Ia({page:p.page??1,page_size:c,search:p.search,status:p.status,group_id:p.group_id});return u("user_list_api_keys",{query:v},{cacheKey:`api_keys:${JSON.stringify(v)}`,bypassCache:m?.bypassCache,transform:y=>{const h=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.keys)?y.keys:Array.isArray(y?.data)?y.data:[],g=se(y?.total,h.length),w=se(y?.page_size,c)||c;return{items:h,total:g,page:se(y?.page,Number(p.page||1)),page_size:w,pages:y?.pages!==void 0?se(y.pages):Math.max(1,Math.ceil(g/w))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listGroups:p=>u("user_list_groups",{},{cacheKey:"user_groups",bypassCache:p?.bypassCache,transform:m=>Array.isArray(m)?m:Array.isArray(m?.groups)?m.groups:Array.isArray(m?.items)?m.items:Array.isArray(m?.data)?m.data:[],isEmpty:m=>!Array.isArray(m)||m.length===0}),getPlatformQuotas:p=>u("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:p?.bypassCache,transform:m=>{if(Array.isArray(m))return{platform_quotas:m,quotas:m};const c=m&&typeof m=="object"?m:{},v=Array.isArray(c.platform_quotas)?c.platform_quotas:Array.isArray(c.quotas)?c.quotas:Array.isArray(c.items)?c.items:[];return{...c,platform_quotas:v}}}),fetchDailyUsageCurve:async p=>{const m="mcp:user_get_usage_stats(daily_curve)",c=Bn(p.start_date,p.end_date);if(c.length===0)return{status:"empty",data:{trend:[],start_date:p.start_date,end_date:p.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:m};const v=p.todayDateKey||oo(i()),y=Math.min(qn,Math.max(1,Number(p.concurrency??qn)));let h=null,g=!1,w=!1,C=null,f=null;const N=await Gn(c,y,async k=>{var F,q;const I=k<v,B=Ro(k,p);if(I&&!p.bypassCache){const X=Ta(o,B);if(X!=null&&X.data)return w=!0,(!f||X.fetched_at>f)&&(f=X.fetched_at),{ok:!0,point:X.data}}if(h)return{ok:!1,error:h};const L=Ia({start_date:k,end_date:k,timezone:p.timezone,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model}),S=await u("user_get_usage_stats",{query:L},{bypassCache:!0});if(S.status==="error"){if(((F=S.error)==null?void 0:F.http_status)===401?h=S.error:!C&&S.error&&(C=S.error),((q=S.error)==null?void 0:q.http_status)!==401){const X=Ta(o,B);if(X!=null&&X.data)return w=!0,{ok:!0,point:X.data}}return{ok:!1,error:S.error||{http_status:null,message:"Erro ao consultar dia"}}}const W=S.data||{},O={date:k,requests:se(W.total_requests),input_tokens:se(W.total_input_tokens),output_tokens:se(W.total_output_tokens),cache_creation_tokens:se(W.total_cache_creation_tokens),cache_read_tokens:se(W.total_cache_read_tokens,se(W.total_cache_tokens)),total_tokens:se(W.total_tokens),cost:se(W.total_cost),actual_cost:se(W.total_actual_cost,se(W.total_cost))},V=S.fetched_at||new Date(i()).toISOString();return g=!0,(!f||V>f)&&(f=V),Bo(o,B,{fetched_at:V,data:O,route:m}),{ok:!0,point:O}});if(h)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:h};const _=[];let b=0;for(const k of N)k.ok?_.push(k.point):b+=1;if(_.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:C||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const x={trend:_,start_date:p.start_date,end_date:p.end_date,granularity:"day"},A=_.some(k=>k.requests>0||k.total_tokens>0||k.actual_cost>0),T=f||new Date(i()).toISOString();return b>0&&!g?{status:"stale",data:x,fetched_at:T,source:"cache",route:m,error:C||void 0}:{status:A?"live":"empty",data:x,fetched_at:T,source:g?"mcp":w?"cache":"mcp",route:m,...C&&b>0?{error:C}:{}}},fetchPaginatedUsageLogs:async(p={},m={})=>{var c,v,y,h,g,w;const C="mcp:user_list_usage(paginated)",f=Math.min(Uo,Math.max(1,Number(p.pageSize??Uo))),N=Math.max(1,Number(p.maxPages??dc)),_=O=>u("user_list_usage",{query:Ia({page:O,page_size:f,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,stream:p.stream})},{cacheKey:`usage_list_p${O}_${f}_${p.start_date||""}_${p.end_date||""}_${p.model||""}_${p.api_key_id||""}_${p.group_id||""}`,bypassCache:p.bypassCache,transform:V=>{const X=Array.isArray(V)?V:Array.isArray(V?.items)?V.items:Array.isArray(V?.data)?V.data:[],H=se(V?.total,X.length),ee=se(V?.page_size,f)||f;return{items:X,total:H,page:se(V?.page,O),page_size:ee,pages:V?.pages!==void 0?se(V.pages):Math.max(1,Math.ceil(H/ee))}}}),b=[];let x=0,A=0,T=!1,k=null,F=!1;const q=await _(1);if(q.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:C,error:q.error};q.status==="stale"&&(F=!0),q.fetched_at&&(k=q.fetched_at);const I=Array.isArray((c=q.data)==null?void 0:c.items)?q.data.items:[];b.push(...I),A=1,typeof((v=q.data)==null?void 0:v.total)=="number"&&q.data.total>x&&(x=q.data.total);const B=typeof((y=q.data)==null?void 0:y.pages)=="number"&&q.data.pages>0?q.data.pages:x>0?Math.ceil(x/f):null;if(I.length>=f&&N>1&&(B===null||B>1)){const O=B!==null?Math.min(N,B):N,V=[];for(let X=2;X<=O;X++)V.push(X);if(V.length>0){const X=await Gn(V,qn,H=>_(H));for(let H=0;H<X.length;H++){const ee=X[H];if(ee.status==="error"){if(((h=ee.error)==null?void 0:h.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:C,error:ee.error};T=!0;break}ee.status==="stale"&&(F=!0),ee.fetched_at&&(!k||ee.fetched_at>k)&&(k=ee.fetched_at);const R=Array.isArray((g=ee.data)==null?void 0:g.items)?ee.data.items:[];if(b.push(...R),A+=1,typeof((w=ee.data)==null?void 0:w.total)=="number"&&ee.data.total>x&&(x=ee.data.total),R.length<f)break}}}(x>b.length||B!==null&&B>N||A===N&&b.length>=N*f)&&(T=!0);const L=Math.max(x,b.length);L>b.length&&(T=!0);const S={items:b,total:L,pagesFetched:A,maxPages:N,pageSize:f,truncated:T,sampleSize:b.length,notice:T&&b.length>0?Yi(b.length):null,byModel:Xi(b),byGroup:Qi(b,m),byApiKey:Zi(b),byAgent:Ya(b)},W=k||new Date(i()).toISOString();return b.length===0?{status:"empty",data:S,fetched_at:W,source:F?"cache":"mcp",route:C}:{status:F?"stale":"live",data:S,fetched_at:W,source:F?"cache":"mcp",route:C}}}}function el(t){const e=String(t||"").trim().toLowerCase();return e?e.includes("openai")?"OpenAI":e.includes("anthropic")||e.includes("claude")?"Claude":e.includes("antigravity")?"Antigravity":e.includes("gemini")?"Gemini":e.includes("grok")?"Grok":t.replace(/^nexusmind_/,""):"Roteador local"}function cc(t){if(t.length===0)return null;const e=[...t].sort((a,o)=>a-o);return e[Math.floor(e.length/2)]}async function tl(t,e={}){const a=e.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const l=await Ga(t),d=Array.isArray(l?.recent_events)?l.recent_events:[];for(const s of d){const u=String(s.provider||"nexusmind_router").trim()||"nexusmind_router";let p=n.get(u);p||(p={id:u,label:el(u),ok:0,total:0,latencies:[],source:"local_router"},n.set(u,p)),p.total+=1,Number(s.status)>=200&&Number(s.status)<300&&(p.ok+=1);const m=Number(s.latency_ms);Number.isFinite(m)&&m>0&&p.latencies.push(m)}}catch{}try{const l=e.qualityBench??Sa();for(const d of Object.values(l||{})){if(!d||typeof d!="object")continue;const s=String(d.group||"quality_bench").trim()||"quality_bench";let u=n.get(s);u||(u={id:s,label:el(s),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(s,u)),u.total+=1,d.online&&d.toolCallOk!==!1&&(u.ok+=1),typeof d.latencyMs=="number"&&Number.isFinite(d.latencyMs)&&d.latencyMs>0&&u.latencies.push(d.latencyMs)}}catch{}const r=Array.from(n.values()).filter(l=>l.total>0).map(l=>({id:l.id,label:l.label,availabilityPct:Math.round(l.ok/l.total*1e3)/10,p50Ms:cc(l.latencies),requests:l.total,source:l.source})).sort((l,d)=>d.requests-l.requests),i=new Date(a()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function uc(t,e){var a,o;if(!e)return null;try{const n=t?.agents,r=Array.isArray((o=(a=n?.snapshot)==null?void 0:a.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(e.pubkey||"").trim().toLowerCase(),l=String(e.agentKey||"").trim(),d=String(e.name||"").trim().toLowerCase(),s=(l?r.find(c=>String(c?.key||"")===l):null)||(i?r.find(c=>String(c?.pubkey||"").toLowerCase()===i):null)||(d?r.find(c=>String(c?.name||"").toLowerCase()===d):null)||null;if(!s)return null;const u=(typeof n?.types=="function"?n.types():[]).find(c=>String(c?.key||"")===String(s.type||"")),p=Array.isArray(u?.tabs)?u.tabs:[],m=p.find(c=>c?.role==="activity"&&typeof c?.component=="function")||p.find(c=>typeof c?.component=="function"&&/activity|transcript/i.test(String(c?.id||c?.title||"")))||null;return m!=null&&m.component?{rawAgent:s,ActivityTabComponent:m.component}:null}catch{return null}}function pc(t){const e=t.react,a=e.createElement,o=typeof e?.Component=="function"?class extends e.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?a("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},a("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),a("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,l;e.useEffect(()=>{if(!n)return;const w=C=>{C.key==="Escape"&&r()};return window.addEventListener("keydown",w),()=>window.removeEventListener("keydown",w)},[n,r]);const d=e.useMemo(()=>uc(t,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),s=e.useCallback(()=>{},[]),u=e.useCallback(async()=>{},[]),p=e.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),m=e.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:s}},[n?.channelId,n?.opening,s]);if(!n)return null;const c=d?.rawAgent||null,v=d?.ActivityTabComponent||null,y=c?.name||n.name||n.agentKey||"Agente",h=(i=c?.config)!=null&&i.model?`${((l=c?.config)==null?void 0:l.provider)||"goose"} / ${c.config.model}`:"",g=`${c?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return a("div",{"data-nm-activity-drawer":"true",onClick:w=>{w.target===w.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},a("aside",{role:"complementary","aria-label":`Atividade de ${y}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},a("style",null,`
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
          `),a("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},c!=null&&c.picture?a("img",{src:c.picture,alt:y,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):a("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},y.slice(0,2).toUpperCase()),a("div",{style:{flex:1,minWidth:0}},a("div",{title:`Atividade de ${y}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${y}`),h&&a("div",{title:h,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},h)),a("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),a("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},v&&c?a(o,{resetKey:g},a(v,{key:`${c.key}:${n.channelId||""}:${n.rootId||""}`,agent:c,conversation:p,initialTranscript:m,close:r,save:u})):a("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${y} neste dispositivo.`))))}}const mc=`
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
`;function Wn(t){const e=String(t||"").toLowerCase();return e.includes(":free")||e.includes("-free")||e.endsWith("free")}function jo(t){return String(t||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function al(t){const e=new Date(t);return`${e.getUTCFullYear()}-${String(e.getUTCMonth()+1).padStart(2,"0")}-${String(e.getUTCDate()).padStart(2,"0")}`}function gc(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})$/.exec(t);if(!a)return t;const o=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3]));return al(o+e*864e5)}const fc=5*60*1e3;function vc(t,e,a,o,n,r,i){var l,d;if(!t)return null;const s=[];for(let u=1;u<=n;u++){const p=`${to}usage_list_p${u}_${o}_${e}_${a}___`;let m=null;try{m=t.getItem(p)}catch{return null}if(!m)return u===1?null:s;try{const c=JSON.parse(m),v=Date.parse(c?.fetched_at||"");if(!Number.isFinite(v)||Math.abs(r-v)>i)return null;const y=Array.isArray((l=c?.data)==null?void 0:l.items)?c.data.items:[];s.push(...y);const h=typeof((d=c?.data)==null?void 0:d.pages)=="number"?c.data.pages:null;if(y.length<o||h!==null&&u>=h)break}catch{return null}}return s}async function ol(t,e){var a;const o=String(e.token||"").trim();if(!o||o==="connected")return{};if(!$t(o,e.preferMcp))return{};try{const n=e.nowMs??Date.now(),r=al(n),i=gc(r,-29),l=e.maxPages??5,d=100,s=e.storage!==void 0?e.storage:typeof localStorage<"u"&&localStorage?localStorage:null,u=vc(s,i,r,d,l,n,e.cacheTtlMs??fc);if(u!==null)return u.length>0?rl(u):{};const p=await Ut(t,{getToken:()=>o,storage:s,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:l,pageSize:d}),m=Array.isArray((a=p.data)==null?void 0:a.items)?p.data.items:[];return m.length>0?rl(m):{}}catch{return{}}}function hc(t){const e=String(t||"").trim();if(!e)return"AG";const a=e.split(/\s+/).filter(Boolean);return a.length>=2?`${a[0].charAt(0)}${a[1].charAt(0)}`.toUpperCase():e.slice(0,2).toUpperCase()}function nl(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":`US$ ${t.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function yc(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":Math.trunc(t).toLocaleString("pt-BR")}function bc(t,e=Date.now()){if(!t)return"\u2014";const a=Date.parse(t);if(!Number.isFinite(a))return"\u2014";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function Vn(t){const e=String(t||"").trim();return e?e.replace(/\s*\([^)]*\)\s*$/g,"").trim()||e:"padr\xE3o"}function Kn(t,e){return String(t||"").trim().toLowerCase().startsWith("tier/")?"unknown":ga({model:t,groupId:e})}function Hn(t,e,a){const o=String(e||"").trim().toLowerCase(),n=String(a||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":Ot[t]||"Outros"}function rl(t){const e={};for(const a of t||[]){if(!a||typeof a!="object")continue;const o=$n(a.session_id);if(!o||o===ea)continue;const n=jo(o);if(!n)continue;e[n]||(e[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=e[n];r.requests30d+=1;const i=a.actual_cost??a.total_cost,l=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=l,typeof a.created_at=="string"&&a.created_at.trim()){const d=Date.parse(a.created_at),s=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(d)&&(!Number.isFinite(s)||d>s)&&(r.lastUsedAt=a.created_at)}}return e}function xc(t,e){if(!e||typeof e!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const a=new Set,o=jo(t.key),n=jo(t.name);t.key&&a.add(t.key),o&&a.add(o),n&&a.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&a.add(r.slice(6)),r.startsWith("agent-")&&a.add(r.slice(6)));for(const r of a){const i=e[r];if(i)return i}for(const[r,i]of Object.entries(e)){const l=jo(r);if(l&&a.has(l))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function Go(t){var e,a;try{const o=((a=(e=t?.agents)==null?void 0:e.snapshot)==null?void 0:a.call(e))||{},n=new Set(Array.isArray(o.running)?o.running.map(l=>String(l?.key||"")):[]),r=new Set,i=[];for(const l of[o.agents,o.running])if(Array.isArray(l))for(const d of l){const s=String(d?.key||"").trim();if(!s||r.has(s))continue;r.add(s);const u=d!=null&&d.config&&typeof d.config=="object"?d.config:{},p=String(d?.name||u?.name||s).trim()||s,m=typeof d?.picture=="string"&&d.picture.trim()?d.picture.trim():void 0;i.push({key:s,pubkey:typeof d?.pubkey=="string"?d.pubkey:void 0,name:p,picture:m,running:n.has(s)||d?.status==="running",provider:String(u?.provider||"padr\xE3o"),model:String(u?.model||"padr\xE3o"),harness:String(u?.harness||"goose"),config:u})}return i.sort((l,d)=>l.running!==d.running?l.running?-1:1:l.name.localeCompare(d.name,"pt-BR"))}catch{return[]}}function kc(t,e){const a=t.createElement;return a("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},a("div",{className:"nm-agents-filter-row"},a("input",{type:"search",className:"nm-input nm-agents-search",placeholder:e.searchPlaceholder,"aria-label":e.searchPlaceholder,"data-agent-search":"true",value:e.search,onChange:o=>e.onSearchChange(o.target.value)}),a("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${e.totalCount})`},{id:"online",label:`Online (${e.onlineCount})`},{id:"inactive",label:`Inativo (${e.inactiveCount})`}].map(o=>a("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":e.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":e.statusFilter===o.id?"true":"false",onClick:()=>e.onStatusFilterChange(o.id)},o.label))),a("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:e.sortBy,onChange:o=>e.onSortChange(o.target.value)},a("option",{value:"spend"},"Ordenar: gasto 30 d"),a("option",{value:"name"},"Ordenar: nome"),a("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),a("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},e.chips.map(o=>a("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,a("span",null,o.label),typeof o.count=="number"&&a("span",{className:"nm-filter-chip-count"},`${o.count}`))),e.hasActiveFilters&&a("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:e.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function il(t,e){const a=t.react,o=a.createElement,n=pc(t);return function({models:r,disabledModels:i,modelTests:l,onNotify:d,vipPolicy:s,onToggleVipAgent:u,onFailoverAgent:p,agentUsageBySlug:m,renderModelMark:c,hostUI:v,nowMs:y}){const[h,g]=a.useState(()=>Go(t)),[w,C]=a.useState(""),[f,N]=a.useState("all"),[_,b]=a.useState(!1),[x,A]=a.useState("all"),[T,k]=a.useState(!1),[F,q]=a.useState("spend"),[I,B]=a.useState(null),[L,S]=a.useState({}),[W,O]=a.useState(null),[V,X]=a.useState(null),[H,ee]=a.useState(!1),R=a.useCallback(()=>{g(Go(t))},[]);a.useEffect(()=>{R();const K=t?.agents;if(typeof K?.subscribe=="function")try{const E=K.subscribe(()=>{R()});return()=>{typeof E=="function"&&E()}}catch{}},[R]),a.useEffect(()=>{let K=!0;return Zt(t).then(E=>{if(!K)return;const ce=pa(),ye=Yt({catalogModels:r,groups:e,usageByModel:E.byModel,usageSampleSize:E.sampleSize,liveProbes:l,disabledModels:i,tier:"tier2_balanced",policy:ce}),Re=ye.bestByTier.tier2_balanced||ye.bestByTier.geral;Re!=null&&Re.model&&Re!=null&&Re.group&&O({model:Re.model,group:Re.group})}).catch(()=>{}),()=>{K=!1}},[r,i,l]);const de=a.useMemo(()=>{const K=Ma(t);return K.foundNames.length>0||!v?K:Ma(v)},[v]),fe=a.useMemo(()=>{if(!v||typeof v!="object")return null;const K=(ye,Re)=>{try{return ye[Re]}catch{return}},E=K(v,"IconButton"),ce=K(v,"Tooltip");return typeof E!="function"&&typeof ce!="function"?null:{IconButton:typeof E=="function"?E:void 0,Tooltip:typeof ce=="function"?ce:void 0}},[v]),re=m??{},P=a.useMemo(()=>{const K=new Set(i||[]),E=(r||[]).filter(ce=>ce?.id&&!K.has(ce.id)).map(ce=>({id:String(ce.id),group:String(ce.primaryGroup||Array.isArray(ce.groups)&&ce.groups[0]||"")}));return E.length>0?E:Object.values(e||{}).map(ce=>({id:ce.defaultModel,group:ce.id}))},[r,i]),Y=a.useMemo(()=>h.map(K=>{const E=xc(K,re),ce=E.cost30dUsd>0||E.requests30d>0||!!E.lastUsedAt,ye=Kn(K.model,K.provider),Re=K.model.toLowerCase().startsWith("tier/")||K.provider.toLowerCase()==="nexusmind_router"?"router":ye,Ce=Hn(ye,K.model,K.provider),at=E.lastUsedAt?Date.parse(E.lastUsedAt):NaN;return{agent:K,usage:E,hasUsage:ce,brand:ye,providerBucket:Re,providerLabel:Ce,lastUsedMs:Number.isFinite(at)?at:0}}),[h,re]),J=a.useMemo(()=>{const K=new Map;for(const E of Y){const ce=K.get(E.providerBucket);ce?ce.count+=1:K.set(E.providerBucket,{key:E.providerBucket,brand:E.brand,label:E.providerLabel,count:1,sampleModel:E.agent.model})}return Array.from(K.values()).sort((E,ce)=>ce.count!==E.count?ce.count-E.count:E.label.localeCompare(ce.label,"pt-BR"))},[Y]),U=a.useMemo(()=>{const K=w.trim().toLowerCase();return Y.filter(E=>{const{agent:ce,hasUsage:ye,providerBucket:Re,providerLabel:Ce}=E;return!(f==="online"&&!ce.running||f==="inactive"&&ce.running||_&&!ye||x!=="all"&&Re!==x||T&&!Wn(ce.model)||K&&!ce.name.toLowerCase().includes(K)&&!ce.model.toLowerCase().includes(K)&&!ce.provider.toLowerCase().includes(K)&&!Ce.toLowerCase().includes(K))}).sort((E,ce)=>F==="name"?E.agent.name.localeCompare(ce.agent.name,"pt-BR"):F==="last_used"?ce.lastUsedMs!==E.lastUsedMs?ce.lastUsedMs-E.lastUsedMs:ce.usage.cost30dUsd!==E.usage.cost30dUsd?ce.usage.cost30dUsd-E.usage.cost30dUsd:E.agent.name.localeCompare(ce.agent.name,"pt-BR"):ce.usage.cost30dUsd!==E.usage.cost30dUsd?ce.usage.cost30dUsd-E.usage.cost30dUsd:ce.usage.requests30d!==E.usage.requests30d?ce.usage.requests30d-E.usage.requests30d:E.agent.running!==ce.agent.running?E.agent.running?-1:1:E.agent.name.localeCompare(ce.agent.name,"pt-BR"))},[Y,w,f,_,x,T,F]),ie=w.trim().length>0||f!=="all"||_||x!=="all"||T,Z=a.useMemo(()=>U.filter(K=>K.hasUsage),[U]),ve=a.useMemo(()=>U.filter(K=>!K.hasUsage),[U]),$=!ie&&F==="spend"&&Z.length>0&&ve.length>0,j=$?Z:U,ne=$?ve:[],Te=H,Ae=a.useMemo(()=>h.filter(K=>Wn(K.model)).length,[h]),Ve=a.useMemo(()=>h.filter(K=>K.running).length,[h]),Be=Math.max(0,h.length-Ve),qe=a.useMemo(()=>Y.filter(K=>K.hasUsage).length,[Y]),He=a.useMemo(()=>Y.reduce((K,E)=>K+E.usage.cost30dUsd,0),[Y]),et=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],ut=K=>{const E=String(K||"").toLowerCase();return/\biris\b/.test(E)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(E)&&!/arquit/.test(E)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(E)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(E)?"tier/fast":"tier/code"},Pe=(K,E,ce)=>{if(String(K||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const ye=P.find(Re=>Re.id===K);if(ye!=null&&ye.group)return ye.group;if(E&&K===E&&ce)return ce},ct=K=>{const E=String(K||"").toLowerCase();if(E.startsWith("tier/"))return"nexusmind_router";const ce=P.find(ye=>ye.id===K);return ce!=null&&ce.group?ce.group:E.includes("grok")?"nexusmind_grok":E.includes("gemini")||E.includes("thinking")?"nexusmind_antigravity":E.includes("claude")?"nexusmind_anthropic":"nexusmind_openai"},[z,ge]=a.useState(!1),pe=async()=>{const K=t?.agents;if(typeof K?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}ge(!0);let E=0;try{const ce=Go(t);for(const ye of ce){const Re=ut(ye.name);if(ye.provider.toLowerCase()==="nexusmind_router"&&ye.model.toLowerCase()===Re)continue;const Ce={...ye.config&&typeof ye.config=="object"?ye.config:{},provider:"nexusmind_router",model:Re};try{await K.save(ye.key,{config:Ce}),E+=1}catch{}}R(),d({type:"success",text:E>0?`${E} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{ge(!1)}},he=async(K,E,ce)=>{var ye,Re;const Ce=t?.agents;if(typeof Ce?.save!="function"){d({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const at=ce||ct(E);B(K.key);try{const it=Go(t).find(Ft=>Ft.key===K.key)||K,ot={...it.config&&typeof it.config=="object"?it.config:{},provider:at,model:E};await Ce.save(K.key,{config:ot}),R(),d({type:"success",text:`${K.name} atualizado para ${E} (${at.replace("nexusmind_","")}).`});try{(Re=(ye=t?.notifications)==null?void 0:ye.notify)==null||Re.call(ye,{title:"NexusMind Gateway",body:`${K.name} \u2192 ${E}`})}catch{}}catch(it){d({type:"error",text:`Falha ao atualizar ${K.name}: ${it?.message||it}`})}finally{B(null)}},Ie=()=>{var K,E;try{(E=(K=t?.navigation)==null?void 0:K.open)==null||E.call(K,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},te=(K,E,ce=16)=>{if(ce===16&&typeof c=="function")return c(K,E);const ye=Kn(K,E),Re=Hn(ye,K,E),Ce=String(K||"").toLowerCase().startsWith("tier/")||String(E||"").toLowerCase()==="nexusmind_router";return Ye(a,{brand:ye,model:Ce?Re:K,groupId:E,groupLabel:Re,size:ce,hostIcons:de,title:Re})},le=K=>{const{agent:E,usage:ce}=K,ye=I===E.key,Re=Wn(E.model),Ce=L[E.key]??E.model,at=Pe(Ce,E.model,E.provider),it=!!(Ce&&Ce!==E.model),ot=!!(s&&Qt(E.name,s)),Ft=!!(W&&!ot&&E.model!==W.model),ht=te(E.model,E.provider,16),Pt=Kn(Ce,at),Je=Hn(Pt,Ce,at),zt=String(Ce||"").toLowerCase().startsWith("tier/")||String(at||"").toLowerCase()==="nexusmind_router",lt=Ye(a,{brand:Pt,model:zt?Je:Ce,groupId:at,groupLabel:Je,size:16,hostIcons:de,title:Je}),G=nl(ce.cost30dUsd),Me=yc(ce.requests30d),Ue=bc(ce.lastUsedAt,y);return o("div",{key:E.key,className:"nm-agent-row",role:"listitem","data-agent-row":E.key},o("div",{className:"nm-agent-main"},E.picture?o("img",{src:E.picture,alt:E.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},hc(E.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:E.name},E.name),ot&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":E.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:E.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),E.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},ht?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},ht):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":E.key,title:E.model},E.model),Re&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":E.key,title:ce.requests30d>0?`${G} em 30 d (${Me} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ce.cost30dUsd>0?600:400,color:ce.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},G),o("span",{className:"nm-num","data-agent-last-used":E.key,title:ce.lastUsedAt?`\xDAltimo uso: ${ce.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},Ue))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":E.key,"data-agent-picker-brand":Pt},o("span",{"data-agent-picker-mark":E.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},lt),o("select",{"data-agent-model-select":E.key,"aria-label":`Modelo de ${E.name}`,title:Ce,value:Ce,onChange:Ne=>S(St=>({...St,[E.key]:Ne.target.value}))},!et.some(Ne=>Ne.id===E.model)&&!P.some(Ne=>Ne.id===E.model)&&o("option",{key:"__current",value:E.model},Vn(E.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},et.map(Ne=>o("option",{key:Ne.id,value:Ne.id},Vn(Ne.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},P.slice(0,80).map(Ne=>o("option",{key:Ne.id,value:Ne.id},Vn(Ne.id)))))),it&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":E.key,onClick:()=>he(E,Ce),disabled:ye,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},ye?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":E.key},dt(a,{kind:"test","aria-label":`Atividade de ${E.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${E.name}`,hostUI:fe,onClick:()=>{X({agentKey:E.key,pubkey:E.pubkey,name:E.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":E.key}}),u&&s&&dt(a,{kind:"vip","aria-label":ot?`Remover prote\xE7\xE3o VIP de ${E.name}`:`Proteger ${E.name} como VIP`,title:ot?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:ot,hostUI:fe,onClick:()=>u(E.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":E.key}}),p&&dt(a,{kind:"power","aria-label":`Failover de ${E.name}`,title:`Failover \u2014 trocar modelo de ${E.name} respeitando isolamento VIP`,disabled:ye,busy:ye,hostUI:fe,onClick:async()=>{B(E.key);try{await p(E.key),R()}finally{B(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":E.key}}),Ft&&dt(a,{kind:"qualify","aria-label":`Usar modelo #1 em ${E.name}`,title:`Usar #1 (${W.model})`,disabled:ye,busy:ye,hostUI:fe,onClick:()=>he(E,W.model,W.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":E.key}}))))},tt=[{id:"used-30d",label:"Com uso em 30 d",count:qe,active:_,onClick:()=>b(K=>!K),dataAttrs:{"data-agent-filter-used30d":"true"}},...Ae>0?[{id:"only-free",label:"S\xF3 :free",count:Ae,active:T,onClick:()=>k(K=>!K),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...J.map(K=>({id:`prov:${K.key}`,label:K.label,count:K.count,icon:Ye(a,{brand:K.brand,model:K.key==="router"?K.label:K.sampleModel,groupLabel:K.label,size:14,hostIcons:de,title:K.label}),active:x===K.key,onClick:()=>A(E=>E===K.key?"all":K.key),dataAttrs:{"data-agent-provider-chip":K.key}}))],Fe=()=>{C(""),N("all"),b(!1),A("all"),k(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},zo),o("style",{"data-nm-agents-v5":"true"},mc),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${h.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Ve} online`),He>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},nl(He))):h.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),Ae>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${Ae} usando :free`),W&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${W.model}`},`#1 ${W.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:z,onClick:pe,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},z?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:R,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Ie,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),kc(a,{search:w,onSearchChange:C,searchPlaceholder:"Buscar agente ou modelo",statusFilter:f,onStatusFilterChange:N,totalCount:h.length,onlineCount:Ve,inactiveCount:Be,sortBy:F,onSortChange:q,chips:tt,hasActiveFilters:ie,onClearFilters:Fe}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},j.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},h.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):j.map(le)),ne.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":Te?"true":"false",onClick:()=>ee(K=>!K),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${ne.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},Te?"Ocultar":"Mostrar")),Te&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},ne.map(le)))),o(n,{target:V,onClose:()=>X(null)}))}}function Jn(t){const e=t.errorCause||t.reason||"",a=Ka(e,t.httpStatus),o=t.errorCause?t.errorCause:xn(t.errorKind,t.reason,a);return t.errorKind!=="unknown"&&t.errorKind!=="ok"?{badge:a?`HTTP ${a} \xB7 ${t.errorKind}`:t.errorKind,detail:o}:a?{badge:`HTTP ${a}`,detail:o}:/manual/i.test(e)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const ll={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},sl={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},dl="nexusmind_quarantine_v1",cl="nexusmind_failover_log_v1",ul="nexusmind_autopilot_cfg_v1",wc="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function Wo(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,ul);if(!a)return{...ll};const o=JSON.parse(a);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...ll}}}function _c(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,ul,JSON.stringify(t))}catch{}}function Bt(t=Date.now()){var e,a;try{const o=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,dl);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,l]of Object.entries(n)){const d=Date.parse(l?.expiresAt||"");Number.isFinite(d)&&d>t&&(r[i]=l)}return r}catch{return{}}}function Xn(t){var e,a;try{(a=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||a.call(e,dl,JSON.stringify(t))}catch{}}function pl(t,e,a,o,n,r=Date.now()){const i=ma(a,o),l=sl[i]||sl.unknown,d=Bt(r),s=d[t],u={model:t,group:e,reason:String(a||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+l).toISOString(),hitCount:(s?.hitCount||0)+1,lastAgent:n||s?.lastAgent};return d[t]=u,Xn(d),u}function Qn(t){if(!t)return Xn({}),{};const e=Bt();return delete e[t],Xn(e),e}function no(){var t,e;try{const a=(e=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:e.call(t,cl);if(!a)return[];const o=JSON.parse(a);return Array.isArray(o)?o:[]}catch{return[]}}async function ml(t,e){var a,o;const n=no(),r=[e,...n].slice(0,60);try{(o=(a=globalThis?.localStorage)==null?void 0:a.setItem)==null||o.call(a,cl,JSON.stringify(r))}catch{}const i=t?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(wc,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function gl(t){var e,a,o,n,r;const i=t.vipPolicy||Xt(),l=t.qualityBench||Sa(),d=t.quarantines||Bt(),s=t.disabledModels||[],u=Qt(t.agentName,i),p=String(t.currentModel||"").trim().toLowerCase(),m=f=>!!d[f],c=f=>{const N=l[f];return!!(N&&!N.online)};if(u){const f=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(x=>{if(!x||mt(x)||x.toLowerCase()===p)return!1;const A=xt(x,t.groups);return!(ua(x,A?.id,i,s)==="blocked"||m(x)||c(x))}),N=x=>x.sort((A,T)=>{const k=l[A],F=l[T],q=(k!=null&&k.toolCallOk?50:0)+(k?.qualityScore??0);return(F!=null&&F.toolCallOk?50:0)+(F?.qualityScore??0)-q}),_=f.filter(x=>!Lt(x));if(_.length>0){N(_);const x=_[0],A=xt(x,t.groups);return{ok:!0,isVip:!0,model:x,group:A?.id||"nexusmind_anthropic",score:((e=l[x])==null?void 0:e.qualityScore)??95,reason:`Failover VIP pago para ${t.agentName}: ${x} (${A?.id||"vip"}).`}}const b=(((a=t.rankingSnapshot)==null?void 0:a.models)||[]).filter(x=>{var A;const T=String(x?.model||"").trim();if(!T||T.toLowerCase()===p||mt(T)||Lt(T)||x.isDisabled||x.online===!1||m(T)||c(T))return!1;const k=x.group||((A=xt(T,t.groups))==null?void 0:A.id);if(ua(T,k,i,s)==="blocked")return!1;const F=l[T];return!!(x.evalApproved===!0||x.toolCallOk===!0||F&&F.online&&F.toolCallOk===!0)}).sort((x,A)=>(A.score||0)-(x.score||0));if(b.length>0){const x=b[0];return{ok:!0,isVip:!0,model:x.model,group:x.group||((o=xt(x.model,t.groups))==null?void 0:o.id)||"nexusmind_openai",score:x.score??90,reason:`Failover VIP (pago alternativo) para ${t.agentName}: ${x.model}.`}}if(f.length>0){N(f);const x=f[0],A=xt(x,t.groups);return{ok:!0,isVip:!0,model:x,group:A?.id||"nexusmind_openai",score:((n=l[x])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${t.agentName}: ${x}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${t.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const v=[],y=new Set,h=(f,N,_,b)=>{var x;const A=String(f||"").trim();if(!A||y.has(A.toLowerCase())||A.toLowerCase()===p||mt(A))return;y.add(A.toLowerCase());const T=N||((x=xt(A,t.groups))==null?void 0:x.id)||"nexusmind_openai";if(ua(A,T,i,s)!=="auto"||m(A)||c(A))return;const k=l[A],F=!!(b===!0||k&&k.online&&k.toolCallOk===!0);if(k&&k.toolCallOk===!1)return;const q=F?40:0,I=k?k.qualityScore*.65+_*.35:_;v.push({model:A,group:T,score:Number((I+q).toFixed(1)),toolCallOk:k?k.toolCallOk:F?!0:null,evalApproved:F})};for(const f of((r=t.rankingSnapshot)==null?void 0:r.models)||[])f.isDisabled||f.online===!1||h(f.model,f.group,f.score,!!(f.evalApproved??f.toolCallOk));const g=v.some(f=>f.evalApproved);if(!g)for(const f of Object.values(t.groups))f!=null&&f.defaultModel&&h(f.defaultModel,f.id,65,!1);const w=g?v.filter(f=>f.evalApproved):v;w.sort((f,N)=>f.evalApproved!==N.evalApproved?f.evalApproved?-1:1:f.toolCallOk===!0!=(N.toolCallOk===!0)?f.toolCallOk===!0?-1:1:N.score-f.score);const C=w[0];return C?{ok:!0,isVip:!1,model:C.model,group:C.group,score:C.score,reason:`Failover Eval-First para ${t.agentName}: ${C.model} (${C.group}, score ${C.score}${C.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${t.agentName}.`}}async function Sc(t,e,a,o,n){if(!o.ok||!o.model)return o;const r=t?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(l=>!l.isDisabled&&l.online!==!1&&(l.evalApproved===!0||l.toolCallOk===!0)).filter(l=>a?l.accessMode!=="blocked":l.accessMode==="auto"||!l.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const l=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${e} (${a?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(u=>`${u.model} (${u.group}, evalScore=${u.score}, lat=${u.pingLatencyMs??"?"}ms)`)}),d=String(l?.choice||l?.decision||l?.option||"").toLowerCase(),s=i.find(u=>d.includes(String(u.model||"").toLowerCase()));if(s&&s.model!==o.model)return{...o,model:s.model,group:s.group,score:s.score,reason:`${o.reason} [Decision API \u2192 ${s.model}]`}}catch{}return o}async function ro(t,e,a){var o,n,r,i,l;const d=t?.agents,s=((o=d?.snapshot)==null?void 0:o.call(d))||{},u=[...s.running||[],...s.agents||[]],p=String(a.agentKeyOrName||"").trim().toLowerCase(),m=u.find(k=>String(k?.key||"").toLowerCase()===p||String(k?.name||"").toLowerCase()===p||String(k?.name||"").toLowerCase().includes(p)),c=m?.name||a.agentKeyOrName,v=m?.key||a.agentKeyOrName,y=((n=m?.config)==null?void 0:n.model)||null,h=((r=m?.config)==null?void 0:r.provider)||((i=xt(y||"",e))==null?void 0:i.id)||"nexusmind_openai",g=a.vipPolicy||Xt(),w=Qt(c,g),C=Ka(a.errorText,a.httpStatus),f=a.errorText?ma(a.errorText,C):"unknown",N=xn(f,a.errorText||"Failover acionado manualmente",C);if(String(h).toLowerCase()==="nexusmind_router"||String(y||"").toLowerCase().startsWith("tier/")){const k={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:v,agentName:c,isVip:w,fromModel:y,toModel:y,toGroup:"nexusmind_router",reason:a.errorText||"Roteador local ativo",httpStatus:C,errorKind:f,errorCause:N,trigger:a.trigger,applied:!1,wokeAgent:!1,note:`${c} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${y}); failover tratado in-flight.`};return await ml(t,k),k}y&&a.errorText&&pl(y,h,a.errorText,a.httpStatus,c);let _=gl({agentName:c,currentModel:y,rankingSnapshot:a.rankingSnapshot,vipPolicy:g,qualityBench:a.qualityBench,disabledModels:a.disabledModels,groups:e});_=await Sc(t,c,w,_,a.rankingSnapshot);let b=!1,x=!1,A=_.reason;if(_.ok&&_.model&&m&&typeof d?.save=="function")try{const k={...m.config&&typeof m.config=="object"?m.config:{},model:_.model,provider:_.group||"nexusmind_openai"};if(await d.save(m.key,{config:k}),b=!0,a.wakeAfter&&typeof d?.wake=="function")try{await d.wake(m.key),x=!0}catch{}if(a.notify&&typeof((l=t?.notifications)==null?void 0:l.send)=="function")try{t.notifications.send({title:w?`Failover VIP \xB7 ${c}`:`Failover Autom\xE1tico \xB7 ${c}`,body:`${y||"anterior"} \u2192 ${_.model} (${f})`})}catch{}}catch(k){A=`Falha ao salvar agente: ${k?.message||k}`}else m||(A=`Agente '${a.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const T={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:v,agentName:c,isVip:w,fromModel:y,toModel:_.model,toGroup:_.group,reason:a.errorText||"Failover acionado manualmente",httpStatus:C,errorKind:f,errorCause:N,trigger:a.trigger,applied:b,wokeAgent:x,note:A};await ml(t,T);try{const k=globalThis;typeof k?.dispatchEvent=="function"&&typeof k?.CustomEvent=="function"&&k.dispatchEvent(new k.CustomEvent("nexusmind.failover.completed",{detail:T}))}catch{}return T}function fl(t){var e,a,o,n,r;const i=[],l=(a=(e=t?.relay)==null?void 0:e.snapshot)==null?void 0:a.call(e),d=(o=l?.session)==null?void 0:o.agentActivity;if(!d||typeof d!="object")return i;const s=((r=(n=t?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},u=[...s.running||[],...s.agents||[]],p=new Map;for(const c of u)c!=null&&c.pubkey&&p.set(String(c.pubkey).toLowerCase(),c),c!=null&&c.key&&p.set(String(c.key).toLowerCase(),c);const m=d instanceof Map?Array.from(d.entries()):Object.entries(d);for(const[c,v]of m){const y=Array.isArray(v)?v:v&&typeof v=="object"?[v]:[];for(const h of y){const g=String(h?.error||h?.statusText||h?.message||"");if(!(h?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(g))||!g)continue;const w=ma(g);if(w==="ok"||w==="unknown")continue;const C=String(h?.agentPubkey||h?.pubkey||c||"").toLowerCase(),f=p.get(C),N=f?.key||c,_=f?.name||h?.agentName||c,b=String(h?.turnId||h?.id||h?.updatedAt||""),x=`${N}:${w}:${b||g.slice(0,48)}`;i.push({agentKey:N,agentName:_,errorText:g.slice(0,220),errorKind:w,signature:x})}}return i}function vl(t={}){const e=String(t.monitorHealth||"").trim().toLowerCase(),a=t.routerHealth,o=t.profileStatus,n=t.dashboardStatus,r=Number(t.modelsCount||0);return e==="critical"||e==="down"||e==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:a&&a.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||t.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:e==="warning"||e==="degraded"||a&&typeof a.openCircuits=="number"&&a.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||t.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:e==="healthy"||e==="ok"||a?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function hl(t,e){const a=t.createElement;return a("span",{className:"nm-health-pill","data-health":e.state,"data-tone":e.tone,title:e.title||e.label},a("i",{className:"nm-led","data-tone":e.tone,"aria-hidden":"true"}),a("span",null,e.label))}function yl(t,e){var a,o;const n=t.createElement,r=(a=e.hostUI)==null?void 0:a.PanelHeader,i=(o=e.hostUI)==null?void 0:o.Tabs,l=e.tabVariant??"segmented",d=typeof i=="function"&&e.tabsStyle!=="v3",s=e.tabs.map(v=>({value:v.id,label:v.count!==void 0&&v.count!==null&&v.count!==""?`${v.label} (${v.count})`:v.label,disabled:v.disabled})),u=d?n(i,{value:e.activeTab,items:s,label:e.navLabel??e.title,onValueChange:e.onTabChange,variant:l}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":e.navLabel??e.title,"data-variant":l},e.tabs.map(v=>{const y=e.activeTab===v.id,h=v.count!==void 0&&v.count!==null&&v.count!=="";return n("button",{key:v.id,type:"button",role:"tab","aria-selected":y?"true":"false",className:"nm-tab","data-active":y?"true":"false",disabled:!!v.disabled,onClick:()=>e.onTabChange(v.id)},v.label,h?n("span",{className:"nm-tab-count nm-num"},String(v.count)):null)})),p=n("span",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("span",{className:"nm-shell-title"},e.title),e.statusBadge??null),m=typeof r=="function"?n(r,{title:p,actions:e.actions,variant:e.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":"fallback"},n("div",{className:"nm-brand"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("h1",{className:"nm-shell-title"},e.title),e.statusBadge??null),e.actions?n("div",{className:"nm-shell-actions"},e.actions):null),c=d?n("div",{className:"nm-shell-nav-wrap"},u):u;return n("div",{className:"nm-shell","data-host-ui-header":typeof r=="function"?"true":"false","data-host-ui-tabs":d?"true":"false"},m,c,e.banner??null,n("div",{className:"nm-shell-body"},e.children))}const Cc="https://nexusmind.digital",Vo=`${Cc}/redeem`,bl="overview";function xl(t){const e=Number.isFinite(t)?t:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(e).replace(/\u00a0/g," ")}function kl(t={}){const e=Number(t.activeModelsCount||0),a=Number(t.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:e>0?e:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:a>0?a:void 0},...t.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function wl(t,e){const a=t.createElement;return a("div",{className:"nm-status-border","data-status":e.status,"data-pulse":e.pulse?"true":"false",role:e.ariaLabel?"region":void 0,"aria-label":e.ariaLabel,style:e.padding?{padding:e.padding}:void 0},e.children)}function $a(t,e){const a=t.createElement,o=e.kind??"custom",n=e.tone??"neutral";return a("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:e.title??`${e.label}: ${e.value}`},a("span",{className:"nm-metric-chip-label"},e.label),a("span",{className:"nm-metric-chip-val"},e.value))}function Zn(t="accent"){switch(t){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function _l(t,e){const a=t.createElement,o=Math.max(40,e.width??112),n=Math.max(16,e.height??28),r=2,i=(e.values||[]).filter(g=>typeof g=="number"&&Number.isFinite(g)),l=Zn(e.tone);if(i.length===0)return a("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Sem dados"},a("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const d=Math.min(...i),s=Math.max(...i)-d||1,u=o-r*2,p=n-r*2,m=i.map((g,w)=>{const C=i.length===1?o/2:r+w/(i.length-1)*u,f=r+(1-(g-d)/s)*p;return[Number(C.toFixed(2)),Number(f.toFixed(2))]}),c=m.map(([g,w],C)=>`${C===0?"M":"L"}${g} ${w}`).join(" "),v=m[m.length-1],y=m[0],h=m.length>1?`${c} L${v[0]} ${n-r} L${y[0]} ${n-r} Z`:"";return a("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Tend\xEAncia"},h&&a("path",{d:h,fill:l,fillOpacity:.14}),m.length>1&&a("path",{d:c,fill:"none",stroke:l,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),a("circle",{cx:v[0],cy:v[1],r:2.3,fill:l}))}let Mc=0;function Sl(t,e){const a=t.createElement,o=Math.max(120,e.width??360),n=Math.max(64,e.height??110),r=6,i=8,l=(e.points||[]).filter(_=>_&&typeof _.value=="number"&&Number.isFinite(_.value)),d=Zn(e.tone),s=e.formatValue??(_=>String(_));if(l.length===0)return a("div",{className:"nm-area-chart","data-empty":"true"},a("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const u=l.map(_=>_.value),p=Math.min(...u),m=Math.max(...u),c=m-p||1,v=o-r*2,y=n-i*2,h=l.map((_,b)=>{const x=l.length===1?o/2:r+b/(l.length-1)*v,A=i+(1-(_.value-p)/c)*y;return[Number(x.toFixed(2)),Number(A.toFixed(2)),_]}),g=h.map(([_,b],x)=>`${x===0?"M":"L"}${_} ${b}`).join(" "),w=h[0],C=h[h.length-1],f=h.length>1?`${g} L${C[0]} ${n-i} L${w[0]} ${n-i} Z`:"",N=`nm-area-grad-${++Mc}`;return a("div",{className:"nm-area-chart"},a("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":e.ariaLabel??"Gr\xE1fico de \xE1rea"},a("defs",null,a("linearGradient",{id:N,x1:"0",y1:"0",x2:"0",y2:"1"},a("stop",{offset:"0%",style:{stopColor:d,stopOpacity:.24}}),a("stop",{offset:"100%",style:{stopColor:d,stopOpacity:0}}))),[0,.5,1].map((_,b)=>a("line",{key:b,x1:r,y1:Number((i+_*y).toFixed(2)),x2:o-r,y2:Number((i+_*y).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),f&&a("path",{d:f,fill:`url(#${N})`}),h.length>1&&a("path",{d:g,fill:"none",stroke:d,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),h.map(([_,b,x],A)=>a("circle",{key:`${x.label}-${A}`,cx:_,cy:b,r:A===h.length-1?3.5:2,fill:A===h.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":d,stroke:A===h.length-1?d:void 0,style:A===h.length-1?{strokeWidth:2}:void 0}))),a("div",{className:"nm-area-chart-axis"},a("span",null,l[0].label),a("span",null,`m\xEDn ${s(p)} \xB7 m\xE1x ${s(m)}`),a("span",null,l[l.length-1].label)))}function Ko(t,e){const a=t.createElement,o=e.items||[];if(o.length===0)return a("div",{className:"nm-bar-list","data-empty":"true"},a("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(e.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return a("div",{className:"nm-bar-list",role:"list","aria-label":e.ariaLabel??"Lista de barras"},o.map((r,i)=>{const l=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100)),d=Zn(r.tone);return a("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},a("div",{className:"nm-bar-list-head"},a("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,a("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),a("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},a("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?a("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),a("svg",{viewBox:"0 0 100 6",width:"100%",height:6,preserveAspectRatio:"none","aria-hidden":"true"},a("rect",{x:0,y:0,width:100,height:6,rx:3,fill:"var(--nm-surface)"}),a("rect",{x:0,y:0,width:Number(l.toFixed(2)),height:6,rx:3,fill:d})))}))}let Yn=0;function Fa(t){Yn+=1;const e=String(t||"").replace(/[^a-zA-Z0-9_-]/g,"");return e?`nm-trend-grad-${e}-${Yn}`:`nm-trend-grad-${Yn}`}function Nc(t){return t==="ok"?"var(--nm-ok)":t==="warn"?"var(--nm-warn)":t==="danger"?"var(--nm-danger)":t==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function er(t){const e=t.createElement;return function(a){var o,n;const r=typeof t.useId=="function"?t.useId():"",i=typeof t.useMemo=="function"?t.useMemo(()=>Fa(r),[]):Fa(r),[l,d]=t.useState(null),s=(a.points||[]).filter(re=>re&&typeof re.value=="number"&&Number.isFinite(re.value));if(s.length===0)return e("div",{className:"ov-chart-empty",...a.wrapperAttr||{}},a.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const u=Math.max(160,a.width??680),p=Math.max(80,a.height??160),m=6,c=6,v=18,y=18,h=u-m-c,g=p-v-y,w=a.accentColor||Nc(a.tone),C=a.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",f=a.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",N=a.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",_=a.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",b=a.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",x=s.map(re=>re.value),A=typeof a.avgValue=="number"&&Number.isFinite(a.avgValue)&&a.avgValue>0?a.avgValue:null,T=Math.max(...x,A??0,.01),k=s.map((re,P)=>{const Y=s.length===1?m+h/2:m+P/(s.length-1)*h,J=v+g-re.value/T*g;return{x:Y,y:J,pt:re}}),F=k[k.length-1],q=!!(F!=null&&F.pt.isPartialToday&&k.length>=2),I=q?k.slice(0,-1):k,B=q?k[k.length-2]:null,L=q?F:null,S=I.map((re,P)=>`${P===0?"M":"L"}${re.x.toFixed(1)},${re.y.toFixed(1)}`).join(" "),W=I.length>0?I:k,O=(v+g).toFixed(1),V=W.length>=2?`${W.map((re,P)=>`${P===0?"M":"L"}${re.x.toFixed(1)},${re.y.toFixed(1)}`).join(" ")} L${W[W.length-1].x.toFixed(1)},${O} L${W[0].x.toFixed(1)},${O} Z`:"",X=A!==null?v+g-A/T*g:null,H=l!==null&&k[l]?k[l]:null,ee=((o=s[0])==null?void 0:o.label)||"",R=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",de=F!=null&&F.pt.isPartialToday?"hoje, parcial":F?.pt.label||"",fe=s.length>1?h/(s.length-1):h;return e("div",{className:"ov-chart-wrap",style:{position:"relative",width:"100%",minWidth:0},onMouseLeave:()=>d(null),...a.wrapperAttr||{}},H&&e("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:b,border:`1px solid ${_}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},e("div",{style:{fontWeight:600}},H.pt.tooltipTitle||(H.pt.isPartialToday?`${H.pt.label} (hoje, parcial)`:H.pt.label)),H.pt.tooltipValue&&e("div",null,H.pt.tooltipValue),H.pt.tooltipSub&&e("div",{style:{color:N,fontSize:"11px"}},H.pt.tooltipSub)),e("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${u} ${p}`,role:"img","aria-label":a.ariaLabel||"Gr\xE1fico de tend\xEAncia"},e("defs",null,e("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:w,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:w,stopOpacity:0}}))),e("line",{x1:m,y1:v+g,x2:u-c,y2:v+g,stroke:f,style:{strokeWidth:1}}),V&&e("path",{d:V,fill:`url(#${i})`}),X!==null&&e("g",{"data-avg-line":"true"},e("line",{x1:m,y1:X.toFixed(1),x2:u-c,y2:X.toFixed(1),stroke:N,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),a.avgLabel&&e("text",{x:(u-c-6).toFixed(1),y:Math.max(12,X-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:N}},a.avgLabel)),S&&e("path",{d:S,fill:"none",stroke:w,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),B&&L&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:B.x.toFixed(1),y1:B.y.toFixed(1),x2:L.x.toFixed(1),y2:L.y.toFixed(1),stroke:w,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:L.x.toFixed(1),cy:L.y.toFixed(1),r:"4",fill:C,stroke:w,style:{strokeWidth:2}})),!q&&F&&e("circle",{cx:F.x.toFixed(1),cy:F.y.toFixed(1),r:"4",fill:C,stroke:w,style:{strokeWidth:2}}),H&&e("g",null,e("line",{x1:H.x.toFixed(1),y1:v,x2:H.x.toFixed(1),y2:v+g,stroke:_,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:H.x.toFixed(1),cy:H.y.toFixed(1),r:"4.5",fill:w,stroke:C,style:{strokeWidth:2}})),k.map((re,P)=>e("rect",{key:re.pt.id||`${re.pt.label}-${P}`,x:Math.max(0,re.x-fe/2).toFixed(1),y:0,width:Math.max(10,fe).toFixed(1),height:p,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>d(P),onFocus:()=>d(P),tabIndex:0,"aria-label":re.pt.tooltipValue?`${re.pt.tooltipTitle||re.pt.label}: ${re.pt.tooltipValue}`:re.pt.label}))),e("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:N,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},e("span",null,ee),R?e("span",null,R):null,e("span",{style:F!=null&&F.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},de)))}}function Cl(t){if(t.accentColor)return t.accentColor;switch(t.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function Ac(t){return t==="ok"?"var(--nm-ok)":t==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function Ml(t){const e=t.createElement;return function(a){var o,n;const r=typeof t.useId=="function"?t.useId():"",i=(a.series||[]).filter(Boolean),l=(a.points||[]).filter(Boolean),d=typeof t.useMemo=="function"?t.useMemo(()=>{const S={};for(const W of i)S[W.id]=Fa(`${r}-${W.id}`);return S},[i.map(S=>S.id).join("|")]):(()=>{const S={};for(const W of i)S[W.id]=Fa(`${r}-${W.id}`);return S})(),[s,u]=t.useState(null),p=a.activeIndex!==void 0?a.activeIndex:s,m=S=>{a.onActiveIndexChange&&a.onActiveIndexChange(S),a.activeIndex===void 0&&u(S)};if(i.length===0||l.length===0)return e("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...a.wrapperAttr||{}},a.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,a.width??680),v=Math.max(56,a.rowHeight??74),y=6,h=6,g=10,w=10,C=c-y-h,f=v-g-w,N="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",_="var(--ov-border, var(--nm-border, var(--border-primary)))",b="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",x="var(--ov-fg, var(--nm-fg, var(--text-primary)))",A="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",T="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",k=p!==null&&p>=0&&p<l.length?l[p]:null,F=((o=l[0])==null?void 0:o.label)||"",q=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",I=l[l.length-1],B=I!=null&&I.isPartialToday?"hoje, parcial":I?.label||"",L=l.length>1?C/(l.length-1):C;return e("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":p!==null?String(p):"",role:"group","aria-label":a.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>m(null),...a.wrapperAttr||{}},k&&e("div",{className:"nm-trend-sync-readout","data-sync-readout":"true",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"8px 12px",borderRadius:"10px",background:T,border:`1px solid ${A}`,fontSize:"12px",fontVariantNumeric:"tabular-nums"}},e("span",{style:{fontWeight:600,color:x}},k.tooltipTitle||(k.isPartialToday?`${k.label} (hoje, parcial)`:k.label)),e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(S=>{var W,O;const V=Number(((W=k.values)==null?void 0:W[S.id])??0),X=((O=k.formattedValues)==null?void 0:O[S.id])??S.formatValue(Number.isFinite(V)?V:0),H=Cl(S);return e("span",{key:S.id,"data-sync-metric":S.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:x}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:H,display:"inline-block",flexShrink:0}}),e("span",{style:{color:b}},S.label),e("strong",{style:{fontWeight:600}},X))}))),i.map((S,W)=>{const O=Cl(S),V=d[S.id]||Fa(S.id),X=l.map(ve=>{var $;const j=Number((($=ve.values)==null?void 0:$[S.id])??0);return Number.isFinite(j)?Math.max(0,j):0}),H=Math.max(...X,.01),ee=l.map((ve,$)=>{const j=l.length===1?y+C/2:y+$/(l.length-1)*C,ne=g+f-X[$]/H*f;return{x:j,y:ne,value:X[$],pt:ve}}),R=ee[ee.length-1],de=!!(R!=null&&R.pt.isPartialToday&&ee.length>=2),fe=de?ee.slice(0,-1):ee,re=de?ee[ee.length-2]:null,P=de?R:null,Y=fe.map((ve,$)=>`${$===0?"M":"L"}${ve.x.toFixed(1)},${ve.y.toFixed(1)}`).join(" "),J=fe.length>0?fe:ee,U=(g+f).toFixed(1),ie=J.length>=2?`${J.map((ve,$)=>`${$===0?"M":"L"}${ve.x.toFixed(1)},${ve.y.toFixed(1)}`).join(" ")} L${J[J.length-1].x.toFixed(1)},${U} L${J[0].x.toFixed(1)},${U} Z`:"",Z=p!==null&&ee[p]?ee[p]:null;return e("div",{key:S.id,className:"nm-trend-multiple-row","data-multiple-series":S.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:W>0?"8px":"0px",borderTop:W>0?`1px solid ${_}`:"none",minWidth:0}},e("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:O,display:"inline-block"}}),e("span",{style:{fontSize:"12.5px",fontWeight:600,color:x}},S.label)),e("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},e("span",{"data-multiple-total":S.id,style:{fontSize:"14px",fontWeight:600,color:x}},S.totalLabel),S.deltaLabel&&e("span",{"data-multiple-delta":S.id,style:{fontSize:"11.5px",fontWeight:500,color:Ac(S.deltaTone)}},S.deltaLabel))),e("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${v}`,role:"img","aria-label":`${S.label}: ${S.totalLabel}`},e("defs",null,e("linearGradient",{id:V,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:O,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:O,stopOpacity:0}}))),e("line",{x1:y,y1:g+f,x2:c-h,y2:g+f,stroke:_,style:{strokeWidth:1}}),ie&&e("path",{d:ie,fill:`url(#${V})`}),Y&&e("path",{d:Y,fill:"none",stroke:O,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),re&&P&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:re.x.toFixed(1),y1:re.y.toFixed(1),x2:P.x.toFixed(1),y2:P.y.toFixed(1),stroke:O,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:P.x.toFixed(1),cy:P.y.toFixed(1),r:"3.5",fill:N,stroke:O,style:{strokeWidth:2}})),!de&&R&&e("circle",{cx:R.x.toFixed(1),cy:R.y.toFixed(1),r:"3.5",fill:N,stroke:O,style:{strokeWidth:2}}),Z&&e("g",{"data-sync-cursor":"true"},e("line",{x1:Z.x.toFixed(1),y1:g,x2:Z.x.toFixed(1),y2:g+f,stroke:A,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:Z.x.toFixed(1),cy:Z.y.toFixed(1),r:"4",fill:O,stroke:N,style:{strokeWidth:2}})),ee.map((ve,$)=>{var j;return e("rect",{key:`${S.id}-${ve.pt.id}-${$}`,"data-multiple-hit-index":String($),x:Math.max(0,ve.x-L/2).toFixed(1),y:0,width:Math.max(10,L).toFixed(1),height:v,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>m($),onFocus:()=>m($),tabIndex:W===0?0:-1,"aria-label":`${S.label} em ${ve.pt.tooltipTitle||ve.pt.label}: ${((j=ve.pt.formattedValues)==null?void 0:j[S.id])??S.formatValue(ve.value)}`})})))}),e("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:b,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},e("span",null,F),q?e("span",null,q):null,e("span",{style:I!=null&&I.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},B)))}}function Ho(t,e){const a=t.createElement,o=e.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return a("div",{className:o,"data-status":e.status},a("div",{className:"nm-kpi-head"},a("span",{className:"nm-kpi-label"},e.label),e.delta&&a("span",{className:"nm-kpi-delta","data-tone":e.deltaTone??"neutral"},e.delta)),a("div",{className:"nm-kpi-val-row"},a("div",{className:"nm-kpi-val"},e.value),e.sparkline?_l(t,e.sparkline):null),e.subtitle?a("div",{className:"nm-kpi-sub"},e.subtitle):null,e.dataAge?Mn(t,{...e.dataAge,hostUI:e.hostUI}):null)}function Ct(t,e){var a;const o=t.createElement,n=(a=e.hostUI)==null?void 0:a.EmptyState;if(typeof n=="function")return o(n,{icon:e.icon,title:e.title,description:e.description,action:e.action,level:e.level??3});const r=e.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},e.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},e.icon):null,o(r,{className:"nm-empty-title"},e.title),e.description?o("p",{className:"nm-empty-desc"},e.description):null,e.action?o("div",null,e.action):null)}function aa(t,e={}){const a=t.createElement,o=Math.max(1,Math.floor(e.count??1)),n=e.width??"100%",r=e.height??14,i=e.radius??8,l=d=>a("span",{key:d,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?a("span",{className:"nm-skeleton",role:"status","aria-label":e.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):a("div",{role:"status","aria-label":e.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${e.gap??8}px`,width:"100%"}},Array.from({length:o},(d,s)=>l(s)))}const zc="nexusmind_dev_showcase";function Nl(t){var e,a,o,n;const r=t??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((e=r.location)==null?void 0:e.search)||""),l=String(((a=r.location)==null?void 0:a.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(l))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,zc))==="1")return!0}catch{}return!1}const Tc=Object.freeze([180,210,195,160,172,154,148]),Ic=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),$c=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function Al(t){const e=t.createElement;return function(a){const[o,n]=t.useState("live"),[r,i]=t.useState("ok"),[l,d]=t.useState(!1),s=a.nowMs??Date.now(),u=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,p=s-u,m=Gd(a.hostUI??null);return e("div",{className:"nm-shell-body","data-dev-showcase":"true"},e("div",{className:"nm-showcase-banner",role:"note"},e("div",null,e("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),e("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(c=>e("button",{key:c,type:"button",className:"nm-btn","data-variant":o===c?"primary":void 0,onClick:()=>n(c)},`DataAge: ${c}`)),e("button",{type:"button",className:"nm-btn","data-variant":l?"soft":void 0,onClick:()=>d(c=>!c)},l?"Mostrar conte\xFAdo":"Simular Skeleton"))),l?e("div",{className:"nm-kpi-grid"},[0,1,2].map(c=>e("div",{key:c,className:"ui-card-pad"},aa(t,{count:3,height:14,gap:10})))):e("div",{className:"nm-kpi-grid"},Ho(t,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:Tc,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"ok",hostUI:a.hostUI}),Ho(t,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"degraded",hostUI:a.hostUI}),Ho(t,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"failover",hostUI:a.hostUI})),e("div",{className:"nm-showcase-grid"},wl(t,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:e("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},e("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),e("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(c=>e("button",{key:c,type:"button",className:"nm-seg-btn","data-active":r===c?"true":"false",onClick:()=>i(c)},c)))),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},$a(t,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),$a(t,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),$a(t,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),$a(t,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),Mn(t,{source:"vitrine-exemplo",updatedAt:p,state:o,nowMs:s,hostUI:a.hostUI}))}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),Sl(t,{points:Ic,tone:"accent",formatValue:c=>`${c} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),Ko(t,{items:$c,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),e("div",{className:"nm-showcase-grid"},Ct(t,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:e("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:a.hostUI}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),e("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${Nn.packageVersion} \xB7 ctx.ui em runtime: ${m.length>0?m.join(", "):"ausente (usando fallback nativo)"}`),e("div",{className:"nm-kpi-sub"},`Design System no pacote (${Nn.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const zl=150,tr=25,Tl=Object.freeze([25,50,100]);function Il(t,e,a){const o=Number.isFinite(t)?Math.max(0,Math.floor(t)):0,n=Number.isFinite(a)&&a>0?Math.floor(a):tr,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(e)?Math.floor(e):1,l=Math.min(r,Math.max(1,i)),d=o===0?0:(l-1)*n,s=o===0?0:Math.min(o,d+n),u=o===0?0:d+1,p=s,m=o===0?"Mostrando 0 de 0":`Mostrando ${u}\u2013${p} de ${o}`;return{page:l,pageSize:n,totalItems:o,totalPages:r,startIndex:d,endIndex:s,startDisplay:u,endDisplay:p,summaryText:m}}function $l(t,e){if(e<=7){const r=[];for(let i=1;i<=e;i++)r.push(i);return r}const a=[1],o=Math.max(2,t-1),n=Math.min(e-1,t+1);o>2&&a.push("ellipsis");for(let r=o;r<=n;r++)a.push(r);return n<e-1&&a.push("ellipsis"),a.push(e),a}function Fl(t,e,a,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...e};const r=n.getItem(t);if(!r)return{...e};const i=JSON.parse(r);return!i||typeof i!="object"?{...e}:a(i,e)}catch{return{...e}}}function Pl(t,e,a){try{const o=a??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(t,JSON.stringify(e))}catch{}}const El=`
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
`;function Ll(t,e){const a=t.createElement,o=new Set(e.selectedProviders||[]),n=e.itemNoun||"modelos",r=`${e.matchedCount} de ${e.totalCount} ${n}`,i=Array.isArray(e.facets)&&e.facets.length>0,l=Array.isArray(e.providerChips)&&e.providerChips.length>0,d=Array.isArray(e.groupTabs)&&e.groupTabs.length>0;return a("div",{className:"nm-filterbar","data-filterbar":e.dataFilterBarId||"true"},a("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},a("input",{type:"search",className:"nm-filterbar-search",placeholder:e.searchPlaceholder||"Buscar modelo ou ID","aria-label":e.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:e.searchValue,onChange:s=>{var u;return e.onSearchChange(String(((u=s?.target)==null?void 0:u.value)??""))}}),(i||d)&&e.onToggleFiltersOpen&&a("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":e.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:e.onToggleFiltersOpen},a("span",null,"Filtros"),typeof e.activeFacetCount=="number"&&e.activeFacetCount>0?a("span",{className:"nm-filterbar-badge","data-active-facets":String(e.activeFacetCount)},String(e.activeFacetCount)):null,a("span",{"aria-hidden":"true"},e.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(e.sortOptions)&&e.sortOptions.length>0&&e.onSortChange&&a("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},a("span",{className:"nm-filterbar-select-label"},"Ordenar"),a("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:e.sortValue||e.sortOptions[0].value,onChange:s=>{var u,p;return(p=e.onSortChange)==null?void 0:p.call(e,String(((u=s?.target)==null?void 0:u.value)??""))}},e.sortOptions.map(s=>a("option",{key:s.value,value:s.value,disabled:!!s.disabled},s.label)))),a("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),e.hasActiveFilters&&a("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:e.onClearFilters},"Limpar filtros"),e.trailingActions||null),l&&a("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},a("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),e.providerChips.map(s=>{const u=o.has(s.value);return a("button",{key:s.value,type:"button",className:"nm-filterbar-chip","aria-pressed":u?"true":"false","data-provider-chip":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var p;s.disabled||(p=e.onToggleProvider)==null||p.call(e,s.value)}},s.brand?Ye(t,{brand:s.brand,hostIcons:e.hostIcons,size:14}):null,a("span",null,s.label),a("span",{className:"nm-filterbar-chip-count"},String(s.count)))})),(d||i)&&a("div",{className:"nm-filterbar-facets",hidden:!e.filtersOpen,"data-filter-facets-panel":e.filtersOpen?"open":"closed"},d&&a("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},a("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),a("div",{className:"nm-models-seg-scroll"},a("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},e.groupTabs.map(s=>{const u=e.selectedGroup===s.value;return a("button",{key:s.value,type:"button",className:"nm-models-seg-btn","aria-pressed":u?"true":"false","data-group-tab":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var p;s.disabled||(p=e.onSelectGroup)==null||p.call(e,s.value)}},s.brand?Ye(t,{brand:s.brand,hostIcons:e.hostIcons,size:15}):null,a("span",null,s.label),a("span",{className:"nm-models-seg-count"},String(s.count)))})))),i&&e.filtersOpen&&a("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},e.facets.map(s=>{const u=s.value!==s.defaultValue;return a("label",{key:s.id,className:"nm-filterbar-select-wrap","data-filter-facet":s.id,"data-active":u?"true":"false"},a("span",{className:"nm-filterbar-select-label"},s.label),a("select",{className:"nm-filterbar-select","aria-label":s.ariaLabel||s.label,"data-filter-select":s.id,value:s.value,onChange:p=>{var m;return s.onChange(String(((m=p?.target)==null?void 0:m.value)??""))}},s.options.map(p=>a("option",{key:p.value,value:p.value,disabled:!!p.disabled},typeof p.count=="number"?`${p.label} (${p.count})`:p.label))))}))))}function Ol(t,e){const a=t.createElement,{pagination:o}=e;if(o.totalItems===0)return null;const n=$l(o.page,o.totalPages),r=e.pageSizeOptions||Tl;return a("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},a("span",{"data-pagination-summary":"true"},o.summaryText),a("div",{className:"nm-pagination-controls"},a("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},a("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),a("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var l;const d=Number((l=i?.target)==null?void 0:l.value);(d===25||d===50||d===100)&&e.onPageSizeChange(d)}},r.map(i=>a("option",{key:String(i),value:String(i)},String(i))))),a("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>e.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,l)=>i==="ellipsis"?a("span",{key:`el-${l}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):a("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>e.onPageChange(i)},String(i))),a("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>e.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const Fc=`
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
`;function Pc(t){const e=Date.parse(t)-Date.now();if(!Number.isFinite(e)||e<=0)return"expirando";const a=Math.ceil(e/6e4);return a>=60?`${Math.floor(a/60)}h ${a%60}m`:`${a}m`}function Dl(t){try{return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return t}}function ar(t){const e=String(t||"").trim();if(!e)return!1;const a=e.toLowerCase();return a!=="padr\xE3o"&&a!=="padrao"&&a!=="default"&&a!=="none"&&a!=="null"}function oa(t){return String(t||"").trim().toLowerCase()}function Jo(t){const e=new Set,a=[];for(const o of t){if(!ar(o))continue;const n=o.trim(),r=n.toLowerCase();e.has(r)||(e.add(r),a.push(n))}return a}function ql(t,e){const a=t.react,o=a.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:l,autopilotCfg:d,onUpdateAutopilotCfg:s,quarantines:u,onRefreshQuarantines:p,qualityBench:m,onUpdateQualityBench:c,failoverLog:v,onRefreshFailoverLog:y,rankingSnapshot:h,onNotify:g,hostUI:w}){const[C,f]=a.useState(!1),[N,_]=a.useState(null),[b,x]=a.useState(""),[A,T]=a.useState(null),[k,F]=a.useState("all"),[q,I]=a.useState(null),[B,L]=a.useState(null),[S,W]=a.useState(()=>(i.vipFallbackChain||[]).join(", ")),[O,V]=a.useState(()=>(i.vipFallbackChain||[]).join(", ")),[X,H]=a.useState(null),ee=a.useCallback(async()=>{const z=await ri(t);if(!z)return;L(z);const ge=z["tier/vip-iris"].map(he=>he.model),pe=z["tier/diretoria"].map(he=>he.model);ge.length>0&&W(ge.join(", ")),pe.length>0&&V(pe.join(", "))},[]);a.useEffect(()=>{ee()},[ee]);const R=a.useMemo(()=>{var z,ge;try{const pe=((ge=(z=t?.agents)==null?void 0:z.snapshot)==null?void 0:ge.call(z))||{},he=new Set,Ie=[];for(const te of[pe.running,pe.agents])if(Array.isArray(te))for(const le of te)!(le!=null&&le.key)||he.has(le.key)||(he.add(le.key),Ie.push(le));return Ie.sort((te,le)=>String(te.name||te.key).localeCompare(String(le.name||le.key)))}catch{return[]}},[v.length,q]),de=R.filter(z=>Qt(z.name||z.key,i)),fe=R.filter(z=>!Qt(z.name||z.key,i)),re=a.useMemo(()=>{var z,ge;const pe=new Map;for(const he of n||[]){const Ie=String(he?.id||"").trim(),te=he?.primaryGroup||(Array.isArray(he?.groups)?he.groups[0]:void 0);Ie&&te&&e[te]&&pe.set(Ie.toLowerCase(),te)}for(const he of R){const Ie=String(((z=he?.config)==null?void 0:z.model)||"").trim(),te=String(((ge=he?.config)==null?void 0:ge.provider)||"").trim();ar(Ie)&&te&&e[te]&&!pe.has(Ie.toLowerCase())&&pe.set(Ie.toLowerCase(),te)}return pe},[n,R]),P=z=>{if(Ao(z))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:z,defaultCtx:131072,defaultOut:8192};const ge=re.get(z.toLowerCase());return ge&&e[ge]?e[ge]:(z.includes("/")||z.toLowerCase().includes(":free"))&&e.nexusmind_openai?e.nexusmind_openai:xt(z,e)},Y=a.useMemo(()=>Jo(de.map(z=>{var ge;return String(((ge=z?.config)==null?void 0:ge.model)||"")})),[de]),J=a.useMemo(()=>Jo(R.map(z=>{var ge;return String(((ge=z?.config)==null?void 0:ge.model)||"")})),[R]),U=a.useMemo(()=>{const z=(B?.["tier/vip-iris"]||[]).map(he=>he.model),ge=(B?.["tier/diretoria"]||[]).map(he=>he.model),pe=[...z,...ge];return Jo([...Y,...pe.length>0?pe:i.vipFallbackChain||[],...i.vipModels||[]])},[Y,B,i.vipModels,i.vipFallbackChain]),ie=a.useMemo(()=>new Set(U.map(oa)),[U]),Z=a.useMemo(()=>new Set(J.map(oa)),[J]),ve=z=>{if(!ar(z))return null;const ge=m[z.trim()];if(ge)return ge;const pe=z.trim().toLowerCase(),he=String(z.split("/").pop()||z).trim().toLowerCase();for(const[Ie,te]of Object.entries(m||{})){const le=Ie.toLowerCase();if(le===pe||le===he||String(Ie.split("/").pop()||Ie).toLowerCase()===he)return te}return null},$=Object.values(u||{}),j=Object.values(m||{}).sort((z,ge)=>z.online!==ge.online?z.online?-1:1:z.toolCallOk!==ge.toolCallOk?z.toolCallOk?-1:1:ge.qualityScore-z.qualityScore),ne=j.filter(z=>z.online&&z.toolCallOk).length,Te=j.filter(z=>!z.online||!z.toolCallOk).length,Ae=j.filter(z=>ie.has(oa(z.model))).length,Ve=j.filter(z=>Z.has(oa(z.model))).length,Be=a.useMemo(()=>j.filter(z=>k==="vip"?ie.has(oa(z.model)):k==="in_use"?Z.has(oa(z.model)):k==="ok"?z.online&&z.toolCallOk:k==="issues"?!z.online||!z.toolCallOk:!0),[j,k,ie,Z]),qe=async z=>{f(!0),_(z);try{let ge=[],pe="";if(z==="vip_all")ge=U,pe="VIPs (agentes VIP + marcados + cadeia)";else if(z==="in_use")ge=J,pe="modelos em uso nos agentes";else{const Fe=(h?.models||[]).filter(K=>K.accessMode==="auto"&&!K.isDisabled).slice(0,8).map(K=>K.model);ge=Fe.length>0?Fe:Object.values(e).filter(K=>K.id!=="nexusmind_anthropic").map(K=>K.defaultModel),pe="Pool Auto (Top 8)"}if(ge.length===0){g({type:"info",text:`Nenhum modelo encontrado para testar em ${pe}.`});return}const he=ge.map(Fe=>({model:Fe,group:P(Fe)}));F(z==="vip_all"?"vip":z==="in_use"?"in_use":"all"),x(`Testando 0/${he.length} (${pe})...`);const Ie=await Ha(t,he,(Fe,K,E)=>{x(`${Fe}/${K} \u2014 ${E.model} (${E.online?E.toolCallOk?`TC OK (${E.qualityScore})`:`Sem TC (${E.qualityScore})`:E.errorKind})`)});c(Ie),await kn(t,Ie);const te=ge.map(Fe=>Ie[Fe]).filter(Boolean),le=te.filter(Fe=>Fe.online&&Fe.toolCallOk).length,tt=te.filter(Fe=>!Fe.online||!Fe.toolCallOk).length;g({type:tt>0?"info":"success",text:`Bench ${pe}: ${le}/${te.length} OK em Tool-Calling${tt>0?`, ${tt} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{f(!1),_(null),x("")}},He=async z=>{T(z);try{const ge=P(z),pe=await _n(t,z,ge),he={...m||{},[z]:pe};await wn(t,he),await kn(t,he),c(he),g({type:pe.online&&pe.toolCallOk?"success":"error",text:pe.online&&pe.toolCallOk?`${z}: OK (Tool-Calling, ${pe.latencyMs} ms, ${pe.qualityScore}/100).`:`${z}: ${pe.errorMsg||pe.errorKind} (${pe.qualityScore}/100).`})}finally{T(null)}},et=async()=>{await wn(t,{}),c({}),g({type:"info",text:"Hist\xF3rico do benchmark limpo."})},ut=async z=>{I(z.key);try{const ge=await ro(t,e,{agentKeyOrName:z.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:h,vipPolicy:i,qualityBench:m,disabledModels:r,wakeAfter:d.wakeOnFailover,notify:d.notifyOnFailover});p(),y(),g({type:ge.applied?"success":"error",text:ge.applied?`${ge.agentName}: ${ge.fromModel||"anterior"} \u2192 ${ge.toModel}`:ge.note||`N\xE3o foi poss\xEDvel trocar ${ge.agentName}.`})}finally{I(null)}},Pe=async(z,ge)=>{const pe=oi(ge,he=>P(he).id);if(pe.length===0){g({type:"error",text:`Informe ao menos 1 modelo para ${z}.`});return}H(z);try{const he=await ii(t,z,pe);if(!he.ok){g({type:"error",text:he.message});return}const Ie={"tier/vip-iris":z==="tier/vip-iris"?pe:B?.["tier/vip-iris"]||[],"tier/diretoria":z==="tier/diretoria"?pe:B?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...B?.manualTierGroups||[],he.groupKey])),updatedAt:new Date().toISOString()};L(Ie);const te=Jo([...Ie["tier/vip-iris"].map(le=>le.model),...Ie["tier/diretoria"].map(le=>le.model)]);te.length>0&&l({...i,vipFallbackChain:te}),g({type:"success",text:he.message})}finally{H(null)}},ct=()=>{const z=vn(i,n);l(z),g({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},Fc),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":d.enabled?"ok":"warn"},d.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},d.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${d.pollIntervalSec}s, ${v.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${de.length} VIP / ${fe.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${U.length} modelos VIP (${Y.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:$.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${$.length} isolado${$.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},$.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},j.length>0?`${ne}/${j.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},b||(Te>0?`${Te} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.enabled,onChange:z=>s({...d,enabled:!!z.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:d.wakeOnFailover,onChange:z=>s({...d,wakeOnFailover:!!z.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:z=>l({...i,autoProtectAnthropic:!!z.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:ct},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:C||U.length===0,onClick:()=>qe("vip_all"),title:`Testa todos os ${U.length} modelos VIP`},C&&N==="vip_all"?"Testando VIPs...":`Testar VIPs (${U.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:C||J.length===0,onClick:()=>qe("in_use"),title:`Testa todos os ${J.length} modelos distintos configurados nos agentes do Buzz agora`},C&&N==="in_use"?"Testando em uso...":`Testar em Uso (${J.length})`),o("button",{type:"button",className:"nm-btn",disabled:C,onClick:()=>qe("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},C&&N==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),$.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${$.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{Qn(),p(),g({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),$.map(z=>o("div",{key:z.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},Ye(a,{model:z.model,size:14,hostUI:w}),o("span",{style:{fontSize:"12px",fontWeight:600},title:z.model},Ze(z.model)),o("span",{className:"nm-pill","data-tone":"danger"},z.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${Pc(z.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${z.reason}${z.lastAgent?` (${z.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{Qn(z.model),p()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},B?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:S,onChange:z=>W(z.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:X==="tier/vip-iris",onClick:()=>Pe("tier/vip-iris",S)},X==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:O,onChange:z=>V(z.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:X==="tier/diretoria",onClick:()=>Pe("tier/diretoria",O)},X==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),U.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${U.length})": `),o("span",{className:"nm-mono"},U.join(", "))),R.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},R.map(z=>{var ge;const pe=Qt(z.name||z.key,i),he=String(((ge=z.config)==null?void 0:ge.model)||"padr\xE3o"),Ie=Ze(he),te=ve(he),le=te?te.online?te.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,tt=te?te.online?te.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${te.latencyMs??"?"} ms, ${te.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${te.qualityScore}/100)`:`Falha no Bench: ${te.errorMsg||te.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:z.key,className:"nm-surface",title:tt,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:te&&(!te.online||!te.toolCallOk)?"var(--nm-danger)":pe?"var(--nm-warn-border)":"var(--nm-border)"}},le&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:le,flexShrink:0}}),o("span",{style:{fontWeight:600}},z.name||z.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Ie),o("button",{type:"button",className:"nm-pill","data-tone":pe?"warn":"info",onClick:()=>l(So(i,z.name||z.key)),title:pe?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},pe?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:q===z.key,onClick:()=>ut(z),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},q===z.key?"...":"Trocar"))}))),j.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${Be.length}/${j.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${j.length})`},{id:"vip",label:`VIPs (${Ae})`},{id:"in_use",label:`Em uso (${Ve})`},{id:"ok",label:`TC OK (${ne})`},{id:"issues",label:`Com problema (${Te})`}].map(z=>o("button",{key:z.id,type:"button",className:"nm-seg-btn","data-active":k===z.id?"true":"false",onClick:()=>F(z.id),style:{fontSize:"10.5px",padding:"3px 7px"}},z.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:et,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,Be.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):Be.slice(0,30).map(z=>{const ge=ie.has(oa(z.model)),pe=Z.has(oa(z.model)),he=A===z.model;return o("tr",{key:z.model},o("td",{title:z.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},Ye(a,{model:z.model,groupId:z.group,size:14,hostUI:w}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},Ze(z.model)))),o("td",null,ge?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):pe?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:z.qualityScore>=75?"var(--nm-ok)":z.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${z.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":z.toolCallOk?"ok":"danger"},z.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},z.latencyMs!==null?`${z.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:z.online?"var(--nm-muted)":"var(--nm-danger)"},title:z.errorMsg||"Saud\xE1vel"},z.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:he||C,onClick:()=>He(z.model),style:{padding:"3px 7px",fontSize:"10px"}},he?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},Be.slice(0,30).map(z=>{const ge=A===z.model;return o("div",{key:`bcard-${z.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},Ye(a,{model:z.model,groupId:z.group,size:14,hostUI:w}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:z.model},Ze(z.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${z.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${z.toolCallOk?"TC OK":"Sem TC"} / ${z.latencyMs!==null?`${z.latencyMs}ms`:"\u2014"} / ${z.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:ge||C,onClick:()=>He(z.model),style:{padding:"2px 7px",fontSize:"10px"}},ge?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${v.length})`),v.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(a.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(z=>o("th",{key:z},z)))),o("tbody",null,v.slice(0,15).map(z=>{const ge=Jn(z),pe=`${z.fromModel?Ze(z.fromModel):"\u2014"} \u2192 ${z.toModel?Ze(z.toModel):"bloqueado"}`;return o("tr",{key:z.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},Dl(z.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},z.agentName),z.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${z.fromModel||"\u2014"} \u2192 ${z.toModel||"bloqueado"}`},pe),o("td",{title:ge.detail},o("span",{className:"nm-pill","data-tone":ge.badge==="manual"?"info":"danger"},ge.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},z.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":z.applied?"ok":"warn"},z.applied?z.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},v.slice(0,15).map(z=>{const ge=Jn(z);return o("div",{key:`fcard-${z.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},z.agentName),o("span",{className:"nm-pill","data-tone":z.applied?"ok":"warn",style:{fontSize:"10px"}},z.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${z.fromModel?Ze(z.fromModel):"\u2014"} \u2192 ${z.toModel?Ze(z.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${Dl(z.timestamp)} / ${ge.badge} / ${z.trigger}`))})))))}}const Ec=`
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
`,Lc=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}],Ul=[{id:"nexusmind_openai",shortLabel:"OpenAI",label:"OpenAI / Nvidia / Mistral (nexusmind_openai)"},{id:"nexusmind_anthropic",shortLabel:"Anthropic",label:"Anthropic Claude (nexusmind_anthropic)"},{id:"nexusmind_antigravity",shortLabel:"Antigravity",label:"Antigravity / Gemini (nexusmind_antigravity)"},{id:"nexusmind_grok",shortLabel:"Grok",label:"xAI Grok (nexusmind_grok)"}];function or(t){const e=Ul.find(a=>a.id===t);return e?e.shortLabel:String(t||"OpenAI").replace(/^nexusmind_/,"")}function Oc(t){if(!t||t<0)return"\u2014";if(t<60)return`${Math.round(t)}s`;if(t<3600)return`${Math.floor(t/60)}m ${Math.round(t%60)}s`;const e=Math.floor(t/3600),a=Math.floor(t%3600/60);return`${e}h ${a}m`}function nr(t){if(!t)return"\u2014";try{return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return t.slice(11,19)||"\u2014"}}function Bl(t){const e=t.react,a=e.createElement;return function(o){const[n,r]=e.useState(null),[i,l]=e.useState(null),[d,s]=e.useState(null),[u,p]=e.useState({}),[m,c]=e.useState(null),[v,y]=e.useState(null),[h,g]=e.useState("nexusmind_anthropic"),[w,C]=e.useState(""),[f,N]=e.useState(""),[_,b]=e.useState("0"),[x,A]=e.useState(null),T=e.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const P=localStorage.getItem("nexusmind_cached_models");return P?JSON.parse(P):[]}catch{return[]}},[o.models]),k=e.useMemo(()=>{const P=T.filter(J=>(Array.isArray(J?.groups)?J.groups:J!=null&&J.primaryGroup?[J.primaryGroup]:[]).includes(h)).map(J=>String(J?.id||"").trim()).filter(Boolean),Y=Array.from(new Set(P)).sort((J,U)=>J.localeCompare(U));return Y.length>0?Y:h==="nexusmind_anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:h==="nexusmind_antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:h==="nexusmind_grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[T,h]);e.useEffect(()=>{k.includes(w)||C(k[0]||"")},[k,w]);const F=e.useCallback(async()=>{const[P,Y]=await Promise.all([ko(t),Ga(t)]);r(P),l(Y)},[]);e.useEffect(()=>{F();const P=setInterval(()=>{F()},8e3);return()=>clearInterval(P)},[F]);const q=async(P,Y)=>{var J;s(P);try{const U=await Y();(J=o.onNotify)==null||J.call(o,{type:U.ok?"success":"error",text:U.message}),await F()}finally{s(null)}},I=async P=>{var Y;c(P);try{const J=await Xr(t,P);p(U=>({...U,[P]:J})),(Y=o.onNotify)==null||Y.call(o,{type:J.ok?"success":"error",text:J.ok?`${P} \u2192 ${J.actualModel||"OK"} (${J.provider||"router"}, hop ${J.hop}, ${J.latencyMs}ms)`:`${P} falhou: ${J.error||`HTTP ${J.status}`}`}),await F()}finally{c(null)}},B=async(P,Y)=>{var J;A(P);try{const U=await Qr(t,P,Y);(J=o.onNotify)==null||J.call(o,{type:U.ok?"success":"error",text:U.message}),await F()}finally{A(null)}},L=async(P,Y,J,U)=>{const ie=J+U;if(ie<0||ie>=Y.length)return;const Z=Y.map($=>({model:$.model,provider:$.provider})),[ve]=Z.splice(J,1);Z.splice(ie,0,ve),await B(P,Z)},S=async(P,Y,J)=>{var U;if(Y.length<=1){(U=o.onNotify)==null||U.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const ie=Y.filter((Z,ve)=>ve!==J).map(Z=>({model:Z.model,provider:Z.provider}));await B(P,ie)},W=async(P,Y)=>{var J;const U=f.trim()||w.trim();if(!U){(J=o.onNotify)==null||J.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const ie=Y.filter(ve=>!(ve.model.toLowerCase()===U.toLowerCase()&&ve.provider.toLowerCase()===h.toLowerCase())).map(ve=>({model:ve.model,provider:ve.provider})),Z={model:U,provider:h};if(_==="last")ie.push(Z);else{const ve=Math.max(0,Math.min(ie.length,Number(_)||0));ie.splice(ve,0,Z)}N(""),await B(P,ie)},O=async P=>{var Y;A(P);try{const J=await hd(t,P);(Y=o.onNotify)==null||Y.call(o,{type:J.ok?"success":"error",text:J.message}),await F()}finally{A(null)}},V=!!(n!=null&&n.online),X=n?.open_circuits||{},H=n?.open_provider_circuits||{},ee=new Set(n?.manualTierGroups||[]),R=Object.keys(X).length+Object.keys(H).length,de=Object.entries(i?.absorbed_errors||{}),fe=de.reduce((P,[,Y])=>P+Number(Y||0),0),re=(i?.recent_events||[]).slice(0,15);return a("div",{className:"nm-lr-root"},a("style",{"data-local-router-style":"true"},Ec),a("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},a("span",{className:"nm-pill","data-tone":V?"ok":"err",style:{fontSize:"11px",fontWeight:600}},V?"Online":"Offline"),a("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},cd),V&&a("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${n?.version||"2.0"}, PID ${n?.pid||"\u2014"}, uptime ${Oc(n?.uptime_sec)}`)),a("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},a("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:d!==null,onClick:()=>q("start",()=>pd(t))},d==="start"?"Iniciando...":V?"Reiniciar":"Iniciar Roteador"),V&&a("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>q("stop",()=>md(t))},d==="stop"?"Parando...":"Parar"),a("button",{type:"button",className:"nm-btn",disabled:d!==null||!V,onClick:()=>q("reset",()=>Hr(t))},d==="reset"?"Limpando...":"Resetar Circuitos"),a("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>q("register",()=>Jr(t))},d==="register"?"Registrando...":"Registrar Goose e Pi"),a("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>q("discover",()=>gd(t,{maxModels:80}))},d==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),a("button",{type:"button",className:"nm-btn",disabled:d!==null,onClick:()=>q("launchagent",()=>fd(t))},d==="launchagent"?"Instalando...":"Auto-Start macOS"),a("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void F()},"Atualizar"))),a("div",{className:"nm-kpi-grid"},a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Taxa de sucesso"),a("div",{className:"nm-kpi-val nm-num"},`${(i?.success_rate_pct??100).toFixed(1)}%`),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${i?.ok_count??0}/${i?.window_size??0} HTTP 200, ${i?.failed_count??0} falhas`)),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),a("div",{className:"nm-kpi-val nm-num"},String(i?.hops_recovered??0)),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${fe} erro(s) upstream absorvidos`)),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),a("div",{className:"nm-kpi-val nm-num"},i!=null&&i.p50_latency_ms?`${(i.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),a("div",{className:"nm-kpi-card"},a("span",{className:"nm-kpi-label"},"Circuitos abertos"),a("div",{className:"nm-kpi-val nm-num"},String(R)),a("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(X).length} modelo(s), ${Object.keys(H).length} provedor(es)`))),R>0&&a("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},a("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),a("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(H).map(([P,Y])=>a("span",{key:`prov-${P}`,className:"nm-pill nm-num","data-tone":"err",title:Y.reason},`Provedor ${P} (${Math.round(Y.remaining_sec)}s)`)),...Object.entries(X).map(([P,Y])=>a("span",{key:`mod-${P}`,className:"nm-pill nm-num","data-tone":"warn",title:Y.reason},`${Ze(P)} (${Math.round(Y.remaining_sec)}s)`)))),n?.discovery_report&&a("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(n.discovery_report.apis||[]).map(P=>a("span",{key:P.provider,className:"nm-pill nm-num","data-tone":(P.approvedCount||0)>0?"ok":P.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},Ye(e,{platform:P.platform,groupId:P.provider,size:12,hostUI:o.hostUI}),`${P.platform}: ${P.approvedCount??0} aprov. / ${P.rawCount} cat.`))),a("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${n.discovery_report.autoApprovedCount??0} auto, ${n.discovery_report.vipApprovedCount??0} VIP (${nr(n.discovery_report.updatedAt)})`)),a("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),a("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},Lc.map(P=>{var Y;const J=((Y=n?.tierFallbackGroups)==null?void 0:Y[P.groupKey])||[],U=u[P.alias],ie=m===P.alias,Z=v===P.groupKey,ve=ee.has(P.groupKey),$=x===P.groupKey;return a("div",{key:P.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${Z?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},a("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},P.alias),a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},P.label),P.badge&&a("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},P.badge),ve&&a("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),a("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},J.length===0?a("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):J.slice(0,8).map((j,ne)=>{const Te=!!X[j.model.toLowerCase()],Ae=!!H[j.provider.toLowerCase()],Ve=Te||Ae?"warn":ne===0?"ok":void 0,Be=Ze(j.model);return a("span",{key:`${P.alias}-${j.provider}-${j.model}-${ne}`,className:"nm-pill nm-lr-pill-model","data-tone":Ve,style:{fontSize:"10.5px",padding:Z?"2px 6px":void 0},title:`${j.model} (${j.provider})${Te?" \u2014 circuito modelo aberto":Ae?" \u2014 circuito provedor aberto":""}`},Ye(e,{model:j.model,groupId:j.provider,size:12,hostUI:o.hostUI}),a("span",{className:"nm-lr-pill-text"},`#${ne+1} ${Be}`),a("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${or(j.provider)})`),Z&&a("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},a("button",{type:"button",disabled:$||ne===0,onClick:()=>void L(P.groupKey,J,ne,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:ne===0?"default":"pointer",opacity:ne===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),a("button",{type:"button",disabled:$||ne===J.length-1,onClick:()=>void L(P.groupKey,J,ne,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:ne===J.length-1?"default":"pointer",opacity:ne===J.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),a("button",{type:"button",disabled:$,onClick:()=>void S(P.groupKey,J,ne),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),a("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},U&&a("span",{className:"nm-pill nm-num","data-tone":U.ok?"ok":"err",style:{fontSize:"10.5px"}},U.ok?`${Ze(U.actualModel||"OK")} (hop ${U.hop}, ${U.latencyMs}ms)`:`HTTP ${U.status||"erro"}`),ve&&a("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:$,onClick:()=>void O(P.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),a("button",{type:"button",className:"nm-btn","data-variant":Z?"primary":void 0,onClick:()=>y(Z?null:P.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},Z?"Concluir":"Editar"),a("button",{type:"button",className:"nm-btn",disabled:!V||ie,onClick:()=>void I(P.alias),style:{fontSize:"11px",padding:"4px 10px"}},ie?"Testando...":"Testar"))),Z&&a("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},a("select",{className:"nm-select",value:h,onChange:j=>g(String(j.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},Ul.map(j=>a("option",{key:j.id,value:j.id},j.label))),a("select",{className:"nm-select",value:w,onChange:j=>C(String(j.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},k.map(j=>a("option",{key:j,value:j},j))),a("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:f,onChange:j=>N(String(j.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),a("select",{className:"nm-select",value:_,onChange:j=>b(String(j.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,J.length)},(j,ne)=>({v:String(ne+1),label:`#${ne+2}`})),{v:"last",label:"\xDAltimo"}].map(j=>a("option",{key:j.v,value:j.v},j.label))),a("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:$,onClick:()=>void W(P.groupKey,J),style:{fontSize:"11px",padding:"5px 12px"}},$?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),a("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),de.length>0&&a("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${de.slice(0,3).map(([P,Y])=>`${P} (${Y}\xD7)`).join(", ")}`)),re.length===0?a("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):a(e.Fragment,null,a("div",{className:"nm-lr-table-wrap"},a("table",{className:"nm-lr-table"},a("colgroup",null,a("col",{style:{width:"11%"}}),a("col",{style:{width:"17%"}}),a("col",{style:{width:"30%"}}),a("col",{style:{width:"14%"}}),a("col",{style:{width:"10%"}}),a("col",{style:{width:"8%"}}),a("col",{style:{width:"10%"}})),a("thead",null,a("tr",null,a("th",null,"Hora"),a("th",null,"Tier"),a("th",null,"Modelo real"),a("th",null,"Provedor"),a("th",null,"Hop"),a("th",null,"Estado"),a("th",{className:"nm-lr-num"},"Lat\xEAncia"))),a("tbody",null,re.map((P,Y)=>a("tr",{key:`${P.ts}-${Y}`},a("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},nr(P.ts)),a("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:P.requested_model},P.requested_model),a("td",{title:P.actual_model||"\u2014"},a("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},P.actual_model&&Ye(e,{model:P.actual_model,groupId:P.provider||void 0,size:13,hostUI:o.hostUI}),a("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},P.actual_model?Ze(P.actual_model):"\u2014"))),a("td",{style:{color:"var(--nm-muted)"}},or(P.provider)),a("td",null,a("span",{className:"nm-pill nm-num","data-tone":P.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},P.sticky_attempt&&P.sticky_attempt>0?`sticky #${P.sticky_attempt}`:`hop ${P.hop}`)),a("td",null,a("span",{className:"nm-pill nm-num","data-tone":P.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(P.status))),a("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${P.latency_ms}ms`)))))),a("div",{className:"nm-lr-cards"},re.map((P,Y)=>a("div",{key:`card-${P.ts}-${Y}`,className:"nm-lr-card"},a("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},P.actual_model&&Ye(e,{model:P.actual_model,groupId:P.provider||void 0,size:14,hostUI:o.hostUI}),a("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:P.actual_model||P.requested_model},P.actual_model?Ze(P.actual_model):P.requested_model)),a("span",{className:"nm-pill nm-num","data-tone":P.status===200?"ok":"err",style:{fontSize:"10px"}},String(P.status))),a("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},a("span",{className:"nm-mono"},P.requested_model),a("span",{className:"nm-num"},`${or(P.provider)} / hop ${P.hop} / ${P.latency_ms}ms / ${nr(P.ts)}`))))))))}}const Rl="https://nexusmind.digital/api/v1",jl="nexusmind_channel_monitor_v2_cache:",Gl=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Pa(t,e){const a=new URLSearchParams;if(t!=null&&t.range&&a.set("range",t.range),t!=null&&t.platforms&&t.platforms.length>0){const n=t.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&a.set("platform",n.join(","))}if(t!=null&&t.models&&t.models.length>0){const n=t.models.map(r=>r.trim()).filter(Boolean);n.length>0&&a.set("model",n.join(","))}if(t!=null&&t.group_ids&&t.group_ids.length>0){const n=t.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&a.set("group_id",n.join(","))}e&&a.set("group_by",e);const o=a.toString();return o?`?${o}`:""}function Dc(t){var e,a;try{const o=(a=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:a.call(e,t);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function qc(t,e,a){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,t,JSON.stringify({data:e,fetched_at:a}))}catch{}}function Uc(t){if(!t||!t.trim())return{ok:!1,error:"Resposta vazia do gateway"};let e;try{e=JSON.parse(t)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(e&&typeof e=="object"&&"code"in e){if(e.code!==0){const a=e.message||e.reason||`Erro API (code=${e.code})`;return{ok:!1,error:String(a)}}return{ok:!0,data:e.data}}return{ok:!0,data:e}}async function io(t,e,a,o,n,r){var i;const l=(r!=null&&r.now?r.now():new Date).toISOString(),d=`${(r?.baseUrl||Rl).replace(/\/+$/,"")}/channel-monitor-v2/${a}${o}`,s=r?.useCache!==!1,u=`${jl}${a}${o}`,p=(v,y)=>{if(s){const h=Dc(u);if(h&&h.data!==null&&h.data!==void 0)return{status:"stale",data:h.data,fetched_at:h.fetched_at,http_status:y,error:v,source:"cache"}}return{status:"error",data:null,fetched_at:l,http_status:y,error:v,source:"none"}},m=String(e||"").trim();if(!m)return p("Token de autentica\xE7\xE3o ausente");const c=t?.host;if(!c||typeof c.request!="function")return p("ctx.host.request indispon\xEDvel neste runtime");try{const v=await c.request({url:d,method:"GET",headers:{Authorization:`Bearer ${m}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),y=Number(v?.status||0),h=typeof v?.body=="string"?v.body:"";if(y<200||y>=300){let C=`HTTP ${y||"ERR"}`;try{const f=h?JSON.parse(h):null,N=f?.message||((i=f?.error)==null?void 0:i.message)||f?.reason;N&&(C=`HTTP ${y}: ${String(N)}`)}catch{}return p(C,y||void 0)}const g=Uc(h);if(!g.ok)return p(g.error,y);const w=g.data;return w==null||n(w)?{status:"empty",data:w??null,fetched_at:l,http_status:y,source:"channel-monitor-v2"}:(s&&qc(u,w,l),{status:"live",data:w,fetched_at:l,http_status:y,source:"channel-monitor-v2"})}catch(v){const y=v!=null&&v.message?String(v.message):String(v||"Falha de rede");return p(y)}}function Bc(t){var e,a,o,n,r,i;if(!t||typeof t!="object")return!0;const l=Array.isArray(t.trend)&&t.trend.length>0,d=t.metrics,s=typeof d?.success_rate=="number"&&(d.success_rate>0||typeof d.error_rate=="number"&&d.error_rate>0),u=((e=d?.ttft)==null?void 0:e.p50_ms)!==null&&((a=d?.ttft)==null?void 0:a.p50_ms)!==void 0||((o=d?.duration)==null?void 0:o.p50_ms)!==null&&((n=d?.duration)==null?void 0:n.p50_ms)!==void 0,p=((r=t.health)==null?void 0:r.score)!==null&&((i=t.health)==null?void 0:i.score)!==void 0;return!l&&!s&&!u&&!p}async function Wl(t,e,a,o){const n=Pa(a);return io(t,e,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function Vl(t,e,a,o){const n=Pa(a);return io(t,e,"snapshot",n,Bc,o)}async function rr(t,e,a,o){const n=Pa(a);return io(t,e,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Kl(t,e,a,o="platform_model",n){const r=Pa(a,o);return io(t,e,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function Hl(t,e,a,o){const n=Pa(a);return io(t,e,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function ir(t,e,a,o="platform_model",n){if(Po(e)){const u={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:u,snapshot:u,models:u,matrix:u,errors:u}}const[r,i,l,d,s]=await Promise.all([Wl(t,e,a,n),Vl(t,e,a,n),rr(t,e,a,n),Kl(t,e,a,o,n),Hl(t,e,a,n)]);return{dimensions:r,snapshot:i,models:l,matrix:d,errors:s}}function na(t){if(typeof t!="number"||!Number.isFinite(t))return null;const e=t<=1&&t>=0?t*100:t;return Math.max(0,Math.min(100,e))}function lr(t){const e=na(t);return e===null?"\u2014":`${e.toFixed(1)}%`}function sr(t){const e=na(t);return e===null?"\u2014":`${e.toFixed(2)}%`}function Mt(t){return typeof t!="number"||!Number.isFinite(t)?"\u2014":t>=1e3?`${(t/1e3).toFixed(2)}s`:`${Math.round(t)}ms`}function Xo(t,e=Date.now()){if(!t)return"\u2014";const a=Date.parse(t);if(!Number.isFinite(a))return"\u2014";const o=Math.max(0,Math.floor((e-a)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function Jl(t,e){var a,o,n,r,i,l;const d=e||{},s=new Map;for(const[m,c]of Object.entries(d))c&&c.model&&(s.set(m.toLowerCase(),c),s.set(c.model.toLowerCase(),c));const u=new Set,p=[];for(const m of t||[]){if(!(m!=null&&m.model))continue;const c=d[m.model]||s.get(m.model.toLowerCase())||null;c!=null&&c.model&&u.add(c.model.toLowerCase());const v=m.metrics,y=typeof v?.success_rate=="number"&&(v.success_rate>0||typeof v.error_rate=="number"&&v.error_rate>0||v.request_count>0);p.push({key:`${m.platform||"unknown"}::${m.model}`,platform:m.platform||"\u2014",model:m.model,availabilityPct:y?na(v.success_rate):null,errorRatePct:y?na(v.error_rate):null,ttftP50Ms:typeof((a=v?.ttft)==null?void 0:a.p50_ms)=="number"?v.ttft.p50_ms:null,ttftP95Ms:typeof((o=v?.ttft)==null?void 0:o.p95_ms)=="number"?v.ttft.p95_ms:null,durationP50Ms:typeof((n=v?.duration)==null?void 0:n.p50_ms)=="number"?v.duration.p50_ms:null,durationP95Ms:typeof((r=v?.duration)==null?void 0:r.p95_ms)=="number"?v.duration.p95_ms:null,healthBand:((i=m.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((l=m.health)==null?void 0:l.score)=="number"?m.health.score:null,hasGatewayData:!0,bench:c})}for(const m of Object.values(d))m!=null&&m.model&&(u.has(m.model.toLowerCase())||p.push({key:`bench::${m.model}`,platform:m.group?m.group.replace(/^nexusmind_/,""):"local",model:m.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:m}));return p}function Xl(t){const e=t.platform||"unknown";return t.group_name?`${e} \xB7 ${t.group_name}`:t.group_id?`${e} #${t.group_id}`:e}function Ql(t){const e=new Set,a=new Set,o={};for(const n of t?.items||[]){const r=Xl(n),i=n.model||"(todos)";e.add(r),a.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(e).sort((n,r)=>n.localeCompare(r)),models:Array.from(a).sort((n,r)=>n.localeCompare(r)),cells:o}}const Rt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function Ea(t){const e=String(t||"").toLowerCase();return e==="healthy"||e==="ok"?"ok":e==="warning"||e==="degraded"?"warn":e==="critical"||e==="error"?"error":"neutral"}function dr(t){const e=String(t||"").toLowerCase();return e==="healthy"||e==="ok"?"Saud\xE1vel":e==="warning"||e==="degraded"?"Alerta":e==="critical"||e==="error"?"Cr\xEDtico":"Sem amostra"}function Rc(t){return t==="live"?"ok":t==="stale"?"warn":t==="error"?"error":"neutral"}function jc(t){return t==="live"?"Ao vivo":t==="stale"?"Desatualizado":t==="error"?"Erro":"Sem dados"}function lo(t){return t==="ok"?Rt.ok:t==="warn"?Rt.warn:t==="error"?Rt.error:"var(--text-secondary)"}const so={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},ya={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function Gc(t){if(!t)return{status:"empty",fetched_at:null};const e=[t.models,t.snapshot,t.matrix,t.errors],a=e.find(r=>r.status==="live");if(a)return{status:"live",fetched_at:a.fetched_at,http_status:a.http_status};const o=e.find(r=>r.status==="stale");if(o)return{status:"stale",fetched_at:o.fetched_at,error:o.error,http_status:o.http_status};const n=e.find(r=>r.status==="error");return n?{status:"error",fetched_at:n.fetched_at,error:n.error,http_status:n.http_status}:{status:"empty",fetched_at:t.models.fetched_at||t.snapshot.fetched_at}}function Zl(t){const e=t.react,a=e.createElement;function o(s){const u=lo(s.tone);return a("span",{title:s.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:u,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${s.tone==="neutral"?"var(--border-primary)":u}`,whiteSpace:"nowrap",...ya}},a("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:u,flexShrink:0}}),s.label)}function n(s){const{aggStatus:u}=s,p=Rc(u.status);return a("div",{"data-quality-status-bar":"true",className:"ui-card",style:{...so,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),a(o,{tone:p,label:jc(u.status),title:u.error||"Fonte: /api/v1/channel-monitor-v2"}),a("span",{"data-quality-summary-meta":"true",title:"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",...ya}},`${s.measuredCount} ${s.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${s.lastMeasuredIso?Xo(s.lastMeasuredIso):"nunca"}, ${s.approvedCount} aprovados e ${s.rejectedCount} reprovados`)),a("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},a("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},Gl.map(m=>{const c=s.range===m.value;return a("button",{key:m.value,type:"button","data-range":m.value,"data-active":c?"true":"false",onClick:()=>s.onChangeRange(m.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:c?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:c?"var(--affordance-selected)":"transparent",color:c?"var(--text-primary)":"var(--text-secondary)"}},m.label)})),s.platforms.length>0&&a("select",{"aria-label":"Filtrar plataforma",value:s.platform,onChange:m=>s.onChangePlatform(String(m.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},a("option",{value:"all"},"Todas plataformas"),s.platforms.map(m=>a("option",{key:m.value,value:m.value},m.label||m.value))),a("button",{type:"button","data-quality-measure-now":"true",disabled:s.measuring||s.loading,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring||s.loading?"not-allowed":"pointer",opacity:s.measuring||s.loading?.65:1,whiteSpace:"nowrap"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora"),a("button",{type:"button",disabled:s.loading||s.measuring,onClick:s.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:s.loading||s.measuring?"not-allowed":"pointer"}},s.loading?"Atualizando...":"Atualizar"))),u.error&&a("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:u.status==="stale"?Rt.warn:Rt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${u.status==="stale"?Rt.warn:Rt.error}`,borderRadius:"8px",padding:"7px 10px"}},u.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${Xo(u.fetched_at)}) \u2014 falha ao atualizar: ${u.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${u.error}`))}function r(s){var u,p,m,c,v,y,h,g,w;const C=(u=s.snapshot)==null?void 0:u.data,f=C?.metrics,N=C?.health,_=!!f&&typeof f?.success_rate=="number"&&(f.success_rate>0||typeof f.error_rate=="number"&&f.error_rate>0||f.request_count>0),b=[{label:"Disponibilidade",value:_?lr(f?.success_rate):"\u2014",sub:_?`Erro: ${sr(f?.error_rate)}`:"Sem amostras no per\xEDodo",tone:Ea(N?.error_rate)},{label:"TTFT p50 / p95",value:f?`${Mt((p=f.ttft)==null?void 0:p.p50_ms)} / ${Mt((m=f.ttft)==null?void 0:m.p95_ms)}`:"\u2014",sub:((c=f?.ttft)==null?void 0:c.avg_ms)!==null&&((v=f?.ttft)==null?void 0:v.avg_ms)!==void 0?`M\xE9dia: ${Mt(f.ttft.avg_ms)}`:"Primeiro token",tone:Ea(N?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:f?`${Mt((y=f.duration)==null?void 0:y.p50_ms)} / ${Mt((h=f.duration)==null?void 0:h.p95_ms)}`:"\u2014",sub:((g=f?.duration)==null?void 0:g.avg_ms)!==null&&((w=f?.duration)==null?void 0:w.avg_ms)!==void 0?`M\xE9dia: ${Mt(f.duration.avg_ms)}`:"Resposta completa"},{label:"Sa\xFAde geral",value:typeof N?.score=="number"?`${Math.round(N.score)}/100`:dr(N?.overall),sub:C!=null&&C.coverage&&typeof C.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${C.coverage.aggregation_lag_seconds}s`:"Monitor de canais",tone:Ea(N?.overall)}];return a("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},b.map(x=>a("div",{key:x.label,className:"ui-card",style:{...so,borderLeft:x.tone&&x.tone!=="neutral"?`3px solid ${lo(x.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},a("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},x.tone&&x.tone!=="neutral"?a("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:lo(x.tone),flexShrink:0}}):null,x.label),a("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",...ya}},x.value),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)",...ya}},x.sub))))}function i(s){return a("div",{"data-quality-models-table":"true",className:"ui-card",style:{...so,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${s.rows.length})`),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),s.rows.length===0?a("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},a("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),a("button",{type:"button","data-quality-empty-measure":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora")):a("div",{style:{overflowX:"auto"}},a("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",...ya}},a("thead",null,a("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(u=>a("th",{key:u,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},u)))),a("tbody",null,s.rows.map(u=>{const p=Ea(u.healthBand),m=u.bench,c=m?m.toolCallOk&&m.online?"ok":m.online?"warn":"error":"neutral",v=m?m.toolCallOk?`OK (${m.qualityScore}/100)`:`Falha (${m.qualityScore}/100)`:"Sem bench",y=typeof m?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(m.qualityScore))):typeof u.healthScore=="number"?Math.max(0,Math.min(100,Math.round(u.healthScore))):typeof u.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(u.availabilityPct))):null,h=y===null?"neutral":y>=80?"ok":y>=50?"warn":"error";return a("tr",{key:u.key,style:{borderBottom:"1px solid var(--border-primary)"}},a("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},u.model),a("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},u.platform||"\u2014"),a("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},a("div",{"data-quality-score-bar":"true",style:{width:"64px",height:"5px",borderRadius:"999px",backgroundColor:"var(--surface-inset)",overflow:"hidden",flexShrink:0}},y!==null&&a("div",{style:{width:`${Math.max(4,y)}%`,height:"100%",borderRadius:"999px",backgroundColor:lo(h)}})),a("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},y!==null?`${y}`:"\u2014"))),a("td",{style:{padding:"8px",whiteSpace:"nowrap"}},a("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},a("span",{style:{fontWeight:600,color:"var(--text-primary)"}},u.availabilityPct!==null?`${u.availabilityPct.toFixed(1)}%`:"\u2014"),u.hasGatewayData&&a(o,{tone:p,label:u.healthScore!==null?`${Math.round(u.healthScore)}`:dr(u.healthBand)}))),a("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${Mt(u.ttftP50Ms)} / ${Mt(u.ttftP95Ms)}`),a("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},`${Mt(u.durationP50Ms)} / ${Mt(u.durationP95Ms)}`),a("td",{style:{padding:"8px",color:u.errorRatePct!==null&&u.errorRatePct>=5?Rt.error:u.errorRatePct!==null&&u.errorRatePct>0?Rt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},u.errorRatePct!==null?`${u.errorRatePct.toFixed(2)}%`:"\u2014"),a("td",{style:{padding:"8px",whiteSpace:"nowrap"}},a(o,{tone:c,label:v,title:m?`${m.errorMsg||"Tool-calling verificado"} (${Xo(m.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function l(s){var u;const p=Ql((u=s.matrixState)==null?void 0:u.data);return a("div",{"data-quality-matrix":"true",className:"ui-card",style:{...so,display:"flex",flexDirection:"column",gap:"10px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),a("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(m=>{const c=s.groupBy===m.id;return a("button",{key:m.id,type:"button",onClick:()=>s.onChangeGroupBy(m.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:c?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:c?"var(--affordance-selected)":"transparent",color:c?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},m.label)}))),p.channels.length===0||p.models.length===0?a("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):a("div",{style:{overflowX:"auto"}},a("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",...ya}},a("thead",null,a("tr",null,a("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),p.models.map(m=>a("th",{key:m,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},m)))),a("tbody",null,p.channels.map(m=>a("tr",{key:m},a("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},m),p.models.map(c=>{var v,y,h,g,w,C,f,N;const _=(v=p.cells[m])==null?void 0:v[c];if(!_)return a("td",{key:`${m}::${c}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const b=Ea((y=_.health)==null?void 0:y.overall),x=b==="neutral"?"var(--border-primary)":lo(b);return a("td",{key:`${m}::${c}`,title:`${m} / ${c} \u2014 Sa\xFAde: ${dr((h=_.health)==null?void 0:h.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${x}`,whiteSpace:"nowrap"}},a("div",{style:{fontWeight:600,color:"var(--text-primary)"}},lr((g=_.metrics)==null?void 0:g.success_rate)),a("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${Mt(((C=(w=_.metrics)==null?void 0:w.ttft)==null?void 0:C.p50_ms)??((N=(f=_.metrics)==null?void 0:f.duration)==null?void 0:N.p50_ms))}`))})))))))}function d(s){var u,p;const m=((p=(u=s.errorsState)==null?void 0:u.data)==null?void 0:p.items)||[];return a("div",{"data-quality-errors":"true",className:"ui-card",style:{...so,display:"flex",flexDirection:"column",gap:"8px"}},a("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},a("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${m.length})`),a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),m.length===0?a("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):a("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},m.map(c=>a("div",{key:c.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:c.ignored?.65:1,...ya}},a("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},a("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},c.category),c.ignored&&a(o,{tone:"neutral",label:"Ignorado no score"}),c.details&&c.details.length>0&&a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},c.details.slice(0,2).map(v=>[v.platform,v.model,v.status_code?`HTTP ${v.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),a("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},c.count>0&&a("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${c.count}\xD7`),a("span",{style:{fontSize:"12px",fontWeight:600,color:c.ignored?"var(--text-secondary)":Rt.error}},sr(c.rate)))))))}return function(s){const[u,p]=e.useState("24h"),[m,c]=e.useState("all"),[v,y]=e.useState("platform_model"),[h,g]=e.useState(!1),[w,C]=e.useState(!1),[f,N]=e.useState(null),[_,b]=e.useState(()=>s.initialBundle??null),x=e.useCallback(async()=>{if(!(s.initialBundle&&!s.token&&!s.loadToken)){g(!0);try{let I=String(s.token||"").trim();!I&&typeof s.loadToken=="function"&&(I=String(await s.loadToken()||"").trim());const B={range:u,...m!=="all"?{platforms:[m]}:{}},L=await ir(t,I,B,v);b(L)}finally{g(!1)}}},[u,m,v,s.token]),A=e.useCallback(async()=>{if(!w){C(!0),N("Medindo...");try{typeof s.onMeasureNow=="function"&&await s.onMeasureNow(I=>N(I)),await x()}finally{C(!1),N(null)}}},[w,s.onMeasureNow,x]);e.useEffect(()=>{s.initialBundle||x()},[x,s.initialBundle]);const T=e.useMemo(()=>{var I,B,L,S;const W=((B=(I=_?.dimensions)==null?void 0:I.data)==null?void 0:B.platforms)||[];return W.length>0?W.map(O=>({value:O.value,label:O.label||O.value})):Array.from(new Set((((S=(L=_?.models)==null?void 0:L.data)==null?void 0:S.items)||[]).map(O=>O.platform).filter(Boolean))).map(O=>({value:O,label:O}))},[_]),k=e.useMemo(()=>{var I,B;return Jl((B=(I=_?.models)==null?void 0:I.data)==null?void 0:B.items,s.qualityBench)},[_,s.qualityBench]),F=e.useMemo(()=>Gc(_),[_]),q=e.useMemo(()=>{let I=0,B=0,L=0,S=F.fetched_at||null;if(S){const W=Date.parse(S);Number.isFinite(W)&&(L=W)}for(const W of k){const O=W.bench;if(O!=null&&O.testedAt){const V=Date.parse(O.testedAt);Number.isFinite(V)&&V>L&&(L=V,S=O.testedAt)}if(O)O.online&&O.toolCallOk?I+=1:B+=1;else{const V=Ea(W.healthBand);V==="ok"?I+=1:V==="error"&&(B+=1)}}return{measuredCount:k.length,approvedCount:I,rejectedCount:B,lastMeasuredIso:S}},[k,F.fetched_at]);return a("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},a(n,{range:u,onChangeRange:p,platform:m,platforms:T,onChangePlatform:c,loading:h,measuring:w,measureProgress:f,onMeasureNow:()=>void A(),onRefresh:()=>void x(),aggStatus:F,measuredCount:q.measuredCount,approvedCount:q.approvedCount,rejectedCount:q.rejectedCount,lastMeasuredIso:q.lastMeasuredIso}),a(r,{snapshot:_?.snapshot??null}),a(i,{rows:k,modelsState:_?.models??null,measuring:w,measureProgress:f,onMeasureNow:()=>void A()}),a(l,{matrixState:_?.matrix??null,groupBy:v,onChangeGroupBy:y}),a(d,{errorsState:_?.errors??null}))}}const Qo=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function Yl(t,e){var a;const o=t.createElement,n=(a=e.hostUI)==null?void 0:a.Tabs,r=Number(e.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,l=Qo.map(s=>({value:s.id,label:s.id==="autopilot"&&i>0?`${s.label} (${i})`:s.label})),d={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:d},o(n,{value:e.active,items:l,label:"Subse\xE7\xF5es de Roteamento",onValueChange:e.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:d},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},l.map(s=>{const u=e.active===s.value;return o("button",{key:s.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":u?"true":"false","data-active":u?"true":"false",onClick:()=>e.onChange(s.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},s.label)})))}function es(t){const e=t.react,a=e.createElement;return function(o){const[n,r]=e.useState(o.initialSubsection??"ranking"),i=Qo.find(d=>d.id===n)??Qo[0],l=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return a("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},Yl(e,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),a("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),a("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),l)}}const ts="overview_snapshot_v1";function Wc(t){const e=Ji(t,ts);return e!=null&&e.data?{snapshot:e.data,fetched_at:e.fetched_at}:null}function cr(t,e){jn(t,ts,e,e.generatedAt,"overview:snapshot")}const Vc=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],Kc=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function Oe(t){if(typeof t=="number"&&Number.isFinite(t))return t;if(typeof t=="string"&&t.trim()!==""){const e=Number(t);if(Number.isFinite(e))return e}return null}function ba(t){const e=Oe(t);if(e===null)return"\u2014";const a=Math.abs(e),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a);return e<0?`-US$ ${o}`:`US$ ${o}`}function Wt(t){const e=Oe(t);return e===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(e))}function Zo(t){const e=Oe(t);if(e===null)return"\u2014";const a=Math.abs(e),o=e<0?"-":"";return a>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(a/1e9)}B`:a>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(a/1e6)}M`:a>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(a/1e3)}k`:Wt(e)}function Yo(t){const e=Oe(t);return e===null||e<0?"\u2014":e>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)} s`:`${Math.round(e)} ms`}function co(t,e=1){const a=Oe(t);return a===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(a)}%`}function ur(t){const e=t.getUTCDate(),a=Vc[t.getUTCMonth()]??"";return`${e} de ${a}`}function Hc(t){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(t||"").trim());if(!e)return String(t||"");const a=Number(e[3]),o=Number(e[2])-1,n=Kc[o]??e[2];return`${a} ${n}`}function as(t){const e=new Date(t),a=e.getUTCFullYear(),o=String(e.getUTCMonth()+1).padStart(2,"0"),n=String(e.getUTCDate()).padStart(2,"0");return`${a}-${o}-${n}`}function Jc(t,e){const a=/^(\d{4})-(\d{2})-(\d{2})/.exec(t);if(!a)return t;const o=Date.UTC(Number(a[1]),Number(a[2])-1,Number(a[3]));return as(o+e*864e5)}function xa(t,e){const a=e?.http_status??null,o=String(e?.message||"").trim();return ha(a,o)||o===wt?wt:a===403?`N\xE3o foi poss\xEDvel carregar ${t}: sem permiss\xE3o (HTTP 403).`:typeof a=="number"&&a>0?`N\xE3o foi poss\xEDvel carregar ${t}: HTTP ${a}.`:o?`N\xE3o foi poss\xEDvel carregar ${t}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${t}.`}function pr(t,e){if(!Array.isArray(t)||t.length===0)return[];const a=new Map;for(const o of t){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>e)continue;const r=Math.max(0,Oe(o.actual_cost)??Oe(o.cost)??0),i=Math.max(0,Oe(o.total_tokens)??(Oe(o.input_tokens)??0)+(Oe(o.output_tokens)??0)),l=Math.max(0,Oe(o.requests)??0),d=a.get(n);d?(d.cost+=r,d.tokens+=i,d.requests+=l):a.set(n,{date:n,labelShort:Hc(n),cost:r,tokens:i,requests:l,isPartialToday:n===e})}return Array.from(a.values()).sort((o,n)=>o.date.localeCompare(n.date))}function mr(t,e,a=7){const o=t.filter(m=>!m.isPartialToday&&m.date<e).sort((m,c)=>m.date.localeCompare(c.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,a)),r=n.length,i=n.reduce((m,c)=>m+c.cost,0),l=n.reduce((m,c)=>m+c.tokens,0),d=n.reduce((m,c)=>m+c.requests,0),s=i/r,u=l/r,p=d/r;return{avgDailyCost:s,avgDailyTokens:u,avgDailyRequests:p,completeDaysUsed:r,hasHistory:s>0}}function gr(t,e,a=Date.now()){if(t===null||!Number.isFinite(t))return{days:null,avgDailyCost:e,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(e===null||!Number.isFinite(e)||e<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,t)/e,n=Math.floor(o),r=ba(e);if(n<=0)return{days:0,avgDailyCost:e,estimatedDateLabel:ur(new Date(a)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(a+n*864e5),l=ur(i),d=n===1?"dia":"dias";return{days:n,avgDailyCost:e,estimatedDateLabel:l,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${Wt(n)} ${d} \u2014 at\xE9 ${l}.`,hasHistory:!0}}const Xc=2*60*60*1e3,Qc=24*60*60*1e3;function ka(t,e,a=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<Xc)return{pct:null,label:"",tone:"neutral"};if(t===null||e===null||!Number.isFinite(t)||!Number.isFinite(e)||e<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/Qc),l=e*i;if(l<=0)return{pct:null,label:"",tone:"neutral"};const d=(t-l)/l*100,s=Math.round(d),u=`${s>0?"+":s<0?"\u2212":""}${Math.abs(s)}% contra o mesmo hor\xE1rio`;let p="neutral";return a?p=s<=0?"ok":"warn":p=s>=0?"ok":"warn",{pct:d,label:u,tone:p}}function fr(t){var e,a,o;const n=new Map,r=(c,v)=>{const y=String(v||c).trim()||c,h=y.toLowerCase();let g=n.get(h);return g||(g={id:c,name:y,costUsd:0,requests:0,tokens:0},n.set(h,g)),g};if(Array.isArray(t.snapshotGroups)&&t.snapshotGroups.length>0)for(const c of t.snapshotGroups){const v=String(c.group_name||(c.group_id?`Grupo #${c.group_id}`:"Sem grupo")).trim(),y=r(String(c.group_id??v),v);y.costUsd+=Math.max(0,Oe(c.actual_cost)??Oe(c.cost)??0),y.requests+=Math.max(0,Oe(c.requests)??0),y.tokens+=Math.max(0,Oe(c.total_tokens)??0)}else if(Array.isArray(t.apiKeys)&&t.apiKeys.length>0&&(e=t.apiKeysUsage)!=null&&e.stats)for(const c of t.apiKeys){const v=String(((a=c.group)==null?void 0:a.name)||(c.group_id?`Grupo #${c.group_id}`:c.name||`Chave #${c.id}`)),y=r(String(c.group_id??c.id),v),h=t.apiKeysUsage.stats[String(c.id)];h&&(y.costUsd+=Math.max(0,Oe(h.total_actual_cost)??0))}if(Array.isArray(t.apiKeys))for(const c of t.apiKeys)(o=c.group)!=null&&o.name&&r(String(c.group_id??c.group.id??c.group.name),c.group.name);if(Array.isArray(t.availableChannels))for(const c of t.availableChannels){const v=String(c.name||c.platform||"").trim();v&&r(String(c.id??v),v)}const i=Array.from(n.values()).sort((c,v)=>v.costUsd!==c.costUsd?v.costUsd-c.costUsd:c.name.localeCompare(v.name)),l=i.reduce((c,v)=>c+v.costUsd,0),d=i.map(c=>{const v=c.costUsd<=0&&c.requests<=0,y=l>0?c.costUsd/l*100:0;return{id:c.id,name:c.name,costUsd:c.costUsd,requests:c.requests,tokens:c.tokens,sharePct:y,unused:v,subtitle:v?"sem uso":c.requests>0?`${Wt(c.requests)} ${c.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),s=new Map;if(Array.isArray(t.snapshotModels))for(const c of t.snapshotModels){const v=String(c.model||"").trim();if(!v)continue;const y=v.toLowerCase();let h=s.get(y);h||(h={id:v,name:v,costUsd:0,requests:0,tokens:0},s.set(y,h)),h.costUsd+=Math.max(0,Oe(c.actual_cost)??Oe(c.cost)??0),h.requests+=Math.max(0,Oe(c.requests)??0),h.tokens+=Math.max(0,Oe(c.total_tokens)??0)}const u=Array.from(s.values()).sort((c,v)=>v.costUsd!==c.costUsd?v.costUsd-c.costUsd:c.name.localeCompare(v.name)),p=u.reduce((c,v)=>c+v.costUsd,0),m=u.map(c=>{const v=c.costUsd<=0&&c.requests<=0,y=p>0?c.costUsd/p*100:0;return{id:c.id,name:c.name,costUsd:c.costUsd,requests:c.requests,tokens:c.tokens,sharePct:y,unused:v,subtitle:v?"sem uso":c.requests>0?`${Wt(c.requests)} ${c.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:d,models:m,totalGroupCostUsd:l,totalModelCostUsd:p}}function Zc(t,e){const a=String(t||"").toLowerCase();return a==="critical"||a==="error"?"err":a==="warning"||a==="degraded"?"warn":a==="healthy"||a==="ok"?"ok":typeof e=="number"?e<95?"err":e<99?"warn":"ok":"ok"}function os(t){return t==="err"?"Cr\xEDtico":t==="warn"?"Inst\xE1vel":"Est\xE1vel"}function Yc(t,e,a,o){const n=t.toLowerCase();if(Array.isArray(e)&&e.length>0){for(const i of e){if(i.ignored)continue;const l=(i.details||[]).find(d=>d.platform&&d.platform.toLowerCase()===n);if(l){const d=l.status_code?`HTTP ${l.status_code}`:"",s=i.category||"erro upstream";return d?`${s} (${d})`:s}}const r=e.find(i=>!i.ignored);if(r&&a!==null&&a>0)return`${r.category} (${co(na(r.rate),1)})`}return a!==null&&a>=1?`Taxa de erro elevada (${co(a,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${Yo(o)})`:null}function ns(t){var e,a,o,n,r,i,l,d,s,u,p,m,c,v,y,h,g,w;if(!t)return[];const C=((a=(e=t.errors)==null?void 0:e.data)==null?void 0:a.items)||[],f=((n=(o=t.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],N=((i=(r=t.models)==null?void 0:r.data)==null?void 0:i.items)||[],_=new Map,b={ok:0,warn:1,err:2},x=(A,T,k,F,q,I,B,L)=>{const S=T.toLowerCase(),W=Math.max(1,F||1),O=na(q),V=na(I),X=Zc(L,O);let H=_.get(S);H||(H={id:A,name:T,platform:k,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:X},_.set(S,H)),H.weightSum+=W,O!==null&&(H.successWeighted+=O*W),V!==null&&(H.errorWeighted+=V*W),typeof B=="number"&&Number.isFinite(B)&&H.ttftValues.push(B),b[X]>b[H.worstTone]&&(H.worstTone=X)};if(f.length>0)for(const A of f){const T=A.group_name||A.platform||"Grupo";x(String(A.group_id??A.platform??T),T,A.platform||T,((l=A.metrics)==null?void 0:l.request_count)||0,(d=A.metrics)==null?void 0:d.success_rate,(s=A.metrics)==null?void 0:s.error_rate,(p=(u=A.metrics)==null?void 0:u.ttft)==null?void 0:p.p50_ms,(m=A.health)==null?void 0:m.overall)}else if(N.length>0)for(const A of N){const T=A.platform||"Gateway";x(T,T,T,((c=A.metrics)==null?void 0:c.request_count)||0,(v=A.metrics)==null?void 0:v.success_rate,(y=A.metrics)==null?void 0:y.error_rate,(g=(h=A.metrics)==null?void 0:h.ttft)==null?void 0:g.p50_ms,(w=A.health)==null?void 0:w.overall)}return Array.from(_.values()).map(A=>{const T=A.weightSum>0?A.successWeighted/A.weightSum:null,k=A.weightSum>0?A.errorWeighted/A.weightSum:null,F=A.ttftValues.length>0?A.ttftValues.reduce((I,B)=>I+B,0)/A.ttftValues.length:null,q=A.worstTone!=="ok"?Yc(A.platform,C,k,F):null;return{id:A.id,name:A.name,tone:A.worstTone,statusLabel:os(A.worstTone),availabilityPct:T,ttftP50Ms:F,errorRatePct:k,cause:q}}).sort((A,T)=>b[T.tone]!==b[A.tone]?b[T.tone]-b[A.tone]:A.name.localeCompare(T.name))}function vr(t){if(!t||typeof t!="object")return t;const e=t.host;return!e||typeof e.request!="function"?t:{...t,host:{...e,request:a=>e.request(a)}}}function gt(t,e){const a=e instanceof Error?e.message:String(e||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:t,error:{http_status:null,message:a}}}function hr(t,e){return{status:t.status,data:t.data?e(t.data):null,fetched_at:t.fetched_at,source:t.source,route:t.route,error:t.error}}function eu(t){return t.map(e=>{const a=e.availabilityPct,o=a===null?"ok":a<95?"err":a<99?"warn":"ok",n=a!==null?Math.max(0,Math.round((100-a)*10)/10):null;return{id:e.id,name:e.label,tone:o,statusLabel:os(o),availabilityPct:a,ttftP50Ms:e.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${co(n,1)}`:null}})}async function tu(t,e,a,o,n,r){var i,l,d,s;const u=Ut(t,{mcpUrl:e.mcpUrl,getToken:()=>r,storage:e.storage,now:()=>a,userAgent:"BuzzDesktop/3.0"}),[p,m,c,v,y,h,g]=await Promise.all([u.getProfile().catch(R=>gt("mcp:user_get_profile",R)),u.getDashboard().catch(R=>gt("mcp:user_get_dashboard",R)),u.fetchDailyUsageCurve({start_date:n,end_date:o,todayDateKey:o}).catch(R=>gt("mcp:user_get_usage_stats",R)),u.listGroups().catch(R=>gt("mcp:user_list_groups",R)),u.listApiKeys({page:1,page_size:100}).catch(R=>gt("mcp:user_list_api_keys",R)),u.fetchPaginatedUsageLogs({start_date:n,end_date:o,maxPages:e.usageMaxPages??5,pageSize:100}).catch(R=>gt("mcp:user_list_usage",R)),tl(t,{now:()=>a}).catch(R=>gt("local:router-telemetry",R))]),w=Oe((i=p.data)==null?void 0:i.balance),C=w!==null&&p.data?hr(p,R=>{var de;return{balanceUsd:w,username:R.username??null,email:R.email??null,activeApiKeys:Oe(((de=m.data)==null?void 0:de.active_api_keys)??R.active_api_keys)}}):p.status==="error"?{status:"error",data:null,fetched_at:p.fetched_at,source:p.source,route:p.route,error:p.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:p.fetched_at,source:p.source,route:"mcp:user_get_profile"},f=pr((l=c.data)==null?void 0:l.trend,o),N=mr(f,o,7),_=gr(((d=C.data)==null?void 0:d.balanceUsd)??null,N.avgDailyCost,a),b=c.status==="error"&&f.length===0?{status:"error",data:null,fetched_at:c.fetched_at,source:c.source,route:c.route,error:c.error}:{status:f.length===0&&c.status==="live"?"empty":c.status,data:{points:f,average7d:N,runway:_},fetched_at:c.fetched_at,source:c.source,route:c.route,error:c.error},x=f.find(R=>R.isPartialToday)??null,A=m.status==="error"&&!x?{status:"error",data:null,fetched_at:m.fetched_at,source:m.source,route:m.route,error:m.error}:(()=>{const R=m.data,de=Oe(R?.today_actual_cost)??Oe(R?.today_cost)??(x?x.cost:null),fe=Oe(R?.today_tokens)??(x?x.tokens:null),re=Oe(R?.today_requests)??(x?x.requests:null),P=Oe(R?.average_duration_ms);return{status:m.status==="error"?"stale":m.status,data:{costUsd:de,tokens:fe,requests:re,ttftMs:P,costDelta:ka(de,N.avgDailyCost,!0,a),tokensDelta:ka(fe,N.avgDailyTokens,!0,a),requestsDelta:ka(re,N.avgDailyRequests,!0,a)},fetched_at:m.fetched_at??b.fetched_at,source:m.source,route:m.route,error:m.error}})(),T={},k=[];for(const R of Array.isArray(v.data)?v.data:[])R&&typeof R.id=="number"&&R.name&&(T[R.id]=String(R.name)),R&&(R.name||R.platform)&&k.push({name:String(R.name||R.platform),description:String(R.description||""),platforms:[]});const F=Array.isArray((s=y.data)==null?void 0:s.items)?y.data.items:[],q=h.data,I=(q?.byGroup||[]).map(R=>({group_id:R.group_id??0,group_name:R.group_id&&T[R.group_id]||R.group_name,requests:R.requests,total_tokens:R.total_tokens,cost:R.cost,actual_cost:R.actual_cost})),B=q?.byModel||[],L={...fr({snapshotGroups:I,snapshotModels:B,apiKeys:F,availableChannels:k}),sampleNotice:q?.notice??null},S=L.groups.length>0||L.models.length>0,W=h.status==="error"&&!S?{status:"error",data:null,fetched_at:h.fetched_at,source:h.source,route:h.route,error:h.error}:{status:S?h.status==="error"?"stale":h.status:"empty",data:L,fetched_at:h.fetched_at??v.fetched_at,source:h.source!=="none"?h.source:v.source,route:"mcp:user_list_usage",error:h.error},O=Array.isArray(g.data)?g.data:[],V=eu(O),X={status:V.length>0?"live":"empty",data:V,fetched_at:g.fetched_at,source:V.length>0?"mcp":"none",route:"local:router-telemetry"};let H;if(h.status==="error"&&!q)H={status:"error",data:null,fetched_at:h.fetched_at,source:h.source,route:h.route,error:h.error};else{const R=q?.byAgent??Ya([]),de=R.totals.attributed_requests>0;H={status:de?h.status==="stale"?"stale":"live":"empty",data:{report:R,hasAttributedAgents:de,sampleNotice:q?.notice??null},fetched_at:h.fetched_at,source:h.source,route:"mcp:user_list_usage",error:h.error}}const ee={generatedAt:new Date(a).toISOString(),todayDateKey:o,balance:C,trend:b,today:A,money:W,health:X,agents:H};return cr(e.storage,ee),ee}async function rs(t,e){var a,o,n,r,i,l,d,s,u,p,m,c,v,y;const h=e.nowMs??Date.now(),g=as(h),w=Jc(g,-29),C=String(e.token||"").trim();if(!e.client&&$t(C,e.preferMcp))return tu(t,e,h,g,w,C);const f=e.client??va(t,{getToken:()=>C,baseUrl:e.baseUrl,storage:e.storage,now:()=>new Date(h),userAgent:"BuzzDesktop/3.0"}),N=vr(t),_=e.channelMonitorFetcher??ir,[b,x,A,T,k,F,q,I]=await Promise.all([f.getUserProfile().catch($=>gt("/user/profile",$)),f.getWalletBalance().catch($=>gt("/wallet/balance",$)),f.getDashboardStats().catch($=>gt("/usage/dashboard/stats",$)),f.getDashboardSnapshotV2({start_date:w,end_date:g,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch($=>gt("/usage/dashboard/snapshot-v2",$)),f.listApiKeys({page:1,page_size:100}).catch($=>gt("/keys",$)),f.listAvailableChannels().catch($=>gt("/groups/available",$)),f.listUsage({start_date:w,end_date:g,page:1,page_size:200}).catch($=>gt("/usage",$)),_(N,C,{range:"24h"},"platform_group_model").catch($=>({__error:$}))]);let B=null;(T.status==="error"||!T.data||!Array.isArray(T.data.trend))&&(B=await f.getDashboardTrend({start_date:w,end_date:g,granularity:"day"}).catch(()=>null));const L=Array.isArray((a=k.data)==null?void 0:a.items)?k.data.items:[];let S=null;if((!((o=T.data)!=null&&o.groups)||T.data.groups.length===0)&&L.length>0){const $=L.map(j=>j.id).filter(j=>typeof j=="number"&&j>0).slice(0,100);if($.length>0){const j=await f.getApiKeysUsage($).catch(()=>null);j!=null&&j.data&&(S=j.data)}}let W;const O=Oe((n=b.data)==null?void 0:n.balance),V=Oe((r=x.data)==null?void 0:r.balance_usd);O!==null&&b.data?W=hr(b,$=>({balanceUsd:O,username:$.username??null,email:$.email??null,activeApiKeys:Oe($.active_api_keys)})):V!==null&&x.data?W=hr(x,()=>{var $,j,ne;return{balanceUsd:V,username:(($=b.data)==null?void 0:$.username)??null,email:((j=b.data)==null?void 0:j.email)??null,activeApiKeys:Oe((ne=b.data)==null?void 0:ne.active_api_keys)}}):b.status==="error"?W={status:"error",data:null,fetched_at:b.fetched_at,source:b.source,route:b.route,error:b.error}:x.status==="error"?W={status:"error",data:null,fetched_at:x.fetched_at,source:x.source,route:x.route,error:x.error}:W={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:b.fetched_at??x.fetched_at,source:b.source,route:"/user/profile"};const X=(i=T.data)!=null&&i.trend&&T.data.trend.length>0?T.data.trend:((l=B?.data)==null?void 0:l.trend)??null,H=(d=T.data)!=null&&d.trend&&T.data.trend.length>0?T:B??T;Array.isArray(X)&&X.length>0&&Rn(e.storage,X,{},H.fetched_at||new Date(h).toISOString(),H.route);const ee=pr(X,g),R=mr(ee,g,7),de=gr(((s=W.data)==null?void 0:s.balanceUsd)??null,R.avgDailyCost,h),fe=H.status==="error"&&ee.length===0?{status:"error",data:null,fetched_at:H.fetched_at,source:H.source,route:H.route,error:H.error}:{status:ee.length===0&&H.status==="live"?"empty":H.status,data:{points:ee,average7d:R,runway:de},fetched_at:H.fetched_at,source:H.source,route:H.route,error:H.error},re=ee.find($=>$.isPartialToday)??null,P=A.status==="error"&&!re?{status:"error",data:null,fetched_at:A.fetched_at,source:A.source,route:A.route,error:A.error}:(()=>{var $,j,ne,Te;const Ae=A.data,Ve=Oe(Ae?.today_actual_cost)??Oe(Ae?.today_cost)??(re?re.cost:null),Be=Oe(Ae?.today_tokens)??(re?re.tokens:null),qe=Oe(Ae?.today_requests)??(re?re.requests:null),He=(I&&!I.__error?Oe((Te=(ne=(j=($=I.snapshot)==null?void 0:$.data)==null?void 0:j.metrics)==null?void 0:ne.ttft)==null?void 0:Te.p50_ms):null)??Oe(Ae?.average_duration_ms);return{status:A.status==="error"?"stale":A.status,data:{costUsd:Ve,tokens:Be,requests:qe,ttftMs:He,costDelta:ka(Ve,R.avgDailyCost,!0,h),tokensDelta:ka(Be,R.avgDailyTokens,!0,h),requestsDelta:ka(qe,R.avgDailyRequests,!0,h)},fetched_at:A.fetched_at??fe.fetched_at,source:A.source,route:A.route,error:A.error}})(),Y=fr({snapshotGroups:(u=T.data)==null?void 0:u.groups,snapshotModels:(p=T.data)==null?void 0:p.models,apiKeys:L,apiKeysUsage:S,availableChannels:F.data??void 0}),J=Y.groups.length>0||Y.models.length>0,U=T.status==="error"&&!J?{status:"error",data:null,fetched_at:T.fetched_at,source:T.source,route:T.route,error:T.error}:{status:J?T.status:"empty",data:Y,fetched_at:T.fetched_at??k.fetched_at,source:T.source,route:T.route,error:T.error};let ie;if(I&&I.__error)ie=gt("/channel-monitor-v2/matrix",I.__error);else{const $=I,j=ns($),ne=((m=$.matrix)==null?void 0:m.status)!=="empty"?$.matrix:$.models,Te=((c=$.matrix)==null?void 0:c.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";j.length===0&&ne?.status==="error"?ie={status:"error",data:null,fetched_at:ne.fetched_at,source:"none",route:Te,error:{http_status:ne.http_status??null,message:ne.error||"Falha ao carregar sa\xFAde dos grupos"}}:ie={status:j.length===0?"empty":ne?.status==="stale"?"stale":"live",data:j,fetched_at:ne?.fetched_at??((v=$.snapshot)==null?void 0:v.fetched_at)??null,source:ne?.status==="stale"?"cache":"channel-monitor-v2",route:Te,error:ne!=null&&ne.error?{http_status:ne.http_status??null,message:ne.error}:void 0}}let Z;if(q.status==="error"&&!q.data)Z={status:"error",data:null,fetched_at:q.fetched_at,source:q.source,route:q.route,error:q.error};else{const $=Array.isArray((y=q.data)==null?void 0:y.items)?q.data.items:[],j=Ya($),ne=j.totals.attributed_requests>0;Z={status:ne?q.status==="stale"?"stale":"live":"empty",data:{report:j,hasAttributedAgents:ne},fetched_at:q.fetched_at,source:q.source,route:q.route,error:q.error}}const ve={generatedAt:new Date(h).toISOString(),todayDateKey:g,balance:W,trend:fe,today:P,money:U,health:ie,agents:Z};return cr(e.storage,ve),ve}const jt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),is=`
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
`;function au(t,e,a,o){const n=t.createElement,r=Ja(a),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):To(a,o)}function ls(t,e){return e==="tokens"?t.tokens:e==="requests"?t.requests:t.cost}function ss(t,e){return e==="tokens"?Zo(t):e==="requests"?Wt(t):ba(t)}function ou(t,e){var a;const o=(a=t?.trend.data)==null?void 0:a.average7d;return o?e==="tokens"?o.avgDailyTokens:e==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function ds(t){const e=t.react,a=e.createElement,o=Io(t);function n(l){var d,s;const u=((d=l.block)==null?void 0:d.status)??"empty",p=u==="live"?"ok":u==="stale"?"warn":u==="error"?"err":"neutral",m=u==="live"?"Ao vivo":u==="stale"?"Em cache":u==="error"?"Erro":"Sem leitura";return a("span",{className:"ov-meta-line","data-block-status":u,title:l.sourceLabel},a("span",{className:"ov-meta-status"},a("span",{className:"ov-dot","data-tone":p,"aria-hidden":"true"}),a("span",null,m)),((s=l.block)==null?void 0:s.fetched_at)&&a("span",{className:"ov-num"},au(e,o,l.block.fetched_at,l.nowMs)))}const r=er(e);function i(l){const d=e.useMemo(()=>l.points.length<=l.range?l.points:l.points.slice(-l.range),[l.points,l.range]).map(u=>({id:u.date,label:u.labelShort,value:ls(u,l.metric),isPartialToday:u.isPartialToday,tooltipTitle:u.isPartialToday?`${u.labelShort} (hoje, parcial)`:u.labelShort,tooltipValue:ss(ls(u,l.metric),l.metric),tooltipSub:`${Zo(u.tokens)} tokens, ${Wt(u.requests)} requisi\xE7\xF5es`})),s=l.avgValue!==null&&Number.isFinite(l.avgValue)&&l.avgValue>0?`m\xE9dia 7d ${ss(l.avgValue,l.metric)}`:void 0;return a(r,{points:d,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:l.avgValue,avgLabel:s,ariaLabel:`Curva de ${l.metric} dos \xFAltimos ${l.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(l){var d,s,u,p,m,c;const[v,y]=e.useState(()=>l.initialSnapshot??null),[h,g]=e.useState(()=>l.initialLoading??(!l.initialSnapshot&&!!(l.token||l.loadToken))),[w,C]=e.useState("cost"),[f,N]=e.useState(30),[_,b]=e.useState("group"),x=l.nowMs??Date.now(),A=e.useCallback(async()=>{if(!(l.initialSnapshot&&!l.token&&!l.loadToken)){g(!0);try{let U=String(l.token||"").trim();!U&&typeof l.loadToken=="function"&&(U=String(await l.loadToken()||"").trim());const ie=await rs(t,{token:U,nowMs:l.nowMs});y(ie),typeof l.onRefresh=="function"&&l.onRefresh()}finally{g(!1)}}},[l.token,l.loadToken,l.initialSnapshot,l.nowMs]);e.useEffect(()=>{if(l.initialSnapshot){y(l.initialSnapshot),g(!!l.initialLoading);return}!l.token&&!l.loadToken||A()},[l.initialSnapshot,l.initialLoading,l.token,A]);const T=h&&!v,k=v?.balance??null,F=v?.trend??null,q=ou(v,w),I=((d=F?.data)==null?void 0:d.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",B=a("section",{className:"ov-card","data-overview-block":"autonomy"},T?a(e.Fragment,null,a("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),a("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),a("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),a("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):a(e.Fragment,null,a("div",{className:"ov-hero-top"},a("div",{className:"ov-hero-balance-wrap"},a("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),k?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"balance"},xa("o saldo",k.error)):a("div",{className:"ov-hero-balance","data-overview-balance":"true"},ba(((s=k?.data)==null?void 0:s.balanceUsd)??null)),a("p",{className:"ov-hero-sentence","data-overview-runway":"true"},I)),a("div",{className:"ov-controls-row"},a("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(U=>a("button",{key:U.id,type:"button",className:"ov-seg-btn","data-metric":U.id,"data-active":w===U.id?"true":"false",onClick:()=>C(U.id)},U.label))),a("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(U=>a("button",{key:U.id,type:"button",className:"ov-seg-btn","data-range":String(U.id),"data-active":f===U.id?"true":"false",onClick:()=>N(U.id)},U.label))),a("button",{type:"button",className:"ov-refresh-btn",disabled:h,onClick:()=>void A()},h?"Atualizando...":"Atualizar"))),F?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"trend"},xa("a curva de gasto",F.error)):a(i,{points:((u=F?.data)==null?void 0:u.points)||[],metric:w,range:f,avgValue:q}),a("div",{className:"ov-hero-foot"},a(n,{block:F??k,sourceLabel:"NexusMind API",nowMs:x}),(k?.status==="stale"||F?.status==="stale")&&a("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),L=v?.today??null,S=L?.data??null,W=a("section",{className:"ov-today-wrap","data-overview-block":"today"},a("div",{className:"ov-today-head"},a("h2",{className:"ov-section-title"},"Hoje"),a(n,{block:L,sourceLabel:"dashboard/stats",nowMs:x})),T?a("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(U=>a("span",{key:U,className:"ov-skel",style:{height:"54px"}}))):L?.status==="error"?a("div",{style:{padding:"14px 18px"}},a("div",{className:"ov-block-error","data-block-error":"today"},xa("os dados de hoje",L.error))):a("div",{className:"ov-today"},a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),a("span",{className:"ov-today-val"},ba(S?.costUsd??null)),S!=null&&S.costDelta.label?a("span",{className:"ov-today-delta","data-tone":S.costDelta.tone},S.costDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Tokens"),a("span",{className:"ov-today-val"},Zo(S?.tokens??null)),S!=null&&S.tokensDelta.label?a("span",{className:"ov-today-delta","data-tone":S.tokensDelta.tone},S.tokensDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),a("span",{className:"ov-today-val"},Wt(S?.requests??null)),S!=null&&S.requestsDelta.label?a("span",{className:"ov-today-delta","data-tone":S.requestsDelta.tone},S.requestsDelta.label):null),a("div",{className:"ov-today-cell"},a("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),a("span",{className:"ov-today-val"},Yo(S?.ttftMs??null)),a("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),O=v?.money??null,V=_==="group"?((p=O?.data)==null?void 0:p.groups)||[]:((m=O?.data)==null?void 0:m.models)||[],X=V.reduce((U,ie)=>Math.max(U,ie.costUsd),0),H=a("section",{className:"ov-card","data-overview-block":"money"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),a("span",{className:"ov-hint"},(c=O?.data)!=null&&c.sampleNotice?`\xDAltimos 30 dias (${O.data.sampleNotice})`:"\xDAltimos 30 dias")),a("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(U=>a("button",{key:U.id,type:"button",className:"ov-seg-btn","data-money-mode":U.id,"data-active":_===U.id?"true":"false",onClick:()=>b(U.id)},U.label)))),T?a("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(U=>a("span",{key:U,className:"ov-skel",style:{height:"28px"}}))):O?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"money"},xa("a distribui\xE7\xE3o de gasto",O.error)):V.length===0?a("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):a("div",{className:"ov-bars"},V.slice(0,8).map(U=>{const ie=X>0&&U.costUsd>0?Math.max(3,Math.min(100,U.costUsd/X*100)):0;return a("div",{key:U.id,className:"ov-bar-row","data-money-item":U.name},a("div",{className:"ov-bar-head"},a("span",{className:"ov-bar-name","data-unused":U.unused?"true":"false"},U.name),a("span",{className:"ov-bar-right"},!U.unused&&a("span",{className:"ov-bar-cost"},ba(U.costUsd)),a("span",{className:"ov-bar-sub"},U.subtitle))),a("div",{className:"ov-bar-track"},a("div",{className:"ov-bar-fill",style:{width:`${ie.toFixed(1)}%`}})))}))),ee=v?.health??null,R=ee?.data||[],de=a("section",{className:"ov-card","data-overview-block":"health"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),a("span",{className:"ov-hint"},"\xDAltimas 24 horas")),a(n,{block:ee,sourceLabel:"channel-monitor-v2",nowMs:x})),T?a("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(U=>a("span",{key:U,className:"ov-skel",style:{height:"30px"}}))):ee?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"health"},xa("a sa\xFAde dos grupos",ee.error)):R.length===0?a("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):a("div",{className:"ov-health-list"},R.map(U=>a("div",{key:U.id,className:"ov-health-row","data-health-group":U.name},a("div",{className:"ov-health-main"},a("span",{className:"ov-health-name-wrap"},a("span",{className:"ov-dot","data-tone":U.tone,"aria-hidden":"true"}),a("span",{className:"ov-health-name"},U.name)),a("span",{className:"ov-health-metrics"},a("span",null,co(U.availabilityPct,1)),a("span",{style:{color:"var(--ov-fg-ter)"}},Yo(U.ttftP50Ms)))),U.cause&&a("div",{className:"ov-health-cause","data-tone":U.tone},U.cause))))),fe=v?.agents??null,re=fe?.data??null,P=(re?.report.agents||[]).filter(U=>U.agent!==ea),Y=P.reduce((U,ie)=>Math.max(U,ie.actual_cost),0),J=a("section",{className:"ov-card","data-overview-block":"agents"},a("div",{className:"ov-section-head"},a("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},a("h2",{className:"ov-section-title"},"Gasto por agente"),a("span",{className:"ov-hint"},re!=null&&re.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${re.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),a(n,{block:fe,sourceLabel:"usage",nowMs:x})),T?a("span",{className:"ov-skel",style:{height:"72px"}}):fe?.status==="error"?a("div",{className:"ov-block-error","data-block-error":"agents"},xa("o gasto por agente",fe.error)):!(re!=null&&re.hasAttributedAgents)||P.length===0?a("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},a("p",null,a("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),a("div",{className:"ov-empty-agents-cta"},a("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),a("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):a("div",{className:"ov-bars"},P.map(U=>{const ie=Y>0&&U.actual_cost>0?Math.max(3,Math.min(100,U.actual_cost/Y*100)):0;return a("div",{key:U.agent,className:"ov-bar-row","data-agent-row":U.agent},a("div",{className:"ov-bar-head"},a("span",{className:"ov-bar-name"},U.agent),a("span",{className:"ov-bar-right"},a("span",{className:"ov-bar-cost"},ba(U.actual_cost)),a("span",{className:"ov-bar-sub"},`${Wt(U.requests)} ${U.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),a("div",{className:"ov-bar-track"},a("div",{className:"ov-bar-fill",style:{width:`${ie.toFixed(1)}%`}})))})));return a("div",{className:"ov-root","data-overview-tab":"true"},a("style",{"data-overview-tab-css":"true"},is),B,W,a("div",{className:"ov-grid2"},H,de),J)}}const cs="nexusmind.models.filters.v1",us=5*60*1e3,en=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:tr}),nu=new Set(["active","disabled","all"]),ru=new Set(["all","auto","vip","blocked"]),iu=new Set(["all","approved","rejected","unmeasured"]),lu=new Set(["all","free","up_to_1","up_to_5","above_5"]),su=new Set(["most_used_30d","name","cost","latency","score"]),du=new Set([25,50,100]);function ps(t,e={...en,providers:[]}){const a=Array.isArray(t.providers)?Array.from(new Set(t.providers.map(u=>String(u||"").trim().toLowerCase()).filter(u=>!!u&&u in Ot))):[...e.providers],o=nu.has(t.state)?t.state:e.state,n=ru.has(t.designation)?t.designation:e.designation,r=iu.has(t.quality)?t.quality:e.quality,i=lu.has(t.cost)?t.cost:e.cost,l=su.has(t.sort)?t.sort:e.sort,d=Number(t.pageSize),s=du.has(d)?d:e.pageSize;return{search:typeof t.search=="string"?t.search:e.search,providers:a,group:typeof t.group=="string"&&t.group.trim()?t.group.trim():e.group,state:o,designation:n,quality:r,cost:i,sort:l,pageSize:s}}function ms(t){return t.search.trim()!==""||t.providers.length>0||t.group!=="all"||t.state!=="active"||t.designation!=="all"||t.quality!=="all"||t.cost!=="all"||t.sort!=="most_used_30d"}function yr(t){let e=0;return t.group!=="all"&&(e+=1),t.state!=="active"&&(e+=1),t.designation!=="all"&&(e+=1),t.quality!=="all"&&(e+=1),t.cost!=="all"&&(e+=1),e}const tn=new Map;function gs(t){const e=t.trim();return e?`${e.slice(0,12)}:${e.length}`:""}function br(t,e=Date.now()){const a=gs(t);if(!a)return null;const o=tn.get(a);return o?e-o.fetchedAt>us?(tn.delete(a),null):o:null}function fs(t,e,a=Date.now()){const o=gs(t);o&&tn.set(o,{...e,fetchedAt:a})}function cu(){tn.clear()}const xr=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados",destructive:!0,confirmTitle:"Desativar modelos filtrados?",confirmDescription:"Os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo e removidos na pr\xF3xima sincroniza\xE7\xE3o."},{id:"disable_free",label:"Desativar modelos :free",destructive:!0,confirmTitle:"Desativar modelos :free?",confirmDescription:"Todos os modelos gratuitos (:free) do cat\xE1logo ser\xE3o desativados para evitar limites de taxa."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Desativar com erro",destructive:!0,confirmTitle:"Desativar modelos com falha no teste?",confirmDescription:"Modelos que falharam nos testes recentes ser\xE3o desativados do cat\xE1logo local."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),vs=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function hs(t){const e=Number.isFinite(t)?Math.max(0,Math.floor(t)):0;return e===0?"Ainda n\xE3o usado":e===1?"Usado por 1 agente":`Usado por ${e} agentes`}function ys(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":xl(t)}function bs(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"\u2014":t<1e3?`${Math.round(t)} ms`:`${(t/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function xs(t,e){const a=Math.max(0,Math.floor(t));return e?{text:a===1?"1 modelo desativado exibido ao final da lista.":`${a} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:a===1?"1 modelo desativado est\xE1 oculto.":`${a} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function an(t){var e,a;const o={};try{const n=((a=(e=t?.agents)==null?void 0:e.snapshot)==null?void 0:a.call(e))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const l of i){const d=String(l?.key||"");if(!d||r.has(d))continue;r.add(d);const s=l!=null&&l.config&&typeof l.config=="object"?l.config:{},u=String(s?.model||"").trim();u&&(o[u]=(o[u]??0)+1)}}catch{}return o}function ks(t,e){var a;const o=String(t?.id||"").trim().toLowerCase();if(o.includes(":free")||o.endsWith("-free")||o.endsWith("/free"))return 0;const n=[t.costPerMillion,t.price_per_m,(a=t.pricing)==null?void 0:a.per_million];for(const r of n){const i=typeof r=="string"?Number(r):r;if(typeof i=="number"&&Number.isFinite(i)&&i>=0)return i}if(t.pricing&&(t.pricing.prompt!==void 0||t.pricing.completion!==void 0)){const r=Number(t.pricing.prompt??0),i=Number(t.pricing.completion??0);if(Number.isFinite(r)&&Number.isFinite(i)&&r>=0&&i>=0){if(r===0&&i===0)return 0;const l=i>0?r*.7+i*.3:r;return l<.01?l*1e6:l}}if(e&&typeof e=="object"){const r=Number(e.costPerMillion??e.cost_per_m);if(Number.isFinite(r)&&r>=0)return r;const i=Number(e.actual_cost??e.cost),l=Number(e.total_tokens??e.tokens);if(Number.isFinite(i)&&Number.isFinite(l)&&l>0&&i>=0)return i/l*1e6}return null}function ws(t){return t===null||!Number.isFinite(t)?"unknown":t<=0?"free":t<=1?"up_to_1":t<=5?"up_to_5":"above_5"}function _s(t,e){const a=typeof t?.score=="number"&&Number.isFinite(t.score)?t.score:typeof e?.qualityScore=="number"&&Number.isFinite(e.qualityScore)?e.qualityScore:null;return t?.status==="approved"||e?.toolCallOk===!0?{bucket:"approved",score:a}:t?.status==="rejected"||e?.toolCallOk===!1||e&&e.online===!1?{bucket:"rejected",score:a}:{bucket:"unmeasured",score:a}}function Ss(t){var e,a,o,n,r,i,l,d,s;if(t.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((e=t.testRes)==null?void 0:e.status)==="testing"||((a=t.qualRes)==null?void 0:a.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=t.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:t.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=t.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:t.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const u=String(((r=t.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),p=typeof((i=t.monitor)==null?void 0:i.errorRate)=="number"?t.monitor.errorRate:0,m=(l=t.quarantine)!=null&&l.expiresAt?Date.parse(t.quarantine.expiresAt):NaN,c=!!(t.quarantine&&(!Number.isFinite(m)||m>Date.now())),v=!!(t.qualityBench&&(!t.qualityBench.online||t.qualityBench.toolCallOk===!1));return c||u==="degraded"||u==="warning"||u==="critical"||p>=.05||v?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:c?((d=t.quarantine)==null?void 0:d.reason)||"Modelo em quarentena tempor\xE1ria":p>=.05?`Taxa de erro de ${Math.round(p*100)}% nas \xFAltimas 24 h`:v?((s=t.qualityBench)==null?void 0:s.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function on(t,e){const a=e[t],o=String(a?.groupName||a?.platformLabel||t.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||a?.platformLabel||o||"Geral"}function Cs(t,e,a){switch(a){case"name":return t.id.localeCompare(e.id);case"cost":{const o=t.costPerMillionUsd===null?Number.POSITIVE_INFINITY:t.costPerMillionUsd,n=e.costPerMillionUsd===null?Number.POSITIVE_INFINITY:e.costPerMillionUsd;return o!==n?o-n:t.id.localeCompare(e.id)}case"latency":{const o=t.latencyP50Ms===null?Number.POSITIVE_INFINITY:t.latencyP50Ms,n=e.latencyP50Ms===null?Number.POSITIVE_INFINITY:e.latencyP50Ms;return o!==n?o-n:t.id.localeCompare(e.id)}case"score":{const o=t.qualityScore===null?Number.NEGATIVE_INFINITY:t.qualityScore,n=e.qualityScore===null?Number.NEGATIVE_INFINITY:e.qualityScore;return n!==o?n-o:t.id.localeCompare(e.id)}case"most_used_30d":default:{const o=t.spend30dUsd??0,n=e.spend30dUsd??0;return n!==o?n-o:e.agentCount!==t.agentCount?e.agentCount-t.agentCount:t.id.localeCompare(e.id)}}}function Ms(t){const e=new Set(t.disabledModels||[]),a=t.spendByModel||{},o=t.monitorByModel||{},n=t.agentCountsByModel||{},r=t.usageByModelCache||{},i=t.modelTests||{},l=t.modelQualifications||{},d=t.qualityBench||{},s=t.quarantines||{},u=String(t.searchQuery||"").trim().toLowerCase(),p=Array.isArray(t.selectedProviders)?t.selectedProviders:[],m=new Set(p),c=t.stateFilter??(t.showDisabled?"all":"active"),v=t.designationFilter??"all",y=t.qualityFilter??"all",h=t.costFilter??"all",g=t.sortBy??"most_used_30d",w=[],C={};for(const L of t.models||[]){const S=String(L?.id||"").trim();if(!S)continue;const W=t.getModelGroups(L,t.activeGroupsMap),O=e.has(S),V=(t.selectedGroup!=="all"&&W.includes(t.selectedGroup)?t.selectedGroup:null)||(L.primaryGroup&&t.activeGroupsMap[L.primaryGroup]?L.primaryGroup:null)||W[0]||"nexusmind_openai",X=on(V,t.activeGroupsMap),H=t.activeGroupsMap[V],ee=ga({model:S,platform:H?.platformKey,groupId:V,groupLabel:X});C[ee]=(C[ee]??0)+1;const R=Number(n[S]??0),de=r[S],fe=typeof a[S]=="number"?a[S]:typeof de?.actual_cost=="number"?de.actual_cost:typeof de?.cost=="number"?de.cost:null,re=typeof fe=="number"&&Number.isFinite(fe)&&fe>0?fe:null,P=ks(L,de),Y=ws(P),J=i[S],U=l[S],ie=o[S],Z=d[S],ve=typeof ie?.p50Ms=="number"&&ie.p50Ms>0?ie.p50Ms:typeof J?.latency=="number"&&J.latency>0?J.latency:typeof Z?.latencyMs=="number"&&Z.latencyMs>0?Z.latencyMs:typeof de?.avgLatencyMs=="number"&&de.avgLatencyMs>0?de.avgLatencyMs:null,$=_s(U,Z),j=Ss({isDisabled:O,testRes:J,qualRes:U,monitor:ie,qualityBench:Z,quarantine:s[S]}),ne=t.vipPolicy?ua(S,V,t.vipPolicy,t.disabledModels):O?"blocked":"auto";w.push({id:S,item:L,brand:ee,isDisabled:O,groupId:V,groups:W,groupLabel:X,agentCount:R,usageSubtext:hs(R),spend30dUsd:re,costPerMillionUsd:P,costBucket:Y,latencyP50Ms:ve,qualityBucket:$.bucket,qualityScore:$.score,status:j,accessMode:ne,testRes:J,qualRes:U})}const f=L=>!u||L.id.toLowerCase().includes(u)||L.groupLabel.toLowerCase().includes(u)||(Ot[L.brand]||"").toLowerCase().includes(u),N=L=>m.size===0||m.has(L.brand),_=L=>t.selectedGroup==="all"||L.groups.includes(t.selectedGroup),b=L=>c==="all"||(c==="active"?!L.isDisabled:L.isDisabled),x=L=>v==="all"||L.accessMode===v,A=L=>y==="all"||L.qualityBucket===y,T=L=>h==="all"||L.costBucket===h,k={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const L of t.activeGroups)k.groups[L.id]=0;const F=[],q=[];for(const L of w){const S=f(L),W=N(L),O=_(L),V=b(L),X=x(L),H=A(L),ee=T(L);if(S&&O&&V&&X&&H&&ee&&(k.providers[L.brand]=(k.providers[L.brand]??0)+1),S&&W&&V&&X&&H&&ee){k.groups.all+=1;for(const R of L.groups)k.groups[R]=(k.groups[R]??0)+1}S&&W&&O&&X&&H&&ee&&(k.state.all+=1,L.isDisabled?k.state.disabled+=1:k.state.active+=1),S&&W&&O&&V&&H&&ee&&(k.designation.all+=1,k.designation[L.accessMode]+=1),S&&W&&O&&V&&X&&ee&&(k.quality.all+=1,k.quality[L.qualityBucket]+=1),S&&W&&O&&V&&X&&H&&(k.cost.all+=1,L.costBucket!=="unknown"&&(k.cost[L.costBucket]+=1)),S&&W&&O&&X&&H&&ee&&(L.isDisabled?q.push(L):F.push(L))}F.sort((L,S)=>Cs(L,S,g)),q.sort((L,S)=>g==="most_used_30d"?L.id.localeCompare(S.id):Cs(L,S,g));let I;c==="disabled"?I=[...q]:c==="all"?I=[...F,...q]:I=[...F];const B=Object.keys(C).sort((L,S)=>{const W=k.providers[L]??0,O=k.providers[S]??0;if(O!==W)return O-W;const V=C[L]??0,X=C[S]??0;return X!==V?X-V:(Ot[L]||L).localeCompare(Ot[S]||S)});return{visibleRows:I,activeRows:F,disabledRows:q,activeCount:F.length,disabledCount:q.length,totalInScope:F.length+q.length,totalCatalogCount:w.length,groupCounts:k.groups,facetCounts:k,availableProviders:B}}function uu(t=new Date){const e=new Date(t.getTime()),a=new Date(t.getTime());a.setDate(a.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(a),end_date:o(e)}}const Ns=`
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
`+El+zo;function pu(t,e){if(t.confirmAction!==e.confirmAction||t.hostUI!==e.hostUI||t.hostIcons!==e.hostIcons)return!1;const a=t.row,o=e.row;return a.id===o.id&&a.brand===o.brand&&a.isDisabled===o.isDisabled&&a.groupLabel===o.groupLabel&&a.agentCount===o.agentCount&&a.spend30dUsd===o.spend30dUsd&&a.latencyP50Ms===o.latencyP50Ms&&a.status.state===o.status.state&&a.status.label===o.status.label&&a.status.tone===o.status.tone&&a.status.detail===o.status.detail&&a.accessMode===o.accessMode&&a.testRes===o.testRes&&a.qualRes===o.qualRes}function As(t){const e=t.react,a=e.createElement;function o(i){var l,d,s,u,p,m,c,v,y,h;const{row:g,confirmAction:w,hostIcons:C,hostUI:f}=i,N=ys(g.spend30dUsd),_=bs(g.latencyP50Ms),b=g.status.tone==="ok"?"ok":g.status.tone==="warn"?"warn":g.status.tone==="danger"?"danger":void 0;return a("div",{key:g.id,className:`nm-models-row nm-num${g.isDisabled?" is-disabled":""}`,"data-model-row":g.id,"data-model-disabled":g.isDisabled?"true":"false","data-model-state":g.status.state,"data-model-brand":g.brand},a("div",{className:"nm-models-name-wrap"},Ye(e,{brand:g.brand,model:g.id,platform:g.groupLabel,hostIcons:C,size:18}),a("div",{className:"nm-models-name-col"},a("div",{className:"nm-models-name-line"},a("span",{className:"nm-models-name",title:g.id},g.id),g.accessMode==="vip"&&!g.isDisabled&&a("span",{className:"nm-pill","data-tone":"warn"},"VIP")),a("span",{className:"nm-models-sub"},g.usageSubtext))),a("span",{className:"nm-models-col-group nm-models-cell-muted",title:g.groupLabel},g.groupLabel),a("span",{className:"nm-models-col-spend"},N),a("span",{className:"nm-models-col-latency nm-models-cell-muted"},_),a("span",{className:"nm-models-col-status nm-models-status",title:g.status.detail||g.status.label},a("i",{className:"nm-led","data-tone":b,"aria-hidden":"true"}),a("span",null,g.status.label)),a("div",{className:"nm-models-row-actions"},w?a("div",{className:"nm-models-row-confirm","data-row-confirm":g.id},a("span",null,w==="block"?"Bloquear?":"Desativar?"),a("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),a("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":w,onClick:()=>i.onAcceptConfirm(g.id,w)},"Confirmar")):a(e.Fragment,null,dt(e,{kind:"test","aria-label":((l=g.testRes)==null?void 0:l.status)==="testing"?"Testando modelo":"Testar modelo",title:((d=g.testRes)==null?void 0:d.status)==="ok"&&typeof g.testRes.latency=="number"?`Testado (${g.testRes.latency} ms)`:((s=g.testRes)==null?void 0:s.status)==="error"?g.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((u=g.testRes)==null?void 0:u.status)==="ok",busy:((p=g.testRes)==null?void 0:p.status)==="testing",hostUI:f,dataAttrs:{"data-row-action":"test","data-model-id":g.id},onClick:()=>i.onTest(g.id)}),dt(e,{kind:"qualify","aria-label":((m=g.qualRes)==null?void 0:m.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((c=g.qualRes)==null?void 0:c.status)==="approved"?`Qualificado (${g.qualRes.score??100} pts)`:((v=g.qualRes)==null?void 0:v.status)==="rejected"?g.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((y=g.qualRes)==null?void 0:y.status)==="approved",busy:((h=g.qualRes)==null?void 0:h.status)==="testing",hostUI:f,dataAttrs:{"data-row-action":"qualify","data-model-id":g.id},onClick:()=>i.onQualify(g.id)}),Cn(e,`Modo de acesso de ${g.id}`,[dt(e,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:g.accessMode==="auto",hostUI:f,dataAttrs:{"data-row-mode":"auto","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"auto")}),dt(e,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:g.accessMode==="vip",hostUI:f,dataAttrs:{"data-row-mode":"vip","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"vip")}),dt(e,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:g.accessMode==="blocked",destructive:!0,hostUI:f,dataAttrs:{"data-row-mode":"blocked","data-model-id":g.id},onClick:()=>{g.accessMode!=="blocked"&&i.onRequestConfirm(g.id,"block")}})]),dt(e,{kind:"power","aria-label":g.isDisabled?"Ativar modelo":"Desativar modelo",title:g.isDisabled?"Ativar modelo":"Desativar modelo",active:!g.isDisabled,destructive:!g.isDisabled,hostUI:f,dataAttrs:{"data-row-action":"toggle","data-model-id":g.id},onClick:()=>{g.isDisabled?i.onToggleEnable(g.id):i.onRequestConfirm(g.id,"toggle")}}))),a("div",{className:"nm-models-mobile-meta"},a("span",null,g.groupLabel),a("span",null,N),a("span",null,_),a("span",{className:"nm-models-status"},a("i",{className:"nm-led","data-tone":b,"aria-hidden":"true"}),a("span",null,g.status.label))))}const n=typeof e.memo=="function",r=n?e.memo(o,pu):o;return function(i){const l=i.storageKey||cs,d=i.persistFilters!==!1,[s,u]=e.useState(()=>{const $={...en,providers:[],state:i.initialShowDisabled?"all":"active"},j=d?Fl(l,$,ps):$;return typeof i.initialShowDisabled=="boolean"&&(j.state=i.initialShowDisabled?"all":"active"),j}),[p,m]=e.useState(s.search),[c,v]=e.useState(1),[y,h]=e.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:yr(s)>0),[g,w]=e.useState(!!i.initialBulkMenuOpen),[C,f]=e.useState(null),[N,_]=e.useState(i.initialPendingConfirmAction??null),b=e.useMemo(()=>Ma(t),[]);e.useEffect(()=>{if(p===s.search)return;const $=setTimeout(()=>{u(j=>j.search===p?j:{...j,search:p}),v(1)},zl);return()=>clearTimeout($)},[p,s.search]),e.useEffect(()=>{d&&Pl(l,s)},[d,l,s]);const x=!i.initialSpendByModel&&i.token?br(i.token):null,[A,T]=e.useState(()=>i.initialSpendByModel||x?.spendByModel||{}),[k,F]=e.useState(()=>i.initialMonitorByModel||x?.monitorByModel||{}),[q,I]=e.useState(()=>x?.telemetryNote??null),[B,L]=e.useState(()=>i.initialAgentCountsByModel||an(t));e.useEffect(()=>{if(i.initialAgentCountsByModel)return;L(an(t));const $=t?.agents;if(typeof $?.subscribe=="function")try{const j=$.subscribe(()=>{L(an(t))});return()=>{typeof j=="function"&&j()}}catch{}},[i.initialAgentCountsByModel]),e.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let $=!1;return(async()=>{var j,ne,Te,Ae,Ve,Be;let qe=String(i.token||"").trim();if(!qe&&typeof i.loadToken=="function")try{qe=String(await i.loadToken()||"").trim()}catch{}if(!qe||$)return;const He=br(qe);if(He){T(He.spendByModel),F(He.monitorByModel),I(He.telemetryNote);return}const{start_date:et,end_date:ut}=uu();let Pe={},ct={},z=null;if($t(qe)){const ge=Ut(t,{getToken:()=>qe}),[pe,he]=await Promise.all([ge.fetchPaginatedUsageLogs({start_date:et,end_date:ut,pageSize:100,maxPages:5}).catch(()=>null),Ga(t).catch(()=>null)]);if($)return;if(pe!=null&&pe.data&&Array.isArray(pe.data.byModel)){for(const te of pe.data.byModel){if(!(te!=null&&te.model))continue;const le=typeof te.actual_cost=="number"?te.actual_cost:te.cost;typeof le=="number"&&Number.isFinite(le)&&(Pe[te.model]=le)}pe.data.notice?z=`Gasto de 30 dias (${pe.data.notice})`:pe.status==="stale"&&(z="Gasto de 30 dias em cache local")}const Ie=he?.by_model;if(Ie&&typeof Ie=="object")for(const[te,le]of Object.entries(Ie)){const tt=typeof le?.p50_latency_ms=="number"?le.p50_latency_ms:null,Fe=typeof le?.total=="number"?le.total:0,K=typeof le?.ok=="number"?le.ok:Fe,E=Fe>0?Math.max(0,(Fe-K)/Fe):null;ct[te]={p50Ms:tt,health:E!==null&&E>=.05?"degraded":"healthy",errorRate:E}}}else{const ge=va(t,{getToken:()=>qe}),pe=vr(t),[he,Ie]=await Promise.all([ge.getDashboardModels({start_date:et,end_date:ut}).catch(()=>null),rr(pe,qe,{range:"24h"}).catch(()=>null)]);if($)return;if(he!=null&&he.data&&Array.isArray(he.data.models)){for(const te of he.data.models){if(!(te!=null&&te.model))continue;const le=typeof te.actual_cost=="number"?te.actual_cost:te.cost;typeof le=="number"&&Number.isFinite(le)&&(Pe[te.model]=le)}he.status==="stale"&&(z="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(Ie!=null&&Ie.data&&Array.isArray(Ie.data.items))for(const te of Ie.data.items){const le=String(te?.model||"").trim();if(!le)continue;const tt=typeof((ne=(j=te?.metrics)==null?void 0:j.ttft)==null?void 0:ne.p50_ms)=="number"?te.metrics.ttft.p50_ms:typeof((Ae=(Te=te?.metrics)==null?void 0:Te.duration)==null?void 0:Ae.p50_ms)=="number"?te.metrics.duration.p50_ms:null;ct[le]={p50Ms:tt,health:((Ve=te?.health)==null?void 0:Ve.overall)??null,errorRate:typeof((Be=te?.metrics)==null?void 0:Be.error_rate)=="number"?te.metrics.error_rate:null}}}fs(qe,{spendByModel:Pe,monitorByModel:ct,telemetryNote:z}),T(Pe),F(ct),I(z)})(),()=>{$=!0}},[i.token]);const S=e.useMemo(()=>Ms({models:i.models,disabledModels:i.disabledModels,activeGroups:i.activeGroups,activeGroupsMap:i.activeGroupsMap,getModelGroups:i.getModelGroups,selectedGroup:s.group,searchQuery:s.search,showDisabled:s.state==="all",selectedProviders:s.providers,stateFilter:s.state,designationFilter:s.designation,qualityFilter:s.quality,costFilter:s.cost,sortBy:s.sort,spendByModel:A,monitorByModel:k,agentCountsByModel:B,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy}),[i.models,i.disabledModels,i.activeGroups,i.activeGroupsMap,i.getModelGroups,s,A,k,B,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy]),W=e.useMemo(()=>Il(S.visibleRows.length,c,s.pageSize),[S.visibleRows.length,c,s.pageSize]),O=e.useMemo(()=>S.visibleRows.slice(W.startIndex,W.endIndex),[S.visibleRows,W.startIndex,W.endIndex]),V=e.useRef(i);V.current=i;const X=e.useMemo(()=>({onTest:$=>void V.current.onTestSingleModel($),onQualify:$=>void V.current.onQualifySingleModel($),onSetAccessMode:($,j)=>{f(null),V.current.onSetModelAccessMode($,j)},onRequestConfirm:($,j)=>{w(!1),f({modelId:$,action:j})},onCancelConfirm:()=>f(null),onAcceptConfirm:($,j)=>{f(null),j==="block"?V.current.onSetModelAccessMode($,"blocked"):V.current.onToggleModel($)},onToggleEnable:$=>{w(!1),V.current.onToggleModel($)}}),[]),H=($,j)=>{u(ne=>({...ne,[$]:j})),v(1)},ee=$=>{const j=$;u(ne=>{const Te=ne.providers.includes(j)?ne.providers.filter(Ae=>Ae!==j):[...ne.providers,j];return{...ne,providers:Te}}),v(1)},R=()=>{m(""),u($=>({...en,providers:[],pageSize:$.pageSize})),v(1)},de=$=>{const j=[...S.activeRows,...S.disabledRows].map(Te=>Te.id),ne=S.activeRows.map(Te=>Te.id);switch(w(!1),_(null),$){case"enable_filtered":i.onEnableFilteredBulk(j);break;case"disable_filtered":i.onDisableFilteredBulk(ne.length>0?ne:j);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(ne);break;case"qualify_visible":i.onBatchQualifyVisible(ne);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},fe=$=>{if(w(!1),$.destructive){_($.id);return}de($.id)},re=S.availableProviders.map($=>({value:$,label:Ot[$]||$,brand:$,count:S.facetCounts.providers[$]??0})),P=[{value:"all",label:"Todos",count:S.facetCounts.groups.all??0},...i.activeGroups.map($=>({value:$.id,label:on($.id,i.activeGroupsMap),brand:ga({platform:$.platformKey,groupId:$.id,groupLabel:$.groupName}),count:S.facetCounts.groups[$.id]??0,disabled:!$.enabled,title:!$.enabled&&$.disabledReason?$.disabledReason:on($.id,i.activeGroupsMap)}))],Y=[{id:"state",label:"Estado",value:s.state,defaultValue:"active",onChange:$=>H("state",$),options:[{value:"active",label:"Ativos",count:S.facetCounts.state.active},{value:"disabled",label:"Desativados",count:S.facetCounts.state.disabled},{value:"all",label:"Todos",count:S.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:s.designation,defaultValue:"all",onChange:$=>H("designation",$),options:[{value:"all",label:"Todas",count:S.facetCounts.designation.all},{value:"auto",label:"Auto",count:S.facetCounts.designation.auto},{value:"vip",label:"VIP",count:S.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:S.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:s.quality,defaultValue:"all",onChange:$=>H("quality",$),options:[{value:"all",label:"Todas",count:S.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:S.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:S.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:S.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:s.cost,defaultValue:"all",onChange:$=>H("cost",$),options:[{value:"all",label:"Todos",count:S.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:S.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:S.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:S.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:S.facetCounts.cost.above_5}]}],J=p.trim()!==""||ms(s),U=a(e.Fragment,null,i.isOfflineGroups&&a("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),a("div",{className:"nm-models-actions-anchor"},a("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":g?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{f(null),w($=>!$)}},"A\xE7\xF5es \u25BE"),g&&a("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},xr.map(($,j)=>a(e.Fragment,{key:$.id},j===3||j===6?a("div",{className:"nm-models-menu-sep"}):null,a("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":$.id,"data-destructive":$.destructive?"true":void 0,onClick:()=>fe($)},$.label)))))),ie=N&&xr.find($=>$.id===N)||null,Z=S.disabledCount>0&&s.state!=="disabled",ve=xs(S.disabledCount,s.state==="all");return a("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},a("style",{"data-models-tab-css":"true"},Ns),Ll(e,{dataFilterBarId:"models",searchValue:p,onSearchChange:$=>m($),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:re,selectedProviders:s.providers,onToggleProvider:ee,groupTabs:P,selectedGroup:s.group,onSelectGroup:$=>H("group",$),facets:Y,filtersOpen:y,onToggleFiltersOpen:()=>h($=>!$),activeFacetCount:yr(s),sortValue:s.sort,sortOptions:vs,onSortChange:$=>H("sort",$),matchedCount:S.visibleRows.length,totalCount:S.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:J,onClearFilters:R,trailingActions:U,hostIcons:b}),ie&&a("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":ie.confirmTitle||ie.label,"data-models-confirm-dialog":ie.id},a("div",{className:"nm-models-confirm-text"},a("span",{className:"nm-models-confirm-title"},ie.confirmTitle||ie.label),a("span",{className:"nm-models-confirm-desc"},ie.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),a("div",{className:"nm-models-confirm-btns"},a("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>_(null)},"Cancelar"),a("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":ie.id,onClick:()=>de(ie.id)},"Confirmar"))),a("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},a("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},a("span",null,"Modelo"),a("span",null,"Grupo"),a("span",null,"Gasto 30 d"),a("span",null,"Lat\xEAncia"),a("span",null,"Estado"),a("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&i.models.length===0?[0,1,2,3,4].map($=>a("div",{key:`skel-${$}`,className:"nm-models-skel-row"},a("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),a("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),a("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):O.length===0?a("div",{className:"nm-models-empty","data-models-empty":"true"},a("span",{className:"nm-models-empty-title"},i.models.length===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),a("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},J&&a("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:R},"Limpar filtros"),S.disabledCount>0&&s.state==="active"&&a("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>H("state","all")},"Mostrar desativados"),i.models.length===0&&i.onPullModels&&a("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var $;return void(($=i.onPullModels)==null?void 0:$.call(i))}},"Atualizar cat\xE1logo"))):O.map($=>{const j={row:$,confirmAction:C&&C.modelId===$.id?C.action:null,hostIcons:b,hostUI:i.hostUI,onTest:X.onTest,onQualify:X.onQualify,onSetAccessMode:X.onSetAccessMode,onRequestConfirm:X.onRequestConfirm,onCancelConfirm:X.onCancelConfirm,onAcceptConfirm:X.onAcceptConfirm,onToggleEnable:X.onToggleEnable};return n?a(r,{key:$.id,...j}):o(j)}),Ol(e,{pagination:W,onPageChange:$=>v($),onPageSizeChange:$=>H("pageSize",$)}),Z&&a("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},a("span",{className:"nm-num"},ve.text),a("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>H("state",s.state==="all"?"active":"all")},ve.actionLabel))),q&&a("div",{className:"nm-models-source-note"},q))}}const mu=`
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
`,La=["actual_cost","requests","total_tokens"],kr=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function wr(t,e){if(e==="all")return[...La];const a=new Set(t.length>0?t:La);if(a.has(e)){if(a.size===1)return[e];a.delete(e)}else a.add(e);return La.filter(o=>a.has(o))}function nn(t){return t<10?`0${t}`:String(t)}function zs(t){return`${t.getFullYear()}-${nn(t.getMonth()+1)}-${nn(t.getDate())}`}function Ts(){try{const t=Intl.DateTimeFormat().resolvedOptions().timeZone;if(t&&typeof t=="string")return t}catch{}return"UTC"}function Oa(t,e=new Date,a=Ts()){const o=new Date(e.getTime()),n=new Date(e.getTime());let r="day";return t==="today"?r="hour":t==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:t,start_date:zs(n),end_date:zs(o),granularity:r,timezone:a}}function _r(t){const e=ln(t.start_date),a=ln(t.end_date);if(!e||!a)return{...t};const o=Date.UTC(e.year,e.month-1,e.day),n=Date.UTC(a.year,a.month-1,a.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,l=i-(r-1)*864e5,d=s=>{const u=new Date(s);return`${u.getUTCFullYear()}-${nn(u.getUTCMonth()+1)}-${nn(u.getUTCDate())}`};return{period:t.period,start_date:d(l),end_date:d(i),granularity:t.granularity,timezone:t.timezone}}function rn(t,e,a=!0){if(typeof t!="number"||!Number.isFinite(t)||typeof e!="number"||!Number.isFinite(e)||e<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((t-e)/e*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":a?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const gu=new Intl.PluralRules("pt-BR");function Vt(t){return typeof t!="number"||!Number.isFinite(t)?"\u2014":Math.round(t).toLocaleString("pt-BR")}function Da(t,e,a){const o=typeof t=="number"&&Number.isFinite(t)?Math.abs(Math.round(t)):0;return gu.select(o)==="one"&&o===1?e:a}function uo(t,e,a){return`${Vt(t)} ${Da(t,e,a)}`}function Nt(t){if(typeof t!="number"||!Number.isFinite(t))return"\u2014";const e=Math.abs(t),a=t<0?"-":"";return e>=1e9?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e6)}M`:e>=1e3?`${a}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)}k`:Vt(t)}function _t(t){if(typeof t!="number"||!Number.isFinite(t))return"\u2014";const e=Math.abs(t),a=e>0&&e<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:a,maximumFractionDigits:a}).format(e);return t<0?`-US$ ${o}`:`US$ ${o}`}function Sr(t){return typeof t!="number"||!Number.isFinite(t)||t<0?"\u2014":t>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t/1e3)} s`:`${Math.round(t)} ms`}function Is(t){if(!t)return"\u2014";const e=Date.parse(t);if(!Number.isFinite(e))return"\u2014";try{return new Date(e).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return t.slice(0,16).replace("T"," ")}}const $s=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function ln(t){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t||"").trim());return e?{year:Number(e[1]),month:Number(e[2]),day:Number(e[3])}:null}function Cr(t,e){const a=ln(t),o=ln(e);if(!a||!o)return t&&e&&t===e?t:`${t} a ${e}`;const n=$s[a.month-1]||String(a.month),r=$s[o.month-1]||String(o.month);return a.year===o.year&&a.month===o.month&&a.day===o.day?`${a.day} de ${n}`:a.year===o.year&&a.month===o.month?`${a.day} a ${o.day} de ${r}`:a.year===o.year?`${a.day} de ${n} a ${o.day} de ${r}`:`${a.day} de ${n} de ${a.year} a ${o.day} de ${r} de ${o.year}`}function vt(t){var e,a,o,n;return!t||t.status!=="error"?null:ha((e=t.error)==null?void 0:e.http_status,(a=t.error)==null?void 0:a.message)?wt:(o=t.error)!=null&&o.http_status?`erro: ${t.error.http_status}`:`erro: ${((n=t.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function qa(t){return t?t.status==="live"||t.status==="empty"?"live":t.status==="stale"?"stale":"error":"stale"}function Fs(t){if(!Array.isArray(t)||t.length===0)return[];const e=new Map;for(const a of t){const o=typeof a?.status_code=="number"&&Number.isFinite(a.status_code)?a.status_code:0;let n=e.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},e.set(o,n)),n.count+=1;const r=(a?.category||a?.error_type||a?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,a!=null&&a.created_at&&(!n.latest_at||a.created_at>n.latest_at)&&(n.latest_at=a.created_at),!n.sample_message&&a!=null&&a.message&&a.message.trim()&&(n.sample_message=a.message.trim())}return Array.from(e.values()).sort((a,o)=>o.count-a.count||o.status_code-a.status_code)}function Ps(t,e){if(!Array.isArray(t)||t.length===0)return[];const a=e&&typeof e=="object"?e:null;return t.map(o=>{var n;const r=a?a[String(o.id)]:void 0,i=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:null,l=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:null,d=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,s=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:i,total_cost:l,quota:d,quota_used:s,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const l=o.today_cost??-1,d=n.today_cost??-1;return d!==l?d-l:o.name.localeCompare(n.name)})}function Es(t){var e,a,o;if(!t)return[];const n=(e=t.snapshot.data)==null?void 0:e.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(a=t.trendFallback)==null?void 0:a.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function Ls(t){var e;const a=(e=t?.snapshot.data)==null?void 0:e.models;return!Array.isArray(a)||a.length===0?[]:[...a].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function Os(t,e){if(!t)return"";if(e==="hour"){const o=t.match(/(\d{2}:\d{2})/);return o?o[1]:t.slice(-5)}const a=t.match(/(\d{4})-(\d{2})-(\d{2})/);return a?`${a[3]}/${a[2]}`:t}function Ds(t){return t>=500?"danger":t===429||t>=400?"warn":"info"}function fu(t){const e=t.toLowerCase();return e==="active"?"ok":e==="inactive"||e==="disabled"?"warn":e==="revoked"||e==="expired"?"danger":"neutral"}function po(t,e){var a;const o=e.state==="live"?"ok":e.state==="stale"?"warn":"danger",n=e.label||(e.state==="live"?"Ao vivo":e.state==="stale"?e.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=Ja(e.updatedAt),i=(a=e.hostUI)==null?void 0:a.RelativeTime,l=e.updatedAt&&typeof i=="function"&&r!==null?t.createElement(i,{timestamp:r}):e.updatedAt?`atualizado ${To(e.updatedAt)}`:null;return t.createElement("span",{className:"ut-meta","data-state":e.state,title:e.source},t.createElement("span",{className:"ut-meta-status"},t.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),t.createElement("span",null,n)),l?t.createElement("span",{className:"nm-num"},l):null)}function Mr(t,e,a){return`usage_above_fold_v1:${t}:${e}:${a}`}function ra(t,e){return{status:"empty",data:e,fetched_at:null,source:"none",route:t}}function vu(t){let e=0,a=0,o=0,n=0,r=0,i=0,l=0,d=0,s=0;for(const u of t){const p=Number(u.cache_creation_tokens||0),m=Number(u.cache_read_tokens||0);e+=Number(u.requests||0),a+=Number(u.input_tokens||0),o+=Number(u.output_tokens||0),n+=p,r+=m,i+=p+m,l+=Number(u.total_tokens||0),d+=Number(u.cost||0),s+=Number(u.actual_cost??u.cost??0)}return{total_requests:e,total_input_tokens:a,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:l,total_cost:d,total_actual_cost:s,average_duration_ms:0}}function Nr(t,e,a){var o,n,r;const i=a?.now||new Date,l=Oa(e,i,a?.timezone),d=a?.granularity||l.granularity,s=Hi(t,{start_date:l.start_date,end_date:l.end_date,timezone:l.timezone}),u=Ji(t,Mr(e,l.start_date,l.end_date));if(!s&&!(u!=null&&u.data))return null;const p=s?.points||[],m=s?.fetched_at||u?.fetched_at||i.toISOString(),c=((o=u?.data)==null?void 0:o.stats)??(p.length>0?vu(p):null),v=((n=u?.data)==null?void 0:n.previousStats)??null,y=Array.isArray((r=u?.data)==null?void 0:r.models)?u.data.models:[];return{period:e,granularity:d,range:l,stats:{status:c?"stale":"empty",data:c,fetched_at:m,source:"cache",route:"cache:shared"},previousStats:v?{status:"stale",data:v,fetched_at:m,source:"cache",route:"cache:shared"}:null,snapshot:{status:p.length>0||y.length>0?"stale":"empty",data:{generated_at:m,start_date:l.start_date,end_date:l.end_date,granularity:d,trend:p,models:y},fetched_at:m,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:ra("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:ra("lazy:api_keys_usage",{stats:{}}),errors:ra("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:ra("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function Ar(t,e,a){var o;const n=a?.now||new Date,r=Oa(e,n,a?.timezone),i=_r(r),l=a?.granularity||r.granularity,d=a?.mcpClient||Ut(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>n.getTime()}),s={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},u=oo(n.getTime()),[p,m,c]=await Promise.all([d.getUsageStats({...s,todayDateKey:u}),d.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:a?.maxConcurrency??6,todayDateKey:u}),d.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:u})]),v=((o=m.data)==null?void 0:o.trend)||[],y=m.status==="error"?"error":m.status==="stale"?"stale":v.length>0?"live":"empty",h={status:y,data:y==="error"?null:{generated_at:m.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:l,trend:v,models:[]},fetched_at:m.fetched_at||p.fetched_at,source:m.source,route:"mcp:user_get_usage_stats(above_fold)",error:y==="error"?m.error:void 0};return(p.data||c.data)&&jn(a?.storage,Mr(e,r.start_date,r.end_date),{stats:p.data,previousStats:c.data},p.fetched_at||m.fetched_at||n.toISOString(),"mcp:above_fold"),{period:e,granularity:l,range:r,stats:p,previousStats:c,snapshot:h,trendFallback:null}}async function zr(t,e,a){var o,n,r,i,l,d,s;const u=a?.now||new Date,p=a?.mcpClient||Ut(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>u.getTime()}),m={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[c,v]=await Promise.all([p.fetchPaginatedUsageLogs({...m,pageSize:100,maxPages:a?.maxLogPages??5}),p.listApiKeys({page:1,page_size:100})]),y=((o=c.data)==null?void 0:o.byModel)||[],h={},g=((n=c.data)==null?void 0:n.byApiKey)||{};for(const[N,_]of Object.entries(g))h[N]={api_key_id:Number(N),today_actual_cost:_.actual_cost,total_actual_cost:_.actual_cost};const w={status:v.status==="error"?"error":Object.keys(h).length>0?c.status==="stale"?"stale":"live":"empty",data:v.status==="error"?null:{stats:h},fetched_at:c.fetched_at||v.fetched_at,source:c.source,route:"mcp:user_list_usage",error:v.status==="error"?v.error:void 0},C={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:c.fetched_at||v.fetched_at,source:c.source,route:"mcp:unavailable"},f=c.status==="error"?{status:"error",data:null,fetched_at:c.fetched_at,source:c.source,route:c.route,error:c.error}:{status:c.status,data:{items:((r=c.data)==null?void 0:r.items)||[],total:((i=c.data)==null?void 0:i.total)||0,page:1,page_size:((l=c.data)==null?void 0:l.pageSize)||100,pages:((d=c.data)==null?void 0:d.pagesFetched)||1},fetched_at:c.fetched_at,source:c.source,route:c.route,error:c.error};return{models:y,apiKeys:v,apiKeysUsage:w,errors:C,logs:f,logsNotice:((s=c.data)==null?void 0:s.notice)??null,fetchedAt:c.fetched_at||v.fetched_at||u.toISOString()}}async function Tr(t,e,a){var o,n,r,i,l;const d=a?.now||new Date,s=Oa(e,d,a?.timezone),u=_r(s),p=a?.granularity||s.granularity,m={start_date:s.start_date,end_date:s.end_date,timezone:s.timezone},[c,v,y]=await Promise.all([t.getUsageStats(m),t.getDashboardSnapshotV2({...m,granularity:p,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),t.getUsageStats({start_date:u.start_date,end_date:u.end_date,timezone:u.timezone})]);let h=null;v.status!=="error"&&(!Array.isArray((o=v.data)==null?void 0:o.trend)||v.data.trend.length===0)&&(h=await t.getDashboardTrend({...m,granularity:p}));const g=(r=(n=v.data)==null?void 0:n.trend)!=null&&r.length?v.data.trend:(i=h?.data)==null?void 0:i.trend;return p==="day"&&Array.isArray(g)&&g.length>0&&Rn(a?.storage,g,{timezone:s.timezone},v.fetched_at||h?.fetched_at||d.toISOString(),v.route),(c.data||y.data)&&jn(a?.storage,Mr(e,s.start_date,s.end_date),{stats:c.data,previousStats:y.data,models:((l=v.data)==null?void 0:l.models)||[]},c.fetched_at||v.fetched_at||d.toISOString(),"rest:above_fold"),{period:e,granularity:p,range:s,stats:c,previousStats:y,snapshot:v,trendFallback:h}}async function Ir(t,e){var a;const o={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[n,r,i]=await Promise.all([t.listApiKeys({page:1,page_size:100}),t.listUsageErrors({...o,page:1,page_size:100}),t.listUsage({...o,page:1,page_size:100})]);let l;const d=Array.isArray((a=n.data)==null?void 0:a.items)?n.data.items.map(s=>s.id).filter(s=>typeof s=="number"&&Number.isFinite(s)):[];return d.length>0?l=await t.getApiKeysUsage(d):l={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:l,errors:r,logs:i,logsNotice:null,fetchedAt:l.fetched_at||i.fetched_at||r.fetched_at}}async function hu(t,e,a){const o=Oa(e,a?.now,a?.timezone),[n,r]=await Promise.all([Tr(t,e,a),Ir(t,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function yu(t,e,a){var o;const n=a?.now||new Date,r=Oa(e,n,a?.timezone),i=a?.mcpClient||Ut(t,{getToken:a?.getToken||(()=>null),storage:a?.storage,now:()=>n.getTime()}),[l,d]=await Promise.all([Ar(t,e,{granularity:a?.granularity,now:n,timezone:a?.timezone,mcpClient:i,storage:a?.storage,maxConcurrency:a?.maxConcurrency}),zr(t,r,{now:n,mcpClient:i,storage:a?.storage,maxLogPages:a?.maxLogPages})]),s=((o=l.snapshot.data)==null?void 0:o.trend)||[],u=d.models,p=l.snapshot.status==="error"&&d.logs.status==="error"?"error":l.snapshot.status==="stale"||d.logs.status==="stale"?"stale":s.length>0||u.length>0?"live":"empty",m={status:p,data:p==="error"?null:{generated_at:l.snapshot.fetched_at||d.fetchedAt||n.toISOString(),start_date:l.range.start_date,end_date:l.range.end_date,granularity:l.granularity,trend:s,models:u},fetched_at:l.snapshot.fetched_at||d.fetchedAt||l.stats.fetched_at,source:l.snapshot.source!=="none"?l.snapshot.source:d.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:p==="error"?l.snapshot.error||d.logs.error:void 0};return{period:l.period,granularity:l.granularity,range:l.range,stats:l.stats,previousStats:l.previousStats,snapshot:m,trendFallback:null,apiKeys:d.apiKeys,apiKeysUsage:d.apiKeysUsage,errors:d.errors,logs:d.logs,logsNotice:d.logsNotice,belowFoldLoaded:!0}}function qs(t){const e=t?.react,a=er(e),o=Ml(e);return function(n){var r,i,l,d,s,u,p,m,c,v,y;const{token:h,loadToken:g,hostUI:w=null,apiClient:C,mcpClient:f,storage:N,now:_}=n,b=_||(()=>new Date),[x,A]=e.useState("7d"),[T,k]=e.useState(null),[F,q]=e.useState(()=>[...La]),[I,B]=e.useState(()=>Nr(N,"7d",{now:b()})),[L,S]=e.useState(!1),[W,O]=e.useState(!1),[V,X]=e.useState(()=>typeof IntersectionObserver>"u"),H=e.useRef(null),ee=e.useRef(0),R=T||(x==="today"?"hour":"day"),de=e.useCallback(async()=>h&&h.trim()?h.trim():g?g():null,[h,g]),fe=e.useRef(null);fe.current?C&&fe.current!==C&&(fe.current=C):fe.current=C||va(t,{getToken:de,storage:N}),e.useEffect(()=>{if(V)return;if(typeof IntersectionObserver>"u"){X(!0);return}const G=H.current;if(!G)return;const Me=new IntersectionObserver(Ue=>{Ue.some(Ne=>Ne.isIntersecting)&&(X(!0),Me.disconnect())},{rootMargin:"120px 0px"});return Me.observe(G),()=>Me.disconnect()},[V]);const re=e.useCallback(async(G,Me)=>{O(!0);try{let Ue;if(!C&&(f||$t(await de()))){const Ne=f?null:await de();Ue=await zr(t,G,{now:b(),getToken:()=>Ne,mcpClient:f,storage:N})}else if(fe.current)Ue=await Ir(fe.current,G);else return;if(ee.current!==Me)return;B(Ne=>{var St;if(!Ne)return Ne;const Xe=((St=Ne.snapshot.data)==null?void 0:St.models)||[],je=Ue.models.length>0?Ue.models:Xe,Tt=Ne.snapshot.data?{...Ne.snapshot.data,models:je}:je.length>0?{generated_at:Ue.fetchedAt||b().toISOString(),start_date:Ne.range.start_date,end_date:Ne.range.end_date,granularity:Ne.granularity,trend:[],models:je}:null;return{...Ne,snapshot:{...Ne.snapshot,data:Tt},apiKeys:Ue.apiKeys,apiKeysUsage:Ue.apiKeysUsage,errors:Ue.errors,logs:Ue.logs,logsNotice:Ue.logsNotice,belowFoldLoaded:!0}})}finally{ee.current===Me&&O(!1)}},[C,f,de,N]),P=e.useCallback(async(G,Me)=>{const Ue=++ee.current,Ne=b(),St=Nr(N,G,{granularity:Me,now:Ne});St&&B(St),S(!0);try{let Xe;if(!C&&(f||$t(await de()))){const je=f?null:await de();Xe=await Ar(t,G,{granularity:Me,now:Ne,getToken:()=>je,mcpClient:f,storage:N})}else if(fe.current)Xe=await Tr(fe.current,G,{granularity:Me,now:Ne,storage:N});else return;if(ee.current!==Ue)return;B(je=>({period:Xe.period,granularity:Xe.granularity,range:Xe.range,stats:Xe.stats,previousStats:Xe.previousStats,snapshot:Xe.snapshot,trendFallback:Xe.trendFallback,apiKeys:je!=null&&je.belowFoldLoaded&&je.period===Xe.period?je.apiKeys:ra("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:je!=null&&je.belowFoldLoaded&&je.period===Xe.period?je.apiKeysUsage:ra("lazy:api_keys_usage",{stats:{}}),errors:je!=null&&je.belowFoldLoaded&&je.period===Xe.period?je.errors:ra("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:je!=null&&je.belowFoldLoaded&&je.period===Xe.period?je.logs:ra("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:je!=null&&je.belowFoldLoaded&&je.period===Xe.period?je.logsNotice:null,belowFoldLoaded:!1})),V&&re(Xe.range,Ue)}finally{ee.current===Ue&&S(!1)}},[C,f,de,N,V,re]);e.useEffect(()=>{P(x,R)},[x,R,P]),e.useEffect(()=>{!V||!I||I.belowFoldLoaded||W||re(I.range,ee.current)},[V,I?.range.start_date,I?.range.end_date,I?.belowFoldLoaded,W,re]);const Y=G=>{A(G==="today"||G==="30d"?G:"7d"),k(null)},J=I?.stats||null,U=((r=I?.previousStats)==null?void 0:r.data)||null,ie=I?.snapshot||null,Z=J?.data||null,ve=Es(I),$=Ls(I),j=Ps((i=I?.apiKeys.data)==null?void 0:i.items,(l=I?.apiKeysUsage.data)==null?void 0:l.stats),ne=Fs((d=I?.errors.data)==null?void 0:d.items),Te=e.useMemo(()=>{var G;return Ya(((G=I?.logs.data)==null?void 0:G.items)||[])},[(s=I?.logs.data)==null?void 0:s.items]),Ae=vt(J)||vt(ie),Ve=Ae?"error":qa(J||ie),Be=J?.fetched_at||ie?.fetched_at||null,qe=oo(b().getTime()),He=w!=null&&w.Tabs?e.createElement(w.Tabs,{items:kr.map(G=>({id:G.id,label:G.label})),value:x,onChange:Y,variant:"segmented"}):e.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...kr.map(G=>e.createElement("button",{key:G.id,type:"button",role:"tab","aria-selected":x===G.id,className:"nm-seg-btn","data-active":x===G.id?"true":"false",onClick:()=>Y(G.id)},G.label))),et=e.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h3",{className:"nm-shell-title"},"Uso"),Ae?e.createElement("span",{className:"nm-pill","data-tone":"danger"},Ae):null),po(e,{source:"Sub2API",updatedAt:Be,state:Ve,label:Ae||void 0,revalidating:L&&Ve==="stale",hostUI:w})),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},He,e.createElement("button",{type:"button",className:"nm-btn",disabled:L,onClick:()=>void P(x,R)},L?"Atualizando\u2026":"Atualizar"))),ut=Z&&typeof Z.total_cache_tokens=="number"?Z.total_cache_tokens:Z&&(typeof Z.total_cache_creation_tokens=="number"||typeof Z.total_cache_read_tokens=="number")?(Z.total_cache_creation_tokens||0)+(Z.total_cache_read_tokens||0):null,Pe=L&&!I?aa(e,{count:4,height:76}):e.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},e.createElement("div",{className:"ut-summary-hero"},e.createElement("div",null,e.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),e.createElement("div",{className:"ut-summary-cost"},_t(Z?.total_actual_cost)),e.createElement("div",{className:"ut-summary-sub"},Z&&typeof Z.total_cost=="number"?`Pre\xE7o de tabela: ${_t(Z.total_cost)}`:I?`Janela ${Cr(I.range.start_date,I.range.end_date)}`:"Sem leitura no per\xEDodo")),I?e.createElement("span",{className:"ut-strip-sub"},Cr(I.range.start_date,I.range.end_date)):null),e.createElement("div",{className:"ut-summary-strip"},e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),e.createElement("span",{className:"ut-strip-val"},Vt(Z?.total_requests)),e.createElement("span",{className:"ut-strip-sub"},J?.status==="stale"?"Cache local":"Chamadas contabilizadas")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Tokens"),e.createElement("span",{className:"ut-strip-val"},Nt(Z?.total_tokens)),e.createElement("span",{className:"ut-strip-sub"},Z?`Entrada ${Nt(Z.total_input_tokens)}, sa\xEDda ${Nt(Z.total_output_tokens)}, cache ${Nt(ut)}`:"Entrada, sa\xEDda e cache")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),e.createElement("span",{className:"ut-strip-val"},Sr(Z?.average_duration_ms)),e.createElement("span",{className:"ut-strip-sub"},J?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),ct=vt(ie)||vt(I?.trendFallback),z=F.length===La.length,ge=F.length===1,pe=F[0]||"actual_cost",he=Z&&typeof Z.total_actual_cost=="number"?Z.total_actual_cost:ve.reduce((G,Me)=>G+Number(Me.actual_cost||0),0),Ie=Z&&typeof Z.total_requests=="number"?Z.total_requests:ve.reduce((G,Me)=>G+Number(Me.requests||0),0),te=Z&&typeof Z.total_tokens=="number"?Z.total_tokens:ve.reduce((G,Me)=>G+Number(Me.total_tokens||0),0),le=rn(he,U?.total_actual_cost,!0),tt=rn(Ie,U?.total_requests,!1),Fe=rn(te,U?.total_tokens,!1),K={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:_t(he),deltaLabel:le.label,deltaTone:le.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:_t},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Vt(Ie),deltaLabel:tt.label,deltaTone:tt.tone,tone:"info",formatValue:Vt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:Nt(te),deltaLabel:Fe.label,deltaTone:Fe.tone,tone:"ok",formatValue:Nt}},E=F.map(G=>K[G]),ce=ve.map(G=>{const Me=Os(G.date,R),Ue=R==="day"&&String(G.date||"").slice(0,10)===qe;return{id:G.date,label:Me,tooltipTitle:Ue?`${Me} (hoje, parcial)`:Me,isPartialToday:Ue,values:{actual_cost:Number(G.actual_cost||0),requests:Number(G.requests||0),total_tokens:Number(G.total_tokens||0)},formattedValues:{actual_cost:_t(G.actual_cost),requests:Vt(G.requests),total_tokens:Nt(G.total_tokens)}}}),ye=G=>pe==="requests"?Vt(G):pe==="total_tokens"?Nt(G):_t(G),Re=ve.map(G=>{const Me=Os(G.date,R),Ue=R==="day"&&String(G.date||"").slice(0,10)===qe,Ne=pe==="requests"?G.requests:pe==="total_tokens"?G.total_tokens:G.actual_cost;return{id:G.date,label:Me,value:Ne,isPartialToday:Ue,tooltipTitle:Ue?`${Me} (hoje, parcial)`:Me,tooltipValue:ye(Ne),tooltipSub:`${Nt(G.total_tokens)} ${Da(G.total_tokens,"token","tokens")}, ${uo(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Ce=e.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":ge?"single":"multiples","data-selected-metrics":F.join(",")},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),e.createElement("span",{className:"nm-pill"},R==="hour"?"por hora":"por dia"),ct?e.createElement("span",{className:"nm-pill","data-tone":"danger"},ct):null),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},e.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":z?"true":"false","aria-pressed":z,onClick:()=>q(G=>wr(G,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(G=>{const Me=!z&&F.includes(G.id);return e.createElement("button",{key:G.id,type:"button",className:"nm-seg-btn","data-metric-chip":G.id,"data-active":Me?"true":"false","aria-pressed":Me,onClick:()=>q(Ue=>wr(Ue,G.id))},G.label)})),e.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(G=>e.createElement("button",{key:G.id,type:"button",className:"nm-seg-btn","data-granularity-btn":G.id,"data-active":R===G.id?"true":"false",onClick:()=>k(G.id)},G.label))))),ct?Ct(e,{title:`Falha ao carregar tend\xEAncia (${ct})`,description:((u=ie?.error)==null?void 0:u.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:w}):L&&ve.length===0?aa(e,{count:3,height:68}):ve.length>0?ge?e.createElement(a,{points:Re,width:680,height:160,tone:pe==="actual_cost"?"accent":pe==="requests"?"info":"ok",accentColor:pe==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",ariaLabel:`Gr\xE1fico de tend\xEAncia de ${K[pe].label}`}):e.createElement(o,{series:E,points:ce,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Ct(e,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:w})),at=!V||W&&!(I!=null&&I.belowFoldLoaded),it=e.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),I!=null&&I.logsNotice?e.createElement("span",{className:"nm-pill"},I.logsNotice):null),po(e,{source:"snapshot-v2",updatedAt:ie?.fetched_at||null,state:qa(ie),label:vt(ie)||void 0,hostUI:w})),at&&$.length===0?aa(e,{count:4,height:32}):vt(ie)?Ct(e,{title:`Ranking indispon\xEDvel (${vt(ie)})`,description:(p=ie?.error)==null?void 0:p.message,hostUI:w}):$.length===0?Ct(e,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:w}):Ko(e,{items:$.slice(0,12).map(G=>({id:G.model,label:G.model,leading:Ye(e,{model:G.model,size:16,hostUI:w}),value:G.actual_cost>0?G.actual_cost:G.requests,valueLabel:`${_t(G.actual_cost)} (${uo(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Nt(G.total_tokens)} ${Da(G.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:"Ranking de modelos por custo cobrado"})),ot=vt(I?.apiKeys)||vt(I?.apiKeysUsage),Ft=e.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},e.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Chaves de API"),ot?e.createElement("span",{className:"nm-pill","data-tone":"danger"},ot):null),po(e,{source:"api-keys-usage",updatedAt:I?.apiKeysUsage.fetched_at||I?.apiKeys.fetched_at||null,state:ot?"error":qa(I?.apiKeys),label:ot||void 0,hostUI:w})),at&&j.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},aa(e,{count:3,height:34})):vt(I?.apiKeys)?e.createElement("div",{style:{padding:"0 16px 16px"}},Ct(e,{title:`Chaves indispon\xEDveis (${vt(I?.apiKeys)})`,description:(m=I?.apiKeys.error)==null?void 0:m.message,hostUI:w})):j.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},Ct(e,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:w})):e.createElement("div",{style:{width:"100%",overflowX:"auto"}},e.createElement("table",{className:"nm-table"},e.createElement("thead",null,e.createElement("tr",null,e.createElement("th",null,"Chave"),e.createElement("th",null,"Status"),e.createElement("th",null,"Hoje"),e.createElement("th",null,"Acumulado"),e.createElement("th",null,"Cota"),e.createElement("th",null,"\xDAltimo uso"))),e.createElement("tbody",null,...j.map(G=>{const Me=G.quota!==null&&G.quota>0?`${_t(G.quota_used)} / ${_t(G.quota)}`:G.quota===0?"ilimitada":"\u2014";return e.createElement("tr",{key:G.id},e.createElement("td",null,e.createElement("div",{style:{fontWeight:600}},G.name),G.group_name?e.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},G.group_name):null),e.createElement("td",null,e.createElement("span",{className:"nm-pill","data-tone":fu(G.status)},G.status)),e.createElement("td",{className:"nm-num"},_t(G.today_cost)),e.createElement("td",{className:"nm-num"},_t(G.total_cost)),e.createElement("td",{className:"nm-num"},Me),e.createElement("td",{className:"nm-num"},Is(G.last_used_at)))}))))),ht=vt(I?.errors),Pt=e.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),ht?e.createElement("span",{className:"nm-pill","data-tone":"danger"},ht):null),po(e,{source:"/usage/errors",updatedAt:I?.errors.fetched_at||null,state:qa(I?.errors),label:ht||void 0,hostUI:w})),at&&ne.length===0?aa(e,{count:3,height:32}):ht?Ct(e,{title:`Falha ao consultar erros (${ht})`,description:((c=I?.errors.error)==null?void 0:c.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(v=I?.errors.error)==null?void 0:v.message,hostUI:w}):ne.length===0?Ct(e,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:w}):e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...ne.map(G=>{const Me=Object.entries(G.categories).sort((Ue,Ne)=>Ne[1]-Ue[1]).map(([Ue,Ne])=>`${Ue} (${Ne})`).join(", ");return e.createElement("div",{key:G.status_code,className:"nm-list-row",style:{padding:"8px 0"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("span",{className:"nm-pill","data-tone":Ds(G.status_code)},`HTTP ${G.status_code}`),e.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},Me)),G.sample_message?e.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},G.sample_message):null),$a(e,{kind:"custom",label:Da(G.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Vt(G.count),tone:Ds(G.status_code)}))}))),Je=vt(I?.logs),zt=Te.totals.attributed_requests>0,lt=e.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Por agente"),e.createElement("span",{className:"nm-pill nm-mono"},`${Aa}<slug>`),I!=null&&I.logsNotice?e.createElement("span",{className:"nm-pill"},I.logsNotice):null,Je?e.createElement("span",{className:"nm-pill","data-tone":"danger"},Je):null),po(e,{source:"/usage",updatedAt:I?.logs.fetched_at||null,state:qa(I?.logs),label:Je||void 0,hostUI:w})),at&&!zt?aa(e,{count:3,height:32}):Je?Ct(e,{title:`Logs de uso indispon\xEDveis (${Je})`,description:(y=I?.logs.error)==null?void 0:y.message,hostUI:w}):zt?e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},Ko(e,{items:Te.agents.map(G=>{const Me=G.agent!==ea;return{id:G.agent,label:G.agent,value:G.actual_cost>0?G.actual_cost:G.requests,valueLabel:`${_t(G.actual_cost)} (${uo(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${Nt(G.tokens.total)} ${Da(G.tokens.total,"token","tokens")}, p50 ${Sr(G.duration_ms.p50)}`,tone:Me?"accent":"info"}}),ariaLabel:"Consumo agrupado por agente"})):Ct(e,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:Te.totals.unattributed_requests>0?`${uo(Te.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${Te.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${Aa}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${Aa}<slug>" neste per\xEDodo.`,hostUI:w}));return e.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":x},e.createElement("style",{"data-usage-tab-css":"true"},mu),et,Pe,Ce,e.createElement("div",{ref:H,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":V?"true":"false","data-below-fold-loaded":I!=null&&I.belowFoldLoaded?"true":"false"},e.createElement("div",{className:"ut-grid2"},it,Pt),Ft,lt))}}const mo=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),$r=`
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
  --nm-ok: var(--green-11, ${mo.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${mo.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${mo.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${mo.info});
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
`;function bu(){try{const t=new URL(Fo),e=t.hostname.startsWith("api.")?t.hostname:`api.${t.hostname}`;return`${t.protocol}//${e}`}catch{return"https://api.nexusmind.digital"}}const ia=bu(),pt=`${ia}/v1`,Fr=`${ia}/v1beta`;function Ua(t){return`${t}_API_KEY`}const Us=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:pt,piApi:"openai-compatible",piBaseUrl:pt,apiKeyEnv:Ua("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:ia,piApi:"anthropic-messages",piBaseUrl:ia,apiKeyEnv:Ua("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:pt,nativeBaseUrl:Fr,piApi:"openai-compatible",piBaseUrl:pt,apiKeyEnv:Ua("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:pt,piApi:"openai-compatible",piBaseUrl:pt,apiKeyEnv:Ua("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:pt,piApi:"openai-compatible",piBaseUrl:pt,apiKeyEnv:Ua("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),xu=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function go(t,e){const a=String(t||"").trim().toLowerCase();if(a==="claude")return"anthropic";if(a==="xai")return"grok";if(a==="google"||a==="google-ai"||a==="vertex-gemini")return"gemini";if(a)return a;const o=String(e||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function Pr(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function Er(t,e){const a=go(t,e),o=Us[a];if(o)return o;const n=a==="custom"?String(e||"").trim()||"Grupo":a.charAt(0).toUpperCase()+a.slice(1),r=Pr(a==="custom"?e||"custom":a).toUpperCase();return{platformKey:a,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:pt,piApi:"openai-compatible",piBaseUrl:pt,apiKeyEnv:Ua(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function Bs(t,e){const a=go(t.platform,t.name),o=xu[a];if(o&&!e.has(o))return e.add(o),o;const n=Pr(t.name||a),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!e.has(r))return e.add(r),r;const i=`${r}_${t.id}`;return e.add(i),i}function ku(t){return typeof t!="number"||!Number.isFinite(t)||t<=0?"1x":`${Number(t.toFixed(2))}x`}function Rs(t){const e=Array.isArray(t.keys)?t.keys:[],a=t.rates&&typeof t.rates=="object"?t.rates:{},o=t.localKeys&&typeof t.localKeys=="object"?t.localKeys:{},n=new Map;for(const u of Array.isArray(t.groups)?t.groups:[])u&&typeof u.id=="number"&&n.set(u.id,u);for(const u of e)u!=null&&u.group&&typeof u.group.id=="number"&&!n.has(u.group.id)&&n.set(u.group.id,u.group);const r=new Map;for(const u of e)!u||typeof u.group_id!="number"||String(u.status||"active").toLowerCase()!=="active"||r.has(u.group_id)||r.set(u.group_id,u);const i={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},l=Array.from(n.values()).sort((u,p)=>{const m=i[go(u.platform,u.name)]??99,c=i[go(p.platform,p.name)]??99;return m!==c?m-c:String(u.name||"").localeCompare(String(p.name||""))}),d=new Set,s=[];for(const u of l){const p=Bs(u,d),m=Er(u.platform,u.name),c=r.get(u.id)||null,v=typeof o[p]=="string"?o[p].trim():"",y=(typeof c?.key=="string"?c.key.trim():"")||v,h=!!(c||v),g=String(u.status||"active").toLowerCase(),w=g==="active",C=w&&h;let f=null;w?h||(f="Sem chave ativa vinculada a este grupo"):f=`Grupo inativo na conta (${g})`;const N=a[String(u.id)],_=typeof N=="number"&&Number.isFinite(N)&&N>0?N:typeof u.rate_multiplier=="number"&&Number.isFinite(u.rate_multiplier)&&u.rate_multiplier>0?u.rate_multiplier:1,b=String(u.name||m.label).trim()||m.label,x=b.toLowerCase().startsWith("nexusmind")?b:`NexusMind ${b}`;s.push({id:p,groupId:u.id,platformKey:m.platformKey,platformLabel:m.label,groupName:b,displayName:x,description:String(u.description||"").trim()||`Grupo ${b} (${m.label}) via NexusMind Gateway`,logoKey:m.logoKey,accentToken:m.accentToken,accentSoftToken:m.accentSoftToken,accentBorderToken:m.accentBorderToken,rateMultiplier:_,subscriptionType:String(u.subscription_type||"standard"),isExclusive:!!u.is_exclusive,status:g,hasActiveKey:h,enabled:C,disabledReason:f,activeKeyId:c?.id??null,activeKeyName:c?.name??null,defaultKey:y,defaultModel:m.defaultModel,defaultCtx:m.defaultCtx,defaultOut:m.defaultOut,engine:m.engine,baseUrl:m.baseUrl,nativeBaseUrl:m.nativeBaseUrl,piApi:m.piApi,piBaseUrl:m.piBaseUrl,apiKeyEnv:m.apiKeyEnv,isGenericPlatform:m.isGeneric,isOfflineFallback:!1})}return s}function Lr(t={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(e=>{const a=Er(e.platform,e.name),o=typeof t[e.id]=="string"?t[e.id].trim():"",n=!!o;return{id:e.id,groupId:null,platformKey:a.platformKey,platformLabel:a.label,groupName:e.name,displayName:`NexusMind ${e.name}`,description:`${e.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:a.logoKey,accentToken:a.accentToken,accentSoftToken:a.accentSoftToken,accentBorderToken:a.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:o,defaultModel:a.defaultModel,defaultCtx:a.defaultCtx,defaultOut:a.defaultOut,engine:a.engine,baseUrl:a.baseUrl,nativeBaseUrl:a.nativeBaseUrl,piApi:a.piApi,piBaseUrl:a.piBaseUrl,apiKeyEnv:a.apiKeyEnv,isGenericPlatform:a.isGeneric,isOfflineFallback:!0}})}function Or(t){const e={};for(const a of t)a!=null&&a.id&&(e[a.id]=a);return e}async function Dr(t,e){var a;const o=await e.getToken(),n=$t(o,e.preferMcp);let r,i,l=null;if(n){const c=Ut(t,{mcpUrl:e.mcpUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now?()=>e.now().getTime():void 0}),[v,y]=await Promise.all([c.listGroups(),c.listApiKeys({page:1,page_size:100})]);r=v,i=y}else{const c=va(t,{baseUrl:e.baseUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now}),[v,y,h]=await Promise.all([c.listAvailableGroups(),c.listApiKeys({page:1,page_size:100}),c.getUserGroupRates()]);r=v,i=y,l=h}const d=Array.isArray(r.data)?r.data:[],s=Array.isArray((a=i.data)==null?void 0:a.items)?i.data.items:[],u=l!=null&&l.data&&typeof l.data=="object"?l.data:null;if((r.status==="error"||r.status==="empty")&&d.length===0&&s.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_groups":"/groups/available",error:r.error||i.error};const p=Rs({groups:d,keys:s,rates:u,localKeys:e.localKeys}),m=r.status==="stale"||i.status==="stale";return{status:p.length===0?"empty":m?"stale":"live",data:p,fetched_at:r.fetched_at||i.fetched_at||(e.now?e.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_groups":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function js(t){const e={};for(const a of t)a!=null&&a.id&&(e[a.id]={id:a.id,groupName:a.groupName,platform:a.platformKey,engine:a.engine,api_key_env:a.apiKeyEnv,base_url:a.baseUrl,...a.nativeBaseUrl?{native_base_url:a.nativeBaseUrl}:{},display_name:a.displayName,description:a.description,default_ctx:a.defaultCtx,default_out:a.defaultOut,default_model:a.defaultModel,pi_api:a.piApi,pi_baseUrl:a.piBaseUrl,rate_multiplier:a.rateMultiplier,enabled:a.enabled});return e}const sn=40;function Gs(t){var e;const a=Math.max(1,t.limit??sn),o=t.usageByModel||{},n=t.liveProbes||{},r=pa(),i=t.groups&&Object.keys(t.groups).length>0?t.groups:At(),l={};for(const[m,c]of Object.entries(n))(c?.status==="ok"||c?.status==="error")&&(l[m]={status:c.status,latency:c.latency,errorMsg:c.errorMsg});const d=Yt({catalogModels:t.catalogModels||[],groups:i,usageByModel:o,usageSampleSize:t.usageSampleSize||0,liveProbes:l,tier:"geral",avoidFree:!r.forceFree,policy:r}),s=new Map,u=new Map;for(const m of d.models||[])m!=null&&m.model&&(s.set(m.model,typeof m.score=="number"?m.score:0),u.set(m.model,typeof m.calls=="number"?m.calls:0));const p={};for(const[m,c]of Object.entries(t.groupModelsMap)){const v=Array.from(new Set((c||[]).filter(Boolean))),y=(e=i[m])==null?void 0:e.defaultModel,h=v.map(g=>{var w;const C=g.toLowerCase(),f=l[g],N=u.get(g)??Number(((w=o[g])==null?void 0:w.calls)||0),_=No(g,"tier2_balanced"),b=s.get(g)??_.capability+_.tierMatch,x=C.includes(":free")||C.includes("-free")||C.endsWith("free");let A=b;return y&&g===y&&(A+=80),f?.status==="ok"?A+=200:f?.status==="error"&&(A-=150),N>0&&(A+=Math.min(60,Math.log10(N+1)*20)),x&&!r.forceFree&&(A-=40),{mid:g,priority:A,calls:N}});h.sort((g,w)=>w.priority!==g.priority?w.priority-g.priority:w.calls!==g.calls?w.calls-g.calls:g.mid.localeCompare(w.mid)),p[m]=h.slice(0,a).map(g=>g.mid)}return p}const wu=`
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
`,Ba={openai:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...t},t.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...t},t.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),t.h("polyline",{points:"2 17 12 22 22 17"}),t.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("rect",{x:3,y:3,width:7,height:7,rx:1}),t.h("rect",{x:14,y:3,width:7,height:7,rx:1}),t.h("rect",{x:14,y:14,width:7,height:7,rx:1}),t.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),t.h("polyline",{points:"7 10 12 15 17 10"}),t.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("circle",{cx:11,cy:11,r:8}),t.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("polyline",{points:"20 6 9 17 4 12"})),cross:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("line",{x1:18,y1:6,x2:6,y2:18}),t.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"9 18 15 12 9 6"})),external:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),t.h("polyline",{points:"15 3 21 3 21 9"}),t.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),t.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...t},t.h("rect",{x:2,y:4,width:20,height:16,rx:2}),t.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...t},t.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),t.h("circle",{cx:12,cy:7,r:4})),filter:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(t={})=>t.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...t},t.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),t.h("line",{x1:12,y1:2,x2:12,y2:12}))},_u=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],Su="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),dn={nexusmind_openai:{id:"nexusmind_openai",platformKey:"openai",groupName:"Saldo OpenAI",displayName:"NexusMind OpenAI",defaultKey:"",defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,accentColor:"#10a37f",logoKey:"openai"},nexusmind_anthropic:{id:"nexusmind_anthropic",platformKey:"anthropic",groupName:"Saldo Claude",displayName:"NexusMind Anthropic",defaultKey:"",defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,accentColor:"#d97706",logoKey:"claude"},nexusmind_antigravity:{id:"nexusmind_antigravity",platformKey:"antigravity",groupName:"Antigravity-Saldo",displayName:"NexusMind Anti-Gravity",defaultKey:"",defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,accentColor:"#0284c7",logoKey:"gemini"},nexusmind_grok:{id:"nexusmind_grok",platformKey:"grok",groupName:"Grok",displayName:"NexusMind Grok",defaultKey:"",defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,accentColor:"#a855f7",logoKey:"grok"}},qr=["/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let la=null;async function sa(t,e){var a,o,n;if(!e)return"";if(typeof((a=t?.host)==null?void 0:a.readFile)=="function")for(const r of qr)try{const i=await t.host.readFile(r);if(!i)continue;const l=typeof i=="string"?i:new TextDecoder().decode(i),d=JSON.parse(l),s=d?.[e],u=s&&typeof s.key=="string"?s.key:"";if(u)return u}catch{}if(typeof((o=t?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!la||r-la.ts>6e4){const d=["import os, json","for p in [os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let s="";await(await t.host.spawn("python",{args:[d],onStdout:p=>{s+=p}})).exited;const u=s.trim()?JSON.parse(s.trim()):null;u&&typeof u=="object"&&(la={ts:r,data:u})}const i=(n=la?.data)==null?void 0:n[e],l=i&&typeof i.key=="string"?i.key:"";if(l)return l}catch{}return""}let fo=Lr();function Ws(){return fo}function At(){return Or(fo)}function Vs(t){if(!(!Array.isArray(t)||t.length===0)){fo=t;for(const e of t){const a=dn[e.id];a&&e.defaultKey&&(a.defaultKey=e.defaultKey)}}}async function vo(t){var e,a;const o={};if(typeof((e=t?.host)==null?void 0:e.readFile)=="function")for(const n of qr)try{const r=await t.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),l=JSON.parse(i);if(l&&typeof l=="object")for(const[d,s]of Object.entries(l)){const u=s&&typeof s.key=="string"?s.key:"";u&&!o[d]&&(o[d]=u)}}catch{}if(Object.keys(o).length===0&&typeof((a=t?.host)==null?void 0:a.spawn)=="function")try{if(await sa(t,"nexusmind_openai"),la!=null&&la.data)for(const[n,r]of Object.entries(la.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function Ks(t){const e=await vo(t).catch(()=>({}));for(const a of Object.values(dn))try{a.defaultKey=e[a.id]||await sa(t,a.id)}catch{}fo=fo.map(a=>{const o=e[a.id]||a.defaultKey;return o&&o!==a.defaultKey?{...a,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:a})}const Hs=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),Js=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function Kt(t,e){if(!t)return[];if(Array.isArray(t.groups)&&t.groups.length>0)return t.groups;const a=typeof t=="string"?t:t.id||"",o=a.toLowerCase();if(!o)return[];const n=e||At(),r=[];if(o.includes("grok")&&r.push("nexusmind_grok"),o.includes("gemini")){const i=Object.values(n).find(l=>l?.platformKey==="gemini"||l?.id==="nexusmind_gemini");i&&!r.includes(i.id)&&r.push(i.id),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")}return(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&(r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")),o.includes("claude")&&(Js.has(a)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"):Hs.has(a)||o.includes("2025")||o.includes("mythos")?r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"):(r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&(r.includes("nexusmind_openai")||r.push("nexusmind_openai")),r.length===0&&r.push("nexusmind_openai"),r}const Cu=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:Fr,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];function Mu(t){var e,a,o;const n=t.react,r=n.createElement;Ks(t);function i({isSettingsCard:y=!1}){const[h,g]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[w,C]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[f,N]=n.useState(()=>In("/user/profile","user_profile")),[_,b]=n.useState(()=>In("/usage/dashboard/stats","dashboard_stats")),[x,A]=n.useState(null),T=f.data;_.data;const[k,F]=n.useState(!1),[q,I]=n.useState(""),[B,L]=n.useState(""),[S,W]=n.useState(()=>{try{const D=localStorage.getItem("nexusmind_cached_models");return D?JSON.parse(D):[]}catch{return[]}}),[O,V]=n.useState(()=>{try{const D=localStorage.getItem("nexusmind_disabled_models");return D?JSON.parse(D):[]}catch{return[]}}),[X,H]=n.useState({}),[ee,R]=n.useState({}),[de,fe]=n.useState(bl),[re,P]=n.useState(null),Y=n.useMemo(()=>Io(t),[t]),J=n.useMemo(()=>Nl(),[]),[U,ie]=n.useState(!1),[Z,ve]=n.useState(()=>Xt()),[$,j]=n.useState(()=>Wo()),[ne,Te]=n.useState(()=>Bt()),[Ae,Ve]=n.useState(()=>Sa()),[Be,qe]=n.useState(()=>no()),[He,et]=n.useState({}),[ut,Pe]=n.useState(0),[ct,z]=n.useState({});n.useRef(new Set);const ge=n.useMemo(()=>ds(t),[]),pe=n.useMemo(()=>es(t),[]),[he,Ie]=n.useState(()=>({status:"empty",data:Ws(),fetched_at:null,source:"none",route:"/groups/available"})),te=n.useMemo(()=>Array.isArray(he.data)&&he.data.length>0?he.data:Lr(),[he.data]),le=n.useMemo(()=>Or(te),[te]),tt=n.useMemo(()=>te.some(D=>D.isOfflineFallback),[te]),Fe=n.useMemo(()=>zi(t,le),[le]),K=n.useMemo(()=>Bl(t),[]),E=n.useMemo(()=>il(t,le),[le]),ce=n.useMemo(()=>ql(t,le),[le]),ye=n.useMemo(()=>Al(n),[]),Re=n.useMemo(()=>Zl(t),[]),Ce=n.useMemo(()=>qs(t),[]),at=n.useMemo(()=>As(t),[]);n.useEffect(()=>{w&&ko(t).then(D=>{if(D&&typeof D=="object"){const ae=Object.keys(D.open_circuits||{}).length+Object.keys(D.open_provider_circuits||{}).length;P({ok:!!D.online,status:D.online?"online":"offline",openCircuits:ae})}}).catch(()=>{})},[w]),n.useEffect(()=>{Zt(t).then(D=>{et(D.byModel),Pe(D.sampleSize)}).catch(()=>{})},[S.length]),n.useEffect(()=>{if(!w||de!=="agents")return;let D=!1;return(async()=>{const ae=h&&h!=="connected"?h:await za(t).catch(()=>null)||"";if(!ae||D)return;const Q=await ol(t,{token:ae});!D&&Q&&typeof Q=="object"&&z(Q)})().catch(()=>{}),()=>{D=!0}},[w,h,de]);const it=n.useMemo(()=>Yt({catalogModels:S,groups:le,usageByModel:He,usageSampleSize:ut,liveProbes:X,disabledModels:O,tier:"geral",policy:pa(),vipPolicy:Z,qualityBench:Ae,quarantines:ne}),[S,le,He,ut,X,O,Z,Ae,ne]),ot=D=>{ve(D),Wa(t,D,O)};n.useEffect(()=>{Wa(t,Z,O)},[O]);const Ft=(D,ae)=>{const Q=_o(Z,D,ae);if(ot(Q),ae!=="blocked"&&O.includes(D)){const ue=O.filter(we=>we!==D);V(ue);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ue))}catch{}}$e({type:"info",text:ae==="vip"?`${D} travado como VIP (exclusivo Iris e Conselho).`:ae==="blocked"?`${D} bloqueado para roteamento autom\xE1tico.`:`${D} liberado no pool Auto dos agentes.`})},ht=()=>{const D=vn(Z,S);ot(D),$e({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},Pt=D=>{const ae=So(Z,D);ot(ae)},Je=async(D,ae,Q="manual")=>{const ue=await ro(t,le,{agentKeyOrName:D,errorText:ae,trigger:Q,rankingSnapshot:it,vipPolicy:Z,qualityBench:Ae,disabledModels:O,wakeAfter:$.wakeOnFailover,notify:$.notifyOnFailover});Te(Bt()),qe(no()),$e({type:ue.applied?"success":"error",text:ue.applied?`Failover: ${ue.agentName} (${ue.fromModel||"anterior"} \u2192 ${ue.toModel})`:ue.note||`N\xE3o foi poss\xEDvel trocar ${ue.agentName}.`})};n.useEffect(()=>{const D=ae=>{const Q=ae?.detail;Te(Bt()),qe(no()),Q!=null&&Q.applied&&Q!=null&&Q.agentName&&$e({type:"success",text:`Autopiloto: ${Q.agentName} (${Q.fromModel||"anterior"} \u2192 ${Q.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",D)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",D)}catch{}}},[]);const zt=n.useMemo(()=>{var D,ae;try{const Q=((ae=(D=t?.agents)==null?void 0:D.snapshot)==null?void 0:ae.call(D))||{},ue=new Set;for(const we of[Q.agents,Q.running])if(Array.isArray(we))for(const be of we)be!=null&&be.key&&ue.add(String(be.key));return ue.size}catch{return 0}},[de,S.length]),[lt,G]=n.useState("all"),[Me,Ue]=n.useState("all"),[Ne,St]=n.useState(!1),[Xe,je]=n.useState(!1),[Tt,Ur]=n.useState(""),[M,oe]=n.useState(15),[me,_e]=n.useState(1),[ke,Se]=n.useState(!1),[Qe,da]=n.useState(!1),[wa,$e]=n.useState(null),[Br,cn]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[Nu,Au]=n.useState(null),ho=async D=>{var ae,Q,ue,we;let be=D.trim();if(!be||be==="connected")return;const De=qt(t),nt=await vo(t).catch(()=>({})),Ge=async Ee=>{if($t(Ee)){const Et=Ut(t,{getToken:async()=>await De.getAccessToken()||Ee,sessionManager:De,userAgent:"BuzzDesktop/2.3"}),[_a,bo,xo]=await Promise.all([Et.getProfile(),Et.getDashboard(),Dr(t,{getToken:async()=>await De.getAccessToken()||Ee,localKeys:nt,preferMcp:!0})]);return{profRes:_a,dashRes:bo,groupsRes:xo}}const We=va(t,{getToken:()=>Ee,userAgent:"BuzzDesktop/2.3"}),[xe,Le,st]=await Promise.all([We.getUserProfile(),We.getDashboardStats(),Dr(t,{getToken:()=>Ee,localKeys:nt})]);return{profRes:xe,dashRes:Le,groupsRes:st}};try{let{profRes:Ee,dashRes:We,groupsRes:xe}=await Ge(be);if($t(be)){const Le=await De.getAccessToken().catch(()=>null);Le&&Le!==be&&g(Le)}else if(((ae=Ee.error)==null?void 0:ae.http_status)===401||((Q=We.error)==null?void 0:Q.http_status)===401||((ue=xe.error)==null?void 0:ue.http_status)===401){const Le=await c(!0).catch(()=>null);if(Le&&Le!==be){be=Le,g(Le);const st=await Ge(be);Ee=st.profRes,We=st.dashRes,xe=st.groupsRes}}if(N(Ee),b(We),Ie(xe),Array.isArray(xe.data)&&xe.data.length>0&&Vs(xe.data),Ee.status==="live"&&Ee.data){const Le={...typeof Ee.data.id=="number"?{id:Ee.data.id}:{},...Ee.data.username?{username:Ee.data.username}:{},...Ee.data.email?{email:Ee.data.email}:{}};(Le.username||Le.email||Le.id!==void 0)&&(A(st=>({...st||{},...Le})),De.saveAccountIdentity(Ee.data).catch(()=>{}))}if(De.getState().expired&&$e({type:"error",text:ta}),We.status==="live"&&We.data)try{(we=t.host)!=null&&we.writeFile&&t.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:We.fetched_at||new Date().toISOString(),...We.data},null,2))}catch{}}catch(Ee){const We=Ee!=null&&Ee.message?String(Ee.message):"falha inesperada ao consultar telemetria";N(xe=>xe.data&&xe.fetched_at?{...xe,status:"stale",error:{http_status:null,message:We}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:We}}),b(xe=>xe.data&&xe.fetched_at?{...xe,status:"stale",error:{http_status:null,message:We}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:We}})}};n.useEffect(()=>{if(!w)return;S.length===0&&yo();const D=qt(t);let ae=!1;return(async()=>{const Q=await D.getSavedAccount().catch(()=>null);!ae&&Q&&A(Q);const ue=await D.getAccessTokenResult().catch(()=>null);if(ae)return;if(ue!=null&&ue.account&&A(ue.account),ue!=null&&ue.expired){$e({type:"error",text:ta});return}const we=ue?.token||(h&&h!=="connected"?h:null);we&&(g(we),ho(we))})().catch(()=>{}),()=>{ae=!0}},[w]);const Xs=async()=>{F(!0),$e({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{t.host&&t.host.spawn&&(await t.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:D=>{const ae=D.split(`
`);for(const Q of ae)if(Q.trim())try{const ue=JSON.parse(Q.trim());ue.type==="auth_url_ready"&&ue.auth_url?(I(ue.auth_url),$e({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):ue.type==="authorized"&&ue.token&&(g(ue.token),qt(t).syncAuthorizedSession({access_token:ue.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),C(!0),F(!1),$e({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),ho(ue.token))}catch{}}})).exited.then(async D=>{if(F(!1),D===0)try{const ae=qt(t);ae.reset();const Q=await ae.getAccessTokenResult();if(Q.account&&A(Q.account),Q.token){g(Q.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),C(!0),ho(Q.token)}}catch{}})}catch(D){F(!1),$e({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${D.message}`})}},Qs=async()=>{const D=q||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(D))try{t.host&&t.host.spawn&&await t.host.spawn("open",{args:[D]})}catch{window.open(D,"_blank")}},Zs=async()=>{const D=q||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(D),$e({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{$e({type:"info",text:`Copie manualmente: ${D}`})}},Ys=async()=>{const D=B.trim();if(!D){$e({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}g(D),await qt(t).syncAuthorizedSession({access_token:D,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),C(!0),ho(D),$e({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),S.length===0&&yo()},ed=()=>{Gi(t),g(""),A(null),C(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}$e({type:"info",text:"Desconectado do NexusMind Gateway."})},yo=async()=>{Se(!0);const D=await vo(t).catch(()=>({})),ae=[];for(const Q of te){const ue=Q.defaultKey||D[Q.id]||await sa(t,Q.id);ue&&ae.push({gid:Q.id,key:ue,baseUrl:`${pt}/models`})}$e({type:"info",text:`Consultando cat\xE1logo de modelos em tempo real nos ${ae.length} grupos ativos da conta...`});try{const Q=new Map,ue=ae.map(async({gid:be,key:De,baseUrl:nt})=>{try{const Ge=await t.host.request({url:nt,method:"GET",headers:{Authorization:`Bearer ${De}`,"User-Agent":"BuzzDesktop/2.3"},timeoutMs:14e3});if(Ge.status===200){const Ee=JSON.parse(Ge.body).data||[];for(const We of Ee){const xe=We.id;if(xe)if(!Q.has(xe))Q.set(xe,{...We,groups:[be],primaryGroup:be});else{const Le=Q.get(xe);Le.groups.includes(be)||Le.groups.push(be)}}}}catch(Ge){console.warn(`Erro ao puxar grupo ${be}:`,Ge)}});await Promise.all(ue);const we=Array.from(Q.values()).sort((be,De)=>(be.id||"").localeCompare(De.id||""));if(we.length>0)W(we),localStorage.setItem("nexusmind_cached_models",JSON.stringify(we)),$e({type:"success",text:`${we.length} modelos recuperados dos ${ae.length} grupos ativos da conta com sucesso!`});else throw new Error("Nenhum modelo foi retornado pelos provedores ativos.")}catch(Q){$e({type:"error",text:`Erro ao buscar modelos do NexusMind: ${Q.message}`})}finally{Se(!1)}},Rr=D=>{var ae,Q;if(lt!=="all"&&lt in le&&D.includes(lt))return lt;const ue=D.find(be=>{var De;return(De=le[be])==null?void 0:De.enabled});return ue||D.find(be=>be in le)||((ae=te.find(be=>be.enabled))==null?void 0:ae.id)||((Q=te[0])==null?void 0:Q.id)||"nexusmind_openai"},un=async D=>{var ae;if(Ao(D)){H(Le=>({...Le,[D]:{status:"testing"}}));const xe=await Xr(t,D);xe.ok?H(Le=>({...Le,[D]:{status:"ok",latency:xe.latencyMs}})):H(Le=>({...Le,[D]:{status:"error",errorMsg:xe.error||`HTTP ${xe.status||"ERR"}`,latency:xe.latencyMs}}));return}const Q=S.find(xe=>xe.id===D),ue=Kt(Q||D,le),we=Rr(ue),be=le[we],De=be?.defaultKey||await sa(t,we),nt=be?.platformKey==="anthropic"||we==="nexusmind_anthropic",Ge=nt?`${ia}/v1/messages`:`${pt}/chat/completions`,Ee=nt?{"x-api-key":De,Authorization:`Bearer ${De}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${De}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};H(xe=>({...xe,[D]:{status:"testing"}}));const We=Date.now();try{const xe=await t.host.request({url:Ge,method:"POST",headers:Ee,body:JSON.stringify({model:D,messages:[{role:"user",content:"oi"}],max_tokens:nt?16:5}),timeoutMs:14e3}),Le=Date.now()-We;if(xe.status===200)H(st=>({...st,[D]:{status:"ok",latency:Le}}));else{let st=`Status ${xe.status}`;try{const Et=JSON.parse(xe.body),_a=((ae=Et.error)==null?void 0:ae.message)||Et.message;_a&&(st=`HTTP ${xe.status}: ${_a}`)}catch{}H(Et=>({...Et,[D]:{status:"error",errorMsg:st,latency:Le}}))}}catch(xe){const Le=Date.now()-We;H(st=>({...st,[D]:{status:"error",errorMsg:xe.message,latency:Le}}))}},jr=async D=>{const ae=S.find(be=>be.id===D),Q=Kt(ae||D,le),ue=Rr(Q);R(be=>({...be,[D]:{status:"testing"}}));const we=await yd(t,D,ue);if(we.ok&&we.evalApproved){R(De=>({...De,[D]:{status:"approved",score:we.evalScore,latencyMs:we.latencyMs,qualifiedTiers:we.qualifiedTiers,error:null}})),H(De=>({...De,[D]:{status:"ok",latency:we.latencyMs??void 0}}));const be=we.qualifiedTiers.length>0?` Entrou nos Tiers: ${we.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";$e({type:"success",text:`${D} qualificado com ${we.evalScore} pts (${we.latencyMs??"-"}ms).${be}`})}else{const be=we.error||(we.online?we.toolCallOk?`score ${we.evalScore} < 70`:"falhou em tool-calling/schema":"offline");R(De=>({...De,[D]:{status:"rejected",score:we.evalScore,latencyMs:we.latencyMs,qualifiedTiers:[],error:be}})),we.online||H(De=>({...De,[D]:{status:"error",errorMsg:be,latency:we.latencyMs??void 0}})),$e({type:"error",text:`${D} n\xE3o qualificado para Tier: ${be}.`})}},td=async D=>{const ae=Array.isArray(D)?D.filter(Q=>Q&&!O.includes(Q)):Wr.filter(Q=>!O.includes(Q.id)).map(Q=>Q.id);if(ae.length!==0){$e({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${ae.length} modelo(s) vis\xEDveis...`});for(const Q of ae)await jr(Q);$e({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${ae.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},ad=async D=>{const ae=Array.isArray(D)?D.filter(Q=>Q&&!O.includes(Q)):Wr.filter(Q=>!O.includes(Q.id)).map(Q=>Q.id);if(ae.length!==0){$e({type:"info",text:`Executando healthcheck em lote para ${ae.length} modelos vis\xEDveis...`});for(const Q of ae)await un(Q);$e({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},od=()=>{const D=Object.entries(X).filter(([Q,ue])=>ue.status==="error").map(([Q])=>Q);if(D.length===0){$e({type:"info",text:"Nenhum modelo com erro identificado nos testes recentes."});return}const ae=Array.from(new Set([...O,...D]));V(ae),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ae)),$e({type:"success",text:`${D.length} modelo(s) indispon\xEDvel(is) foram desativados do cat\xE1logo local.`})},nd=D=>{let ae;O.includes(D)?ae=O.filter(Q=>Q!==D):ae=[...O,D],V(ae),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ae))},rd=D=>{const ae=new Set(Array.isArray(D)?D.filter(Boolean):Ra.map(ue=>ue.id));if(ae.size===0)return;const Q=O.filter(ue=>!ae.has(ue));V(Q),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Q)),$e({type:"success",text:`${ae.size} modelo(s) filtrado(s) ativados em massa.`})},id=D=>{const ae=(Array.isArray(D)?D:Ra.map(ue=>ue.id)).filter(Boolean);if(ae.length===0)return;const Q=Array.from(new Set([...O,...ae]));V(Q),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(Q)),$e({type:"info",text:`${ae.length} modelo(s) filtrado(s) desativados em massa.`})},ld=()=>{const D=S.map(Q=>Q.id).filter(Q=>{const ue=String(Q||"").toLowerCase();return ue.includes(":free")||ue.includes("-free")||ue.endsWith("free")});if(D.length===0)return;const ae=Array.from(new Set([...O,...D]));V(ae),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ae)),$e({type:"info",text:`${D.length} modelo(s) :free desativados em massa.`})},Gr=async()=>{var D,ae,Q,ue;da(!0),$e({type:"info",text:"Sincronizando grupos din\xE2micos e modelos validados com Goose e Pi..."});try{const we=await vo(t).catch(()=>({})),be=Object.values(js(te)),De={};for(const ze of te)De[ze.id]=ze.defaultKey||we[ze.id]||await sa(t,ze.id);De.nexusmind_openai&&!be.some(ze=>ze.id==="nexusmind_responses")&&(be.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:`${ia}/responses`,display_name:"NexusMind Responses",description:"OpenAI Responses API e WebSocket streaming via NexusMind",default_ctx:131072,default_out:8192,default_model:"gpt-5",pi_api:"openai-compatible",pi_baseUrl:`${ia}/responses`,platform:"openai",rate_multiplier:1,enabled:!0}),De.nexusmind_responses=De.nexusmind_openai);const nt=new Set,Ge=new Set;if(typeof((D=t?.host)==null?void 0:D.readFile)=="function")for(const ze of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const Ke=await t.host.readFile(ze);if(!Ke)continue;const ft=typeof Ke=="string"?Ke:new TextDecoder().decode(Ke),ca=JSON.parse(ft);if(Array.isArray(ca?.models)){for(const Ht of ca.models){const ja=String(Ht?.model||"").trim().toLowerCase();ja&&(Ht.policyState==="blocked"||Ht.online===!1?Ge.add(ja):Ht.evalApproved&&Ht.online&&nt.add(ja))}break}}catch{}const Ee=new Set(nt),We=new Set(Ge);for(const[ze,Ke]of Object.entries(Ae||{})){const ft=String(ze||"").trim().toLowerCase();ft&&(Ke!=null&&Ke.online&&Ke!=null&&Ke.toolCallOk?Ee.add(ft):Ke&&(!Ke.online||Ke.toolCallOk===!1)&&We.add(ft))}for(const[ze,Ke]of Object.entries(X||{})){const ft=String(ze||"").trim().toLowerCase();ft&&(Ke?.status==="ok"?Ee.add(ft):Ke?.status==="error"&&We.add(ft))}const xe={};for(const ze of be)xe[ze.id]=[];const Le=new Set;for(const ze of S)ze!=null&&ze.id&&Le.add(String(ze.id));for(const ze of Object.keys(Ae||{}))Le.add(ze);for(const ze of Object.keys(X||{}))Le.add(ze);for(const ze of nt){const Ke=((ae=S.find(ft=>String(ft?.id||"").toLowerCase()===ze))==null?void 0:ae.id)||ze;Le.add(Ke)}for(const ze of Le){if(!ze||O.includes(ze)||mt(ze))continue;const Ke=ze.toLowerCase();if(We.has(Ke))continue;const ft=S.find(Jt=>Jt?.id===ze)||{id:ze},ca=Kt(ft,le),Ht=ca[0];if(ua(ze,Ht,Z,O)==="blocked")continue;const ja=ca.some(Jt=>{var Kr;return((Kr=le[Jt])==null?void 0:Kr.platformKey)==="gemini"});if(!(Ee.size>0&&!Ee.has(Ke)&&!ja))for(const Jt of ca)xe[Jt]&&!xe[Jt].includes(ze)&&xe[Jt].push(ze)}for(const ze of be)(!xe[ze.id]||xe[ze.id].length===0)&&(xe[ze.id]=[ze.default_model]);let st={byModel:{},sampleSize:0};try{st=await Zt(t)}catch{}const Et=Gs({groupModelsMap:xe,groups:le,catalogModels:S,usageByModel:st.byModel,usageSampleSize:st.sampleSize,liveProbes:X,limit:sn}),_a=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify({effectiveKeys:De,providers:be,groupModels:xe,gooseModels:Et}))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;t.host&&t.host.spawn&&(await(await t.host.spawn("python",{args:[_a]})).exited,await Jr(t).catch(()=>{}));const bo=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});cn(bo),localStorage.setItem("nexusmind_last_sync_time",bo);const xo=S.filter(ze=>!O.includes(ze.id)).length,Vr=Object.values(Et).reduce((ze,Ke)=>ze+Ke.length,0);$e({type:"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${be.length} provedores)! Goose: ${Vr} modelos (top ${sn} por provedor). Pi: ${xo} ativos (${O.length} desativados expurgados).`});try{(ue=(Q=t?.notifications)==null?void 0:Q.notify)==null||ue.call(Q,{title:"NexusMind Gateway",body:`Sincronizado (${be.length} provedores): ${Vr} modelos no Goose e ${xo} ativos no Pi.`})}catch{}}catch(we){$e({type:"error",text:`Erro ao sincronizar com Buzz: ${we.message}`})}finally{da(!1)}};n.useMemo(()=>{const D={all:S.length};for(const ae of te)D[ae.id]=0;for(const ae of S){const Q=Kt(ae,le);for(const ue of Q)D[ue]=(D[ue]??0)+1}return D},[S,te,le]),n.useMemo(()=>{const D=S.filter(be=>!(lt!=="all"&&!Kt(be).includes(lt)));let ae=0,Q=0,ue=0,we=0;for(const be of D){const De=be.id||"";O.includes(De)?Q++:ae++;const nt=X[De];nt?.status==="ok"?ue++:nt?.status==="error"&&we++}return{all:D.length,active:ae,disabled:Q,online:ue,error:we}},[S,lt,O,X]);const Ra=n.useMemo(()=>S.filter(D=>{var ae;const Q=D.id||"",ue=Q.toLowerCase();if(lt!=="all"&&!Kt(D).includes(lt))return!1;const we=O.includes(Q),be=(ae=X[Q])==null?void 0:ae.status;return!(Me==="active"&&we||Me==="disabled"&&!we||Me==="online"&&be!=="ok"||Me==="error"&&be!=="error"||Ne&&!ue.includes(":free")&&!ue.includes("free")||Xe&&!ue.includes("reasoning")&&!ue.includes("think")&&!ue.includes("r1")&&!ue.includes("luna")||Tt.trim()&&!ue.includes(Tt.trim().toLowerCase()))}),[S,lt,Me,O,X,Ne,Xe,Tt]),pn=M===0?1:Math.max(1,Math.ceil(Ra.length/(M||15)));n.useEffect(()=>{me>pn&&_e(pn)},[pn,me]);const Wr=M===0?Ra:Ra.slice((me-1)*M,me*M);if(y){const D=()=>{var ae,Q;try{if((ae=t.navigation)!=null&&ae.open){t.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((Q=t.navigation)!=null&&Q.navigate){t.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},$r),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},Ba.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${En(T,x)} \xB7 ${T&&typeof T.balance=="number"?`$${T.balance.toFixed(2)}${f.status==="stale"?` (${Tn(f)})`:""}`:Tn(f)} \xB7 ${S.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:D},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:yo,disabled:ke},ke?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Gr,disabled:Qe},Qe?"Sincronizando...":"Sincronizar no Buzz")))}const sd=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},Ba.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Xs,disabled:k,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},Ba.plug({h:r,width:15,height:15}),k?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:Qs,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Ba.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:Zs,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Ba.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:B,onChange:D=>L(D.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Ys,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},$r),w?r("div",{className:"nm-container"},(()=>{const D=S.filter(Ge=>!O.includes(Ge.id)).length,ae=kl({activeModelsCount:D,agentsCount:zt,devShowcaseEnabled:J}),Q=vl({routerHealth:re,profileStatus:f.status,dashboardStatus:_.status,modelsCount:S.length}),ue=async()=>{try{if(t.host&&t.host.spawn){await t.host.spawn("open",{args:[Vo]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(Vo,"_blank")}catch{}},we=En(T,x),be=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:we},we,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:ed,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:ue,title:`Abrir recarga (${Vo})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Gr,disabled:Qe},Ba.sync({h:r,width:13,height:13}),Qe?"Sincronizando...":"Sincronizar modelos")),De=wa?r("div",{className:"nm-status-banner",role:"status","data-tone":wa.type==="success"?"ok":wa.type==="error"?"danger":"info"},r("span",null,wa.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>$e(null),"aria-label":"Fechar mensagem"},"\u2715")):null,nt=de==="overview"?r(ge,{token:h!=="connected"?h:"",loadToken:()=>za(t)}):de==="showcase"&&J?r(ye,{hostUI:Y}):de==="routing"?r(pe,{hostUI:Y,quarantinesCount:Object.keys(ne).length,rankingElement:r(Fe,{models:S,disabledModels:O,modelTests:X,onTestSingleModel:un,onNotify:$e,vipPolicy:Z,onSetModelAccessMode:Ft,onQuickProtectVips:ht,qualityBench:Ae,onUpdateQualityBench:Ve,quarantines:ne,hostUI:Y}),routerElement:r(K,{models:S,onNotify:$e,hostUI:Y}),autopilotElement:r(ce,{models:S,disabledModels:O,vipPolicy:Z,onUpdateVipPolicy:ot,autopilotCfg:$,onUpdateAutopilotCfg:Ge=>{j(Ge),_c(Ge)},quarantines:ne,onRefreshQuarantines:()=>Te(Bt()),qualityBench:Ae,onUpdateQualityBench:Ve,failoverLog:Be,onRefreshFailoverLog:()=>qe(no()),rankingSnapshot:it,onNotify:$e,hostUI:Y})}):de==="usage"?r(Ce,{token:h!=="connected"?h:"",loadToken:()=>za(t),hostUI:Y,onNotify:Ge=>$e({type:"info",text:Ge})}):de==="quality"?r(Re,{token:h!=="connected"?h:"",loadToken:()=>za(t),qualityBench:Ae,onNotify:$e,onMeasureNow:async Ge=>{const Ee=(it?.models||[]).filter(xe=>!xe.isDisabled).slice(0,8).map(xe=>({model:xe.model,group:le[xe.group]||te[0]}));if(Ee.length===0)return;Ge(`Medindo 0/${Ee.length}...`);const We=await Ha(t,Ee,(xe,Le)=>Ge(`Medindo ${xe}/${Le}...`));Ve(We),$e({type:"success",text:`Medi\xE7\xE3o conclu\xEDda para ${Ee.length} modelos.`})}}):de==="agents"?r(E,{models:S,disabledModels:O,modelTests:X,onNotify:$e,vipPolicy:Z,onToggleVipAgent:Pt,onFailoverAgent:Ge=>Je(Ge,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:ct,hostUI:Y,renderModelMark:(Ge,Ee)=>Ye(n,{model:Ge,groupId:Ee,size:16,hostUI:Y})}):r(at,{models:S,disabledModels:O,activeGroups:te,activeGroupsMap:le,isOfflineGroups:tt,getModelGroups:Kt,modelTests:X,modelQualifications:ee,qualityBench:Ae,quarantines:ne,vipPolicy:Z,usageByModelCache:He,loadingCatalog:ke,token:h!=="connected"?h:"",loadToken:()=>za(t),hostUI:Y,onToggleModel:nd,onTestSingleModel:un,onQualifySingleModel:jr,onSetModelAccessMode:Ft,onEnableFilteredBulk:rd,onDisableFilteredBulk:id,onDisableFreeBulk:ld,onBatchTestVisible:ad,onBatchQualifyVisible:td,onQuickProtectVips:ht,onBatchDisableUnavailable:od,onPullModels:yo});return yl(n,{title:"NexusMind",icon:"N",statusBadge:hl(n,Q),tabs:ae,activeTab:de,onTabChange:Ge=>fe(Ge),tabVariant:"navigation",tabsStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:be,banner:De,hostUI:Y,children:nt})})()):r("div",{className:"nm-container"},sd()))}t.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:Su,component:function(){return r(i,{isSettingsCard:!1})}}),t.settingsCards&&t.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const l=new Set,d=new Set,s=async(y,h,g,w)=>{const C=String(y||"").trim().toLowerCase();if(!(!C||d.has(C))){d.add(C);try{const f=Wo(),N=Xt(),_=Sa();let b=[],x=[];try{const F=localStorage.getItem("nexusmind_cached_models");F&&(b=JSON.parse(F));const q=localStorage.getItem("nexusmind_disabled_models");q&&(x=JSON.parse(q))}catch{}const A=await Zt(t).catch(()=>({byModel:{},sampleSize:0})),T=At(),k=Yt({catalogModels:b,groups:T,usageByModel:A.byModel,usageSampleSize:A.sampleSize,disabledModels:x,tier:"geral",policy:pa(),vipPolicy:N,qualityBench:_,quarantines:Bt()});await ro(t,T,{agentKeyOrName:y,errorText:h,httpStatus:w,trigger:g,rankingSnapshot:k,vipPolicy:N,qualityBench:_,disabledModels:x,wakeAfter:f.wakeOnFailover,notify:f.notifyOnFailover})}catch(f){console.warn("[NEXUSMIND] Falha no failover em background:",f)}finally{d.delete(C)}}},u=y=>{const h=y?.detail||y||{},g=h.agentKey||h.agente||h.agentName||h.agent_pubkey;if(!g)return;const w=Number(h.httpStatus??h.status??h.statusCode),C=Number.isFinite(w)&&w>=100&&w<=599?w:void 0;s(String(g),String(h.error||h.reason||"orgfy.failover.requested"),"orgfy_event",C)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",u);const y=t?.events||t?.bus;typeof y?.on=="function"&&y.on("orgfy.failover.requested",u)}catch{}let p=null;(()=>{p&&clearInterval(p);const y=Wo(),h=Math.max(5,y.pollIntervalSec||12)*1e3;p=setInterval(()=>{if(!Wo().enabled)return;const g=fl(t);for(const w of g)l.has(w.signature)||(l.add(w.signature),s(w.agentKey,w.errorText,"watchdog"))},h),typeof p?.unref=="function"&&p.unref()})(),typeof t?.on=="function"&&t.on("dispose",()=>{p&&(clearInterval(p),p=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",u);const y=t?.events||t?.bus;typeof y?.off=="function"&&y.off("orgfy.failover.requested",u)}catch{}});const m=async(y,h,g=1e4)=>{var w;if(!((w=t?.host)!=null&&w.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const C=performance.now(),f=await t.host.request({url:y,method:"GET",headers:{Authorization:`Bearer ${h}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:g}),N=Math.round(performance.now()-C);let _=null;try{_=f.body?JSON.parse(f.body):null}catch{_=null}return{status:f.status,body:f.body,json:_,latencyMs:N}},c=async(y=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return qt(t).getAccessToken({force:y})},v=async()=>{const y=qt(t);let h=await c(!1);if(!h)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:y.getState().expired?ta:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const g=async C=>{var f,N,_;const b=performance.now(),x=$t(C)?await Ut(t,{getToken:()=>C,sessionManager:y,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await va(t,{getToken:()=>C,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),A=Math.round(performance.now()-b);if(x.status==="live"&&x.data){const T=x.data,k=typeof T.balance=="number"?T.balance:null;return{status:k!==null?"active":"partial",source:x.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:A,balanceUsd:k,currency:"USD",accountHolder:T.username||T.email||null,role:T.role||null}}return{status:((f=x.error)==null?void 0:f.http_status)===401?"unauthorized":"error",httpStatus:((N=x.error)==null?void 0:N.http_status)??null,error:((_=x.error)==null?void 0:_.message)||"Erro ao consultar perfil"}};let w=await g(h);if(!$t(h)&&(!w||w.httpStatus===401)){const C=await c(!0);C&&C!==h&&(h=C,w=await g(h))}return w&&(w.status==="active"||w.status==="partial")?w:{status:"unavailable",source:"live_api_error",httpStatus:w?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:w?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((e=t.decisions)!=null&&e.registerProvider)try{const y=t.decisions.registerProvider(pi(t,At()));t.on&&typeof y=="function"&&t.on("dispose",()=>{try{y()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",y)}if((a=t.agents)!=null&&a.addInstructions)try{t.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",y)}if((o=t.agents)!=null&&o.addTool)try{t.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(y,h,g)=>{const w=g?.group||"all",C=At(),f=Object.entries(C).filter(([k,F])=>w==="all"||k===w||F.platformKey===w),N={},_=new Map;await Promise.all(f.map(async([k,F])=>{var q,I,B,L;const S=performance.now(),W=F.defaultKey||await sa(t,F.id||k);if(!W){N[k]={status:"disabled",reason:F.disabledReason||"Sem chave ativa configurada"};return}try{const O=await m(`${pt}/models`,W,1e4);if(O.status<200||O.status>=300){const X=((I=(q=O.json)==null?void 0:q.error)==null?void 0:I.message)||((B=O.json)==null?void 0:B.message)||`HTTP ${O.status}`;N[k]={status:"error",httpStatus:O.status,error:X,latencyMs:O.latencyMs};return}const V=Array.isArray((L=O.json)==null?void 0:L.data)?O.json.data:[];N[k]={status:"operational",httpStatus:O.status,latencyMs:O.latencyMs,totalModels:V.length};for(const X of V){const H=X?.id;if(!H)continue;const ee=_.get(H);ee?(ee.groups.includes(k)||ee.groups.push(k),ee.latencyMs=Math.min(ee.latencyMs,O.latencyMs)):_.set(H,{id:H,displayName:X.display_name||H,group:k,groups:[k],platform:F.platformKey,baseUrl:pt,status:"active",latencyMs:O.latencyMs,createdAt:X.created_at??X.created??null})}}catch(O){const V=Math.round(performance.now()-S);N[k]={status:"error",httpStatus:null,error:O?.message||String(O),latencyMs:V}}}));const b=Array.from(_.values()).sort((k,F)=>k.id.localeCompare(F.id)),x=Object.values(N),A=x.some(k=>k.status==="error"),T=x.length===0||x.every(k=>k.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:T?"error":A?"degraded":"operational",filter:w,totalGroups:f.length,groups:N,totalModels:b.length,models:b},null,2)}}),t.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(y,h)=>{const g=At(),w={};let C=0,f=0;const[,N]=await Promise.all([Promise.all(Object.entries(g).map(async([A,T])=>{var k,F,q,I;const B=performance.now(),L=T.defaultKey||await sa(t,T.id||A);if(!L){w[A]={groupName:T.groupName,platform:T.platformKey,status:"disabled",reason:T.disabledReason||"Sem chave ativa configurada"};return}try{const S=await m(`${pt}/models`,L,1e4);if(S.status>=200&&S.status<300){const W=Array.isArray((k=S.json)==null?void 0:k.data)?S.json.data.length:0;w[A]={groupName:T.groupName,platform:T.platformKey,status:"operational",httpStatus:S.status,latencyMs:S.latencyMs,activeModels:W,defaultModel:T.defaultModel},C+=S.latencyMs,f++}else{const W=((q=(F=S.json)==null?void 0:F.error)==null?void 0:q.message)||((I=S.json)==null?void 0:I.message)||`HTTP ${S.status}`;w[A]={groupName:T.groupName,platform:T.platformKey,status:"error",httpStatus:S.status,error:W,latencyMs:S.latencyMs}}}catch(S){const W=Math.round(performance.now()-B);w[A]={groupName:T.groupName,platform:T.platformKey,status:"offline",httpStatus:null,error:S?.message||String(S),latencyMs:W}}})),v()]),_=f>0,b=f>0?Math.round(C/f):null,x=f===Object.keys(g).length?"operational":f>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:_,status:x,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:b,activeGroupsCount:`${f}/${Object.keys(g).length}`,groups:w,syncedWithHarness:!0,quota:N},null,2)}}),t.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(y,h,g)=>{const w=await Va(t,At(),{tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free),avoid_free:g?.avoid_free!==!1,max_probes:typeof g?.max_probes=="number"?g.max_probes:void 0});return JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(y,h,g)=>{const w=await di(t,At(),{agente:String(g?.agente||""),tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free)});return JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(y,h,g)=>{const w=g?.tier||"geral",C=g?.avoid_free!==!1,f=Math.max(1,Math.min(50,Number(g?.limit||15))),N=await Zt(t),_={},b=At();if(g!=null&&g.live_probe){const k=await Va(t,b,{tier:w==="geral"?"tier2_balanced":w,avoid_free:C,max_probes:6});for(const F of k.ranking)_[F.model]={status:F.online?"ok":"error",latency:F.latencyMs??void 0,errorMsg:F.error}}let x=[];try{const k=localStorage.getItem("nexusmind_cached_models");k&&(x=JSON.parse(k))}catch{}const A=pa(),T=Yt({catalogModels:x,groups:b,usageByModel:N.byModel,usageSampleSize:N.sampleSize,liveProbes:_,tier:w,avoidFree:A.forceFree?!1:C,policy:A});return await bn(t,T),JSON.stringify({...T,models:T.models.slice(0,f)},null,2)}}),t.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(y,h,g)=>{const w=await Zt(t);let C=[];try{const A=localStorage.getItem("nexusmind_cached_models");A&&(C=JSON.parse(A))}catch{}const f=Xt(),N=Sa(),_=At(),b=Yt({catalogModels:C,groups:_,usageByModel:w.byModel,usageSampleSize:w.sampleSize,tier:"geral",policy:pa(),vipPolicy:f,qualityBench:N,quarantines:Bt()}),x=await ro(t,_,{agentKeyOrName:String(g?.agente||""),errorText:g!=null&&g.erro?String(g.erro):void 0,trigger:"tool",rankingSnapshot:b,vipPolicy:f,qualityBench:N,wakeAfter:g?.wake!==!1,notify:!0});return JSON.stringify(x,null,2)}}),t.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(y,h,g)=>{const w=At(),C=Object.values(w),f=w.nexusmind_openai||C[0]||dn.nexusmind_openai,N=(Array.isArray(g?.modelos)&&g.modelos.length>0?g.modelos.map(String):C.filter(b=>b.enabled!==!1).map(b=>b.defaultModel)).slice(0,8).map(b=>({model:b,group:w[Kt(b)[0]]||f})),_=await Ha(t,N);return JSON.stringify({tested:N.length,results:_},null,2)}}),t.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(y,h,g)=>{let w=Xt();return g?.action==="set_model_mode"&&g!=null&&g.model&&g!=null&&g.mode?(w=_o(w,String(g.model),g.mode),await Wa(t,w)):g?.action==="toggle_vip_agent"&&g!=null&&g.agent&&(w=So(w,String(g.agent)),await Wa(t,w)),JSON.stringify(w,null,2)}}),t.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(y,h,g)=>{const w=String(g?.action||"status");if(w==="reset_circuits")return JSON.stringify(await Hr(t),null,2);if(w==="metrics")return JSON.stringify(await Ga(t),null,2);const[C,f]=await Promise.all([ko(t),Ga(t)]);return JSON.stringify({health:C,metrics:f},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",y)}}export{La as ALL_USAGE_TREND_METRICS,Hs as ANTHROPIC_ONLY_CLAUDE,Js as ANTIGRAVITY_ONLY_CLAUDE,Ot as BRAND_DISPLAY_NAMES,dn as CANONICAL_GROUPS,jl as CHANNEL_MONITOR_CACHE_PREFIX,Rl as CHANNEL_MONITOR_DEFAULT_BASE_URL,Gl as CHANNEL_MONITOR_RANGES,Mo as DECISION_CONTEXT_MAX_CHARS,Ri as DEFAULT_ACCOUNT_LABEL,en as DEFAULT_MODELS_FILTER_STATE,tr as DEFAULT_PAGE_SIZE,Bi as DEFAULT_TOKEN_LIFETIME_SEC,bl as DEFAULT_WORKSPACE_SECTION,El as FILTER_BAR_CSS,zl as FILTER_SEARCH_DEBOUNCE_MS,ia as GATEWAY_ANTHROPIC_BASE_URL,Fr as GATEWAY_GEMINI_NATIVE_BASE_URL,pt as GATEWAY_OPENAI_BASE_URL,sn as GOOSE_MAX_MODELS_PER_GROUP,wu as GOOSE_SECRETS_MERGE_PY,Nn as HOST_UI_AUDIT,zo as ICON_ACTION_CSS,vi as LOCAL_ROUTER_BASE_URL,sc as MCP_EMPTY_HEALTH_MESSAGE,wt as MCP_SESSION_EXPIRED_MESSAGE,cs as MODELS_FILTERS_STORAGE_KEY,us as MODELS_METRICS_CACHE_TTL_MS,vs as MODELS_SORT_OPTIONS,xr as MODELS_TAB_BULK_ACTIONS,Ns as MODELS_TAB_CSS,Fo as NEXUSMIND_API_BASE_URL,qr as NEXUSMIND_AUTH_JSON_PATHS,zn as NEXUSMIND_CACHE_PREFIX,Wi as NEXUSMIND_MCP_API_URL,tc as NEXUSMIND_MCP_ENDPOINT,Vo as NEXUSMIND_RECHARGE_URL,$r as NEXUSMIND_THEME_CSS,qi as OAUTH_TOKEN_URL,Sn as OFFICIAL_ARTWORK,Cu as OFFICIAL_ENDPOINTS,jt as OVERVIEW_SEMANTIC_COLORS,is as OVERVIEW_TAB_CSS,Tl as PAGE_SIZE_OPTIONS,Us as PLATFORM_PRESENTATION_MAP,Ui as PROACTIVE_REFRESH_MARGIN_SEC,Ni as ROUTING_RANKING_CSS,Qo as ROUTING_SUBSECTIONS,mo as SEMANTIC_HEX_ALLOWLIST,ta as SESSION_EXPIRED_MESSAGE,Pn as SESSION_FILE_PATHS,Aa as SESSION_ID_PREFIX,ea as UNATTRIBUTED_AGENT,kr as USAGE_PERIOD_OPTIONS,Zr as VIP_TIER_GROUP_MAP,Or as accountGroupsToMap,fr as aggregateMoneyDistribution,Ya as aggregateUsageByAgent,Zi as aggregateUsageLogsByApiKey,Qi as aggregateUsageLogsByGroup,Xi as aggregateUsageLogsByModel,Mu as apply,di as applyBestModelToAgent,vn as applyQuickVipPreset,ai as applyVipLaddersToControlPlane,Rs as buildAccountGroupsFromApi,Ql as buildChannelModelMatrixGrid,Pa as buildChannelMonitorQuery,Ro as buildDailyUsageCacheKey,js as buildDynamicSyncProviders,ns as buildGroupHealthRows,Yt as buildModelRankingSnapshot,kl as buildV3ShellTabs,$l as buildVisiblePageNumbers,ma as classifyGatewayError,ws as classifyModelCostBucket,cu as clearModelsMetricsCache,mr as computeAverageDailySpend,gr as computeBalanceRunway,Il as computePagination,Za as computePercentile,rn as computePeriodDelta,ka as computeTodayDeltaVsAverage,yr as countActiveSecondaryFacets,an as countAgentsByModelFromSnapshot,Dn as createAccountSessionManager,ql as createAutopilotFailoverTabComponent,Al as createDevShowcaseTabComponent,In as createInitialResourceState,Bl as createLocalRouterTabComponent,zi as createModelRankingTabComponent,As as createModelsTabComponent,il as createNexusMindAgentsTabComponent,va as createNexusMindApiClient,pi as createNexusMindDecisionProvider,Ut as createNexusMindMcpClient,ds as createOverviewTabComponent,Zl as createQualityTabComponent,es as createRoutingTabComponent,er as createTrendAreaChartComponent,Ml as createTrendMultiplesChartComponent,qs as createUsageTabComponent,vl as deriveGatewayHealth,Bs as deriveProviderIdForGroup,Ma as detectHostBrandIcons,Bn as enumerateDateRange,ro as executeAgentFailover,eo as extractAccountIdentity,$n as extractAgentFromSessionId,Ka as extractHttpStatusFromText,Ls as extractModelStats,Es as extractTrendPoints,ti as extractVipLaddersFromControlPlane,ir as fetchChannelMonitorBundle,Wl as fetchChannelMonitorDimensions,Hl as fetchChannelMonitorErrors,Kl as fetchChannelMonitorMatrix,rr as fetchChannelMonitorModels,Vl as fetchChannelMonitorSnapshot,Tr as fetchUsageAboveFold,Ar as fetchUsageAboveFoldViaMcp,Ir as fetchUsageBelowFold,zr as fetchUsageBelowFoldViaMcp,hu as fetchUsageTabBundle,yu as fetchUsageTabBundleViaMcp,lr as formatAvailabilityPct,xa as formatBlockErrorMessage,Zo as formatCompactTokensPtBr,ba as formatCurrencyPtBr,Eo as formatDataAge,ur as formatDayMonthLongPtBr,sr as formatErrorRatePct,Jn as formatFailoverErrorDisplay,xs as formatHiddenDisabledNotice,Wt as formatIntegerPtBr,Mt as formatLatencyMs,Yo as formatLatencyPtBr,Xl as formatMatrixChannelLabel,bs as formatModelLatencyP50PtBr,ys as formatModelSpend30dPtBr,hs as formatModelUsageSubtext,co as formatPercentPtBr,ku as formatRateMultiplier,Xo as formatRelativeAge,Tn as formatResourceStatusLabel,xn as formatTelemetryErrorCause,Yi as formatTruncationNotice,_t as formatUsageCostUsd,uo as formatUsageCountPtBr,Is as formatUsageDateTimeShort,Sr as formatUsageDurationMs,vt as formatUsageErrorTag,Vt as formatUsageNumber,Cr as formatUsagePeriodLabelPtBr,Da as formatUsagePluralWord,Nt as formatUsageTokens,xl as formatUsdPtBr,qt as getAccountSessionManager,Ws as getActiveAccountGroups,At as getActiveGroupsMap,wi as getCachedOfficialBrandSvg,ua as getModelAccessMode,Kt as getModelGroups,br as getModelsMetricsCacheEntry,Lr as getOfflineFallbackGroups,Er as getPlatformPresentation,oo as getTodayDateKey,Fs as groupUsageErrorsByStatus,ms as hasActiveModelsFilters,Ks as hydrateCanonicalGroupKeys,xt as inferCanonicalGroupForModel,_u as inject,Nl as isDevShowcaseEnabled,Ao as isLocalRouterTierModel,Po as isMcpToken,ha as isMcpUnauthorizedError,Ei as isUsageLogError,Qt as isVipAgent,Dr as loadAccountGroups,ol as loadAgentUsage30dFromMcp,Zt as loadGatewayUsageByModel,tl as loadLocalGroupHealth,rs as loadOverviewData,za as loadPersistedAccountToken,Fl as loadPersistedFilters,Bt as loadQuarantines,ri as loadVipLaddersFromControlPlane,Xt as loadVipPolicy,qa as mapResourceStateToDataAge,Ps as mergeApiKeysWithUsage,Jl as mergeModelsWithQualityBench,Fa as nextTrendGradientId,Vi as normalizeMcpErrorMessage,go as normalizePlatformKey,pr as normalizeTrendPoints,Un as parseMcpToolResponse,oi as parseVipLadderInput,bn as persistModelRankingSnapshot,gl as pickFailoverCandidate,Ms as prepareModelsList,pl as quarantineModel,na as rateToPercent,vo as readAllLocalGroupKeys,Hi as readCachedDailyUsageCurve,Wc as readCachedOverviewSnapshot,Nr as readCachedUsageTabBundle,Ln as readPrivateSessionFile,Qn as releaseQuarantine,yl as renderAppShell,Sl as renderAreaChart,Ko as renderBarList,Ye as renderBrandIcon,Mn as renderDataAge,Ct as renderEmptyState,Ll as renderFilterBar,hl as renderGatewayHealthPill,dt as renderIconAction,Cn as renderIconActionGroup,Ho as renderKpiTile,$a as renderMetricChip,Ol as renderPaginationBar,Yl as renderRoutingSubnav,aa as renderSkeleton,_l as renderSparkline,wl as renderStatusBorder,Gi as resetAccountSessionManager,En as resolveAccountDisplayLabel,ga as resolveBrandFromModelOrPlatform,sa as resolveGroupKey,Io as resolveHostUI,Ts as resolveLocalTimezone,ks as resolveModelCostPerMillionUsd,_s as resolveModelQualityInfo,Ss as resolveModelRowStatus,_r as resolvePreviousUsagePeriodRange,hi as resolveQualityProbeEndpoint,on as resolveShortGroupLabel,Oa as resolveUsagePeriodRange,Ha as runBatchQualityBench,_n as runModelQualityProbe,Gn as runWithConcurrencyLimit,Ze as sanitizeDisplayModelName,ps as sanitizeModelsFilterState,Pl as savePersistedFilters,ii as saveVipLadderToControlPlane,Wa as saveVipPolicy,fl as scanLiveAgentErrors,No as scoreModelForTier,Rn as seedCachedDailyUsageCurve,Va as selectBestModelByTier,Gs as selectTopGooseModelsByGroup,Vs as setActiveAccountGroups,_o as setModelAccessMode,fs as setModelsMetricsCacheEntry,$t as shouldUseMcp,li as sliceDecisionContext,Pr as slugifyGroupSegment,wr as toggleUsageTrendMetric,So as toggleVipAgent,Ti as unwrapApiEnvelope,vr as wrapHostContextForChannelMonitor,cr as writeCachedOverviewSnapshot,Oo as writePrivateSessionData};
