const du="127.0.0.1",uu=`http://${du}:4199`,cu="~/.buzz/.scratch/router-telemetry.jsonl";function $t(a){if(!a)return null;try{return JSON.parse(a)}catch{return null}}async function yt(a,e){var t;if(!((t=a?.host)!=null&&t.spawn))throw new Error("ctx.host.spawn indispon\xEDvel neste runtime.");const o=["import os, sys, subprocess","script = os.path.expanduser('~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/local_router.py')",`cmd = [sys.executable, script] + ${JSON.stringify(e)}`,"res = subprocess.run(cmd, capture_output=True, text=True)","print(res.stdout or res.stderr)","sys.exit(res.returncode)"].join(`
`);let n="";const r=await a.host.spawn("python",{args:[o],onStdout:i=>{n+=i}});return{code:Number(await r.exited),stdout:n.trim()}}async function To(a){try{const{stdout:e}=await yt(a,["--health-json"]),t=$t(e),o=t?.body;return t!=null&&t.ok&&t?.status===200&&o!=null&&o.ok?{online:!0,service:o.service,version:o.version||"2.0",pid:o.pid,uptime_sec:o.uptime_sec,stats:o.stats,open_circuits:o.open_circuits||{},open_provider_circuits:o.open_provider_circuits||{},vip_sticky_policy:o.vip_sticky_policy,discovery_report:o.discovery_report||null,manualTierGroups:Array.isArray(o.manualTierGroups)?o.manualTierGroups:[],tierFallbackGroups:o.tierFallbackGroups||{}}:{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:t?.error||"Roteador local offline na porta 4199"}}catch(e){return{online:!1,open_circuits:{},open_provider_circuits:{},tierFallbackGroups:{},error:e?.message||"Roteador local offline na porta 4199"}}}async function Ya(a){var e;try{const{stdout:t}=await yt(a,["--metrics-json"]),o=$t(t),n=o?.body;if(o!=null&&o.ok&&o?.status===200&&n!=null&&n.ok)return{online:!0,window_size:Number(n.window_size||0),ok_count:Number(n.ok_count||0),failed_count:Number(n.failed_count||0),success_rate_pct:Number(n.success_rate_pct??100),hops_recovered:Number(n.hops_recovered||0),p50_latency_ms:Number(n.p50_latency_ms||0),by_tier:n.by_tier||{},by_model:n.by_model||{},absorbed_errors:n.absorbed_errors||{},open_circuits:n.open_circuits||{},open_provider_circuits:n.open_provider_circuits||{},recent_events:Array.isArray(n.recent_events)?n.recent_events:[]}}catch{}if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const t of[cu,"/Users/heltonfraga/.buzz/.scratch/router-telemetry.jsonl"])try{const o=await a.host.readFile(t);if(!o)continue;const n=(typeof o=="string"?o:new TextDecoder().decode(o)).split(`
`).filter(d=>d.trim().length>0).slice(-300),r=[];for(const d of n){const v=$t(d);v&&r.push(v)}const i=r.filter(d=>Number(d.status)===200).length,l=r.filter(d=>Number(d.status)===200&&Number(d.hop)>0).length,u=r.map(d=>Number(d.latency_ms||0)).filter(d=>d>0).sort((d,v)=>d-v),s=u.length>0?u[Math.floor(u.length/2)]:0,c={},p={},m={};for(const d of r){const v=String(d.requested_model||"unknown");if(c[v]=(c[v]||0)+1,d.actual_model){const y=`${d.actual_model} (${d.provider||"nexusmind"})`;p[y]=(p[y]||0)+1}for(const y of d.failed_attempts||[]){const f=`${y.model} HTTP ${y.status}`;m[f]=(m[f]||0)+1}}return{online:!1,window_size:r.length,ok_count:i,failed_count:r.length-i,success_rate_pct:r.length>0?Math.round(i/r.length*1e4)/100:100,hops_recovered:l,p50_latency_ms:s,by_tier:c,by_model:p,absorbed_errors:m,open_circuits:{},open_provider_circuits:{},recent_events:r.slice(-20).reverse()}}catch{}return{online:!1,window_size:0,ok_count:0,failed_count:0,success_rate_pct:100,hops_recovered:0,p50_latency_ms:0,by_tier:{},by_model:{},absorbed_errors:{},open_circuits:{},open_provider_circuits:{},recent_events:[]}}async function _i(a){try{const{stdout:e}=await yt(a,["--reset-circuits"]),t=$t(e),o=t?.body;return t!=null&&t.ok&&t?.status===200&&o!=null&&o.ok?{ok:!0,message:`Circuitos limpos: ${o.models_cleared??0} modelo(s) e ${o.providers_cleared??0} provedor(es).`}:{ok:!1,message:t?.error||"Falha ao limpar circuitos."}}catch(e){return{ok:!1,message:e?.message||"Roteador local n\xE3o respondeu."}}}async function pu(a){try{const{code:e}=await yt(a,["--start-daemon"]);if(e!==0)return{ok:!1,message:`Falha ao iniciar roteador (exit ${e}).`};await new Promise(o=>setTimeout(o,900));const t=await To(a);return t.online?{ok:!0,message:`Roteador Local v${t.version||"2.0"} ativo na porta 4199 (PID ${t.pid||"-"}).`}:{ok:!1,message:"Processo disparado, mas /health ainda n\xE3o respondeu. Verifique ~/.buzz/.scratch/local-router.log."}}catch(e){return{ok:!1,message:`Erro ao iniciar roteador: ${e?.message||String(e)}`}}}async function mu(a){try{const{code:e}=await yt(a,["--stop-daemon"]);return e===0?{ok:!0,message:"Roteador local parado."}:{ok:!1,message:`Falha ao parar roteador (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao parar roteador: ${e?.message||String(e)}`}}}async function Si(a){try{const{code:e,stdout:t}=await yt(a,["--register-provider"]);return e===0?{ok:!0,message:"Provedor nexusmind_router registrado no Goose e no Pi."}:{ok:!1,message:`Falha ao registrar provedor (exit ${e}): ${t.slice(0,140)}`}}catch(e){return{ok:!1,message:`Erro ao registrar provedor: ${e?.message||String(e)}`}}}async function gu(a,e={}){try{const t=["--discover-and-eval","--max-models",String(e.maxModels??80)];e.force&&t.push("--force");const{code:o,stdout:n}=await yt(a,t),r=$t(n);return o===0&&r!=null&&r.ok?{ok:!0,report:r,message:`Descoberta 4 APIs conclu\xEDda: ${r.totalCatalog4Apis??0} modelos no cat\xE1logo, ${r.activeCandidates??0} ativos, ${r.approvedCount??0} aprovados (${r.autoApprovedCount??0} Auto \xB7 ${r.vipApprovedCount??0} VIP).`}:{ok:!1,message:`Falha na descoberta/eval (exit ${o}): ${n.slice(0,140)}`}}catch(t){return{ok:!1,message:`Erro ao descobrir/testar modelos: ${t?.message||String(t)}`}}}async function fu(a){try{const{code:e,stdout:t}=await yt(a,["--install-launchagent"]),o=$t(t);return e===0&&o!=null&&o.ok?{ok:!0,message:o.loaded?`LaunchAgent instalado e ativo (${o.label}). Sobrevive a rein\xEDcios do Mac.`:`Plist gravado em ${o.plist_path}. Execute launchctl bootstrap se necess\xE1rio.`}:{ok:!1,message:`Falha ao instalar LaunchAgent (exit ${e}).`}}catch(e){return{ok:!1,message:`Erro ao instalar LaunchAgent: ${e?.message||String(e)}`}}}async function Ci(a,e){const t=Date.now();try{const{stdout:o}=await yt(a,["--probe-tier",e]),n=$t(o),r=n?.headers||{};return{tier:e,ok:!!(n!=null&&n.ok&&n?.status===200),status:Number(n?.status||0),actualModel:r["x-nexusmind-actual-model"]||null,provider:r["x-nexusmind-provider"]||null,hop:Number(r["x-nexusmind-fallback-hop"]||0),latencyMs:Number(n?.latency_ms||Date.now()-t),error:n!=null&&n.ok?void 0:String(n?.error||`HTTP ${n?.status||"ERR"}`).slice(0,140)}}catch(o){return{tier:e,ok:!1,status:0,actualModel:null,provider:null,hop:0,latencyMs:Date.now()-t,error:o?.message||"Falha de comunica\xE7\xE3o com roteador local"}}}async function vu(a,e){const t=Date.now(),{stdout:o}=await yt(a,["--probe-quality-tier",e]),n=$t(o);return!n||typeof n!="object"?{ok:!1,status:0,body:null,headers:{},latencyMs:Date.now()-t,error:o?o.slice(0,180):"Resposta inv\xE1lida do roteador local"}:{ok:!!(n.ok&&Number(n.status)>=200&&Number(n.status)<300),status:Number(n.status||0),body:n.body,headers:n.headers||{},latencyMs:Number(n.latency_ms||Date.now()-t),error:n.error?String(n.error):void 0}}async function Ni(a,e,t){try{const{code:o,stdout:n}=await yt(a,["--set-tier-ladder",e,JSON.stringify(t)]),r=$t(n);return o===0&&r!=null&&r.ok?{ok:!0,message:`Escada manual salva para ${e} (${t.length} modelo${t.length===1?"":"s"}). Roteador atualizado ao vivo.`}:{ok:!1,message:r?.error||`Falha ao salvar escada (exit ${o}): ${n.slice(0,140)}`}}catch(o){return{ok:!1,message:`Erro ao salvar escada manual: ${o?.message||String(o)}`}}}async function hu(a,e){try{const{code:t,stdout:o}=await yt(a,["--clear-tier-ladder",e]),n=$t(o);return t===0&&n!=null&&n.ok?{ok:!0,message:`Tier ${e} restaurado para ordena\xE7\xE3o autom\xE1tica.`}:{ok:!1,message:n?.error||`Falha ao restaurar tier (exit ${t}).`}}catch(t){return{ok:!1,message:`Erro ao restaurar tier: ${t?.message||String(t)}`}}}async function yu(a,e,t){try{const{code:o,stdout:n}=await yt(a,["--qualify-model",e,t]),r=$t(n);return o===0&&r!=null&&r.ok?{ok:!0,model:String(r.model||e),provider:String(r.provider||t),online:!!r.online,toolCallOk:!!r.toolCallOk,schemaFidelity:Number(r.schemaFidelity||0),evalApproved:!!r.evalApproved,evalScore:Number(r.evalScore||0),tierScores:r.tierScores||{},latencyMs:typeof r.latencyMs=="number"?r.latencyMs:null,policyState:r.policyState,qualifiedTiers:Array.isArray(r.qualifiedTiers)?r.qualifiedTiers:[],error:r.error||null,testedAt:r.testedAt}:{ok:!1,model:e,provider:t,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:r?.error||`Falha na qualifica\xE7\xE3o (exit ${o}): ${n.slice(0,120)}`}}catch(o){return{ok:!1,model:e,provider:t,online:!1,toolCallOk:!1,schemaFidelity:0,evalApproved:!1,evalScore:0,latencyMs:null,qualifiedTiers:[],error:o?.message||"Erro ao executar teste de qualifica\xE7\xE3o"}}}const Mi={"tier/vip-iris":"group/vip-iris","tier/diretoria":"group/vip-leadership"},Ai=["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"],zi="nexusmind_vip_policy_v1",bu="/Users/heltonfraga/.buzz/.scratch/nexusmind-routing-policy.json",Pn=["gpt-6.1-terra","claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","claude-opus-4-6-thinking","claude-opus-5-5"],Io=["OrgFy Iris","OrgFy Bento","Conselho *"],Tn=["claude-sonnet-4-6","claude-sonnet-5-5","claude-opus-4-6","gpt-6.1-terra"],In={version:1,vipModels:[...Pn],blockedModels:[],vipAgentPatterns:[...Io],vipFallbackChain:[...Tn],autoProtectAnthropic:!0,explicitAutoOverrides:[]};function bt(a){return String(a||"").trim().toLowerCase()}function it(a){const e=new Set,t=[];for(const o of a){const n=String(o||"").trim();if(!n)continue;const r=n.toLowerCase();e.has(r)||(e.add(r),t.push(n))}return t}function xu(a,e){const t=bt(a);return t?e==="nexusmind_anthropic"?!0:t==="gpt-6.1-terra"||t.startsWith("claude-opus")||t.startsWith("claude-sonnet-5")||t==="claude-sonnet-4-6"||t.startsWith("gpt-6")||t.startsWith("gpt-5"):!1}function Xt(){var a,e,t,o;try{const n=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,zi);if(!n){const i=[];try{const l=(o=(t=globalThis?.localStorage)==null?void 0:t.getItem)==null?void 0:o.call(t,"nexusmind_routing_policy");if(l){const u=JSON.parse(l);Array.isArray(u?.autoAssignBlocked)&&i.push(...u.autoAssignBlocked.map(String))}}catch{}return{...In,blockedModels:it(i)}}const r=JSON.parse(n);return{version:1,vipModels:Array.isArray(r?.vipModels)?it(r.vipModels):[...Pn],blockedModels:Array.isArray(r?.blockedModels)?it(r.blockedModels):[],vipAgentPatterns:Array.isArray(r?.vipAgentPatterns)&&r.vipAgentPatterns.length>0?it([...r.vipAgentPatterns,"OrgFy Bento"]):[...Io],vipFallbackChain:Array.isArray(r?.vipFallbackChain)&&r.vipFallbackChain.length>0?it(r.vipFallbackChain):[...Tn],autoProtectAnthropic:r?.autoProtectAnthropic!==!1,explicitAutoOverrides:Array.isArray(r?.explicitAutoOverrides)?it(r.explicitAutoOverrides):[]}}catch{return{...In}}}async function eo(a,e,t){var o,n,r,i;const l={version:1,vipModels:it(e.vipModels||[]),blockedModels:it(e.blockedModels||[]),vipAgentPatterns:it(e.vipAgentPatterns||Io),vipFallbackChain:it(e.vipFallbackChain||Tn),autoProtectAnthropic:e.autoProtectAnthropic!==!1,explicitAutoOverrides:it(e.explicitAutoOverrides||[])};let u=Array.isArray(t)?it(t):[];if(!Array.isArray(t))try{const d=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_disabled_models");if(d){const v=JSON.parse(d);Array.isArray(v)&&(u=it(v.map(String)))}}catch{}try{(i=(r=globalThis?.localStorage)==null?void 0:r.setItem)==null||i.call(r,zi,JSON.stringify(l))}catch{}const s={updatedAt:new Date().toISOString(),vipModels:l.vipModels,blockedModels:it([...l.blockedModels,...u]),disabledModels:u,vipPolicy:l},c=JSON.stringify(s,null,2)+`
`,p=a?.host;let m=!1;if(typeof p?.writeFile=="function")try{await p.writeFile(bu,c),m=!0}catch{}if(!m&&typeof p?.spawn=="function")try{const d=["import os","path = os.path.expanduser('~/.buzz/.scratch/nexusmind-routing-policy.json')","os.makedirs(os.path.dirname(path), exist_ok=True)",`data = ${JSON.stringify(c)}`,"tmp = path + '.tmp'","with open(tmp, 'w', encoding='utf-8') as f: f.write(data)","os.replace(tmp, path)"].join(`
`);await(await p.spawn("python",{args:[d]})).exited}catch{}}function Zt(a,e=In){const t=bt(a);if(!t)return!1;for(const o of e.vipAgentPatterns||Io){const n=bt(o);if(n){if(n.endsWith("*")){const r=n.slice(0,-1).trim();if(r&&(t.startsWith(r)||t.includes(r)))return!0}else if(t===n||t.includes(n))return!0}}return!1}function za(a,e,t,o){const n=bt(a);return!n||(o||[]).some(r=>bt(r)===n)||(t.blockedModels||[]).some(r=>bt(r)===n)?"blocked":(t.explicitAutoOverrides||[]).some(r=>bt(r)===n)?"auto":(t.vipModels||[]).some(r=>bt(r)===n)||t.autoProtectAnthropic&&e==="nexusmind_anthropic"?"vip":"auto"}function Lo(a,e,t){const o=bt(e),n=u=>(u||[]).filter(s=>bt(s)!==o),r=n(a.vipModels),i=n(a.blockedModels),l=n(a.explicitAutoOverrides);return t==="vip"?r.push(e):t==="blocked"?i.push(e):l.push(e),{...a,vipModels:it(r),blockedModels:it(i),explicitAutoOverrides:it(l)}}function Ln(a,e){let t={...a,autoProtectAnthropic:!0,vipModels:it([...a.vipModels,...Pn])};for(const o of e||[])xu(o.id,o.primaryGroup)&&(t=Lo(t,o.id,"vip"));return t}function Eo(a,e){const t=String(e||"").trim();if(!t)return a;const o=bt(t);return(a.vipAgentPatterns||[]).some(n=>bt(n)===o)?{...a,vipAgentPatterns:a.vipAgentPatterns.filter(n=>bt(n)!==o)}:{...a,vipAgentPatterns:it([...a.vipAgentPatterns,t])}}function Oo(a){if(!Array.isArray(a))return[];const e=new Set,t=[];for(const o of a){if(!o||typeof o!="object")continue;const n=String(o.model||"").trim(),r=String(o.provider||"").trim()||"nexusmind_openai";if(!n)continue;const i=`${n.toLowerCase()}::${r.toLowerCase()}`;e.has(i)||(e.add(i),t.push({model:n,provider:r,...typeof o.score=="number"?{score:o.score}:{},...typeof o.manual=="boolean"?{manual:o.manual}:{}}))}return t}function $i(a){const e=(a&&typeof a=="object"?a.tierFallbackGroups:null)||{};return{"tier/vip-iris":Oo(e["group/vip-iris"]),"tier/diretoria":Oo(e["group/vip-leadership"]),manualTierGroups:Array.isArray(a?.manualTierGroups)?a.manualTierGroups.map(String):[],updatedAt:typeof a?.updatedAt=="string"?a.updatedAt:void 0}}function Pi(a,e,t){const o=a&&typeof a=="object"?{...a}:{},n=o.tierFallbackGroups&&typeof o.tierFallbackGroups=="object"?{...o.tierFallbackGroups}:{},r=Oo(t).map(l=>({...l,manual:!0}));n[e]=r;const i=new Set(Array.isArray(o.manualTierGroups)?o.manualTierGroups.map(String):[]);return i.add(e),{...o,updatedAt:new Date().toISOString(),manualTierGroups:Array.from(i),tierFallbackGroups:n}}function Ti(a,e){const t=String(a||"").split(/[,\n]+/).map(r=>r.trim()).filter(Boolean),o=new Set,n=[];for(const r of t){let i=r,l="";const u=r.match(/^(.+?)\s*\(([^)]+)\)\s*$/);if(u)i=u[1].trim(),l=u[2].trim();else if(r.includes("@")&&!r.startsWith("@")){const[c,p]=r.split("@",2);i=c.trim(),l=p.trim()}if(!i)continue;l||(l=String(e(i)||"nexusmind_openai").trim()),l.startsWith("nexusmind_")||(l=`nexusmind_${l}`);const s=i.toLowerCase();o.has(s)||(o.add(s),n.push({model:i,provider:l,manual:!0}))}return n}async function Ii(a){const e=a?.host;if(typeof e?.readFile=="function")for(const t of Ai)try{const o=await e.readFile(t);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return r}catch{}if(typeof e?.spawn=="function")try{const t=["import os","p = os.path.expanduser('~/.buzz/.scratch/model-control-plane.json')","print(open(p, 'r', encoding='utf-8').read()) if os.path.exists(p) else print('')"].join(`
`);let o="";await(await e.spawn("python",{args:[t],onStdout:r=>{o+=r}})).exited;const n=o.trim();if(n){const r=JSON.parse(n);if(r&&typeof r=="object")return r}}catch{}return null}async function Li(a){const e=await Ii(a);return e?$i(e):null}async function Ei(a,e,t){const o=Mi[e],n=Oo(t).map(i=>({model:i.model,provider:i.provider}));if(n.length===0)return{ok:!1,message:`Informe ao menos 1 modelo para ${e}.`,groupKey:o};const r=a?.host;if(typeof r?.spawn=="function"){const i=await Ni(a,o,n);return{ok:i.ok,message:i.message,groupKey:o}}if(typeof r?.writeFile=="function")try{const i=await Ii(a)||{},l=Pi(i,o,n);return await r.writeFile(Ai[1],JSON.stringify(l,null,2)+`
`),{ok:!0,message:`Escada ${e} (${o}) gravada em model-control-plane.json (${n.length} modelos).`,groupKey:o}}catch(i){return{ok:!1,message:`Erro ao gravar model-control-plane.json: ${i?.message||i}`,groupKey:o}}return{ok:!1,message:"Host indispon\xEDvel para gravar model-control-plane.json.",groupKey:o}}const Fo=48e3;function Oi(a,e=Fo){const t=String(a??""),o=Math.max(256,Math.floor(Number(e)||Fo));if(t.length<=o)return t;const n=m=>`

[... ${m} caracteres centrais omitidos para respeitar o limite de ${o} chars ...]

`,r=n(t.length),i=Math.max(64,o-r.length),l=Math.floor(i*.4),u=i-l,s=Math.max(0,t.length-l-u),c=n(s),p=t.slice(0,l)+c+t.slice(t.length-u);return p.length<=o?p:p.slice(0,o)}function Ft(a){const e=String(a||"").trim().toLowerCase();return e.includes(":free")||e.includes("-free")||e.includes("/free")||e.endsWith("free")||e.startsWith("pol/")||e.startsWith("pollinations/")}function ut(a){const e=String(a||"").trim().toLowerCase();return e?e==="haiku"||e==="flash"||e==="nex-n2-pro"||e==="grok-4.5"||e==="grok-4.5-latest"||e.startsWith("pol/")||e.startsWith("pollinations/")||e.includes("pol/community/")||e.includes("pollinations/community/")||e.includes("gemini-3.8-flash-medium")||e.includes("gemini-4-hydrogen-medium")||e.includes("mistral-large-4-1t-a52b")||e.includes("gemini-3-pro-low")||e.includes("gemini-3-pro-high")||e.includes("claude-sonnet-5-5")||e.includes("claude-opus-5-5")||e.includes("minimax-m3.1-flash")||e.startsWith("auto/")||e.includes("tab_flash")||e.includes("tab_jump")||e.includes("autocomplete")||e.includes("fim-")||e.includes("embedding")||e.includes("rerank")||e.includes("whisper")||e.includes("tts")||e.includes("imagen")||e.includes("-image")||e.includes("dall-e")||e.includes("moderation")||e.includes("safety-guard")||e.endsWith(":batch"):!0}function Do(a,e){const t=String(a||"").toLowerCase();let o=55,n=50;return/(opus|gpt-5|gpt-6|claude-sonnet-5|claude-opus-5|gemini-3\.?5?-pro|gemini-2\.5-pro|grok-4\.5)/.test(t)?o=92:/(claude-sonnet-4-6|sonnet|deepseek-r1|deepseek-v3|qwen3-coder|mistral-large|grok-4|codestral)/.test(t)?o=84:/(gemini-3\.8-flash|gemini-2\.5-flash|haiku|flash|devstral|nemotron|kimi)/.test(t)?o=74:/(mini|lite|nano|8b|7b|3b)/.test(t)&&(o=58),e==="decision"||e==="tier1_fast"?/(flash|haiku|mini|fast|lite|gemma|devstral)/.test(t)?n=95:/(sonnet|mistral-large)/.test(t)?n=70:/(opus|thinking|r1)/.test(t)&&(n=35):e==="tier2_balanced"?/(claude-sonnet-4-6|sonnet|mistral-large|gemini-3\.8-flash-medium|grok-4|qwen3-coder)/.test(t)?n=95:/(pro|opus|flash)/.test(t)&&(n=75):e==="tier3_frontier"?/(opus|gpt-5|gpt-6|claude-sonnet-5|gemini-3\.?5?-pro|grok-4\.5)/.test(t)?n=98:/(sonnet-4-6|thinking|reasoning|mistral-large)/.test(t)?n=82:/(nano|tiny|mini|lite)/.test(t)&&(n=25):e==="reasoning"&&(/(thinking|reasoning|r1|opus-4-6|opus-5|o3|gpt-5)/.test(t)?n=98:/(sonnet|pro|grok-4)/.test(t)&&(n=75)),{capability:o,tierMatch:n}}function ku(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,"nexusmind_disabled_models");if(!t)return new Set;const o=JSON.parse(t);return Array.isArray(o)?new Set(o.map(n=>String(n))):new Set}catch{return new Set}}async function Fi(a,e,t){const o=a?.host;if(typeof o?.request!="function")return{online:!1,latencyMs:null,error:"ctx.host.request indispon\xEDvel"};const n=t.platformKey==="anthropic"||t.id==="nexusmind_anthropic",r=n?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",i=n?{"x-api-key":t.defaultKey,Authorization:`Bearer ${t.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"}:{Authorization:`Bearer ${t.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindRouter"},l=Date.now();try{const u=n?{model:e,messages:[{role:"user",content:"ok"}],max_tokens:16,tools:[{name:"ping",description:"healthcheck",input_schema:{type:"object",properties:{}}}]}:{model:e,messages:[{role:"user",content:"ok"}],max_tokens:5,tools:[{type:"function",function:{name:"ping",description:"healthcheck",parameters:{type:"object",properties:{}}}}]},s=await o.request({url:r,method:"POST",headers:i,body:JSON.stringify(u),timeoutMs:9e3}),c=Date.now()-l;return s?.status>=200&&s?.status<300?{online:!0,latencyMs:c}:{online:!1,latencyMs:c,error:`HTTP ${s?.status??"err"}`}}catch(u){return{online:!1,latencyMs:Date.now()-l,error:String(u?.message||u).slice(0,100)}}}async function to(a,e,t={}){var o,n;const r=t.tier||"tier2_balanced";let i={};try{const h=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_routing_policy");h&&(i=JSON.parse(h)||{})}catch{}const l=!!t.is_vip,u=l?!1:t.prefer_free!==void 0?!!t.prefer_free:!!i.forceFree,s=l?!0:t.avoid_free!==!1&&!u,c=Math.max(1,Math.min(8,Number(t.max_probes||5))),p=ku(),m=new Set((i.autoAssignBlocked||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean)),d=new Set([...(t.exclude_models||[]).map(h=>String(h||"").trim().toLowerCase()).filter(Boolean),...m]),v=a?.host,y=new Map;if(typeof v?.request=="function"&&await Promise.all(Object.values(e).filter(h=>!!h.defaultKey).map(async h=>{try{const S=await v.request({url:"https://api.nexusmind.digital/v1/models",method:"GET",headers:{Authorization:`Bearer ${h.defaultKey}`,"User-Agent":"BuzzDesktop/NexusMindRouter"},timeoutMs:8e3});if(S?.status>=200&&S?.status<300&&S!=null&&S.body){const b=JSON.parse(S.body);for(const w of Array.isArray(b?.data)?b.data:[]){const x=String(w?.id||"").trim();!x||ut(x)||p.has(x)||d.has(x.toLowerCase())||y.has(x)||y.set(x,{id:x,group:h})}}}catch{}})),y.size===0)for(const h of Object.values(e))!p.has(h.defaultModel)&&!d.has(h.defaultModel.toLowerCase())&&y.set(h.defaultModel,{id:h.defaultModel,group:h});let f=Array.from(y.values());if(u){const h=f.filter(S=>Ft(S.id));h.length>0&&(f=h)}else if(s){const h=f.filter(S=>!Ft(S.id));h.length>0&&(f=h)}const g=f.map(h=>{const{capability:S,tierMatch:b}=Do(h.id,r),w=b*.65+S*.35;return{...h,capability:S,tierMatch:b,preScore:w}}).sort((h,S)=>S.preScore-h.preScore).slice(0,c),k=await Promise.all(g.map(async h=>{const S=await Fi(a,h.id,h.group),b=r==="decision"||r==="tier1_fast"?8:3.5,w=S.latencyMs!==null?Math.min(35,S.latencyMs/1e3*b):35,x=S.online?Number((h.preScore-w).toFixed(2)):-1;return{model:h.id,group:h.group.id,platform:h.group.platformKey,tierMatch:h.tierMatch,capabilityScore:h.capability,latencyMs:S.latencyMs,combinedScore:x,online:S.online,isFree:Ft(h.id),error:S.error}}));k.sort((h,S)=>h.online!==S.online?h.online?-1:1:S.combinedScore!==h.combinedScore?S.combinedScore-h.combinedScore:(h.latencyMs??999999)-(S.latencyMs??999999));const _=k.find(h=>h.online)||null;return{ok:!!_,tier:r,selectedModel:_?.model||null,selectedGroup:_?.group||null,selectedPlatform:_?.platform||null,selectedLatencyMs:_?.latencyMs??null,selectedScore:_?.combinedScore??null,candidatesTested:k.length,ranking:k,message:_?`Melhor modelo para '${r}': ${_.model} (${_.group}, ${_.latencyMs}ms, score ${_.combinedScore}).`:`Nenhum dos ${k.length} modelos testados respondeu HTTP 200 para '${r}'.`}}async function Di(a,e,t){var o,n,r;const i=t.is_vip??Zt(t.agente,Xt()),l=await to(a,e,{...t,is_vip:i});if(!l.ok||!l.selectedModel)return{...l,applied:!1,agentKey:null,previousModel:null};const u=a?.agents,s=((o=u?.snapshot)==null?void 0:o.call(u))||{},c=[...s.running||[],...s.agents||[]],p=String(t.agente||"").trim().toLowerCase(),m=c.find(y=>String(y?.key||"").toLowerCase()===p||String(y?.name||"").toLowerCase()===p||String(y?.name||"").toLowerCase().includes(p));if(!m||typeof u?.save!="function")return{...l,applied:!1,agentKey:m?.key||null,previousModel:((n=m?.config)==null?void 0:n.model)||null,message:`${l.message} (Agente '${t.agente}' n\xE3o encontrado ou ctx.agents.save indispon\xEDvel).`};const d=((r=m?.config)==null?void 0:r.model)||null,v={...m.config&&typeof m.config=="object"?m.config:{},model:l.selectedModel,provider:l.selectedGroup||"nexusmind_antigravity"};return await u.save(m.key,{config:v}),{...l,applied:!0,agentKey:m.key,previousModel:d,message:`Agente '${m.name||m.key}' atualizado de '${d||"padr\xE3o"}' para '${l.selectedModel}' (${l.selectedGroup}, ${l.selectedLatencyMs}ms).`}}const qi="nexusmind_decisions_config_v1",wu="/Users/heltonfraga/.buzz/.scratch/nexusmind-decisions-config.json";function En(a){var e,t;const o={primaryModel:"claude-sonnet-4-6",fallbackModels:["claude-sonnet-5-5","gemini-2.5-flash","gemini-3.8-flash-medium"],autoRankFallback:!0};try{const n=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,qi);if(!n)return o;const r=JSON.parse(n),i=String(r?.primaryModel||"").trim(),l=i&&!ut(i)?i:o.primaryModel,u=Array.isArray(r?.fallbackModels)?r.fallbackModels.map(p=>String(p||"").trim()).filter(p=>!!p&&!ut(p)&&p!=="gpt-6.1-terra"&&p!=="grok-4.1-fast"):[],s=u.length>0?u:o.fallbackModels,c=r?.autoRankFallback!==!1;return{primaryModel:l,fallbackModels:s,autoRankFallback:c}}catch{return o}}function _u(a,e){var t,o;try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,qi,JSON.stringify(e))}catch{}try{const n=a?.host;typeof n?.writeFile=="function"&&n.writeFile(wu,JSON.stringify(e,null,2))}catch{}}function Ui(a,e,t){const o=String(a||"").toLowerCase(),n=Object.values(e),r=i=>n.find(l=>l.platformKey===i&&l.defaultKey)||n.find(l=>l.platformKey===i);if(o.includes("grok")){const i=e.nexusmind_grok||r("grok");if(i)return i}if(o.includes("claude")){const i=e.nexusmind_anthropic||r("anthropic");if(i)return i}if(o.includes("antigravity")||o.includes("thinking")||o.includes("-high")||o.includes("-medium")||o.includes("-low")){const i=e.nexusmind_antigravity||r("antigravity");if(i)return i}if(o.includes("gemini")){const i=e.nexusmind_gemini||r("gemini")||e.nexusmind_antigravity||r("antigravity");if(i)return i}return e.nexusmind_openai?e.nexusmind_openai:n.find(i=>!!i.defaultKey)||t}function Su(a){var e,t,o,n;const r=new Set;for(const i of Object.values(a))i!=null&&i.defaultModel&&!ut(i.defaultModel)&&r.add(i.defaultModel);for(const i of["gemini-2.5-flash","gemini-3.8-flash-medium","claude-sonnet-4-6","claude-sonnet-5-5"])r.add(i);try{const i=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,"nexusmind_model_ranking");if(i){const l=JSON.parse(i);for(const u of Array.isArray(l?.models)?l.models:[])u!=null&&u.model&&!ut(u.model)&&u?.online!==!1&&!(u!=null&&u.isDisabled)&&!Ft(u.model)&&r.add(String(u.model))}}catch{}try{const i=(n=(o=globalThis?.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,"nexusmind_cached_models");if(i){const l=JSON.parse(i);for(const u of Array.isArray(l)?l:[])u!=null&&u.id&&!ut(u.id)&&!Ft(u.id)&&r.add(String(u.id))}}catch{}return Array.from(r)}function Cu(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,"nexusmind_model_ranking");if(!t)return[];const o=JSON.parse(t);return Array.isArray(o?.models)?o.models.filter(n=>n?.model&&n?.online!==!1&&!(n!=null&&n.isDisabled)&&!Ft(n.model)).slice(0,6).map(n=>String(n.model)):[]}catch{return[]}}function Ri(a,e){const t=e.nexusmind_antigravity||Object.values(e)[0],o=t?.defaultModel||"gemini-3.8-flash-medium",n=new Set,r=()=>{for(const u of Array.from(n))try{u()}catch{}},i=a?.react,l=i!=null&&i.createElement?function(){const u=i.createElement,[s,c]=i.useState(()=>En()),[p,m]=i.useState(()=>En().fallbackModels.join(", ")),[d,v]=i.useState(""),[y,f]=i.useState({busy:!1,text:""}),g=i.useMemo(()=>Su(e),[]),k=(w,x)=>{c(w),m(w.fallbackModels.join(", ")),_u(a,w),r(),v(x)},_=()=>{const w=String(s.primaryModel||"").trim()||o,x=p.split(/[,\n]+/).map(N=>N.trim()).filter(N=>!!N&&N.toLowerCase()!==w.toLowerCase());k({primaryModel:w,fallbackModels:Array.from(new Set(x)),autoRankFallback:s.autoRankFallback},`Salvo: ${w} (+ ${x.length} fallback${x.length===1?"":"s"})`)},h=async()=>{f({busy:!0,text:"Testando modelos mais r\xE1pidos no NexusMind..."});try{const w=await to(a,e,{tier:"decision",max_probes:5});if(w.ok&&w.selectedModel){const x=w.ranking.filter(M=>M.online&&M.model!==w.selectedModel).map(M=>M.model),N=Array.from(new Set([...x,...s.fallbackModels])).filter(M=>M!==w.selectedModel);k({primaryModel:w.selectedModel,fallbackModels:N.slice(0,5),autoRankFallback:!0},`Auto-selecionado: ${w.selectedModel} (${w.selectedLatencyMs}ms)`),f({busy:!1,ok:!0,text:`Online: ${w.selectedModel} (${w.selectedLatencyMs}ms)`})}else f({busy:!1,ok:!1,text:w.message})}catch(w){f({busy:!1,ok:!1,text:`Erro ao testar: ${w?.message||w}`})}},S=async()=>{const w=String(s.primaryModel||"").trim()||o,x=Ui(w,e,t);f({busy:!0,text:`Pingando ${w} via ${x.id}...`});const N=await Fi(a,w,x);f({busy:!1,ok:N.online,text:N.online?`OK \xB7 ${w} respondeu em ${N.latencyMs}ms (${x.id})`:`FALHA \xB7 ${w} (${N.error||"indispon\xEDvel"}) \u2014 failover autom\xE1tico entrar\xE1 em a\xE7\xE3o se ocorrer em produ\xE7\xE3o.`})},b={width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(0,0,0,0.28)",color:"#f3f4f6",fontSize:"12px",fontFamily:"monospace"};return u("div",{style:{display:"flex",flexDirection:"column",gap:"12px",padding:"14px",borderRadius:"10px",border:"1px solid rgba(255,255,255,0.12)",backgroundColor:"rgba(255,255,255,0.03)",maxWidth:"560px",width:"100%",boxSizing:"border-box"}},u("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},u("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Modelo Principal (Customiz\xE1vel)"),u("input",{type:"text",value:s.primaryModel,placeholder:"Ex.: gemini-3.8-flash-medium, gpt-6.1-terra, claude-sonnet-5-5",onChange:w=>{v(""),c({...s,primaryModel:w.target.value})},style:b}),u("select",{value:g.includes(s.primaryModel)?s.primaryModel:"",onChange:w=>{w.target.value&&(v(""),c({...s,primaryModel:w.target.value}))},style:{...b,cursor:"pointer"}},u("option",{value:""},"\u2014 Escolher da lista do NexusMind Gateway \u2014"),...g.map(w=>u("option",{key:w,value:w},w)))),u("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},u("label",{style:{fontSize:"12px",fontWeight:"600",color:"#e5e7eb"}},"Cadeia de Fallback Autom\xE1tico (separados por v\xEDrgula)"),u("input",{type:"text",value:p,placeholder:"gpt-6.1-terra, claude-sonnet-5-5, grok-4.1-fast",onChange:w=>{v(""),m(w.target.value)},style:b})),u("label",{style:{display:"flex",alignItems:"center",gap:"8px",fontSize:"12px",color:"#cbd5e1",cursor:"pointer"}},u("input",{type:"checkbox",checked:s.autoRankFallback,onChange:w=>{v(""),c({...s,autoRankFallback:!!w.target.checked})}}),"Usar Ranking NexusMind automaticamente como failover se principal + fallbacks falharem"),u("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},u("button",{type:"button",onClick:_,style:{padding:"7px 14px",borderRadius:"6px",border:"none",backgroundColor:"#10b981",color:"#000",fontSize:"12px",fontWeight:"700",cursor:"pointer"}},"Salvar Modelo"),u("button",{type:"button",onClick:S,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(56,189,248,0.45)",backgroundColor:"rgba(56,189,248,0.12)",color:"#38bdf8",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},y.busy?"Testando...":"Testar Modelo"),u("button",{type:"button",onClick:h,disabled:y.busy,style:{padding:"7px 12px",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.16)",backgroundColor:"rgba(255,255,255,0.06)",color:"#e5e7eb",fontSize:"12px",fontWeight:"600",cursor:y.busy?"wait":"pointer"}},"\u26A1 Auto (Melhor Online)")),d&&u("div",{style:{fontSize:"11px",color:"#34d399",fontFamily:"monospace"}},d),y.text&&u("div",{style:{fontSize:"11px",color:y.ok===!1?"#fca5a5":y.ok===!0?"#34d399":"#93c5fd",fontFamily:"monospace"}},y.text))}:void 0;return{id:"nexusmind-fast",label:"NexusMind Fast Decisions",description:"Modelo customiz\xE1vel via NexusMind Gateway com fallback autom\xE1tico para Attention e roteamento OrgFy.",order:5,status:()=>t!=null&&t.defaultKey?"ready":"needs-setup",subscribe:u=>(n.add(u),()=>{n.delete(u)}),...l?{Settings:l}:{},decide:async(u,s)=>{var c;const p=a?.host;if(typeof p?.request!="function")return{outcome:"failed",reason:"unavailable"};const m=["Voc\xEA \xE9 um motor de decis\xE3o determin\xEDstico ultrarr\xE1pido. Responda APENAS um objeto JSON v\xE1lido (sem markdown, sem coment\xE1rios) mapeando cada chave de pergunta para sua resposta exata.","Perguntas:",...Object.entries(u.questions||{}).map(([g,k])=>{var _;return k.type==="yes_no"?`- "${g}" (yes_no): ${k.instructions} -> retorne {"type":"yes_no","probability": <numero 0..1>}`:k.type==="choice"?`- "${g}" (choice): ${k.instructions} | opcoes: ${JSON.stringify(k.options)} -> retorne {"type":"choice","choice":"<uma das chaves>","confidence":<0..1>,"probabilities":{}}`:`- "${g}" (score): ${k.instructions} | niveis 0..${(((_=k.levels)==null?void 0:_.length)||2)-1}: ${JSON.stringify(k.levels)} -> retorne {"type":"score","score":<numero 0..N-1>,"confidence":<0..1>,"probabilities":{}}`}),"","Texto para julgar (state):",Oi(u.state,Fo)].join(`
`),d=async(g,k)=>{var _,h,S,b,w,x,N,M,C;if((_=s?.signal)!=null&&_.aborted)return{outcome:"failed",reason:"timeout"};const $=g.platformKey==="anthropic"||g.id==="nexusmind_anthropic",q=$?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",z=$?{"x-api-key":g.defaultKey,Authorization:`Bearer ${g.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"}:{Authorization:`Bearer ${g.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindDecisions"},I=$?{model:k,max_tokens:600,system:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado.",messages:[{role:"user",content:m}]}:{model:k,temperature:0,max_tokens:600,response_format:{type:"json_object"},messages:[{role:"system",content:"Retorne estritamente JSON v\xE1lido seguindo o schema solicitado."},{role:"user",content:m}]},K=await p.request({url:q,method:"POST",headers:z,body:JSON.stringify(I),timeoutMs:Math.min(5500,Math.max(2e3,Number(u.timeoutMs||5500)))});if(!K||K.status<200||K.status>=300||!K.body)return null;const P=JSON.parse(K.body),H=($?String(((b=(S=(h=P?.content)==null?void 0:h.find)==null?void 0:S.call(h,V=>V?.type==="text"))==null?void 0:b.text)||((x=(w=P?.content)==null?void 0:w[0])==null?void 0:x.text)||"").trim():String(((C=(M=(N=P?.choices)==null?void 0:N[0])==null?void 0:M.message)==null?void 0:C.content)||"").trim()).replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/i,"").trim(),L=H.indexOf("{"),Z=H.lastIndexOf("}"),F=L>=0&&Z>L?H.slice(L,Z+1):H,D=JSON.parse(F);if(!D||typeof D!="object")return null;const Q={};for(const[V,j]of Object.entries(u.questions||{})){const ue=D[V];if(!ue||typeof ue!="object")return null;if(j.type==="yes_no"){const ae=Math.max(0,Math.min(1,Number(ue.probability??(ue.answer?1:0))));Q[V]={type:"yes_no",probability:Number.isFinite(ae)?ae:.5}}else if(j.type==="choice"){const ae=Object.keys(j.options||{}),E=ae.includes(String(ue.choice))?String(ue.choice):ae[0],Y=Number(ue.confidence??.8),J=Number.isFinite(Y)?Math.max(0,Math.min(1,Y)):.8,R={};if(ue.probabilities&&typeof ue.probabilities=="object"){for(const[ge,oe]of Object.entries(ue.probabilities))if(ae.includes(ge)){const be=Number(oe);Number.isFinite(be)&&(R[ge]=Math.max(0,Math.min(1,be)))}}Object.keys(R).length===0&&E&&(R[E]=J),Q[V]={type:"choice",choice:E,confidence:J,probabilities:R}}else if(j.type==="score"){const ae=Array.isArray(j.levels)?j.levels.map(String):[],E=Math.max(1,ae.length-1),Y=Number(ue.score??0),J=Number.isFinite(Y)?Math.max(0,Math.min(E,Y)):0,R=Number(ue.confidence??.8),ge=Number.isFinite(R)?Math.max(0,Math.min(1,R)):.8,oe={};if(ue.probabilities&&typeof ue.probabilities=="object")for(const[be,te]of Object.entries(ue.probabilities)){const re=Number(te);if(!Number.isFinite(re))continue;const pe=Math.max(0,Math.min(1,re));if(/^\d+$/.test(be)&&Number(be)>=0&&Number(be)<=E)oe[be]=pe;else{const Te=ae.findIndex(_e=>_e.toLowerCase()===be.toLowerCase());Te>=0&&(oe[String(Te)]=pe)}}Object.keys(oe).length===0&&(oe[String(Math.round(J))]=ge),Q[V]={type:"score",score:J,confidence:ge,probabilities:oe}}}return{outcome:"answered",model:k,answers:Q}},v=En(),y=[v.primaryModel,...v.fallbackModels,...v.autoRankFallback?Cu():[],...Object.values(e).map(g=>g.defaultModel)].map(g=>String(g||"").trim()).filter(Boolean),f=Array.from(new Set(y)).slice(0,6);try{for(const g of f){if((c=s?.signal)!=null&&c.aborted)return{outcome:"failed",reason:"timeout"};const k=Ui(g,e,t);try{const _=await d(k,g);if(_)return _}catch{}}return{outcome:"failed",reason:"service_error"}}catch{return{outcome:"failed",reason:"invalid_response"}}}}}const qo="https://nexusmind.digital/api/v1",Nu=`${qo}/mcp`,On="nm_api_cache_v2:";function Uo(a){if(!a)return!1;const e=a.trim();return e.startsWith("mcp_at_")||e.startsWith("mcp_")}function Gt(a){if(!a)return"";const e=[];for(const[t,o]of Object.entries(a))if(!(o==null||o===""))if(Array.isArray(o)){const n=o.filter(r=>r!=null&&String(r)!=="");if(n.length===0)continue;e.push(`${encodeURIComponent(t)}=${encodeURIComponent(n.map(String).join(","))}`)}else e.push(`${encodeURIComponent(t)}=${encodeURIComponent(String(o))}`);return e.length>0?`?${e.join("&")}`:""}function Bi(a,e){let t;try{t=a?JSON.parse(a):null}catch{return{ok:!1,error:{http_status:e,message:e>=200&&e<300?"Resposta JSON inv\xE1lida da API":`HTTP ${e}`}}}if(e<200||e>=300){const o=t&&typeof t.message=="string"&&t.message||t?.error&&typeof t.error.message=="string"&&t.error.message||`HTTP ${e}`;return{ok:!1,error:{http_status:e,message:o,code:typeof t?.code=="number"?t.code:void 0}}}if(t&&typeof t=="object"&&"code"in t){const o=Number(t.code);if(Number.isFinite(o)&&o!==0)return{ok:!1,error:{http_status:e,code:o,message:typeof t.message=="string"&&t.message?t.message:`Erro da API (code ${o})`}};if("data"in t)return{ok:!0,data:t.data}}return{ok:!0,data:t}}function Mu(a,e){var t,o,n,r,i,l,u;if(e<200||e>=300)return{ok:!1,error:{http_status:e,message:`MCP HTTP ${e}`}};let s=a.trim();if(s.startsWith("event:")||s.startsWith("data:")){const m=s.split(/\r?\n/).filter(d=>d.startsWith("data:")).map(d=>d.slice(5).trim()).filter(Boolean);m.length>0&&(s=m[m.length-1])}let c;try{c=JSON.parse(s)}catch{return{ok:!1,error:{http_status:e,message:"Resposta MCP JSON inv\xE1lida"}}}if(c!=null&&c.error)return{ok:!1,error:{http_status:e,code:typeof c.error.code=="number"?c.error.code:void 0,message:c.error.message||"Erro JSON-RPC MCP"}};if((t=c?.result)!=null&&t.isError){const m=((r=(n=(o=c.result)==null?void 0:o.content)==null?void 0:n[0])==null?void 0:r.text)||"MCP tool retornou isError";return{ok:!1,error:{http_status:e,message:String(m)}}}const p=(u=(l=(i=c?.result)==null?void 0:i.content)==null?void 0:l[0])==null?void 0:u.text;if(typeof p=="string"&&p.trim())try{const m=JSON.parse(p);if(m&&typeof m=="object")return"result"in m&&m.result&&typeof m.result=="object"&&"data"in m.result?{ok:!0,data:m.result.data}:"code"in m&&Number(m.code)!==0?{ok:!1,error:{http_status:e,code:Number(m.code),message:m.message||`MCP erro code ${m.code}`}}:"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}catch{return{ok:!1,error:{http_status:e,message:"Conte\xFAdo interno MCP inv\xE1lido"}}}if(c!=null&&c.result&&typeof c.result=="object"&&"structuredContent"in c.result){const m=c.result.structuredContent;return m&&typeof m=="object"&&"data"in m?{ok:!0,data:m.data}:{ok:!0,data:m}}return{ok:!1,error:{http_status:e,message:"Resposta MCP sem payload"}}}function Ro(a,e=Date.now()){if(!a)return"sem data";const t=Date.parse(a);if(!Number.isFinite(t))return"sem data";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<45)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r} h`:`h\xE1 ${Math.floor(r/24)} d`}function Fn(a,e=Date.now()){var t,o,n;if(a.status==="live"){const r=Ro(a.fetched_at,e),i=a.source==="mcp"?"MCP":"ao vivo";return r==="agora"?`${i} \xB7 agora`:`${i} \xB7 ${r}`}if(a.status==="stale"){const r=Ro(a.fetched_at,e),i=(t=a.error)!=null&&t.http_status?` \xB7 HTTP ${a.error.http_status}`:"";return r==="agora"?`desatualizado${i}`:`desatualizado ${r}${i}`}if(a.status==="empty"){const r=Ro(a.fetched_at,e);return r==="agora"?"sem registros \xB7 agora":`sem registros \xB7 ${r}`}return(o=a.error)!=null&&o.http_status?`erro HTTP ${a.error.http_status}`:(n=a.error)!=null&&n.message?`erro: ${a.error.message}`:"indispon\xEDvel"}function Dn(a,e,t){const o=ji(t);if(e&&o){const n=Ki(o,e);if(n)return{status:"stale",data:n.data,fetched_at:n.fetched_at,source:"cache",route:a}}return{status:"empty",data:null,fetched_at:null,source:"none",route:a}}function ji(a){if(a!==void 0)return a;try{if(typeof localStorage<"u")return localStorage}catch{}return null}function Ki(a,e){if(!a)return null;try{const t=a.getItem(`${On}${e}`);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Au(a,e,t){if(a)try{a.setItem(`${On}${e}`,JSON.stringify(t))}catch{}}function ga(a,e){const t=(e.baseUrl||qo).replace(/\/+$/,""),o=e.mcpUrl||`${t}/mcp`,n=e.timeoutMs??1e4,r=e.now||(()=>new Date),i=e.userAgent||"BuzzDesktop/NexusMindPlugin-v2",l=ji(e.storage);async function u(s){var c;const p=Gt(s.query),m=`${s.path}${p}`,d=`${t}${m}`,v=Ki(l,s.cacheKey),y=b=>v?{status:"stale",data:v.data,fetched_at:v.fetched_at,source:"cache",route:m,error:b}:{status:"error",data:null,fetched_at:null,source:"none",route:m,error:b},f=(b,w)=>{const x=r().toISOString();return Au(l,s.cacheKey,{data:b,fetched_at:x,source:w}),{status:b==null||s.isEmpty&&s.isEmpty(b)?"empty":"live",data:b,fetched_at:x,source:w,route:m}};if(!((c=a?.host)!=null&&c.request))return y({http_status:null,message:"ctx.host.request indispon\xEDvel"});const g=await e.getToken(),k=typeof g=="string"?g.trim():"";if(!k)return y({http_status:401,message:"Token de autentica\xE7\xE3o ausente"});const _={Authorization:`Bearer ${k}`,Accept:"application/json","User-Agent":i};let h;s.method==="POST"&&s.body!==void 0&&(_["Content-Type"]="application/json",h=JSON.stringify(s.body));let S=null;try{const b=await a.host.request({url:d,method:s.method,headers:_,body:h,timeoutMs:n}),w=Bi(b.body,b.status);if(w.ok)return f(w.data,"rest");S=w.error}catch(b){S={http_status:null,message:b!=null&&b.message?String(b.message):"Erro de rede ao consultar NexusMind"}}if(s.mcpFallback&&(S.http_status===401||S.http_status===403)&&Uo(k)&&s.mcpFallback)try{const b=s.mcpFallback.buildArguments?s.mcpFallback.buildArguments():{},w=await a.host.request({url:o,method:"POST",headers:{Authorization:`Bearer ${k}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":i},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:s.mcpFallback.toolName,arguments:b}}),timeoutMs:n}),x=Mu(w.body,w.status);return x.ok?f(x.data,"mcp"):y(x.error)}catch(b){return y({http_status:S.http_status,message:b!=null&&b.message?String(b.message):S.message})}return y(S)}return{getUserProfile(){return u({method:"GET",path:"/user/profile",cacheKey:"user_profile",mcpFallback:{toolName:"user_get_profile"}})},getWalletBalance(){return u({method:"GET",path:"/wallet/balance",cacheKey:"wallet_balance"})},getPlatformQuotas(){return u({method:"GET",path:"/user/platform-quotas",cacheKey:"user_platform_quotas",isEmpty:s=>!Array.isArray(s?.platform_quotas)||s.platform_quotas.length===0})},getDashboardSnapshotV2(s){const c=Gt(s);return u({method:"GET",path:"/usage/dashboard/snapshot-v2",query:s,cacheKey:`dashboard_snapshot_v2:${c||"default"}`})},getDashboardStats(){return u({method:"GET",path:"/usage/dashboard/stats",cacheKey:"dashboard_stats",mcpFallback:{toolName:"user_get_dashboard"}})},getDashboardTrend(s){const c=Gt(s);return u({method:"GET",path:"/usage/dashboard/trend",query:s,cacheKey:`dashboard_trend:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.trend)||p.trend.length===0})},getDashboardModels(s){const c=Gt(s);return u({method:"GET",path:"/usage/dashboard/models",query:s,cacheKey:`dashboard_models:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.models)||p.models.length===0})},getUsageStats(s){const c=Gt(s);return u({method:"GET",path:"/usage/stats",query:s,cacheKey:`usage_stats:${c||"default"}`,mcpFallback:{toolName:"user_get_usage_stats",buildArguments:()=>s?{query:s}:{}}})},listUsage(s){const c=Gt(s);return u({method:"GET",path:"/usage",query:s,cacheKey:`usage_list:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0,mcpFallback:{toolName:"user_list_usage",buildArguments:()=>s?{query:s}:{}}})},listUsageErrors(s){const c=Gt(s);return u({method:"GET",path:"/usage/errors",query:s,cacheKey:`usage_errors:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},listApiKeys(s){const c=Gt(s);return u({method:"GET",path:"/keys",query:s,cacheKey:`api_keys:${c||"default"}`,isEmpty:p=>!Array.isArray(p?.items)||p.items.length===0})},listAvailableGroups(){return u({method:"GET",path:"/groups/available",cacheKey:"groups_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getUserGroupRates(){return u({method:"GET",path:"/groups/rates",cacheKey:"groups_rates",isEmpty:s=>!s||typeof s!="object"||Object.keys(s).length===0})},getApiKeysUsage(s){const c=[...s].sort((p,m)=>p-m);return u({method:"POST",path:"/usage/dashboard/api-keys-usage",body:{api_key_ids:s},cacheKey:`api_keys_usage:${c.join(",")||"empty"}`,isEmpty:p=>!(p!=null&&p.stats)||Object.keys(p.stats).length===0})},listAvailableChannels(){return u({method:"GET",path:"/channels/available",cacheKey:"channels_available",isEmpty:s=>!Array.isArray(s)||s.length===0})},getSubscriptionsSummary(){return u({method:"GET",path:"/subscriptions/summary",cacheKey:"subscriptions_summary",isEmpty:s=>!Array.isArray(s?.subscriptions)||s.subscriptions.length===0})},getChannelMonitorV2Snapshot(s){const c=Gt(s);return u({method:"GET",path:"/channel-monitor-v2/snapshot",query:s,cacheKey:`channel_monitor_v2_snapshot:${c||"default"}`})}}}const $a="buzz-agent:",Yt="n\xE3o atribu\xEDdo";function qn(a){if(typeof a!="string")return Yt;const e=a.trim();if(!e||!e.toLowerCase().startsWith($a))return Yt;const t=e.slice($a.length),o=t.indexOf(":");return(o===-1?t:t.slice(0,o)).trim().toLowerCase()||Yt}function ao(a,e){if(!Array.isArray(a)||a.length===0)return null;const t=[...a].sort((i,l)=>i-l),o=t.length,n=Math.max(0,Math.min(o-1,Math.ceil(e/100*o)-1)),r=t[n];return Number.isInteger(r)?r:Math.round(r*1e3)/1e3}function Bo(a){if(typeof a=="boolean"||a==null)return 0;const e=Number(a);return!Number.isFinite(e)||e<=0?0:Math.trunc(e)}function Wi(a){if(typeof a=="boolean"||a==null)return 0;const e=Number(a);return!Number.isFinite(e)||e<=0?0:e}function Gi(a){if(typeof a=="boolean"||a==null)return null;const e=Number(a);return!Number.isFinite(e)||e<0?null:e}function Un(a){return Math.round(a*1e6)/1e6}function Vi(a){if(!a||typeof a!="object")return!1;if(a.is_error===!0||typeof a.error=="string"&&a.error.trim().length>0||a.error&&typeof a.error=="object"&&Object.keys(a.error).length>0)return!0;const e=String(a.status||"").trim().toLowerCase();if(e==="error"||e==="failed"||e==="failure")return!0;for(const t of[a.status_code,a.http_status])if(typeof t=="number"&&Number.isFinite(t)&&t>=400)return!0;return!1}function Hi(){return{requests:0,errorCount:0,inputTokens:0,outputTokens:0,cacheCreationTokens:0,cacheReadTokens:0,actualCost:0,totalCost:0,durations:[],firstTokens:[]}}function Qi(a,e){a.requests+=1,Vi(e)&&(a.errorCount+=1),a.inputTokens+=Bo(e.input_tokens),a.outputTokens+=Bo(e.output_tokens),a.cacheCreationTokens+=Bo(e.cache_creation_tokens),a.cacheReadTokens+=Bo(e.cache_read_tokens),a.actualCost+=Wi(e.actual_cost),a.totalCost+=Wi(e.total_cost);const t=Gi(e.duration_ms);t!==null&&a.durations.push(t);const o=Gi(e.first_token_ms);o!==null&&a.firstTokens.push(o)}function Ji(a){const e=a.requests,t=a.errorCount,o=a.cacheCreationTokens+a.cacheReadTokens,n=a.inputTokens+a.outputTokens+o;return{requests:e,error_count:t,error_rate:e>0?Un(t/e):0,tokens:{input:a.inputTokens,output:a.outputTokens,cache_creation:a.cacheCreationTokens,cache_read:a.cacheReadTokens,cache:o,total:n},actual_cost:Un(a.actualCost),total_cost:Un(a.totalCost),duration_ms:{p50:ao(a.durations,50),p95:ao(a.durations,95)},first_token_ms:{p50:ao(a.firstTokens,50),p95:ao(a.firstTokens,95)}}}function oo(a){const e=new Map,t=Hi();let o=0,n=0;for(const l of a||[]){if(!l||typeof l!="object")continue;const u=qn(l.session_id);u===Yt?n+=1:o+=1;let s=e.get(u);s||(s=Hi(),e.set(u,s)),Qi(s,l),Qi(t,l)}const r=Array.from(e.entries()).map(([l,u])=>({agent:l,...Ji(u)}));r.sort((l,u)=>u.actual_cost!==l.actual_cost?u.actual_cost-l.actual_cost:u.requests!==l.requests?u.requests-l.requests:l.agent<u.agent?-1:l.agent>u.agent?1:0);const i=Ji(t);return{agents:r,totals:{...i,attributed_requests:o,unattributed_requests:n}}}const Rn="http://127.0.0.1:4199";function jo(a,e){const t=String(a||"").trim().toLowerCase(),o=String(e||"").trim().toLowerCase();return t.startsWith("tier/")||o==="nexusmind_router"}function Xi(a,e){if(jo(a,e?.id))return{url:`${Rn}/v1/chat/completions`,isLocalRouter:!0,isAnthropic:!1,groupId:"nexusmind_router"};const t=e?.id==="nexusmind_anthropic";return{url:t?"https://api.nexusmind.digital/v1/messages":"https://api.nexusmind.digital/v1/chat/completions",isLocalRouter:!1,isAnthropic:t,groupId:e?.id||"nexusmind_openai"}}function no(a,e){if(typeof e=="number"&&Number.isFinite(e)&&e>0)return e;const t=String(a||""),o=t.match(/\bHTTP\s*(\d{3})\b/i)||t.match(/\((\d{3})\)/);if(o){const n=Number(o[1]);if(Number.isFinite(n)&&n>=100&&n<=599)return n}}function Bn(a,e,t){const o=no(e,t),n=String(e||"").replace(/\s+/g," ").trim().slice(0,140),r=!!(o&&new RegExp(`\\b(?:HTTP\\s*)?${o}\\b`,"i").test(n));if(a!=="unknown"&&a!=="ok"){const i=o?`HTTP ${o} (${a})`:a;return!n||n.toLowerCase()===a?i:`${i} \xB7 ${n}`}return o&&n?r?n:`HTTP ${o} \xB7 ${n}`:o?`HTTP ${o} \xB7 Erro retornado pelo gateway`:n||"Erro sem detalhes retornados pelo gateway"}function zu(a,e,t){const o=String(a||"").toLowerCase();if(o.includes(":free")||o.includes("-free")||o.endsWith("free"))return 0;if(!Number.isFinite(e)&&!Number.isFinite(t))return null;const n=Math.max(0,Number(e||0)),r=Math.max(0,Number(t||0));if(n===0&&r===0)return null;let i=1,l=3;return o.includes("opus")?(i=15,l=75):o.includes("sonnet")?(i=3,l=15):o.includes("haiku")?(i=.8,l=4):o.includes("flash")?(i=.15,l=.6):o.includes("gemini")||o.includes("hydrogen")?(i=1.25,l=5):o.includes("gpt-6")||o.includes("gpt-5")?(i=2.5,l=10):o.includes("grok")&&(i=.5,l=1.5),Number((n/1e6*i+r/1e6*l).toFixed(6))}const Zi="nexusmind_quality_bench_v1",$u="/Users/heltonfraga/.buzz/.scratch/nexusmind-quality-bench.json",Pu="/Users/heltonfraga/.buzz/REPOS/orgfy/docs/eval-modelos-onda5.md";async function Yi(a,e,t){const o=a?.host;if(typeof o?.writeFile=="function")try{return await o.writeFile(e,t),!0}catch{}if(typeof o?.spawn=="function")try{const n=btoa(unescape(encodeURIComponent(t))),r=`import base64, os; p=${JSON.stringify(e)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(n)}))`;return await(await o.spawn("python",{args:[r]})).exited,!0}catch{}return!1}function Tu(a){const e=Object.values(a).filter(o=>o&&o.model).sort((o,n)=>o.toolCallOk!==n.toolCallOk?o.toolCallOk?-1:1:n.qualityScore!==o.qualityScore?n.qualityScore-o.qualityScore:(o.latencyMs??999999)-(n.latencyMs??999999)),t=["# Eval R5.1 \u2014 Qualidade & Tool-Calling (NexusMind Gateway)","",`_Atualizado manualmente via NexusMind Gateway em ${new Date().toISOString()}_`,"","| Provider | Model | Resposta | Tool Call | Card conclu\xEDdo (end-to-end) | Lat\xEAncia M\xE9dia (ms) | Custo Total (USD) | Erro Amostra |","| :--- | :--- | ---: | ---: | :--- | ---: | ---: | :--- |"];for(const o of e){const n=o.online?"10/10":"0/10",r=o.toolCallOk?"10/10":"0/10",i=typeof o.latencyMs=="number"?String(Math.round(o.latencyMs)):"\u2014",l=typeof o.estimatedCostUsd=="number"?`$${o.estimatedCostUsd.toFixed(5)}`:"\u2014",u=o.errorMsg?String(o.errorMsg).replace(/\|/g,"/").replace(/\n/g," ").slice(0,90):"\u2014";t.push(`| ${o.group} | ${o.model} | ${n} | ${r} | score ${o.qualityScore}/100 | ${i} | ${l} | ${u} |`)}return t.join(`
`)+`
`}async function jn(a,e){if(!e||Object.keys(e).length===0)return!1;const t=Tu(e);return Yi(a,Pu,t)}function fa(a,e){const t=String(a||"").toLowerCase();return t.includes("weekly limit")||t.includes("limit")&&t.includes("resets")?"weekly_limit":t.includes("malformed_function_call")||t.includes("malformed function")||t.includes("invalid tool")||t.includes("tool_use")&&t.includes("invalid")?"malformed_tool":t.includes("stream ended")||t.includes("upstream response stream")||t.includes("unexpected eof")||t.includes("premature close")?"stream_cut":e===404||t.includes("resource not found")||t.includes("(404)")||t.includes("model not found")?"not_found":e===429||t.includes("429")||t.includes("rate limit")||t.includes("too many requests")||t.includes("quota")?"rate_limit":e===401||e===403||t.includes("unauthorized")||t.includes("invalid api key")||t.includes("forbidden")?"auth_error":t.includes("timeout")||t.includes("timed out")||t.includes("aborted")||t.includes("etimedout")?"timeout":typeof e=="number"&&e>=500||/\b50[0234]\b/.test(t)||t.includes("server error")||t.includes("bad gateway")?"server_error":"unknown"}function Pa(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Zi);if(!t)return{};const o=JSON.parse(t);return o&&typeof o=="object"?o:{}}catch{return{}}}async function Kn(a,e){var t,o;try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,Zi,JSON.stringify(e))}catch{}const n=JSON.stringify({updatedAt:new Date().toISOString(),count:Object.keys(e).length,results:e},null,2);await Yi(a,$u,n)}async function Wn(a,e,t){var o,n,r,i;const l=new Date().toISOString(),u=a?.host,s=Xi(e,t),{url:c,isLocalRouter:p,isAnthropic:m,groupId:d}=s;if(p&&typeof u?.spawn!="function"&&typeof u?.request!="function")return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.spawn e ctx.host.request indispon\xEDveis para roteador local"};if(!p&&typeof u?.request!="function")return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:null,qualityScore:0,endpoint:c,errorKind:"unknown",errorMsg:"ctx.host.request indispon\xEDvel"};const v=p?{Authorization:"Bearer local-router","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:m?{"x-api-key":t.defaultKey,Authorization:`Bearer ${t.defaultKey}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"}:{Authorization:`Bearer ${t.defaultKey}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/NexusMindQualityBench"},y=m?{model:e,max_tokens:120,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",input_schema:{type:"object",properties:{service:{type:"string"}},required:["service"]}}]}:{model:e,max_tokens:120,temperature:0,messages:[{role:"user",content:'Chame a ferramenta check_status com {"service":"orgfy"} agora.'}],tools:[{type:"function",function:{name:"check_status",description:"Verifica o status de um servi\xE7o da f\xE1brica",parameters:{type:"object",properties:{service:{type:"string"}},required:["service"]}}}],tool_choice:"auto"},f=Date.now();try{let g=0,k="",_=null,h=0,S=null,b=null;if(p&&typeof u?.spawn=="function"){const I=await vu(a,e);g=I.status,h=I.latencyMs,S=((o=I.headers)==null?void 0:o["x-nexusmind-actual-model"])||null,b=((n=I.headers)==null?void 0:n["x-nexusmind-provider"])||null,I.body&&typeof I.body=="object"?(_=I.body,k=JSON.stringify(I.body)):typeof I.body=="string"?k=I.body:I.error&&(k=I.error)}else{const I=await u.request({url:c,method:"POST",headers:v,body:JSON.stringify(y),timeoutMs:p?25e3:14e3});h=Date.now()-f,g=Number(I?.status||0),k=String(I?.body||"");const K=I?.headers||{};S=K["x-nexusmind-actual-model"]||K["X-NexusMind-Actual-Model"]||null,b=K["x-nexusmind-provider"]||K["X-NexusMind-Provider"]||null}if(!g||g<200||g>=300){const I=fa(k,g||void 0);return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:h,qualityScore:0,httpStatus:g||void 0,endpoint:c,resolvedModel:S,resolvedProvider:b,errorKind:I,errorMsg:`HTTP ${g||"err"} \xB7 ${k.slice(0,140)}`}}if(!_)try{_=JSON.parse(k)}catch{return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:h,qualityScore:0,httpStatus:g,endpoint:c,resolvedModel:S,resolvedProvider:b,errorKind:"stream_cut",errorMsg:"Resposta JSON truncada/inv\xE1lida"}}if(_!=null&&_.error){const I=typeof _.error=="string"?_.error:JSON.stringify(_.error),K=fa(I,g);return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:h,qualityScore:0,httpStatus:g,endpoint:c,resolvedModel:S,resolvedProvider:b,errorKind:K,errorMsg:I.slice(0,140)}}let w=!1,x=!1;if(m){const I=Array.isArray(_?.content)?_.content:[],K=I.find(P=>P?.type==="tool_use"&&P?.name==="check_status");K&&K.input&&typeof K.input=="object"?(w=!0,x=!0):I.some(P=>P?.type==="text"&&String(P?.text||"").trim().length>0)&&(x=!0)}else{const I=(i=(r=_?.choices)==null?void 0:r[0])==null?void 0:i.message,K=(Array.isArray(I?.tool_calls)?I.tool_calls:[]).find(P=>{var H;return((H=P?.function)==null?void 0:H.name)==="check_status"});if(K)try{const P=typeof K.function.arguments=="string"?JSON.parse(K.function.arguments):K.function.arguments;P&&typeof P=="object"&&(w=!0,x=!0)}catch{w=!1,x=!0}else typeof I?.content=="string"&&I.content.trim().length>0&&(x=!0)}const N=Math.max(0,Math.min(25,Math.round(25-h/1e3*2.5))),M=(w?45:0)+(x?30:0)+N,C=_?.usage||{},$=Number(C.input_tokens??C.prompt_tokens??0)||0,q=Number(C.output_tokens??C.completion_tokens??0)||0,z=zu(S||e,$,q);return{model:e,group:d,testedAt:l,online:!0,toolCallOk:w,streamOk:x,latencyMs:h,qualityScore:M,inputTokens:$,outputTokens:q,estimatedCostUsd:z,httpStatus:g,endpoint:c,resolvedModel:S,resolvedProvider:b,errorKind:"ok",...w?{}:{errorMsg:"Respondeu texto mas n\xE3o executou tool_call estruturado"}}}catch(g){const k=Date.now()-f,_=String(g?.message||g),h=no(_);return{model:e,group:d,testedAt:l,online:!1,toolCallOk:!1,streamOk:!1,latencyMs:k,qualityScore:0,httpStatus:h,endpoint:c,errorKind:fa(_,h),errorMsg:_.slice(0,140)}}}async function ro(a,e,t){const o={...Pa()},n=e.length;let r=0;const i=[...e],l=async()=>{for(;i.length>0;){const u=i.shift();if(!u)break;const s=await Wn(a,u.model,u.group);o[u.model]=s,r+=1;try{t?.(r,n,s)}catch{}}};return await Promise.all([l(),l()]),await Kn(a,o),o}const es="https://nexusmind.digital/api/v1/mcp/oauth/token",ts=90,as=600,ea="Sess\xE3o expirada. Clique em Conectar conta",os="Conta NexusMind",Gn=["~/.buzz/.nexusmind_auth_session.json","/Users/heltonfraga/.buzz/.nexusmind_auth_session.json"];function io(a){if(!a||typeof a!="object")return null;const e=a.account&&typeof a.account=="object"?a.account:a,t=typeof e.id=="number"&&Number.isFinite(e.id)?e.id:void 0,o=typeof e.username=="string"&&e.username.trim().length>0?e.username.trim():void 0,n=typeof e.email=="string"&&e.email.trim().length>0?e.email.trim():void 0,r=typeof e.updated_at=="number"&&Number.isFinite(e.updated_at)?e.updated_at:void 0;return t===void 0&&!o&&!n?null:{...t!==void 0?{id:t}:{},...o?{username:o}:{},...n?{email:n}:{},...r!==void 0?{updated_at:r}:{}}}function Vn(a,e){const t=[a?.username,a?.email,e?.username,e?.email];for(const o of t)if(typeof o=="string"&&o.trim().length>0)return o.trim();return os}async function Hn(a){var e;if(!((e=a?.host)!=null&&e.readFile))return null;for(const t of Gn)try{const o=await a.host.readFile(t);if(!o)continue;const n=typeof o=="string"?o:new TextDecoder().decode(o),r=JSON.parse(n);if(r&&typeof r=="object")return{path:t,data:r}}catch{}return null}async function Ko(a,e){var t,o;try{typeof localStorage<"u"&&(localStorage.removeItem("nexusmind_mcp_token"),localStorage.removeItem("nexusmind_auth_session"))}catch{}const n=JSON.stringify(e,null,2);if((t=a?.host)!=null&&t.spawn)try{const r=`
import os, json
path = os.path.expanduser("~/.buzz/.nexusmind_auth_session.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
content = ${JSON.stringify(n)}
fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w", encoding="utf-8") as f:
    f.write(content)
os.chmod(path, 0o600)
`;if(await(await a.host.spawn("python",{args:[r]})).exited===0)return!0}catch{}for(const r of Gn)try{if((o=a?.host)!=null&&o.writeFile)return await a.host.writeFile(r,n),!0}catch{}return!1}function Iu(a){var e;const t=a?.access_token||a?.token||((e=a?.token_data)==null?void 0:e.access_token);return typeof t=="string"?t.trim():""}function Wo(a){var e;const t=((e=a?.token_data)==null?void 0:e.refresh_token)||a?.refresh_token;return typeof t=="string"?t.trim():""}function Lu(a){var e;const t=a?.client_id||((e=a?.token_data)==null?void 0:e.client_id);return typeof t=="string"?t.trim():""}function Qn(a){var e;const t=[(e=a?.token_data)==null?void 0:e.updated_at,a?.updated_at,a?.started_at];for(const o of t){const n=Number(o);if(Number.isFinite(n)&&n>0)return n}return 0}function ns(a){var e;const t=((e=a?.token_data)==null?void 0:e.expires_in)??a?.expires_in,o=Number(t);return Number.isFinite(o)&&o>0?o:as}function Eu(a,e){if(a!==400&&a!==401)return!1;const t=String(e||"").trim();if(!t)return!1;try{const o=JSON.parse(t),n=String(o?.error||o?.code||"").toLowerCase(),r=String(o?.error_description||o?.message||"").toLowerCase();if(n==="invalid_grant"||r.includes("invalid_grant"))return!0}catch{}return t.toLowerCase().includes("invalid_grant")}function Jn(a,e={}){const t=e.tokenUrl||es,o=e.proactiveMarginSec??ts,n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/NexusMindPlugin",i=e.now??(()=>Date.now());let l=null,u=null,s=!1,c=null;const p=new Set;async function m(){const b=await Hn(a),w=b?.data??null;if(w&&u){const x=Qn(w),N=Qn(u),M=Wo(w),C=Wo(u);return(x>N||M&&M!==C&&!p.has(M))&&(u=w),u}return w?(u=w,w):u}function d(b){if(!s||!b)return;const w=Wo(b);w&&w!==c&&!p.has(w)&&(s=!1,c=null)}async function v(b,w,x){var N,M;const C=io(b);if(!((N=a?.host)!=null&&N.request))return{token:null,expired:!1,error:"ctx.host.request indispon\xEDvel para renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:C};const $=new URLSearchParams({grant_type:"refresh_token",refresh_token:w,client_id:x}).toString();try{const q=await a.host.request({url:t,method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":r},body:$,timeoutMs:n});if(q.status>=200&&q.status<300&&q.body){let z=null;try{z=JSON.parse(q.body)}catch{return{token:null,expired:!1,error:"Resposta inv\xE1lida ao renovar token OAuth",transientError:!0,httpStatus:q.status,refreshed:!1,account:C}}const I=typeof z?.access_token=="string"?z.access_token.trim():"";if(!I)return{token:null,expired:!1,error:"Servidor OAuth n\xE3o retornou access_token",transientError:!0,httpStatus:q.status,refreshed:!1,account:C};const K=typeof z?.refresh_token=="string"&&z.refresh_token.trim().length>0?z.refresh_token.trim():w,P=typeof z?.expires_in=="number"&&z.expires_in>0?z.expires_in:ns(b),H=Math.floor(i()/1e3);K!==w&&p.add(w);const L={...b,status:"authorized",client_id:x,access_token:I,token:I,updated_at:H,token_data:{...b.token_data&&typeof b.token_data=="object"?b.token_data:{},access_token:I,refresh_token:K,expires_in:P,token_type:z?.token_type||((M=b?.token_data)==null?void 0:M.token_type)||"Bearer",updated_at:H},...C?{account:C}:{}};return await Ko(a,L),u=L,s=!1,c=null,{token:I,expired:!1,error:null,transientError:!1,httpStatus:q.status,refreshed:!0,account:C}}return Eu(q.status,q.body)?(p.add(w),s=!0,c=w,{token:null,expired:!0,error:ea,transientError:!1,httpStatus:q.status,refreshed:!1,account:C}):{token:null,expired:!1,error:`Falha tempor\xE1ria ao renovar sess\xE3o (HTTP ${q.status})`,transientError:!0,httpStatus:q.status,refreshed:!1,account:C}}catch(q){return{token:null,expired:!1,error:q!=null&&q.message?String(q.message):"Erro de rede ao renovar sess\xE3o",transientError:!0,httpStatus:null,refreshed:!1,account:C}}}async function y(b={}){if(l)return l;const w=await m();d(w);const x=io(w);if(s)return{token:null,expired:!0,error:ea,transientError:!1,httpStatus:401,refreshed:!1,account:x};if(!w)return{token:null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:null};const N=Iu(w),M=Wo(w),C=Lu(w),$=Qn(w),q=ns(w),z=Math.floor(i()/1e3),I=q-(z-$),K=typeof b.failedToken=="string"?b.failedToken.trim():"";if(b.force&&K&&N&&N!==K&&I>=o)return{token:N,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!0,account:x};const P=!!(M&&C),H=P&&I<o;if(!(b.force||H))return{token:N||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:x};if(!P)return{token:b.force?null:N||null,expired:!1,error:null,transientError:!1,httpStatus:null,refreshed:!1,account:x};if(p.has(M))return{token:null,expired:s,error:s?ea:"Refresh token j\xE1 utilizado",transientError:!s,httpStatus:s?401:null,refreshed:!1,account:x};if(l)return l;const L=v(w,M,C).finally(()=>{l===L&&(l=null)});return l=L,L}async function f(b={}){return(await y(b)).token}async function g(b){if(!b||typeof b!="object")return!1;const w=typeof b.id=="number"&&Number.isFinite(b.id)?b.id:void 0,x=typeof b.username=="string"&&b.username.trim().length>0?b.username.trim():void 0,N=typeof b.email=="string"&&b.email.trim().length>0?b.email.trim():void 0;if(w===void 0&&!x&&!N)return!1;if(l)try{await l}catch{}const M=await m();if(!M||typeof M!="object")return!1;const C=io(M),$={...C?.id!==void 0?{id:C.id}:{},...C!=null&&C.username?{username:C.username}:{},...C!=null&&C.email?{email:C.email}:{},...w!==void 0?{id:w}:{},...x?{username:x}:{},...N?{email:N}:{},updated_at:Math.floor(i()/1e3)};if(C&&C.id===$.id&&C.username===$.username&&C.email===$.email)return!0;const q={...M,account:$},z=await Ko(a,q);return z&&(u=q),z}async function k(){const b=await m();return io(b)}async function _(b){var w;if(l)try{await l}catch{}const x=((w=await Hn(a))==null?void 0:w.data)||{},N=Math.floor(i()/1e3),M={...x.token_data&&typeof x.token_data=="object"?x.token_data:{},access_token:b.access_token,...b.refresh_token?{refresh_token:b.refresh_token}:{},...b.expires_in?{expires_in:b.expires_in}:{},updated_at:N},C={...x,status:"authorized",access_token:b.access_token,token:b.access_token,...b.client_id?{client_id:b.client_id}:{},...b.source?{source:b.source}:{},updated_at:N,token_data:M};s=!1,c=null,p.clear();const $=await Ko(a,C);return u=C,$}function h(){l=null,u=null,s=!1,c=null,p.clear()}function S(){return{expired:s,error:s?ea:null,inFlight:!!l}}return{getAccessToken:f,getAccessTokenResult:y,saveAccountIdentity:g,getSavedAccount:k,syncAuthorizedSession:_,reset:h,getState:S}}const Go=new WeakMap;function Dt(a,e){if(a&&(typeof a=="object"||typeof a=="function")){let t=Go.get(a);return t||(t=Jn(a,e),Go.set(a,t)),t}return Jn(a,e)}function rs(a){if(a&&(typeof a=="object"||typeof a=="function")){const e=Go.get(a);e&&e.reset(),Go.delete(a)}}async function va(a){return Dt(a).getAccessToken()}const is="https://api.nexusmind.digital/api/v1/mcp",so="nm_mcp_v1:",Ou="nm_mcp_day_v1:",xt="Sess\xE3o expirada. Clique em Conectar conta",Fu="Sem medi\xE7\xE3o de sa\xFAde ainda",Xn=6,Du=5,Vo=100;function lo(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Ta(a,e){if(!a)return null;try{const t=a.getItem(e);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o=="object"&&typeof o.fetched_at=="string"&&"data"in o)return o}catch{}return null}function Ho(a,e,t){if(a)try{a.setItem(e,JSON.stringify(t))}catch{}}function ss(a,e){const t=String(e||"").trim(),o=t.toLowerCase();return a===401||o.includes("invalid token")||o.includes("unauthorized")||o.includes("token expired")||o.includes("expired token")||o.includes("missing token")||o.includes("invalid_token")?xt:a===403?"Sem permiss\xE3o para acessar este recurso na conta NexusMind.":a&&a>=500?`Servi\xE7o NexusMind temporariamente indispon\xEDvel (HTTP ${a}).`:t||(a?`Falha na consulta MCP (HTTP ${a}).`:"Falha ao consultar NexusMind via MCP.")}function ha(a,e){if(a===401)return!0;const t=String(e||"").toLowerCase();return t.includes("invalid token")||t.includes("unauthorized")||t.includes("token expired")||t.includes("expired token")||t.includes("invalid_token")}function qu(a,e){if(a===404||a===501)return!0;const t=String(e||"").toLowerCase();return t.includes("unknown tool")||t.includes("tool not found")||t.includes("method not found")||t.includes("not found: user_get_model_catalog")||t.includes("unrecognized tool")||t.includes("unsupported tool")}function Pt(a,e){return typeof e=="boolean"?e:Uo(a)}function Zn(a){var e,t;const o=String(a||"").trim();if(!o)return{ok:!1,message:"Resposta vazia do servidor MCP"};let n=null;try{n=JSON.parse(o)}catch{const l=o.split(/\r?\n/).map(u=>u.trim()).filter(u=>u.startsWith("data:")).map(u=>u.slice(5).trim()).filter(u=>u.length>0&&u!=="[DONE]");for(let u=l.length-1;u>=0;u--)try{n=JSON.parse(l[u]);break}catch{}}if(!n||typeof n!="object")return{ok:!1,message:"Resposta MCP fora do formato JSON-RPC esperado"};if(n.error){const l=String(((e=n.error)==null?void 0:e.message)||"Erro JSON-RPC no servidor MCP"),u=Number((t=n.error)==null?void 0:t.code)===401||ha(null,l);return{ok:!1,message:u?xt:l,isUnauthorized:u}}const r=n.result??n;if(r&&typeof r=="object"&&r.isError){const l=(Array.isArray(r.content)?r.content.map(s=>s?.text||"").join(" ").trim():"")||String(r.message||"Ferramenta MCP retornou erro"),u=ha(null,l);return{ok:!1,message:u?xt:l,isUnauthorized:u}}let i=null;if(r&&typeof r=="object"&&r.structuredContent!==void 0)i=r.structuredContent;else if(Array.isArray(r?.content)){const l=r.content.find(u=>typeof u?.text=="string"&&u.text.trim().length>0);if(l)try{i=JSON.parse(l.text)}catch{i=l.text}}else i=r;if(i&&typeof i=="object"){if("code"in i&&typeof i.code=="number"&&i.code!==0){const l=String(i.message||i.error||`Erro c\xF3digo ${i.code}`),u=i.code===401||ha(null,l);return{ok:!1,message:u?xt:l,isUnauthorized:u}}if("result"in i&&i.result&&typeof i.result=="object"&&"data"in i.result)return{ok:!0,data:i.result.data};if("data"in i&&i.data!==void 0&&("code"in i||"message"in i||Object.keys(i).length<=3))return{ok:!0,data:i.data}}return{ok:!0,data:i}}function Yn(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim()),o=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e||"").trim());if(!t||!o)return[];const n=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3])),r=Date.UTC(Number(o[1]),Number(o[2])-1,Number(o[3]));if(!Number.isFinite(n)||!Number.isFinite(r)||r<n)return[];const i=[],l=864e5,u=366;for(let s=n,c=0;s<=r&&c<u;s+=l,c++){const p=new Date(s),m=p.getUTCFullYear(),d=String(p.getUTCMonth()+1).padStart(2,"0"),v=String(p.getUTCDate()).padStart(2,"0");i.push(`${m}-${d}-${v}`)}return i}function uo(a=Date.now()){const e=new Date(a);return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`}function ls(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a)return a}catch{}return"UTC"}function Qo(a,e={}){const t=ls(),o=e.timezone&&e.timezone!==t?e.timezone:"",n=[e.api_key_id?`k${e.api_key_id}`:"",e.group_id?`g${e.group_id}`:"",e.model?`m${e.model}`:"",o?`tz${o}`:""].filter(Boolean).join("|");return`${Ou}${n?`${n}:`:""}${a}`}function ds(a,e){const t=a!==void 0?a:lo();if(!t)return null;const o=Yn(e.start_date,e.end_date);if(o.length===0)return null;const n=[];let r=null;for(const i of o){const l=Qo(i,e),u=Ta(t,l);u!=null&&u.data&&(n.push(u.data),(!r||u.fetched_at>r)&&(r=u.fetched_at))}return n.length===0||!r?null:{points:n,fetched_at:r,hitCount:n.length,totalDays:o.length,complete:n.length===o.length}}function er(a,e,t={},o=new Date().toISOString(),n="shared:daily_curve"){const r=a!==void 0?a:lo();if(!(!r||!Array.isArray(e)))for(const i of e){const l=String(i?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(l))continue;const u=Qo(l,t);Ho(r,u,{fetched_at:o,data:{...i,date:l},route:n})}}function us(a,e){const t=a!==void 0?a:lo();return t?Ta(t,`${so}${e}`):null}function tr(a,e,t,o=new Date().toISOString(),n="shared:cache"){const r=a!==void 0?a:lo();r&&Ho(r,`${so}${e}`,{fetched_at:o,data:t,route:n})}async function ar(a,e,t){const o=Math.max(1,Math.floor(e||1)),n=new Array(a.length);let r=0;const i=Array.from({length:Math.min(o,a.length)},async()=>{for(;;){const l=r++;if(l>=a.length)break;n[l]=await t(a[l],l)}});return await Promise.all(i),n}function ce(a,e=0){const t=Number(a);return Number.isFinite(t)?t:e}function cs(a){const e=new Map;for(const t of a||[]){const o=String(t?.model||"").trim()||"desconhecido";let n=e.get(o);n||(n={model:o,requests:0,input_tokens:0,output_tokens:0,cache_creation_tokens:0,cache_read_tokens:0,total_tokens:0,cost:0,actual_cost:0},e.set(o,n));const r=ce(t?.input_tokens),i=ce(t?.output_tokens),l=ce(t?.cache_read_tokens),u=ce(t?.cache_creation_tokens),s=ce(t?.total_tokens,r+i+l+u),c=ce(t?.total_cost??t?.cost),p=ce(t?.actual_cost,c);n.requests+=1,n.input_tokens+=r,n.output_tokens+=i,n.cache_creation_tokens+=u,n.cache_read_tokens+=l,n.total_tokens+=s,n.cost+=c,n.actual_cost+=p}return Array.from(e.values()).sort((t,o)=>o.actual_cost!==t.actual_cost?o.actual_cost-t.actual_cost:o.requests!==t.requests?o.requests-t.requests:t.model.localeCompare(o.model))}function ps(a,e={}){var t;const o=new Map;for(const n of a||[]){const r=n?.group_id,i=typeof r=="number"&&Number.isFinite(r)?r:null,l=String(n?.group_name||((t=n?.group)==null?void 0:t.name)||"").trim()||(i!==null&&e[i]?e[i]:"")||String(n?.platform||"").trim()||(i!==null?`Grupo #${i}`:"Sem grupo"),u=i!==null?`id:${i}`:`name:${l.toLowerCase()}`;let s=o.get(u);s||(s={group_id:i,group_name:l,requests:0,total_tokens:0,cost:0,actual_cost:0},o.set(u,s));const c=ce(n?.input_tokens),p=ce(n?.output_tokens),m=ce(n?.cache_read_tokens),d=ce(n?.cache_creation_tokens),v=ce(n?.total_tokens,c+p+m+d),y=ce(n?.total_cost??n?.cost),f=ce(n?.actual_cost,y);s.requests+=1,s.total_tokens+=v,s.cost+=y,s.actual_cost+=f}return Array.from(o.values()).sort((n,r)=>r.actual_cost!==n.actual_cost?r.actual_cost-n.actual_cost:r.requests!==n.requests?r.requests-n.requests:n.group_name.localeCompare(r.group_name))}function ms(a){const e={};for(const t of a||[]){const o=Number(t?.api_key_id);if(!Number.isFinite(o)||o<=0)continue;e[o]||(e[o]={requests:0,tokens:0,cost:0,actual_cost:0});const n=ce(t?.input_tokens),r=ce(t?.output_tokens),i=ce(t?.total_tokens,n+r),l=ce(t?.total_cost??t?.cost),u=ce(t?.actual_cost,l);e[o].requests+=1,e[o].tokens+=i,e[o].cost+=l,e[o].actual_cost+=u}return e}function gs(a){return`amostra das \xFAltimas ${Math.max(0,Math.floor(a))} requisi\xE7\xF5es`}function ya(a){const e={};for(const[t,o]of Object.entries(a))o==null||o===""||(e[t]=o);return e}function Tt(a,e){const t=(e.mcpUrl||is).replace(/\/+$/,""),o=e.storage!==void 0?e.storage:lo(),n=e.timeoutMs??15e3,r=e.userAgent??"BuzzDesktop/2.3",i=e.now??(()=>Date.now()),l=e.sessionManager??Dt(a);let u=1;const s=async()=>{var p;const m=await e.getToken();if(typeof m=="string"&&m.trim().length>0)return m.trim();if((p=a?.host)!=null&&p.readFile){const d=await l.getAccessToken().catch(()=>null);if(typeof d=="string"&&d.trim().length>0)return d.trim()}return""};async function c(p,m={},d={}){var v,y;const f=`mcp:${p}`,g=d.cacheKey?`${so}${d.cacheKey}`:null,k=g&&!d.bypassCache?Ta(o,g):null,_=(b,w)=>{const x=ss(b,w),N=ha(b,w);return!N&&k?{status:"stale",data:k.data,fetched_at:k.fetched_at,source:"cache",route:f,error:{http_status:b,message:x}}:{status:"error",data:null,fetched_at:null,source:"none",route:f,error:{http_status:N?401:b,message:x}}};if(!((v=a?.host)!=null&&v.request))return _(null,"ctx.host.request indispon\xEDvel neste runtime");const h=async b=>{const w=u++;return a.host.request({url:t,method:"POST",headers:{Authorization:`Bearer ${b}`,"Content-Type":"application/json",Accept:"application/json, text/event-stream","User-Agent":r},body:JSON.stringify({jsonrpc:"2.0",id:w,method:"tools/call",params:{name:p,arguments:m}}),timeoutMs:n})};let S=await s();if(!S)return _(401,xt);try{let b=!1,w=await h(S);if((C=>{if(C.status===401)return!0;if(C.status>=200&&C.status<300){const $=Zn(C.body);if(!$.ok&&$.isUnauthorized)return!0}return!1})(w)&&!b)if(b=!0,e.refreshToken){const C=await e.refreshToken(S).catch(()=>null);if(typeof C=="string"&&C.trim().length>0&&C.trim()!==S)S=C.trim(),w=await h(S);else return _(401,xt)}else{const C=await l.getAccessTokenResult({force:!0,failedToken:S}).catch(()=>null);if(C!=null&&C.expired)return _(401,xt);if(C!=null&&C.transientError)return _(C.httpStatus,C.error||"Falha tempor\xE1ria ao renovar sess\xE3o");if(C!=null&&C.token&&C.token!==S)S=C.token,w=await h(S);else return _(401,xt)}if(w.status===401)return _(401,xt);if(w.status<200||w.status>=300){let C=`HTTP ${w.status}`;try{const $=w.body?JSON.parse(w.body):null;C=((y=$?.error)==null?void 0:y.message)||$?.message||$?.error||C}catch{}return _(w.status,String(C))}const x=Zn(w.body);if(!x.ok)return _(x.isUnauthorized?401:w.status,x.message);const N=d.transform?d.transform(x.data):x.data,M=new Date(i()).toISOString();return g&&Ho(o,g,{fetched_at:M,data:N,route:f}),d.isEmpty&&d.isEmpty(N)?{status:"empty",data:N,fetched_at:M,source:"mcp",route:f}:{status:"live",data:N,fetched_at:M,source:"mcp",route:f}}catch(b){return _(null,b!=null&&b.message?String(b.message):"Erro de rede ao consultar MCP")}}return{mcpUrl:t,callTool:c,getProfile:async p=>{const m=await c("user_get_profile",{},{cacheKey:"user_profile",bypassCache:p?.bypassCache,transform:d=>{const v=d!=null&&d.user&&typeof d.user=="object"?d.user:d||{};return{id:typeof v.id=="number"?v.id:void 0,username:v.username||v.name||void 0,email:v.email||void 0,balance:typeof v.balance=="number"?v.balance:void 0,role:v.role||void 0,status:v.status||void 0,allowed_groups:Array.isArray(v.allowed_groups)?v.allowed_groups:void 0,concurrency:typeof v.concurrency=="number"?v.concurrency:void 0}}});return m.status==="live"&&m.data&&l.saveAccountIdentity(m.data).catch(()=>{}),m},getDashboard:p=>c("user_get_dashboard",{},{cacheKey:"user_dashboard",bypassCache:p?.bypassCache,transform:m=>{const d=m&&typeof m=="object"?m:{};return{total_api_keys:ce(d.total_api_keys),active_api_keys:ce(d.active_api_keys),total_requests:ce(d.total_requests),total_input_tokens:ce(d.total_input_tokens),total_output_tokens:ce(d.total_output_tokens),total_cache_creation_tokens:ce(d.total_cache_creation_tokens),total_cache_read_tokens:ce(d.total_cache_read_tokens),total_cache_tokens:ce(d.total_cache_tokens),total_tokens:ce(d.total_tokens),total_cost:ce(d.total_cost),total_actual_cost:ce(d.total_actual_cost,ce(d.total_cost)),today_requests:ce(d.today_requests),today_input_tokens:ce(d.today_input_tokens),today_output_tokens:ce(d.today_output_tokens),today_cache_creation_tokens:ce(d.today_cache_creation_tokens),today_cache_read_tokens:ce(d.today_cache_read_tokens),today_cache_tokens:ce(d.today_cache_tokens),today_tokens:ce(d.today_tokens),today_cost:ce(d.today_cost),today_actual_cost:ce(d.today_actual_cost,ce(d.today_cost)),average_duration_ms:ce(d.average_duration_ms),rpm:ce(d.rpm),tpm:ce(d.tpm)}}}),getUsageStats:async(p={},m)=>{const d=ya({api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream}),v=ls(),y=ya({...d,timezone:p.timezone&&p.timezone!==v?p.timezone:void 0}),f=`usage_stats:${JSON.stringify(y)}`,g=p.todayDateKey||uo(i());if(p.end_date&&p.end_date<g&&!(m!=null&&m.bypassCache)){const k=Ta(o,`${so}${f}`);if(k!=null&&k.data){const _=k.data;return{status:ce(_.total_requests)===0&&ce(_.total_tokens)===0&&ce(_.total_actual_cost)===0?"empty":"live",data:_,fetched_at:k.fetched_at,source:"cache",route:"mcp:user_get_usage_stats"}}}return c("user_get_usage_stats",Object.keys(d).length>0?{query:d}:{},{cacheKey:f,bypassCache:m?.bypassCache,transform:k=>{const _=k&&typeof k=="object"?k:{},h=ce(_.total_cost??_.cost),S=ce(_.total_actual_cost??_.actual_cost,h);return{..._,total_requests:ce(_.total_requests??_.requests),total_input_tokens:ce(_.total_input_tokens??_.input_tokens),total_output_tokens:ce(_.total_output_tokens??_.output_tokens),total_cache_tokens:ce(_.total_cache_tokens??_.cache_tokens),total_tokens:ce(_.total_tokens??_.tokens),total_cost:h,total_actual_cost:S,average_duration_ms:ce(_.average_duration_ms??_.avg_duration_ms)}},isEmpty:k=>ce(k.total_requests)===0&&ce(k.total_tokens)===0&&ce(k.total_actual_cost)===0})},listUsage:(p={},m)=>{const d=Math.min(Vo,Math.max(1,Number(p.page_size||100))),v=ya({page:p.page??1,page_size:d,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,stream:p.stream});return c("user_list_usage",{query:v},{cacheKey:`usage_list:${JSON.stringify(v)}`,bypassCache:m?.bypassCache,transform:y=>{const f=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.data)?y.data:[],g=ce(y?.total,f.length),k=ce(y?.page_size,d)||d;return{items:f,total:g,page:ce(y?.page,Number(p.page||1)),page_size:k,pages:y?.pages!==void 0?ce(y.pages):Math.max(1,Math.ceil(g/k))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listApiKeys:(p={},m)=>{const d=Math.min(Vo,Math.max(1,Number(p.page_size||100))),v=ya({page:p.page??1,page_size:d,search:p.search,status:p.status,group_id:p.group_id});return c("user_list_api_keys",{query:v},{cacheKey:`api_keys:${JSON.stringify(v)}`,bypassCache:m?.bypassCache,transform:y=>{const f=Array.isArray(y)?y:Array.isArray(y?.items)?y.items:Array.isArray(y?.keys)?y.keys:Array.isArray(y?.data)?y.data:[],g=ce(y?.total,f.length),k=ce(y?.page_size,d)||d;return{items:f,total:g,page:ce(y?.page,Number(p.page||1)),page_size:k,pages:y?.pages!==void 0?ce(y.pages):Math.max(1,Math.ceil(g/k))}},isEmpty:y=>!Array.isArray(y.items)||y.items.length===0})},listGroups:p=>c("user_list_groups",{},{cacheKey:"user_groups",bypassCache:p?.bypassCache,transform:m=>Array.isArray(m)?m:Array.isArray(m?.groups)?m.groups:Array.isArray(m?.items)?m.items:Array.isArray(m?.data)?m.data:[],isEmpty:m=>!Array.isArray(m)||m.length===0}),getPlatformQuotas:p=>c("user_get_platform_quotas",{},{cacheKey:"platform_quotas",bypassCache:p?.bypassCache,transform:m=>{if(Array.isArray(m))return{platform_quotas:m,quotas:m};const d=m&&typeof m=="object"?m:{},v=Array.isArray(d.platform_quotas)?d.platform_quotas:Array.isArray(d.quotas)?d.quotas:Array.isArray(d.items)?d.items:[];return{...d,platform_quotas:v}}}),getModelCatalog:(p={},m)=>{const d=ya({if_none_match:p.if_none_match});return c("user_get_model_catalog",Object.keys(d).length>0?{query:d}:{},{bypassCache:m?.bypassCache??!0})},fetchDailyUsageCurve:async p=>{const m="mcp:user_get_usage_stats(daily_curve)",d=Yn(p.start_date,p.end_date);if(d.length===0)return{status:"empty",data:{trend:[],start_date:p.start_date,end_date:p.end_date,granularity:"day"},fetched_at:new Date(i()).toISOString(),source:"mcp",route:m};const v=p.todayDateKey||uo(i()),y=Math.min(Xn,Math.max(1,Number(p.concurrency??Xn)));let f=null,g=!1,k=!1,_=null,h=null;const S=await ar(d,y,async C=>{var $,q;const z=C<v,I=Qo(C,p);if(z&&!p.bypassCache){const F=Ta(o,I);if(F!=null&&F.data)return k=!0,(!h||F.fetched_at>h)&&(h=F.fetched_at),{ok:!0,point:F.data}}if(f)return{ok:!1,error:f};const K=ya({start_date:C,end_date:C,timezone:p.timezone,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model}),P=await c("user_get_usage_stats",{query:K},{bypassCache:!0});if(P.status==="error"){if((($=P.error)==null?void 0:$.http_status)===401?f=P.error:!_&&P.error&&(_=P.error),((q=P.error)==null?void 0:q.http_status)!==401){const F=Ta(o,I);if(F!=null&&F.data)return k=!0,{ok:!0,point:F.data}}return{ok:!1,error:P.error||{http_status:null,message:"Erro ao consultar dia"}}}const H=P.data||{},L={date:C,requests:ce(H.total_requests),input_tokens:ce(H.total_input_tokens),output_tokens:ce(H.total_output_tokens),cache_creation_tokens:ce(H.total_cache_creation_tokens),cache_read_tokens:ce(H.total_cache_read_tokens,ce(H.total_cache_tokens)),total_tokens:ce(H.total_tokens),cost:ce(H.total_cost),actual_cost:ce(H.total_actual_cost,ce(H.total_cost))},Z=P.fetched_at||new Date(i()).toISOString();return g=!0,(!h||Z>h)&&(h=Z),Ho(o,I,{fetched_at:Z,data:L,route:m}),{ok:!0,point:L}});if(f)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:f};const b=[];let w=0;for(const C of S)C.ok?b.push(C.point):w+=1;if(b.length===0)return{status:"error",data:null,fetched_at:null,source:"none",route:m,error:_||{http_status:null,message:"N\xE3o foi poss\xEDvel carregar a curva de uso via MCP."}};const x={trend:b,start_date:p.start_date,end_date:p.end_date,granularity:"day"},N=b.some(C=>C.requests>0||C.total_tokens>0||C.actual_cost>0),M=h||new Date(i()).toISOString();return w>0&&!g?{status:"stale",data:x,fetched_at:M,source:"cache",route:m,error:_||void 0}:{status:N?"live":"empty",data:x,fetched_at:M,source:g?"mcp":k?"cache":"mcp",route:m,..._&&w>0?{error:_}:{}}},fetchPaginatedUsageLogs:async(p={},m={})=>{var d,v,y,f,g,k;const _="mcp:user_list_usage(paginated)",h=Math.min(Vo,Math.max(1,Number(p.pageSize??Vo))),S=Math.max(1,Number(p.maxPages??Du)),b=L=>c("user_list_usage",{query:ya({page:L,page_size:h,start_date:p.start_date,end_date:p.end_date,timezone:p.timezone,period:p.period,api_key_id:p.api_key_id,group_id:p.group_id,model:p.model,stream:p.stream})},{cacheKey:`usage_list_p${L}_${h}_${p.start_date||""}_${p.end_date||""}_${p.model||""}_${p.api_key_id||""}_${p.group_id||""}`,bypassCache:p.bypassCache,transform:Z=>{const F=Array.isArray(Z)?Z:Array.isArray(Z?.items)?Z.items:Array.isArray(Z?.data)?Z.data:[],D=ce(Z?.total,F.length),Q=ce(Z?.page_size,h)||h;return{items:F,total:D,page:ce(Z?.page,L),page_size:Q,pages:Z?.pages!==void 0?ce(Z.pages):Math.max(1,Math.ceil(D/Q))}}}),w=[];let x=0,N=0,M=!1,C=null,$=!1;const q=await b(1);if(q.status==="error")return{status:"error",data:null,fetched_at:null,source:"none",route:_,error:q.error};q.status==="stale"&&($=!0),q.fetched_at&&(C=q.fetched_at);const z=Array.isArray((d=q.data)==null?void 0:d.items)?q.data.items:[];w.push(...z),N=1,typeof((v=q.data)==null?void 0:v.total)=="number"&&q.data.total>x&&(x=q.data.total);const I=typeof((y=q.data)==null?void 0:y.pages)=="number"&&q.data.pages>0?q.data.pages:x>0?Math.ceil(x/h):null;if(z.length>=h&&S>1&&(I===null||I>1)){const L=I!==null?Math.min(S,I):S,Z=[];for(let F=2;F<=L;F++)Z.push(F);if(Z.length>0){const F=await ar(Z,Xn,D=>b(D));for(let D=0;D<F.length;D++){const Q=F[D];if(Q.status==="error"){if(((f=Q.error)==null?void 0:f.http_status)===401)return{status:"error",data:null,fetched_at:null,source:"none",route:_,error:Q.error};M=!0;break}Q.status==="stale"&&($=!0),Q.fetched_at&&(!C||Q.fetched_at>C)&&(C=Q.fetched_at);const V=Array.isArray((g=Q.data)==null?void 0:g.items)?Q.data.items:[];if(w.push(...V),N+=1,typeof((k=Q.data)==null?void 0:k.total)=="number"&&Q.data.total>x&&(x=Q.data.total),V.length<h)break}}}(x>w.length||I!==null&&I>S||N===S&&w.length>=S*h)&&(M=!0);const K=Math.max(x,w.length);K>w.length&&(M=!0);const P={items:w,total:K,pagesFetched:N,maxPages:S,pageSize:h,truncated:M,sampleSize:w.length,notice:M&&w.length>0?gs(w.length):null,byModel:cs(w),byGroup:ps(w,m),byApiKey:ms(w),byAgent:oo(w)},H=C||new Date(i()).toISOString();return w.length===0?{status:"empty",data:P,fetched_at:H,source:$?"cache":"mcp",route:_}:{status:$?"stale":"live",data:P,fetched_at:H,source:$?"cache":"mcp",route:_}}}}function fs(a){const e=String(a||"").trim().toLowerCase();return e?e.includes("openai")?"OpenAI":e.includes("anthropic")||e.includes("claude")?"Claude":e.includes("antigravity")?"Antigravity":e.includes("gemini")?"Gemini":e.includes("grok")?"Grok":a.replace(/^nexusmind_/,""):"Roteador local"}function Uu(a){if(a.length===0)return null;const e=[...a].sort((t,o)=>t-o);return e[Math.floor(e.length/2)]}async function vs(a,e={}){const t=e.now??(()=>Date.now()),o="local:router-telemetry",n=new Map;try{const l=await Ya(a),u=Array.isArray(l?.recent_events)?l.recent_events:[];for(const s of u){const c=String(s.provider||"nexusmind_router").trim()||"nexusmind_router";let p=n.get(c);p||(p={id:c,label:fs(c),ok:0,total:0,latencies:[],source:"local_router"},n.set(c,p)),p.total+=1,Number(s.status)>=200&&Number(s.status)<300&&(p.ok+=1);const m=Number(s.latency_ms);Number.isFinite(m)&&m>0&&p.latencies.push(m)}}catch{}try{const l=e.qualityBench??Pa();for(const u of Object.values(l||{})){if(!u||typeof u!="object")continue;const s=String(u.group||"quality_bench").trim()||"quality_bench";let c=n.get(s);c||(c={id:s,label:fs(s),ok:0,total:0,latencies:[],source:"quality_bench"},n.set(s,c)),c.total+=1,u.online&&u.toolCallOk!==!1&&(c.ok+=1),typeof u.latencyMs=="number"&&Number.isFinite(u.latencyMs)&&u.latencyMs>0&&c.latencies.push(u.latencyMs)}}catch{}const r=Array.from(n.values()).filter(l=>l.total>0).map(l=>({id:l.id,label:l.label,availabilityPct:Math.round(l.ok/l.total*1e3)/10,p50Ms:Uu(l.latencies),requests:l.total,source:l.source})).sort((l,u)=>u.requests-l.requests),i=new Date(t()).toISOString();return r.length===0?{status:"empty",data:[],fetched_at:i,source:"none",route:o}:{status:"live",data:r,fetched_at:i,source:"mcp",route:o}}function Vt(a){if(typeof a!="string")return!1;const e=a.trim();return!(e.length<8||e.includes("***")||e.includes("...")||e.includes("\u2022\u2022"))}function Ru(){try{const a=new URL(qo),e=a.hostname.startsWith("api.")?a.hostname:`api.${a.hostname}`;return`${a.protocol}//${e}`}catch{return"https://api.nexusmind.digital"}}const ct=Ru(),at=`${ct}/v1`,Ia=`${ct}/v1beta`,hs=`${ct}/antigravity/v1beta`;function La(a){return`${a}_API_KEY`}const or=Object.freeze({openai:{platformKey:"openai",label:"OpenAI",logoKey:"openai",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,piApi:"openai-responses",piBaseUrl:at,apiKeyEnv:La("OPENAI"),defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,isGeneric:!1},anthropic:{platformKey:"anthropic",label:"Anthropic",logoKey:"claude",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"anthropic",baseUrl:ct,piApi:"anthropic-messages",piBaseUrl:ct,apiKeyEnv:La("ANTHROPIC"),defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,isGeneric:!1},gemini:{platformKey:"gemini",label:"Gemini",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,nativeBaseUrl:Ia,piApi:"google-generative-ai",piBaseUrl:Ia,apiKeyEnv:La("GEMINI"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},antigravity:{platformKey:"antigravity",label:"Antigravity",logoKey:"gemini",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,nativeBaseUrl:hs,piApi:"google-generative-ai",piBaseUrl:hs,apiKeyEnv:La("ANTIGRAVITY"),defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,isGeneric:!1},grok:{platformKey:"grok",label:"Grok",logoKey:"grok",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,piApi:"openai-completions",piBaseUrl:at,apiKeyEnv:La("GROK"),defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,isGeneric:!1}}),Bu=Object.freeze({openai:"nexusmind_openai",anthropic:"nexusmind_anthropic",gemini:"nexusmind_gemini",antigravity:"nexusmind_antigravity",grok:"nexusmind_grok"});function It(a,e){const t=String(a||"").trim().toLowerCase();if(t==="claude")return"anthropic";if(t==="xai")return"grok";if(t==="google"||t==="google-ai"||t==="vertex-gemini")return"gemini";if(t)return t;const o=String(e||"").trim().toLowerCase();return o.includes("antigravity")?"antigravity":o.includes("gemini")?"gemini":o.includes("claude")||o.includes("anthropic")?"anthropic":o.includes("grok")||o.includes("xai")?"grok":o.includes("openai")||o.includes("gpt")?"openai":"custom"}function nr(a){return String(a||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"group"}function co(a,e){const t=It(a,e),o=or[t];if(o)return o;const n=t==="custom"?String(e||"").trim()||"Grupo":t.charAt(0).toUpperCase()+t.slice(1),r=nr(t==="custom"?e||"custom":t).toUpperCase();return{platformKey:t,label:n,logoKey:"generic",accentToken:"var(--accent-9)",accentSoftToken:"var(--accent-3)",accentBorderToken:"var(--accent-7)",engine:"openai",baseUrl:at,piApi:"openai-completions",piBaseUrl:at,apiKeyEnv:La(`NEXUSMIND_${r}`),defaultModel:"",defaultCtx:131072,defaultOut:8192,isGeneric:!0}}function po(a,e){const t=It(a.platform,a.name),o=Bu[t];if(o&&!e.has(o))return e.add(o),o;const n=nr(a.name||t),r=n.startsWith("nexusmind_")?n:`nexusmind_${n}`;if(!e.has(r))return e.add(r),r;const i=`${r}_${a.id}`;return e.add(i),i}function ju(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"1x":`${Number(a.toFixed(2))}x`}function ys(a){const e=Array.isArray(a.keys)?a.keys:[],t=a.rates&&typeof a.rates=="object"?a.rates:{},o=a.localKeys&&typeof a.localKeys=="object"?a.localKeys:{},n=new Map;for(const p of e)!p||typeof p.group_id!="number"||String(p.status||"active").toLowerCase()!=="active"||n.has(p.group_id)||n.set(p.group_id,p);const r=!!a.onlyKeyedGroups&&n.size>0,i=new Map;for(const p of Array.isArray(a.groups)?a.groups:[])if(p&&typeof p.id=="number"){if(r&&!n.has(p.id))continue;i.set(p.id,p)}for(const p of e)if(p!=null&&p.group&&typeof p.group.id=="number"){if(r&&!n.has(p.group.id))continue;i.has(p.group.id)||i.set(p.group.id,p.group)}const l={openai:1,anthropic:2,antigravity:3,grok:4,gemini:5},u=Array.from(i.values()).sort((p,m)=>{const d=l[It(p.platform,p.name)]??99,v=l[It(m.platform,m.name)]??99;return d!==v?d-v:String(p.name||"").localeCompare(String(m.name||""))}),s=new Set,c=[];for(const p of u){const m=po(p,s),d=co(p.platform,p.name),v=n.get(p.id)||null,y=typeof o[m]=="string"?o[m].trim():"",f=typeof v?.key=="string"?v.key.trim():"",g=Vt(f)?f:Vt(y)?y:"",k=!!g,_=!!(v||k),h=String(p.name||d.label).trim()||d.label,S=_&&!k?`chave ${h} sem segredo neste computador`:null,b=String(p.status||"active").toLowerCase(),w=b==="active",x=w&&_;let N=null;w?_?S&&(N=S):N="Sem chave ativa vinculada a este grupo":N=`Grupo inativo na conta (${b})`;const M=t[String(p.id)],C=typeof M=="number"&&Number.isFinite(M)&&M>0?M:typeof p.rate_multiplier=="number"&&Number.isFinite(p.rate_multiplier)&&p.rate_multiplier>0?p.rate_multiplier:1,$=h.toLowerCase().startsWith("nexusmind")?h:`NexusMind ${h}`;c.push({id:m,groupId:p.id,platformKey:d.platformKey,platformLabel:d.label,groupName:h,displayName:$,description:String(p.description||"").trim()||`Grupo ${h} (${d.label}) via NexusMind Gateway`,logoKey:d.logoKey,accentToken:d.accentToken,accentSoftToken:d.accentSoftToken,accentBorderToken:d.accentBorderToken,rateMultiplier:C,subscriptionType:String(p.subscription_type||"standard"),isExclusive:!!p.is_exclusive,status:b,hasActiveKey:_,hasLocalSecret:k,missingSecretWarning:S,enabled:x,disabledReason:N,activeKeyId:v?.id??null,activeKeyName:v?.name??null,defaultKey:g,defaultModel:d.defaultModel,defaultCtx:d.defaultCtx,defaultOut:d.defaultOut,engine:d.engine,baseUrl:d.baseUrl,nativeBaseUrl:d.nativeBaseUrl,piApi:d.piApi,piBaseUrl:d.piBaseUrl,apiKeyEnv:d.apiKeyEnv,isGenericPlatform:d.isGeneric,isOfflineFallback:!1})}return c}function rr(a={}){return[{id:"nexusmind_openai",platform:"openai",name:"Saldo OpenAI"},{id:"nexusmind_anthropic",platform:"anthropic",name:"Saldo Claude"},{id:"nexusmind_antigravity",platform:"antigravity",name:"Antigravity-Saldo"},{id:"nexusmind_grok",platform:"grok",name:"Grok"},{id:"nexusmind_gemini",platform:"gemini",name:"Gemini-Saldo"}].map(e=>{const t=co(e.platform,e.name),o=typeof a[e.id]=="string"?a[e.id].trim():"",n=Vt(o);return{id:e.id,groupId:null,platformKey:t.platformKey,platformLabel:t.label,groupName:e.name,displayName:`NexusMind ${e.name}`,description:`${e.name} (modo offline \u2014 sem conex\xE3o)`,logoKey:t.logoKey,accentToken:t.accentToken,accentSoftToken:t.accentSoftToken,accentBorderToken:t.accentBorderToken,rateMultiplier:1,subscriptionType:"standard",isExclusive:!1,status:"offline",hasActiveKey:n,hasLocalSecret:n,missingSecretWarning:n?null:`chave ${e.name} sem segredo neste computador`,enabled:n,disabledReason:n?null:"Sem conex\xE3o e sem chave local em auth.json",activeKeyId:null,activeKeyName:null,defaultKey:n?o:"",defaultModel:t.defaultModel,defaultCtx:t.defaultCtx,defaultOut:t.defaultOut,engine:t.engine,baseUrl:t.baseUrl,nativeBaseUrl:t.nativeBaseUrl,piApi:t.piApi,piBaseUrl:t.piBaseUrl,apiKeyEnv:t.apiKeyEnv,isGenericPlatform:t.isGeneric,isOfflineFallback:!0}})}function ir(a){const e={};for(const t of a)t!=null&&t.id&&(e[t.id]=t);return e}async function sr(a,e){var t;const o=await e.getToken(),n=Pt(o,e.preferMcp);let r,i,l=null;if(n){const v=Tt(a,{mcpUrl:e.mcpUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now?()=>e.now().getTime():void 0}),[y,f]=await Promise.all([v.listGroups(),v.listApiKeys({page:1,page_size:100})]);r=y,i=f}else{const v=ga(a,{baseUrl:e.baseUrl,getToken:()=>o,storage:e.storage,timeoutMs:e.timeoutMs,now:e.now}),[y,f,g]=await Promise.all([v.listAvailableGroups(),v.listApiKeys({page:1,page_size:100}),v.getUserGroupRates()]);r=y,i=f,l=g}const u=Array.isArray(r.data)?r.data:[],s=Array.isArray((t=i.data)==null?void 0:t.items)?i.data.items:[],c=l!=null&&l.data&&typeof l.data=="object"?l.data:null;if((r.status==="error"||r.status==="empty")&&u.length===0&&s.length===0)return{status:r.status==="error"?"error":"empty",data:null,fetched_at:r.fetched_at||i.fetched_at||null,source:r.source,route:n?"mcp:user_list_api_keys":"/groups/available",error:r.error||i.error};const p=e.onlyKeyedGroups!==void 0?e.onlyKeyedGroups:s.length>0,m=ys({groups:u,keys:s,rates:c,localKeys:e.localKeys,onlyKeyedGroups:p}),d=r.status==="stale"||i.status==="stale";return{status:m.length===0?"empty":d?"stale":"live",data:m,fetched_at:r.fetched_at||i.fetched_at||(e.now?e.now():new Date).toISOString(),source:r.source!=="none"?r.source:i.source,route:n?"mcp:user_list_api_keys":"/groups/available",...r.error||i.error?{error:r.error||i.error}:{}}}function bs(a){const e={};for(const t of a)t!=null&&t.id&&(e[t.id]={id:t.id,groupName:t.groupName,platform:t.platformKey,engine:t.engine,api_key_env:t.apiKeyEnv,base_url:t.baseUrl,...t.nativeBaseUrl?{native_base_url:t.nativeBaseUrl}:{},display_name:t.displayName,description:t.description,default_ctx:t.defaultCtx,default_out:t.defaultOut,default_model:t.defaultModel,pi_api:t.piApi,pi_baseUrl:t.piBaseUrl,rate_multiplier:t.rateMultiplier,enabled:t.enabled,has_active_key:t.hasActiveKey,has_local_secret:t.hasLocalSecret,missing_secret_warning:t.missingSecretWarning});return e}const lr="nm_model_catalog_snapshot_v1",xs=5*60*1e3,ks=10*60*1e3,mo="chave sem segredo neste computador",ws="o Pi v\xEA as mudan\xE7as depois de reiniciar o Buzz";let dr=null;function go(a){dr=a}function ur(){return dr}const Ku=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function Wu(a){if(typeof TextEncoder<"u")return new TextEncoder().encode(a);const e=[];for(let t=0;t<a.length;t++){let o=a.charCodeAt(t);o<128?e.push(o):o<2048?e.push(192|o>>6,128|o&63):e.push(224|o>>12,128|o>>6&63,128|o&63)}return new Uint8Array(e)}function Gu(a){const e=Wu(a),t=e.length*8,o=Math.ceil((e.length+9)/64)*64,n=new Uint8Array(o);n.set(e),n[e.length]=128;const r=new DataView(n.buffer);r.setUint32(o-8,Math.floor(t/4294967296),!1),r.setUint32(o-4,t>>>0,!1);let i=1779033703,l=3144134277,u=1013904242,s=2773480762,c=1359893119,p=2600822924,m=528734635,d=1541459225;const v=new Uint32Array(64);for(let y=0;y<o;y+=64){for(let x=0;x<16;x++)v[x]=r.getUint32(y+x*4,!1);for(let x=16;x<64;x++){const N=(v[x-15]>>>7|v[x-15]<<25)^(v[x-15]>>>18|v[x-15]<<14)^v[x-15]>>>3,M=(v[x-2]>>>17|v[x-2]<<15)^(v[x-2]>>>19|v[x-2]<<13)^v[x-2]>>>10;v[x]=v[x-16]+N+v[x-7]+M>>>0}let f=i,g=l,k=u,_=s,h=c,S=p,b=m,w=d;for(let x=0;x<64;x++){const N=(h>>>6|h<<26)^(h>>>11|h<<21)^(h>>>25|h<<7),M=h&S^~h&b,C=w+N+M+Ku[x]+v[x]>>>0,$=(f>>>2|f<<30)^(f>>>13|f<<19)^(f>>>22|f<<10),q=f&g^f&k^g&k,z=$+q>>>0;w=b,b=S,S=h,h=_+C>>>0,_=k,k=g,g=f,f=C+z>>>0}i=i+f>>>0,l=l+g>>>0,u=u+k>>>0,s=s+_>>>0,c=c+h>>>0,p=p+S>>>0,m=m+b>>>0,d=d+w>>>0}return[i,l,u,s,c,p,m,d].map(y=>y.toString(16).padStart(8,"0")).join("")}function cr(a){if(a===null||typeof a!="object")return JSON.stringify(a);if(Array.isArray(a))return`[${a.map(t=>cr(t)).join(",")}]`;const e=a;return`{${Object.keys(e).sort().map(t=>`${JSON.stringify(t)}:${cr(e[t])}`).join(",")}}`}function pr(a){const e={keys:[...a.keys].sort((t,o)=>t.id-o.id).map(t=>({id:t.id,name:t.name,status:t.status,group_id:t.group_id,expires_at:t.expires_at})),groups:[...a.groups].sort((t,o)=>t.id-o.id||t.provider_id.localeCompare(o.provider_id)).map(t=>({id:t.id,provider_id:t.provider_id,name:t.name,platform:t.platform,rate_multiplier:t.rate_multiplier,has_key:t.has_key,has_local_secret:t.has_local_secret,accounts:t.accounts,models:[...t.models].sort((o,n)=>o.id.localeCompare(n.id)).map(o=>({id:o.id,price:o.price,context_window:o.context_window,max_output:o.max_output,input:[...o.input].sort(),reasoning:o.reasoning,available:o.available}))}))};return Gu(cr(e))}function ta(a){if(a==null||a==="")return null;const e=Number(a);return Number.isFinite(e)?e:null}function mr(a,e=1){const t=Number(a);return Number.isFinite(t)&&t>0?t:e}function Vu(a){const e=String(a||"").trim().toLowerCase();return e==="litellm"||e==="models.dev"||e==="openrouter"||e==="override"||e==="channel"||e==="none"?e:"none"}function Hu(a,e){if(!a||typeof a!="object")return{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:e};const t=Vu(a.source),o=ta(a.input_per_mtok),n=ta(a.output_per_mtok),r=ta(a.cache_read_per_mtok),i=ta(a.cache_write_per_mtok),l=mr(a.effective_multiplier,e);return t==="none"||o===null&&n===null?{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:l}:{input_per_mtok:o,output_per_mtok:n,cache_read_per_mtok:r,cache_write_per_mtok:i,source:t,effective_multiplier:l}}function Qu(a,e){const t=String(typeof a=="string"?a:a?.id||"").trim();if(!t)return null;const o=typeof a=="object"&&a!==null?a:{},n=Array.isArray(o.input)?o.input.map(i=>String(i||"").trim()).filter(Boolean):[],r=Array.isArray(o.thinking_levels)?o.thinking_levels.map(i=>String(i||"").trim()).filter(Boolean):void 0;return{id:t,...typeof o.name=="string"&&o.name.trim()?{name:o.name.trim()}:{},price:Hu(o.price,e),context_window:ta(o.context_window??o.contextWindow),max_output:ta(o.max_output??o.maxTokens),input:n,reasoning:typeof o.reasoning=="boolean"?o.reasoning:null,available:typeof o.available=="boolean"?o.available:!0,...r&&r.length>0?{thinking_levels:r}:{},...typeof o.tier=="string"&&o.tier.trim()?{tier:o.tier.trim()}:{}}}function _s(a){const e=new Map,t=new Map,o=new Map;if(!a)return{byProviderId:e,byGroupId:t,byKeyId:o};if(Array.isArray(a)){for(const n of a){const r=String(n?.secret||"").trim();r&&(n.providerId&&e.set(String(n.providerId).trim(),r),typeof n.groupId=="number"&&Number.isFinite(n.groupId)&&t.set(n.groupId,r),typeof n.keyId=="number"&&Number.isFinite(n.keyId)&&o.set(n.keyId,r))}return{byProviderId:e,byGroupId:t,byKeyId:o}}for(const[n,r]of Object.entries(a)){const i=String(r||"").trim();i&&e.set(n.trim(),i)}return{byProviderId:e,byGroupId:t,byKeyId:o}}function Ss(a,e){if(e&&String(e).trim())return String(e).trim();const t=String(a||"").trim();return t?t.length<=10?`${t.slice(0,3)}\u2026`:`${t.slice(0,6)}\u2026${t.slice(-4)}`:""}function Cs(a,e={}){const t=e.nowIso||new Date().toISOString(),o=_s(e.localKeys),n=Array.isArray(a?.keys)?a.keys:[],r=Array.isArray(a?.groups)?a.groups:[],i=new Set,l=new Map,u=[...r].sort((d,v)=>Number(d?.id??0)-Number(v?.id??0));for(const d of u){const v=Number(d?.id);if(!Number.isFinite(v))continue;const y=typeof d?.provider_id=="string"&&d.provider_id.trim()?d.provider_id.trim():null;if(y&&!i.has(y))i.add(y),l.set(v,y);else{const f=po({id:v,name:String(d?.name||""),platform:String(d?.platform||"")},i);l.set(v,f)}}const s=n.filter(d=>d&&typeof d=="object").map(d=>{const v=Number(d.id),y=typeof d.group_id=="number"&&Number.isFinite(d.group_id)?d.group_id:null,f=y!==null?l.get(y):void 0,g=!!(o.byKeyId.has(v)||y!==null&&o.byGroupId.has(y)||f&&o.byProviderId.has(f));return{id:Number.isFinite(v)?v:0,name:String(d.name||"").trim()||`Chave #${v}`,status:String(d.status||"active").trim().toLowerCase(),key_hint:Ss(null,d.key_hint),group_id:y,expires_at:typeof d.expires_at=="string"?d.expires_at:null,has_local_secret:g}}),c=new Map;for(const d of s){if(d.group_id===null)continue;const v=c.get(d.group_id)||[];v.push(d),c.set(d.group_id,v)}const p=u.filter(d=>d&&typeof d=="object").map(d=>{const v=Number(d.id),y=String(d.name||"").trim()||`Grupo #${v}`,f=It(d.platform,y),g=l.get(v)||po({id:v,name:y,platform:f},i),k=mr(d.rate_multiplier,1),_=c.get(v)||[],h=_.some(I=>I.status==="active"),S=typeof d.has_key=="boolean"?d.has_key:h,b=!!(o.byProviderId.has(g)||o.byGroupId.has(v)||_.some(I=>I.has_local_secret)),w=S&&!b,x=w?mo:null,N=Array.isArray(d.models)?d.models:[],M=new Map;for(const I of N){const K=Qu(I,k);K&&!M.has(K.id)&&M.set(K.id,K)}const C=d.endpoints&&typeof d.endpoints=="object"?d.endpoints:{},$={openai:typeof C.openai=="string"&&C.openai.trim()?C.openai.trim():at,anthropic:typeof C.anthropic=="string"&&C.anthropic.trim()?C.anthropic.trim():ct,...typeof C.gemini=="string"&&C.gemini.trim()?{gemini:C.gemini.trim()}:f==="gemini"?{gemini:Ia}:{}},q=d.accounts&&typeof d.accounts=="object"?d.accounts:null,z=q?{active:Math.max(0,Number(q.active)||0),rate_limited:Math.max(0,Number(q.rate_limited)||0),error:Math.max(0,Number(q.error)||0)}:null;return{id:Number.isFinite(v)?v:0,provider_id:g,name:y,platform:f,rate_multiplier:k,has_key:S,has_local_secret:b,warning:x,needs_key_paste:w,endpoints:$,accounts:z,models:Array.from(M.values()).sort((I,K)=>I.id.localeCompare(K.id)),keys:_}}),m=(typeof a?.hash=="string"&&a.hash.trim()?a.hash.trim():"")||pr({keys:s,groups:p});return{generated_at:typeof a?.generated_at=="string"&&a.generated_at.trim()?a.generated_at.trim():t,synced_at:t,hash:m,source:e.source??"mcp",keys:s,groups:p}}function Ea(){return{hasChanges:!1,affectsPi:!1,groupsAdded:[],groupsRemoved:[],keysAdded:[],keysRemoved:[],groupDiffs:[],totalModelsAdded:0,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:0}}function Ju(a,e){return a.input_per_mtok!==e.input_per_mtok||a.output_per_mtok!==e.output_per_mtok||a.cache_read_per_mtok!==e.cache_read_per_mtok||a.cache_write_per_mtok!==e.cache_write_per_mtok||a.source!==e.source}function Ns(a,e){if(!a){const g=e.groups.map(S=>({id:S.id,providerId:S.provider_id,name:S.name,modelCount:S.models.length})),k=e.keys.map(S=>({id:S.id,name:S.name,groupId:S.group_id})),_=e.groups.reduce((S,b)=>S+b.models.length,0),h=e.groups.reduce((S,b)=>S+b.models.filter(w=>!w.available).length,0);return{hasChanges:g.length>0||k.length>0||_>0,affectsPi:_>0||g.length>0,groupsAdded:g,groupsRemoved:[],keysAdded:k,keysRemoved:[],groupDiffs:[],totalModelsAdded:_,totalModelsRemoved:0,totalPriceChanges:0,totalUnavailable:h}}const t=new Map;for(const g of a.groups)t.set(g.id,g);const o=new Map;for(const g of e.groups)o.set(g.id,g);const n=new Map;for(const g of a.keys)n.set(g.id,g);const r=new Map;for(const g of e.keys)r.set(g.id,g);const i=[],l=[],u=[],s=[],c=[];for(const g of e.keys)n.has(g.id)||u.push({id:g.id,name:g.name,groupId:g.group_id});for(const g of a.keys)r.has(g.id)||s.push({id:g.id,name:g.name,groupId:g.group_id});let p=0,m=0,d=0,v=0;for(const g of e.groups){const k=t.get(g.id);if(!k){i.push({id:g.id,providerId:g.provider_id,name:g.name,modelCount:g.models.length}),p+=g.models.length,v+=g.models.filter(M=>!M.available).length;continue}const _=new Map;for(const M of k.models)_.set(M.id,M);const h=new Map;for(const M of g.models)h.set(M.id,M);const S=[],b=[],w=[],x=[],N=[];for(const M of g.models){const C=_.get(M.id);C?(Ju(C.price,M.price)&&w.push({modelId:M.id,beforeInput:C.price.input_per_mtok,afterInput:M.price.input_per_mtok,beforeOutput:C.price.output_per_mtok,afterOutput:M.price.output_per_mtok}),C.available&&!M.available?x.push(M.id):!C.available&&M.available&&N.push(M.id)):(S.push(M.id),M.available||x.push(M.id))}for(const M of k.models)h.has(M.id)||b.push(M.id);(S.length>0||b.length>0||w.length>0||x.length>0||N.length>0)&&(c.push({groupId:g.id,providerId:g.provider_id,groupName:g.name,modelsAdded:S,modelsRemoved:b,priceChanges:w,becameUnavailable:x,becameAvailable:N}),p+=S.length,m+=b.length,d+=w.length,v+=x.length)}for(const g of a.groups)o.has(g.id)||(l.push({id:g.id,providerId:g.provider_id,name:g.name}),m+=g.models.length);const y=i.length>0||l.length>0||u.length>0||s.length>0||c.length>0,f=i.length>0||l.length>0||p>0||m>0||d>0||c.some(g=>g.becameUnavailable.length>0||g.becameAvailable.length>0);return{hasChanges:y,affectsPi:f,groupsAdded:i,groupsRemoved:l,keysAdded:u,keysRemoved:s,groupDiffs:c,totalModelsAdded:p,totalModelsRemoved:m,totalPriceChanges:d,totalUnavailable:v}}function Ms(a){if(!a.hasChanges)return null;const e=[];for(const o of a.groupsAdded)e.push(o.modelCount>0?`+grupo ${o.name} (${o.modelCount} ${o.modelCount===1?"modelo":"modelos"})`:`+grupo ${o.name}`);for(const o of a.groupsRemoved)e.push(`-grupo ${o.name}`);for(const o of a.groupDiffs){const n=[];o.modelsAdded.length>0&&n.push(`+${o.modelsAdded.length} ${o.modelsAdded.length===1?"modelo":"modelos"}`),o.modelsRemoved.length>0&&n.push(`-${o.modelsRemoved.length} ${o.modelsRemoved.length===1?"modelo":"modelos"}`),o.priceChanges.length>0&&n.push(`${o.priceChanges.length} ${o.priceChanges.length===1?"pre\xE7o atualizado":"pre\xE7os atualizados"}`),o.becameUnavailable.length>0&&n.push(`${o.becameUnavailable.length} ${o.becameUnavailable.length===1?"indispon\xEDvel":"indispon\xEDveis"}`),o.becameAvailable.length>0&&n.push(`${o.becameAvailable.length} ${o.becameAvailable.length===1?"reativado":"reativados"}`),n.length>0&&e.push(`${o.groupName}: ${n.join(", ")}`)}if(e.length===0&&(a.keysAdded.length>0&&e.push(`+${a.keysAdded.length} ${a.keysAdded.length===1?"chave":"chaves"}`),a.keysRemoved.length>0&&e.push(`-${a.keysRemoved.length} ${a.keysRemoved.length===1?"chave":"chaves"}`)),e.length===0)return null;const t=e.slice(0,3).join(" \xB7 ")+(e.length>3?` (+${e.length-3})`:"");return a.affectsPi?`${t} \u2014 ${ws}`:t}function As(a,e={}){const t=[];for(const o of a.groups){if(!o.models||o.models.length===0)continue;const n=It(o.platform,o.name)==="anthropic",r=n?"anthropic-messages":"openai-completions",i=n?o.endpoints.anthropic||ct:o.endpoints.openai||at,l=o.models.filter(s=>s.available!==!1).map(s=>{const c={id:s.id,name:s.name||s.id};return typeof s.context_window=="number"&&Number.isFinite(s.context_window)&&s.context_window>0&&(c.contextWindow=s.context_window),typeof s.max_output=="number"&&Number.isFinite(s.max_output)&&s.max_output>0&&(c.maxTokens=s.max_output),typeof s.reasoning=="boolean"&&(c.reasoning=s.reasoning),Array.isArray(s.thinking_levels)&&s.thinking_levels.length>0&&(c.thinkingLevels=[...s.thinking_levels]),Array.isArray(s.input)&&s.input.length>0&&(c.input=[...s.input]),s.price.source!=="none"&&s.price.input_per_mtok!==null&&s.price.output_per_mtok!==null&&(c.cost={input:s.price.input_per_mtok,output:s.price.output_per_mtok,...s.price.cache_read_per_mtok!==null?{cacheRead:s.price.cache_read_per_mtok}:{},...s.price.cache_write_per_mtok!==null?{cacheWrite:s.price.cache_write_per_mtok}:{}}),typeof s.tier=="string"&&s.tier.trim()&&(c.tier=s.tier.trim()),c});if(l.length===0)continue;const u=o.name.toLowerCase().startsWith("nexusmind")?o.name:`NexusMind ${o.name}`;t.push({id:o.provider_id,name:u,api:r,baseUrl:i,models:l})}return{version:1,generatedAt:a.generated_at,source:e.sourceVersion||"nexusmind-buzz-plugin",providers:t}}function zs(a){const e={};for(const t of a.groups){if(!t.models||t.models.length===0)continue;const o=co(t.platform,t.name),n=o.engine,r=n==="anthropic"?t.endpoints.anthropic||ct:t.endpoints.openai||at,i=t.models.filter(u=>u.available!==!1).map(u=>{const s={name:u.id};return typeof u.context_window=="number"&&Number.isFinite(u.context_window)&&u.context_window>0&&(s.context_limit=u.context_window),u.price.source!=="none"&&u.price.input_per_mtok!==null&&u.price.output_per_mtok!==null&&(s.input_token_cost=u.price.input_per_mtok/1e6,s.output_token_cost=u.price.output_per_mtok/1e6),s});if(i.length===0)continue;const l=t.name.toLowerCase().startsWith("nexusmind")?t.name:`NexusMind ${t.name}`;e[`custom_${t.provider_id}`]={name:`custom_${t.provider_id}`,engine:n,display_name:l,description:`Grupo ${t.name} (${o.label}) via NexusMind Gateway`,api_key_env:o.apiKeyEnv,base_url:r,models:i,supports_streaming:!0,requires_auth:!0}}return e}function Xu(a,e={}){return async({piCatalog:t,gooseProviders:o})=>{var n;if(!((n=a?.host)!=null&&n.writeFile))return{piWritten:!1,gooseWritten:!1,piPath:null,goosePaths:[]};const r=`${(e.piAgentDir||"~/.pi/agent/extensions/nexusmind").replace(/\/+$/,"")}/catalog.json`,i=e.gooseConfigDir||"~/.config/goose/custom_providers";let l=!1,u=!1;const s=[];try{await a.host.writeFile(r,`${JSON.stringify(t,null,2)}
`),l=!0}catch(c){return{piWritten:!1,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar catalog.json do Pi"}}try{for(const[c,p]of Object.entries(o)){const m=`${i.replace(/\/+$/,"")}/${c}.json`;await a.host.writeFile(m,`${JSON.stringify(p,null,2)}
`),s.push(m)}u=s.length>0}catch(c){return{piWritten:l,gooseWritten:!1,piPath:r,goosePaths:s,error:c!=null&&c.message?String(c.message):"Falha ao gravar provedores Goose"}}return{piWritten:l,gooseWritten:u,piPath:r,goosePaths:s}}}function Zu(){try{if(typeof localStorage<"u"&&localStorage)return localStorage}catch{}return null}function Yu(a){if(!a)return null;try{const e=a.getItem(lr);if(!e)return null;const t=JSON.parse(e);if(t&&typeof t=="object"&&typeof t.hash=="string"&&Array.isArray(t.groups))return t}catch{}return null}function gr(a,e){if(a)try{a.setItem(lr,JSON.stringify(e))}catch{}}async function ec(a,e,t,o){var n,r,i,l;const[u,s]=await Promise.all([e.listApiKeys({page:1,page_size:100},{bypassCache:!0}),e.listGroups({bypassCache:!0})]),c=Array.isArray((n=u.data)==null?void 0:n.items)?u.data.items:[],p=Array.isArray(s.data)?s.data:[];if(u.status==="error"&&s.status==="error"&&c.length===0&&p.length===0)return{ok:!1,error:((r=u.error)==null?void 0:r.message)||((i=s.error)==null?void 0:i.message)||"Falha ao carregar chaves e grupos no fallback"};const m=new Map;for(const _ of p)_&&typeof _.id=="number"&&m.set(_.id,_);for(const _ of c)_!=null&&_.group&&typeof _.group.id=="number"&&!m.has(_.group.id)?m.set(_.group.id,_.group):typeof _?.group_id=="number"&&!m.has(_.group_id)&&m.set(_.group_id,{id:_.group_id,name:_.name||`Grupo #${_.group_id}`,description:"",platform:"",rate_multiplier:1,is_exclusive:!1,status:"active",subscription_type:"standard",daily_limit_usd:null,weekly_limit_usd:null,monthly_limit_usd:null});const d=_s(t),v=new Set,y=Array.from(m.values()).sort((_,h)=>_.id-h.id),f=[],g=[];for(const _ of y){const h=It(_.platform,_.name),S=po(_,v),b=mr(_.rate_multiplier,1),w=c.filter(I=>I&&I.group_id===_.id);let x=d.byProviderId.get(S)||d.byGroupId.get(_.id)||"";const N=w.map(I=>{const K=d.byKeyId.get(I.id)||(typeof I.key=="string"&&I.key.trim()?I.key.trim():"")||x;!x&&K&&(x=K);const P={id:I.id,name:String(I.name||`Chave #${I.id}`),status:String(I.status||"active").toLowerCase(),key_hint:Ss(I.key,I.key_hint),group_id:_.id,expires_at:typeof I.expires_at=="string"?I.expires_at:null,has_local_secret:!!K};return f.push(P),P}),M=N.some(I=>I.status==="active")||!!x,C=!!x,$=M&&!C,q=$?mo:null;let z=[];if(C&&(l=a?.host)!=null&&l.request)try{const I=await a.host.request({url:`${at}/models`,method:"GET",headers:{Authorization:`Bearer ${x}`,Accept:"application/json","User-Agent":"BuzzDesktop/2.3"},timeoutMs:12e3});if(I.status>=200&&I.status<300&&I.body){const K=JSON.parse(I.body),P=Array.isArray(K?.data)?K.data:Array.isArray(K)?K:[],H=new Set;for(const L of P){const Z=String(typeof L=="string"?L:L?.id||"").trim();!Z||H.has(Z)||(H.add(Z),z.push({id:Z,price:{input_per_mtok:null,output_per_mtok:null,cache_read_per_mtok:null,cache_write_per_mtok:null,source:"none",effective_multiplier:b},context_window:ta(L?.context_window??L?.context_length),max_output:ta(L?.max_output??L?.max_completion_tokens),input:Array.isArray(L?.input)?L.input:[],reasoning:typeof L?.reasoning=="boolean"?L.reasoning:null,available:!0}))}z.sort((L,Z)=>L.id.localeCompare(Z.id))}}catch{}g.push({id:_.id,provider_id:S,name:String(_.name||`Grupo #${_.id}`).trim(),platform:h,rate_multiplier:b,has_key:M,has_local_secret:C,warning:q,needs_key_paste:$,endpoints:{openai:at,anthropic:ct,...h==="gemini"?{gemini:Ia}:{}},accounts:null,models:z,keys:N})}const k=pr({keys:f,groups:g});return{ok:!0,snapshot:{generated_at:o,synced_at:o,hash:k,source:"fallback",keys:f,groups:g}}}function aa(a){const e=a!==void 0?a:dr;return!e||!Array.isArray(e.groups)?[]:e.groups}function fo(a,e){const t=aa(e).find(o=>{if(typeof a=="number")return o.id===a;const n=String(a||"").trim().toLowerCase();return o.provider_id.toLowerCase()===n||o.name.toLowerCase()===n||String(o.id)===n});return t?t.models:[]}function fr(a,e,t){const o=String(a||"").trim();if(!o)return null;if(e!=null&&e!==""){const n=fo(e,t).find(r=>r.id===o);return n?n.price:null}for(const n of aa(t)){const r=n.models.find(i=>i.id===o);if(r)return r.price}return null}function vo(a,e={}){return(a||[]).map(t=>{var o,n,r;const i=co(t.platform,t.name),l=t.keys.find(m=>m.status==="active")||t.keys[0]||null,u=typeof e[t.provider_id]=="string"?e[t.provider_id].trim():"",s=t.has_key,c=t.has_key?t.warning||null:"Sem chave ativa vinculada a este grupo",p=t.name.toLowerCase().startsWith("nexusmind")?t.name:`NexusMind ${t.name}`;return{id:t.provider_id,groupId:t.id,platformKey:i.platformKey,platformLabel:i.label,groupName:t.name,displayName:p,description:`Grupo ${t.name} (${i.label}) \xB7 ${t.models.length} modelos`,logoKey:i.logoKey,accentToken:i.accentToken,accentSoftToken:i.accentSoftToken,accentBorderToken:i.accentBorderToken,rateMultiplier:t.rate_multiplier,subscriptionType:"standard",isExclusive:!1,status:"active",hasActiveKey:t.has_key,enabled:s,disabledReason:c,activeKeyId:l?.id??null,activeKeyName:l?.name??null,defaultKey:u,defaultModel:((o=t.models[0])==null?void 0:o.id)||i.defaultModel,defaultCtx:((n=t.models[0])==null?void 0:n.context_window)||i.defaultCtx,defaultOut:((r=t.models[0])==null?void 0:r.max_output)||i.defaultOut,engine:i.engine,baseUrl:t.endpoints.openai||i.baseUrl,nativeBaseUrl:t.endpoints.gemini||i.nativeBaseUrl,piApi:i.piApi,piBaseUrl:i.piApi==="anthropic-messages"?t.endpoints.anthropic||i.piBaseUrl:t.endpoints.openai||i.piBaseUrl,apiKeyEnv:i.apiKeyEnv,isGenericPlatform:i.isGeneric,isOfflineFallback:!1,hasLocalSecret:!!u,missingSecretWarning:t.needs_key_paste?t.warning||`chave ${t.name} sem segredo neste computador`:null}})}function $s(a,e={}){const t=e.storage!==void 0?e.storage:Zu(),o=e.staleMs??xs,n=e.pollIntervalMs??ks,r=e.now??(()=>Date.now()),i=e.targetWriter??Xu(a,{piAgentDir:e.piAgentDir,gooseConfigDir:e.gooseConfigDir}),l=e.mcpClient??Tt(a,{mcpUrl:e.mcpUrl,getToken:e.getToken??(()=>null),storage:t,now:r});let u=Yu(t);u&&go(u);let s=null,c=null;const p=new Set,m=h=>{for(const S of p)try{S(h)}catch{}},d=()=>{if(!(u!=null&&u.synced_at))return!0;const h=Date.parse(u.synced_at);return Number.isFinite(h)?r()-h>=o:!0};async function v(h={}){var S,b,w;const x=!!h.force,N=h.reason??(x?"manual":"open");if(N==="open"&&!x&&u&&!d())return{status:"fresh",reason:N,source:"cache",unchanged:!0,filesWritten:!1,snapshot:u,diff:Ea(),banner:null,writeResult:null};const M=new Date(r()).toISOString(),C=e.getLocalKeys?await Promise.resolve(e.getLocalKeys()).catch(()=>({})):{},$=u,q=!x&&$!=null&&$.hash?$.hash:void 0;let z=null,I=!1;if(e.forceFallback)I=!0;else{const D=await l.getModelCatalog(q?{if_none_match:q}:{},{bypassCache:!0});if(D.status==="live"&&D.data){const Q=D.data;if(Q&&typeof Q=="object"&&Q.unchanged===!0&&$){const V={...$,synced_at:M};u=V,go(V),gr(t,V);const j={status:"unchanged",reason:N,source:"mcp",unchanged:!0,filesWritten:!1,snapshot:V,diff:Ea(),banner:null,writeResult:null};return m(j),j}z=Cs(Q,{localKeys:C,nowIso:M,source:"mcp"})}else if(D.status==="error"&&qu((S=D.error)==null?void 0:S.http_status,(b=D.error)==null?void 0:b.message))I=!0;else{const Q={status:"error",reason:N,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ea(),banner:null,writeResult:null,error:((w=D.error)==null?void 0:w.message)||"Falha ao sincronizar cat\xE1logo via MCP"};return m(Q),Q}}if(I){const D=await ec(a,l,C,M);if(!D.ok){const Q={status:"error",reason:N,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ea(),banner:null,writeResult:null,error:D.error};return m(Q),Q}z=D.snapshot}if(!z){const D={status:"error",reason:N,source:"none",unchanged:!0,filesWritten:!1,snapshot:$,diff:Ea(),banner:null,writeResult:null,error:"Cat\xE1logo vazio ou inv\xE1lido"};return m(D),D}if($&&$.hash===z.hash){const D={...$,synced_at:M};u=D,go(D),gr(t,D);const Q={status:"unchanged",reason:N,source:z.source,unchanged:!0,filesWritten:!1,snapshot:D,diff:Ea(),banner:null,writeResult:null};return m(Q),Q}const K=Ns($,z),P=As(z,{sourceVersion:e.sourceVersion}),H=zs(z),L=await i({snapshot:z,piCatalog:P,gooseProviders:H});u=z,go(z),gr(t,z);const Z=Ms(K),F={status:"updated",reason:N,source:z.source,unchanged:!1,filesWritten:!!(L!=null&&L.piWritten||L!=null&&L.gooseWritten),snapshot:z,diff:K,banner:Z,writeResult:L,...L!=null&&L.error?{error:L.error}:{}};return m(F),F}function y(h={}){return s||(s=v(h).finally(()=>{s=null}),s)}function f(){return g(),y({force:!1,reason:"open"}),c=setInterval(()=>{y({force:!1,reason:"interval"})},n),()=>g()}function g(){c!==null&&(clearInterval(c),c=null)}function k(){return y({force:!0,reason:"key_change"})}function _(h){return p.add(h),()=>{p.delete(h)}}return{sync:y,startAutoRefresh:f,stopAutoRefresh:g,notifyKeyChanged:k,subscribe:_,isStale:d,getSnapshot:()=>u,groupsWithModels:()=>aa(u),modelsByGroup:h=>fo(h,u),priceOf:(h,S)=>fr(h,S,u)}}const vr={strategy:"balanced",forceFree:!1,maxCostPerReqUsd:null,autoAssignBlocked:[],tierPins:{}},Ps="/Users/heltonfraga/.buzz/.scratch/nexusmind-model-ranking.json",tc=["/Users/heltonfraga/.buzz/.scratch/nm_usage_summary.json","~/.buzz/.scratch/nm_usage_summary.json"],ac=["/Users/heltonfraga/.buzz/.scratch/nm_usage.json","~/.buzz/.scratch/nm_usage.json"],oc="nexusmind_model_ranking",Ts="nexusmind_routing_policy";function ba(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Ts);if(!t)return{...vr};const o=JSON.parse(t);return{strategy:["balanced","speed","quality","cost"].includes(o?.strategy)?o.strategy:"balanced",forceFree:!!(o!=null&&o.forceFree),maxCostPerReqUsd:typeof o?.maxCostPerReqUsd=="number"&&o.maxCostPerReqUsd>0?o.maxCostPerReqUsd:null,autoAssignBlocked:Array.isArray(o?.autoAssignBlocked)?o.autoAssignBlocked.map(String):[],tierPins:o!=null&&o.tierPins&&typeof o.tierPins=="object"?{...o.tierPins}:{}}}catch{return{...vr}}}function nc(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,Ts,JSON.stringify(a))}catch{}}function Is(a){return typeof a=="string"?a:a instanceof Uint8Array?new TextDecoder("utf-8").decode(a):a instanceof ArrayBuffer?new TextDecoder("utf-8").decode(new Uint8Array(a)):ArrayBuffer.isView(a)?new TextDecoder("utf-8").decode(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)):String(a??"")}function kt(a,e){const t=String(a||"").toLowerCase(),o=Object.values(e),n=r=>o.find(i=>i.platformKey===r&&i.defaultKey)||o.find(i=>i.platformKey===r);if(t.includes("grok")){const r=e.nexusmind_grok||n("grok");if(r)return r}if(t.includes("/")||t.includes(":free")){const r=e.nexusmind_openai||n("openai");if(r)return r}if(t.includes("antigravity")||t.includes("thinking")||t.includes("-high")||t.includes("-medium")||t.includes("-low")){const r=e.nexusmind_antigravity||n("antigravity");if(r)return r}if(t.includes("gemini")){const r=e.nexusmind_gemini||n("gemini")||e.nexusmind_antigravity||n("antigravity");if(r)return r}if(t.includes("claude")){const r=e.nexusmind_anthropic||n("anthropic");if(r)return r}return e.nexusmind_openai?e.nexusmind_openai:o.find(r=>!!r.defaultKey)||o[0]}async function oa(a){var e;const t=a?.host;if(typeof t?.readFile!="function")return{sampleSize:0,byModel:{}};for(const o of tc)try{const n=await t.readFile(o);if(!n)continue;const r=JSON.parse(Is(n));if(r&&typeof r.byModel=="object"&&r.sampleSize>0)return{sampleSize:Number(r.sampleSize||0),byModel:r.byModel}}catch{}for(const o of ac)try{const n=await t.readFile(o);if(!n||(typeof n=="string"?n.length:n?.byteLength??0)>12e6)continue;const r=JSON.parse(Is(n)),i=Array.isArray((e=r?.data)==null?void 0:e.items)?r.data.items:Array.isArray(r?.items)?r.items:Array.isArray(r)?r:[];if(i.length===0)continue;const l=new Map;for(const s of i){const c=String(s?.model||"").trim();if(!c)continue;let p=l.get(c);p||(p={calls:0,durSum:0,durN:0,ttftSum:0,ttftN:0,cost:0,inputTok:0,cacheReadTok:0,lastSeen:null},l.set(c,p)),p.calls+=1;const m=Number(s?.actual_cost??s?.total_cost??0);Number.isFinite(m)&&m>=0&&(p.cost+=m);const d=Number(s?.duration_ms);Number.isFinite(d)&&d>0&&d<6e5&&(p.durSum+=d,p.durN+=1);const v=Number(s?.first_token_ms);Number.isFinite(v)&&v>0&&v<12e4&&(p.ttftSum+=v,p.ttftN+=1);const y=Number(s?.input_tokens??0),f=Number(s?.cache_read_tokens??0);Number.isFinite(y)&&y>0&&(p.inputTok+=y),Number.isFinite(f)&&f>0&&(p.cacheReadTok+=f),typeof s?.created_at=="string"&&(!p.lastSeen||s.created_at>p.lastSeen)&&(p.lastSeen=s.created_at)}const u={};for(const[s,c]of l.entries()){const p=c.inputTok+c.cacheReadTok;u[s]={calls:c.calls,avgDurationMs:c.durN>0?Math.round(c.durSum/c.durN):null,avgFirstTokenMs:c.ttftN>0?Math.round(c.ttftSum/c.ttftN):null,totalCostUsd:Number(c.cost.toFixed(4)),avgCostUsd:c.calls>0?Number((c.cost/c.calls).toFixed(6)):0,cacheHitPct:p>0?Number((c.cacheReadTok/p*100).toFixed(1)):null,lastSeenAt:c.lastSeen}}return{sampleSize:i.length,byModel:u}}catch{}return{sampleSize:0,byModel:{}}}function rc(a,e,t,o,n){const r=e==="geral"?"tier2_balanced":e,{capability:i,tierMatch:l}=Do(a,r),u=t?.calls??0,s=u>0?Math.min(100,Math.round(Math.log10(u+1)*26)):0;let c=60;o?.status==="ok"&&typeof o.latency=="number"?c=Math.max(15,Math.min(100,Math.round(100-o.latency/1e3*12))):t!=null&&t.avgFirstTokenMs&&t.avgFirstTokenMs>0?c=Math.max(20,Math.min(98,Math.round(100-t.avgFirstTokenMs/1e3*8))):t!=null&&t.avgDurationMs&&t.avgDurationMs>0&&(c=Math.max(20,Math.min(95,Math.round(100-t.avgDurationMs/1e3*1.4))));const p=t?.avgCostUsd??0,m=p<=0?100:Math.max(10,Math.round(100-Math.min(90,p*1800)));let d;n.strategy==="speed"||e==="tier1_fast"||e==="decision"?d=c*.4+l*.3+s*.15+i*.15:n.strategy==="quality"||e==="tier3_frontier"||e==="reasoning"?d=i*.48+l*.32+s*.1+c*.1:n.strategy==="cost"?d=m*.4+l*.25+s*.2+i*.15:d=i*.32+l*.28+s*.22+c*.18,t!=null&&t.cacheHitPct&&t.cacheHitPct>=50&&(d+=Math.min(5,(t.cacheHitPct-40)/12));const v=Ft(a);return n.forceFree?d+=v?18:-25:v&&(d-=20),o?.status==="ok"?d+=8:o?.status==="error"&&(d-=60),{score:Number(Math.max(0,Math.min(100,d)).toFixed(1)),capabilityScore:i,tierMatchScore:l,adoptionScore:s,speedScore:c}}const ic=["group/frontier","group/reasoning","group/code","group/fast"],sc={tier1_fast:"group/fast",decision:"group/fast",tier2_balanced:"group/code",tier3_frontier:"group/frontier",reasoning:"group/reasoning"};function lc(a){const{modelId:e,targetTier:t,isDisabled:o,accessMode:n,cpRow:r,qEntry:i,controlPlaneTierLadders:l}=a,u=e.toLowerCase(),s=l,c=[];if(s&&typeof s=="object")for(const p of ic){const m=s[p];Array.isArray(m)&&m.some(d=>String(d?.model||"").trim().toLowerCase()===u)&&c.push(p)}if(o||n==="blocked"||r?.policyState==="blocked")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"bloqueado"};if(r!=null&&r.quarantined||r!=null&&r.quarantineReason||i){const p=String(r?.quarantineReason||i?.reason||"quarentena ativa").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`quarentena: ${p}`}}if(n==="vip"||r?.policyState==="vip")return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"VIP"};if(!r)return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"eval reprovado: sem eval no Control Plane"};if(r.evalApproved===!1){const p=String(r.error||(r.toolCallOk===!1?"tool-calling falhou":r.online===!1?"offline no eval":"nota abaixo do corte")).trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${p}`}}if(r.online===!1){const p=String(r.error||"offline no eval").trim();return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`eval reprovado: ${p}`}}if(s&&typeof s=="object"){const p=sc[t];if(p?c.includes(p):c.length>0)return{inLadder:!0,ladderTiers:c,ladderExclusionReason:null};if(c.length>0){const m=c.map(d=>d.replace("group/","tier/")).join(", ");return{inLadder:!1,ladderTiers:c,ladderExclusionReason:`fora deste tier (em ${m})`}}return{inLadder:!1,ladderTiers:c,ladderExclusionReason:"fora da escada do Control Plane"}}return{inLadder:r.evalApproved===!0,ladderTiers:c,ladderExclusionReason:r.evalApproved===!0?null:"eval reprovado: sem aprova\xE7\xE3o no Control Plane"}}function na(a){var e,t,o,n;const r=a.tier||"geral",i={...vr,...a.policy||{},forceFree:((e=a.policy)==null?void 0:e.forceFree)??a.avoidFree===!1,autoAssignBlocked:Array.isArray((t=a.policy)==null?void 0:t.autoAssignBlocked)?a.policy.autoAssignBlocked:[],tierPins:(o=a.policy)!=null&&o.tierPins?{...a.policy.tierPins}:{}},l=new Set(a.disabledModels||[]),u=new Set(i.autoAssignBlocked.map(S=>S.toLowerCase())),s=a.liveProbes||{},c=a.qualityBench||{},p=a.quarantines||{},m=new Map;for(const S of a.controlPlaneModels||[]){const b=String(S?.model||"").trim();b&&m.set(b.toLowerCase(),S)}const d=new Map;for(const S of a.controlPlaneModels||[]){const b=String(S?.model||"").trim();if(!b||ut(b))continue;const w=S.provider&&a.groups[S.provider]||kt(b,a.groups);d.set(b,{id:b,group:w})}if(a.catalogSnapshot){const S=aa(a.catalogSnapshot);for(const b of S){const w=vo([b])[0],x=a.groups[b.provider_id]||{id:b.provider_id,platformKey:w?.platformKey||b.platform||"openai",groupName:w?.groupName||b.name,displayName:w?.displayName||b.name,defaultKey:w?.defaultKey||"",defaultModel:((n=b.models[0])==null?void 0:n.id)||"",defaultCtx:w?.defaultCtx||128e3,defaultOut:w?.defaultOut||8192};for(const N of fo(b.provider_id,a.catalogSnapshot)){const M=String(N?.id||"").trim();!M||ut(M)||d.has(M)||d.set(M,{id:M,group:x})}}}for(const S of a.catalogModels||[]){const b=String(S?.id||"").trim();if(!b||ut(b)||d.has(b))continue;const w=S.primaryGroup&&a.groups[S.primaryGroup]||Array.isArray(S.groups)&&S.groups[0]&&a.groups[S.groups[0]]||kt(b,a.groups);d.set(b,{id:b,group:w})}for(const S of Object.keys(a.usageByModel||{}))!ut(S)&&!d.has(S)&&d.set(S,{id:S,group:kt(S,a.groups)});for(const S of Object.values(a.groups))S.defaultModel&&!ut(S.defaultModel)&&!d.has(S.defaultModel)&&d.set(S.defaultModel,{id:S.defaultModel,group:S});const v=S=>{var b;const w=[];for(const x of d.values()){const N=a.usageByModel[x.id],M=s[x.id],C=c[x.id],$=m.get(x.id.toLowerCase()),q=p[x.id],z=l.has(x.id),I=ut(x.id);if(I)continue;const K=$?.policyState==="blocked",P=a.vipPolicy?za(x.id,x.group.id,a.vipPolicy,a.disabledModels):z||K||u.has(x.id.toLowerCase())?"blocked":$?.policyState==="vip"?"vip":"auto",H=I||K||u.has(x.id.toLowerCase())||P!=="auto",L=!!($!=null&&$.quarantined)||!!($!=null&&$.quarantineReason),Z=!!q||L,F=$?.quarantineReason||q?.reason,D=lc({modelId:x.id,targetTier:S,isDisabled:z,accessMode:P,cpRow:$,qEntry:q,controlPlaneTierLadders:a.controlPlaneTierLadders}),Q=Ft(x.id),V=N?.avgCostUsd??$?.avgCostUsd??0,j=i.maxCostPerReqUsd!==null&&V>0&&V>i.maxCostPerReqUsd,ue=i.forceFree?!Q:!1,ae=M?.status==="ok"?!0:M?.status==="error"?!1:typeof $?.online=="boolean"?$.online:C?C.online:null,E=typeof $?.toolCallOk=="boolean"?$.toolCallOk:C?C.toolCallOk:null,Y=!z&&!H&&!Z&&ae!==!1&&E!==!1&&!j&&!ue,J=rc(x.id,S,N,M,i);let R=J.score;if($&&typeof $.evalScore=="number"){const ge=(b=$.tierScores)==null?void 0:b[S];R=Number(Math.max(0,Math.min(100,typeof ge=="number"?ge:$.evalScore)).toFixed(1))}else C&&(R=C.online?Number(Math.max(0,Math.min(100,J.score*.55+C.qualityScore*.45+(C.toolCallOk?6:-10))).toFixed(1)):Math.max(0,Number((J.score-50).toFixed(1))));Z&&(R=Math.max(0,Number((R-45).toFixed(1)))),P==="blocked"&&(R=0),w.push({rank:0,model:x.id,group:x.group.id,platform:x.group.platformKey,isFree:Q,isDisabled:z,autoAssignBlocked:H,accessMode:P,quarantined:Z,quarantineReason:F,inLadder:D.inLadder,ladderTiers:D.ladderTiers,ladderExclusionReason:D.ladderExclusionReason,qualityScore:typeof $?.qualityScore=="number"?$.qualityScore:C?C.qualityScore:null,toolCallOk:E,eligibleForAuto:Y,score:z?-1:R,capabilityScore:J.capabilityScore,tierMatchScore:J.tierMatchScore,adoptionScore:J.adoptionScore,speedScore:J.speedScore,online:ae,pingLatencyMs:typeof M?.latency=="number"?M.latency:$?.latencyMs??C?.latencyMs??null,pingError:M?.errorMsg||(C!=null&&C.online||C==null?void 0:C.errorMsg),calls:N?.calls??$?.calls??0,avgDurationMs:N?.avgDurationMs??null,avgFirstTokenMs:N?.avgFirstTokenMs??null,cacheHitPct:N?.cacheHitPct??null,avgCostUsd:V,totalCostUsd:N?.totalCostUsd??0})}return w.sort((x,N)=>{if(x.isDisabled!==N.isDisabled)return x.isDisabled?1:-1;const M=x.accessMode==="blocked",C=N.accessMode==="blocked";if(M!==C)return M?1:-1;if(x.online===!1!=(N.online===!1))return x.online===!1?1:-1;const $=x.toolCallOk===!0,q=N.toolCallOk===!0;return $!==q?$?-1:1:N.score!==x.score?N.score-x.score:N.calls!==x.calls?N.calls-x.calls:(x.pingLatencyMs??999999)-(N.pingLatencyMs??999999)}),w.forEach((x,N)=>{x.rank=N+1}),w},y=["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],f={};let g=[];for(const S of y){const b=v(S);S===r&&(g=b);const w=i.tierPins[S],x=w?b.find(M=>M.model===w&&!M.isDisabled&&!M.autoAssignBlocked&&M.online!==!1):void 0,N=x||b.find(M=>M.eligibleForAuto)||b.find(M=>!M.isDisabled&&!M.autoAssignBlocked&&M.online!==!1)||null;f[S]=N?{model:N.model,group:N.group,platform:N.platform,score:N.score,pingLatencyMs:N.pingLatencyMs,calls:N.calls,online:N.online,avgCostUsd:N.avgCostUsd,cacheHitPct:N.cacheHitPct,pinned:!!x}:null}const k=a.usageSampleSize>0,_=Object.values(s).some(S=>S.status==="ok"||S.status==="error"),h=k&&_?"gateway_usage+live_probe":k?"gateway_usage":_?"live_probe":"catalog";return{version:2,generatedAt:new Date().toISOString(),source:h,usageSampleSize:a.usageSampleSize,tier:r,policy:i,bestByTier:f,models:g}}async function hr(a,e){var t,o;const n=JSON.stringify({...e,models:e.models.slice(0,80)},null,2);try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,oc,n)}catch{}const r=a?.host;if(typeof r?.writeFile=="function")try{return await r.writeFile(Ps,n),!0}catch{}if(typeof r?.spawn=="function")try{const i=btoa(unescape(encodeURIComponent(n))),l=`import base64, os; p=${JSON.stringify(Ps)}; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(base64.b64decode(${JSON.stringify(i)}))`;return await(await r.spawn("python",{args:[l]})).exited,!0}catch{}return!1}const dc=[{brand:"claude",keys:["ClaudeLogoArtwork","ClaudeLogoIcon","ClaudeIcon","claude"]},{brand:"openai",keys:["CodexLogoArtwork","OpenAILogoArtwork","OpenAILogoIcon","openai","codex"]},{brand:"grok",keys:["GrokLogoIcon","GrokLogoArtwork","GrokIcon","grok"]},{brand:"deepseek",keys:["DeepSeekLogoIcon","DeepSeekLogoArtwork","DeepSeekIcon","deepseek"]},{brand:"glm",keys:["ZaiLogoIcon","ZaiLogoArtwork","ZaiIcon","glm","zai"]},{brand:"kimi",keys:["KimiLogoIcon","KimiLogoArtwork","KimiIcon","kimi"]},{brand:"goose",keys:["GooseLogoIcon","GooseLogoArtwork","goose"]},{brand:"pi",keys:["PiLogoIcon","PiLogoArtwork","pi"]},{brand:"hermes",keys:["HermesLogoArtwork","HermesLogoIcon","hermes"]},{brand:"builderlab",keys:["BuilderlabLogoIcon","BuilderlabLogoArtwork","builderlab"]}];let Ls=!1;function Oa(a,e){if(!(!a||typeof a!="object"&&typeof a!="function"))try{return a[e]}catch{return}}function Fa(a){var e,t;const o={foundNames:[]};if(!a||typeof a!="object")return o;const n=[];try{const l=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("icons"):null;l&&typeof l=="object"&&n.push(l)}catch{}try{const l=typeof((t=a.reflect)==null?void 0:t.get)=="function"?a.reflect.get("ui"):null;if(l&&typeof l=="object"){n.push(l);const u=Oa(l,"icons");u&&typeof u=="object"&&n.push(u)}}catch{}const r=Oa(a,"ui");if(r&&typeof r=="object"){n.push(r);const l=Oa(r,"icons");l&&typeof l=="object"&&n.push(l)}const i=Oa(a,"icons");i&&typeof i=="object"&&n.push(i),!r&&!Oa(a,"reflect")&&!i&&n.push(a);for(const{brand:l,keys:u}of dc)for(const s of n){let c=!1;for(const p of u){const m=Oa(s,p);if(typeof m=="function"){o[l]=m,o.foundNames.includes(p)||o.foundNames.push(p),c=!0;break}}if(c)break}if(!Ls&&n.length>0){Ls=!0;try{console.info("[NEXUSMIND] Probe de \xEDcones do host:",o.foundNames.length>0?o.foundNames.join(", "):"nenhum logo exposto; usando artworks oficiais locais")}catch{}}return o}function xa(a){const e=String(a.model||"").trim().toLowerCase(),t=String(a.platform||"").trim().toLowerCase(),o=String(a.groupId||"").trim().toLowerCase(),n=String(a.groupLabel||"").trim().toLowerCase();if(e){if(e.includes("claude")||e.startsWith("anthropic/"))return"claude";if(e.startsWith("gpt-")||e.includes("/gpt-")||/^o[134]($|[-_])/.test(e)||e.includes("codex")||e.startsWith("openai/")||e.includes("chatgpt"))return"openai";if(e.includes("gemma"))return"google";if(e.includes("gemini")||e.includes("imagen"))return"gemini";if(e.startsWith("google/"))return"google";if(e.includes("antigravity"))return"antigravity";if(e.includes("grok")||e.startsWith("xai/")||e.startsWith("x-ai/"))return"grok";if(e.includes("nemotron")||e.startsWith("nvidia/")||e.includes("nvidia-"))return"nvidia";if(e.includes("deepseek"))return"deepseek";if(e.includes("glm")||e.includes("zhipu")||e.startsWith("zai/")||e.startsWith("z-ai/"))return"glm";if(e.includes("kimi")||e.includes("moonshot"))return"kimi";if(e.includes("qwen")||e.includes("qwq"))return"qwen";if(e.includes("minimax"))return"minimax";if(e.includes("mistral")||e.includes("mixtral")||e.includes("codestral")||e.includes("magistral")||e.includes("pixtral"))return"mistral";if(e.includes("llama")||e.startsWith("meta-llama/")||e.startsWith("meta/"))return"llama"}const r=`${t} ${o} ${n}`.trim();return r.includes("anthropic")||r.includes("claude")?"claude":r.includes("openai")||r.includes("codex")?"openai":r.includes("gemini")||r.includes("google")?"gemini":r.includes("grok")||r.includes("xai")?"grok":r.includes("deepseek")?"deepseek":r.includes("glm")||r.includes("zai")||r.includes("zhipu")?"glm":r.includes("kimi")||r.includes("moonshot")?"kimi":r.includes("nvidia")||r.includes("nemotron")?"nvidia":r.includes("minimax")?"minimax":r.includes("qwen")?"qwen":r.includes("mistral")?"mistral":r.includes("llama")||r.includes("meta")?"llama":r.includes("antigravity")?"antigravity":r.includes("goose")?"goose":r==="pi"||r.includes("pi-")?"pi":"unknown"}const qt=Object.freeze({claude:"Claude",openai:"OpenAI",gemini:"Gemini",google:"Google",grok:"Grok",deepseek:"DeepSeek",glm:"GLM",kimi:"Kimi",nvidia:"NVIDIA",minimax:"MiniMax",qwen:"Qwen",mistral:"Mistral",llama:"Meta",antigravity:"Antigravity",goose:"Goose",pi:"Pi",unknown:"Modelo"}),uc=Object.freeze({claude:"C",openai:"O",gemini:"G",google:"G",grok:"X",deepseek:"D",glm:"Z",kimi:"K",nvidia:"N",minimax:"M",qwen:"Q",mistral:"M",llama:"M",antigravity:"A",goose:"G",pi:"P",unknown:"\u2022"}),wt="#",cc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAYAAAA5ZDbSAAAACXBIWXMAABYlAAAWJQFJUiTwAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAOdEVYdFNvZnR3YXJlAEZpZ21hnrGWYwAALItJREFUeAHtXQd8VFXWv69M7zOZ9E5IIAGMRkGkGFBBUFBZsK0iNsDFgqKiawN7r7i6KLiK2BBdQUCqgaX3YkiAhPQyyfRMn1e+e18yIYSZTMkkAT///iLJzKv33Hv6OReAv/AX/sJfiBQY/ME7/O4POPgLEYMEfQt8Wl4e8eJ1eV9mx8gnNTu9LI/A6/ZW6ipsXvqozulc8+AP27bB43jwxwt6B2iisR3+vaCBgb4DRzTLO7PKjQZrhptm0MNgDPxQQOCAh+NArZaB8nrDu0PeXjEP9A6RuXu8O/6yPOv6fSULAECPQ8AfGlyg6CsCI7bLlD1z6wdCnHjY7oXUZdlzWDENWCpGIiKdFPtB2otfzQU9B6zthzn2xM2f9U/U3EcwjGflsYoXbv3PhtdBK6ejwAWIviAwN5g/3jnxkvGDEvfVGq0UDrCAogLySCYrXsXe9vn/xCuKi9EgMyC64FjxlzcNzb5l9KUHmw1Wid3rpRg44TRiIS7XKipFcz7KABcokftCgcELCwvxvxWk7qvVW+muiIsARx9vMNmIf1yW8A8QfeJyt/h7VpZ8+vWjTpyu0wsdXi8L70kSGIabnW7W0mxJL5k75VXQStwLTuHriwem37lEs7m80cziOEaEcoLd5WWG52YsbPsz2s/M3DsyY35lpQ4QBPc8HbkaZnS6qPTkmKcX/W1EHrgA0SczssHisBGQuqEej2EAt7tp+afTRlwDoqvZcu8/Mj/rEbfH65c7EJDDVDdbmDEZSctBz3CQHkWfEJhl6INh0JeD3uZgbsrN+hicMWGign9PvWKczeaSYF2MhZhH4qXN5t/BBYg+IfCRU7r1CqkQhAcWkylE/d8aPQQpPNEiMHNRYuyLBpuzS67AJwlQZ7XvBxcg+oLA2JFKwwExj6DD5LVYnc7Mjhs+8BMQRVaZGaOKgxpzlxNGIRGCfeXGI6Bv/QYRoS8IzK6orXU2trhKMDY8EkOqsrnxqvHzry5QgFYHRLdB4kAZ7Bh0I0bkrQYXoGerz9T+E6XVPwpFAhAeWLxObwVX94tHZku3vUt5eXl8IUFIgx0H3We25XvKrCA6wCL8LiL0lS8aX0xrX/5Bq3qmpLoRgzZnyM/hpGjmqtz0mTMLCuYuPnAAETlidp0toWU8HtG1HQ5V+MomUwOIDjhX6INQj2iwWJQkjnPPjuGs8JjLXlxc3OwEUXaL9hWBmRUrVmDfCsZPnpCXvK7JbEMvGhI3gQfhTaYWfHi2YvbiA2AR6AacTWZZcGWehf+RR0H3gcbau/PhG58eOiD1VdbhOnMHOIkAn2/mP/SRCkTZY9aXnhns9q/X/4a7PQcZLDzOZHS4mNsvy34ZtMrEiN/h6sE5WqvD3eUxYj4P7Kmq3wu6B45o9Qvu3JYTq3z1ZGUjdbrZAnw/FU1moNMZlcfmTUUKZFQ9Zn1JYLRqyaeLDl4Jnfs4w7Ahz1rkRrS4vPKvrh06HnRD8bF7nclsELGnhHrC8SZDdwjMEZf+4KFjbi81qrnFyfgTSTbo/x6QrJ390o1X9ANRRF/7Vul/FRXbio+dfkIiEaKXDplYJouNmXjlkMWgG6vY6/WkBmMeOAxb4kBSBiIDkrlUxcI791brDYM8FMsEcqggn/ypegP9xOghB0Db5AdRQF8TGBGHvOizdW8nqBVmmmHDUZgwEQ5SX580JmIf8YTc9FSD3dXlMXweQVUU7UFKVrgaLqdQNbx89xYhAy7zeGhk5XU53gT0zTebWhSH501dCqIkh8+H6Agncz4pOjYhJUbBmZwhnofVm2zslLxYn+MjbBPDZHen4l2MAJp9TVZ79YpWzTYcUcARt+nVe1cCLzXG4vKErETa3V46O1Z5M4gSzpvw18M/Fe32OpwH2SBepY5goIKbHqcatWD8cDWI4F2SVeJkpovpJCRwcLjRFK785bTlhmfvWkS7PVOsLg+NhfFsPAInDtYYloEoIVICB/Ii+TIjwgWXGvPh7vJr+sWrMTZkW5DFTzeY2BnD078CreeEde8khSyW7oLCfCEf6GuaNoHQgcaFOvr41FliCTHH4nJTIEyPm1YhAetP1n8OouT0iESQoxvTP9x9zZX95LLXD9QZjgl5eAOMuBgP1Bh3v/b7gT0gMluOWbB+l/GmQSmfy4XkfR4qNBpDJYlNlCmve7uwIObxogMmEIajwElRiq6+V/BJcMDBbAehgRuX/f+YPCYjXvNpdZOJIsNw4CDAic3KSJImNuw5BKKEcGcJd/zauycMvGZIenFlk5kRkwSOXAGQXQKNSgpcFF2imf95Hjhz7XAUJ2Ia/N+37z/ghBoljChiIc5+jOHzyKKMl7++CoSeDYm73rjPUWVsCegv7R+nZK/712bRurIyT5Brcpzro78VZs8ekVNS1mDywofngfDBYji2O/u1764AUUI4LJrLYX5oVFbMhPyM4hNQpWcYBrd5vMDuoYDTS4FaGBjXG1ty2I8eZL6cPGoQaCVuOC9KQ4WG2X20/G6lVISIG6Jiw4IktXTsgyMuTgz1ncYNiRMRJMEPfEXkUPHUQ+K6QfDnIKbl5ZEPjh1cUtpgpCMkLhOrlGJFpxs/BFFEOARmhycn8z+8bUJDcV0zxfOXbtOaGYkXV+uoW8bkHdk3d8qToDXVNRxWhY9cumE5DNE1hWE24RU6M/PYmNwfQCuLDvpeHqtIhnfh5YDOCFDWbD4MgoOzdb+aNaa6uEpH8XE8kigXC7kV5mXA7pnfF30HohQpQwhLyRqcrtB6nB6Ch+FdEoyH4yRUfrz9YhRv6F65Zzdolced850CgSPQ+5sOj8mMVYVjNoFktXzE3ML89FCOHZuboEXcJxAUAh7YXa3fDLoGpzHXv3bP+oZGQxwvZJFyNmiWpdO1cmfsM0uGt10zagGHsAh8cntxvcdDuUM5lsAAr7nFwbTYHEM978xyPnnNxXGgldWFNAj/XLfnuN7lKAIh6wksXtFkYp4YOWglaJ0UXb6bzmzJxLtwYwmgi9Kut2zt4v7oc6p43q2zhR56nLdVHQ9b84XEpXLi1OQrqw+kgR5IzQ2LwEXw5m6a1ofxFjhks1iZzkS+et3wuj0P3HgjaJ2dwWQU56p7/re9k7OSNRi0jUOb0XD6KGSCS5ZMG5MT7NBrB6bl6G3OgN9LSRKsbXKfAv7lL6dUfXXLuEGZ8bJPGu3OiAIE8CWpZJWM3FlWc82CogN60AMVFGE/VKPJfpINc6Ii5/qJOj2Vk6r+ufLZv0M9ql0ud3UheumOEy2Hy5veFKOkqJDA4rUGGzPl0vSgq1hvd+WQXaxgG+3V7zhxoiXA18SCwkL8jsv7HatostBEmOZQKzBGyidJndX58ahP1iBbOwylMnSETeDDjYbNaokQtJURhQwSx0g4OWgSB1Mdb9xXDbVOPMgzcH7qgvd/fCopQeNimdBWMTQzAI8l8t65fuRFXR03Nish2xnQ1sagRWA9HuBLTql6cmJ2xYkGA03gkcldZFqqNcri/q9982DbNXuk/ilcApN3LN/yCk/IK0EmGwgTcMEQduh0h7Zn4vczr3Qvv2vcJaBrU4qTR5t3FM9Uy8WhzXCoydcYW5j7RuT8BLpYxU4PnRToclIBCQ7V+FWwWt2QL9z1S5PVloyHm/vbBi/N0jmpWlYy92NkSqL36rGiunAJjAacp3zys9zs9LgWAi5HNtyZBwkAb0qU1jbTN+al7S9/6vYXQNemFD7umy3LpCKhiQnRbILDjsGVlfnGjcOHggBUTFZLNYFy/hRQwTrSaEB50GdVOcAfquyJW2fw+dhkl5em/RXMBQPNAm92Sgzx2Zq9uaAXKhcj8UVzxMAe+FAhEPB/TtLICZplwtb8CGgvVhkslERILGh67V6Uc+xTVDo/E2c2/bijdHKCSkpwvC04sBpDCzNrWO6PwE+8OCsrS0B2kWwn4BHAYnOVgDOTg1Oqvpw4NDs5Rf2FzuL0YpHZqky8Qsw7cLp25sy1e0+CXsjSjDTYgIhBpjz/5ZQVB8tHDEyOR6uPCVcuo7IQi8vLWCz2i5n3H2CW3DJmMAgQ7J7+c9F2L8uUMiEOSusqBilvXX95Ieh0zkgVpcK6WH1eFtgWHziJtFrfCubKXadfP6z0dLWeRiYgCB8sTmC4G+C/D/9g1Weg9R17vBSmO+FCbsXd892W3djDH2FyqfBgjEyII7surKvAgUalmqV1Bub2ywccPvn0LW+0Xbujls3J0iW/l43PjFXgbGgDg9XCVXzvyNxvQadVzOPx4pkucrKhDK/wPR1oU4AMr886XFrZ6CtQCxtwctJZWrU54ZklY0EvlqJ2Nx7MtP0QCc99eVlNk/Xh7AQNiQq3QZhA2mhFg4GSCwRPWt6ZecKflv3Upu3V5c2WDXAFhaTcIPcfH8PjX5s0FA1qO0XlLjbOG+ASPBhBqqtp+l+He3tL5t+y0OO0XwQfMSKWSjEMlZceR876ZVN/0Mt1xtEK+CM5SeZ/+NNHr/+8P7V/nMoNA9e+z0MGsidR9kNtoznrB6hlb50zZRQ4o2VzE+mTo5XTMhKR8yOkayNZTP/jisHfgA6reFheRoLZ5vB7ggKa3AdbPO2FZounFeZnxKufN7lgRAWwkYwXnaxRkL8fqrhhcdHJHnFmdIVoZnRwLPvZbfvqeY/9WyoQkb/FKKREJCwb2sx4aa2ezk9WbK18djoijk/LZj5at8d6tKTmI1GIzg8oiwnIHeJemXhpe+mp0elOJgNYOBKxEJTpmpHShy1YsADcXzjoUFk9lLsgEmcGAHwCJ6wuz69jP1uzCvSQM6MrRL2YGrS5IpOeWzahsrx+8sD0BJLBsLAVMFQc3mB2UBigbnO8M6thRn4+0nrR4AgeK1n9WGqckmJCFAVIo549YsjStvMRy0wMxOVJkqAZr6QOHfuUqPZ4aVUzw4ssQsSx5sRYtTFlwVeTQJSDCKGip3Ky0IojCpasW73w902CBAHvoFopCVsBQ60UoL0JqhrN2iV3DTftmTkJ+bLdRUWA3nSs5mG1SBBSqi1crLhCLEieVpDJZXCMH5CcCFeV32MbzC0nFh844NW/evdvjdCdGaEvA0AfPDUgOZacvXL9ANCH/T16MumOy5FasKKYVi5cdtnJ8tobB6ZoSQxEspqhY6TeQOVkxP5c//KMdfAj9prFqz7RSMQGKjS7GJgsdjAyLXEy+t3poeIDRZLsTk+KbuH0GofDM97l9jKRODOQ8ydeKSWPlFRP/eJ/Zc2gD9sw9Va9K+exmQb/ff/FGTukfGJYPVR+8DD9uEixEpA4EauSGues2Zg0UBw76P4r8vbBsGRIp4todkfq2z+M2j/3b+UKIS8zkKmECs5gBCviTgI8qB5ICGx93IvLrwV93GertwuauZdddc+ECZPyM9eeqtOjUQyrMgEdjAIPqSo5DQP2boPDISKCJCD4Ts2IV9H8Rz/l2d6e2VjXbIkDPQAvlLsDk+McxCOLkDjo89ZLfVGxzhF5ASTqzJfu2iomyJH1ppaIozLhQAhXVo3Z8X6cTHQvdGvLQJQBwy9UhlZBvrVmT/KzW47oQO8RN2CiYV+2JGhdzfdNGDtpcL/NZQ16AFlmyBUAkQCyC0rIJ0ho0rIYhkX93XHowxa6PZ+nvPXj/SD07M5gCHidR3OT1XKZWrxwz9Fa0DpubOdj+5LACL6cK7b25Ts3S3D+2AYjXM1Ez6/maIOCLCE3NRbHHlqExjSqcveenByZMpHMjBXKhg5NjxmeGaMYqhDw0qVioQR6DUGtwbLlzd/3z1y8s6wctPnNfef2NYF94AZk4z2TRl5dkL7tVHUzBpXjHl3NUQYbIxFh207VTb9p2cZwyk7OWp2FhenCRLMoZVhqTEGaWnxlboLmchh96ifmkzK32wsc0JkGPX2I0wH2jILIIIsgRavEbSxzaOqvG64oKqpsT/U9XwiM4CMmU/fy9M1Sgj+2zmjtFdncXUD7nklLUDZKHl2cBEJcvXcOGSJJiAWDB8eqx1+SEjs8RizKV4kFMVCFJ8x2J3BC+99NUVxBQUhEgs4ktUSIf7v/1OyHf9nx7/aPwfkHboB+m3ndmPGD0reU1RsYhpuL7Pm6mpnEGDn+8dYj+U/9uvcP0CZyOh5QUFDAG8ia00ZnpY0ZHCe7vl+scrhGLNI6vBQw21qJyeXHsN0T2ci0oxnsx7y3v2+vTjwfCYzQng9dv3DGdjGfuKLB1ELhWGT+4J4E9DUDt5f9fsBb393q+2zOVQM0iXzp0MGJ2klDU7SFKqkwE2NYgdHuAjbIZqELs0cGPkktB+9tPJD73KaDpeA8ZNH+wK3m1TPGTbr+kv6roDeLwVtn+XmzmlHUrMLUsvpkk+X30f3ib8rUKi8mcVyKen8gd6iHpnslvIBi5HEKSbXqn0szQAfZ7o/A0VLvo4VWu7mwkHzkqvQ9UKO4RGexU8T5spqh7EM9Q2QCHjA7Q6oJiCo4dxukWFyMAmzfe3LG9T8Ufdnx+84E5jwvc0cNTDhYbyGzSJk59bbb7DBs1tddVn2bd9A7H7rxtuFZSd+U1jUzqH9GJL7iCxmt/lMMyOGE0shESI45T+vNB0p15jVTWrvTBzSTuLYDR56Y+vag5Lh5LNXqhHG4KbeTouwCHm6rN9mtdRaHHvqDG2U8YeOqkvJaAUnqYkTihh3Fp00mMc8iIoU20tlsO85L9hyAURkQXXATEGmg790xbD/jdA8w2N1ePLIcqQsGKEFfBOPUMUIeoDFgr9K37NlV3bByv65pjXb0LTUdFuBZxEU4awWb3n9gv83QUmDzePy22Uf2li98xkBFASXAo74xNDRZ5VIRHP22+UUzoIWm4TWAg88n7X/U6VsgGzPyCEyvMzv0hxoNeomApxfhvObqFltzcYPRKCZ4VrFM1ryqrMFSW1uLOqMEEhNn9ld4bNrLiUrJM3q780KymbsG1tqbSyUTA+hkZ/UtzuaTxpa9J0/VrtzTYlu/+H8lDeeeEVikthMYRXr+8/r9nhqzlYFehqjJN67arINXkIRKiRi69JDpg/QlEfxdIuSjDThaNQX4IyAJR5XeahTwSN3BuqYqu5s6bXI6yw/Um06lK8S1q4816DUikQ3V7h59YtoGCUleQzF9LUXCAxdhgeMi4ZNcHjYfjoOHZvU1+paDB6saN5ZWNm/c49KXbTiqs7edEtF2P2et4Irnbl8JI7VT3BQdcagsWmgL2QFIZG5pQrEAZHAgECFFJA8pFhTACVCtN5FtlX3n9QrmEsugzgCdGUAB2S1Fec2lOuuhww36jX80GrZUNdHFK4qLbR1OiYqye44Mdr73QFNFg1FDYH8SltdHQAQVwkmphqJLClmuzeHWHdMZN+6oal55Ul+zbcmuWiPoBXRepcSTk0eIX7/mEmutzsB5WP5CcPiWmQRymxi5CNrGPMpoc5zeV9u8Znd148+VDdTBZUePdovVRgrM39/vTh7er79W+UhunHJskkqW7qFQUSAgeXxowre50xALbYHGPIyitGo9GJdkBp3h3rNkLgKDmrQw55Np3W2gt8GVAj5QycVI43ToDJbiXXWm/+6ravi1uMF1oq23B0KvErQz/MnZzqo2VlhYSFRWVpI3JyXxaqh6MesWiIxuu/Tq/kkKEgNqL8Wo3TSt0YqlysvTYuU2j0sOLyCHbyP3UqwsUS6UJKsVIopihAxghFDP5kOC86ECjsMoDLwf/I0FqGUG1vnpaIoGDshJOk4aBmrpRuhUQBq920vTqGoR9CKQ9wpO5J/XnKx7/bi57tQ326tNnQ45b5xFfalIcYVmMwsKsJMyA5FilBM1uJUnc/DJFp6HFBFeEmrPvCyZkj8kUSmwehiBh6FlMFgfK+MLtVdmxWrdFIvnaBVPQ6WwV/UFOEFZimVOGe3eJi9Du1RSQe2akpoqFY9foaeclfsqm3VaucAqwPjOdbUtzmDXmzFjhqennEnnuy86KFzvzGqpajIHbcvfE0BiisC4FFmggho+EkUoLUiMfm9r2QF90dDVhgVezRwFMC+PIGwnG40OeEmDWEg2/+9UfZ2HYRukQkHt6Yqm+jKa1mlIQt9obrEc0dns6oED3UVFRb7mNnSXl7/AwL3QDBgcf+TSoSs1QnLin0UZ9GURIfNQwudMQSiOWCCVCoEQiiMk+HnwXxbHWB6PZE83GjdkvfbdBNAhln7ONcGFg/aco/X3TXzimrzUN043mwE02VGzz/MujNgLYPjQa5QWq2R/31NaeNU3W7bBz1Bjt7My+i8EAre7Jr+4efTE24cN/N5gcUgtLjeNY72f7dEWvWH6aZW43UUBg90BPDTTZwNJ0wydEKsiaID9GvPkv30lMu3ZnOdzOowveY15aUJB5uqZkw/318r/UWuw4ZziDEN0oA+A3IsCnDSqn/tColEJfhOzpDVdI49JUUvVPOhsh1p9r25wCC0J3O70MCTL5Nw3PBt8vP347+AMtztvV3Br2LIwX/ng8IErU7SKsad1Ji65LEh4kCFgDJFGggtgPfJuaNRk0HdOuL174l//7nLf5xOysgQjMmSDL89MvTldJZycFqPM8lAMYYQrHJl53U3HCQZUiJcepyZX/O9w7vSfd58AbfL4fCMwt2KhyYBNNB/68JLM5Dmn6wxcDiEI4mtGhW3QKUOWN5k3iXnkCBRhAz0F6LfB+VD+xcfs4z/4IWr00rFykKMkysMaI/PmXJysvWlkpvZGjUiaxyNxgcnmBFa3t2NWZNSAqhmz0+Mo3pxF7e9+vhC4XQvccO/1912dn/ZJjc5EOqELDQsuZzl7JDtJi32/v/TGLcWmtR/fWuA5rbeAHgWGMahqMSVOfVg4918Xg3PLVDo7O7B7h+f2K0jQTBiVFT81LUaez8cIuR06bExOD6CjFA1Ty0Q67bP/ie/4EH2JdgXqzQmXj5h77aWrTSaLymh3h1SYhlpFJMilpBfQ257cuHX8FygfeNEcqriqCdX09rxmDYmM2vWnximPCR/9dAjouhbJN9btRL9v2JDkdI1ozJjM+KkDk2KukPHJGIvdBUxuD2Co8AgOGQIjFfNxKJz2pi1cNqzzTXsbPgWKemHCsOTHx+T/hrF0XqXeSkM7DwfBnosFNElgOJTN1K+Hqq+dsmzdFvSx7c1ZNTV6UyLuTwGDPJEkCIziem1FMc0HrWRI5OQ4VYno0U9Q76twCs7OWuXTsrK0V2ZrhxUkKm9NS40tjJeIkixwdZsdrtbkvTM+7XagiksYUyYStQrXgT9qnxr62SrUb5obWwD6hsDcAEAXpfjp6wZ8nSSX3HRKZ2RJnGRDGXjoNaLTYhVEo9W++qlS700rVqzgPra+PnOr3toy2osI2EkRQ328EhQSYlelbnVenAo1MQNRRSuRsSStvEE8rz35/Zz86GBX6Xz8iJwY2Q1Zmfl5SeqpeVrNxBSVLNPhpXCjwwmgy5YRQqGeEqP0FJVXPbtNc+k7be7OszxbvUng9pfeO++GhQVpyc+XQwUKUQMLJVgPZypB4kR6nNL1+baSUbNXFqE+Gqgdv7vsmds/gorVgy1O9zmB/7ZibGJdcdUYKNITr85OXm5ze0APgCuFzclI8iz87qBqQVGR7yaRCtdzolBIcZuoAgNyY9WTRvSLvbtCb//u97j8F/wRtuNFehrtcnbdnVdPGXtJ/691eqvI4fWGokAhsNCvy6TEqwmLybU86eUv7wCtRETXpI/cP/Fvqf2Tfmw0WPzlkbECxMtx7OfUl5ZP0b10V5XF5kphe/C9obJED0yLI+atKkp9d8MfNcBPIlw3cI4cB0G4RU87C1CWCLto0oiB1jfurbskO3nl6UYDz0lRIBTiIttOzONh6Ula+09b9uW2EdfXIQ5D8nvwRVk/NjRbvP6SBCmWpZM0chMi7vQBSZoYsTC18yhAmeyJl4mRAyNcluoXqEUjVPKot64rrN46e/LFbc8aLYfSOeWhIMimXT1FYF8es7f8hb8vu2d07h/QAxVvtrsYPLR2RCyStf3iNaTJ5VwkmvsvxfQ1B0+0XdMXQYEKWsHJ41WNFOFnEwy4kqgBSVry0ZV7UEdXoE3SZrYFJc5avfEyEX/xgRODxQKeMZQ9ItBIwklhT1JI0ATyq0xBRZEsrdNRl2cnHtww6/qJoK2PGOgD9ASBuc43L00amsa8O9uKUeCO6mYrzeV4hZCkDp0aqEgby0pQmz8rKk4d8vbKh8CZVevrY0kbF9y5o6zRJESD6ecyjFYpI4tLKu5etONQPfogTS7Od/jprCOXCMHnx09W7TpccX2iJvjWeijxgKGZJbct+k2Sm5nAcg1lsHObypAYTqLtda7IiFvT+PyMR0Bbp17Qy4gmgdtNn+NP3PzG/DEFp4/XG8VeClXTh8Si0KplstCqdXhf5D/2acycX7bVgTOr1ncPeP1b59AEcQU6IcCDYAyJ7xzy6dr/gLaVkyqXD3VQ5y44GKmlrpSmuab+sn0PTVG7aW6D0MCAlGRykjQPDxuk1mCzP+DHa+WVIm7vqHMnBokDXo3R7uXxwPuVz96JdkpFhQC9SuRoEZhbtR9OuFjten9Og0zEe/K0zkDxWiv1gyo0yM2oFAmw1Fhl7fO/HozPf2fFC+DsVesD9q/JI3L6J6sWNbU4/O6TAOPrdP9kLR03//MRoINNenGKNt+feWR1ehyLWyswyDeLjl6bkxKH0V3tEQG50CnoF39q/KiD6E/F44v7sRi7QSMRoP3az5lBKHTbZHNQUj5+f8Mr01Hr/nC3GeoWuktgRDxuELfPmTR39rVXNJ2ua451wPgZFoqsbS3jZ3JSYsiTeutc6ROL017dvEcPzl61PnDs84Gr84+X1uhpf9vGIc9WWqKa+HLDoXzQwdhHEPOJNH8zzerx+PKp6Dc2HbDsLK1+V4qy0LsAvDdeZ7bGlD5+81vo77SXvhlPseTCZIWE9CeXkd6ht7kYl4O+yvrWzCPgTDfdHkd3CMyZPwsKCviWN2aeyo5Vv1de14wUnpBkLVq1GoUES5OJy19cu0ExatF/PwBnnPad2R33efMr9x46VW/AUP/Hcy4IJ4tGJCRP1xpembF6RzHo0Mw7Lw/w5WKB5pxToOyQYlhz+xXgfUZ9vGpecrzaRQfZI8Lp8VKZSerHP75hdAr8k5/wwtIFh+oN1w5I0ZKolVLn41HVD/RGMXpTy2Djm/dXgV4icrcI/MbkEfEv3DfCXm+wZJocbibEAm2O7Q5I1pLbyuvuEj/7RfbCdWWokxknX4H/Z6TqHpvyAgwD5rMBwjCQWCwh4JcOfnfFs+DsZtvsCFVevL9JhxLTt59uqOnwEbo/9v2+kqnxSkmX3eURhyqrN9L3XTnoKGjNohCMXvTL+jfXHMjIy4gnoXZwrtkFnwF62liD2ZbMLprj20izR2Py3SEw8+jV+YeLKxopnKuCCG3VxsrFuFohOTz7y92SKUvXo4YlPjkZaH8i9oe7xhWoUuIWmALIXbhi6JwEFb5ofRnqGH8Wa0boJ1X3d7rPrd1F7l2pRFTR+Z63fblpDU3gp5kgQVzUP6TJaFGWPH0rYtXoBvjTv+2uvvnjLYIUjdSMt/ZLPJsboQboNIOXVDXL2I8eck2YkEWC0HeFCxvdksFms53PC2HVcjVlcIUNTNUS20423KD959ICqNj4bJauHPME9FmT0y7L2X+6Tk/74xBIsUmPVROb/qgcDt2D/tg7EAq9BS7vudaPQkiCow2minMvCfAf1h4tTE/UoF1HumTVNq+X6hejevyDaSNTfa+7oriYkc5fopFLRQflQj7ub+MSNDlKqnXE2uvGO2EY0bfNbdTN1ogviPyiSgFfEuw45HBIUctxCQ/fNuuL3YIbvvxtNTizyrpaIdz+RB9Nv6ISDgTFI/y29GWlPB7Z3GL99zWfr0N7JPpNOB+emjAG9cY45wY8EtRbWqr83XzOtn01uuqmr2Fgv0sWihSoU40G5oHhQ5BWzXR4N17cM18UYHzyB8i1CLTbSudzW4ncTH8+dZTh2xsL00CYbR1DQcQXu0poE/JipSTFBNhxBQUH4KqFGjLzw6FTY1Je+qYQrlrf4AcL53D7E+leu/+/dTp9IsGV8p8LZM6oY6SVGS9+Oxuc6Qp/DgbA4Lq/gDpyXMVKpDV+TuEcKunvrrwzK1blRKYX6OphoWLZaLZoyh6/5U1wZvcYzuaNf+aLW8p1lvmpsQqePw0btaI43miipl2VW/HDjIm+LXmjRuSIL/TmjhMtv/y69/KBKbHtREYlHdC5DxKVUpCeoCZ4fGLVS8Y40d3fFW0Doa1aBE7Z2v/IDbeTtPcGL9Ss/ClIFAwBonvPXroTDQo3IfxdbFpenlQiFsb7+04mFIC1J6v0wD84Qi3bVzw6LUZBsEE8XA43RSUlqp74bEJhcoePOZv3sg9/erOmUndtdrzKr4aNdoUrrW6mplycfvT7u8aNBlH0X3dnpuA3rty+593N+/P6x8dQMDR5rNro/OFArf65J9fuvOm1Tfv6pb24/EYYyvJl+IW0xwL6ee26kZkXZSYub7Q6ucbinQ9CMi1ZpSBXHym/atnRo44uro31jyOyHQG2kUVlc3JC2mVuz/RlRfv1DvtqfpDO4Cg3u6zBwNx9TR6yc30uVQTOdz4QatgfbS7ul5cSjwIbrS7ODkAZKKW1zdRNQ9K3Hpt3+xQQJf91dzW3QBn1kVbUcTFN9oN/0CW1ejZAlzsWBroxHsusSHzl25tBkNKNZbePnX9VVuLrLe5ziZwqFXveeO4L0YKuVydnctEfzXGVVDdhwVKBhHwSeB3Um1nvfD8fnB0qbB8r/av37GYpehh0fpzTXwTJ6iSNlAfDmg/AKNinoK1uG0SIaG2r0xlsp39DAbc/keXN+4tP1hmwQC0MkdyNU0ub2ogbdFPHixLU19o9/tUEC8tYFwSP1XInf7WjeFy6WkEGY9VOD0WlJCufbHOAdER7sCTmn0svb7DYHsuIU/I6b3OANt1qMNo8crHwE7SdD+ima/N8qeLnNmis+ucdn9ptzlyA+S/Wgk4CKgc6SOat2erLfQo6s1O1ikF0AHMW6gwmECKgHlFkY8FWFjBBWfWpehMz88o8n1bdmTicB2vIOyvf+3TrHwMGJsbgrcVpWMfWR/x6cwuVpJY//9Pd4+8G3eg7fT4QmMvM2Hj/DVer5cJZFrfX7/5ESO6maOTktpK6mz7eXGoAwWU6dnVBpkIu4Mf4owhqBrO3qkkHQgNHqIeW7xo3ICmODba5CEocrDdZYsrmte/i1vl9uM/mrtpxCpv7L0KpkBxQinh4xw3F0DY+DcYWkKWR3wW6gfOBwMS8wuyYsYNTN9YYrF48ADvikQRhdrnXj/nkv/8Foe0/xF6mkQ5ocfrPv0IeT7VQUAFCBwUdGN41h8tuSlBIg+472Mqq1U9+cv3YpACHtO8ap/3nksuaHd6nMmJUZMfJg9yyOQnqoYWFhRcsi+bclG9PGlNVWqPzm5mBgOzHDLWkJW3BsmtBGPsP5cZoxtkCtBdEnXrKjJZKEB7w65f+tsrLMgeDNYxv9VUbmHvH5CBftT9W7QOnLQ9687s3lu4syR2YGtuWdMCxbMbq9ta01QFHhL4kMEfcxldm7CrXW0Wk/8wMbpOLAWmx5Ftbj4e9/9DghJhxgXb5FvAJUN4YNoE5YsxZs2lk/yQNTgVh1cgB0mC2qMuf/vtrwD+r9oH7bs7P205gDy7ClSrpkYxYJZ7TP4l4ZuUR3ybSEaGvCMxFiI7Pn/osSYHL6QAdWuCn3n5aBfnjnlPXzF+1A6XehJXQnKqS5AUqCaFhpCFNrQiHRftArdhV69pRWntdokoSVKt2QFadFCN9yo9W3RntLDvuqSWXPLBya/oDX2yKg94/CnQjK7PPVvC6W668LC1B+1KT3X+ECL6RN0Ep5unM1N9v+Wr9JhCa3PUBu25wqkohEqgCHaCWisHasrJGEBmwkR//stbi8PxKtlZidJHViJHljSbm75dn7wWhEYqbxEt2llR9uvNoU9tnEWd79gWBOQXl2tFD9lbVos2W/WdmJMglPJuLeiz91f+gzSnD3eSCHZKkGWAPUsEg48kibUbW6qt+afmkjHi1o8sUH9DKqmU8XD1t2rRIWG23Unl7m8CcP1q3cPr28hroqfITIULhv0S5lGxqsb+V/OKy90CEmzrmqlXjoTco4PcURbNlOlt3ShA5zvPJ1sO5/eLO1n79gcYw/qFDm4NG36KN3iYw/cs9102GNugImvUrdxmlSEAaDdavs1///knQFjIEESA/UTPOSQU+1c2wzqLKym538H7wp53QAtA/q5KKyK6Kfr2Qm9wRE6sGvYxeZ9HNNusUGHnxd29GCCkvkorXZb77450gch8sZ78kqqQDuyqy5vFxtHq7W8nA9Ri96P2VryhI8iTdVbsk+E0TKUgGvYxeJ/AVGUmJLm+nlQUpISRJXCaX7FY+/imqBOiOg529aUi/WDmfrwx0AMqk+aNGH61moJyv+JnVx/MHpmgDbqFrg9wkXy4YBHoZvU7gpFhVPwEPB+1btLMA9XwCYqmgVD3/s+EgRB9zVxgYLy9wdFFBiJaZmEfWguiBem/XLtfXO0vGIXcq6Kgtt7IRVquWg42StKWgl0t2e5vApGLeJ/2qTI4FOUkagk/iIC1OiWnEghPap5cOBFHarfOqjJTJRkdgBYsHQzbNNk8liC6wO7/dvLHZ4fo8Raug+8WqgEYiBJlxKhgZI/74/Pc/RqxYsQLNum4XuIX1UKD30b6X8NwHb/hw5eHqxe9uP4SC5FEhLkLlM7efcNNMdqCkSKWID5YfOvn0Y7/seR1EF75GZNjkQRmx43NSh5bVN+94b9dxJA7aNxYBvYi+7NHhs2391bxGDOSY3zwpx1XWZA5oc8qFfLDuRNWt93y37XvQMzinAQvo5ZXrQ1+2ADyr7VCUgF1KWHNdXrpLhwI0acD6k/VVoOfABvm713C+BPyjBTZewItrC/AHHFSk92il4lBjwRc0/mwExh9fu2cjQRAmlg1czI3YVkWl2Qz+H+DPRmCutcPKI2XzFSKh/5wu6OfGxQKQpNXawP8D/NkIjICdXr5lSXxiDMW0Vgh2ZNVMnExM7j/V+Mzi6O/Kdl7iz0hgZgEk8s3/2SVPi1ProIcMg4SmUBd2FKRvdrqXDvvgx1dB3yqYf6Gb8BWmg4oXbl9peWuWddXfrnwY7XnY9j0f/IU/BTrmePkcDX1p+/+Fv/AX/kIY+D935gjnRm3Q5wAAAABJRU5ErkJggg==",pc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAF80lEQVRo3t2aT0wUVxzHv2/+7NZSWFd3SW1ql6BBuHChxZSmloQYgYsnD/bghcSLJ4LhoMcejMZIYoIntQkHL00kMR4aFTBAk5pNw6VpCQfJ1qiEP5ZlYXd258379sDshmUFlmWApS95h52dN/P5zvv93m/m93uCJNY2IYQAoAMIAmgC8AOAbwHUAwi5/+1mUwDmAEwBGAPwG4AogH8BOFwPTDLXXbgAgEYAzwCkANgAHPfC3KOu3HvaLsOQyxQAoOcxr4E3AYQB9AB4716AZdIdl6nHZTTzBLhPPgzgJwDpMgJf39MuYzg7EwAg3KnpKXP4tSJ6XGYBAIZrX+8PAHy2v3eZDbjTMVRmNl+MTzxz2dHpenp5wAlBYX5KrSJM4a+i0M2Nzk0BaDcAfJedin1vQoP22eeo7OiDUd0AtTyDxK+9kHN/A07G5c41A0CrADDqitD2mR7CX4nDPw7C/KoFQvcDVJALU1gc6IQT/wegWh/wxjQAdVlv3l9+AT1YC/OLryF0ExAC0HToh2tgftm8+nu9YqDecB1BFH8fURDJt8f58VsRAsL8BNC0NTgEqEBprbOenICQUazpCCGg6zp8Pl/umOM4sG0bSqmix5umWSBCSglbKheSOXjKDDLTL2HHxl2LKWh60c5rGAZOnTqFmzdvwjBWhy0uLuLKlSuYn5/fEj4YDKKrqwttbW15AtLpNJ4+fYqHD3+GWpmF9ecvEJoJUsGZ/QupiYdQ1iKwyUwXtbz5fD6eO3eOlmVRSkkpJWdmZhiJRDYdJ4RgIBDgtWvXuLS0lBsrpWQymeTY2BhDoRA1TVtdQnUfheGnMPyEbhJC24qtOAF+v5/t7e20bZvZNjs7y5qamg3HaJrGqqoq3r59m4lEgkopkqRSiul0ms+fP2dDQwNN09xJ7NgdAbquMxgM8s6dO0wmkwXw4+PjPHnyJA3D2Gnw815A9snfunWLmUymAP7Vq1cMBoPUdd2L6O2tACEEq6qq2NfXlwdPMmc2kUhk1ea9ef3wToAQgkePHmVfX1+e2ZCkZVkcHh5mXV2dV0/eWwFCCIZCIfb393NlZSUPPpVKcWhoiMeOHfPC5r0XoGkaA4EA7927lwevlKJlWXz8+DGPHz++G/A7EzA3N8cTJ07k4FOpVAH8kydPGIlEvDYbbwQsLCywqamJ/f39BQ6byWQ4OjrKcDjspcN6KyCdTnNiYqIAniSTySQ7Ojro8/kohChPAUopSikL4EnmXjV6e3t55MiR3ZyF0gVs1RzH4fLyMh89esT6+nr6fL7yFSClZCKRYCqVouM4ef9ZlsXJyUm2trayoqLCa5PamQClFG3b5tTUFM+fP8/u7m6+e/eu4DwpJT98+MAbN24wFArRMAyvhOxMgG3bjMViPH36NE3TpN/v55kzZxiNRmnbdp5/ZJfWkZERNjY2euXgpQuQUvL169esra3NrfNCCBqGwerqaj548IDpdLpARHY2urq6WFlZudMYUbqAeDzOzs7OgggrhKCu6wwEArx06RJjsdhHTSqRSDAajfLu3btsaGjYn0hcW1u76dfYoUOH2NLSwuHh4YIXvKz/xONxXrhwoSQBO8oFkdz0g54kUqkUotEoLl68iIGBASwtLeXGCCFgGAZ8Ph/8fn9JDHuSzLJtG3Nzc7h69SouX76MN2/eIJPJFJXN8FRA9oln+5riyNZ1I6WwvLyMwcFBtLW14f79+4jFYrm0zHbzS2vzi04xdS/HcfD27Vu8ePECur56ejweRyKR2PZsTE9Po7u7G9evX0dzczPOnj2L6enpkuppAsAMgOqtsnNr7TWb15FSwrZtOI5TQiZRQNM06LoOTdOglEImk9mWQQCYNQBMFpNeJAnbtmHbtid+QRKO45Qkfo2AKQ3A7xvl7cq85bLTLwHIAyhAujVkhN1yzUErMQ1lS0wHusinuwcst7fuwVaCnbaMWyseAWAd/EL3/2KrwQabPYbKaLPHs402e4gtttt841Ywv3eLgeE9eAF0AMy7AfZ3d5n/Y6PtNv8Bp+yd9NWMHOkAAAAASUVORK5CYII=",yr={claude:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 32 32",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:cc,width:32,height:32})),openai:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",viewBox:"176 176 364 364",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M508.749 317.399C516.777 287.314 508.991 253.884 485.389 230.282C461.788 206.681 428.36 198.895 398.273 206.923C376.231 184.928 343.39 174.956 311.148 183.596C278.906 192.234 255.45 217.292 247.36 247.361C217.291 255.451 192.233 278.91 183.595 311.149C174.957 343.391 184.927 376.232 206.924 398.274C198.896 428.359 206.683 461.789 230.284 485.391C253.885 508.992 287.313 516.779 317.401 508.75C339.442 530.745 372.286 540.717 404.525 532.079C436.767 523.441 460.223 498.384 468.313 468.315C498.383 460.224 523.44 436.766 532.078 404.526C540.716 372.285 530.747 339.443 508.749 317.402V317.399ZM470.899 244.776C486.892 260.77 493.488 282.601 490.687 303.412L415.577 260.046C412.411 258.218 408.509 258.218 405.345 260.046L317.401 310.82V277.526C317.401 275.191 318.652 273.005 320.676 271.837L387.644 233.174C414.178 218.353 448.346 222.223 470.901 244.776H470.899ZM357.837 311.144L398.275 334.491V381.185L357.837 404.532L317.398 381.185V334.491L357.837 311.144ZM264.776 269.693C265.207 239.305 285.644 211.649 316.453 203.393C338.3 197.54 360.505 202.744 377.127 215.573L302.014 258.937C298.848 260.764 296.898 264.144 296.898 267.798V369.346L268.065 352.699C266.043 351.531 264.776 349.353 264.776 347.017V269.691V269.693ZM203.391 316.454C209.244 294.608 224.854 277.978 244.276 269.999V356.73C244.276 360.384 246.226 363.763 249.392 365.591L337.337 416.365L308.503 433.013C306.481 434.181 303.961 434.188 301.939 433.02L234.971 394.357C208.868 378.789 195.138 347.261 203.391 316.454ZM244.775 470.9C228.781 454.906 222.186 433.075 224.986 412.264L300.096 455.63C303.263 457.457 307.164 457.457 310.328 455.63L398.273 404.856V438.149C398.273 440.485 397.022 442.671 394.997 443.839L328.029 482.502C301.495 497.322 267.327 493.452 244.772 470.9H244.775ZM450.897 445.982C450.466 476.371 430.029 504.027 399.22 512.283C377.373 518.136 355.168 512.932 338.547 500.102L413.659 456.738C416.826 454.911 418.775 451.532 418.775 447.877V346.329L447.609 362.977C449.631 364.145 450.897 366.323 450.897 368.659V445.985V445.982ZM512.282 399.221C506.429 421.068 490.819 437.697 471.397 445.676V358.946C471.397 355.292 469.448 351.912 466.281 350.085L378.336 299.311L407.17 282.663C409.192 281.495 411.712 281.487 413.734 282.655L480.702 321.318C506.805 336.887 520.536 368.415 512.282 399.221Z"})),deepseek:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${wt}4D6BFE`,d:"M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z"})),grok:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 34 34",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:"currentColor",d:"M13.2371 21.0407L24.3186 12.8506C24.8619 12.4491 25.6384 12.6057 25.8973 13.2294C27.2597 16.5185 26.651 20.4712 23.9403 23.1851C21.2297 25.8989 17.4581 26.4941 14.0108 25.1386L10.2449 26.8843C15.6463 30.5806 22.2053 29.6665 26.304 25.5601C29.5551 22.3051 30.562 17.8683 29.6205 13.8673L29.629 13.8758C28.2637 7.99809 29.9647 5.64871 33.449 0.844576C33.5314 0.730667 33.6139 0.616757 33.6964 0.5L29.1113 5.09055V5.07631L13.2343 21.0436"}),a("path",{fill:"currentColor",d:"M10.9503 23.0313C7.07343 19.3235 7.74185 13.5853 11.0498 10.2763C13.4959 7.82722 17.5036 6.82767 21.0021 8.2971L24.7595 6.55998C24.0826 6.07017 23.215 5.54334 22.2195 5.17313C17.7198 3.31926 12.3326 4.24192 8.67479 7.90126C5.15635 11.4239 4.0499 16.8403 5.94992 21.4622C7.36924 24.9165 5.04257 27.3598 2.69884 29.826C1.86829 30.7002 1.0349 31.5745 0.36364 32.5L10.9474 23.0341"})),glm:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 30 30",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${wt}2D2D2D`,stroke:`${wt}FFF`,strokeWidth:"0.6317",strokeMiterlimit:"10",d:"M24.51,28.51H5.49c-2.21,0-4-1.79-4-4V5.49c0-2.21,1.79-4,4-4h19.03c2.21,0,4,1.79,4,4v19.03   C28.51,26.72,26.72,28.51,24.51,28.51z"}),a("path",{fill:`${wt}FFF`,d:"M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z"}),a("polygon",{fill:`${wt}FFF`,points:"24.3,7.1 13.14,22.91 5.7,22.91 16.86,7.1"}),a("path",{fill:`${wt}FFF`,d:"M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z"})),kimi:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 48 48",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("image",{href:pc,width:48,height:48})),goose:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",viewBox:"0 0 45 45",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M43.2098 39.2492L39.8118 36.4522C37.9646 34.9318 36.3923 33.1051 35.1631 31.0529C33.4647 28.2172 31.1178 25.8243 28.3164 24.071L26.9482 23.2744C26.4794 22.9485 26.1525 22.4405 26.106 21.8675C26.0762 21.4981 26.1647 21.1678 26.3712 20.8771C27.0837 19.873 30.9617 15.6995 31.6365 15.1411C32.5056 14.4228 33.4739 13.8253 34.3724 13.1412C34.5001 13.0438 34.6283 12.9469 34.7545 12.8481C34.7589 12.8437 34.7653 12.8403 34.7692 12.8363C35.0574 12.6088 35.3295 12.3671 35.5458 12.0803C36.5993 10.8604 36.5783 9.82938 36.5783 9.82938C36.5783 9.82938 36.5793 9.8284 36.5798 9.82791C36.4677 9.5534 36.0645 8.69902 35.2449 8.29825C35.9696 8.28406 36.7872 8.55564 37.1582 8.91873C37.6039 8.21947 37.8922 7.76585 38.3404 7.00347C38.4471 6.82241 38.5038 6.48771 38.2998 6.30029C38.2998 6.30029 38.2988 6.30029 38.2978 6.30029C38.2978 6.30029 38.2978 6.29931 38.2978 6.29833C38.2939 6.29442 38.289 6.29148 38.2851 6.28757C38.2812 6.28365 38.2787 6.27925 38.2743 6.27485C38.2743 6.27485 38.2734 6.27485 38.2724 6.27485C38.2724 6.27485 38.2724 6.27387 38.2724 6.27289C38.2641 6.26457 38.2548 6.25821 38.246 6.25038C38.2406 6.245 38.2362 6.23864 38.2313 6.23276C38.2254 6.22787 38.219 6.22347 38.2137 6.21808C38.2053 6.20977 38.2 6.19949 38.1911 6.19166C38.1911 6.19166 38.1897 6.19117 38.1892 6.19166C38.1892 6.19166 38.1892 6.19068 38.1892 6.1897C38.1853 6.18579 38.1804 6.18285 38.1765 6.17894C38.1726 6.17502 38.1696 6.17013 38.1657 6.16621C38.1657 6.16621 38.1642 6.16572 38.1637 6.16621C38.1637 6.16621 38.1637 6.16524 38.1637 6.16426C37.9763 5.9602 37.6416 6.01697 37.4606 6.12364C36.4692 6.70693 35.5047 7.33475 34.6351 7.88525C34.6351 7.88525 33.6046 7.86372 32.3842 8.91775C32.097 9.13452 31.8552 9.4066 31.6282 9.69433C31.6238 9.69873 31.6199 9.7046 31.6164 9.70901C31.5171 9.83476 31.4202 9.96297 31.3233 10.0912C30.6387 10.9901 30.0417 11.958 29.3234 12.8271C28.7656 13.5023 24.5915 17.3798 23.5874 18.0923C23.2967 18.2988 22.9669 18.3879 22.597 18.3575C22.0245 18.3115 21.5161 17.9842 21.1902 17.5154L20.3935 16.1472C18.6402 13.3448 16.2474 10.9989 13.4117 9.30041C11.3594 8.0712 9.5332 6.49847 8.01234 4.65172L5.2153 1.25377C5.0773 1.08642 4.81306 1.11382 4.71422 1.30662C4.39615 1.92612 3.78888 3.23411 3.32353 4.99327C3.31227 5.03487 3.32206 5.07891 3.34946 5.11218C3.92786 5.81095 5.26717 7.35089 6.8624 8.65351C6.97348 8.74403 6.88246 8.92313 6.74447 8.88496C5.36846 8.51013 4.03062 7.90825 3.02944 7.39542C2.94772 7.35383 2.84887 7.4057 2.83713 7.49672C2.68152 8.74354 2.64139 10.1127 2.80581 11.5562C2.8107 11.6032 2.84055 11.6438 2.8841 11.6629C4.02572 12.1596 5.85143 12.8804 7.76816 13.3389C7.90713 13.3722 7.90273 13.5723 7.76229 13.5992C6.26982 13.8801 4.70688 13.9427 3.43656 13.9261C3.3475 13.9251 3.28193 14.0093 3.30591 14.0949C3.56085 14.9958 3.90632 15.9118 4.3619 16.8342C4.55029 17.2487 4.75532 17.6553 4.97504 18.0532C5.01271 18.1212 5.08562 18.1618 5.16343 18.1584C6.21207 18.107 7.47946 17.9964 8.75369 17.7713C8.97095 17.7331 9.08741 18.0189 8.90391 18.1417C8.03877 18.7201 7.11588 19.2183 6.25758 19.6283C6.14259 19.6836 6.1054 19.8304 6.18125 19.9327C6.69114 20.6236 7.25191 21.2774 7.86114 21.8866C7.86114 21.8866 10.8608 24.9763 10.9425 25.2185C12.6928 23.4261 15.5701 21.4394 18.7474 19.7047C14.4921 23.1672 12.1198 25.7235 10.9258 27.1758L10.0935 28.3439C9.66091 28.9507 9.2856 29.5951 8.97193 30.2709C7.92231 32.5292 6.19201 37.0966 6.19201 37.0966C6.0594 37.4543 6.16755 37.8072 6.39753 38.0371C6.40292 38.0425 6.4083 38.0479 6.41417 38.0528C6.41955 38.0582 6.42445 38.0641 6.42983 38.0694C6.66031 38.2999 7.01263 38.4076 7.37033 38.275C7.37033 38.275 11.9368 36.5447 14.1961 35.495C14.8719 35.1814 15.5168 34.8056 16.1231 34.3735L17.4095 33.457C18.0907 32.9715 19.0234 33.0489 19.615 33.6405L22.5804 36.6058C23.1896 37.2151 23.8433 37.7758 24.5343 38.2857C24.637 38.3611 24.7833 38.3244 24.8386 38.2094C25.2492 37.3516 25.7473 36.4277 26.3252 35.5631C26.4481 35.3796 26.7343 35.4965 26.6957 35.7133C26.4701 36.988 26.3605 38.2554 26.3086 39.3035C26.3047 39.3809 26.3458 39.4543 26.4138 39.4919C26.8112 39.7121 27.2178 39.9172 27.6327 40.1051C28.5551 40.5606 29.4717 40.9066 30.3721 41.1611C30.4577 41.185 30.5419 41.1195 30.5409 41.0304C30.5237 39.7596 30.5864 38.1967 30.8677 36.7047C30.8942 36.5638 31.0943 36.5593 31.1281 36.6988C31.5861 38.616 32.3069 40.4417 32.8041 41.5829C32.8231 41.6264 32.8633 41.6558 32.9107 41.6612C34.3543 41.8256 35.7234 41.7855 36.9703 41.6298C37.0618 41.6186 37.1136 41.5197 37.0715 41.4375C36.5587 40.4364 35.9568 39.0975 35.582 37.7225C35.5443 37.584 35.7229 37.4935 35.8135 37.6046C37.1161 39.1998 38.656 40.5391 39.3548 41.1175C39.3881 41.1449 39.4326 41.1542 39.4737 41.1434C41.2333 40.6786 42.5413 40.0713 43.1604 39.7528C43.3532 39.6539 43.3806 39.3897 43.2132 39.2517L43.2098 39.2492Z"})),pi:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 800 800",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("rect",{width:800,height:800,rx:120,fill:`${wt}09090b`}),a("path",{fill:`${wt}fff`,fillRule:"evenodd",d:"M165.29 165.29 H517.36 V400 H400 V517.36 H282.65 V634.72 H165.29 Z M282.65 282.65 V400 H400 V282.65 Z"}),a("path",{fill:`${wt}fff`,d:"M517.36 400 H634.72 V634.72 H517.36 Z"})),gemini:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"})),google:(a,e)=>a("svg",{width:e,height:e,viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{fill:`${wt}4285F4`,d:"M23 12.245c0-.905-.075-1.565-.236-2.25h-10.54v4.083h6.186c-.124 1.014-.797 2.542-2.294 3.569l-.021.136 3.332 2.53.23.022C21.779 18.417 23 15.593 23 12.245z"}),a("path",{fill:`${wt}34A853`,d:"M12.225 23c3.03 0 5.574-.978 7.433-2.665l-3.542-2.688c-.948.648-2.22 1.1-3.891 1.1a6.745 6.745 0 01-6.386-4.572l-.132.011-3.465 2.628-.045.124C4.043 20.531 7.835 23 12.225 23z"}),a("path",{fill:`${wt}FBBC05`,d:"M5.84 14.175A6.65 6.65 0 015.463 12c0-.758.138-1.491.361-2.175l-.006-.147-3.508-2.67-.115.054A10.831 10.831 0 001 12c0 1.772.436 3.447 1.197 4.938l3.642-2.763z"}),a("path",{fill:`${wt}EB4335`,d:"M12.225 5.253c2.108 0 3.529.892 4.34 1.638l3.167-3.031C17.787 2.088 15.255 1 12.225 1 7.834 1 4.043 3.469 2.197 7.062l3.63 2.763a6.77 6.77 0 016.398-4.572z"})),nvidia:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M10.212 8.976V7.62c.127-.01.256-.017.388-.021 3.596-.117 5.957 3.184 5.957 3.184s-2.548 3.647-5.282 3.647a3.227 3.227 0 01-1.063-.175v-4.109c1.4.174 1.681.812 2.523 2.258l1.873-1.627a4.905 4.905 0 00-3.67-1.846 6.594 6.594 0 00-.729.044m0-4.476v2.025c.13-.01.259-.019.388-.024 5.002-.174 8.261 4.226 8.261 4.226s-3.743 4.69-7.643 4.69c-.338 0-.675-.031-1.007-.092v1.25c.278.038.558.057.838.057 3.629 0 6.253-1.91 8.794-4.169.421.347 2.146 1.193 2.501 1.564-2.416 2.083-8.048 3.763-11.24 3.763-.308 0-.603-.02-.894-.048V19.5H24v-15H10.21zm0 9.756v1.068c-3.356-.616-4.287-4.21-4.287-4.21a7.173 7.173 0 014.287-2.138v1.172h-.005a3.182 3.182 0 00-2.502 1.178s.615 2.276 2.507 2.931m-5.961-3.3c1.436-1.935 3.604-3.148 5.961-3.336V6.523C5.81 6.887 2 10.723 2 10.723s2.158 6.427 8.21 7.015v-1.166C5.77 16 4.25 10.958 4.25 10.958h-.002z"})),mistral:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{clipRule:"evenodd",d:"M3.428 3.4h3.429v3.428h3.429v3.429h-.002 3.431V6.828h3.427V3.4h3.43v13.714H24v3.429H13.714v-3.428h-3.428v-3.429h-3.43v3.428h3.43v3.429H0v-3.429h3.428V3.4zm10.286 13.715h3.428v-3.429h-3.427v3.429z"})),llama:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"})),qwen:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M19.713 2.825h-5.907c0-.251-.066-.503-.196-.728L12.819.728A1.46 1.46 0 0 0 11.559 0h-1.58c-.52 0-1 .275-1.26.728l-2.42 4.19a1.45 1.45 0 0 0 0 1.453l.791 1.37c.26.448.74.727 1.26.727h11.36c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-.79-1.37a1.46 1.46 0 0 0-1.26-.728zM.195 9.905l2.951 5.115a1.46 1.46 0 0 0-.531.531l-.791 1.37a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h4.84c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451L5.086 7.083a1.46 1.46 0 0 0-1.26-.728h-1.58c-.52 0-1 .276-1.26.728l-.79 1.37a1.45 1.45 0 0 0 0 1.452m15.888 13.367 2.951-5.115c.217.125.469.196.728.196h1.582c.52 0 1-.275 1.26-.728l.79-1.37a1.45 1.45 0 0 0 0-1.451l-2.42-4.191a1.46 1.46 0 0 0-1.259-.728h-1.582c-.52 0-1 .276-1.259.728l-5.678 9.838a1.45 1.45 0 0 0 0 1.452l.79 1.37c.26.448.74.727 1.26.727h1.582c.52 0 1-.275 1.26-.728z"})),minimax:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M16.278 2c1.156 0 2.093.927 2.093 2.07v12.501a.74.74 0 00.744.709.74.74 0 00.743-.709V9.099a2.06 2.06 0 012.071-2.049A2.06 2.06 0 0124 9.1v6.561a.649.649 0 01-.652.645.649.649 0 01-.653-.645V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v7.472a2.037 2.037 0 01-2.048 2.026 2.037 2.037 0 01-2.048-2.026v-12.5a.785.785 0 00-.788-.753.785.785 0 00-.789.752l-.001 15.904A2.037 2.037 0 0113.441 22a2.037 2.037 0 01-2.048-2.026V18.04c0-.356.292-.645.652-.645.36 0 .652.289.652.645v1.934c0 .263.142.506.372.638.23.131.514.131.744 0a.734.734 0 00.372-.638V4.07c0-1.143.937-2.07 2.093-2.07zm-5.674 0c1.156 0 2.093.927 2.093 2.07v11.523a.648.648 0 01-.652.645.648.648 0 01-.652-.645V4.07a.785.785 0 00-.789-.78.785.785 0 00-.789.78v14.013a2.06 2.06 0 01-2.07 2.048 2.06 2.06 0 01-2.071-2.048V9.1a.762.762 0 00-.766-.758.762.762 0 00-.766.758v3.8a2.06 2.06 0 01-2.071 2.049A2.06 2.06 0 010 12.9v-1.378c0-.357.292-.646.652-.646.36 0 .653.29.653.646V12.9c0 .418.343.757.766.757s.766-.339.766-.757V9.099a2.06 2.06 0 012.07-2.048 2.06 2.06 0 012.071 2.048v8.984c0 .419.343.758.767.758.423 0 .766-.339.766-.758V4.07c0-1.143.937-2.07 2.093-2.07z"})),antigravity:(a,e)=>a("svg",{width:e,height:e,fill:"currentColor",fillRule:"evenodd",viewBox:"0 0 24 24",xmlns:"http://www.w3.org/2000/svg","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}},a("path",{d:"M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z"}))};function mc(a,e,t,o){const n=e!=="unknown"?uc[e]:(o||"M").trim().charAt(0).toUpperCase()||"\u2022";return a("span",{className:"nm-brand-monogram","data-monogram":"true","aria-hidden":"true",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${t}px`,height:`${t}px`,fontSize:`${Math.max(10,Math.round(t*.68))}px`,fontWeight:600,lineHeight:1,color:"var(--nm-muted, currentColor)",userSelect:"none"}},n)}const Es=new WeakMap;function Os(a,e,t){const o=yr[e];if(typeof o!="function")return null;if(typeof a!="function")return o(a,t);let n=Es.get(a);n||(n=new Map,Es.set(a,n));const r=`${e}:${t}`;if(n.has(r))return n.get(r);const i=o(a,t);return n.set(r,i),i}function et(a,e){const t=a.createElement,o=e.brand||xa({model:e.model,platform:e.platform,groupId:e.groupId,groupLabel:e.groupLabel}),n=typeof e.size=="number"&&Number.isFinite(e.size)?e.size:16,r=Math.max(14,Math.min(48,Math.round(n))),i=e.title||qt[o]||"Modelo",l=e.hostIcons||(e.hostUI?Fa(e.hostUI):null),u=l&&(o==="claude"?l.claude:o==="openai"?l.openai:o==="grok"?l.grok:o==="deepseek"?l.deepseek:o==="glm"?l.glm:o==="kimi"?l.kimi:o==="goose"?l.goose:o==="pi"?l.pi:null),s=yr[o],c=typeof u=="function"?t(u,{size:r}):typeof s=="function"?Os(t,o,r):mc(t,o,r,String(e.model||e.groupLabel||i));return t("span",{className:e.className?`nm-brand-logo ${e.className}`:"nm-brand-logo","data-brand":o,"data-host-icon":typeof u=="function"?"true":"false","data-official-artwork":typeof s=="function"?"true":"false",title:i,"aria-label":i,role:"img",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:`${r}px`,height:`${r}px`,flexShrink:0,color:"currentColor",verticalAlign:"middle",lineHeight:1}},c)}const Jo=`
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
`;function gc(a,e,t=16){const o=a.createElement,n={viewBox:"0 0 24 24",width:t,height:t,fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",style:{display:"block",flexShrink:0}};switch(e){case"test":return o("svg",n,o("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"}));case"qualify":return o("svg",n,o("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"}));case"auto":return o("svg",n,o("circle",{cx:12,cy:12,r:3}),o("path",{d:"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.73 0-1.25.4-1.51 1z"}));case"vip":return o("svg",n,o("path",{d:"M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z"}));case"block":return o("svg",n,o("circle",{cx:12,cy:12,r:9}),o("line",{x1:5.6,y1:5.6,x2:18.4,y2:18.4}));case"pin":return o("svg",n,o("line",{x1:12,y1:17,x2:12,y2:22}),o("path",{d:"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"}));case"apply":return o("svg",n,o("polyline",{points:"20 6 9 17 4 12"}));case"power":default:return o("svg",n,o("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),o("line",{x1:12,y1:2,x2:12,y2:12}))}}function lt(a,e){var t,o;const n=a.createElement,r=e["aria-label"],i=e.title||r,l=gc(a,e.kind,16),u=(t=e.hostUI)==null?void 0:t.IconButton,s=(o=e.hostUI)==null?void 0:o.Tooltip;let c;if(typeof u=="function"){const p=e.destructive?"destructive-quiet":e.active?"tint":"bare";c=n(u,{"aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,icon:l,variant:p,size:"xs",shape:"control",disabled:!!(e.disabled||e.busy),title:i,onClick:e.onClick,...e.dataAttrs||{}})}else c=n("button",{type:"button",className:"nm-icon-action","aria-label":r,"aria-pressed":e.active!==void 0?e.active?"true":"false":void 0,"data-active":e.active?"true":"false","data-destructive":e.destructive?"true":void 0,"data-busy":e.busy?"true":void 0,"data-icon-action":e.kind,title:i,disabled:!!(e.disabled||e.busy),onClick:e.onClick,...e.dataAttrs||{}},l);return typeof s=="function"&&i?n(s,{content:i},c):c}function br(a,e,t){const o=a.createElement;return o("div",{className:"nm-icon-action-group",role:"group","aria-label":e},...t)}const Fs={live:"ao vivo",stale:"desatualizado",error:"erro"};function ho(a){if(a==null)return null;if(a instanceof Date){const e=a.getTime();return Number.isFinite(e)?e:null}if(typeof a=="number")return Number.isFinite(a)?a<1e12?a*1e3:a:null;if(typeof a=="string"&&a.trim()){const e=Date.parse(a);return Number.isFinite(e)?e:null}return null}function Xo(a,e=Date.now()){const t=ho(a);if(t===null)return"sem leitura";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<5)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}m`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function xr(a,e){var t;const o=a.createElement,n=e.state??"live",r=ho(e.updatedAt),i=(t=e.hostUI)==null?void 0:t.RelativeTime;let l;return typeof i=="function"&&r!==null?l=o(i,{timestamp:r}):l=e.label??Xo(e.updatedAt,e.nowMs),o("span",{className:"nm-data-age","data-state":n,"data-source":e.source,title:`${e.source} \xB7 ${Fs[n]}`},o("span",{className:"nm-data-age-dot","aria-hidden":"true"}),o("span",{className:"nm-data-age-state"},Fs[n]),o("span",{"aria-hidden":"true"},"\xB7"),o("span",null,e.source),o("span",{"aria-hidden":"true"},"\xB7"),o("span",{className:"nm-num"},l))}const kr=Object.freeze({packageVersion:"0.0.0-preview.1-89e2d15",contextUiServiceDeclared:!1,existsInBuzzAuthorDesignSystem:["AlertDialog","Avatar","AvatarStack","Button","Checkbox","Dialog","EmptyState","Field","Header","IconButton","InlineChip","Input","Menu","ModalWindowDrag","NavigationItem","PanelHeader","PanelHeaderLabel","Popover","PreferenceRow","PreviewCard","RadioGroup","ScrollEdgeMaterial","Select","ShimmerText","TabDragFeedback","Tabs","Textarea","Toast","Tooltip","TypingDots","ThinkingBadge"],missingFromBuzzAuthorTypes:["ctx.ui (Cordis Context service)","Accordion","SearchField","Switch","SwitchPreferenceRow","SplitButton","Badge","CountBadge","ValueChip","KeyboardShortcut","SettingsGroup","SettingsGroupExpand","LoadingRegion","MessageListRow","IdentityRow","RelativeTime (React component; only relativeTimestamp helper exists)"]});function Zo(a){var e;if(!a||typeof a!="object")return null;try{const t=typeof((e=a.reflect)==null?void 0:e.get)=="function"?a.reflect.get("ui"):null;if(t&&typeof t=="object")return t}catch{}return a.ui&&typeof a.ui=="object"?a.ui:null}function fc(a){return a?Object.keys(a).filter(e=>typeof a[e]=="function"):[]}function Ds(a){let e=0;if(typeof a.pct=="number"&&Number.isFinite(a.pct))e=a.pct;else if(typeof a.value=="number"&&Number.isFinite(a.value)){const n=typeof a.maxValue=="number"&&Number.isFinite(a.maxValue)&&a.maxValue>0?a.maxValue:100;e=Math.max(0,a.value)/n*100}const t=Math.max(0,Math.min(100,e)),o=typeof a.minVisiblePct=="number"&&Number.isFinite(a.minVisiblePct)?Math.max(0,Math.min(100,a.minVisiblePct)):2;return t>0&&t<o?o:t}function ka(a,e){const t=a.createElement,o=Ds(e),n=e.tone??"accent",r=typeof e.height=="number"&&Number.isFinite(e.height)&&e.height>0?e.height:6,i=typeof e.thresholdPct=="number"&&Number.isFinite(e.thresholdPct)&&e.thresholdPct>0&&e.thresholdPct<100,l=e.className?`nm-hbar-track ${e.className}`:"nm-hbar-track",u={...e.style||{},...r!==6?{height:`${r}px`}:{}},s={className:l,"data-nm-hbar":"true","data-tone":n,"data-pct":o.toFixed(1),title:e.title,"aria-label":e.ariaLabel,...Object.keys(u).length>0?{style:u}:{}};if(e.dataAttrs)for(const[c,p]of Object.entries(e.dataAttrs))p!==void 0&&(s[c]=p);return t("div",s,i?t("div",{className:"nm-hbar-approved-zone",style:{left:`${e.thresholdPct}%`},"aria-hidden":"true"}):null,i?t("div",{className:"nm-hbar-threshold","data-threshold-marker":String(e.thresholdPct),style:{left:`${e.thresholdPct}%`},"aria-hidden":"true"}):null,t("div",{className:"nm-hbar-fill","data-nm-hbar-fill":"true","data-tone":n,style:{width:`${o.toFixed(1)}%`}}))}const qs="nexusmind_routing_control_plane_cache_v1",Us="nexusmind_routing_usage_cache_v1",wa=80,vc=[{id:"geral",label:"Geral"},{id:"tier1_fast",label:"Tier 1 r\xE1pido"},{id:"tier2_balanced",label:"Tier 2 c\xF3digo"},{id:"tier3_frontier",label:"Tier 3 frontier"},{id:"reasoning",label:"Racioc\xEDnio"},{id:"decision",label:"Decis\xE3o"}],hc=[{id:"balanced",label:"Balanceado"},{id:"speed",label:"Velocidade"},{id:"quality",label:"M\xE1xima qualidade"},{id:"cost",label:"Menor custo"}],yc=[25,50];function Ye(a){const e=String(a||"").trim();if(!e)return"";const t=e.split("/").filter(n=>n.length>0);if(t.length<=1)return e;const o=[];for(const n of t){const r=o[o.length-1];r&&r.toLowerCase()===n.toLowerCase()||o.push(n)}return o.join("/")}function Yo(a){const e=String(a||"").trim().replace(/^nexusmind_/i,"");if(!e)return"Provedor";const t=xa({platform:e,groupId:a});return t!=="unknown"&&qt[t]?qt[t]:e.charAt(0).toUpperCase()+e.slice(1)}function bc(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,qs);if(!t)return null;const o=JSON.parse(t);if(o&&o.data&&Array.isArray(o.data.models))return{data:o.data,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function xc(a,e){var t,o;if(!(!a||!Array.isArray(a.models)))try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,qs,JSON.stringify({data:a,cachedAt:e||a.updatedAt||new Date().toISOString()}))}catch{}}function kc(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Us);if(!t)return null;const o=JSON.parse(t);if(o&&typeof o.byModel=="object")return{sampleSize:Number(o.sampleSize||0),byModel:o.byModel,cachedAt:typeof o.cachedAt=="string"?o.cachedAt:new Date().toISOString()}}catch{}return null}function wc(a,e,t){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,Us,JSON.stringify({sampleSize:a,byModel:e,cachedAt:t||new Date().toISOString()}))}catch{}}function Ut(a){return typeof a=="number"&&Number.isFinite(a)?Math.max(0,Math.round(a)):null}function _c(a){if(!a||typeof a!="object")return"0 auto, 0 VIP, 0 bloq.";const e=Ut(a.autoEligibleCount),t=Ut(a.vipCount),o=Ut(a.blockedCount),n=[];return e!==null&&n.push(`${e} auto`),t!==null&&n.push(`${t} VIP`),o!==null&&n.push(`${o} bloq.`),n.length===0?"Sem classifica\xE7\xE3o ainda":n.join(", ")}function Da(a){return a==null||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`:`${Math.round(a)} ms`}function yo(a){return a==null||!Number.isFinite(a)||a<0?"\u2014":a.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}function wr(a,e){return`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e})}`}function Rs(a,e){return e!=null&&e.isFree?"Gr\xE1tis":Number.isFinite(a)&&a>0?a<.001?`${wr(a*1e3,2)}/1k`:wr(a,4):typeof e?.estimatedProbeUsd=="number"&&e.estimatedProbeUsd>0?`~${wr(e.estimatedProbeUsd,4)}`:"\u2014"}function bo(a){return a.avgFirstTokenMs??a.avgDurationMs??a.pingLatencyMs??null}function Sc(a,e,t){const o=t==="asc"?1:-1;return[...a].sort((n,r)=>{let i=0;switch(e){case"model":i=Ye(n.model).localeCompare(Ye(r.model),"pt-BR");break;case"score":i=(n.score??-1)-(r.score??-1);break;case"latency":{const l=bo(n),u=bo(r);if(l===null&&u===null)i=0;else{if(l===null)return 1;if(u===null)return-1;i=l-u}break}case"calls":i=(n.calls??0)-(r.calls??0);break;case"cost":{const l=n.isFree?0:n.avgCostUsd??Number.POSITIVE_INFINITY,u=r.isFree?0:r.avgCostUsd??Number.POSITIVE_INFINITY;i=l-u;break}case"rank":default:i=(n.rank??0)-(r.rank??0);break}return i!==0?i*o:(n.rank??0)-(r.rank??0)})}function Cc(a,e,t){const o=a.length,n=t===50?50:25,r=Math.max(1,Math.ceil(o/n)),i=Math.max(1,Math.min(r,Math.trunc(e)||1)),l=(i-1)*n,u=a.slice(l,l+n);return{items:u,page:i,totalPages:r,startIdx:o===0?0:l+1,endIdx:l+u.length,total:o}}const Bs=`
${Jo}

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
`;function js(a,e,t,o){const n=a.createElement,r=ho(t),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):Xo(t,o)}function Ks(a,e){const t=a.react,o=t.createElement,n=Zo(a);return function({models:r,disabledModels:i,modelTests:l,onTestSingleModel:u,onNotify:s,vipPolicy:c,onSetModelAccessMode:p,onQuickProtectVips:m,qualityBench:d,onUpdateQualityBench:v,quarantines:y,initialControlPlane:f,catalogSnapshot:g,hostUI:k,nowMs:_}){var h,S;const b=k!==void 0?k:n,w=t.useMemo(()=>Fa(a),[]),x=_??Date.now(),N=t.useMemo(()=>{if(f)return{data:f,status:"live",fetchedAt:typeof f.updatedAt=="string"?f.updatedAt:new Date(x).toISOString()};const A=bc();return A?{data:A.data,status:"stale",fetchedAt:A.cachedAt}:{data:null,status:"loading",fetchedAt:null}},[f]),M=t.useMemo(()=>kc(),[]),[C,$]=t.useState("geral"),[q,z]=t.useState("all"),[I,K]=t.useState(()=>ba()),[P,H]=t.useState(()=>M?.byModel||{}),[L,Z]=t.useState(()=>M?.sampleSize||0),[F,D]=t.useState(!1),[Q,V]=t.useState(!1),[j,ue]=t.useState(null),[ae,E]=t.useState(""),[Y,J]=t.useState(null),[R,ge]=t.useState(!1),[oe,be]=t.useState(""),[te,re]=t.useState("rank"),[pe,Te]=t.useState("asc"),[_e,Je]=t.useState(25),[Qe,B]=t.useState(1),[ve,Ke]=t.useState(null),[Ge,ot]=t.useState(null),[Ie,T]=t.useState(()=>N.data),[le,he]=t.useState(()=>N.status),[ye,Ue]=t.useState(()=>N.fetchedAt),xe=t.useCallback(async()=>{const A=a?.host;if(typeof A?.readFile=="function")for(const ie of["~/.buzz/.scratch/model-control-plane.json","/Users/heltonfraga/.buzz/.scratch/model-control-plane.json"])try{const fe=await A.readFile(ie);if(!fe)continue;const Se=typeof fe=="string"?fe:new TextDecoder("utf-8").decode(fe instanceof Uint8Array?fe:new Uint8Array(fe)),Ne=JSON.parse(Se);if(Ne&&Array.isArray(Ne.models)){const ze=typeof Ne.updatedAt=="string"?Ne.updatedAt:new Date().toISOString();T(Ne),he("live"),Ue(ze),xc(Ne,ze);return}}catch{}},[]);t.useEffect(()=>{f||xe()},[xe,f]);const Ee=A=>{K(ie=>{const fe=A(ie);return nc(fe),fe})},Ve=t.useMemo(()=>{var A,ie;try{const fe=((ie=(A=a?.agents)==null?void 0:A.snapshot)==null?void 0:ie.call(A))||{},Se=[],Ne=new Set;for(const ze of[fe.running,fe.agents])if(Array.isArray(ze))for(const rt of ze)!(rt!=null&&rt.key)||Ne.has(rt.key)||(Ne.add(rt.key),Se.push(rt));return Se.sort((ze,rt)=>String(ze.name||ze.key).localeCompare(String(rt.name||rt.key)))}catch{return[]}},[r.length,Y]);t.useEffect(()=>{!ae&&Ve.length>0&&E(Ve[0].key)},[Ve,ae]);const je=t.useCallback(async()=>{const A=await oa(a);(A.sampleSize>0||Object.keys(A.byModel).length>0)&&(H(A.byModel),Z(A.sampleSize),wc(A.sampleSize,A.byModel))},[]);t.useEffect(()=>{je()},[je]);const W=t.useMemo(()=>na({catalogModels:r,groups:e,usageByModel:P,usageSampleSize:L,liveProbes:l,disabledModels:i,tier:C,policy:I,vipPolicy:c,qualityBench:d,quarantines:y,controlPlaneModels:Array.isArray(Ie?.models)?Ie.models:void 0,controlPlaneTierLadders:Ie!=null&&Ie.tierFallbackGroups&&typeof Ie.tierFallbackGroups=="object"?Ie.tierFallbackGroups:void 0,catalogSnapshot:g}),[r,P,L,l,i,C,I,c,d,y,Ie,g]);t.useEffect(()=>{W.models.length!==0&&hr(a,W)},[W]);const O=t.useMemo(()=>{const A=new Map;let ie=0;for(const fe of W.models){if(fe.isDisabled)continue;ie+=1;const Se=fe.group||"nexusmind_openai",Ne=A.get(Se);if(Ne)Ne.count+=1;else{const ze=e[Se],rt=Yo(ze?.groupName||Se),Et=xa({platform:fe.platform||ze?.platformKey,groupId:Se,groupLabel:rt});A.set(Se,{id:Se,label:rt,brand:Et,count:1})}}return{totalActive:ie,providers:Array.from(A.values()).sort((fe,Se)=>Se.count-fe.count||fe.label.localeCompare(Se.label))}},[W.models,e]),ne=t.useMemo(()=>{const A=oe.trim().toLowerCase();return W.models.filter(ie=>{if(ie.isDisabled||q!=="all"&&ie.group!==q||I.forceFree&&!ie.isFree||R&&!ie.eligibleForAuto)return!1;if(A){const fe=Ye(ie.model).toLowerCase();if(!ie.model.toLowerCase().includes(A)&&!fe.includes(A))return!1}return!0})},[W.models,q,I.forceFree,R,oe]),me=t.useMemo(()=>Sc(ne,te,pe),[ne,te,pe]),se=t.useMemo(()=>Cc(me,Qe,_e),[me,Qe,_e]);t.useEffect(()=>{Qe>se.totalPages&&B(se.totalPages)},[Qe,se.totalPages]);const Ce=A=>{te===A?Te(ie=>ie==="asc"?"desc":"asc"):(re(A),Te(A==="model"||A==="latency"||A==="cost"||A==="rank"?"asc":"desc")),B(1)},Le=W.bestByTier[C]||null,dt=I.tierPins[C]||null,nt=A=>{Ee(ie=>{const fe=A.toLowerCase(),Se=ie.autoAssignBlocked.some(Ne=>Ne.toLowerCase()===fe)?ie.autoAssignBlocked.filter(Ne=>Ne.toLowerCase()!==fe):[...ie.autoAssignBlocked,A];return{...ie,autoAssignBlocked:Se}})},Kt=A=>{Ee(ie=>{const fe={...ie.tierPins};return fe[C]===A?delete fe[C]:fe[C]=A,{...ie,tierPins:fe}})},St=async()=>{const A=se.items.slice(0,6);if(A.length!==0){D(!0),s({type:"info",text:`Testando sa\xFAde HTTP 200 dos top ${A.length} modelos...`});try{await Promise.all(A.map(ie=>u(ie.model))),await je(),s({type:"success",text:"Ranking e pol\xEDticas sincronizados com o OrgFy e agentes."})}finally{D(!1)}}},Wt=async()=>{const A=se.items.slice(0,8);if(A.length!==0){V(!0),ue(`Eval 0/${A.length}`),s({type:"info",text:`Rodando Eval de qualidade e tool-calling nos top ${A.length} modelos...`});try{const ie=A.map(ze=>({model:ze.model,group:e[ze.group]||kt(ze.model,e)})),fe=await ro(a,ie,(ze,rt)=>{ue(`Eval ${ze}/${rt}`)});v?.(fe),await jn(a,fe),await je();const Se=A.map(ze=>fe[ze.model]).filter(Boolean),Ne=Se.filter(ze=>ze.online&&ze.toolCallOk).length;s({type:"success",text:`Eval conclu\xEDdo: ${Ne}/${Se.length} aprovados em tool-calling. Ranking e OrgFy atualizados.`})}catch(ie){s({type:"error",text:`Erro no eval manual: ${ie?.message||ie}`})}finally{V(!1),ue(null)}}},gt=async(A,ie)=>{const fe=a?.agents,Se=Ve.find(Ne=>Ne.key===ae);if(!Se||typeof fe?.save!="function"){s({type:"error",text:"Selecione um agente para aplicar o modelo."});return}J(A);try{const Ne={...Se.config&&typeof Se.config=="object"?Se.config:{},model:A,provider:ie};await fe.save(Se.key,{config:Ne}),s({type:"success",text:`${Se.name||Se.key} atualizado para ${Ye(A)}.`})}catch(Ne){s({type:"error",text:`Falha ao aplicar: ${Ne?.message||Ne}`})}finally{J(null)}},st=Ie?.summary||null,Lt=Array.isArray(Ie?.models)?Ie.models:[],G=Array.isArray(Ie?.providerHealth)?Ie.providerHealth:[],Pe=typeof((h=a?.decisions)==null?void 0:h.decide)=="function",De=Lt.filter(A=>A.evalApproved),$e=De.length>0?Math.round(De.reduce((A,ie)=>A+Number(ie.latencyMs||0),0)/De.length):null,Ct=t.useMemo(()=>Lt.length>0?Lt.slice(0,8).map(A=>{var ie;return{model:String(A.model||""),displayName:Ye(String(A.model||"")),provider:String(A.provider||""),score:Math.max(0,Math.min(100,Number(A.evalScore??0))),latencyMs:typeof A.latencyMs=="number"?A.latencyMs:null,online:A.online!==!1,evalApproved:!!A.evalApproved,policyState:String(A.policyState||"auto"),prodSuccessPct:typeof((ie=A.prod24h)==null?void 0:ie.successRate24hPct)=="number"?A.prod24h.successRate24hPct:null}}):W.models.filter(A=>!A.isDisabled).slice(0,8).map(A=>({model:A.model,displayName:Ye(A.model),provider:A.group,score:Math.max(0,Math.min(100,Number(A.score??0))),latencyMs:bo(A),online:A.online!==!1,evalApproved:A.score>=wa&&A.toolCallOk!==!1,policyState:A.accessMode,prodSuccessPct:null})),[Lt,W.models]),Xe=t.useMemo(()=>{if(G.length>0)return G.map(ie=>{const fe=Ut(ie.total)??0,Se=Ut(ie.approved)??0,Ne=Ut(ie.online)??0,ze=fe>0?Math.round(Se/fe*100):Math.max(0,Math.min(100,Number(ie.healthPct??0)));return{provider:String(ie.provider||""),displayName:Yo(String(ie.provider||"")),approved:Se,total:fe,online:Ne,healthPct:ze,avgLatencyMs:typeof ie.avgLatencyMs=="number"?ie.avgLatencyMs:null}});const A=new Map;for(const ie of W.models){if(ie.isDisabled)continue;const fe=ie.group||"nexusmind_openai",Se=A.get(fe)||{total:0,approved:0,online:0,latSum:0,latN:0};Se.total+=1,ie.score>=wa&&ie.toolCallOk!==!1&&(Se.approved+=1),ie.online===!0&&(Se.online+=1);const Ne=bo(ie);typeof Ne=="number"&&Ne>0&&(Se.latSum+=Ne,Se.latN+=1),A.set(fe,Se)}return Array.from(A.entries()).map(([ie,fe])=>({provider:ie,displayName:Yo(ie),approved:fe.approved,total:fe.total,online:fe.online,healthPct:fe.total>0?Math.round(fe.approved/fe.total*100):0,avgLatencyMs:fe.latN>0?Math.round(fe.latSum/fe.latN):null}))},[G,W.models]),We=le==="live"?"Ao vivo":le==="stale"?"Em cache":"Atualizando",pt=le==="live"?"ok":le==="stale"?"warn":"neutral",Ma=(A,ie,fe)=>{const Se=te===ie,Ne=Se?pe==="asc"?"ascending":"descending":"none",ze=Se?pe==="asc"?"\u2191":"\u2193":"";return o("th",{key:ie,"aria-sort":Ne,"data-align":fe,"data-sort-col":ie},o("button",{type:"button",className:"rt-sort-btn","data-active":Se?"true":"false",onClick:()=>Ce(ie),title:`Ordenar por ${A}`},o("span",null,A),ze?o("span",{"aria-hidden":"true"},ze):null))},pa=Ct.length>0||Xe.length>0;return o("div",{"data-routing-ranking":"true"},o("style",{"data-routing-ranking-css":"true"},Bs),st&&o("section",{className:"rt-kpi-wrap","data-nm-sota-dashboard":"true"},o("div",{className:"rt-kpi-head"},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("h4",{className:"rt-section-title"},"Resumo do roteamento"),o("span",{className:"rt-section-sub"},Ie!=null&&Ie.evalVersion?`Eval ${Ie.evalVersion}`:"Eval ativo")),o("span",{className:"rt-meta-age","data-snapshot-status":le},o("span",{className:"rt-dot","data-tone":pt,"aria-hidden":"true"}),o("span",null,We),ye?o("span",{"data-snapshot-age":"true"},js(t,b,ye,x)):null)),o("div",{className:"rt-kpi-strip"},[{label:"Aprovados no eval",val:`${Ut(st.approvedCount)??0}/${Ut(st.totalEvaluated)??0}`,sub:_c(st),tone:"ok"},{label:"Sucesso real em 24h",val:typeof st.prodSuccessRate24hPct=="number"&&Number.isFinite(st.prodSuccessRate24hPct)?`${st.prodSuccessRate24hPct.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})}%`:"\u2014",sub:`${(Ut(st.prodTurns24h)??0).toLocaleString("pt-BR")} turnos, ${Ut(st.prodErrors24h)??0} erros`,tone:(st.prodSuccessRate24hPct??100)>=95?"ok":"warn"},{label:"Lat\xEAncia m\xE9dia (aprovados)",val:Da($e),sub:"12 ferramentas, schema \u2265 80%",tone:"neutral"},{label:"Roteamento e decis\xE3o",val:Pe?"Decision API":"Eval-First",sub:I.forceFree?"Modo :free ativo":`Auto #1: ${(S=Ie?.bestByTier)!=null&&S.geral?Ye(String(Ie.bestByTier.geral)):"\u2014"}`,tone:"neutral"}].map(A=>o("div",{key:A.label,className:"rt-kpi-cell"},o("span",{className:"rt-kpi-label"},A.label),o("span",{className:"rt-kpi-val","data-tone":A.tone},A.val),o("span",{className:"rt-kpi-sub",title:A.sub},A.sub))))),pa&&o("div",{className:"rt-charts-grid","data-routing-charts":"true"},o("section",{className:"rt-chart-card","data-routing-chart":"top-models",onMouseLeave:()=>Ke(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Melhores modelos"),o("span",{className:"rt-section-sub"},"Nota de avalia\xE7\xE3o e lat\xEAncia (limiar de aprova\xE7\xE3o em 80)")),!st&&o("span",{className:"rt-meta-age","data-snapshot-status":le},o("span",{className:"rt-dot","data-tone":pt,"aria-hidden":"true"}),o("span",null,We),ye?o("span",{"data-snapshot-age":"true"},js(t,b,ye,x)):null)),ve&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"top-models"},o("span",{className:"rt-chart-tooltip-title"},ve.displayName),o("span",{className:"rt-chart-tooltip-sub"},`Nota ${yo(ve.score)} / 100 (${ve.score>=wa?"acima do limiar 80":"abaixo do limiar 80"})`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia ${Da(ve.latencyMs)}${typeof ve.prodSuccessPct=="number"?`, sucesso 24h ${Math.round(ve.prodSuccessPct)}%`:""}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Melhores modelos por nota"},Ct.map(A=>{const ie=A.online?A.policyState==="blocked"?"warn":A.policyState==="vip"?"accent":A.score>=wa?"ok":"warn":"danger",fe=ve?.model===A.model;return o("div",{key:A.model,className:"rt-model-bar-row",role:"listitem",tabIndex:0,"data-hovered":fe?"true":"false","data-chart-model-row":A.model,onMouseEnter:()=>Ke(A),onFocus:()=>Ke(A),onBlur:()=>Ke(null)},o("div",{className:"rt-model-bar-id",title:A.model},et(t,{model:A.model,groupId:A.provider,size:16,hostIcons:w}),o("span",{className:"rt-model-bar-name"},A.displayName)),ka(t,{pct:A.score,minVisiblePct:3,tone:ie,thresholdPct:wa,title:`Nota ${yo(A.score)} (limiar de aprova\xE7\xE3o: ${wa})`,className:"rt-track-wrap"}),o("span",{className:"rt-bar-score"},yo(A.score)),o("span",{className:"rt-bar-lat"},Da(A.latencyMs)))})),o("div",{className:"rt-threshold-legend"},o("span",null,`Faixa de aprova\xE7\xE3o marcada em ${wa} pontos`),o("span",{className:"nm-num"},"Escala 0\u2013100"))),o("section",{className:"rt-chart-card","data-routing-chart":"provider-health",onMouseLeave:()=>ot(null)},o("div",{className:"rt-chart-head"},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},o("h4",{className:"rt-section-title"},"Sa\xFAde por provedor"),o("span",{className:"rt-section-sub"},"Aprovados sobre total e estado online")),o("span",{className:"rt-section-sub nm-num"},`${Xe.length} provedores`)),Ge&&o("div",{className:"rt-chart-tooltip",role:"status","data-chart-tooltip":"provider-health"},o("span",{className:"rt-chart-tooltip-title"},Ge.displayName),o("span",{className:"rt-chart-tooltip-sub"},`${Ge.approved}/${Ge.total} aprovados (${Ge.healthPct}%), ${Ge.online} online`),o("span",{className:"rt-chart-tooltip-sub"},`Lat\xEAncia m\xE9dia ${Da(Ge.avgLatencyMs)}`)),o("div",{className:"rt-bar-list",role:"list","aria-label":"Sa\xFAde por provedor"},Xe.map(A=>{const ie=Math.max(0,Math.min(100,A.healthPct)),fe=A.online>0&&ie>=70?"ok":A.online>0||ie>=40?"warn":"danger",Se=ie>=70?"ok":ie>=40?"warn":"danger",Ne=Ge?.provider===A.provider;return o("div",{key:A.provider,className:"rt-prov-row",role:"listitem",tabIndex:0,"data-hovered":Ne?"true":"false","data-chart-provider-row":A.provider,onMouseEnter:()=>ot(A),onFocus:()=>ot(A),onBlur:()=>ot(null)},o("div",{className:"rt-prov-head"},o("span",{className:"rt-prov-left"},et(t,{platform:A.provider,groupId:A.provider,groupLabel:A.displayName,size:16,hostIcons:w}),o("span",{className:"rt-prov-name"},A.displayName),o("span",{className:"nm-led","data-tone":fe,"data-provider-led":A.provider,title:`${A.online} online`,"aria-label":`${A.online} online`})),o("span",{className:"rt-prov-metrics"},o("span",{className:"rt-prov-approved"},`${A.approved}/${A.total} aprov.`),o("span",null,Da(A.avgLatencyMs)))),ka(t,{pct:ie,minVisiblePct:ie>0?4:0,tone:Se,title:`${A.approved} de ${A.total} aprovados (${ie}%)`,className:"rt-track-wrap"}))})),o("div",{className:"rt-threshold-legend"},o("span",null,"Corte: tool-calling \u2265 80%, schema \u2265 80% e nota \u2265 80"),o("span",{className:"nm-mono"},Ie?.evalVersion||"sota-v2")))),o("section",{className:"rt-filter-bar","data-routing-filter-bar":"true"},o("div",{className:"rt-filter-row"},o("div",{className:"rt-provider-chips",role:"group","aria-label":"Filtrar por provedor"},o("button",{type:"button",className:"rt-chip","data-provider-chip":"all","data-active":q==="all"?"true":"false",onClick:()=>{z("all"),B(1)}},o("span",null,"Todos"),o("span",{className:"rt-chip-count"},String(O.totalActive))),O.providers.map(A=>o("button",{key:A.id,type:"button",className:"rt-chip","data-provider-chip":A.id,"data-active":q===A.id?"true":"false",onClick:()=>{z(A.id),B(1)}},et(t,{brand:A.brand,groupId:A.id,groupLabel:A.label,size:14,hostIcons:w}),o("span",null,A.label),o("span",{className:"rt-chip-count"},String(A.count))))),o("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},m&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:m},"Proteger VIPs"),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-run-manual-eval":"true",onClick:Wt,disabled:Q||F||se.items.length===0,title:"Testa tool-calling, integridade e lat\xEAncia dos top 8 modelos e atualiza o Ranking e o OrgFy"},Q?j||"Rodando eval...":"Rodar eval (top 8)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:St,disabled:F||Q},F?"Testando...":"Testar top 6"))),o("div",{className:"rt-filter-controls"},o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Tier"),o("select",{className:"nm-select","data-filter-tier":"true",value:C,onChange:A=>{$(A.target.value),B(1)}},vc.map(A=>o("option",{key:A.id,value:A.id},A.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Crit\xE9rio"),o("select",{className:"nm-select","data-filter-strategy":"true",value:I.strategy,onChange:A=>{Ee(ie=>({...ie,strategy:A.target.value})),B(1)}},hc.map(A=>o("option",{key:A.id,value:A.id},A.label)))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Teto custo/req"),o("select",{className:"nm-select","data-filter-cost-cap":"true",value:I.maxCostPerReqUsd===null?"":String(I.maxCostPerReqUsd),onChange:A=>{const ie=A.target.value?Number(A.target.value):null;Ee(fe=>({...fe,maxCostPerReqUsd:ie})),B(1)}},o("option",{value:""},"Sem teto"),o("option",{value:"0.005"},"\u2264 US$ 0,005"),o("option",{value:"0.02"},"\u2264 US$ 0,020"),o("option",{value:"0.05"},"\u2264 US$ 0,050"))),o("label",{className:"rt-field"},o("span",{className:"rt-field-label"},"Buscar"),o("input",{type:"text",className:"nm-input","data-filter-search":"true",placeholder:"Filtrar modelo...",value:oe,onChange:A=>{be(A.target.value),B(1)}}))),o("div",{className:"rt-toggles"},o("label",{className:"rt-toggle-pill","data-active":R?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-only-eligible":"true",checked:R,onChange:A=>{ge(!!A.target.checked),B(1)}}),"S\xF3 eleg\xEDveis"),o("label",{className:"rt-toggle-pill","data-active":I.forceFree?"true":"false"},o("input",{type:"checkbox",className:"nm-check","data-filter-force-free":"true",checked:I.forceFree,onChange:A=>{Ee(ie=>({...ie,forceFree:!!A.target.checked})),B(1)}}),"For\xE7ar modelos :free"))),o("div",{className:"rt-winner-bar","data-has-winner":Le?"true":"false","data-routing-winner":"true"},o("div",{className:"rt-winner-left"},o("span",{className:"nm-pill","data-tone":"accent"},Le!=null&&Le.pinned?"Fixado":"Auto #1"),Le&&et(t,{model:Le.model,platform:Le.platform,groupId:Le.group,size:16,hostIcons:w}),o("span",{className:"rt-winner-name",title:Le?Le.model:void 0},Le?Ye(Le.model):"Nenhum eleg\xEDvel"),Le&&o("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`nota ${yo(Le.score)}, ${Le.calls.toLocaleString("pt-BR")} reqs, ${Rs(Le.avgCostUsd)}`)),Ve.length>0&&(()=>{var A,ie;const fe=Ve.find(ze=>ze.key===ae)||Ve[0],Se=String(((A=fe?.config)==null?void 0:A.model)||"").trim(),Ne=String(((ie=fe?.config)==null?void 0:ie.provider)||"").trim();return o("div",{className:"rt-winner-apply"},o("div",{className:"rt-winner-agent-wrap"},o("span",{className:"rt-winner-agent-brand","data-selected-agent-model-icon":"true",title:Se?`Modelo atual: ${Se}`:"Modelo padr\xE3o"},et(t,{model:Se||void 0,groupId:Ne||void 0,size:16,hostIcons:w})),o("select",{className:"nm-select","data-winner-agent-select":"true","aria-label":"Selecionar agente para aplicar modelo",value:ae,onChange:ze=>E(ze.target.value)},Ve.map(ze=>o("option",{key:ze.key,value:ze.key},ze.name||ze.key)))),Le&&o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>gt(Le.model,Le.group),disabled:Y!==null},"Aplicar #1"))})()),o("section",{className:"rt-table-card"},o("table",{className:"rt-table","data-testid":"routing-ranking-table"},o("colgroup",null,o("col",{className:"rt-col-rank"}),o("col",{className:"rt-col-model"}),o("col",{className:"rt-col-score"}),o("col",{className:"rt-col-lat"}),o("col",{className:"rt-col-calls"}),o("col",{className:"rt-col-cost"}),o("col",{className:"rt-col-mode"}),o("col",{className:"rt-col-actions"})),o("thead",null,o("tr",null,o("th",{key:"rank"},"#"),Ma("Modelo","model"),Ma("Nota","score","right"),Ma("Lat\xEAncia p50","latency","right"),Ma("Chamadas","calls","right"),Ma("Custo","cost","right"),o("th",{key:"mode"},"Modo"),o("th",{key:"actions","data-align":"right"},"A\xE7\xF5es"))),o("tbody",null,se.items.length===0?o("tr",{className:"rt-empty-row"},o("td",{colSpan:8,style:{padding:"24px 16px",textAlign:"center",color:"var(--nm-muted)"}},"Nenhum modelo corresponde aos crit\xE9rios atuais.")):se.items.map((A,ie)=>{var fe;const Se=(se.page-1)*_e+ie+1,Ne=Ye(A.model),ze=dt===A.model,rt=A.quarantined?"danger":A.online===!0?"ok":A.online===!1?"danger":"idle",Et=A.quarantined?"Quarentena":A.online===!0?"Online":A.online===!1?"Erro":"Sem teste",hi=Yo(A.group),Aa=bo(A),Sn=Rs(A.avgCostUsd,{isFree:A.isFree,estimatedProbeUsd:((fe=d?.[A.model])==null?void 0:fe.estimatedCostUsd)??null}),Qa=p?br(t,`Modo de acesso de ${Ne}`,[lt(t,{kind:"auto","aria-label":`Auto para ${Ne}`,title:"Auto: liberado para pool autom\xE1tico dos agentes",active:A.accessMode==="auto",hostUI:b,onClick:()=>p(A.model,"auto"),dataAttrs:{"data-row-mode":"auto","data-model":A.model}}),lt(t,{kind:"vip","aria-label":`VIP para ${Ne}`,title:"VIP: reservado para Iris e Conselho",active:A.accessMode==="vip",hostUI:b,onClick:()=>p(A.model,"vip"),dataAttrs:{"data-row-mode":"vip","data-model":A.model}}),lt(t,{kind:"block","aria-label":`Bloquear ${Ne}`,title:"Bloqueado para roteamento autom\xE1tico",active:A.accessMode==="blocked",destructive:!0,hostUI:b,onClick:()=>p(A.model,"blocked"),dataAttrs:{"data-row-mode":"blocked","data-model":A.model}})]):lt(t,{kind:A.autoAssignBlocked?"block":"auto","aria-label":A.autoAssignBlocked?`Desbloquear ${Ne}`:`Bloquear ${Ne} para auto`,title:A.autoAssignBlocked?"Bloqueado para auto (clique para liberar)":"Liberado para auto (clique para bloquear)",active:!A.autoAssignBlocked,destructive:A.autoAssignBlocked,hostUI:b,onClick:()=>nt(A.model)});return o("tr",{key:A.model,"data-ranking-row":A.model,"data-blocked":A.autoAssignBlocked?"true":"false"},o("td",{className:"rt-cell-muted nm-num"},String(Se)),o("td",{"data-col":"model"},o("div",{className:"rt-model-cell"},o("span",{className:"rt-model-icon"},et(t,{model:A.model,platform:A.platform,groupId:A.group,size:16,hostIcons:w})),o("div",{className:"rt-model-layers"},o("div",{className:"rt-model-top"},o("span",{className:"rt-model-name",title:A.model,"data-model-display":"true"},Ne),ze&&o("span",{className:"rt-mini-tag","data-tone":"accent"},"Fixado"),A.isFree&&o("span",{className:"rt-mini-tag"},"Gr\xE1tis")),o("div",{className:"rt-model-sub","data-model-sub":"true"},o("span",null,hi),A.toolCallOk!==null&&o("span",{className:"rt-tc-badge","data-ok":A.toolCallOk?"true":"false",title:A.toolCallOk?"Tool-calling validado":"Falha no tool-calling"},A.toolCallOk?"TC":"TC!"),o("span",{className:"rt-status-inline","data-tone":rt==="idle"?void 0:rt,title:A.inLadder?`Ativo na escada${A.ladderTiers.length?` (${A.ladderTiers.join(", ")})`:""}`:A.ladderExclusionReason||Et},o("span",{className:"nm-led","data-tone":rt==="idle"?void 0:rt}),Et))))),o("td",{className:"rt-cell-num rt-cell-score","data-col":"score","data-label":"Nota"},yo(A.score)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"latency","data-label":"Lat\xEAncia p50"},Da(Aa)),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"calls","data-label":"Chamadas"},A.calls>0?A.calls.toLocaleString("pt-BR"):"\u2014"),o("td",{className:"rt-cell-num rt-cell-muted","data-col":"cost","data-label":"Custo"},Sn),o("td",{"data-col":"mode"},Qa),o("td",{"data-col":"actions"},o("div",{className:"rt-cell-actions"},lt(t,{kind:"pin","aria-label":ze?`Desafixar ${Ne}`:`Fixar ${Ne} neste tier`,title:ze?"Desafixar deste tier":`Fixar como padr\xE3o para ${C}`,active:ze,hostUI:b,onClick:()=>Kt(A.model),dataAttrs:{"data-row-action":"pin","data-model":A.model}}),lt(t,{kind:"test","aria-label":`Testar ${Ne}`,title:"Testar lat\xEAncia e resposta HTTP 200",hostUI:b,onClick:()=>void u(A.model),dataAttrs:{"data-row-action":"test","data-model":A.model}}),lt(t,{kind:"apply","aria-label":`Aplicar ${Ne} no agente`,title:Ve.length===0?"Nenhum agente selecionado":A.accessMode==="blocked"?"Modelo bloqueado":"Aplicar este modelo no agente selecionado",disabled:Ve.length===0||A.accessMode==="blocked"||Y===A.model,busy:Y===A.model,hostUI:b,onClick:()=>void gt(A.model,A.group),dataAttrs:{"data-row-action":"apply","data-model":A.model}}))))}))),o("div",{className:"rt-pagination","data-routing-pagination":"true"},o("span",null,se.total===0?"0 modelos":`Mostrando ${se.startIdx}\u2013${se.endIdx} de ${se.total.toLocaleString("pt-BR")} modelos`),o("div",{className:"rt-page-controls"},o("div",{className:"nm-segmented",role:"group","aria-label":"Itens por p\xE1gina"},yc.map(A=>o("button",{key:A,type:"button",className:"nm-seg-btn","data-page-size":String(A),"data-active":_e===A?"true":"false",onClick:()=>{Je(A),B(1)}},`${A}/p\xE1g`))),o("button",{type:"button",className:"nm-btn","data-page-nav":"prev",disabled:se.page<=1,onClick:()=>B(A=>Math.max(1,A-1))},"Anterior"),o("span",{className:"nm-num"},`${se.page}/${se.totalPages}`),o("button",{type:"button",className:"nm-btn","data-page-nav":"next",disabled:se.page>=se.totalPages,onClick:()=>B(A=>Math.min(se.totalPages,A+1))},"Pr\xF3xima")))))}}function Nc(a,e){var t,o;if(!e)return null;try{const n=a?.agents,r=Array.isArray((o=(t=n?.snapshot)==null?void 0:t.call(n))==null?void 0:o.agents)?n.snapshot().agents:[],i=String(e.pubkey||"").trim().toLowerCase(),l=String(e.agentKey||"").trim(),u=String(e.name||"").trim().toLowerCase(),s=(l?r.find(d=>String(d?.key||"")===l):null)||(i?r.find(d=>String(d?.pubkey||"").toLowerCase()===i):null)||(u?r.find(d=>String(d?.name||"").toLowerCase()===u):null)||null;if(!s)return null;const c=(typeof n?.types=="function"?n.types():[]).find(d=>String(d?.key||"")===String(s.type||"")),p=Array.isArray(c?.tabs)?c.tabs:[],m=p.find(d=>d?.role==="activity"&&typeof d?.component=="function")||p.find(d=>typeof d?.component=="function"&&/activity|transcript/i.test(String(d?.id||d?.title||"")))||null;return m!=null&&m.component?{rawAgent:s,ActivityTabComponent:m.component}:null}catch{return null}}function Mc(a){const e=a.react,t=e.createElement,o=typeof e?.Component=="function"?class extends e.Component{constructor(n){super(n),this.state={error:null}}static getDerivedStateFromError(n){return{error:n instanceof Error?n.message:String(n||"Erro ao renderizar Transcript")}}componentDidUpdate(n){n.resetKey!==this.props.resetKey&&this.state.error&&this.setState({error:null})}render(){return this.state.error?t("div",{style:{padding:"16px",display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},t("div",{style:{fontWeight:600,color:"var(--nm-danger)"}},"N\xE3o foi poss\xEDvel renderizar o Transcript nativo aqui."),t("div",{className:"nm-mono",style:{fontSize:"11px",color:"var(--nm-muted)"}},this.state.error)):this.props.children}}:({children:n})=>n??null;return function({target:n,onClose:r}){var i,l;e.useEffect(()=>{if(!n)return;const k=_=>{_.key==="Escape"&&r()};return window.addEventListener("keydown",k),()=>window.removeEventListener("keydown",k)},[n,r]);const u=e.useMemo(()=>Nc(a,n),[n?.agentKey,n?.pubkey,n?.name,n?.opening]),s=e.useCallback(()=>{},[]),c=e.useCallback(async()=>{},[]),p=e.useMemo(()=>{if(n!=null&&n.channelId)return{channelId:n.channelId,...n.rootId?{rootId:n.rootId}:{}}},[n?.channelId,n?.rootId]),m=e.useMemo(()=>{if(n!=null&&n.channelId)return{opening:n.opening,done:s}},[n?.channelId,n?.opening,s]);if(!n)return null;const d=u?.rawAgent||null,v=u?.ActivityTabComponent||null,y=d?.name||n.name||n.agentKey||"Agente",f=(i=d?.config)!=null&&i.model?`${((l=d?.config)==null?void 0:l.provider)||"goose"} / ${d.config.model}`:"",g=`${d?.key||n.agentKey||""}:${n.channelId||""}:${n.opening}`;return t("div",{"data-nm-activity-drawer":"true",onClick:k=>{k.target===k.currentTarget&&r()},style:{position:"fixed",inset:0,zIndex:60,background:"rgba(0, 0, 0, 0.45)",display:"flex",justifyContent:"flex-end"}},t("aside",{role:"complementary","aria-label":`Atividade de ${y}`,style:{width:"min(560px, 95vw)",height:"100%",background:"var(--nm-card)",borderLeft:"1px solid var(--nm-border)",display:"flex",flexDirection:"column",overflow:"hidden"}},t("style",null,`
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
          `),t("div",{style:{display:"flex",alignItems:"center",gap:"10px",padding:"12px 16px",borderBottom:"1px solid var(--nm-border)",flexShrink:0}},d!=null&&d.picture?t("img",{src:d.picture,alt:y,style:{width:"28px",height:"28px",objectFit:"contain",display:"block",flexShrink:0}}):t("span",{style:{width:"28px",textAlign:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0}},y.slice(0,2).toUpperCase()),t("div",{style:{flex:1,minWidth:0}},t("div",{title:`Atividade de ${y}`,style:{fontWeight:600,fontSize:"13px",color:"var(--nm-fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},`Atividade de ${y}`),f&&t("div",{title:f,style:{fontSize:"11px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},f)),t("button",{type:"button",className:"nm-btn",onClick:r,"aria-label":"Fechar atividade",style:{padding:"4px 9px",fontSize:"12px"}},"\xD7")),t("div",{"data-nm-activity-body":"true",style:{position:"relative",flex:1,minHeight:0,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column"}},v&&d?t(o,{resetKey:g},t(v,{key:`${d.key}:${n.channelId||""}:${n.rootId||""}`,agent:d,conversation:p,initialTranscript:m,close:r,save:c})):t("div",{className:"nm-surface",style:{padding:"14px",fontSize:"12px",color:"var(--nm-muted)"}},`Aba nativa de atividade indispon\xEDvel para ${y} neste dispositivo.`))))}}const Ac=`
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
`;function _r(a){const e=String(a||"").toLowerCase();return e.includes(":free")||e.includes("-free")||e.endsWith("free")}function en(a){return String(a||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function Ws(a){const e=new Date(a);return`${e.getUTCFullYear()}-${String(e.getUTCMonth()+1).padStart(2,"0")}-${String(e.getUTCDate()).padStart(2,"0")}`}function zc(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a);if(!t)return a;const o=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3]));return Ws(o+e*864e5)}const $c=5*60*1e3;function Pc(a,e,t,o,n,r,i){var l,u;if(!a)return null;const s=[];for(let c=1;c<=n;c++){const p=`${so}usage_list_p${c}_${o}_${e}_${t}___`;let m=null;try{m=a.getItem(p)}catch{return null}if(!m)return c===1?null:s;try{const d=JSON.parse(m),v=Date.parse(d?.fetched_at||"");if(!Number.isFinite(v)||Math.abs(r-v)>i)return null;const y=Array.isArray((l=d?.data)==null?void 0:l.items)?d.data.items:[];s.push(...y);const f=typeof((u=d?.data)==null?void 0:u.pages)=="number"?d.data.pages:null;if(y.length<o||f!==null&&c>=f)break}catch{return null}}return s}async function Gs(a,e){var t;const o=String(e.token||"").trim();if(!o||o==="connected")return{};if(!Pt(o,e.preferMcp))return{};try{const n=e.nowMs??Date.now(),r=Ws(n),i=zc(r,-29),l=e.maxPages??5,u=100,s=e.storage!==void 0?e.storage:typeof localStorage<"u"&&localStorage?localStorage:null,c=Pc(s,i,r,u,l,n,e.cacheTtlMs??$c);if(c!==null)return c.length>0?Hs(c):{};const p=await Tt(a,{getToken:()=>o,storage:s,now:()=>n,userAgent:"BuzzDesktop/3.0"}).fetchPaginatedUsageLogs({start_date:i,end_date:r,maxPages:l,pageSize:u}),m=Array.isArray((t=p.data)==null?void 0:t.items)?p.data.items:[];return m.length>0?Hs(m):{}}catch{return{}}}function Tc(a){const e=String(a||"").trim();if(!e)return"AG";const t=e.split(/\s+/).filter(Boolean);return t.length>=2?`${t[0].charAt(0)}${t[1].charAt(0)}`.toUpperCase():e.slice(0,2).toUpperCase()}function Vs(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":`US$ ${a.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function Ic(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":Math.trunc(a).toLocaleString("pt-BR")}function Lc(a,e=Date.now()){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<60)return"agora";const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n} min`;const r=Math.floor(n/60);if(r<24)return`h\xE1 ${r} h`;const i=Math.floor(r/24);return i===1?"h\xE1 1 dia":`h\xE1 ${i} dias`}function Sr(a){const e=String(a||"").trim();return e?e.replace(/\s*\([^)]*\)\s*$/g,"").trim()||e:"padr\xE3o"}function Cr(a,e){return String(a||"").trim().toLowerCase().startsWith("tier/")?"unknown":xa({model:a,groupId:e})}function Nr(a,e,t){const o=String(e||"").trim().toLowerCase(),n=String(t||"").trim().toLowerCase();return o.startsWith("tier/")||n==="nexusmind_router"?"Roteador":qt[a]||"Outros"}function Hs(a){const e={};for(const t of a||[]){if(!t||typeof t!="object")continue;const o=qn(t.session_id);if(!o||o===Yt)continue;const n=en(o);if(!n)continue;e[n]||(e[n]={cost30dUsd:0,requests30d:0,lastUsedAt:null});const r=e[n];r.requests30d+=1;const i=t.actual_cost??t.total_cost,l=typeof i=="number"&&Number.isFinite(i)&&i>0?i:0;if(r.cost30dUsd+=l,typeof t.created_at=="string"&&t.created_at.trim()){const u=Date.parse(t.created_at),s=r.lastUsedAt?Date.parse(r.lastUsedAt):NaN;Number.isFinite(u)&&(!Number.isFinite(s)||u>s)&&(r.lastUsedAt=t.created_at)}}return e}function Ec(a,e){if(!e||typeof e!="object")return{cost30dUsd:0,requests30d:0,lastUsedAt:null};const t=new Set,o=en(a.key),n=en(a.name);a.key&&t.add(a.key),o&&t.add(o),n&&t.add(n);for(const r of[o,n])r&&(r.startsWith("orgfy-")&&t.add(r.slice(6)),r.startsWith("agent-")&&t.add(r.slice(6)));for(const r of t){const i=e[r];if(i)return i}for(const[r,i]of Object.entries(e)){const l=en(r);if(l&&t.has(l))return i}return{cost30dUsd:0,requests30d:0,lastUsedAt:null}}function tn(a){var e,t;try{const o=((t=(e=a?.agents)==null?void 0:e.snapshot)==null?void 0:t.call(e))||{},n=new Set(Array.isArray(o.running)?o.running.map(l=>String(l?.key||"")):[]),r=new Set,i=[];for(const l of[o.agents,o.running])if(Array.isArray(l))for(const u of l){const s=String(u?.key||"").trim();if(!s||r.has(s))continue;r.add(s);const c=u!=null&&u.config&&typeof u.config=="object"?u.config:{},p=String(u?.name||c?.name||s).trim()||s,m=typeof u?.picture=="string"&&u.picture.trim()?u.picture.trim():void 0;i.push({key:s,pubkey:typeof u?.pubkey=="string"?u.pubkey:void 0,name:p,picture:m,running:n.has(s)||u?.status==="running",provider:String(c?.provider||"padr\xE3o"),model:String(c?.model||"padr\xE3o"),harness:String(c?.harness||"goose"),config:c})}return i.sort((l,u)=>l.running!==u.running?l.running?-1:1:l.name.localeCompare(u.name,"pt-BR"))}catch{return[]}}function Oc(a,e){const t=a.createElement;return t("div",{className:"nm-card nm-agents-filterbar","data-agents-filterbar":"true"},t("div",{className:"nm-agents-filter-row"},t("input",{type:"search",className:"nm-input nm-agents-search",placeholder:e.searchPlaceholder,"aria-label":e.searchPlaceholder,"data-agent-search":"true",value:e.search,onChange:o=>e.onSearchChange(o.target.value)}),t("div",{className:"nm-segmented",role:"group","aria-label":"Filtrar por estado"},[{id:"all",label:`Todos (${e.totalCount})`},{id:"online",label:`Online (${e.onlineCount})`},{id:"inactive",label:`Inativo (${e.inactiveCount})`}].map(o=>t("button",{key:o.id,type:"button",className:"nm-seg-btn","data-active":e.statusFilter===o.id?"true":"false","data-agent-filter-status":o.id,"aria-pressed":e.statusFilter===o.id?"true":"false",onClick:()=>e.onStatusFilterChange(o.id)},o.label))),t("select",{className:"nm-select nm-agents-sort","aria-label":"Ordenar agentes","data-agent-sort":"true",value:e.sortBy,onChange:o=>e.onSortChange(o.target.value)},t("option",{value:"spend"},"Ordenar: gasto 30 d"),t("option",{value:"name"},"Ordenar: nome"),t("option",{value:"last_used"},"Ordenar: \xFAltimo uso"))),t("div",{className:"nm-agents-chips",role:"group","aria-label":"Filtros por uso e provedor"},e.chips.map(o=>t("button",{key:o.id,type:"button",className:"nm-filter-chip","data-active":o.active?"true":"false","aria-pressed":o.active?"true":"false",onClick:o.onClick,...o.dataAttrs||{}},o.icon||null,t("span",null,o.label),typeof o.count=="number"&&t("span",{className:"nm-filter-chip-count"},`${o.count}`))),e.hasActiveFilters&&t("button",{type:"button",className:"nm-btn","data-variant":"ghost","data-agent-clear-filters":"true",onClick:e.onClearFilters,style:{padding:"4px 8px",fontSize:"11.5px"}},"Limpar filtros")))}function Qs(a,e){const t=a.react,o=t.createElement,n=Mc(a);return function({models:r,disabledModels:i,modelTests:l,onNotify:u,vipPolicy:s,onToggleVipAgent:c,onFailoverAgent:p,agentUsageBySlug:m,renderModelMark:d,hostUI:v,nowMs:y}){const[f,g]=t.useState(()=>tn(a)),[k,_]=t.useState(""),[h,S]=t.useState("all"),[b,w]=t.useState(!1),[x,N]=t.useState("all"),[M,C]=t.useState(!1),[$,q]=t.useState("spend"),[z,I]=t.useState(null),[K,P]=t.useState({}),[H,L]=t.useState(null),[Z,F]=t.useState(null),[D,Q]=t.useState(!1),V=t.useCallback(()=>{g(tn(a))},[]);t.useEffect(()=>{V();const W=a?.agents;if(typeof W?.subscribe=="function")try{const O=W.subscribe(()=>{V()});return()=>{typeof O=="function"&&O()}}catch{}},[V]),t.useEffect(()=>{let W=!0;return oa(a).then(O=>{if(!W)return;const ne=ba(),me=na({catalogModels:r,groups:e,usageByModel:O.byModel,usageSampleSize:O.sampleSize,liveProbes:l,disabledModels:i,tier:"tier2_balanced",policy:ne}),se=me.bestByTier.tier2_balanced||me.bestByTier.geral;se!=null&&se.model&&se!=null&&se.group&&L({model:se.model,group:se.group})}).catch(()=>{}),()=>{W=!1}},[r,i,l]);const j=t.useMemo(()=>{const W=Fa(a);return W.foundNames.length>0||!v?W:Fa(v)},[v]),ue=t.useMemo(()=>{if(!v||typeof v!="object")return null;const W=(me,se)=>{try{return me[se]}catch{return}},O=W(v,"IconButton"),ne=W(v,"Tooltip");return typeof O!="function"&&typeof ne!="function"?null:{IconButton:typeof O=="function"?O:void 0,Tooltip:typeof ne=="function"?ne:void 0}},[v]),ae=m??{},E=t.useMemo(()=>{const W=new Set(i||[]),O=(r||[]).filter(ne=>ne?.id&&!W.has(ne.id)).map(ne=>({id:String(ne.id),group:String(ne.primaryGroup||Array.isArray(ne.groups)&&ne.groups[0]||"")}));return O.length>0?O:Object.values(e||{}).map(ne=>({id:ne.defaultModel,group:ne.id}))},[r,i]),Y=t.useMemo(()=>f.map(W=>{const O=Ec(W,ae),ne=O.cost30dUsd>0||O.requests30d>0||!!O.lastUsedAt,me=Cr(W.model,W.provider),se=W.model.toLowerCase().startsWith("tier/")||W.provider.toLowerCase()==="nexusmind_router"?"router":me,Ce=Nr(me,W.model,W.provider),Le=O.lastUsedAt?Date.parse(O.lastUsedAt):NaN;return{agent:W,usage:O,hasUsage:ne,brand:me,providerBucket:se,providerLabel:Ce,lastUsedMs:Number.isFinite(Le)?Le:0}}),[f,ae]),J=t.useMemo(()=>{const W=new Map;for(const O of Y){const ne=W.get(O.providerBucket);ne?ne.count+=1:W.set(O.providerBucket,{key:O.providerBucket,brand:O.brand,label:O.providerLabel,count:1,sampleModel:O.agent.model})}return Array.from(W.values()).sort((O,ne)=>ne.count!==O.count?ne.count-O.count:O.label.localeCompare(ne.label,"pt-BR"))},[Y]),R=t.useMemo(()=>{const W=k.trim().toLowerCase();return Y.filter(O=>{const{agent:ne,hasUsage:me,providerBucket:se,providerLabel:Ce}=O;return!(h==="online"&&!ne.running||h==="inactive"&&ne.running||b&&!me||x!=="all"&&se!==x||M&&!_r(ne.model)||W&&!ne.name.toLowerCase().includes(W)&&!ne.model.toLowerCase().includes(W)&&!ne.provider.toLowerCase().includes(W)&&!Ce.toLowerCase().includes(W))}).sort((O,ne)=>$==="name"?O.agent.name.localeCompare(ne.agent.name,"pt-BR"):$==="last_used"?ne.lastUsedMs!==O.lastUsedMs?ne.lastUsedMs-O.lastUsedMs:ne.usage.cost30dUsd!==O.usage.cost30dUsd?ne.usage.cost30dUsd-O.usage.cost30dUsd:O.agent.name.localeCompare(ne.agent.name,"pt-BR"):ne.usage.cost30dUsd!==O.usage.cost30dUsd?ne.usage.cost30dUsd-O.usage.cost30dUsd:ne.usage.requests30d!==O.usage.requests30d?ne.usage.requests30d-O.usage.requests30d:O.agent.running!==ne.agent.running?O.agent.running?-1:1:O.agent.name.localeCompare(ne.agent.name,"pt-BR"))},[Y,k,h,b,x,M,$]),ge=k.trim().length>0||h!=="all"||b||x!=="all"||M,oe=t.useMemo(()=>R.filter(W=>W.hasUsage),[R]),be=t.useMemo(()=>R.filter(W=>!W.hasUsage),[R]),te=!ge&&$==="spend"&&oe.length>0&&be.length>0,re=te?oe:R,pe=te?be:[],Te=D,_e=t.useMemo(()=>f.filter(W=>_r(W.model)).length,[f]),Je=t.useMemo(()=>f.filter(W=>W.running).length,[f]),Qe=Math.max(0,f.length-Je),B=t.useMemo(()=>Y.filter(W=>W.hasUsage).length,[Y]),ve=t.useMemo(()=>Y.reduce((W,O)=>W+O.usage.cost30dUsd,0),[Y]),Ke=[{id:"tier/vip-iris",group:"nexusmind_router",label:"tier/vip-iris"},{id:"tier/diretoria",group:"nexusmind_router",label:"tier/diretoria"},{id:"tier/frontier",group:"nexusmind_router",label:"tier/frontier"},{id:"tier/reasoning",group:"nexusmind_router",label:"tier/reasoning"},{id:"tier/code",group:"nexusmind_router",label:"tier/code"},{id:"tier/fast",group:"nexusmind_router",label:"tier/fast"}],Ge=W=>{const O=String(W||"").toLowerCase();return/\biris\b/.test(O)?"tier/vip-iris":/(\bbento\b(?!\s*arquit)|conselho|board|\bcoo\b|\bceo\b|\bcfo\b|\bcto\b|\bcro\b|\bcpo\b|\bcgo\b|lara)/.test(O)&&!/arquit/.test(O)?"tier/diretoria":/(arquit|teo|vera|hugo|revis|\bqa\b|segur|secur)/.test(O)?"tier/reasoning":/(\bpo\b|or[aá]culo|scout|cron|pesquisa|\bsol\b)/.test(O)?"tier/fast":"tier/code"},ot=(W,O,ne)=>{if(String(W||"").toLowerCase().startsWith("tier/"))return"nexusmind_router";const me=E.find(se=>se.id===W);if(me!=null&&me.group)return me.group;if(O&&W===O&&ne)return ne},Ie=W=>{const O=String(W||"").toLowerCase();if(O.startsWith("tier/"))return"nexusmind_router";const ne=E.find(me=>me.id===W);return ne!=null&&ne.group?ne.group:O.includes("grok")?"nexusmind_grok":O.includes("gemini")||O.includes("thinking")?"nexusmind_antigravity":O.includes("claude")?"nexusmind_anthropic":"nexusmind_openai"},[T,le]=t.useState(!1),he=async()=>{const W=a?.agents;if(typeof W?.save!="function"){u({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}le(!0);let O=0;try{const ne=tn(a);for(const me of ne){const se=Ge(me.name);if(me.provider.toLowerCase()==="nexusmind_router"&&me.model.toLowerCase()===se)continue;const Ce={...me.config&&typeof me.config=="object"?me.config:{},provider:"nexusmind_router",model:se};try{await W.save(me.key,{config:Ce}),O+=1}catch{}}V(),u({type:"success",text:O>0?`${O} agente(s) migrado(s) para nexusmind_router / tier/* com sucesso.`:"Todos os agentes j\xE1 est\xE3o padronizados no Roteador Local (tier/*)."})}finally{le(!1)}},ye=async(W,O,ne)=>{var me,se;const Ce=a?.agents;if(typeof Ce?.save!="function"){u({type:"error",text:"API ctx.agents.save() indispon\xEDvel neste runtime."});return}const Le=ne||Ie(O);I(W.key);try{const dt=tn(a).find(Kt=>Kt.key===W.key)||W,nt={...dt.config&&typeof dt.config=="object"?dt.config:{},provider:Le,model:O};await Ce.save(W.key,{config:nt}),V(),u({type:"success",text:`${W.name} atualizado para ${O} (${Le.replace("nexusmind_","")}).`});try{(se=(me=a?.notifications)==null?void 0:me.notify)==null||se.call(me,{title:"NexusMind Gateway",body:`${W.name} \u2192 ${O}`})}catch{}}catch(dt){u({type:"error",text:`Falha ao atualizar ${W.name}: ${dt?.message||dt}`})}finally{I(null)}},Ue=()=>{var W,O;try{(O=(W=a?.navigation)==null?void 0:W.open)==null||O.call(W,{version:1,kind:"page",pluginId:"digital.cortexx.orgfy",pageId:"orgfy"})}catch{}},xe=(W,O,ne=16)=>{if(ne===16&&typeof d=="function")return d(W,O);const me=Cr(W,O),se=Nr(me,W,O),Ce=String(W||"").toLowerCase().startsWith("tier/")||String(O||"").toLowerCase()==="nexusmind_router";return et(t,{brand:me,model:Ce?se:W,groupId:O,groupLabel:se,size:ne,hostIcons:j,title:se})},Ee=W=>{const{agent:O,usage:ne}=W,me=z===O.key,se=_r(O.model),Ce=K[O.key]??O.model,Le=ot(Ce,O.model,O.provider),dt=!!(Ce&&Ce!==O.model),nt=!!(s&&Zt(O.name,s)),Kt=!!(H&&!nt&&O.model!==H.model),St=xe(O.model,O.provider,16),Wt=Cr(Ce,Le),gt=Nr(Wt,Ce,Le),st=String(Ce||"").toLowerCase().startsWith("tier/")||String(Le||"").toLowerCase()==="nexusmind_router",Lt=et(t,{brand:Wt,model:st?gt:Ce,groupId:Le,groupLabel:gt,size:16,hostIcons:j,title:gt}),G=Vs(ne.cost30dUsd),Pe=Ic(ne.requests30d),De=Lc(ne.lastUsedAt,y);return o("div",{key:O.key,className:"nm-agent-row",role:"listitem","data-agent-row":O.key},o("div",{className:"nm-agent-main"},O.picture?o("img",{src:O.picture,alt:O.name,"data-agent-avatar":"image",style:{width:"30px",height:"30px",objectFit:"contain",display:"block",flexShrink:0,marginTop:"2px"}}):o("span",{"data-agent-avatar":"initials","aria-hidden":"true",style:{width:"30px",height:"30px",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:"12px",fontWeight:600,color:"var(--text-secondary, var(--nm-fg-secondary))",flexShrink:0,marginTop:"2px"}},Tc(O.name)),o("div",{className:"nm-agent-layers"},o("div",{className:"nm-agent-top"},o("span",{className:"nm-agent-name",title:O.name},O.name),nt&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"VIP"),o("span",{className:"nm-agent-status"},o("span",{"data-agent-led":O.running?"online":"inactive",style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:O.running?"var(--nm-ok)":"var(--nm-muted)",flexShrink:0}}),O.running?"Online":"Inativo")),o("div",{className:"nm-agent-bottom"},o("span",{className:"nm-agent-model"},St?o("span",{"data-agent-model-mark":"true",style:{display:"inline-flex",alignItems:"center",flexShrink:0}},St):null,o("span",{className:"nm-agent-model-name","data-agent-model-name":O.key,title:O.model},O.model),se&&o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"10px",padding:"1px 6px",flexShrink:0}},"Gr\xE1tis")),o("span",{className:"nm-agent-metrics"},o("span",{className:"nm-num","data-agent-spend":O.key,title:ne.requests30d>0?`${G} em 30 d (${Pe} req)`:"Gasto nos \xFAltimos 30 dias",style:{fontWeight:ne.cost30dUsd>0?600:400,color:ne.cost30dUsd>0?"var(--text-primary, var(--nm-fg))":"var(--text-tertiary, var(--nm-muted))"}},G),o("span",{className:"nm-num","data-agent-last-used":O.key,title:ne.lastUsedAt?`\xDAltimo uso: ${ne.lastUsedAt}`:"Sem uso recente",style:{color:"var(--text-secondary, var(--nm-muted))"}},De))))),o("div",{className:"nm-agent-picker-wrap"},o("div",{className:"nm-agent-model-picker","data-agent-picker-wrap":O.key,"data-agent-picker-brand":Wt},o("span",{"data-agent-picker-mark":O.key,style:{display:"inline-flex",alignItems:"center",flexShrink:0}},Lt),o("select",{"data-agent-model-select":O.key,"aria-label":`Modelo de ${O.name}`,title:Ce,value:Ce,onChange:$e=>P(Ct=>({...Ct,[O.key]:$e.target.value}))},!Ke.some($e=>$e.id===O.model)&&!E.some($e=>$e.id===O.model)&&o("option",{key:"__current",value:O.model},Sr(O.model)),o("optgroup",{key:"__tiers",label:"Roteador local"},Ke.map($e=>o("option",{key:$e.id,value:$e.id},Sr($e.label)))),o("optgroup",{key:"__models",label:"Modelos diretos"},E.slice(0,80).map($e=>o("option",{key:$e.id,value:$e.id},Sr($e.id)))))),dt&&o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-agent-save":O.key,onClick:()=>ye(O,Ce),disabled:me,style:{padding:"5px 10px",fontSize:"11.5px",flexShrink:0}},me?"Salvando...":"Salvar")),o("div",{className:"nm-agent-actions-wrap"},o("div",{className:"nm-icon-action-bar","data-agent-actions":O.key},lt(t,{kind:"test","aria-label":`Atividade de ${O.name}`,title:`Atividade \u2014 ver hist\xF3rico de ${O.name}`,hostUI:ue,onClick:()=>{F({agentKey:O.key,pubkey:O.pubkey,name:O.name,opening:Date.now()})},dataAttrs:{"data-agent-action":"activity","data-agent-key":O.key}}),c&&s&&lt(t,{kind:"vip","aria-label":nt?`Remover prote\xE7\xE3o VIP de ${O.name}`:`Proteger ${O.name} como VIP`,title:nt?"VIP ativo \u2014 protegido contra troca autom\xE1tica":"Proteger como agente VIP",active:nt,hostUI:ue,onClick:()=>c(O.name),dataAttrs:{"data-agent-action":"vip","data-agent-key":O.key}}),p&&lt(t,{kind:"power","aria-label":`Failover de ${O.name}`,title:`Failover \u2014 trocar modelo de ${O.name} respeitando isolamento VIP`,disabled:me,busy:me,hostUI:ue,onClick:async()=>{I(O.key);try{await p(O.key),V()}finally{I(null)}},dataAttrs:{"data-agent-action":"failover","data-agent-key":O.key}}),Kt&&lt(t,{kind:"qualify","aria-label":`Usar modelo #1 em ${O.name}`,title:`Usar #1 (${H.model})`,disabled:me,busy:me,hostUI:ue,onClick:()=>ye(O,H.model,H.group),dataAttrs:{"data-agent-action":"use-top1","data-agent-key":O.key}}))))},Ve=[{id:"used-30d",label:"Com uso em 30 d",count:B,active:b,onClick:()=>w(W=>!W),dataAttrs:{"data-agent-filter-used30d":"true"}},..._e>0?[{id:"only-free",label:"S\xF3 :free",count:_e,active:M,onClick:()=>C(W=>!W),dataAttrs:{"data-agent-filter-free":"true"}}]:[],...J.map(W=>({id:`prov:${W.key}`,label:W.label,count:W.count,icon:et(t,{brand:W.brand,model:W.key==="router"?W.label:W.sampleModel,groupLabel:W.label,size:14,hostIcons:j,title:W.label}),active:x===W.key,onClick:()=>N(O=>O===W.key?"all":W.key),dataAttrs:{"data-agent-provider-chip":W.key}}))],je=()=>{_(""),S("all"),w(!1),N("all"),C(!1)};return o("div",{"data-agents-tab":"true"},o("style",{"data-nm-agents-icon-actions":"true"},Jo),o("style",{"data-nm-agents-v5":"true"},Ac),o("div",{className:"nm-card nm-agents-summary"},o("div",{className:"nm-agents-summary-stats"},o("span",{className:"nm-num"},"Agentes: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},`${f.length}`)),o("span",{className:"nm-pill","data-tone":"ok"},`${Je} online`),ve>0?o("span",{className:"nm-num"},"Gasto 30 d: ",o("strong",{style:{color:"var(--text-primary, var(--nm-fg))"}},Vs(ve))):f.length>0&&o("span",{"data-agents-empty-usage":"true",style:{color:"var(--text-secondary, var(--nm-muted))"}},"Sem uso nos \xFAltimos 30 dias"),_e>0&&o("span",{className:"nm-pill","data-tone":"warn"},`${_e} usando :free`),H&&o("span",{className:"nm-pill nm-agents-top1-pill","data-tone":"accent",title:`Modelo #1 no ranking: ${H.model}`},`#1 ${H.model}`)),o("div",{className:"nm-agents-summary-actions"},o("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:T,onClick:he,title:"Padroniza todos os agentes no Roteador Local (nexusmind_router / tier/*)",style:{padding:"5px 10px",fontSize:"12px"}},T?"Aplicando tiers...":"Aplicar tiers em todos"),o("button",{type:"button",className:"nm-btn",onClick:V,style:{padding:"5px 10px",fontSize:"12px"}},"Atualizar"),o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Ue,title:"Abrir OrgFy Factory via navega\xE7\xE3o nativa do Buzz",style:{padding:"5px 10px",fontSize:"12px"}},"OrgFy Factory \u2197"))),Oc(t,{search:k,onSearchChange:_,searchPlaceholder:"Buscar agente ou modelo",statusFilter:h,onStatusFilterChange:S,totalCount:f.length,onlineCount:Je,inactiveCount:Qe,sortBy:$,onSortChange:q,chips:Ve,hasActiveFilters:ge,onClearFilters:je}),o("div",{className:"nm-card","data-agents-card":"true"},o("div",{className:"nm-agents-list",role:"list","aria-label":"Lista de agentes"},re.length===0?o("div",{style:{padding:"24px 16px",textAlign:"center",fontSize:"12.5px",color:"var(--nm-muted)"}},f.length===0?"Nenhum agente retornado por ctx.agents.snapshot().":"Nenhum agente corresponde ao filtro atual."):re.map(Ee)),pe.length>0&&o("div",{"data-agents-unused-group":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},o("button",{type:"button","data-agents-unused-toggle":"true","aria-expanded":Te?"true":"false",onClick:()=>Q(W=>!W),style:{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 14px",border:"none",backgroundColor:"transparent",color:"var(--text-secondary, var(--nm-fg-secondary))",fontSize:"12.5px",fontWeight:500,cursor:"pointer",textAlign:"left"}},o("span",{className:"nm-num"},`Sem uso nos \xFAltimos 30 dias (${pe.length})`),o("span",{style:{color:"var(--affordance-accent-prominent, var(--nm-primary-text))",fontWeight:600}},Te?"Ocultar":"Mostrar")),Te&&o("div",{className:"nm-agents-list",role:"list","data-agents-unused-list":"true",style:{borderTop:"1px solid var(--border-primary, var(--nm-border))"}},pe.map(Ee)))),o(n,{target:Z,onClose:()=>F(null)}))}}function Mr(a){const e=a.errorCause||a.reason||"",t=no(e,a.httpStatus),o=a.errorCause?a.errorCause:Bn(a.errorKind,a.reason,t);return a.errorKind!=="unknown"&&a.errorKind!=="ok"?{badge:t?`HTTP ${t} \xB7 ${a.errorKind}`:a.errorKind,detail:o}:t?{badge:`HTTP ${t}`,detail:o}:/manual/i.test(e)?{badge:"manual",detail:o}:{badge:"erro",detail:o}}const Js={enabled:!0,wakeOnFailover:!0,notifyOnFailover:!0,benchIntervalMin:30,pollIntervalSec:12},Xs={ok:0,weekly_limit:60*60*1e3,not_found:120*60*1e3,auth_error:120*60*1e3,malformed_tool:30*60*1e3,stream_cut:10*60*1e3,rate_limit:10*60*1e3,server_error:10*60*1e3,timeout:5*60*1e3,unknown:10*60*1e3},Zs="nexusmind_quarantine_v1",Ys="nexusmind_failover_log_v1",el="nexusmind_autopilot_cfg_v1",Fc="/Users/heltonfraga/.buzz/.scratch/nexusmind-failover-log.json";function an(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,el);if(!t)return{...Js};const o=JSON.parse(t);return{enabled:o?.enabled!==!1,wakeOnFailover:o?.wakeOnFailover!==!1,notifyOnFailover:o?.notifyOnFailover!==!1,benchIntervalMin:Math.max(5,Math.min(240,Number(o?.benchIntervalMin||30))),pollIntervalSec:Math.max(5,Math.min(120,Number(o?.pollIntervalSec||12)))}}catch{return{...Js}}}function Dc(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,el,JSON.stringify(a))}catch{}}function Rt(a=Date.now()){var e,t;try{const o=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,Zs);if(!o)return{};const n=JSON.parse(o);if(!n||typeof n!="object")return{};const r={};for(const[i,l]of Object.entries(n)){const u=Date.parse(l?.expiresAt||"");Number.isFinite(u)&&u>a&&(r[i]=l)}return r}catch{return{}}}function Ar(a){var e,t;try{(t=(e=globalThis?.localStorage)==null?void 0:e.setItem)==null||t.call(e,Zs,JSON.stringify(a))}catch{}}function tl(a,e,t,o,n,r=Date.now()){const i=fa(t,o),l=Xs[i]||Xs.unknown,u=Rt(r),s=u[a],c={model:a,group:e,reason:String(t||i).slice(0,180),errorKind:i,quarantinedAt:new Date(r).toISOString(),expiresAt:new Date(r+l).toISOString(),hitCount:(s?.hitCount||0)+1,lastAgent:n||s?.lastAgent};return u[a]=c,Ar(u),c}function zr(a){if(!a)return Ar({}),{};const e=Rt();return delete e[a],Ar(e),e}function xo(){var a,e;try{const t=(e=(a=globalThis?.localStorage)==null?void 0:a.getItem)==null?void 0:e.call(a,Ys);if(!t)return[];const o=JSON.parse(t);return Array.isArray(o)?o:[]}catch{return[]}}async function al(a,e){var t,o;const n=xo(),r=[e,...n].slice(0,60);try{(o=(t=globalThis?.localStorage)==null?void 0:t.setItem)==null||o.call(t,Ys,JSON.stringify(r))}catch{}const i=a?.host;if(typeof i?.writeFile=="function")try{await i.writeFile(Fc,JSON.stringify({updatedAt:new Date().toISOString(),events:r},null,2))}catch{}return r}function ol(a){var e,t,o,n,r;const i=a.vipPolicy||Xt(),l=a.qualityBench||Pa(),u=a.quarantines||Rt(),s=a.disabledModels||[],c=Zt(a.agentName,i),p=String(a.currentModel||"").trim().toLowerCase(),m=h=>!!u[h],d=h=>{const S=l[h];return!!(S&&!S.online)};if(c){const h=Array.from(new Set([...i.vipFallbackChain||[],...i.vipModels||[]])).filter(x=>{if(!x||ut(x)||x.toLowerCase()===p)return!1;const N=kt(x,a.groups);return!(za(x,N?.id,i,s)==="blocked"||m(x)||d(x))}),S=x=>x.sort((N,M)=>{const C=l[N],$=l[M],q=(C!=null&&C.toolCallOk?50:0)+(C?.qualityScore??0);return($!=null&&$.toolCallOk?50:0)+($?.qualityScore??0)-q}),b=h.filter(x=>!Ft(x));if(b.length>0){S(b);const x=b[0],N=kt(x,a.groups);return{ok:!0,isVip:!0,model:x,group:N?.id||"nexusmind_anthropic",score:((e=l[x])==null?void 0:e.qualityScore)??95,reason:`Failover VIP pago para ${a.agentName}: ${x} (${N?.id||"vip"}).`}}const w=(((t=a.rankingSnapshot)==null?void 0:t.models)||[]).filter(x=>{var N;const M=String(x?.model||"").trim();if(!M||M.toLowerCase()===p||ut(M)||Ft(M)||x.isDisabled||x.online===!1||m(M)||d(M))return!1;const C=x.group||((N=kt(M,a.groups))==null?void 0:N.id);if(za(M,C,i,s)==="blocked")return!1;const $=l[M];return!!(x.evalApproved===!0||x.toolCallOk===!0||$&&$.online&&$.toolCallOk===!0)}).sort((x,N)=>(N.score||0)-(x.score||0));if(w.length>0){const x=w[0];return{ok:!0,isVip:!0,model:x.model,group:x.group||((o=kt(x.model,a.groups))==null?void 0:o.id)||"nexusmind_openai",score:x.score??90,reason:`Failover VIP (pago alternativo) para ${a.agentName}: ${x.model}.`}}if(h.length>0){S(h);const x=h[0],N=kt(x,a.groups);return{ok:!0,isVip:!0,model:x,group:N?.id||"nexusmind_openai",score:((n=l[x])==null?void 0:n.qualityScore)??70,reason:`Failover VIP de conting\xEAncia (0 pagos dispon\xEDveis) para ${a.agentName}: ${x}.`}}return{ok:!1,isVip:!0,model:null,group:null,score:null,reason:`Nenhum modelo VIP pago saud\xE1vel dispon\xEDvel para ${a.agentName} (prote\xE7\xE3o anti-downgrade ativa).`}}const v=[],y=new Set,f=(h,S,b,w)=>{var x;const N=String(h||"").trim();if(!N||y.has(N.toLowerCase())||N.toLowerCase()===p||ut(N))return;y.add(N.toLowerCase());const M=S||((x=kt(N,a.groups))==null?void 0:x.id)||"nexusmind_openai";if(za(N,M,i,s)!=="auto"||m(N)||d(N))return;const C=l[N],$=!!(w===!0||C&&C.online&&C.toolCallOk===!0);if(C&&C.toolCallOk===!1)return;const q=$?40:0,z=C?C.qualityScore*.65+b*.35:b;v.push({model:N,group:M,score:Number((z+q).toFixed(1)),toolCallOk:C?C.toolCallOk:$?!0:null,evalApproved:$})};for(const h of((r=a.rankingSnapshot)==null?void 0:r.models)||[])h.isDisabled||h.online===!1||f(h.model,h.group,h.score,!!(h.evalApproved??h.toolCallOk));const g=v.some(h=>h.evalApproved);if(!g)for(const h of Object.values(a.groups))h!=null&&h.defaultModel&&f(h.defaultModel,h.id,65,!1);const k=g?v.filter(h=>h.evalApproved):v;k.sort((h,S)=>h.evalApproved!==S.evalApproved?h.evalApproved?-1:1:h.toolCallOk===!0!=(S.toolCallOk===!0)?h.toolCallOk===!0?-1:1:S.score-h.score);const _=k[0];return _?{ok:!0,isVip:!1,model:_.model,group:_.group,score:_.score,reason:`Failover Eval-First para ${a.agentName}: ${_.model} (${_.group}, score ${_.score}${_.evalApproved?" \xB7 Eval \u2713":""}).`}:{ok:!1,isVip:!1,model:null,group:null,score:null,reason:`Nenhum modelo 'auto' aprovado no Eval e fora de quarentena dispon\xEDvel para ${a.agentName}.`}}async function qc(a,e,t,o,n){if(!o.ok||!o.model)return o;const r=a?.decisions;if(typeof r?.decide!="function")return o;const i=(n?.models||[]).filter(l=>!l.isDisabled&&l.online!==!1&&(l.evalApproved===!0||l.toolCallOk===!0)).filter(l=>t?l.accessMode!=="blocked":l.accessMode==="auto"||!l.autoAssignBlocked).slice(0,3);if(i.length<2)return o;try{const l=await r.decide({question:`Entre estes modelos j\xE1 aprovados no Eval, qual escolher para o failover do agente ${e} (${t?"VIP/Estrat\xE9gico":"Execu\xE7\xE3o"})?`,options:i.map(c=>`${c.model} (${c.group}, evalScore=${c.score}, lat=${c.pingLatencyMs??"?"}ms)`)}),u=String(l?.choice||l?.decision||l?.option||"").toLowerCase(),s=i.find(c=>u.includes(String(c.model||"").toLowerCase()));if(s&&s.model!==o.model)return{...o,model:s.model,group:s.group,score:s.score,reason:`${o.reason} [Decision API \u2192 ${s.model}]`}}catch{}return o}async function ko(a,e,t){var o,n,r,i,l;const u=a?.agents,s=((o=u?.snapshot)==null?void 0:o.call(u))||{},c=[...s.running||[],...s.agents||[]],p=String(t.agentKeyOrName||"").trim().toLowerCase(),m=c.find(C=>String(C?.key||"").toLowerCase()===p||String(C?.name||"").toLowerCase()===p||String(C?.name||"").toLowerCase().includes(p)),d=m?.name||t.agentKeyOrName,v=m?.key||t.agentKeyOrName,y=((n=m?.config)==null?void 0:n.model)||null,f=((r=m?.config)==null?void 0:r.provider)||((i=kt(y||"",e))==null?void 0:i.id)||"nexusmind_openai",g=t.vipPolicy||Xt(),k=Zt(d,g),_=no(t.errorText,t.httpStatus),h=t.errorText?fa(t.errorText,_):"unknown",S=Bn(h,t.errorText||"Failover acionado manualmente",_);if(String(f).toLowerCase()==="nexusmind_router"||String(y||"").toLowerCase().startsWith("tier/")){const C={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:v,agentName:d,isVip:k,fromModel:y,toModel:y,toGroup:"nexusmind_router",reason:t.errorText||"Roteador local ativo",httpStatus:_,errorKind:h,errorCause:S,trigger:t.trigger,applied:!1,wokeAgent:!1,note:`${d} j\xE1 est\xE1 protegido pelo Roteador Local (nexusmind_router/${y}); failover tratado in-flight.`};return await al(a,C),C}y&&t.errorText&&tl(y,f,t.errorText,t.httpStatus,d);let b=ol({agentName:d,currentModel:y,rankingSnapshot:t.rankingSnapshot,vipPolicy:g,qualityBench:t.qualityBench,disabledModels:t.disabledModels,groups:e});b=await qc(a,d,k,b,t.rankingSnapshot);let w=!1,x=!1,N=b.reason;if(b.ok&&b.model&&m&&typeof u?.save=="function")try{const C={...m.config&&typeof m.config=="object"?m.config:{},model:b.model,provider:b.group||"nexusmind_openai"};if(await u.save(m.key,{config:C}),w=!0,t.wakeAfter&&typeof u?.wake=="function")try{await u.wake(m.key),x=!0}catch{}if(t.notify&&typeof((l=a?.notifications)==null?void 0:l.send)=="function")try{a.notifications.send({title:k?`Failover VIP \xB7 ${d}`:`Failover Autom\xE1tico \xB7 ${d}`,body:`${y||"anterior"} \u2192 ${b.model} (${h})`})}catch{}}catch(C){N=`Falha ao salvar agente: ${C?.message||C}`}else m||(N=`Agente '${t.agentKeyOrName}' n\xE3o encontrado no Buzz.`);const M={id:`fo_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,timestamp:new Date().toISOString(),agentKey:v,agentName:d,isVip:k,fromModel:y,toModel:b.model,toGroup:b.group,reason:t.errorText||"Failover acionado manualmente",httpStatus:_,errorKind:h,errorCause:S,trigger:t.trigger,applied:w,wokeAgent:x,note:N};await al(a,M);try{const C=globalThis;typeof C?.dispatchEvent=="function"&&typeof C?.CustomEvent=="function"&&C.dispatchEvent(new C.CustomEvent("nexusmind.failover.completed",{detail:M}))}catch{}return M}function nl(a){var e,t,o,n,r;const i=[],l=(t=(e=a?.relay)==null?void 0:e.snapshot)==null?void 0:t.call(e),u=(o=l?.session)==null?void 0:o.agentActivity;if(!u||typeof u!="object")return i;const s=((r=(n=a?.agents)==null?void 0:n.snapshot)==null?void 0:r.call(n))||{},c=[...s.running||[],...s.agents||[]],p=new Map;for(const d of c)d!=null&&d.pubkey&&p.set(String(d.pubkey).toLowerCase(),d),d!=null&&d.key&&p.set(String(d.key).toLowerCase(),d);const m=u instanceof Map?Array.from(u.entries()):Object.entries(u);for(const[d,v]of m){const y=Array.isArray(v)?v:v&&typeof v=="object"?[v]:[];for(const f of y){const g=String(f?.error||f?.statusText||f?.message||"");if(!(f?.status==="error"||/ran into this error|weekly limit|malformed_function_call|stream ended|resource not found \(404\)|http 429|50[234]/i.test(g))||!g)continue;const k=fa(g);if(k==="ok"||k==="unknown")continue;const _=String(f?.agentPubkey||f?.pubkey||d||"").toLowerCase(),h=p.get(_),S=h?.key||d,b=h?.name||f?.agentName||d,w=String(f?.turnId||f?.id||f?.updatedAt||""),x=`${S}:${k}:${w||g.slice(0,48)}`;i.push({agentKey:S,agentName:b,errorText:g.slice(0,220),errorKind:k,signature:x})}}return i}function rl(a={}){const e=String(a.monitorHealth||"").trim().toLowerCase(),t=a.routerHealth,o=a.profileStatus,n=a.dashboardStatus,r=Number(a.modelsCount||0);return e==="critical"||e==="down"||e==="outage"?{state:"down",label:"Fora do ar",tone:"danger",title:"Monitor de canais em estado cr\xEDtico"}:t&&t.ok===!1&&o!=="live"&&n!=="live"?{state:"down",label:"Fora do ar",tone:"danger",title:"Roteador local indispon\xEDvel"}:o==="error"&&n==="error"||a.hasError&&o!=="live"&&n!=="live"&&r===0?{state:"down",label:"Fora do ar",tone:"danger",title:"Gateway sem resposta"}:e==="warning"||e==="degraded"||t&&typeof t.openCircuits=="number"&&t.openCircuits>0||o==="stale"||n==="stale"||o==="error"||n==="error"||a.hasError?{state:"degraded",label:"Inst\xE1vel",tone:"warn",title:"Alguns canais ou dados est\xE3o degradados"}:e==="healthy"||e==="ok"||t?.ok===!0||o==="live"||n==="live"||r>0?{state:"ok",label:"Gateway no ar",tone:"ok",title:"Gateway operacional"}:{state:"checking",label:"Verificando",tone:"neutral",title:"Consultando estado do gateway"}}function il(a,e){const t=a.createElement;return t("span",{className:"nm-health-pill","data-health":e.state,"data-tone":e.tone,title:e.title||e.label},t("i",{className:"nm-led","data-tone":e.tone,"aria-hidden":"true"}),t("span",null,e.label))}function sl(a,e={}){const t=a.createElement,o=e.size??16;return t("svg",{className:e.className?`nm-brand-svg ${e.className}`:"nm-brand-svg",viewBox:"0 0 24 24",width:o,height:o,fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true","data-nm-brand-logo":"true"},t("path",{d:"M5 18V6l14 12V6"}),t("circle",{cx:5,cy:6,r:1.6,fill:"currentColor",stroke:"none"}),t("circle",{cx:19,cy:18,r:1.6,fill:"currentColor",stroke:"none"}))}function ll(a,e){var t,o;const n=a.createElement,r=(t=e.hostUI)==null?void 0:t.PanelHeader,i=(o=e.hostUI)==null?void 0:o.Tabs,l=e.tabVariant??"segmented",u=typeof r=="function"&&e.headerStyle!=="v3",s=typeof i=="function"&&e.tabsStyle!=="v3",c=e.tabs.map(y=>({value:y.id,label:y.count!==void 0&&y.count!==null&&y.count!==""?`${y.label} (${y.count})`:y.label,disabled:y.disabled})),p=s?n(i,{value:e.activeTab,items:c,label:e.navLabel??e.title,onValueChange:e.onTabChange,variant:l}):n("nav",{className:"nm-tabs",role:"tablist","aria-label":e.navLabel??e.title,"data-variant":l},e.tabs.map(y=>{const f=e.activeTab===y.id,g=y.count!==void 0&&y.count!==null&&y.count!=="";return n("button",{key:y.id,type:"button",role:"tab","aria-selected":f?"true":"false",className:"nm-tab","data-active":f?"true":"false",disabled:!!y.disabled,onClick:()=>e.onTabChange(y.id)},y.label,g?n("span",{className:"nm-tab-count nm-num"},String(y.count)):null)})),m=n("span",{className:"nm-brand","data-nm-brand":"true"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("span",{className:"nm-shell-title"},e.title),e.statusBadge??null),d=u?n(r,{title:m,actions:e.actions,variant:e.headerVariant??"default"}):n("header",{className:"nm-shell-header nm-top","data-shell-mode":e.headerStyle==="v3"?"v3":"fallback","data-nm-header":"true"},n("div",{className:"nm-brand","data-nm-brand":"true"},e.icon?n("span",{className:"nm-brand-mark","aria-hidden":"true"},e.icon):null,n("h1",{className:"nm-shell-title"},e.title),e.statusBadge??null),e.actions?n("div",{className:"nm-shell-actions"},e.actions):null),v=s?n("div",{className:"nm-shell-nav-wrap"},p):p;return n("div",{className:"nm-shell","data-host-ui-header":u?"true":"false","data-host-ui-tabs":s?"true":"false"},d,v,e.banner??null,n("div",{className:"nm-shell-body"},e.children))}const Uc="https://nexusmind.digital",on=`${Uc}/redeem`,dl="overview";function $r(a){const e=Number.isFinite(a)?a:0;return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(e).replace(/\u00a0/g," ")}function ul(a={}){const e=Number(a.activeModelsCount||0),t=Number(a.agentsCount||0);return[{id:"overview",label:"Vis\xE3o geral"},{id:"usage",label:"Uso"},{id:"models",label:"Modelos",count:e>0?e:void 0},{id:"routing",label:"Roteamento"},{id:"quality",label:"Qualidade"},{id:"agents",label:"Agentes",count:t>0?t:void 0},...a.devShowcaseEnabled?[{id:"showcase",label:"Vitrine (dev)"}]:[]]}function cl(a,e){const t=a.createElement;return t("div",{className:"nm-status-border","data-status":e.status,"data-pulse":e.pulse?"true":"false",role:e.ariaLabel?"region":void 0,"aria-label":e.ariaLabel,style:e.padding?{padding:e.padding}:void 0},e.children)}function qa(a,e){const t=a.createElement,o=e.kind??"custom",n=e.tone??"neutral";return t("span",{className:"nm-metric-chip","data-kind":o,"data-tone":n,title:e.title??`${e.label}: ${e.value}`},t("span",{className:"nm-metric-chip-label"},e.label),t("span",{className:"nm-metric-chip-val"},e.value))}function pl(a="accent"){switch(a){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--nm-primary)"}}function ml(a,e){const t=a.createElement,o=Math.max(40,e.width??112),n=Math.max(16,e.height??28),r=2,i=(e.values||[]).filter(g=>typeof g=="number"&&Number.isFinite(g)),l=pl(e.tone);if(i.length===0)return t("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Sem dados"},t("line",{x1:r,y1:n/2,x2:o-r,y2:n/2,stroke:"var(--nm-border-strong)",strokeWidth:1.25,strokeDasharray:"3 3"}));const u=Math.min(...i),s=Math.max(...i)-u||1,c=o-r*2,p=n-r*2,m=i.map((g,k)=>{const _=i.length===1?o/2:r+k/(i.length-1)*c,h=r+(1-(g-u)/s)*p;return[Number(_.toFixed(2)),Number(h.toFixed(2))]}),d=m.map(([g,k],_)=>`${_===0?"M":"L"}${g} ${k}`).join(" "),v=m[m.length-1],y=m[0],f=m.length>1?`${d} L${v[0]} ${n-r} L${y[0]} ${n-r} Z`:"";return t("svg",{className:"nm-sparkline",viewBox:`0 0 ${o} ${n}`,width:o,height:n,role:"img","aria-label":e.ariaLabel??"Tend\xEAncia"},f&&t("path",{d:f,fill:l,fillOpacity:.14}),m.length>1&&t("path",{d,fill:"none",stroke:l,strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round"}),t("circle",{cx:v[0],cy:v[1],r:2.3,fill:l}))}let Rc=0;function gl(a,e){const t=a.createElement,o=Math.max(120,e.width??360),n=Math.max(64,e.height??110),r=6,i=8,l=(e.points||[]).filter(b=>b&&typeof b.value=="number"&&Number.isFinite(b.value)),u=pl(e.tone),s=e.formatValue??(b=>String(b));if(l.length===0)return t("div",{className:"nm-area-chart","data-empty":"true"},t("div",{className:"nm-kpi-sub"},"Sem pontos para exibir."));const c=l.map(b=>b.value),p=Math.min(...c),m=Math.max(...c),d=m-p||1,v=o-r*2,y=n-i*2,f=l.map((b,w)=>{const x=l.length===1?o/2:r+w/(l.length-1)*v,N=i+(1-(b.value-p)/d)*y;return[Number(x.toFixed(2)),Number(N.toFixed(2)),b]}),g=f.map(([b,w],x)=>`${x===0?"M":"L"}${b} ${w}`).join(" "),k=f[0],_=f[f.length-1],h=f.length>1?`${g} L${_[0]} ${n-i} L${k[0]} ${n-i} Z`:"",S=`nm-area-grad-${++Rc}`;return t("div",{className:"nm-area-chart"},t("svg",{className:"nm-area-chart-svg",viewBox:`0 0 ${o} ${n}`,role:"img","aria-label":e.ariaLabel??"Gr\xE1fico de \xE1rea"},t("defs",null,t("linearGradient",{id:S,x1:"0",y1:"0",x2:"0",y2:"1"},t("stop",{offset:"0%",style:{stopColor:u,stopOpacity:.24}}),t("stop",{offset:"100%",style:{stopColor:u,stopOpacity:0}}))),[0,.5,1].map((b,w)=>t("line",{key:w,x1:r,y1:Number((i+b*y).toFixed(2)),x2:o-r,y2:Number((i+b*y).toFixed(2)),stroke:"var(--nm-border)",style:{strokeWidth:1}})),h&&t("path",{d:h,fill:`url(#${S})`}),f.length>1&&t("path",{d:g,fill:"none",stroke:u,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),f.map(([b,w,x],N)=>t("circle",{key:`${x.label}-${N}`,cx:b,cy:w,r:N===f.length-1?3.5:2,fill:N===f.length-1?"var(--nm-card-bg, var(--bg-panel, Canvas))":u,stroke:N===f.length-1?u:void 0,style:N===f.length-1?{strokeWidth:2}:void 0}))),t("div",{className:"nm-area-chart-axis"},t("span",null,l[0].label),t("span",null,`m\xEDn ${s(p)} \xB7 m\xE1x ${s(m)}`),t("span",null,l[l.length-1].label)))}function nn(a,e){const t=a.createElement,o=e.items||[];if(o.length===0)return t("div",{className:"nm-bar-list","data-empty":"true"},t("div",{className:"nm-kpi-sub"},"Sem itens para listar."));const n=Math.max(e.maxValue??0,...o.map(r=>Number.isFinite(r.value)?r.value:0),1);return t("div",{className:"nm-bar-list",role:"list","aria-label":e.ariaLabel??"Lista de barras"},o.map((r,i)=>{const l=Math.max(0,Math.min(100,Math.max(0,r.value)/n*100));return t("div",{key:r.id??`${r.label}-${i}`,className:"nm-bar-list-item",role:"listitem"},t("div",{className:"nm-bar-list-head"},t("span",{className:"nm-bar-list-label",style:r.leading?{display:"inline-flex",alignItems:"center",gap:"6px",minWidth:0}:void 0},r.leading||null,t("span",{style:{overflow:"hidden",textOverflow:"ellipsis"}},r.label)),t("span",{className:"nm-bar-list-val",style:r.secondaryLabel?{display:"inline-flex",alignItems:"baseline",gap:"8px",flexWrap:"wrap",justifyContent:"flex-end"}:void 0},t("span",null,r.valueLabel??String(r.value)),r.secondaryLabel?t("span",{className:"nm-bar-list-secondary","data-bar-secondary":"true",style:{fontSize:"11px",fontWeight:400,color:"var(--nm-muted)"}},r.secondaryLabel):null)),ka(a,{pct:l,tone:r.tone??"accent",minVisiblePct:r.value>0?2:0}))}))}let Pr=0;function Ua(a){Pr+=1;const e=String(a||"").replace(/[^a-zA-Z0-9_-]/g,"");return e?`nm-trend-grad-${e}-${Pr}`:`nm-trend-grad-${Pr}`}function Bc(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":a==="danger"?"var(--nm-danger)":a==="info"?"var(--nm-info)":"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}function Tr(a){const e=a.createElement;return function(t){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=typeof a.useMemo=="function"?a.useMemo(()=>Ua(r),[]):Ua(r),[l,u]=a.useState(null),s=(t.points||[]).filter(ae=>ae&&typeof ae.value=="number"&&Number.isFinite(ae.value));if(s.length===0)return e("div",{className:"ov-chart-empty",...t.wrapperAttr||{}},t.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const c=Math.max(160,t.width??680),p=Math.max(80,t.height??160),m=6,d=6,v=18,y=18,f=c-m-d,g=p-v-y,k=t.accentColor||Bc(t.tone),_=t.panelBgColor||"var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",h=t.gridColor||"var(--ov-border, var(--nm-border, var(--border-primary)))",S=t.mutedColor||"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",b=t.borderStrongColor||"var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",w=t.surfaceInsetColor||"var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",x=s.map(ae=>ae.value),N=typeof t.avgValue=="number"&&Number.isFinite(t.avgValue)&&t.avgValue>0?t.avgValue:null,M=Math.max(...x,N??0,.01),C=s.map((ae,E)=>{const Y=s.length===1?m+f/2:m+E/(s.length-1)*f,J=v+g-ae.value/M*g;return{x:Y,y:J,pt:ae}}),$=C[C.length-1],q=!!($!=null&&$.pt.isPartialToday&&C.length>=2),z=q?C.slice(0,-1):C,I=q?C[C.length-2]:null,K=q?$:null,P=z.map((ae,E)=>`${E===0?"M":"L"}${ae.x.toFixed(1)},${ae.y.toFixed(1)}`).join(" "),H=z.length>0?z:C,L=(v+g).toFixed(1),Z=H.length>=2?`${H.map((ae,E)=>`${E===0?"M":"L"}${ae.x.toFixed(1)},${ae.y.toFixed(1)}`).join(" ")} L${H[H.length-1].x.toFixed(1)},${L} L${H[0].x.toFixed(1)},${L} Z`:"",F=N!==null?v+g-N/M*g:null,D=l!==null&&C[l]?C[l]:null,Q=((o=s[0])==null?void 0:o.label)||"",V=s.length>=3&&((n=s[Math.floor(s.length/2)])==null?void 0:n.label)||"",j=$!=null&&$.pt.isPartialToday?"hoje, parcial":$?.pt.label||"",ue=s.length>1?f/(s.length-1):f;return e("div",{className:"ov-chart-wrap",style:{position:"relative",width:"100%",minWidth:0},onMouseLeave:()=>u(null),...t.wrapperAttr||{}},D&&e("div",{className:"ov-chart-tooltip","data-chart-tooltip":"true",style:{position:"absolute",top:"6px",right:"8px",background:w,border:`1px solid ${b}`,borderRadius:"10px",padding:"6px 10px",fontSize:"12px",pointerEvents:"none",zIndex:2,fontVariantNumeric:"tabular-nums"}},e("div",{style:{fontWeight:600}},D.pt.tooltipTitle||(D.pt.isPartialToday?`${D.pt.label} (hoje, parcial)`:D.pt.label)),D.pt.tooltipValue&&e("div",null,D.pt.tooltipValue),D.pt.tooltipSub&&e("div",{style:{color:S,fontSize:"11px"}},D.pt.tooltipSub)),e("svg",{className:"ov-chart-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${c} ${p}`,role:"img","aria-label":t.ariaLabel||"Gr\xE1fico de tend\xEAncia"},e("defs",null,e("linearGradient",{id:i,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:k,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:k,stopOpacity:0}}))),e("line",{x1:m,y1:v+g,x2:c-d,y2:v+g,stroke:h,style:{strokeWidth:1}}),Z&&e("path",{d:Z,fill:`url(#${i})`}),F!==null&&e("g",{"data-avg-line":"true"},e("line",{x1:m,y1:F.toFixed(1),x2:c-d,y2:F.toFixed(1),stroke:S,style:{strokeWidth:1,strokeDasharray:"4 4",opacity:.75}}),t.avgLabel&&e("text",{x:(c-d-6).toFixed(1),y:Math.max(12,F-5).toFixed(1),textAnchor:"end",style:{textAnchor:"end",fontSize:"10.5px",fill:S}},t.avgLabel)),P&&e("path",{d:P,fill:"none",stroke:k,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),I&&K&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:I.x.toFixed(1),y1:I.y.toFixed(1),x2:K.x.toFixed(1),y2:K.y.toFixed(1),stroke:k,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:K.x.toFixed(1),cy:K.y.toFixed(1),r:"4",fill:_,stroke:k,style:{strokeWidth:2}})),!q&&$&&e("circle",{cx:$.x.toFixed(1),cy:$.y.toFixed(1),r:"4",fill:_,stroke:k,style:{strokeWidth:2}}),D&&e("g",null,e("line",{x1:D.x.toFixed(1),y1:v,x2:D.x.toFixed(1),y2:v+g,stroke:b,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:D.x.toFixed(1),cy:D.y.toFixed(1),r:"4.5",fill:k,stroke:_,style:{strokeWidth:2}})),C.map((ae,E)=>e("rect",{key:ae.pt.id||`${ae.pt.label}-${E}`,x:Math.max(0,ae.x-ue/2).toFixed(1),y:0,width:Math.max(10,ue).toFixed(1),height:p,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>u(E),onFocus:()=>u(E),tabIndex:0,"aria-label":ae.pt.tooltipValue?`${ae.pt.tooltipTitle||ae.pt.label}: ${ae.pt.tooltipValue}`:ae.pt.label}))),e("div",{className:"ov-chart-axis",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:S,marginTop:"4px",fontVariantNumeric:"tabular-nums"}},e("span",null,Q),V?e("span",null,V):null,e("span",{style:$!=null&&$.pt.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},j)))}}function fl(a){if(a.accentColor)return a.accentColor;switch(a.tone){case"ok":return"var(--nm-ok)";case"warn":return"var(--nm-warn)";case"danger":return"var(--nm-danger)";case"info":return"var(--nm-info)";default:return"var(--ov-accent, var(--affordance-accent-prominent, var(--nm-primary, AccentColor)))"}}function jc(a){return a==="ok"?"var(--nm-ok)":a==="warn"?"var(--nm-warn)":"var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))"}function vl(a){const e=a.createElement;return function(t){var o,n;const r=typeof a.useId=="function"?a.useId():"",i=(t.series||[]).filter(Boolean),l=(t.points||[]).filter(Boolean),u=typeof a.useMemo=="function"?a.useMemo(()=>{const P={};for(const H of i)P[H.id]=Ua(`${r}-${H.id}`);return P},[i.map(P=>P.id).join("|")]):(()=>{const P={};for(const H of i)P[H.id]=Ua(`${r}-${H.id}`);return P})(),[s,c]=a.useState(null),p=t.activeIndex!==void 0?t.activeIndex:s,m=P=>{t.onActiveIndexChange&&t.onActiveIndexChange(P),t.activeIndex===void 0&&c(P)};if(i.length===0||l.length===0)return e("div",{className:"ov-chart-empty","data-trend-multiples":"true","data-series-count":String(i.length),...t.wrapperAttr||{}},t.emptyLabel||"Sem s\xE9rie temporal dispon\xEDvel para o per\xEDodo.");const d=Math.max(160,t.width??680),v=Math.max(56,t.rowHeight??74),y=6,f=6,g=10,k=10,_=d-y-f,h=v-g-k,S="var(--ov-bg-panel, var(--nm-card-bg, var(--bg-panel, Canvas)))",b="var(--ov-border, var(--nm-border, var(--border-primary)))",w="var(--ov-fg-ter, var(--nm-muted, var(--text-tertiary)))",x="var(--ov-fg, var(--nm-fg, var(--text-primary)))",N="var(--ov-border-strong, var(--nm-border-strong, var(--border-prominent)))",M="var(--ov-surface-inset, var(--nm-surface-inset, var(--surface-inset, Canvas)))",C=p!==null&&p>=0&&p<l.length?l[p]:null,$=((o=l[0])==null?void 0:o.label)||"",q=l.length>=3&&((n=l[Math.floor(l.length/2)])==null?void 0:n.label)||"",z=l[l.length-1],I=z!=null&&z.isPartialToday?"hoje, parcial":z?.label||"",K=l.length>1?_/(l.length-1):_;return e("div",{className:"nm-trend-multiples","data-trend-multiples":"true","data-series-count":String(i.length),"data-active-index":p!==null?String(p):"",role:"group","aria-label":t.ariaLabel||"Tend\xEAncia em pequenos m\xFAltiplos sincronizados",style:{display:"flex",flexDirection:"column",gap:"10px",width:"100%",minWidth:0},onMouseLeave:()=>m(null),...t.wrapperAttr||{}},C&&e("div",{className:"nm-trend-sync-readout","data-sync-readout":"true",style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"8px 12px",borderRadius:"10px",background:M,border:`1px solid ${N}`,fontSize:"12px",fontVariantNumeric:"tabular-nums"}},e("span",{style:{fontWeight:600,color:x}},C.tooltipTitle||(C.isPartialToday?`${C.label} (hoje, parcial)`:C.label)),e("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"14px"}},i.map(P=>{var H,L;const Z=Number(((H=C.values)==null?void 0:H[P.id])??0),F=((L=C.formattedValues)==null?void 0:L[P.id])??P.formatValue(Number.isFinite(Z)?Z:0),D=fl(P);return e("span",{key:P.id,"data-sync-metric":P.id,style:{display:"inline-flex",alignItems:"center",gap:"6px",color:x}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:D,display:"inline-block",flexShrink:0}}),e("span",{style:{color:w}},P.label),e("strong",{style:{fontWeight:600}},F))}))),i.map((P,H)=>{const L=fl(P),Z=u[P.id]||Ua(P.id),F=l.map(be=>{var te;const re=Number(((te=be.values)==null?void 0:te[P.id])??0);return Number.isFinite(re)?Math.max(0,re):0}),D=Math.max(...F,.01),Q=l.map((be,te)=>{const re=l.length===1?y+_/2:y+te/(l.length-1)*_,pe=g+h-F[te]/D*h;return{x:re,y:pe,value:F[te],pt:be}}),V=Q[Q.length-1],j=!!(V!=null&&V.pt.isPartialToday&&Q.length>=2),ue=j?Q.slice(0,-1):Q,ae=j?Q[Q.length-2]:null,E=j?V:null,Y=ue.map((be,te)=>`${te===0?"M":"L"}${be.x.toFixed(1)},${be.y.toFixed(1)}`).join(" "),J=ue.length>0?ue:Q,R=(g+h).toFixed(1),ge=J.length>=2?`${J.map((be,te)=>`${te===0?"M":"L"}${be.x.toFixed(1)},${be.y.toFixed(1)}`).join(" ")} L${J[J.length-1].x.toFixed(1)},${R} L${J[0].x.toFixed(1)},${R} Z`:"",oe=p!==null&&Q[p]?Q[p]:null;return e("div",{key:P.id,className:"nm-trend-multiple-row","data-multiple-series":P.id,style:{display:"flex",flexDirection:"column",gap:"4px",paddingTop:H>0?"8px":"0px",borderTop:H>0?`1px solid ${b}`:"none",minWidth:0}},e("div",{className:"nm-trend-multiple-head",style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontVariantNumeric:"tabular-nums"}},e("div",{style:{display:"inline-flex",alignItems:"center",gap:"7px"}},e("span",{"aria-hidden":"true",style:{width:"8px",height:"8px",borderRadius:"999px",background:L,display:"inline-block"}}),e("span",{style:{fontSize:"12.5px",fontWeight:600,color:x}},P.label)),e("div",{style:{display:"inline-flex",alignItems:"baseline",gap:"10px"}},e("span",{"data-multiple-total":P.id,style:{fontSize:"14px",fontWeight:600,color:x}},P.totalLabel),P.deltaLabel&&e("span",{"data-multiple-delta":P.id,style:{fontSize:"11.5px",fontWeight:500,color:jc(P.deltaTone)}},P.deltaLabel))),e("svg",{className:"nm-trend-multiple-svg",style:{width:"100%",height:"auto",display:"block",overflow:"visible"},viewBox:`0 0 ${d} ${v}`,role:"img","aria-label":`${P.label}: ${P.totalLabel}`},e("defs",null,e("linearGradient",{id:Z,x1:"0",y1:"0",x2:"0",y2:"1"},e("stop",{offset:"0%",stopOpacity:.22,style:{stopColor:L,stopOpacity:.22}}),e("stop",{offset:"100%",stopOpacity:0,style:{stopColor:L,stopOpacity:0}}))),e("line",{x1:y,y1:g+h,x2:d-f,y2:g+h,stroke:b,style:{strokeWidth:1}}),ge&&e("path",{d:ge,fill:`url(#${Z})`}),Y&&e("path",{d:Y,fill:"none",stroke:L,style:{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}),ae&&E&&e("g",{"data-partial-today-segment":"true"},e("line",{x1:ae.x.toFixed(1),y1:ae.y.toFixed(1),x2:E.x.toFixed(1),y2:E.y.toFixed(1),stroke:L,style:{strokeWidth:2,strokeDasharray:"4 4",strokeLinecap:"round"}}),e("circle",{cx:E.x.toFixed(1),cy:E.y.toFixed(1),r:"3.5",fill:S,stroke:L,style:{strokeWidth:2}})),!j&&V&&e("circle",{cx:V.x.toFixed(1),cy:V.y.toFixed(1),r:"3.5",fill:S,stroke:L,style:{strokeWidth:2}}),oe&&e("g",{"data-sync-cursor":"true"},e("line",{x1:oe.x.toFixed(1),y1:g,x2:oe.x.toFixed(1),y2:g+h,stroke:N,style:{strokeWidth:1,strokeDasharray:"2 2"}}),e("circle",{cx:oe.x.toFixed(1),cy:oe.y.toFixed(1),r:"4",fill:L,stroke:S,style:{strokeWidth:2}})),Q.map((be,te)=>{var re;return e("rect",{key:`${P.id}-${be.pt.id}-${te}`,"data-multiple-hit-index":String(te),x:Math.max(0,be.x-K/2).toFixed(1),y:0,width:Math.max(10,K).toFixed(1),height:v,fill:"transparent",style:{cursor:"crosshair"},onMouseEnter:()=>m(te),onFocus:()=>m(te),tabIndex:H===0?0:-1,"aria-label":`${P.label} em ${be.pt.tooltipTitle||be.pt.label}: ${((re=be.pt.formattedValues)==null?void 0:re[P.id])??P.formatValue(be.value)}`})})))}),e("div",{className:"ov-chart-axis","data-shared-time-axis":"true",style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"11px",color:w,marginTop:"2px",fontVariantNumeric:"tabular-nums"}},e("span",null,$),q?e("span",null,q):null,e("span",{style:z!=null&&z.isPartialToday?{color:"var(--ov-fg-sec, var(--nm-fg, inherit))",fontWeight:500}:void 0},I)))}}function rn(a,e){const t=a.createElement,o=e.status?"ui-card nm-kpi-tile nm-status-border":"ui-card nm-kpi-tile";return t("div",{className:o,"data-status":e.status},t("div",{className:"nm-kpi-head"},t("span",{className:"nm-kpi-label"},e.label),e.delta&&t("span",{className:"nm-kpi-delta","data-tone":e.deltaTone??"neutral"},e.delta)),t("div",{className:"nm-kpi-val-row"},t("div",{className:"nm-kpi-val"},e.value),e.sparkline?ml(a,e.sparkline):null),e.subtitle?t("div",{className:"nm-kpi-sub"},e.subtitle):null,e.dataAge?xr(a,{...e.dataAge,hostUI:e.hostUI}):null)}function Nt(a,e){var t;const o=a.createElement,n=(t=e.hostUI)==null?void 0:t.EmptyState;if(typeof n=="function")return o(n,{icon:e.icon,title:e.title,description:e.description,action:e.action,level:e.level??3});const r=e.level===4?"h4":"h3";return o("div",{className:"nm-empty-state",role:"status"},e.icon?o("div",{className:"nm-empty-icon","aria-hidden":"true"},e.icon):null,o(r,{className:"nm-empty-title"},e.title),e.description?o("p",{className:"nm-empty-desc"},e.description):null,e.action?o("div",null,e.action):null)}function ra(a,e={}){const t=a.createElement,o=Math.max(1,Math.floor(e.count??1)),n=e.width??"100%",r=e.height??14,i=e.radius??8,l=u=>t("span",{key:u,className:"nm-skeleton","aria-hidden":"true",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}});return o===1?t("span",{className:"nm-skeleton",role:"status","aria-label":e.ariaLabel??"Carregando",style:{width:typeof n=="number"?`${n}px`:n,height:typeof r=="number"?`${r}px`:r,borderRadius:typeof i=="number"?`${i}px`:i}}):t("div",{role:"status","aria-label":e.ariaLabel??"Carregando",style:{display:"flex",flexDirection:"column",gap:`${e.gap??8}px`,width:"100%"}},Array.from({length:o},(u,s)=>l(s)))}const Kc="nexusmind_dev_showcase";function hl(a){var e,t,o,n;const r=a??(typeof window<"u"?window:null);if(!r)return!1;try{const i=String(((e=r.location)==null?void 0:e.search)||""),l=String(((t=r.location)==null?void 0:t.hash)||"");if(/(?:^|[?&])dev(?:=1|=true|&|$)/i.test(i)||/(?:[?&]|#.*(?:[?&]|\/))dev(?:=1|=true|&|$)/i.test(l))return!0}catch{}try{if(((n=(o=r.localStorage)==null?void 0:o.getItem)==null?void 0:n.call(o,Kc))==="1")return!0}catch{}return!1}const Wc=Object.freeze([180,210,195,160,172,154,148]),Gc=Object.freeze([{label:"Ex. T-5",value:42},{label:"Ex. T-4",value:58},{label:"Ex. T-3",value:51},{label:"Ex. T-2",value:74},{label:"Ex. T-1",value:68},{label:"Ex. T0",value:82}]),Vc=Object.freeze([{id:"ex-1",label:"Modelo Exemplo A (ilustrativo)",value:86,valueLabel:"86% (exemplo)",tone:"ok"},{id:"ex-2",label:"Modelo Exemplo B (ilustrativo)",value:64,valueLabel:"64% (exemplo)",tone:"accent"},{id:"ex-3",label:"Modelo Exemplo C (ilustrativo)",value:38,valueLabel:"38% (exemplo)",tone:"warn"}]);function yl(a){const e=a.createElement;return function(t){const[o,n]=a.useState("live"),[r,i]=a.useState("ok"),[l,u]=a.useState(!1),s=t.nowMs??Date.now(),c=o==="live"?12e3:o==="stale"?9*6e4:45*6e4,p=s-c,m=fc(t.hostUI??null);return e("div",{className:"nm-shell-body","data-dev-showcase":"true"},e("div",{className:"nm-showcase-banner",role:"note"},e("div",null,e("strong",null,"Vitrine Dev (Design System Nativo Buzz 1.0.14) \u2014 "),e("span",null,"Todos os valores abaixo s\xE3o dados de exemplo ilustrativos para valida\xE7\xE3o visual; nenhuma m\xE9trica real de conta ou gateway \xE9 exibida aqui.")),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}},["live","stale","error"].map(d=>e("button",{key:d,type:"button",className:"nm-btn","data-variant":o===d?"primary":void 0,onClick:()=>n(d)},`DataAge: ${d}`)),e("button",{type:"button",className:"nm-btn","data-variant":l?"soft":void 0,onClick:()=>u(d=>!d)},l?"Mostrar conte\xFAdo":"Simular Skeleton"))),l?e("div",{className:"nm-kpi-grid"},[0,1,2].map(d=>e("div",{key:d,className:"ui-card-pad"},ra(a,{count:3,height:14,gap:10})))):e("div",{className:"nm-kpi-grid"},rn(a,{label:"EXEMPLO \xB7 LAT\xCANCIA P50",value:"148 ms",delta:"-12% (ex.)",deltaTone:"ok",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:Wc,tone:"ok",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"ok",hostUI:t.hostUI}),rn(a,{label:"EXEMPLO \xB7 TAXA DE SUCESSO",value:"98.4%",delta:"est\xE1vel (ex.)",deltaTone:"info",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[96,97,98,97.5,98.4],tone:"info",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"degraded",hostUI:t.hostUI}),rn(a,{label:"EXEMPLO \xB7 CUSTO ESTIMADO",value:"$0.0042",delta:"amostra",deltaTone:"warn",subtitle:"Dado ilustrativo de demonstra\xE7\xE3o",sparkline:{values:[50,48,45,44,42],tone:"accent",ariaLabel:"Sparkline de exemplo"},dataAge:{source:"exemplo",updatedAt:p,state:o,nowMs:s},status:"failover",hostUI:t.hostUI})),e("div",{className:"nm-showcase-grid"},cl(a,{status:r,pulse:r==="failover",padding:"14px 16px",ariaLabel:"Exemplo StatusBorder",children:e("div",{style:{display:"flex",flexDirection:"column",gap:"10px"}},e("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"}},e("span",{className:"nm-kpi-label"},`EXEMPLO \xB7 STATUSBORDER (${r})`),e("div",{style:{display:"flex",gap:"4px",flexWrap:"wrap"}},["ok","degraded","failover","idle"].map(d=>e("button",{key:d,type:"button",className:"nm-seg-btn","data-active":r===d?"true":"false",onClick:()=>i(d)},d)))),e("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},qa(a,{kind:"latency",label:"Lat\xEAncia (ex.)",value:"148ms",tone:"ok"}),qa(a,{kind:"success",label:"Sucesso (ex.)",value:"98.4%",tone:"info"}),qa(a,{kind:"cost",label:"Custo (ex.)",value:"$0.004",tone:"warn"}),qa(a,{kind:"custom",label:"Fallback (ex.)",value:"1 hop",tone:"danger"})),xr(a,{source:"vitrine-exemplo",updatedAt:p,state:o,nowMs:s,hostUI:t.hostUI}))}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 AREACHART (SVG PURO)"),gl(a,{points:Gc,tone:"accent",formatValue:d=>`${d} (ex.)`,ariaLabel:"Gr\xE1fico de \xE1rea de exemplo"})),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px"}},e("span",{className:"nm-kpi-label"},"EXEMPLO \xB7 BARLIST (SVG PURO)"),nn(a,{items:Vc,maxValue:100,ariaLabel:"Lista de barras de exemplo"}))),e("div",{className:"nm-showcase-grid"},Nt(a,{title:"Exemplo de EmptyState",description:"Quando ctx.ui.EmptyState existir no host, delega automaticamente; sen\xE3o usa este fallback nativo.",action:e("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:()=>i("ok")},"A\xE7\xE3o de exemplo"),hostUI:t.hostUI}),e("div",{className:"ui-card-pad",style:{display:"flex",flexDirection:"column",gap:"8px",fontSize:"12px"}},e("span",{className:"nm-kpi-label"},"AUDITORIA RUNTIME \xB7 CTX.UI"),e("div",{className:"nm-kpi-sub"},`Pacote @buzz/author: ${kr.packageVersion} \xB7 ctx.ui em runtime: ${m.length>0?m.join(", "):"ausente (usando fallback nativo)"}`),e("div",{className:"nm-kpi-sub"},`Design System no pacote (${kr.existsInBuzzAuthorDesignSystem.length}): PanelHeader, Tabs, EmptyState, Button, InlineChip, Tooltip...`))))}}const bl=150,Ir=25,xl=Object.freeze([25,50,100]);function kl(a,e,t){const o=Number.isFinite(a)?Math.max(0,Math.floor(a)):0,n=Number.isFinite(t)&&t>0?Math.floor(t):Ir,r=Math.max(1,Math.ceil(o/n)),i=Number.isFinite(e)?Math.floor(e):1,l=Math.min(r,Math.max(1,i)),u=o===0?0:(l-1)*n,s=o===0?0:Math.min(o,u+n),c=o===0?0:u+1,p=s,m=o===0?"Mostrando 0 de 0":`Mostrando ${c}\u2013${p} de ${o}`;return{page:l,pageSize:n,totalItems:o,totalPages:r,startIndex:u,endIndex:s,startDisplay:c,endDisplay:p,summaryText:m}}function wl(a,e){if(e<=7){const r=[];for(let i=1;i<=e;i++)r.push(i);return r}const t=[1],o=Math.max(2,a-1),n=Math.min(e-1,a+1);o>2&&t.push("ellipsis");for(let r=o;r<=n;r++)t.push(r);return n<e-1&&t.push("ellipsis"),t.push(e),t}function _l(a,e,t,o){try{const n=o??(typeof localStorage<"u"?localStorage:null);if(!n)return{...e};const r=n.getItem(a);if(!r)return{...e};const i=JSON.parse(r);return!i||typeof i!="object"?{...e}:t(i,e)}catch{return{...e}}}function Sl(a,e,t){try{const o=t??(typeof localStorage<"u"?localStorage:null);if(!o)return;o.setItem(a,JSON.stringify(e))}catch{}}const Cl=`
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
`;function Nl(a,e){const t=a.createElement,o=new Set(e.selectedProviders||[]),n=e.itemNoun||"modelos",r=`${e.matchedCount} de ${e.totalCount} ${n}`,i=Array.isArray(e.facets)&&e.facets.length>0,l=Array.isArray(e.providerChips)&&e.providerChips.length>0,u=Array.isArray(e.groupTabs)&&e.groupTabs.length>0;return t("div",{className:"nm-filterbar","data-filterbar":e.dataFilterBarId||"true"},t("div",{className:"nm-filterbar-row","data-filterbar-row":"true"},t("input",{type:"search",className:"nm-filterbar-search",placeholder:e.searchPlaceholder||"Buscar modelo ou ID","aria-label":e.searchAriaLabel||"Buscar modelo","data-filter-search":"true",value:e.searchValue,onChange:s=>{var c;return e.onSearchChange(String(((c=s?.target)==null?void 0:c.value)??""))}}),(i||u)&&e.onToggleFiltersOpen&&t("button",{type:"button",className:"nm-filterbar-btn","aria-expanded":e.filtersOpen?"true":"false","data-filter-toggle-panel":"true",onClick:e.onToggleFiltersOpen},t("span",null,"Filtros"),typeof e.activeFacetCount=="number"&&e.activeFacetCount>0?t("span",{className:"nm-filterbar-badge","data-active-facets":String(e.activeFacetCount)},String(e.activeFacetCount)):null,t("span",{"aria-hidden":"true"},e.filtersOpen?"\u25B4":"\u25BE")),Array.isArray(e.sortOptions)&&e.sortOptions.length>0&&e.onSortChange&&t("label",{className:"nm-filterbar-select-wrap","data-filter-sort-wrap":"true"},t("span",{className:"nm-filterbar-select-label"},"Ordenar"),t("select",{className:"nm-filterbar-select","aria-label":"Ordenar por","data-filter-sort":"true",value:e.sortValue||e.sortOptions[0].value,onChange:s=>{var c,p;return(p=e.onSortChange)==null?void 0:p.call(e,String(((c=s?.target)==null?void 0:c.value)??""))}},e.sortOptions.map(s=>t("option",{key:s.value,value:s.value,disabled:!!s.disabled},s.label)))),t("span",{className:"nm-filterbar-summary","data-filter-summary":"true","aria-live":"polite"},r),e.hasActiveFilters&&t("button",{type:"button",className:"nm-filterbar-clear","data-filter-clear":"true",onClick:e.onClearFilters},"Limpar filtros"),e.trailingActions||null),l&&t("div",{className:"nm-filterbar-strip",role:"group","aria-label":"Provedor","data-filter-providers":"true"},t("span",{className:"nm-filterbar-strip-label","data-filter-providers-label":"true"},"Provedor"),e.providerChips.map(s=>{const c=o.has(s.value);return t("button",{key:s.value,type:"button",className:"nm-filterbar-chip","aria-pressed":c?"true":"false","data-provider-chip":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var p;s.disabled||(p=e.onToggleProvider)==null||p.call(e,s.value)}},s.brand?et(a,{brand:s.brand,hostIcons:e.hostIcons,size:14}):null,t("span",null,s.label),t("span",{className:"nm-filterbar-chip-count"},String(s.count)))})),(u||i)&&t("div",{className:"nm-filterbar-facets",hidden:!e.filtersOpen,"data-filter-facets-panel":e.filtersOpen?"open":"closed"},u&&t("div",{className:"nm-filterbar-facets-row","data-filter-group-row":"true"},t("span",{className:"nm-filterbar-strip-label","data-filter-group-label":"true"},"Grupo da conta"),t("div",{className:"nm-models-seg-scroll"},t("div",{className:"nm-models-seg",role:"group","aria-label":"Grupo da conta","data-models-group-tabs":"true"},e.groupTabs.map(s=>{const c=e.selectedGroup===s.value;return t("button",{key:s.value,type:"button",className:"nm-models-seg-btn","aria-pressed":c?"true":"false","data-group-tab":s.value,disabled:!!s.disabled,title:s.title||s.label,onClick:()=>{var p;s.disabled||(p=e.onSelectGroup)==null||p.call(e,s.value)}},s.brand?et(a,{brand:s.brand,hostIcons:e.hostIcons,size:15}):null,t("span",null,s.label),t("span",{className:"nm-models-seg-count"},String(s.count)))})))),i&&e.filtersOpen&&t("div",{className:"nm-filterbar-facets-group","data-filter-selects":"true"},e.facets.map(s=>{const c=s.value!==s.defaultValue;return t("label",{key:s.id,className:"nm-filterbar-select-wrap","data-filter-facet":s.id,"data-active":c?"true":"false"},t("span",{className:"nm-filterbar-select-label"},s.label),t("select",{className:"nm-filterbar-select","aria-label":s.ariaLabel||s.label,"data-filter-select":s.id,value:s.value,onChange:p=>{var m;return s.onChange(String(((m=p?.target)==null?void 0:m.value)??""))}},s.options.map(p=>t("option",{key:p.value,value:p.value,disabled:!!p.disabled},typeof p.count=="number"?`${p.label} (${p.count})`:p.label))))}))))}function Ml(a,e){const t=a.createElement,{pagination:o}=e;if(o.totalItems===0)return null;const n=wl(o.page,o.totalPages),r=e.pageSizeOptions||xl;return t("div",{className:"nm-pagination","data-pagination-bar":"true",role:"navigation","aria-label":"Pagina\xE7\xE3o da lista"},t("span",{"data-pagination-summary":"true"},o.summaryText),t("div",{className:"nm-pagination-controls"},t("label",{className:"nm-filterbar-select-wrap","data-pagination-size-wrap":"true"},t("span",{className:"nm-filterbar-select-label"},"Por p\xE1gina"),t("select",{className:"nm-filterbar-select","aria-label":"Itens por p\xE1gina","data-pagination-size":"true",value:String(o.pageSize),onChange:i=>{var l;const u=Number((l=i?.target)==null?void 0:l.value);(u===25||u===50||u===100)&&e.onPageSizeChange(u)}},r.map(i=>t("option",{key:String(i),value:String(i)},String(i))))),t("button",{type:"button",className:"nm-pagination-btn","data-pagination-prev":"true",disabled:o.page<=1,"aria-label":"P\xE1gina anterior",onClick:()=>e.onPageChange(Math.max(1,o.page-1))},"Anterior"),n.map((i,l)=>i==="ellipsis"?t("span",{key:`el-${l}`,className:"nm-pagination-ellipsis","aria-hidden":"true"},"\u2026"):t("button",{key:`p-${i}`,type:"button",className:"nm-pagination-btn","data-pagination-page":String(i),"aria-current":i===o.page?"page":void 0,onClick:()=>e.onPageChange(i)},String(i))),t("button",{type:"button",className:"nm-pagination-btn","data-pagination-next":"true",disabled:o.page>=o.totalPages,"aria-label":"Pr\xF3xima p\xE1gina",onClick:()=>e.onPageChange(Math.min(o.totalPages,o.page+1))},"Pr\xF3xima")))}const Hc=`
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
`;function Qc(a){const e=Date.parse(a)-Date.now();if(!Number.isFinite(e)||e<=0)return"expirando";const t=Math.ceil(e/6e4);return t>=60?`${Math.floor(t/60)}h ${t%60}m`:`${t}m`}function Al(a){try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a}}function Lr(a){const e=String(a||"").trim();if(!e)return!1;const t=e.toLowerCase();return t!=="padr\xE3o"&&t!=="padrao"&&t!=="default"&&t!=="none"&&t!=="null"}function ia(a){return String(a||"").trim().toLowerCase()}function sn(a){const e=new Set,t=[];for(const o of a){if(!Lr(o))continue;const n=o.trim(),r=n.toLowerCase();e.has(r)||(e.add(r),t.push(n))}return t}function zl(a,e){const t=a.react,o=t.createElement;return function({models:n,disabledModels:r,vipPolicy:i,onUpdateVipPolicy:l,autopilotCfg:u,onUpdateAutopilotCfg:s,quarantines:c,onRefreshQuarantines:p,qualityBench:m,onUpdateQualityBench:d,failoverLog:v,onRefreshFailoverLog:y,rankingSnapshot:f,onNotify:g,hostUI:k}){const[_,h]=t.useState(!1),[S,b]=t.useState(null),[w,x]=t.useState(""),[N,M]=t.useState(null),[C,$]=t.useState("all"),[q,z]=t.useState(null),[I,K]=t.useState(null),[P,H]=t.useState(()=>(i.vipFallbackChain||[]).join(", ")),[L,Z]=t.useState(()=>(i.vipFallbackChain||[]).join(", ")),[F,D]=t.useState(null),Q=t.useCallback(async()=>{const T=await Li(a);if(!T)return;K(T);const le=T["tier/vip-iris"].map(ye=>ye.model),he=T["tier/diretoria"].map(ye=>ye.model);le.length>0&&H(le.join(", ")),he.length>0&&Z(he.join(", "))},[]);t.useEffect(()=>{Q()},[Q]);const V=t.useMemo(()=>{var T,le;try{const he=((le=(T=a?.agents)==null?void 0:T.snapshot)==null?void 0:le.call(T))||{},ye=new Set,Ue=[];for(const xe of[he.running,he.agents])if(Array.isArray(xe))for(const Ee of xe)!(Ee!=null&&Ee.key)||ye.has(Ee.key)||(ye.add(Ee.key),Ue.push(Ee));return Ue.sort((xe,Ee)=>String(xe.name||xe.key).localeCompare(String(Ee.name||Ee.key)))}catch{return[]}},[v.length,q]),j=V.filter(T=>Zt(T.name||T.key,i)),ue=V.filter(T=>!Zt(T.name||T.key,i)),ae=t.useMemo(()=>{var T,le;const he=new Map;for(const ye of n||[]){const Ue=String(ye?.id||"").trim(),xe=ye?.primaryGroup||(Array.isArray(ye?.groups)?ye.groups[0]:void 0);Ue&&xe&&e[xe]&&he.set(Ue.toLowerCase(),xe)}for(const ye of V){const Ue=String(((T=ye?.config)==null?void 0:T.model)||"").trim(),xe=String(((le=ye?.config)==null?void 0:le.provider)||"").trim();Lr(Ue)&&xe&&e[xe]&&!he.has(Ue.toLowerCase())&&he.set(Ue.toLowerCase(),xe)}return he},[n,V]),E=T=>{if(jo(T))return{id:"nexusmind_router",platformKey:"router",groupName:"Roteador Local",displayName:"NexusMind Local Router (4199)",defaultKey:"local-router",defaultModel:T,defaultCtx:131072,defaultOut:8192};const le=ae.get(T.toLowerCase());return le&&e[le]?e[le]:(T.includes("/")||T.toLowerCase().includes(":free"))&&e.nexusmind_openai?e.nexusmind_openai:kt(T,e)},Y=t.useMemo(()=>sn(j.map(T=>{var le;return String(((le=T?.config)==null?void 0:le.model)||"")})),[j]),J=t.useMemo(()=>sn(V.map(T=>{var le;return String(((le=T?.config)==null?void 0:le.model)||"")})),[V]),R=t.useMemo(()=>{const T=(I?.["tier/vip-iris"]||[]).map(ye=>ye.model),le=(I?.["tier/diretoria"]||[]).map(ye=>ye.model),he=[...T,...le];return sn([...Y,...he.length>0?he:i.vipFallbackChain||[],...i.vipModels||[]])},[Y,I,i.vipModels,i.vipFallbackChain]),ge=t.useMemo(()=>new Set(R.map(ia)),[R]),oe=t.useMemo(()=>new Set(J.map(ia)),[J]),be=T=>{if(!Lr(T))return null;const le=m[T.trim()];if(le)return le;const he=T.trim().toLowerCase(),ye=String(T.split("/").pop()||T).trim().toLowerCase();for(const[Ue,xe]of Object.entries(m||{})){const Ee=Ue.toLowerCase();if(Ee===he||Ee===ye||String(Ue.split("/").pop()||Ue).toLowerCase()===ye)return xe}return null},te=Object.values(c||{}),re=Object.values(m||{}).sort((T,le)=>T.online!==le.online?T.online?-1:1:T.toolCallOk!==le.toolCallOk?T.toolCallOk?-1:1:le.qualityScore-T.qualityScore),pe=re.filter(T=>T.online&&T.toolCallOk).length,Te=re.filter(T=>!T.online||!T.toolCallOk).length,_e=re.filter(T=>ge.has(ia(T.model))).length,Je=re.filter(T=>oe.has(ia(T.model))).length,Qe=t.useMemo(()=>re.filter(T=>C==="vip"?ge.has(ia(T.model)):C==="in_use"?oe.has(ia(T.model)):C==="ok"?T.online&&T.toolCallOk:C==="issues"?!T.online||!T.toolCallOk:!0),[re,C,ge,oe]),B=async T=>{h(!0),b(T);try{let le=[],he="";if(T==="vip_all")le=R,he="VIPs (agentes VIP + marcados + cadeia)";else if(T==="in_use")le=J,he="modelos em uso nos agentes";else{const je=(f?.models||[]).filter(W=>W.accessMode==="auto"&&!W.isDisabled).slice(0,8).map(W=>W.model);le=je.length>0?je:Object.values(e).filter(W=>W.id!=="nexusmind_anthropic").map(W=>W.defaultModel),he="Pool Auto (Top 8)"}if(le.length===0){g({type:"info",text:`Nenhum modelo encontrado para testar em ${he}.`});return}const ye=le.map(je=>({model:je,group:E(je)}));$(T==="vip_all"?"vip":T==="in_use"?"in_use":"all"),x(`Testando 0/${ye.length} (${he})...`);const Ue=await ro(a,ye,(je,W,O)=>{x(`${je}/${W} \u2014 ${O.model} (${O.online?O.toolCallOk?`TC OK (${O.qualityScore})`:`Sem TC (${O.qualityScore})`:O.errorKind})`)});d(Ue),await jn(a,Ue);const xe=le.map(je=>Ue[je]).filter(Boolean),Ee=xe.filter(je=>je.online&&je.toolCallOk).length,Ve=xe.filter(je=>!je.online||!je.toolCallOk).length;g({type:Ve>0?"info":"success",text:`Bench ${he}: ${Ee}/${xe.length} OK em Tool-Calling${Ve>0?`, ${Ve} com falha`:""}. Ranking e OrgFy sincronizados.`})}finally{h(!1),b(null),x("")}},ve=async T=>{M(T);try{const le=E(T),he=await Wn(a,T,le),ye={...m||{},[T]:he};await Kn(a,ye),await jn(a,ye),d(ye),g({type:he.online&&he.toolCallOk?"success":"error",text:he.online&&he.toolCallOk?`${T}: OK (Tool-Calling, ${he.latencyMs} ms, ${he.qualityScore}/100).`:`${T}: ${he.errorMsg||he.errorKind} (${he.qualityScore}/100).`})}finally{M(null)}},Ke=async()=>{await Kn(a,{}),d({}),g({type:"info",text:"Hist\xF3rico do benchmark limpo."})},Ge=async T=>{z(T.key);try{const le=await ko(a,e,{agentKeyOrName:T.key,errorText:"Failover manual acionado no Cockpit NexusMind",trigger:"manual",rankingSnapshot:f,vipPolicy:i,qualityBench:m,disabledModels:r,wakeAfter:u.wakeOnFailover,notify:u.notifyOnFailover});p(),y(),g({type:le.applied?"success":"error",text:le.applied?`${le.agentName}: ${le.fromModel||"anterior"} \u2192 ${le.toModel}`:le.note||`N\xE3o foi poss\xEDvel trocar ${le.agentName}.`})}finally{z(null)}},ot=async(T,le)=>{const he=Ti(le,ye=>E(ye).id);if(he.length===0){g({type:"error",text:`Informe ao menos 1 modelo para ${T}.`});return}D(T);try{const ye=await Ei(a,T,he);if(!ye.ok){g({type:"error",text:ye.message});return}const Ue={"tier/vip-iris":T==="tier/vip-iris"?he:I?.["tier/vip-iris"]||[],"tier/diretoria":T==="tier/diretoria"?he:I?.["tier/diretoria"]||[],manualTierGroups:Array.from(new Set([...I?.manualTierGroups||[],ye.groupKey])),updatedAt:new Date().toISOString()};K(Ue);const xe=sn([...Ue["tier/vip-iris"].map(Ee=>Ee.model),...Ue["tier/diretoria"].map(Ee=>Ee.model)]);xe.length>0&&l({...i,vipFallbackChain:xe}),g({type:"success",text:ye.message})}finally{D(null)}},Ie=()=>{const T=Ln(i,n);l(T),g({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + modelos frontier travados para Iris e Conselho."})};return o("div",{className:"nm-ap-root"},o("style",{"data-autopilot-style":"true"},Hc),o("div",{className:"nm-kpi-grid"},o("div",{className:"nm-kpi-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px"}},o("span",{className:"nm-kpi-label"},"Autopiloto failover"),o("span",{className:"nm-pill","data-tone":u.enabled?"ok":"warn"},u.enabled?"Ativo":"Pausado")),o("div",{className:"nm-kpi-val nm-num"},u.enabled?"Vigil\xE2ncia 24/7":"Manual"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Verifica\xE7\xE3o a cada ${u.pollIntervalSec}s, ${v.length} eventos`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Escudo VIP (Iris e Conselho)"),o("div",{className:"nm-kpi-val nm-num"},`${j.length} VIP / ${ue.length} pool`),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${R.length} modelos VIP (${Y.length} em uso, ${i.vipModels.length} marcados)`)),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Circuit breaker (quarentena)"),o("div",{className:"nm-kpi-val nm-num",style:{color:te.length>0?"var(--nm-danger)":"var(--nm-ok)"}},`${te.length} isolado${te.length===1?"":"s"}`),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)"}},te.length>0?"Auto-expira ap\xF3s cooldown":"Nenhum modelo em quarentena")),o("div",{className:"nm-kpi-card"},o("span",{className:"nm-kpi-label"},"Benchmark tool-calling"),o("div",{className:"nm-kpi-val nm-num"},re.length>0?`${pe}/${re.length} OK`:"N\xE3o rodado"),o("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},w||(Te>0?`${Te} modelo(s) com erro ou sem TC`:"Valida tool_calls, stream e lat\xEAncia")))),o("div",{className:"nm-card-pad",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}},o("label",{style:{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:600,cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:u.enabled,onChange:T=>s({...u,enabled:!!T.target.checked})}),"Auto-Failover Inteligente"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:u.wakeOnFailover,onChange:T=>s({...u,wakeOnFailover:!!T.target.checked})}),"Acordar agente ap\xF3s troca"),o("label",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",color:"var(--nm-fg-secondary)",cursor:"pointer"}},o("input",{type:"checkbox",className:"nm-check",checked:i.autoProtectAnthropic,onChange:T=>l({...i,autoProtectAnthropic:!!T.target.checked})}),"Travar toda Anthropic como VIP")),o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},o("button",{type:"button",className:"nm-btn","data-variant":"soft",onClick:Ie},"Proteger VIPs (1-clique)"),o("button",{type:"button",className:"nm-btn","data-variant":"primary","data-bench-vip-all":"true",disabled:_||R.length===0,onClick:()=>B("vip_all"),title:`Testa todos os ${R.length} modelos VIP`},_&&S==="vip_all"?"Testando VIPs...":`Testar VIPs (${R.length})`),o("button",{type:"button",className:"nm-btn","data-variant":"soft","data-bench-in-use":"true",disabled:_||J.length===0,onClick:()=>B("in_use"),title:`Testa todos os ${J.length} modelos distintos configurados nos agentes do Buzz agora`},_&&S==="in_use"?"Testando em uso...":`Testar em Uso (${J.length})`),o("button",{type:"button",className:"nm-btn",disabled:_,onClick:()=>B("auto_top"),title:"Testa os 8 melhores candidatos do pool autom\xE1tico para workers"},_&&S==="auto_top"?"Testando Pool...":"Bench Pool Auto (Top 8)"))),te.length>0&&o("div",{className:"nm-card"},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-danger)"}},`Circuit Breaker \u2014 ${te.length} modelo(s) em quarentena`),o("button",{type:"button",className:"nm-btn",onClick:()=>{zr(),p(),g({type:"info",text:"Quarentena limpa para todos os modelos."})},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar todos")),te.map(T=>o("div",{key:T.model,className:"nm-list-row",style:{flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0,flex:"1 1 200px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},et(t,{model:T.model,size:14,hostUI:k}),o("span",{style:{fontSize:"12px",fontWeight:600},title:T.model},Ye(T.model)),o("span",{className:"nm-pill","data-tone":"danger"},T.errorKind),o("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`expira em ${Qc(T.expiresAt)}`)),o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",wordBreak:"break-word"}},`${T.reason}${T.lastAgent?` (${T.lastAgent})`:""}`)),o("button",{type:"button",className:"nm-btn",onClick:()=>{zr(T.model),p()},style:{padding:"4px 9px",fontSize:"11px"}},"Liberar")))),o("div",{className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},o("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("span",{style:{fontSize:"12.5px",fontWeight:600}},"Escadas VIP no roteador local"),o("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},I?"Sincronizado com group/vip-iris e group/vip-leadership":"Carregando model-control-plane.json...")),o("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"warn",style:{minWidth:"100px",justifyContent:"center"}},"tier/vip-iris"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:P,onChange:T=>H(T.target.value),placeholder:"gemini-4-hydrogen-sonar, gemini-4-hydrogen-high, claude-sonnet-4-6"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:F==="tier/vip-iris",onClick:()=>ot("tier/vip-iris",P)},F==="tier/vip-iris"?"Salvando...":"Salvar Iris")),o("div",{className:"nm-ap-ladder-row"},o("span",{className:"nm-pill","data-tone":"info",style:{minWidth:"100px",justifyContent:"center"}},"tier/diretoria"),o("input",{type:"text",className:"nm-input nm-mono nm-ap-ladder-input",value:L,onChange:T=>Z(T.target.value),placeholder:"gemini-4-hydrogen-high, claude-sonnet-4-6, gemini-4-hydrogen-sonar"}),o("button",{type:"button",className:"nm-btn","data-variant":"soft",disabled:F==="tier/diretoria",onClick:()=>ot("tier/diretoria",L)},F==="tier/diretoria"?"Salvando...":"Salvar Diretoria"))),R.length>0&&o("div",{style:{fontSize:"11px",color:"var(--nm-muted)",lineHeight:"1.45",wordBreak:"break-word"}},o("strong",{style:{color:"var(--nm-fg-secondary)",fontWeight:600}},`Modelos inclu\xEDdos em "Testar VIPs (${R.length})": `),o("span",{className:"nm-mono"},R.join(", "))),V.length>0&&o("div",{style:{display:"flex",flexWrap:"wrap",gap:"6px",paddingTop:"4px"}},V.map(T=>{var le;const he=Zt(T.name||T.key,i),ye=String(((le=T.config)==null?void 0:le.model)||"padr\xE3o"),Ue=Ye(ye),xe=be(ye),Ee=xe?xe.online?xe.toolCallOk?"var(--nm-ok)":"var(--nm-warn)":"var(--nm-danger)":null,Ve=xe?xe.online?xe.toolCallOk?`Bench OK, Tool-Calling v\xE1lido (${xe.latencyMs??"?"} ms, ${xe.qualityScore}/100)`:`Respondeu mas falhou em Tool-Calling (${xe.qualityScore}/100)`:`Falha no Bench: ${xe.errorMsg||xe.errorKind}`:"Modelo ainda n\xE3o testado no Bench";return o("div",{key:T.key,className:"nm-surface",title:Ve,style:{display:"inline-flex",alignItems:"center",gap:"7px",padding:"4px 8px",fontSize:"11px",maxWidth:"100%",borderColor:xe&&(!xe.online||!xe.toolCallOk)?"var(--nm-danger)":he?"var(--nm-warn-border)":"var(--nm-border)"}},Ee&&o("span",{style:{width:"7px",height:"7px",borderRadius:"999px",backgroundColor:Ee,flexShrink:0}}),o("span",{style:{fontWeight:600}},T.name||T.key),o("span",{style:{fontSize:"10.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},Ue),o("button",{type:"button",className:"nm-pill","data-tone":he?"warn":"info",onClick:()=>l(Eo(i,T.name||T.key)),title:he?"Agente VIP protegido (clique para mover ao Pool Auto)":"Agente no Pool Auto (clique para promover a VIP)",style:{cursor:"pointer"}},he?"VIP":"Pool"),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:q===T.key,onClick:()=>Ge(T),title:"For\xE7ar failover inteligente agora",style:{padding:"1px 5px",fontSize:"10px"}},q===T.key?"...":"Trocar"))}))),re.length>0&&o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}},o("span",{style:{fontSize:"12px",fontWeight:600}},`Benchmark de qualidade real (${Qe.length}/${re.length})`),o("div",{className:"nm-segmented",style:{flexWrap:"wrap"}},[{id:"all",label:`Todos (${re.length})`},{id:"vip",label:`VIPs (${_e})`},{id:"in_use",label:`Em uso (${Je})`},{id:"ok",label:`TC OK (${pe})`},{id:"issues",label:`Com problema (${Te})`}].map(T=>o("button",{key:T.id,type:"button",className:"nm-seg-btn","data-active":C===T.id?"true":"false",onClick:()=>$(T.id),style:{fontSize:"10.5px",padding:"3px 7px"}},T.label)))),o("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:Ke,style:{fontSize:"11px",padding:"3px 8px"}},"Limpar hist\xF3rico")),o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"31%"}}),o("col",{style:{width:"11%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"18%"}}),o("col",{style:{width:"10%"}})),o("thead",null,o("tr",null,o("th",null,"Modelo"),o("th",null,"Escopo"),o("th",{className:"nm-ap-num"},"Nota"),o("th",null,"TC / Stream"),o("th",{className:"nm-ap-num"},"Lat\xEAncia"),o("th",null,"Estado / erro"),o("th",{className:"nm-ap-num"},"A\xE7\xE3o"))),o("tbody",null,Qe.length===0?o("tr",null,o("td",{colSpan:7,style:{padding:"18px",textAlign:"center",color:"var(--nm-muted)",fontSize:"11.5px"}},"Nenhum modelo testado neste filtro.")):Qe.slice(0,30).map(T=>{const le=ge.has(ia(T.model)),he=oe.has(ia(T.model)),ye=N===T.model;return o("tr",{key:T.model},o("td",{title:T.model},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},et(t,{model:T.model,groupId:T.group,size:14,hostUI:k}),o("span",{style:{fontWeight:500,overflow:"hidden",textOverflow:"ellipsis"}},Ye(T.model)))),o("td",null,le?o("span",{className:"nm-pill","data-tone":"warn",style:{fontSize:"9.5px"}},"VIP"):he?o("span",{className:"nm-pill","data-tone":"info",style:{fontSize:"9.5px"}},"Em uso"):o("span",{style:{fontSize:"10px",color:"var(--nm-muted)"}},"Pool")),o("td",{className:"nm-ap-num",style:{fontWeight:700,color:T.qualityScore>=75?"var(--nm-ok)":T.qualityScore>=40?"var(--nm-warn)":"var(--nm-danger)"}},`${T.qualityScore}/100`),o("td",null,o("span",{className:"nm-pill","data-tone":T.toolCallOk?"ok":"danger"},T.toolCallOk?"TC OK":"Sem TC")),o("td",{className:"nm-ap-num",style:{color:"var(--nm-muted)"}},T.latencyMs!==null?`${T.latencyMs}ms`:"\u2014"),o("td",{style:{fontSize:"11px",color:T.online?"var(--nm-muted)":"var(--nm-danger)"},title:T.errorMsg||"Saud\xE1vel"},T.errorMsg||"Saud\xE1vel"),o("td",{className:"nm-ap-num"},o("button",{type:"button",className:"nm-btn",disabled:ye||_,onClick:()=>ve(T.model),style:{padding:"3px 7px",fontSize:"10px"}},ye?"...":"Testar")))})))),o("div",{className:"nm-ap-cards"},Qe.slice(0,30).map(T=>{const le=N===T.model;return o("div",{key:`bcard-${T.model}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},et(t,{model:T.model,groupId:T.group,size:14,hostUI:k}),o("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:T.model},Ye(T.model))),o("span",{className:"nm-num",style:{fontWeight:700,fontSize:"12px"}},`${T.qualityScore}/100`)),o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"6px",flexWrap:"wrap",fontSize:"11px",color:"var(--nm-muted)"}},o("span",null,`${T.toolCallOk?"TC OK":"Sem TC"} / ${T.latencyMs!==null?`${T.latencyMs}ms`:"\u2014"} / ${T.errorMsg||"Saud\xE1vel"}`),o("button",{type:"button",className:"nm-btn",disabled:le||_,onClick:()=>ve(T.model),style:{padding:"2px 7px",fontSize:"10px"}},le?"...":"Re-testar")))}))),o("div",{className:"nm-card",style:{minWidth:0}},o("div",{style:{padding:"10px 14px",borderBottom:"1px solid var(--nm-border)",fontSize:"12px",fontWeight:600}},`Telemetria de failovers (${v.length})`),v.length===0?o("div",{style:{padding:"20px",textAlign:"center",fontSize:"12px",color:"var(--nm-muted)"}},"Nenhum failover disparado ainda. O watchdog monitora erros reais (404, weekly limit, stream ended, malformed_function_call) e troca automaticamente."):o(t.Fragment,null,o("div",{className:"nm-ap-table-wrap"},o("table",{className:"nm-ap-table"},o("colgroup",null,o("col",{style:{width:"11%"}}),o("col",{style:{width:"16%"}}),o("col",{style:{width:"28%"}}),o("col",{style:{width:"22%"}}),o("col",{style:{width:"10%"}}),o("col",{style:{width:"13%"}})),o("thead",null,o("tr",null,["Hora","Agente","Troca","Erro","Origem","Resultado"].map(T=>o("th",{key:T},T)))),o("tbody",null,v.slice(0,15).map(T=>{const le=Mr(T),he=`${T.fromModel?Ye(T.fromModel):"\u2014"} \u2192 ${T.toModel?Ye(T.toModel):"bloqueado"}`;return o("tr",{key:T.id},o("td",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},Al(T.timestamp)),o("td",null,o("span",{style:{fontWeight:600}},T.agentName),T.isVip&&o("span",{className:"nm-pill","data-tone":"warn",style:{marginLeft:"6px",fontSize:"9.5px"}},"VIP")),o("td",{style:{fontSize:"11px"},title:`${T.fromModel||"\u2014"} \u2192 ${T.toModel||"bloqueado"}`},he),o("td",{title:le.detail},o("span",{className:"nm-pill","data-tone":le.badge==="manual"?"info":"danger"},le.badge)),o("td",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},T.trigger),o("td",null,o("span",{className:"nm-pill","data-tone":T.applied?"ok":"warn"},T.applied?T.wokeAgent?"Aplicado + Wake":"Aplicado":"Protegido")))})))),o("div",{className:"nm-ap-cards"},v.slice(0,15).map(T=>{const le=Mr(T);return o("div",{key:`fcard-${T.id}`,className:"nm-ap-card"},o("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},o("span",{style:{fontWeight:600,fontSize:"12px"}},T.agentName),o("span",{className:"nm-pill","data-tone":T.applied?"ok":"warn",style:{fontSize:"10px"}},T.applied?"Aplicado":"Protegido")),o("div",{style:{fontSize:"11px",color:"var(--nm-fg-secondary)",wordBreak:"break-word"}},`${T.fromModel?Ye(T.fromModel):"\u2014"} \u2192 ${T.toModel?Ye(T.toModel):"bloqueado"}`),o("div",{style:{fontSize:"10.5px",color:"var(--nm-muted)"}},`${Al(T.timestamp)} / ${le.badge} / ${T.trigger}`))})))))}}const Jc=`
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
`,Xc=[{alias:"tier/vip-iris",groupKey:"group/vip-iris",label:"VIP Iris (CEO)",badge:"VIP (Sticky Retry 2\xD75s)"},{alias:"tier/diretoria",groupKey:"group/vip-leadership",label:"Diretoria e Conselho",badge:"VIP"},{alias:"tier/frontier",groupKey:"group/frontier",label:"Frontier / Arquitetura (Pool Auto)"},{alias:"tier/reasoning",groupKey:"group/reasoning",label:"Racioc\xEDnio / QA (Pool Auto)"},{alias:"tier/code",groupKey:"group/code",label:"C\xF3digo / Dev (Pool Auto)"},{alias:"tier/fast",groupKey:"group/fast",label:"R\xE1pido / Opera\xE7\xF5es (Pool Auto)"}],$l=[{id:"nexusmind_openai",shortLabel:"OpenAI",label:"OpenAI / Nvidia / Mistral (nexusmind_openai)"},{id:"nexusmind_anthropic",shortLabel:"Anthropic",label:"Anthropic Claude (nexusmind_anthropic)"},{id:"nexusmind_antigravity",shortLabel:"Antigravity",label:"Antigravity / Gemini (nexusmind_antigravity)"},{id:"nexusmind_grok",shortLabel:"Grok",label:"xAI Grok (nexusmind_grok)"}];function Er(a){const e=$l.find(t=>t.id===a);return e?e.shortLabel:String(a||"OpenAI").replace(/^nexusmind_/,"")}function Zc(a){if(!a||a<0)return"\u2014";if(a<60)return`${Math.round(a)}s`;if(a<3600)return`${Math.floor(a/60)}m ${Math.round(a%60)}s`;const e=Math.floor(a/3600),t=Math.floor(a%3600/60);return`${e}h ${t}m`}function Or(a){if(!a)return"\u2014";try{return new Date(a).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return a.slice(11,19)||"\u2014"}}function Pl(a){const e=a.react,t=e.createElement;return function(o){const[n,r]=e.useState(null),[i,l]=e.useState(null),[u,s]=e.useState(null),[c,p]=e.useState({}),[m,d]=e.useState(null),[v,y]=e.useState(null),[f,g]=e.useState("nexusmind_anthropic"),[k,_]=e.useState(""),[h,S]=e.useState(""),[b,w]=e.useState("0"),[x,N]=e.useState(null),M=e.useMemo(()=>{if(Array.isArray(o.models)&&o.models.length>0)return o.models;try{const E=localStorage.getItem("nexusmind_cached_models");return E?JSON.parse(E):[]}catch{return[]}},[o.models]),C=e.useMemo(()=>{const E=M.filter(J=>(Array.isArray(J?.groups)?J.groups:J!=null&&J.primaryGroup?[J.primaryGroup]:[]).includes(f)).map(J=>String(J?.id||"").trim()).filter(Boolean),Y=Array.from(new Set(E)).sort((J,R)=>J.localeCompare(R));return Y.length>0?Y:f==="nexusmind_anthropic"?["claude-sonnet-4-6","claude-opus-4-6","claude-sonnet-5-5","claude-opus-5-5","claude-haiku-5-5"]:f==="nexusmind_antigravity"?["gemini-2.5-flash","gemini-2.5-pro","gemini-3.8-flash","claude-opus-4-6-thinking"]:f==="nexusmind_grok"?["grok-4.5","grok-4","grok-3"]:["nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b","nvidia/nvidia/nemotron-3.5-bolt-e4b","nvidia/mistralai/mistral-large-4-1t-a52b","gpt-6.1-terra","gpt-6.2-sol"]},[M,f]);e.useEffect(()=>{C.includes(k)||_(C[0]||"")},[C,k]);const $=e.useCallback(async()=>{const[E,Y]=await Promise.all([To(a),Ya(a)]);r(E),l(Y)},[]);e.useEffect(()=>{$();const E=setInterval(()=>{$()},8e3);return()=>clearInterval(E)},[$]);const q=async(E,Y)=>{var J;s(E);try{const R=await Y();(J=o.onNotify)==null||J.call(o,{type:R.ok?"success":"error",text:R.message}),await $()}finally{s(null)}},z=async E=>{var Y;d(E);try{const J=await Ci(a,E);p(R=>({...R,[E]:J})),(Y=o.onNotify)==null||Y.call(o,{type:J.ok?"success":"error",text:J.ok?`${E} \u2192 ${J.actualModel||"OK"} (${J.provider||"router"}, hop ${J.hop}, ${J.latencyMs}ms)`:`${E} falhou: ${J.error||`HTTP ${J.status}`}`}),await $()}finally{d(null)}},I=async(E,Y)=>{var J;N(E);try{const R=await Ni(a,E,Y);(J=o.onNotify)==null||J.call(o,{type:R.ok?"success":"error",text:R.message}),await $()}finally{N(null)}},K=async(E,Y,J,R)=>{const ge=J+R;if(ge<0||ge>=Y.length)return;const oe=Y.map(te=>({model:te.model,provider:te.provider})),[be]=oe.splice(J,1);oe.splice(ge,0,be),await I(E,oe)},P=async(E,Y,J)=>{var R;if(Y.length<=1){(R=o.onNotify)==null||R.call(o,{type:"error",text:"Mantenha pelo menos 1 modelo no tier ou clique em 'Voltar p/ Auto'."});return}const ge=Y.filter((oe,be)=>be!==J).map(oe=>({model:oe.model,provider:oe.provider}));await I(E,ge)},H=async(E,Y)=>{var J;const R=h.trim()||k.trim();if(!R){(J=o.onNotify)==null||J.call(o,{type:"error",text:"Selecione ou digite um modelo para adicionar."});return}const ge=Y.filter(be=>!(be.model.toLowerCase()===R.toLowerCase()&&be.provider.toLowerCase()===f.toLowerCase())).map(be=>({model:be.model,provider:be.provider})),oe={model:R,provider:f};if(b==="last")ge.push(oe);else{const be=Math.max(0,Math.min(ge.length,Number(b)||0));ge.splice(be,0,oe)}S(""),await I(E,ge)},L=async E=>{var Y;N(E);try{const J=await hu(a,E);(Y=o.onNotify)==null||Y.call(o,{type:J.ok?"success":"error",text:J.message}),await $()}finally{N(null)}},Z=!!(n!=null&&n.online),F=n?.open_circuits||{},D=n?.open_provider_circuits||{},Q=new Set(n?.manualTierGroups||[]),V=Object.keys(F).length+Object.keys(D).length,j=Object.entries(i?.absorbed_errors||{}),ue=j.reduce((E,[,Y])=>E+Number(Y||0),0),ae=(i?.recent_events||[]).slice(0,15);return t("div",{className:"nm-lr-root"},t("style",{"data-local-router-style":"true"},Jc),t("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap",minWidth:0}},t("span",{className:"nm-pill","data-tone":Z?"ok":"err",style:{fontSize:"11px",fontWeight:600}},Z?"Online":"Offline"),t("span",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)",wordBreak:"break-all"}},uu),Z&&t("span",{className:"nm-num",style:{fontSize:"11.5px",color:"var(--nm-muted)"}},`v${n?.version||"2.0"}, PID ${n?.pid||"\u2014"}, uptime ${Zc(n?.uptime_sec)}`)),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap"}},t("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:u!==null,onClick:()=>q("start",()=>pu(a))},u==="start"?"Iniciando...":Z?"Reiniciar":"Iniciar Roteador"),Z&&t("button",{type:"button",className:"nm-btn",disabled:u!==null,onClick:()=>q("stop",()=>mu(a))},u==="stop"?"Parando...":"Parar"),t("button",{type:"button",className:"nm-btn",disabled:u!==null||!Z,onClick:()=>q("reset",()=>_i(a))},u==="reset"?"Limpando...":"Resetar Circuitos"),t("button",{type:"button",className:"nm-btn",disabled:u!==null,onClick:()=>q("register",()=>Si(a))},u==="register"?"Registrando...":"Registrar Goose e Pi"),t("button",{type:"button",className:"nm-btn",disabled:u!==null,onClick:()=>q("discover",()=>gu(a,{maxModels:80}))},u==="discover"?"Testando 4 APIs...":"Descobrir e Testar (4 APIs)"),t("button",{type:"button",className:"nm-btn",disabled:u!==null,onClick:()=>q("launchagent",()=>fu(a))},u==="launchagent"?"Instalando...":"Auto-Start macOS"),t("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:()=>void $()},"Atualizar"))),t("div",{className:"nm-kpi-grid"},t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Taxa de sucesso"),t("div",{className:"nm-kpi-val nm-num"},`${(i?.success_rate_pct??100).toFixed(1)}%`),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${i?.ok_count??0}/${i?.window_size??0} HTTP 200, ${i?.failed_count??0} falhas`)),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Recupera\xE7\xF5es em voo"),t("div",{className:"nm-kpi-val nm-num"},String(i?.hops_recovered??0)),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${ue} erro(s) upstream absorvidos`)),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Lat\xEAncia mediana (p50)"),t("div",{className:"nm-kpi-val nm-num"},i!=null&&i.p50_latency_ms?`${(i.p50_latency_ms/1e3).toFixed(2)}s`:"\u2014"),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},"Circuit breaker de lat\xEAncia ativo (60s/120s)")),t("div",{className:"nm-kpi-card"},t("span",{className:"nm-kpi-label"},"Circuitos abertos"),t("div",{className:"nm-kpi-val nm-num"},String(V)),t("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Object.keys(F).length} modelo(s), ${Object.keys(D).length} provedor(es)`))),V>0&&t("div",{className:"nm-surface",style:{padding:"12px 14px",borderColor:"var(--nm-warn-border)",display:"flex",flexDirection:"column",gap:"8px"}},t("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--nm-warn)"}},"Circuit breakers ativos (cooldown 180s)"),t("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"}},...Object.entries(D).map(([E,Y])=>t("span",{key:`prov-${E}`,className:"nm-pill nm-num","data-tone":"err",title:Y.reason},`Provedor ${E} (${Math.round(Y.remaining_sec)}s)`)),...Object.entries(F).map(([E,Y])=>t("span",{key:`mod-${E}`,className:"nm-pill nm-num","data-tone":"warn",title:Y.reason},`${Ye(E)} (${Math.round(Y.remaining_sec)}s)`)))),n?.discovery_report&&t("div",{className:"nm-surface",style:{padding:"10px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",fontSize:"11.5px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontWeight:600,color:"var(--nm-fg)"}},"Cobertura 4 APIs:"),...(n.discovery_report.apis||[]).map(E=>t("span",{key:E.provider,className:"nm-pill nm-num","data-tone":(E.approvedCount||0)>0?"ok":E.online?void 0:"err",style:{fontSize:"10.5px",display:"inline-flex",alignItems:"center",gap:"5px"}},et(e,{platform:E.platform,groupId:E.provider,size:12,hostUI:o.hostUI}),`${E.platform}: ${E.approvedCount??0} aprov. / ${E.rawCount} cat.`))),t("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${n.discovery_report.autoApprovedCount??0} auto, ${n.discovery_report.vipApprovedCount??0} VIP (${Or(n.discovery_report.updatedAt)})`)),t("div",{className:"nm-surface","data-tier-ladder-editor":"true",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"Escadas de failover por tier"),t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Clique em Editar em qualquer tier para escolher API, modelo e posi\xE7\xE3o (#1 ao \xFAltimo)")),t("div",{style:{display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},Xc.map(E=>{var Y;const J=((Y=n?.tierFallbackGroups)==null?void 0:Y[E.groupKey])||[],R=c[E.alias],ge=m===E.alias,oe=v===E.groupKey,be=Q.has(E.groupKey),te=x===E.groupKey;return t("div",{key:E.alias,style:{display:"flex",flexDirection:"column",gap:"8px",padding:"10px 12px",borderRadius:"8px",backgroundColor:"var(--surface-inset, var(--nm-inset))",border:`1px solid ${oe?"var(--nm-primary)":"var(--border-primary, var(--nm-border))"}`,minWidth:0}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px",minWidth:0}},t("div",{style:{display:"flex",flexDirection:"column",gap:"6px",minWidth:0,flex:"1 1 220px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("code",{className:"nm-mono",style:{fontSize:"12px",fontWeight:600,color:"var(--nm-fg)"}},E.alias),t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},E.label),E.badge&&t("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},E.badge),be&&t("span",{className:"nm-pill","data-tone":"ok",style:{fontSize:"10px"}},"Ordem manual")),t("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",minWidth:0}},J.length===0?t("span",{style:{fontSize:"11px",color:"var(--nm-muted)"}},"Aguardando Control Plane..."):J.slice(0,8).map((re,pe)=>{const Te=!!F[re.model.toLowerCase()],_e=!!D[re.provider.toLowerCase()],Je=Te||_e?"warn":pe===0?"ok":void 0,Qe=Ye(re.model);return t("span",{key:`${E.alias}-${re.provider}-${re.model}-${pe}`,className:"nm-pill nm-lr-pill-model","data-tone":Je,style:{fontSize:"10.5px",padding:oe?"2px 6px":void 0},title:`${re.model} (${re.provider})${Te?" \u2014 circuito modelo aberto":_e?" \u2014 circuito provedor aberto":""}`},et(e,{model:re.model,groupId:re.provider,size:12,hostUI:o.hostUI}),t("span",{className:"nm-lr-pill-text"},`#${pe+1} ${Qe}`),t("span",{style:{opacity:.72,fontSize:"9.5px",flexShrink:0}},`(${Er(re.provider)})`),oe&&t("span",{style:{display:"inline-flex",alignItems:"center",gap:"2px",marginLeft:"3px",flexShrink:0}},t("button",{type:"button",disabled:te||pe===0,onClick:()=>void K(E.groupKey,J,pe,-1),title:"Subir coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:pe===0?"default":"pointer",opacity:pe===0?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25C0"),t("button",{type:"button",disabled:te||pe===J.length-1,onClick:()=>void K(E.groupKey,J,pe,1),title:"Descer coloca\xE7\xE3o",style:{background:"transparent",border:"none",color:"inherit",cursor:pe===J.length-1?"default":"pointer",opacity:pe===J.length-1?.3:.9,padding:"0 2px",fontSize:"10px"}},"\u25B6"),t("button",{type:"button",disabled:te,onClick:()=>void P(E.groupKey,J,pe),title:"Remover deste tier",style:{background:"transparent",border:"none",color:"var(--nm-danger)",cursor:"pointer",padding:"0 2px",fontSize:"11px",fontWeight:700}},"\xD7")))}))),t("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},R&&t("span",{className:"nm-pill nm-num","data-tone":R.ok?"ok":"err",style:{fontSize:"10.5px"}},R.ok?`${Ye(R.actualModel||"OK")} (hop ${R.hop}, ${R.latencyMs}ms)`:`HTTP ${R.status||"erro"}`),be&&t("button",{type:"button",className:"nm-btn","data-variant":"ghost",disabled:te,onClick:()=>void L(E.groupKey),style:{fontSize:"10.5px",padding:"4px 8px"}},"Voltar p/ Auto"),t("button",{type:"button",className:"nm-btn","data-variant":oe?"primary":void 0,onClick:()=>y(oe?null:E.groupKey),style:{fontSize:"11px",padding:"4px 10px"}},oe?"Concluir":"Editar"),t("button",{type:"button",className:"nm-btn",disabled:!Z||ge,onClick:()=>void z(E.alias),style:{fontSize:"11px",padding:"4px 10px"}},ge?"Testando...":"Testar"))),oe&&t("div",{style:{display:"flex",flexWrap:"wrap",alignItems:"center",gap:"8px",paddingTop:"8px",borderTop:"1px dashed var(--border-primary, var(--nm-border))",minWidth:0}},t("select",{className:"nm-select",value:f,onChange:re=>g(String(re.target.value)),title:"API / Provedor",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",maxWidth:"100%"}},$l.map(re=>t("option",{key:re.id,value:re.id},re.label))),t("select",{className:"nm-select",value:k,onChange:re=>_(String(re.target.value)),title:"Modelo do cat\xE1logo desta API",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 180px",minWidth:0,maxWidth:"100%"}},C.map(re=>t("option",{key:re,value:re},re))),t("input",{type:"text",className:"nm-input",placeholder:"ou digite ID exato do modelo...",value:h,onChange:re=>S(String(re.target.value)),style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px",flex:"1 1 160px",minWidth:0,maxWidth:"100%"}}),t("select",{className:"nm-select",value:b,onChange:re=>w(String(re.target.value)),title:"Posi\xE7\xE3o na escada",style:{backgroundColor:"var(--bg-panel, var(--nm-surface))",border:"1px solid var(--border-primary, var(--nm-border))",color:"var(--text-primary, var(--nm-fg))",borderRadius:"6px",padding:"5px 8px",fontSize:"11.5px"}},[{v:"0",label:"#1 (Primeiro)"},...Array.from({length:Math.max(4,J.length)},(re,pe)=>({v:String(pe+1),label:`#${pe+2}`})),{v:"last",label:"\xDAltimo"}].map(re=>t("option",{key:re.v,value:re.v},re.label))),t("button",{type:"button",className:"nm-btn","data-variant":"primary",disabled:te,onClick:()=>void H(E.groupKey,J),style:{fontSize:"11px",padding:"5px 12px"}},te?"Salvando...":"+ Adicionar na Posi\xE7\xE3o")))}))),t("div",{className:"nm-surface",style:{padding:"12px 14px",display:"flex",flexDirection:"column",gap:"8px",minWidth:0}},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--nm-fg)"}},"\xDAltimas requisi\xE7\xF5es no roteador"),j.length>0&&t("span",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`Erros absorvidos: ${j.slice(0,3).map(([E,Y])=>`${E} (${Y}\xD7)`).join(", ")}`)),ae.length===0?t("div",{style:{fontSize:"12px",color:"var(--nm-muted)",padding:"12px 0"}},"Nenhuma requisi\xE7\xE3o registrada ainda em router-telemetry.jsonl."):t(e.Fragment,null,t("div",{className:"nm-lr-table-wrap"},t("table",{className:"nm-lr-table"},t("colgroup",null,t("col",{style:{width:"11%"}}),t("col",{style:{width:"17%"}}),t("col",{style:{width:"30%"}}),t("col",{style:{width:"14%"}}),t("col",{style:{width:"10%"}}),t("col",{style:{width:"8%"}}),t("col",{style:{width:"10%"}})),t("thead",null,t("tr",null,t("th",null,"Hora"),t("th",null,"Tier"),t("th",null,"Modelo real"),t("th",null,"Provedor"),t("th",null,"Hop"),t("th",null,"Estado"),t("th",{className:"nm-lr-num"},"Lat\xEAncia"))),t("tbody",null,ae.map((E,Y)=>t("tr",{key:`${E.ts}-${Y}`},t("td",{className:"nm-num",style:{color:"var(--nm-muted)"}},Or(E.ts)),t("td",{className:"nm-mono",style:{color:"var(--nm-fg)"},title:E.requested_model},E.requested_model),t("td",{title:E.actual_model||"\u2014"},t("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},E.actual_model&&et(e,{model:E.actual_model,groupId:E.provider||void 0,size:13,hostUI:o.hostUI}),t("span",{style:{overflow:"hidden",textOverflow:"ellipsis",color:"var(--nm-fg-secondary)"}},E.actual_model?Ye(E.actual_model):"\u2014"))),t("td",{style:{color:"var(--nm-muted)"}},Er(E.provider)),t("td",null,t("span",{className:"nm-pill nm-num","data-tone":E.hop>0?"warn":"ok",style:{fontSize:"10.5px"}},E.sticky_attempt&&E.sticky_attempt>0?`sticky #${E.sticky_attempt}`:`hop ${E.hop}`)),t("td",null,t("span",{className:"nm-pill nm-num","data-tone":E.status===200?"ok":"err",style:{fontSize:"10.5px"}},String(E.status))),t("td",{className:"nm-lr-num",style:{color:"var(--nm-muted)"}},`${E.latency_ms}ms`)))))),t("div",{className:"nm-lr-cards"},ae.map((E,Y)=>t("div",{key:`card-${E.ts}-${Y}`,className:"nm-lr-card"},t("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"8px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"6px",minWidth:0}},E.actual_model&&et(e,{model:E.actual_model,groupId:E.provider||void 0,size:14,hostUI:o.hostUI}),t("span",{style:{fontSize:"12px",fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:E.actual_model||E.requested_model},E.actual_model?Ye(E.actual_model):E.requested_model)),t("span",{className:"nm-pill nm-num","data-tone":E.status===200?"ok":"err",style:{fontSize:"10px"}},String(E.status))),t("div",{style:{display:"flex",justifyContent:"space-between",gap:"8px",fontSize:"11px",color:"var(--nm-muted)",flexWrap:"wrap"}},t("span",{className:"nm-mono"},E.requested_model),t("span",{className:"nm-num"},`${Er(E.provider)} / hop ${E.hop} / ${E.latency_ms}ms / ${Or(E.ts)}`))))))))}}const Tl="https://nexusmind.digital/api/v1",Il="nexusmind_channel_monitor_v2_cache:",Ll=[{value:"90m",label:"90 min"},{value:"24h",label:"24 h"},{value:"7d",label:"7 dias"},{value:"30d",label:"30 dias"}];function Ra(a,e){const t=new URLSearchParams;if(a!=null&&a.range&&t.set("range",a.range),a!=null&&a.platforms&&a.platforms.length>0){const n=a.platforms.map(r=>r.trim()).filter(Boolean);n.length>0&&t.set("platform",n.join(","))}if(a!=null&&a.models&&a.models.length>0){const n=a.models.map(r=>r.trim()).filter(Boolean);n.length>0&&t.set("model",n.join(","))}if(a!=null&&a.group_ids&&a.group_ids.length>0){const n=a.group_ids.filter(r=>Number.isInteger(r)&&r>0);n.length>0&&t.set("group_id",n.join(","))}e&&t.set("group_by",e);const o=t.toString();return o?`?${o}`:""}function Yc(a){var e,t;try{const o=(t=(e=globalThis?.localStorage)==null?void 0:e.getItem)==null?void 0:t.call(e,a);if(!o)return null;const n=JSON.parse(o);return n&&typeof n=="object"&&"data"in n&&typeof n.fetched_at=="string"?n:null}catch{return null}}function ep(a,e,t){var o,n;try{(n=(o=globalThis?.localStorage)==null?void 0:o.setItem)==null||n.call(o,a,JSON.stringify({data:e,fetched_at:t}))}catch{}}function tp(a){if(!a||!a.trim())return{ok:!1,error:"Resposta vazia do gateway"};let e;try{e=JSON.parse(a)}catch{return{ok:!1,error:"JSON inv\xE1lido retornado pelo gateway"}}if(e&&typeof e=="object"&&"code"in e){if(e.code!==0){const t=e.message||e.reason||`Erro API (code=${e.code})`;return{ok:!1,error:String(t)}}return{ok:!0,data:e.data}}return{ok:!0,data:e}}async function wo(a,e,t,o,n,r){var i;const l=(r!=null&&r.now?r.now():new Date).toISOString(),u=`${(r?.baseUrl||Tl).replace(/\/+$/,"")}/channel-monitor-v2/${t}${o}`,s=r?.useCache!==!1,c=`${Il}${t}${o}`,p=(v,y)=>{if(s){const f=Yc(c);if(f&&f.data!==null&&f.data!==void 0)return{status:"stale",data:f.data,fetched_at:f.fetched_at,http_status:y,error:v,source:"cache"}}return{status:"error",data:null,fetched_at:l,http_status:y,error:v,source:"none"}},m=String(e||"").trim();if(!m)return p("Token de autentica\xE7\xE3o ausente");const d=a?.host;if(!d||typeof d.request!="function")return p("ctx.host.request indispon\xEDvel neste runtime");try{const v=await d.request({url:u,method:"GET",headers:{Authorization:`Bearer ${m}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindQualityV2"},timeoutMs:r?.timeoutMs??12e3}),y=Number(v?.status||0),f=typeof v?.body=="string"?v.body:"";if(y<200||y>=300){let _=`HTTP ${y||"ERR"}`;try{const h=f?JSON.parse(f):null,S=h?.message||((i=h?.error)==null?void 0:i.message)||h?.reason;S&&(_=`HTTP ${y}: ${String(S)}`)}catch{}return p(_,y||void 0)}const g=tp(f);if(!g.ok)return p(g.error,y);const k=g.data;return k==null||n(k)?{status:"empty",data:k??null,fetched_at:l,http_status:y,source:"channel-monitor-v2"}:(s&&ep(c,k,l),{status:"live",data:k,fetched_at:l,http_status:y,source:"channel-monitor-v2"})}catch(v){const y=v!=null&&v.message?String(v.message):String(v||"Falha de rede");return p(y)}}function ap(a){var e,t,o,n,r,i;if(!a||typeof a!="object")return!0;const l=Array.isArray(a.trend)&&a.trend.length>0,u=a.metrics,s=typeof u?.success_rate=="number"&&(u.success_rate>0||typeof u.error_rate=="number"&&u.error_rate>0),c=((e=u?.ttft)==null?void 0:e.p50_ms)!==null&&((t=u?.ttft)==null?void 0:t.p50_ms)!==void 0||((o=u?.duration)==null?void 0:o.p50_ms)!==null&&((n=u?.duration)==null?void 0:n.p50_ms)!==void 0,p=((r=a.health)==null?void 0:r.score)!==null&&((i=a.health)==null?void 0:i.score)!==void 0;return!l&&!s&&!c&&!p}async function El(a,e,t,o){const n=Ra(t);return wo(a,e,"dimensions",n,r=>(!Array.isArray(r?.platforms)||r.platforms.length===0)&&(!Array.isArray(r?.groups)||r.groups.length===0)&&(!Array.isArray(r?.models)||r.models.length===0),o)}async function Ol(a,e,t,o){const n=Ra(t);return wo(a,e,"snapshot",n,ap,o)}async function Fr(a,e,t,o){const n=Ra(t);return wo(a,e,"models",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Fl(a,e,t,o="platform_model",n){const r=Ra(t,o);return wo(a,e,"matrix",r,i=>!Array.isArray(i?.items)||i.items.length===0,n)}async function Dl(a,e,t,o){const n=Ra(t);return wo(a,e,"errors",n,r=>!Array.isArray(r?.items)||r.items.length===0,o)}async function Dr(a,e,t,o="platform_model",n){if(Uo(e)){const c={status:"empty",data:null,fetched_at:(n!=null&&n.now?n.now():new Date).toISOString(),source:"none"};return{dimensions:c,snapshot:c,models:c,matrix:c,errors:c}}const[r,i,l,u,s]=await Promise.all([El(a,e,t,n),Ol(a,e,t,n),Fr(a,e,t,n),Fl(a,e,t,o,n),Dl(a,e,t,n)]);return{dimensions:r,snapshot:i,models:l,matrix:u,errors:s}}function sa(a){if(typeof a!="number"||!Number.isFinite(a))return null;const e=a<=1&&a>=0?a*100:a;return Math.max(0,Math.min(100,e))}function qr(a){const e=sa(a);return e===null?"\u2014":`${e.toFixed(1)}%`}function Ur(a){const e=sa(a);return e===null?"\u2014":`${e.toFixed(2)}%`}function Mt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":a>=1e3?`${(a/1e3).toFixed(2)}s`:`${Math.round(a)}ms`}function ln(a,e=Date.now()){if(!a)return"\u2014";const t=Date.parse(a);if(!Number.isFinite(t))return"\u2014";const o=Math.max(0,Math.floor((e-t)/1e3));if(o<10)return"agora";if(o<60)return`h\xE1 ${o}s`;const n=Math.floor(o/60);if(n<60)return`h\xE1 ${n}min`;const r=Math.floor(n/60);return r<24?`h\xE1 ${r}h`:`h\xE1 ${Math.floor(r/24)}d`}function ql(a,e){var t,o,n,r,i,l;const u=e||{},s=new Map;for(const[m,d]of Object.entries(u))d&&d.model&&(s.set(m.toLowerCase(),d),s.set(d.model.toLowerCase(),d));const c=new Set,p=[];for(const m of a||[]){if(!(m!=null&&m.model))continue;const d=u[m.model]||s.get(m.model.toLowerCase())||null;d!=null&&d.model&&c.add(d.model.toLowerCase());const v=m.metrics,y=typeof v?.success_rate=="number"&&(v.success_rate>0||typeof v.error_rate=="number"&&v.error_rate>0||v.request_count>0);p.push({key:`${m.platform||"unknown"}::${m.model}`,platform:m.platform||"\u2014",model:m.model,availabilityPct:y?sa(v.success_rate):null,errorRatePct:y?sa(v.error_rate):null,ttftP50Ms:typeof((t=v?.ttft)==null?void 0:t.p50_ms)=="number"?v.ttft.p50_ms:null,ttftP95Ms:typeof((o=v?.ttft)==null?void 0:o.p95_ms)=="number"?v.ttft.p95_ms:null,durationP50Ms:typeof((n=v?.duration)==null?void 0:n.p50_ms)=="number"?v.duration.p50_ms:null,durationP95Ms:typeof((r=v?.duration)==null?void 0:r.p95_ms)=="number"?v.duration.p95_ms:null,healthBand:((i=m.health)==null?void 0:i.overall)||"unknown",healthScore:typeof((l=m.health)==null?void 0:l.score)=="number"?m.health.score:null,hasGatewayData:!0,bench:d})}for(const m of Object.values(u))m!=null&&m.model&&(c.has(m.model.toLowerCase())||p.push({key:`bench::${m.model}`,platform:m.group?m.group.replace(/^nexusmind_/,""):"local",model:m.model,availabilityPct:null,errorRatePct:null,ttftP50Ms:null,ttftP95Ms:null,durationP50Ms:null,durationP95Ms:null,healthBand:"unknown",healthScore:null,hasGatewayData:!1,bench:m}));return p}function Ul(a){const e=a.platform||"unknown";return a.group_name?`${e} \xB7 ${a.group_name}`:a.group_id?`${e} #${a.group_id}`:e}function Rl(a){const e=new Set,t=new Set,o={};for(const n of a?.items||[]){const r=Ul(n),i=n.model||"(todos)";e.add(r),t.add(i),o[r]||(o[r]={}),o[r][i]=n}return{channels:Array.from(e).sort((n,r)=>n.localeCompare(r)),models:Array.from(t).sort((n,r)=>n.localeCompare(r)),cells:o}}const Bt={ok:"#22c55e",warn:"#f59e0b",error:"#ef4444"};function Ba(a){const e=String(a||"").toLowerCase();return e==="healthy"||e==="ok"?"ok":e==="warning"||e==="degraded"?"warn":e==="critical"||e==="error"?"error":"neutral"}function Rr(a){const e=String(a||"").toLowerCase();return e==="healthy"||e==="ok"?"Saud\xE1vel":e==="warning"||e==="degraded"?"Alerta":e==="critical"||e==="error"?"Cr\xEDtico":"Sem amostra"}function op(a){return a==="live"?"ok":a==="stale"?"warn":a==="error"?"error":"neutral"}function np(a){return a==="live"?"Ao vivo":a==="stale"?"Desatualizado":a==="error"?"Erro":"Sem dados"}function dn(a){return a==="ok"?Bt.ok:a==="warn"?Bt.warn:a==="error"?Bt.error:"var(--text-secondary)"}const _o={backgroundColor:"var(--bg-panel)",border:"1px solid var(--border-primary)",borderRadius:"16px",padding:"12px 14px",fontFamily:"inherit"},_a={fontVariantNumeric:"tabular-nums",fontFamily:"inherit"};function rp(a){if(!a)return{status:"empty",fetched_at:null};const e=[a.models,a.snapshot,a.matrix,a.errors],t=e.find(r=>r.status==="live");if(t)return{status:"live",fetched_at:t.fetched_at,http_status:t.http_status};const o=e.find(r=>r.status==="stale");if(o)return{status:"stale",fetched_at:o.fetched_at,error:o.error,http_status:o.http_status};const n=e.find(r=>r.status==="error");return n?{status:"error",fetched_at:n.fetched_at,error:n.error,http_status:n.http_status}:{status:"empty",fetched_at:a.models.fetched_at||a.snapshot.fetched_at}}function Bl(a){const e=a.react,t=e.createElement;function o(s){const c=dn(s.tone);return t("span",{title:s.title,style:{display:"inline-flex",alignItems:"center",gap:"5px",padding:"2px 8px",borderRadius:"999px",fontSize:"11px",fontWeight:600,lineHeight:"16px",color:c,backgroundColor:"var(--affordance-subtle)",border:`1px solid ${s.tone==="neutral"?"var(--border-primary)":c}`,whiteSpace:"nowrap",..._a}},t("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:c,flexShrink:0}}),s.label)}function n(s){const{aggStatus:c}=s,p=op(c.status);return t("div",{"data-quality-status-bar":"true",className:"ui-card",style:{..._o,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"}},"Qualidade do gateway"),t(o,{tone:p,label:np(c.status),title:c.error||"Fonte: /api/v1/channel-monitor-v2"}),t("span",{"data-quality-summary-meta":"true",title:"Fonte: /api/v1/channel-monitor-v2",style:{fontSize:"11.5px",color:"var(--text-secondary)",..._a}},`${s.measuredCount} ${s.measuredCount===1?"modelo medido":"modelos medidos"}, \xFAltima medi\xE7\xE3o ${s.lastMeasuredIso?ln(s.lastMeasuredIso):"nunca"}, ${s.approvedCount} aprovados e ${s.rejectedCount} reprovados`)),t("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},t("div",{role:"group","aria-label":"Per\xEDodo",style:{display:"inline-flex",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",borderRadius:"8px",padding:"2px",gap:"2px"}},Ll.map(m=>{const d=s.range===m.value;return t("button",{key:m.value,type:"button","data-range":m.value,"data-active":d?"true":"false",onClick:()=>s.onChangeRange(m.value),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:d?600:500,padding:"4px 8px",borderRadius:"6px",border:"none",cursor:"pointer",whiteSpace:"nowrap",backgroundColor:d?"var(--affordance-selected)":"transparent",color:d?"var(--text-primary)":"var(--text-secondary)"}},m.label)})),s.platforms.length>0&&t("select",{"aria-label":"Filtrar plataforma",value:s.platform,onChange:m=>s.onChangePlatform(String(m.target.value)),style:{fontFamily:"inherit",fontSize:"11px",padding:"5px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-primary)",border:"1px solid var(--border-primary)"}},t("option",{value:"all"},"Todas plataformas"),s.platforms.map(m=>t("option",{key:m.value,value:m.value},m.label||m.value))),t("button",{type:"button","data-quality-measure-now":"true",disabled:s.measuring||s.loading,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"11.5px",fontWeight:600,padding:"5px 11px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring||s.loading?"not-allowed":"pointer",opacity:s.measuring||s.loading?.65:1,whiteSpace:"nowrap"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora"),t("button",{type:"button",disabled:s.loading||s.measuring,onClick:s.onRefresh,style:{fontFamily:"inherit",fontSize:"11px",fontWeight:500,padding:"5px 10px",borderRadius:"8px",border:"1px solid var(--border-primary)",backgroundColor:"var(--affordance-subtle)",color:"var(--text-primary)",cursor:s.loading||s.measuring?"not-allowed":"pointer"}},s.loading?"Atualizando...":"Atualizar"))),c.error&&t("div",{"data-quality-error-banner":"true",style:{fontSize:"11.5px",color:c.status==="stale"?Bt.warn:Bt.error,backgroundColor:"var(--surface-inset)",border:`1px solid ${c.status==="stale"?Bt.warn:Bt.error}`,borderRadius:"8px",padding:"7px 10px"}},c.status==="stale"?`Exibindo \xFAltimo snapshot em cache (${ln(c.fetched_at)}) \u2014 falha ao atualizar: ${c.error}`:`N\xE3o foi poss\xEDvel carregar channel-monitor-v2: ${c.error}`))}function r(s){var c,p,m,d,v,y,f,g,k;const _=(c=s.snapshot)==null?void 0:c.data,h=_?.metrics,S=_?.health,b=!!h&&typeof h?.success_rate=="number"&&(h.success_rate>0||typeof h.error_rate=="number"&&h.error_rate>0||h.request_count>0),w=[{label:"Disponibilidade",value:b?qr(h?.success_rate):"\u2014",sub:b?`Erro: ${Ur(h?.error_rate)}`:"Sem amostras no per\xEDodo",tone:Ba(S?.error_rate)},{label:"TTFT p50 / p95",value:h?`${Mt((p=h.ttft)==null?void 0:p.p50_ms)} / ${Mt((m=h.ttft)==null?void 0:m.p95_ms)}`:"\u2014",sub:((d=h?.ttft)==null?void 0:d.avg_ms)!==null&&((v=h?.ttft)==null?void 0:v.avg_ms)!==void 0?`M\xE9dia: ${Mt(h.ttft.avg_ms)}`:"Primeiro token",tone:Ba(S?.ttft)},{label:"Dura\xE7\xE3o p50 / p95",value:h?`${Mt((y=h.duration)==null?void 0:y.p50_ms)} / ${Mt((f=h.duration)==null?void 0:f.p95_ms)}`:"\u2014",sub:((g=h?.duration)==null?void 0:g.avg_ms)!==null&&((k=h?.duration)==null?void 0:k.avg_ms)!==void 0?`M\xE9dia: ${Mt(h.duration.avg_ms)}`:"Resposta completa"},{label:"Sa\xFAde geral",value:typeof S?.score=="number"?`${Math.round(S.score)}/100`:Rr(S?.overall),sub:_!=null&&_.coverage&&typeof _.coverage.aggregation_lag_seconds=="number"?`Atraso de agrega\xE7\xE3o: ${_.coverage.aggregation_lag_seconds}s`:"Monitor de canais",tone:Ba(S?.overall)}];return t("div",{"data-quality-kpi-strip":"true",style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",gap:"12px"}},w.map(x=>t("div",{key:x.label,className:"ui-card",style:{..._o,borderLeft:x.tone&&x.tone!=="neutral"?`3px solid ${dn(x.tone)}`:"1px solid var(--border-primary)",display:"flex",flexDirection:"column",gap:"4px"}},t("span",{style:{display:"inline-flex",alignItems:"center",gap:"6px",fontSize:"11.5px",fontWeight:500,color:"var(--text-secondary)"}},x.tone&&x.tone!=="neutral"?t("span",{style:{width:"6px",height:"6px",borderRadius:"50%",backgroundColor:dn(x.tone),flexShrink:0}}):null,x.label),t("div",{style:{fontSize:"17px",fontWeight:700,color:"var(--text-primary)",..._a}},x.value),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)",..._a}},x.sub))))}function i(s){return t("div",{"data-quality-models-table":"true",className:"ui-card",style:{..._o,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Modelos (${s.rows.length})`),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Disponibilidade e lat\xEAncia do gateway com benchmark local de tool-calling")),s.rows.length===0?t("div",{"data-quality-empty-state":"true",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"24px 16px",borderRadius:"12px",backgroundColor:"var(--surface-inset)",border:"1px dashed var(--border-primary)",textAlign:"center"}},t("span",{style:{fontSize:"13px",fontWeight:500,color:"var(--text-primary)"}},"Nenhuma medi\xE7\xE3o ainda. Medir agora leva ~1 min."),t("button",{type:"button","data-quality-empty-measure":"true",disabled:s.measuring,onClick:s.onMeasureNow,style:{fontFamily:"inherit",fontSize:"12px",fontWeight:600,padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--affordance-accent-prominent, var(--border-primary))",backgroundColor:"var(--affordance-accent-prominent, var(--affordance-selected))",color:"var(--text-on-accent, var(--text-primary))",cursor:s.measuring?"not-allowed":"pointer"}},s.measuring?s.measureProgress||"Medindo...":"Medir agora")):t("div",{style:{overflowX:"auto"}},t("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:"12px",..._a}},t("thead",null,t("tr",{style:{textAlign:"left",color:"var(--text-secondary)",borderBottom:"1px solid var(--border-primary)"}},["Modelo","Canal","Score","Disponibilidade","TTFT p50 / p95","Dura\xE7\xE3o p50 / p95","Erros","Tool-calling"].map(c=>t("th",{key:c,style:{padding:"7px 8px",fontWeight:600,fontSize:"11px",whiteSpace:"nowrap"}},c)))),t("tbody",null,s.rows.map(c=>{const p=Ba(c.healthBand),m=c.bench,d=m?m.toolCallOk&&m.online?"ok":m.online?"warn":"error":"neutral",v=m?m.toolCallOk?`OK (${m.qualityScore}/100)`:`Falha (${m.qualityScore}/100)`:"Sem bench",y=typeof m?.qualityScore=="number"?Math.max(0,Math.min(100,Math.round(m.qualityScore))):typeof c.healthScore=="number"?Math.max(0,Math.min(100,Math.round(c.healthScore))):typeof c.availabilityPct=="number"?Math.max(0,Math.min(100,Math.round(c.availabilityPct))):null,f=y===null?"neutral":y>=80?"ok":y>=50?"warn":"error";return t("tr",{key:c.key,style:{borderBottom:"1px solid var(--border-primary)"}},t("td",{style:{padding:"8px",fontWeight:500,color:"var(--text-primary)",whiteSpace:"nowrap"}},c.model),t("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},c.platform||"\u2014"),t("td",{style:{padding:"8px",whiteSpace:"nowrap",minWidth:"116px"}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},ka(e,{pct:y??0,minVisiblePct:y!==null&&y>0?4:0,tone:f==="error"?"danger":f,style:{width:"64px",flexShrink:0},dataAttrs:{"data-quality-score-bar":"true"}}),t("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-primary)"}},y!==null?`${y}`:"\u2014"))),t("td",{style:{padding:"8px",whiteSpace:"nowrap"}},t("div",{style:{display:"inline-flex",alignItems:"center",gap:"6px"}},t("span",{style:{fontWeight:600,color:"var(--text-primary)"}},c.availabilityPct!==null?`${c.availabilityPct.toFixed(1)}%`:"\u2014"),c.hasGatewayData&&t(o,{tone:p,label:c.healthScore!==null?`${Math.round(c.healthScore)}`:Rr(c.healthBand)}))),t("td",{style:{padding:"8px",color:"var(--text-primary)",whiteSpace:"nowrap"}},`${Mt(c.ttftP50Ms)} / ${Mt(c.ttftP95Ms)}`),t("td",{style:{padding:"8px",color:"var(--text-secondary)",whiteSpace:"nowrap"}},`${Mt(c.durationP50Ms)} / ${Mt(c.durationP95Ms)}`),t("td",{style:{padding:"8px",color:c.errorRatePct!==null&&c.errorRatePct>=5?Bt.error:c.errorRatePct!==null&&c.errorRatePct>0?Bt.warn:"var(--text-secondary)",whiteSpace:"nowrap"}},c.errorRatePct!==null?`${c.errorRatePct.toFixed(2)}%`:"\u2014"),t("td",{style:{padding:"8px",whiteSpace:"nowrap"}},t(o,{tone:d,label:v,title:m?`${m.errorMsg||"Tool-calling verificado"} (${ln(m.testedAt)})`:"Execute o benchmark local na aba Ranking ou Autopiloto"})))})))))}function l(s){var c;const p=Rl((c=s.matrixState)==null?void 0:c.data);return t("div",{"data-quality-matrix":"true",className:"ui-card",style:{..._o,display:"flex",flexDirection:"column",gap:"10px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},"Matriz Canal \xD7 Modelo"),t("div",{style:{display:"inline-flex",gap:"4px"}},[{id:"platform_model",label:"Plataforma \xD7 Modelo"},{id:"platform_group_model",label:"Canal/Grupo \xD7 Modelo"}].map(m=>{const d=s.groupBy===m.id;return t("button",{key:m.id,type:"button",onClick:()=>s.onChangeGroupBy(m.id),style:{fontFamily:"inherit",fontSize:"11px",fontWeight:d?600:500,padding:"4px 8px",borderRadius:"6px",border:"1px solid var(--border-primary)",backgroundColor:d?"var(--affordance-selected)":"transparent",color:d?"var(--text-primary)":"var(--text-secondary)",cursor:"pointer"}},m.label)}))),p.channels.length===0||p.models.length===0?t("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"10px 0"}},"Sem combina\xE7\xF5es canal \xD7 modelo registradas neste per\xEDodo."):t("div",{style:{overflowX:"auto"}},t("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"4px",fontSize:"11.5px",..._a}},t("thead",null,t("tr",null,t("th",{style:{textAlign:"left",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600}},"Canal"),p.models.map(m=>t("th",{key:m,style:{textAlign:"center",padding:"6px 8px",color:"var(--text-secondary)",fontWeight:600,whiteSpace:"nowrap"}},m)))),t("tbody",null,p.channels.map(m=>t("tr",{key:m},t("td",{style:{padding:"6px 8px",fontWeight:600,color:"var(--text-primary)",whiteSpace:"nowrap"}},m),p.models.map(d=>{var v,y,f,g,k,_,h,S;const b=(v=p.cells[m])==null?void 0:v[d];if(!b)return t("td",{key:`${m}::${d}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",color:"var(--text-secondary)"}},"\u2014");const w=Ba((y=b.health)==null?void 0:y.overall),x=w==="neutral"?"var(--border-primary)":dn(w);return t("td",{key:`${m}::${d}`,title:`${m} / ${d} \u2014 Sa\xFAde: ${Rr((f=b.health)==null?void 0:f.overall)}`,style:{textAlign:"center",padding:"6px 8px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:`1px solid ${x}`,whiteSpace:"nowrap"}},t("div",{style:{fontWeight:600,color:"var(--text-primary)"}},qr((g=b.metrics)==null?void 0:g.success_rate)),t("div",{style:{fontSize:"10.5px",color:"var(--text-secondary)"}},`p50 ${Mt(((_=(k=b.metrics)==null?void 0:k.ttft)==null?void 0:_.p50_ms)??((S=(h=b.metrics)==null?void 0:h.duration)==null?void 0:S.p50_ms))}`))})))))))}function u(s){var c,p;const m=((p=(c=s.errorsState)==null?void 0:c.data)==null?void 0:p.items)||[];return t("div",{"data-quality-errors":"true",className:"ui-card",style:{..._o,display:"flex",flexDirection:"column",gap:"8px"}},t("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"6px"}},t("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"}},`Erros recentes (${m.length})`),t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},"Taxonomia do monitor de canais")),m.length===0?t("div",{style:{fontSize:"12px",color:"var(--text-secondary)",padding:"8px 0"}},"Nenhum erro registrado no per\xEDodo."):t("div",{style:{display:"flex",flexDirection:"column",gap:"6px"}},m.map(d=>t("div",{key:d.category,style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"7px 10px",borderRadius:"8px",backgroundColor:"var(--surface-inset)",border:"1px solid var(--border-primary)",opacity:d.ignored?.65:1,..._a}},t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)"}},d.category),d.ignored&&t(o,{tone:"neutral",label:"Ignorado no score"}),d.details&&d.details.length>0&&t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},d.details.slice(0,2).map(v=>[v.platform,v.model,v.status_code?`HTTP ${v.status_code}`:null].filter(Boolean).join(" \u2014 ")).filter(Boolean).join(", "))),t("div",{style:{display:"flex",alignItems:"center",gap:"8px"}},d.count>0&&t("span",{style:{fontSize:"11px",color:"var(--text-secondary)"}},`${d.count}\xD7`),t("span",{style:{fontSize:"12px",fontWeight:600,color:d.ignored?"var(--text-secondary)":Bt.error}},Ur(d.rate)))))))}return function(s){const[c,p]=e.useState("24h"),[m,d]=e.useState("all"),[v,y]=e.useState("platform_model"),[f,g]=e.useState(!1),[k,_]=e.useState(!1),[h,S]=e.useState(null),[b,w]=e.useState(()=>s.initialBundle??null),x=e.useCallback(async()=>{if(!(s.initialBundle&&!s.token&&!s.loadToken)){g(!0);try{let z=String(s.token||"").trim();!z&&typeof s.loadToken=="function"&&(z=String(await s.loadToken()||"").trim());const I={range:c,...m!=="all"?{platforms:[m]}:{}},K=await Dr(a,z,I,v);w(K)}finally{g(!1)}}},[c,m,v,s.token]),N=e.useCallback(async()=>{if(!k){_(!0),S("Medindo...");try{typeof s.onMeasureNow=="function"&&await s.onMeasureNow(z=>S(z)),await x()}finally{_(!1),S(null)}}},[k,s.onMeasureNow,x]);e.useEffect(()=>{s.initialBundle||x()},[x,s.initialBundle]);const M=e.useMemo(()=>{var z,I,K,P;const H=((I=(z=b?.dimensions)==null?void 0:z.data)==null?void 0:I.platforms)||[];return H.length>0?H.map(L=>({value:L.value,label:L.label||L.value})):Array.from(new Set((((P=(K=b?.models)==null?void 0:K.data)==null?void 0:P.items)||[]).map(L=>L.platform).filter(Boolean))).map(L=>({value:L,label:L}))},[b]),C=e.useMemo(()=>{var z,I;return ql((I=(z=b?.models)==null?void 0:z.data)==null?void 0:I.items,s.qualityBench)},[b,s.qualityBench]),$=e.useMemo(()=>rp(b),[b]),q=e.useMemo(()=>{let z=0,I=0,K=0,P=$.fetched_at||null;if(P){const H=Date.parse(P);Number.isFinite(H)&&(K=H)}for(const H of C){const L=H.bench;if(L!=null&&L.testedAt){const Z=Date.parse(L.testedAt);Number.isFinite(Z)&&Z>K&&(K=Z,P=L.testedAt)}if(L)L.online&&L.toolCallOk?z+=1:I+=1;else{const Z=Ba(H.healthBand);Z==="ok"?z+=1:Z==="error"&&(I+=1)}}return{measuredCount:C.length,approvedCount:z,rejectedCount:I,lastMeasuredIso:P}},[C,$.fetched_at]);return t("div",{"data-quality-tab":"true",style:{display:"flex",flexDirection:"column",gap:"12px",fontFamily:"inherit"}},t(n,{range:c,onChangeRange:p,platform:m,platforms:M,onChangePlatform:d,loading:f,measuring:k,measureProgress:h,onMeasureNow:()=>void N(),onRefresh:()=>void x(),aggStatus:$,measuredCount:q.measuredCount,approvedCount:q.approvedCount,rejectedCount:q.rejectedCount,lastMeasuredIso:q.lastMeasuredIso}),t(r,{snapshot:b?.snapshot??null}),t(i,{rows:C,modelsState:b?.models??null,measuring:k,measureProgress:h,onMeasureNow:()=>void N()}),t(l,{matrixState:b?.matrix??null,groupBy:v,onChangeGroupBy:y}),t(u,{errorsState:b?.errors??null}))}}const un=[{id:"ranking",label:"Ranking",title:"Ranking de modelos",description:"Compara disponibilidade, lat\xEAncia, custo e qualidade dos modelos dispon\xEDveis para escolha autom\xE1tica."},{id:"router",label:"Roteador local",title:"Roteador local",description:"Gerencia os tiers locais, cobertura das APIs, circuit breakers e registros recentes de failover."},{id:"autopilot",label:"Autopiloto e VIP",title:"Autopiloto e VIP",description:"Controla a troca autom\xE1tica em caso de falha, prote\xE7\xE3o priorit\xE1ria dos agentes VIP e quarentenas ativas."}];function jl(a,e){var t;const o=a.createElement,n=(t=e.hostUI)==null?void 0:t.Tabs,r=Number(e.quarantinesCount),i=Number.isFinite(r)&&r>0?Math.trunc(r):0,l=un.map(s=>({value:s.id,label:s.id==="autopilot"&&i>0?`${s.label} (${i})`:s.label})),u={display:"flex",alignItems:"center",flexWrap:"nowrap",overflowX:"auto",maxWidth:"100%"};return typeof n=="function"?o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"true",style:u},o(n,{value:e.active,items:l,label:"Subse\xE7\xF5es de Roteamento",onValueChange:e.onChange,variant:"segmented"})):o("div",{className:"nm-routing-subnav","data-testid":"routing-subnav","data-host-ui-segmented":"false",style:u},o("div",{className:"nm-segmented",role:"tablist","aria-label":"Subse\xE7\xF5es de Roteamento",style:{display:"inline-flex",flexWrap:"nowrap",whiteSpace:"nowrap",flexShrink:0}},l.map(s=>{const c=e.active===s.value;return o("button",{key:s.value,type:"button",role:"tab",className:"nm-seg-btn","aria-selected":c?"true":"false","data-active":c?"true":"false",onClick:()=>e.onChange(s.value),style:{display:"inline-flex",alignItems:"center",height:"28px",fontFamily:"inherit",fontSize:"12px",lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}},s.label)})))}function Kl(a){const e=a.react,t=e.createElement;return function(o){const[n,r]=e.useState(o.initialSubsection??"ranking"),i=un.find(u=>u.id===n)??un[0],l=n==="router"?o.routerElement:n==="autopilot"?o.autopilotElement:o.rankingElement;return t("section",{className:"nm-routing-tab","data-testid":"routing-tab","data-active-subsection":n,style:{display:"flex",flexDirection:"column",gap:"14px",minWidth:0,maxWidth:"100%"}},jl(e,{active:n,onChange:r,quarantinesCount:o.quarantinesCount,hostUI:o.hostUI}),t("header",{className:"nm-routing-sub-header","data-testid":"routing-subsection-header",style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h3",{"data-testid":"routing-subsection-title",style:{margin:0,fontSize:"15px",fontWeight:600,lineHeight:"20px",color:"var(--text-primary, var(--nm-fg))"}},i.title),t("p",{"data-testid":"routing-subsection-description",style:{margin:0,fontSize:"12.5px",lineHeight:"18px",color:"var(--text-secondary, var(--nm-muted))"}},i.description)),l)}}const Wl="overview_snapshot_v1";function ip(a){const e=us(a,Wl);return e!=null&&e.data?{snapshot:e.data,fetched_at:e.fetched_at}:null}function Br(a,e){tr(a,Wl,e,e.generatedAt,"overview:snapshot")}const sp=["janeiro","fevereiro","mar\xE7o","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],lp=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function qe(a){if(typeof a=="number"&&Number.isFinite(a))return a;if(typeof a=="string"&&a.trim()!==""){const e=Number(a);if(Number.isFinite(e))return e}return null}function Sa(a){const e=qe(a);if(e===null)return"\u2014";const t=Math.abs(e),o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(t);return e<0?`-US$ ${o}`:`US$ ${o}`}function Ht(a){const e=qe(a);return e===null?"\u2014":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(Math.round(e))}function cn(a){const e=qe(a);if(e===null)return"\u2014";const t=Math.abs(e),o=e<0?"-":"";return t>=1e9?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2}).format(t/1e9)}B`:t>=1e6?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(t/1e6)}M`:t>=1e3?`${o}${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}).format(t/1e3)}k`:Ht(e)}function pn(a){const e=qe(a);return e===null||e<0?"\u2014":e>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)} s`:`${Math.round(e)} ms`}function So(a,e=1){const t=qe(a);return t===null?"\u2014":`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:e,maximumFractionDigits:e}).format(t)}%`}function jr(a){const e=a.getUTCDate(),t=sp[a.getUTCMonth()]??"";return`${e} de ${t}`}function dp(a){const e=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(a||"").trim());if(!e)return String(a||"");const t=Number(e[3]),o=Number(e[2])-1,n=lp[o]??e[2];return`${t} ${n}`}function Gl(a){const e=new Date(a),t=e.getUTCFullYear(),o=String(e.getUTCMonth()+1).padStart(2,"0"),n=String(e.getUTCDate()).padStart(2,"0");return`${t}-${o}-${n}`}function up(a,e){const t=/^(\d{4})-(\d{2})-(\d{2})/.exec(a);if(!t)return a;const o=Date.UTC(Number(t[1]),Number(t[2])-1,Number(t[3]));return Gl(o+e*864e5)}function Ca(a,e){const t=e?.http_status??null,o=String(e?.message||"").trim();return ha(t,o)||o===xt?xt:t===403?`N\xE3o foi poss\xEDvel carregar ${a}: sem permiss\xE3o (HTTP 403).`:typeof t=="number"&&t>0?`N\xE3o foi poss\xEDvel carregar ${a}: HTTP ${t}.`:o?`N\xE3o foi poss\xEDvel carregar ${a}: ${o}.`:`N\xE3o foi poss\xEDvel carregar ${a}.`}function Kr(a,e){if(!Array.isArray(a)||a.length===0)return[];const t=new Map;for(const o of a){const n=String(o?.date||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(n)||n>e)continue;const r=Math.max(0,qe(o.actual_cost)??qe(o.cost)??0),i=Math.max(0,qe(o.total_tokens)??(qe(o.input_tokens)??0)+(qe(o.output_tokens)??0)),l=Math.max(0,qe(o.requests)??0),u=t.get(n);u?(u.cost+=r,u.tokens+=i,u.requests+=l):t.set(n,{date:n,labelShort:dp(n),cost:r,tokens:i,requests:l,isPartialToday:n===e})}return Array.from(t.values()).sort((o,n)=>o.date.localeCompare(n.date))}function Wr(a,e,t=7){const o=a.filter(m=>!m.isPartialToday&&m.date<e).sort((m,d)=>m.date.localeCompare(d.date));if(o.length===0)return{avgDailyCost:null,avgDailyTokens:null,avgDailyRequests:null,completeDaysUsed:0,hasHistory:!1};const n=o.slice(-Math.max(1,t)),r=n.length,i=n.reduce((m,d)=>m+d.cost,0),l=n.reduce((m,d)=>m+d.tokens,0),u=n.reduce((m,d)=>m+d.requests,0),s=i/r,c=l/r,p=u/r;return{avgDailyCost:s,avgDailyTokens:c,avgDailyRequests:p,completeDaysUsed:r,hasHistory:s>0}}function Gr(a,e,t=Date.now()){if(a===null||!Number.isFinite(a))return{days:null,avgDailyCost:e,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};if(e===null||!Number.isFinite(e)||e<=0)return{days:null,avgDailyCost:null,estimatedDateLabel:null,sentence:"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",hasHistory:!1};const o=Math.max(0,a)/e,n=Math.floor(o),r=Sa(e);if(n<=0)return{days:0,avgDailyCost:e,estimatedDateLabel:jr(new Date(t)),sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), o saldo deve se esgotar hoje.`,hasHistory:!0};const i=new Date(t+n*864e5),l=jr(i),u=n===1?"dia":"dias";return{days:n,avgDailyCost:e,estimatedDateLabel:l,sentence:`No ritmo dos \xFAltimos 7 dias (${r}/dia), dura cerca de ${Ht(n)} ${u} \u2014 at\xE9 ${l}.`,hasHistory:!0}}const cp=2*60*60*1e3,pp=24*60*60*1e3;function Na(a,e,t=!0,o=new Date){const n=o instanceof Date?o:new Date(o);if(!Number.isFinite(n.getTime()))return{pct:null,label:"",tone:"neutral"};const r=((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(r<cp)return{pct:null,label:"",tone:"neutral"};if(a===null||e===null||!Number.isFinite(a)||!Number.isFinite(e)||e<=0)return{pct:null,label:"",tone:"neutral"};const i=Math.min(1,r/pp),l=e*i;if(l<=0)return{pct:null,label:"",tone:"neutral"};const u=(a-l)/l*100,s=Math.round(u),c=`${s>0?"+":s<0?"\u2212":""}${Math.abs(s)}% contra o mesmo hor\xE1rio`;let p="neutral";return t?p=s<=0?"ok":"warn":p=s>=0?"ok":"warn",{pct:u,label:c,tone:p}}function Vr(a){var e,t,o;const n=new Map,r=(d,v)=>{const y=String(v||d).trim()||d,f=y.toLowerCase();let g=n.get(f);return g||(g={id:d,name:y,costUsd:0,requests:0,tokens:0},n.set(f,g)),g};if(Array.isArray(a.snapshotGroups)&&a.snapshotGroups.length>0)for(const d of a.snapshotGroups){const v=String(d.group_name||(d.group_id?`Grupo #${d.group_id}`:"Sem grupo")).trim(),y=r(String(d.group_id??v),v);y.costUsd+=Math.max(0,qe(d.actual_cost)??qe(d.cost)??0),y.requests+=Math.max(0,qe(d.requests)??0),y.tokens+=Math.max(0,qe(d.total_tokens)??0)}else if(Array.isArray(a.apiKeys)&&a.apiKeys.length>0&&(e=a.apiKeysUsage)!=null&&e.stats)for(const d of a.apiKeys){const v=String(((t=d.group)==null?void 0:t.name)||(d.group_id?`Grupo #${d.group_id}`:d.name||`Chave #${d.id}`)),y=r(String(d.group_id??d.id),v),f=a.apiKeysUsage.stats[String(d.id)];f&&(y.costUsd+=Math.max(0,qe(f.total_actual_cost)??0))}if(Array.isArray(a.catalogGroups))for(const d of a.catalogGroups){const v=String(d?.name||"").trim();v&&r(String(d.id??d.provider_id??v),v)}if(Array.isArray(a.apiKeys))for(const d of a.apiKeys)(o=d.group)!=null&&o.name&&r(String(d.group_id??d.group.id??d.group.name),d.group.name);if(Array.isArray(a.availableChannels))for(const d of a.availableChannels){const v=String(d.name||d.platform||"").trim();v&&r(String(d.id??v),v)}const i=Array.from(n.values()).sort((d,v)=>v.costUsd!==d.costUsd?v.costUsd-d.costUsd:d.name.localeCompare(v.name)),l=i.reduce((d,v)=>d+v.costUsd,0),u=i.map(d=>{const v=d.costUsd<=0&&d.requests<=0,y=l>0?d.costUsd/l*100:0;return{id:d.id,name:d.name,costUsd:d.costUsd,requests:d.requests,tokens:d.tokens,sharePct:y,unused:v,subtitle:v?"sem uso":d.requests>0?`${Ht(d.requests)} ${d.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}}),s=new Map;if(Array.isArray(a.snapshotModels))for(const d of a.snapshotModels){const v=String(d.model||"").trim();if(!v)continue;const y=v.toLowerCase();let f=s.get(y);f||(f={id:v,name:v,costUsd:0,requests:0,tokens:0},s.set(y,f)),f.costUsd+=Math.max(0,qe(d.actual_cost)??qe(d.cost)??0),f.requests+=Math.max(0,qe(d.requests)??0),f.tokens+=Math.max(0,qe(d.total_tokens)??0)}const c=Array.from(s.values()).sort((d,v)=>v.costUsd!==d.costUsd?v.costUsd-d.costUsd:d.name.localeCompare(v.name)),p=c.reduce((d,v)=>d+v.costUsd,0),m=c.map(d=>{const v=d.costUsd<=0&&d.requests<=0,y=p>0?d.costUsd/p*100:0;return{id:d.id,name:d.name,costUsd:d.costUsd,requests:d.requests,tokens:d.tokens,sharePct:y,unused:v,subtitle:v?"sem uso":d.requests>0?`${Ht(d.requests)} ${d.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`:""}});return{groups:u,models:m,totalGroupCostUsd:l,totalModelCostUsd:p}}function mp(a,e){const t=String(a||"").toLowerCase();return t==="critical"||t==="error"?"err":t==="warning"||t==="degraded"?"warn":t==="healthy"||t==="ok"?"ok":typeof e=="number"?e<95?"err":e<99?"warn":"ok":"ok"}function Vl(a){return a==="err"?"Cr\xEDtico":a==="warn"?"Inst\xE1vel":"Est\xE1vel"}function gp(a,e,t,o){const n=a.toLowerCase();if(Array.isArray(e)&&e.length>0){for(const i of e){if(i.ignored)continue;const l=(i.details||[]).find(u=>u.platform&&u.platform.toLowerCase()===n);if(l){const u=l.status_code?`HTTP ${l.status_code}`:"",s=i.category||"erro upstream";return u?`${s} (${u})`:s}}const r=e.find(i=>!i.ignored);if(r&&t!==null&&t>0)return`${r.category} (${So(sa(r.rate),1)})`}return t!==null&&t>=1?`Taxa de erro elevada (${So(t,1)})`:o!==null&&o>=2500?`Lat\xEAncia inicial alta (TTFT p50 ${pn(o)})`:null}function Hl(a){var e,t,o,n,r,i,l,u,s,c,p,m,d,v,y,f,g,k;if(!a)return[];const _=((t=(e=a.errors)==null?void 0:e.data)==null?void 0:t.items)||[],h=((n=(o=a.matrix)==null?void 0:o.data)==null?void 0:n.items)||[],S=((i=(r=a.models)==null?void 0:r.data)==null?void 0:i.items)||[],b=new Map,w={ok:0,warn:1,err:2},x=(N,M,C,$,q,z,I,K)=>{const P=M.toLowerCase(),H=Math.max(1,$||1),L=sa(q),Z=sa(z),F=mp(K,L);let D=b.get(P);D||(D={id:N,name:M,platform:C,weightSum:0,successWeighted:0,errorWeighted:0,ttftValues:[],worstTone:F},b.set(P,D)),D.weightSum+=H,L!==null&&(D.successWeighted+=L*H),Z!==null&&(D.errorWeighted+=Z*H),typeof I=="number"&&Number.isFinite(I)&&D.ttftValues.push(I),w[F]>w[D.worstTone]&&(D.worstTone=F)};if(h.length>0)for(const N of h){const M=N.group_name||N.platform||"Grupo";x(String(N.group_id??N.platform??M),M,N.platform||M,((l=N.metrics)==null?void 0:l.request_count)||0,(u=N.metrics)==null?void 0:u.success_rate,(s=N.metrics)==null?void 0:s.error_rate,(p=(c=N.metrics)==null?void 0:c.ttft)==null?void 0:p.p50_ms,(m=N.health)==null?void 0:m.overall)}else if(S.length>0)for(const N of S){const M=N.platform||"Gateway";x(M,M,M,((d=N.metrics)==null?void 0:d.request_count)||0,(v=N.metrics)==null?void 0:v.success_rate,(y=N.metrics)==null?void 0:y.error_rate,(g=(f=N.metrics)==null?void 0:f.ttft)==null?void 0:g.p50_ms,(k=N.health)==null?void 0:k.overall)}return Array.from(b.values()).map(N=>{const M=N.weightSum>0?N.successWeighted/N.weightSum:null,C=N.weightSum>0?N.errorWeighted/N.weightSum:null,$=N.ttftValues.length>0?N.ttftValues.reduce((z,I)=>z+I,0)/N.ttftValues.length:null,q=N.worstTone!=="ok"?gp(N.platform,_,C,$):null;return{id:N.id,name:N.name,tone:N.worstTone,statusLabel:Vl(N.worstTone),availabilityPct:M,ttftP50Ms:$,errorRatePct:C,cause:q}}).sort((N,M)=>w[M.tone]!==w[N.tone]?w[M.tone]-w[N.tone]:N.name.localeCompare(M.name))}function Hr(a){if(!a||typeof a!="object")return a;const e=a.host;return!e||typeof e.request!="function"?a:{...a,host:{...e,request:t=>e.request(t)}}}function mt(a,e){const t=e instanceof Error?e.message:String(e||"Erro inesperado");return{status:"error",data:null,fetched_at:null,source:"none",route:a,error:{http_status:null,message:t}}}function Qr(a,e){return{status:a.status,data:a.data?e(a.data):null,fetched_at:a.fetched_at,source:a.source,route:a.route,error:a.error}}function fp(a){return a.map(e=>{const t=e.availabilityPct,o=t===null?"ok":t<95?"err":t<99?"warn":"ok",n=t!==null?Math.max(0,Math.round((100-t)*10)/10):null;return{id:e.id,name:e.label,tone:o,statusLabel:Vl(o),availabilityPct:t,ttftP50Ms:e.p50Ms,errorRatePct:n,cause:o!=="ok"&&n!==null?`Taxa de erro local de ${So(n,1)}`:null}})}async function vp(a,e,t,o,n,r){var i,l,u,s;const c=Tt(a,{mcpUrl:e.mcpUrl,getToken:()=>r,storage:e.storage,now:()=>t,userAgent:"BuzzDesktop/3.0"}),[p,m,d,v,y,f,g]=await Promise.all([c.getProfile().catch(j=>mt("mcp:user_get_profile",j)),c.getDashboard().catch(j=>mt("mcp:user_get_dashboard",j)),c.fetchDailyUsageCurve({start_date:n,end_date:o,todayDateKey:o}).catch(j=>mt("mcp:user_get_usage_stats",j)),c.listGroups().catch(j=>mt("mcp:user_list_groups",j)),c.listApiKeys({page:1,page_size:100}).catch(j=>mt("mcp:user_list_api_keys",j)),c.fetchPaginatedUsageLogs({start_date:n,end_date:o,maxPages:e.usageMaxPages??5,pageSize:100}).catch(j=>mt("mcp:user_list_usage",j)),vs(a,{now:()=>t}).catch(j=>mt("local:router-telemetry",j))]),k=qe((i=p.data)==null?void 0:i.balance),_=k!==null&&p.data?Qr(p,j=>{var ue;return{balanceUsd:k,username:j.username??null,email:j.email??null,activeApiKeys:qe(((ue=m.data)==null?void 0:ue.active_api_keys)??j.active_api_keys)}}):p.status==="error"?{status:"error",data:null,fetched_at:p.fetched_at,source:p.source,route:p.route,error:p.error}:{status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:p.fetched_at,source:p.source,route:"mcp:user_get_profile"},h=Kr((l=d.data)==null?void 0:l.trend,o),S=Wr(h,o,7),b=Gr(((u=_.data)==null?void 0:u.balanceUsd)??null,S.avgDailyCost,t),w=d.status==="error"&&h.length===0?{status:"error",data:null,fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error}:{status:h.length===0&&d.status==="live"?"empty":d.status,data:{points:h,average7d:S,runway:b},fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error},x=h.find(j=>j.isPartialToday)??null,N=m.status==="error"&&!x?{status:"error",data:null,fetched_at:m.fetched_at,source:m.source,route:m.route,error:m.error}:(()=>{const j=m.data,ue=qe(j?.today_actual_cost)??qe(j?.today_cost)??(x?x.cost:null),ae=qe(j?.today_tokens)??(x?x.tokens:null),E=qe(j?.today_requests)??(x?x.requests:null),Y=qe(j?.average_duration_ms);return{status:m.status==="error"?"stale":m.status,data:{costUsd:ue,tokens:ae,requests:E,ttftMs:Y,costDelta:Na(ue,S.avgDailyCost,!0,t),tokensDelta:Na(ae,S.avgDailyTokens,!0,t),requestsDelta:Na(E,S.avgDailyRequests,!0,t)},fetched_at:m.fetched_at??w.fetched_at,source:m.source,route:m.route,error:m.error}})(),M=aa(e.catalogSnapshot??ur()),C={},$=[];for(const j of M)typeof j.id=="number"&&j.name&&(C[j.id]=j.name);for(const j of Array.isArray(v.data)?v.data:[])j&&typeof j.id=="number"&&j.name&&!C[j.id]&&(C[j.id]=String(j.name)),j&&(j.name||j.platform)&&$.push({name:String(j.name||j.platform),description:String(j.description||""),platforms:[]});const q=Array.isArray((s=y.data)==null?void 0:s.items)?y.data.items:[],z=f.data,I=(z?.byGroup||[]).map(j=>({group_id:j.group_id??0,group_name:j.group_id&&C[j.group_id]||j.group_name,requests:j.requests,total_tokens:j.total_tokens,cost:j.cost,actual_cost:j.actual_cost})),K=z?.byModel||[],P={...Vr({snapshotGroups:I,snapshotModels:K,apiKeys:q,availableChannels:$,catalogGroups:M}),sampleNotice:z?.notice??null},H=P.groups.length>0||P.models.length>0,L=f.status==="error"&&!H?{status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error}:{status:H?f.status==="error"?"stale":f.status:"empty",data:P,fetched_at:f.fetched_at??v.fetched_at,source:f.source!=="none"?f.source:v.source,route:"mcp:user_list_usage",error:f.error},Z=Array.isArray(g.data)?g.data:[],F=fp(Z),D={status:F.length>0?"live":"empty",data:F,fetched_at:g.fetched_at,source:F.length>0?"mcp":"none",route:"local:router-telemetry"};let Q;if(f.status==="error"&&!z)Q={status:"error",data:null,fetched_at:f.fetched_at,source:f.source,route:f.route,error:f.error};else{const j=z?.byAgent??oo([]),ue=j.totals.attributed_requests>0;Q={status:ue?f.status==="stale"?"stale":"live":"empty",data:{report:j,hasAttributedAgents:ue,sampleNotice:z?.notice??null},fetched_at:f.fetched_at,source:f.source,route:"mcp:user_list_usage",error:f.error}}const V={generatedAt:new Date(t).toISOString(),todayDateKey:o,balance:_,trend:w,today:N,money:L,health:D,agents:Q};return Br(e.storage,V),V}async function Ql(a,e){var t,o,n,r,i,l,u,s,c,p,m,d,v,y;const f=e.nowMs??Date.now(),g=Gl(f),k=up(g,-29),_=String(e.token||"").trim();if(!e.client&&Pt(_,e.preferMcp))return vp(a,e,f,g,k,_);const h=e.client??ga(a,{getToken:()=>_,baseUrl:e.baseUrl,storage:e.storage,now:()=>new Date(f),userAgent:"BuzzDesktop/3.0"}),S=Hr(a),b=e.channelMonitorFetcher??Dr,[w,x,N,M,C,$,q,z]=await Promise.all([h.getUserProfile().catch(te=>mt("/user/profile",te)),h.getWalletBalance().catch(te=>mt("/wallet/balance",te)),h.getDashboardStats().catch(te=>mt("/usage/dashboard/stats",te)),h.getDashboardSnapshotV2({start_date:k,end_date:g,granularity:"day",include_trend:!0,include_model_stats:!0,include_group_stats:!0}).catch(te=>mt("/usage/dashboard/snapshot-v2",te)),h.listApiKeys({page:1,page_size:100}).catch(te=>mt("/keys",te)),h.listAvailableChannels().catch(te=>mt("/groups/available",te)),h.listUsage({start_date:k,end_date:g,page:1,page_size:200}).catch(te=>mt("/usage",te)),b(S,_,{range:"24h"},"platform_group_model").catch(te=>({__error:te}))]);let I=null;(M.status==="error"||!M.data||!Array.isArray(M.data.trend))&&(I=await h.getDashboardTrend({start_date:k,end_date:g,granularity:"day"}).catch(()=>null));const K=Array.isArray((t=C.data)==null?void 0:t.items)?C.data.items:[];let P=null;if((!((o=M.data)!=null&&o.groups)||M.data.groups.length===0)&&K.length>0){const te=K.map(re=>re.id).filter(re=>typeof re=="number"&&re>0).slice(0,100);if(te.length>0){const re=await h.getApiKeysUsage(te).catch(()=>null);re!=null&&re.data&&(P=re.data)}}let H;const L=qe((n=w.data)==null?void 0:n.balance),Z=qe((r=x.data)==null?void 0:r.balance_usd);L!==null&&w.data?H=Qr(w,te=>({balanceUsd:L,username:te.username??null,email:te.email??null,activeApiKeys:qe(te.active_api_keys)})):Z!==null&&x.data?H=Qr(x,()=>{var te,re,pe;return{balanceUsd:Z,username:((te=w.data)==null?void 0:te.username)??null,email:((re=w.data)==null?void 0:re.email)??null,activeApiKeys:qe((pe=w.data)==null?void 0:pe.active_api_keys)}}):w.status==="error"?H={status:"error",data:null,fetched_at:w.fetched_at,source:w.source,route:w.route,error:w.error}:x.status==="error"?H={status:"error",data:null,fetched_at:x.fetched_at,source:x.source,route:x.route,error:x.error}:H={status:"empty",data:{balanceUsd:null,username:null,email:null,activeApiKeys:null},fetched_at:w.fetched_at??x.fetched_at,source:w.source,route:"/user/profile"};const F=(i=M.data)!=null&&i.trend&&M.data.trend.length>0?M.data.trend:((l=I?.data)==null?void 0:l.trend)??null,D=(u=M.data)!=null&&u.trend&&M.data.trend.length>0?M:I??M;Array.isArray(F)&&F.length>0&&er(e.storage,F,{},D.fetched_at||new Date(f).toISOString(),D.route);const Q=Kr(F,g),V=Wr(Q,g,7),j=Gr(((s=H.data)==null?void 0:s.balanceUsd)??null,V.avgDailyCost,f),ue=D.status==="error"&&Q.length===0?{status:"error",data:null,fetched_at:D.fetched_at,source:D.source,route:D.route,error:D.error}:{status:Q.length===0&&D.status==="live"?"empty":D.status,data:{points:Q,average7d:V,runway:j},fetched_at:D.fetched_at,source:D.source,route:D.route,error:D.error},ae=Q.find(te=>te.isPartialToday)??null,E=N.status==="error"&&!ae?{status:"error",data:null,fetched_at:N.fetched_at,source:N.source,route:N.route,error:N.error}:(()=>{var te,re,pe,Te;const _e=N.data,Je=qe(_e?.today_actual_cost)??qe(_e?.today_cost)??(ae?ae.cost:null),Qe=qe(_e?.today_tokens)??(ae?ae.tokens:null),B=qe(_e?.today_requests)??(ae?ae.requests:null),ve=(z&&!z.__error?qe((Te=(pe=(re=(te=z.snapshot)==null?void 0:te.data)==null?void 0:re.metrics)==null?void 0:pe.ttft)==null?void 0:Te.p50_ms):null)??qe(_e?.average_duration_ms);return{status:N.status==="error"?"stale":N.status,data:{costUsd:Je,tokens:Qe,requests:B,ttftMs:ve,costDelta:Na(Je,V.avgDailyCost,!0,f),tokensDelta:Na(Qe,V.avgDailyTokens,!0,f),requestsDelta:Na(B,V.avgDailyRequests,!0,f)},fetched_at:N.fetched_at??ue.fetched_at,source:N.source,route:N.route,error:N.error}})(),Y=Vr({snapshotGroups:(c=M.data)==null?void 0:c.groups,snapshotModels:(p=M.data)==null?void 0:p.models,apiKeys:K,apiKeysUsage:P,availableChannels:$.data??void 0}),J=Y.groups.length>0||Y.models.length>0,R=M.status==="error"&&!J?{status:"error",data:null,fetched_at:M.fetched_at,source:M.source,route:M.route,error:M.error}:{status:J?M.status:"empty",data:Y,fetched_at:M.fetched_at??C.fetched_at,source:M.source,route:M.route,error:M.error};let ge;if(z&&z.__error)ge=mt("/channel-monitor-v2/matrix",z.__error);else{const te=z,re=Hl(te),pe=((m=te.matrix)==null?void 0:m.status)!=="empty"?te.matrix:te.models,Te=((d=te.matrix)==null?void 0:d.status)!=="empty"?"/channel-monitor-v2/matrix":"/channel-monitor-v2/models";re.length===0&&pe?.status==="error"?ge={status:"error",data:null,fetched_at:pe.fetched_at,source:"none",route:Te,error:{http_status:pe.http_status??null,message:pe.error||"Falha ao carregar sa\xFAde dos grupos"}}:ge={status:re.length===0?"empty":pe?.status==="stale"?"stale":"live",data:re,fetched_at:pe?.fetched_at??((v=te.snapshot)==null?void 0:v.fetched_at)??null,source:pe?.status==="stale"?"cache":"channel-monitor-v2",route:Te,error:pe!=null&&pe.error?{http_status:pe.http_status??null,message:pe.error}:void 0}}let oe;if(q.status==="error"&&!q.data)oe={status:"error",data:null,fetched_at:q.fetched_at,source:q.source,route:q.route,error:q.error};else{const te=Array.isArray((y=q.data)==null?void 0:y.items)?q.data.items:[],re=oo(te),pe=re.totals.attributed_requests>0;oe={status:pe?q.status==="stale"?"stale":"live":"empty",data:{report:re,hasAttributedAgents:pe},fetched_at:q.fetched_at,source:q.source,route:q.route,error:q.error}}const be={generatedAt:new Date(f).toISOString(),todayDateKey:g,balance:H,trend:ue,today:E,money:R,health:ge,agents:oe};return Br(e.storage,be),be}const jt=Object.freeze({dark:{ok:"#4cc38a",warn:"#e0a43a",err:"#e5484d"},light:{ok:"#1f9d63",warn:"#b7791f",err:"#d13438"}}),Jl=`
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
`;function hp(a,e,t,o){const n=a.createElement,r=ho(t),i=e?.RelativeTime;return typeof i=="function"&&r!==null?n(i,{timestamp:r}):Xo(t,o)}function Xl(a,e){return e==="tokens"?a.tokens:e==="requests"?a.requests:a.cost}function Zl(a,e){return e==="tokens"?cn(a):e==="requests"?Ht(a):Sa(a)}function yp(a,e){var t;const o=(t=a?.trend.data)==null?void 0:t.average7d;return o?e==="tokens"?o.avgDailyTokens:e==="requests"?o.avgDailyRequests:o.avgDailyCost:null}function Yl(a){const e=a.react,t=e.createElement,o=Zo(a);function n(l){var u,s;const c=((u=l.block)==null?void 0:u.status)??"empty",p=c==="live"?"ok":c==="stale"?"warn":c==="error"?"err":"neutral",m=c==="live"?"Ao vivo":c==="stale"?"Em cache":c==="error"?"Erro":"Sem leitura";return t("span",{className:"ov-meta-line","data-block-status":c,title:l.sourceLabel},t("span",{className:"ov-meta-status"},t("span",{className:"ov-dot","data-tone":p,"aria-hidden":"true"}),t("span",null,m)),((s=l.block)==null?void 0:s.fetched_at)&&t("span",{className:"ov-num"},hp(e,o,l.block.fetched_at,l.nowMs)))}const r=Tr(e);function i(l){const u=e.useMemo(()=>l.points.length<=l.range?l.points:l.points.slice(-l.range),[l.points,l.range]).map(c=>({id:c.date,label:c.labelShort,value:Xl(c,l.metric),isPartialToday:c.isPartialToday,tooltipTitle:c.isPartialToday?`${c.labelShort} (hoje, parcial)`:c.labelShort,tooltipValue:Zl(Xl(c,l.metric),l.metric),tooltipSub:`${cn(c.tokens)} tokens, ${Ht(c.requests)} requisi\xE7\xF5es`})),s=l.avgValue!==null&&Number.isFinite(l.avgValue)&&l.avgValue>0?`m\xE9dia 7d ${Zl(l.avgValue,l.metric)}`:void 0;return t(r,{points:u,width:680,height:160,accentColor:"var(--ov-accent)",panelBgColor:"var(--ov-bg-panel)",gridColor:"var(--ov-border)",mutedColor:"var(--ov-fg-ter)",borderStrongColor:"var(--ov-border-strong)",surfaceInsetColor:"var(--ov-surface-inset)",avgValue:l.avgValue,avgLabel:s,ariaLabel:`Curva de ${l.metric} dos \xFAltimos ${l.range} dias`,emptyLabel:"Sem pontos de uso registrados neste per\xEDodo.",wrapperAttr:{"data-overview-chart":"true"}})}return function(l){var u,s,c,p,m,d;const[v,y]=e.useState(()=>l.initialSnapshot??null),[f,g]=e.useState(()=>l.initialLoading??(!l.initialSnapshot&&!!(l.token||l.loadToken))),[k,_]=e.useState("cost"),[h,S]=e.useState(30),[b,w]=e.useState("group"),x=l.nowMs??Date.now(),N=e.useCallback(async()=>{if(!(l.initialSnapshot&&!l.token&&!l.loadToken)){g(!0);try{let R=String(l.token||"").trim();!R&&typeof l.loadToken=="function"&&(R=String(await l.loadToken()||"").trim());const ge=await Ql(a,{token:R,nowMs:l.nowMs,catalogSnapshot:l.catalogSnapshot});y(ge),typeof l.onRefresh=="function"&&l.onRefresh()}finally{g(!1)}}},[l.token,l.loadToken,l.initialSnapshot,l.nowMs,l.catalogSnapshot]);e.useEffect(()=>{if(l.initialSnapshot){y(l.initialSnapshot),g(!!l.initialLoading);return}!l.token&&!l.loadToken||N()},[l.initialSnapshot,l.initialLoading,l.token,N]);const M=f&&!v,C=v?.balance??null,$=v?.trend??null,q=yp(v,k),z=((u=$?.data)==null?void 0:u.runway.sentence)||"Ainda sem hist\xF3rico para estimar a dura\xE7\xE3o do saldo",I=t("section",{className:"ov-card","data-overview-block":"autonomy"},M?t(e.Fragment,null,t("span",{className:"ov-skel",style:{width:"120px",height:"14px"}}),t("span",{className:"ov-skel",style:{width:"210px",height:"36px"}}),t("span",{className:"ov-skel",style:{width:"68%",height:"16px"}}),t("span",{className:"ov-skel",style:{width:"100%",height:"148px"}})):t(e.Fragment,null,t("div",{className:"ov-hero-top"},t("div",{className:"ov-hero-balance-wrap"},t("span",{className:"ov-hero-kicker"},"Saldo dispon\xEDvel"),C?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"balance"},Ca("o saldo",C.error)):t("div",{className:"ov-hero-balance","data-overview-balance":"true"},Sa(((s=C?.data)==null?void 0:s.balanceUsd)??null)),t("p",{className:"ov-hero-sentence","data-overview-runway":"true"},z)),t("div",{className:"ov-controls-row"},t("div",{className:"ov-seg",role:"group","aria-label":"M\xE9trica da curva"},[{id:"cost",label:"Custo"},{id:"tokens",label:"Tokens"},{id:"requests",label:"Requisi\xE7\xF5es"}].map(R=>t("button",{key:R.id,type:"button",className:"ov-seg-btn","data-metric":R.id,"data-active":k===R.id?"true":"false",onClick:()=>_(R.id)},R.label))),t("div",{className:"ov-seg",role:"group","aria-label":"Janela da curva"},[{id:7,label:"7 dias"},{id:30,label:"30 dias"}].map(R=>t("button",{key:R.id,type:"button",className:"ov-seg-btn","data-range":String(R.id),"data-active":h===R.id?"true":"false",onClick:()=>S(R.id)},R.label))),t("button",{type:"button",className:"ov-refresh-btn",disabled:f,onClick:()=>void N()},f?"Atualizando...":"Atualizar"))),$?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"trend"},Ca("a curva de gasto",$.error)):t(i,{points:((c=$?.data)==null?void 0:c.points)||[],metric:k,range:h,avgValue:q}),t("div",{className:"ov-hero-foot"},t(n,{block:$??C,sourceLabel:"NexusMind API",nowMs:x}),(C?.status==="stale"||$?.status==="stale")&&t("span",{className:"ov-stale-note"},"Exibindo \xFAltimo snapshot em cache enquanto o gateway responde.")))),K=v?.today??null,P=K?.data??null,H=t("section",{className:"ov-today-wrap","data-overview-block":"today"},t("div",{className:"ov-today-head"},t("h2",{className:"ov-section-title"},"Hoje"),t(n,{block:K,sourceLabel:"dashboard/stats",nowMs:x})),M?t("div",{style:{padding:"14px 18px",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:"12px"}},[0,1,2,3].map(R=>t("span",{key:R,className:"ov-skel",style:{height:"54px"}}))):K?.status==="error"?t("div",{style:{padding:"14px 18px"}},t("div",{className:"ov-block-error","data-block-error":"today"},Ca("os dados de hoje",K.error))):t("div",{className:"ov-today"},t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Gasto at\xE9 agora"),t("span",{className:"ov-today-val"},Sa(P?.costUsd??null)),P!=null&&P.costDelta.label?t("span",{className:"ov-today-delta","data-tone":P.costDelta.tone},P.costDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Tokens"),t("span",{className:"ov-today-val"},cn(P?.tokens??null)),P!=null&&P.tokensDelta.label?t("span",{className:"ov-today-delta","data-tone":P.tokensDelta.tone},P.tokensDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"Requisi\xE7\xF5es"),t("span",{className:"ov-today-val"},Ht(P?.requests??null)),P!=null&&P.requestsDelta.label?t("span",{className:"ov-today-delta","data-tone":P.requestsDelta.tone},P.requestsDelta.label):null),t("div",{className:"ov-today-cell"},t("span",{className:"ov-today-label"},"At\xE9 o primeiro token"),t("span",{className:"ov-today-val"},pn(P?.ttftMs??null)),t("span",{className:"ov-today-delta","data-tone":"neutral"},"mediana p50")))),L=v?.money??null,Z=b==="group"?((p=L?.data)==null?void 0:p.groups)||[]:((m=L?.data)==null?void 0:m.models)||[],F=Z.reduce((R,ge)=>Math.max(R,ge.costUsd),0),D=t("section",{className:"ov-card","data-overview-block":"money"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Para onde vai o dinheiro"),t("span",{className:"ov-hint"},(d=L?.data)!=null&&d.sampleNotice?`\xDAltimos 30 dias (${L.data.sampleNotice})`:"\xDAltimos 30 dias")),t("div",{className:"ov-seg",role:"group","aria-label":"Agrupar gasto"},[{id:"group",label:"Grupo"},{id:"model",label:"Modelo"}].map(R=>t("button",{key:R.id,type:"button",className:"ov-seg-btn","data-money-mode":R.id,"data-active":b===R.id?"true":"false",onClick:()=>w(R.id)},R.label)))),M?t("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(R=>t("span",{key:R,className:"ov-skel",style:{height:"28px"}}))):L?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"money"},Ca("a distribui\xE7\xE3o de gasto",L.error)):Z.length===0?t("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Nenhum gasto registrado nos \xFAltimos 30 dias."):t("div",{className:"ov-bars"},Z.slice(0,8).map(R=>{const ge=F>0&&R.costUsd>0?Math.max(3,Math.min(100,R.costUsd/F*100)):0;return t("div",{key:R.id,className:"ov-bar-row","data-money-item":R.name},t("div",{className:"ov-bar-head"},t("span",{className:"ov-bar-name","data-unused":R.unused?"true":"false"},R.name),t("span",{className:"ov-bar-right"},!R.unused&&t("span",{className:"ov-bar-cost"},Sa(R.costUsd)),t("span",{className:"ov-bar-sub"},R.subtitle))),ka(e,{pct:ge,minVisiblePct:R.costUsd>0?3:0,tone:"accent",className:"ov-bar-track"}))}))),Q=v?.health??null,V=Q?.data||[],j=t("section",{className:"ov-card","data-overview-block":"health"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Sa\xFAde dos grupos"),t("span",{className:"ov-hint"},"\xDAltimas 24 horas")),t(n,{block:Q,sourceLabel:"channel-monitor-v2",nowMs:x})),M?t("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},[0,1,2,3].map(R=>t("span",{key:R,className:"ov-skel",style:{height:"30px"}}))):Q?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"health"},Ca("a sa\xFAde dos grupos",Q.error)):V.length===0?t("div",{style:{fontSize:"12.5px",color:"var(--ov-fg-ter)",padding:"8px 0"}},"Sem medi\xE7\xE3o de sa\xFAde ainda"):t("div",{className:"ov-health-list"},V.map(R=>t("div",{key:R.id,className:"ov-health-row","data-health-group":R.name},t("div",{className:"ov-health-main"},t("span",{className:"ov-health-name-wrap"},t("span",{className:"ov-dot","data-tone":R.tone,"aria-hidden":"true"}),t("span",{className:"ov-health-name"},R.name)),t("span",{className:"ov-health-metrics"},t("span",null,So(R.availabilityPct,1)),t("span",{style:{color:"var(--ov-fg-ter)"}},pn(R.ttftP50Ms)))),R.cause&&t("div",{className:"ov-health-cause","data-tone":R.tone},R.cause))))),ue=v?.agents??null,ae=ue?.data??null,E=(ae?.report.agents||[]).filter(R=>R.agent!==Yt),Y=E.reduce((R,ge)=>Math.max(R,ge.actual_cost),0),J=t("section",{className:"ov-card","data-overview-block":"agents"},t("div",{className:"ov-section-head"},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px"}},t("h2",{className:"ov-section-title"},"Gasto por agente"),t("span",{className:"ov-hint"},ae!=null&&ae.sampleNotice?`Quem do Buzz est\xE1 consumindo o saldo (${ae.sampleNotice})`:"Quem do Buzz est\xE1 consumindo o saldo")),t(n,{block:ue,sourceLabel:"usage",nowMs:x})),M?t("span",{className:"ov-skel",style:{height:"72px"}}):ue?.status==="error"?t("div",{className:"ov-block-error","data-block-error":"agents"},Ca("o gasto por agente",ue.error)):!(ae!=null&&ae.hasAttributedAgents)||E.length===0?t("div",{className:"ov-empty-agents","data-agents-empty-state":"true"},t("p",null,t("strong",null,"Os agentes ainda n\xE3o se identificam ao roteador. "),"Ative a identifica\xE7\xE3o para ver o gasto de cada agente aqui e nos KPIs do OrgFy. A sincroniza\xE7\xE3o grava uma chave local por agente; nada muda na sua conta do NexusMind."),t("div",{className:"ov-empty-agents-cta"},t("button",{type:"button",className:"ov-btn-disabled",disabled:!0,"aria-disabled":"true"},"Ativar identifica\xE7\xE3o"),t("span",{className:"ov-hint"},"Aguardando libera\xE7\xE3o"))):t("div",{className:"ov-bars"},E.map(R=>{const ge=Y>0&&R.actual_cost>0?Math.max(3,Math.min(100,R.actual_cost/Y*100)):0;return t("div",{key:R.agent,className:"ov-bar-row","data-agent-row":R.agent},t("div",{className:"ov-bar-head"},t("span",{className:"ov-bar-name"},R.agent),t("span",{className:"ov-bar-right"},t("span",{className:"ov-bar-cost"},Sa(R.actual_cost)),t("span",{className:"ov-bar-sub"},`${Ht(R.requests)} ${R.requests===1?"requisi\xE7\xE3o":"requisi\xE7\xF5es"}`))),ka(e,{pct:ge,minVisiblePct:R.actual_cost>0?3:0,tone:"accent",className:"ov-bar-track"}))})));return t("div",{className:"ov-root","data-overview-tab":"true"},t("style",{"data-overview-tab-css":"true"},Jl),I,H,t("div",{className:"ov-grid2"},D,j),J)}}const ed="nexusmind.models.filters.v1",td=5*60*1e3,mn=Object.freeze({search:"",providers:[],group:"all",state:"active",designation:"all",quality:"all",cost:"all",sort:"most_used_30d",pageSize:Ir}),bp=new Set(["active","disabled","all"]),xp=new Set(["all","auto","vip","blocked"]),kp=new Set(["all","approved","rejected","unmeasured"]),wp=new Set(["all","free","up_to_1","up_to_5","above_5"]),_p=new Set(["most_used_30d","name","cost","latency","score"]),Sp=new Set([25,50,100]);function ad(a,e={...mn,providers:[]}){const t=Array.isArray(a.providers)?Array.from(new Set(a.providers.map(c=>String(c||"").trim().toLowerCase()).filter(c=>!!c&&c in qt))):[...e.providers],o=bp.has(a.state)?a.state:e.state,n=xp.has(a.designation)?a.designation:e.designation,r=kp.has(a.quality)?a.quality:e.quality,i=wp.has(a.cost)?a.cost:e.cost,l=_p.has(a.sort)?a.sort:e.sort,u=Number(a.pageSize),s=Sp.has(u)?u:e.pageSize;return{search:typeof a.search=="string"?a.search:e.search,providers:t,group:typeof a.group=="string"&&a.group.trim()?a.group.trim():e.group,state:o,designation:n,quality:r,cost:i,sort:l,pageSize:s}}function od(a){return a.search.trim()!==""||a.providers.length>0||a.group!=="all"||a.state!=="active"||a.designation!=="all"||a.quality!=="all"||a.cost!=="all"||a.sort!=="most_used_30d"}function Jr(a){let e=0;return a.group!=="all"&&(e+=1),a.state!=="active"&&(e+=1),a.designation!=="all"&&(e+=1),a.quality!=="all"&&(e+=1),a.cost!=="all"&&(e+=1),e}const gn=new Map;function nd(a){const e=a.trim();return e?`${e.slice(0,12)}:${e.length}`:""}function Xr(a,e=Date.now()){const t=nd(a);if(!t)return null;const o=gn.get(t);return o?e-o.fetchedAt>td?(gn.delete(t),null):o:null}function rd(a,e,t=Date.now()){const o=nd(a);o&&gn.set(o,{...e,fetchedAt:t})}function Cp(){gn.clear()}const Zr=Object.freeze([{id:"enable_filtered",label:"Ativar filtrados",destructive:!1},{id:"disable_filtered",label:"Desativar filtrados",destructive:!0,confirmTitle:"Desativar modelos filtrados?",confirmDescription:"Os modelos ativos no filtro atual ser\xE3o ocultados do cat\xE1logo e removidos na pr\xF3xima sincroniza\xE7\xE3o."},{id:"disable_free",label:"Desativar modelos :free",destructive:!0,confirmTitle:"Desativar modelos :free?",confirmDescription:"Todos os modelos gratuitos (:free) do cat\xE1logo ser\xE3o desativados para evitar limites de taxa."},{id:"test_visible",label:"Testar vis\xEDveis",destructive:!1},{id:"qualify_visible",label:"Qualificar vis\xEDveis",destructive:!1},{id:"protect_vips",label:"Proteger VIPs",destructive:!1},{id:"disable_unavailable",label:"Desativar com erro",destructive:!0,confirmTitle:"Desativar modelos com falha no teste?",confirmDescription:"Modelos que falharam nos testes recentes ser\xE3o desativados do cat\xE1logo local."},{id:"refresh_catalog",label:"Atualizar cat\xE1logo",destructive:!1}]),id=Object.freeze([{value:"most_used_30d",label:"Mais usado (30 d)"},{value:"name",label:"Nome"},{value:"cost",label:"Custo"},{value:"latency",label:"Lat\xEAncia"},{value:"score",label:"Nota"}]);function sd(a){const e=Number.isFinite(a)?Math.max(0,Math.floor(a)):0;return e===0?"Ainda n\xE3o usado":e===1?"Usado por 1 agente":`Usado por ${e} agentes`}function ld(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":$r(a)}function dd(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a===0?"Gr\xE1tis":`${$r(a)}/M`}function ud(a){return typeof a!="number"||!Number.isFinite(a)||a<=0?"\u2014":a<1e3?`${Math.round(a)} ms`:`${(a/1e3).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} s`}function cd(a,e){const t=Math.max(0,Math.floor(a));return e?{text:t===1?"1 modelo desativado exibido ao final da lista.":`${t} modelos desativados exibidos ao final da lista.`,actionLabel:"Ocultar desativados"}:{text:t===1?"1 modelo desativado est\xE1 oculto.":`${t} modelos desativados est\xE3o ocultos.`,actionLabel:"Mostrar desativados"}}function fn(a){var e,t;const o={};try{const n=((t=(e=a?.agents)==null?void 0:e.snapshot)==null?void 0:t.call(e))||{},r=new Set;for(const i of[n.agents,n.running])if(Array.isArray(i))for(const l of i){const u=String(l?.key||"");if(!u||r.has(u))continue;r.add(u);const s=l!=null&&l.config&&typeof l.config=="object"?l.config:{},c=String(s?.model||"").trim();c&&(o[c]=(o[c]??0)+1)}}catch{}return o}function pd(a,e,t,o){var n;const r=String(a?.id||"").trim().toLowerCase();if(r.includes(":free")||r.endsWith("-free")||r.endsWith("/free"))return 0;if(t){const l=fr(a.id,o||a.primaryGroup,t);if(l)return l.source==="none"||l.input_per_mtok===null?null:l.output_per_mtok!==null?l.input_per_mtok*.7+l.output_per_mtok*.3:l.input_per_mtok}const i=[a.costPerMillion,a.price_per_m,(n=a.pricing)==null?void 0:n.per_million];for(const l of i){const u=typeof l=="string"?Number(l):l;if(typeof u=="number"&&Number.isFinite(u)&&u>=0)return u}if(a.pricing&&(a.pricing.prompt!==void 0||a.pricing.completion!==void 0)){const l=Number(a.pricing.prompt??0),u=Number(a.pricing.completion??0);if(Number.isFinite(l)&&Number.isFinite(u)&&l>=0&&u>=0){if(l===0&&u===0)return 0;const s=u>0?l*.7+u*.3:l;return s<.01?s*1e6:s}}if(e&&typeof e=="object"){const l=Number(e.costPerMillion??e.cost_per_m);if(Number.isFinite(l)&&l>=0)return l;const u=Number(e.actual_cost??e.cost),s=Number(e.total_tokens??e.tokens);if(Number.isFinite(u)&&Number.isFinite(s)&&s>0&&u>=0)return u/s*1e6}return null}function md(a){return a===null||!Number.isFinite(a)?"unknown":a<=0?"free":a<=1?"up_to_1":a<=5?"up_to_5":"above_5"}function gd(a,e){const t=typeof a?.score=="number"&&Number.isFinite(a.score)?a.score:typeof e?.qualityScore=="number"&&Number.isFinite(e.qualityScore)?e.qualityScore:null;return a?.status==="approved"||e?.toolCallOk===!0?{bucket:"approved",score:t}:a?.status==="rejected"||e?.toolCallOk===!1||e&&e.online===!1?{bucket:"rejected",score:t}:{bucket:"unmeasured",score:t}}function fd(a){var e,t,o,n,r,i,l,u,s;if(a.isDisabled)return{state:"disabled",label:"Desativado",tone:"disabled"};if(((e=a.testRes)==null?void 0:e.status)==="testing"||((t=a.qualRes)==null?void 0:t.status)==="testing")return{state:"testing",label:"Testando...",tone:"info"};if(((o=a.testRes)==null?void 0:o.status)==="error")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.testRes.errorMsg||"Falha no teste de conectividade"};if(((n=a.qualRes)==null?void 0:n.status)==="rejected")return{state:"error",label:"Falha no teste",tone:"danger",detail:a.qualRes.error||"Reprovado na qualifica\xE7\xE3o de Tier"};const c=String(((r=a.monitor)==null?void 0:r.health)||"").trim().toLowerCase(),p=typeof((i=a.monitor)==null?void 0:i.errorRate)=="number"?a.monitor.errorRate:0,m=(l=a.quarantine)!=null&&l.expiresAt?Date.parse(a.quarantine.expiresAt):NaN,d=!!(a.quarantine&&(!Number.isFinite(m)||m>Date.now())),v=!!(a.qualityBench&&(!a.qualityBench.online||a.qualityBench.toolCallOk===!1));return d||c==="degraded"||c==="warning"||c==="critical"||p>=.05||v?{state:"unstable",label:"Inst\xE1vel",tone:"warn",detail:d?((u=a.quarantine)==null?void 0:u.reason)||"Modelo em quarentena tempor\xE1ria":p>=.05?`Taxa de erro de ${Math.round(p*100)}% nas \xFAltimas 24 h`:v?((s=a.qualityBench)==null?void 0:s.errorMsg)||"Instabilidade detectada no benchmark":"Canal degradado nas \xFAltimas 24 h"}:{state:"active",label:"Ativo",tone:"ok"}}function vn(a,e){const t=e[a],o=String(t?.groupName||t?.platformLabel||a.replace(/^nexusmind_/,"")||"Geral").trim();return o.replace(/^saldo\s+/i,"").replace(/[-\s]+saldo$/i,"").trim()||t?.platformLabel||o||"Geral"}function vd(a,e,t){switch(t){case"name":return a.id.localeCompare(e.id);case"cost":{const o=a.costPerMillionUsd===null?Number.POSITIVE_INFINITY:a.costPerMillionUsd,n=e.costPerMillionUsd===null?Number.POSITIVE_INFINITY:e.costPerMillionUsd;return o!==n?o-n:a.id.localeCompare(e.id)}case"latency":{const o=a.latencyP50Ms===null?Number.POSITIVE_INFINITY:a.latencyP50Ms,n=e.latencyP50Ms===null?Number.POSITIVE_INFINITY:e.latencyP50Ms;return o!==n?o-n:a.id.localeCompare(e.id)}case"score":{const o=a.qualityScore===null?Number.NEGATIVE_INFINITY:a.qualityScore,n=e.qualityScore===null?Number.NEGATIVE_INFINITY:e.qualityScore;return n!==o?n-o:a.id.localeCompare(e.id)}case"most_used_30d":default:{const o=a.spend30dUsd??0,n=e.spend30dUsd??0;return n!==o?n-o:e.agentCount!==a.agentCount?e.agentCount-a.agentCount:a.id.localeCompare(e.id)}}}function hd(a){const e=new Set(a.disabledModels||[]),t=a.spendByModel||{},o=a.monitorByModel||{},n=a.agentCountsByModel||{},r=a.usageByModelCache||{},i=a.modelTests||{},l=a.modelQualifications||{},u=a.qualityBench||{},s=a.quarantines||{},c=String(a.searchQuery||"").trim().toLowerCase(),p=Array.isArray(a.selectedProviders)?a.selectedProviders:[],m=new Set(p),d=a.stateFilter??(a.showDisabled?"all":"active"),v=a.designationFilter??"all",y=a.qualityFilter??"all",f=a.costFilter??"all",g=a.sortBy??"most_used_30d",k=a.catalogSnapshot?aa(a.catalogSnapshot):[],_=k.length>0,h=_?vo(k):a.activeGroups,S=_?Object.fromEntries(h.map(F=>[F.id,F])):a.activeGroupsMap;let b=a.models||[];if(_&&a.catalogSnapshot){const F=new Map;for(const D of k)for(const Q of fo(D.provider_id,a.catalogSnapshot)){const V=F.get(Q.id);if(V){const j=Array.isArray(V.groups)?[...V.groups]:[];j.includes(D.provider_id)||j.push(D.provider_id),V.groups=j}else F.set(Q.id,{id:Q.id,name:Q.name,primaryGroup:D.provider_id,groups:[D.provider_id]})}b=Array.from(F.values())}const w=[],x={};for(const F of b){const D=String(F?.id||"").trim();if(!D)continue;const Q=_&&Array.isArray(F.groups)&&F.groups.length>0?F.groups:a.getModelGroups(F,S),V=e.has(D),j=(a.selectedGroup!=="all"&&Q.includes(a.selectedGroup)?a.selectedGroup:null)||(F.primaryGroup&&S[F.primaryGroup]?F.primaryGroup:null)||Q[0]||"nexusmind_openai",ue=vn(j,S),ae=S[j],E=xa({model:D,platform:ae?.platformKey,groupId:j,groupLabel:ue});x[E]=(x[E]??0)+1;const Y=Number(n[D]??0),J=r[D],R=typeof t[D]=="number"?t[D]:typeof J?.actual_cost=="number"?J.actual_cost:typeof J?.cost=="number"?J.cost:null,ge=typeof R=="number"&&Number.isFinite(R)&&R>0?R:null,oe=pd(F,J,a.catalogSnapshot,j),be=md(oe),te=i[D],re=l[D],pe=o[D],Te=u[D],_e=typeof pe?.p50Ms=="number"&&pe.p50Ms>0?pe.p50Ms:typeof te?.latency=="number"&&te.latency>0?te.latency:typeof Te?.latencyMs=="number"&&Te.latencyMs>0?Te.latencyMs:typeof J?.avgLatencyMs=="number"&&J.avgLatencyMs>0?J.avgLatencyMs:null,Je=gd(re,Te),Qe=fd({isDisabled:V,testRes:te,qualRes:re,monitor:pe,qualityBench:Te,quarantine:s[D]}),B=a.vipPolicy?za(D,j,a.vipPolicy,a.disabledModels):V?"blocked":"auto";w.push({id:D,item:F,brand:E,isDisabled:V,groupId:j,groups:Q,groupLabel:ue,agentCount:Y,usageSubtext:sd(Y),spend30dUsd:ge,costPerMillionUsd:oe,costBucket:be,latencyP50Ms:_e,qualityBucket:Je.bucket,qualityScore:Je.score,status:Qe,accessMode:B,testRes:te,qualRes:re})}const N=F=>!c||F.id.toLowerCase().includes(c)||F.groupLabel.toLowerCase().includes(c)||(qt[F.brand]||"").toLowerCase().includes(c),M=F=>m.size===0||m.has(F.brand),C=F=>a.selectedGroup==="all"||F.groups.includes(a.selectedGroup),$=F=>d==="all"||(d==="active"?!F.isDisabled:F.isDisabled),q=F=>v==="all"||F.accessMode===v,z=F=>y==="all"||F.qualityBucket===y,I=F=>f==="all"||F.costBucket===f,K={providers:{},groups:{all:0},state:{active:0,disabled:0,all:0},designation:{all:0,auto:0,vip:0,blocked:0},quality:{all:0,approved:0,rejected:0,unmeasured:0},cost:{all:0,free:0,up_to_1:0,up_to_5:0,above_5:0}};for(const F of h)K.groups[F.id]=0;const P=[],H=[];for(const F of w){const D=N(F),Q=M(F),V=C(F),j=$(F),ue=q(F),ae=z(F),E=I(F);if(D&&V&&j&&ue&&ae&&E&&(K.providers[F.brand]=(K.providers[F.brand]??0)+1),D&&Q&&j&&ue&&ae&&E){K.groups.all+=1;for(const Y of F.groups)K.groups[Y]=(K.groups[Y]??0)+1}D&&Q&&V&&ue&&ae&&E&&(K.state.all+=1,F.isDisabled?K.state.disabled+=1:K.state.active+=1),D&&Q&&V&&j&&ae&&E&&(K.designation.all+=1,K.designation[F.accessMode]+=1),D&&Q&&V&&j&&ue&&E&&(K.quality.all+=1,K.quality[F.qualityBucket]+=1),D&&Q&&V&&j&&ue&&ae&&(K.cost.all+=1,F.costBucket!=="unknown"&&(K.cost[F.costBucket]+=1)),D&&Q&&V&&ue&&ae&&E&&(F.isDisabled?H.push(F):P.push(F))}P.sort((F,D)=>vd(F,D,g)),H.sort((F,D)=>g==="most_used_30d"?F.id.localeCompare(D.id):vd(F,D,g));let L;d==="disabled"?L=[...H]:d==="all"?L=[...P,...H]:L=[...P];const Z=Object.keys(x).sort((F,D)=>{const Q=K.providers[F]??0,V=K.providers[D]??0;if(V!==Q)return V-Q;const j=x[F]??0,ue=x[D]??0;return ue!==j?ue-j:(qt[F]||F).localeCompare(qt[D]||D)});return{visibleRows:L,activeRows:P,disabledRows:H,activeCount:P.length,disabledCount:H.length,totalInScope:P.length+H.length,totalCatalogCount:w.length,groupCounts:K.groups,facetCounts:K,availableProviders:Z}}function Np(a=new Date){const e=new Date(a.getTime()),t=new Date(a.getTime());t.setDate(t.getDate()-29);const o=n=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;return{start_date:o(t),end_date:o(e)}}const yd=`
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
`+Cl+Jo;function Mp(a,e){if(a.confirmAction!==e.confirmAction||a.hostUI!==e.hostUI||a.hostIcons!==e.hostIcons)return!1;const t=a.row,o=e.row;return t.id===o.id&&t.brand===o.brand&&t.isDisabled===o.isDisabled&&t.groupLabel===o.groupLabel&&t.agentCount===o.agentCount&&t.spend30dUsd===o.spend30dUsd&&t.costPerMillionUsd===o.costPerMillionUsd&&t.latencyP50Ms===o.latencyP50Ms&&t.status.state===o.status.state&&t.status.label===o.status.label&&t.status.tone===o.status.tone&&t.status.detail===o.status.detail&&t.accessMode===o.accessMode&&t.testRes===o.testRes&&t.qualRes===o.qualRes}function bd(a){const e=a.react,t=e.createElement;function o(i){var l,u,s,c,p,m,d,v,y,f;const{row:g,confirmAction:k,hostIcons:_,hostUI:h}=i,S=ld(g.spend30dUsd),b=ud(g.latencyP50Ms),w=g.status.tone==="ok"?"ok":g.status.tone==="warn"?"warn":g.status.tone==="danger"?"danger":void 0;return t("div",{key:g.id,className:`nm-models-row nm-num${g.isDisabled?" is-disabled":""}`,"data-model-row":g.id,"data-model-disabled":g.isDisabled?"true":"false","data-model-state":g.status.state,"data-model-brand":g.brand,"data-model-price":dd(g.costPerMillionUsd)},t("div",{className:"nm-models-name-wrap"},et(e,{brand:g.brand,model:g.id,platform:g.groupLabel,hostIcons:_,size:18}),t("div",{className:"nm-models-name-col"},t("div",{className:"nm-models-name-line"},t("span",{className:"nm-models-name",title:g.id},g.id),g.accessMode==="vip"&&!g.isDisabled&&t("span",{className:"nm-pill","data-tone":"warn"},"VIP")),t("span",{className:"nm-models-sub"},g.usageSubtext))),t("span",{className:"nm-models-col-group nm-models-cell-muted",title:g.groupLabel},g.groupLabel),t("span",{className:"nm-models-col-spend"},S),t("span",{className:"nm-models-col-latency nm-models-cell-muted"},b),t("span",{className:"nm-models-col-status nm-models-status",title:g.status.detail||g.status.label},t("i",{className:"nm-led","data-tone":w,"aria-hidden":"true"}),t("span",null,g.status.label)),t("div",{className:"nm-models-row-actions"},k?t("div",{className:"nm-models-row-confirm","data-row-confirm":g.id},t("span",null,k==="block"?"Bloquear?":"Desativar?"),t("button",{type:"button",className:"nm-btn","data-row-confirm-cancel":"true",onClick:i.onCancelConfirm},"Cancelar"),t("button",{type:"button",className:"nm-btn","data-variant":"danger","data-row-confirm-accept":k,onClick:()=>i.onAcceptConfirm(g.id,k)},"Confirmar")):t(e.Fragment,null,lt(e,{kind:"test","aria-label":((l=g.testRes)==null?void 0:l.status)==="testing"?"Testando modelo":"Testar modelo",title:((u=g.testRes)==null?void 0:u.status)==="ok"&&typeof g.testRes.latency=="number"?`Testado (${g.testRes.latency} ms)`:((s=g.testRes)==null?void 0:s.status)==="error"?g.testRes.errorMsg||"Falha no teste":"Testar modelo",active:((c=g.testRes)==null?void 0:c.status)==="ok",busy:((p=g.testRes)==null?void 0:p.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"test","data-model-id":g.id},onClick:()=>i.onTest(g.id)}),lt(e,{kind:"qualify","aria-label":((m=g.qualRes)==null?void 0:m.status)==="testing"?"Qualificando modelo":"Qualificar modelo",title:((d=g.qualRes)==null?void 0:d.status)==="approved"?`Qualificado (${g.qualRes.score??100} pts)`:((v=g.qualRes)==null?void 0:v.status)==="rejected"?g.qualRes.error||"N\xE3o qualificado":"Qualificar para Tiers",active:((y=g.qualRes)==null?void 0:y.status)==="approved",busy:((f=g.qualRes)==null?void 0:f.status)==="testing",hostUI:h,dataAttrs:{"data-row-action":"qualify","data-model-id":g.id},onClick:()=>i.onQualify(g.id)}),br(e,`Modo de acesso de ${g.id}`,[lt(e,{kind:"auto","aria-label":"Modo Autom\xE1tico",title:"Modo Autom\xE1tico",active:g.accessMode==="auto",hostUI:h,dataAttrs:{"data-row-mode":"auto","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"auto")}),lt(e,{kind:"vip","aria-label":"Modo VIP",title:"Modo VIP",active:g.accessMode==="vip",hostUI:h,dataAttrs:{"data-row-mode":"vip","data-model-id":g.id},onClick:()=>i.onSetAccessMode(g.id,"vip")}),lt(e,{kind:"block","aria-label":"Bloquear modelo",title:"Bloquear modelo",active:g.accessMode==="blocked",destructive:!0,hostUI:h,dataAttrs:{"data-row-mode":"blocked","data-model-id":g.id},onClick:()=>{g.accessMode!=="blocked"&&i.onRequestConfirm(g.id,"block")}})]),lt(e,{kind:"power","aria-label":g.isDisabled?"Ativar modelo":"Desativar modelo",title:g.isDisabled?"Ativar modelo":"Desativar modelo",active:!g.isDisabled,destructive:!g.isDisabled,hostUI:h,dataAttrs:{"data-row-action":"toggle","data-model-id":g.id},onClick:()=>{g.isDisabled?i.onToggleEnable(g.id):i.onRequestConfirm(g.id,"toggle")}}))),t("div",{className:"nm-models-mobile-meta"},t("span",null,g.groupLabel),t("span",null,S),t("span",null,b),t("span",{className:"nm-models-status"},t("i",{className:"nm-led","data-tone":w,"aria-hidden":"true"}),t("span",null,g.status.label))))}const n=typeof e.memo=="function",r=n?e.memo(o,Mp):o;return function(i){const l=i.storageKey||ed,u=i.persistFilters!==!1,[s,c]=e.useState(()=>{const B={...mn,providers:[],state:i.initialShowDisabled?"all":"active"},ve=u?_l(l,B,ad):B;return typeof i.initialShowDisabled=="boolean"&&(ve.state=i.initialShowDisabled?"all":"active"),ve}),[p,m]=e.useState(s.search),[d,v]=e.useState(1),[y,f]=e.useState(()=>typeof i.initialFiltersOpen=="boolean"?i.initialFiltersOpen:Jr(s)>0),[g,k]=e.useState(!!i.initialBulkMenuOpen),[_,h]=e.useState(null),[S,b]=e.useState(i.initialPendingConfirmAction??null),w=e.useMemo(()=>Fa(a),[]);e.useEffect(()=>{if(p===s.search)return;const B=setTimeout(()=>{c(ve=>ve.search===p?ve:{...ve,search:p}),v(1)},bl);return()=>clearTimeout(B)},[p,s.search]),e.useEffect(()=>{u&&Sl(l,s)},[u,l,s]);const x=!i.initialSpendByModel&&i.token?Xr(i.token):null,[N,M]=e.useState(()=>i.initialSpendByModel||x?.spendByModel||{}),[C,$]=e.useState(()=>i.initialMonitorByModel||x?.monitorByModel||{}),[q,z]=e.useState(()=>x?.telemetryNote??null),[I,K]=e.useState(()=>i.initialAgentCountsByModel||fn(a));e.useEffect(()=>{if(i.initialAgentCountsByModel)return;K(fn(a));const B=a?.agents;if(typeof B?.subscribe=="function")try{const ve=B.subscribe(()=>{K(fn(a))});return()=>{typeof ve=="function"&&ve()}}catch{}},[i.initialAgentCountsByModel]),e.useEffect(()=>{if(i.initialSpendByModel&&i.initialMonitorByModel)return;let B=!1;return(async()=>{var ve,Ke,Ge,ot,Ie,T;let le=String(i.token||"").trim();if(!le&&typeof i.loadToken=="function")try{le=String(await i.loadToken()||"").trim()}catch{}if(!le||B)return;const he=Xr(le);if(he){M(he.spendByModel),$(he.monitorByModel),z(he.telemetryNote);return}const{start_date:ye,end_date:Ue}=Np();let xe={},Ee={},Ve=null;if(Pt(le)){const je=Tt(a,{getToken:()=>le}),[W,O]=await Promise.all([je.fetchPaginatedUsageLogs({start_date:ye,end_date:Ue,pageSize:100,maxPages:5}).catch(()=>null),Ya(a).catch(()=>null)]);if(B)return;if(W!=null&&W.data&&Array.isArray(W.data.byModel)){for(const me of W.data.byModel){if(!(me!=null&&me.model))continue;const se=typeof me.actual_cost=="number"?me.actual_cost:me.cost;typeof se=="number"&&Number.isFinite(se)&&(xe[me.model]=se)}W.data.notice?Ve=`Gasto de 30 dias (${W.data.notice})`:W.status==="stale"&&(Ve="Gasto de 30 dias em cache local")}const ne=O?.by_model;if(ne&&typeof ne=="object")for(const[me,se]of Object.entries(ne)){const Ce=typeof se?.p50_latency_ms=="number"?se.p50_latency_ms:null,Le=typeof se?.total=="number"?se.total:0,dt=typeof se?.ok=="number"?se.ok:Le,nt=Le>0?Math.max(0,(Le-dt)/Le):null;Ee[me]={p50Ms:Ce,health:nt!==null&&nt>=.05?"degraded":"healthy",errorRate:nt}}}else{const je=ga(a,{getToken:()=>le}),W=Hr(a),[O,ne]=await Promise.all([je.getDashboardModels({start_date:ye,end_date:Ue}).catch(()=>null),Fr(W,le,{range:"24h"}).catch(()=>null)]);if(B)return;if(O!=null&&O.data&&Array.isArray(O.data.models)){for(const me of O.data.models){if(!(me!=null&&me.model))continue;const se=typeof me.actual_cost=="number"?me.actual_cost:me.cost;typeof se=="number"&&Number.isFinite(se)&&(xe[me.model]=se)}O.status==="stale"&&(Ve="Gasto de 30 dias em cache (API indispon\xEDvel no momento)")}if(ne!=null&&ne.data&&Array.isArray(ne.data.items))for(const me of ne.data.items){const se=String(me?.model||"").trim();if(!se)continue;const Ce=typeof((Ke=(ve=me?.metrics)==null?void 0:ve.ttft)==null?void 0:Ke.p50_ms)=="number"?me.metrics.ttft.p50_ms:typeof((ot=(Ge=me?.metrics)==null?void 0:Ge.duration)==null?void 0:ot.p50_ms)=="number"?me.metrics.duration.p50_ms:null;Ee[se]={p50Ms:Ce,health:((Ie=me?.health)==null?void 0:Ie.overall)??null,errorRate:typeof((T=me?.metrics)==null?void 0:T.error_rate)=="number"?me.metrics.error_rate:null}}}rd(le,{spendByModel:xe,monitorByModel:Ee,telemetryNote:Ve}),M(xe),$(Ee),z(Ve)})(),()=>{B=!0}},[i.token]);const[P,H]=e.useState({}),L=e.useMemo(()=>i.catalogSnapshot?aa(i.catalogSnapshot):[],[i.catalogSnapshot]),Z=e.useMemo(()=>L.filter(B=>B.needs_key_paste),[L]),F=e.useMemo(()=>new Set(Z.map(B=>B.provider_id)),[Z]),D=e.useMemo(()=>L.length>0?vo(L):i.activeGroups,[L,i.activeGroups]),Q=e.useMemo(()=>{if(L.length===0)return i.activeGroupsMap;const B={};for(const ve of D)B[ve.id]=ve;return B},[L.length,D,i.activeGroupsMap]),V=e.useMemo(()=>hd({models:i.models,disabledModels:i.disabledModels,activeGroups:D,activeGroupsMap:Q,getModelGroups:i.getModelGroups,selectedGroup:s.group,searchQuery:s.search,showDisabled:s.state==="all",selectedProviders:s.providers,stateFilter:s.state,designationFilter:s.designation,qualityFilter:s.quality,costFilter:s.cost,sortBy:s.sort,spendByModel:N,monitorByModel:C,agentCountsByModel:I,usageByModelCache:i.usageByModelCache,modelTests:i.modelTests,modelQualifications:i.modelQualifications,qualityBench:i.qualityBench,quarantines:i.quarantines,vipPolicy:i.vipPolicy,catalogSnapshot:i.catalogSnapshot}),[i.models,i.disabledModels,D,Q,i.getModelGroups,s,N,C,I,i.usageByModelCache,i.modelTests,i.modelQualifications,i.qualityBench,i.quarantines,i.vipPolicy,i.catalogSnapshot]),j=e.useMemo(()=>kl(V.visibleRows.length,d,s.pageSize),[V.visibleRows.length,d,s.pageSize]),ue=e.useMemo(()=>V.visibleRows.slice(j.startIndex,j.endIndex),[V.visibleRows,j.startIndex,j.endIndex]),ae=e.useRef(i);ae.current=i;const E=e.useMemo(()=>({onTest:B=>void ae.current.onTestSingleModel(B),onQualify:B=>void ae.current.onQualifySingleModel(B),onSetAccessMode:(B,ve)=>{h(null),ae.current.onSetModelAccessMode(B,ve)},onRequestConfirm:(B,ve)=>{k(!1),h({modelId:B,action:ve})},onCancelConfirm:()=>h(null),onAcceptConfirm:(B,ve)=>{h(null),ve==="block"?ae.current.onSetModelAccessMode(B,"blocked"):ae.current.onToggleModel(B)},onToggleEnable:B=>{k(!1),ae.current.onToggleModel(B)}}),[]),Y=(B,ve)=>{c(Ke=>({...Ke,[B]:ve})),v(1)},J=B=>{const ve=B;c(Ke=>{const Ge=Ke.providers.includes(ve)?Ke.providers.filter(ot=>ot!==ve):[...Ke.providers,ve];return{...Ke,providers:Ge}}),v(1)},R=()=>{m(""),c(B=>({...mn,providers:[],pageSize:B.pageSize})),v(1)},ge=B=>{const ve=[...V.activeRows,...V.disabledRows].map(Ge=>Ge.id),Ke=V.activeRows.map(Ge=>Ge.id);switch(k(!1),b(null),B){case"enable_filtered":i.onEnableFilteredBulk(ve);break;case"disable_filtered":i.onDisableFilteredBulk(Ke.length>0?Ke:ve);break;case"disable_free":i.onDisableFreeBulk();break;case"test_visible":i.onBatchTestVisible(Ke);break;case"qualify_visible":i.onBatchQualifyVisible(Ke);break;case"protect_vips":i.onQuickProtectVips();break;case"disable_unavailable":i.onBatchDisableUnavailable();break;case"refresh_catalog":i.onPullModels&&i.onPullModels();break}},oe=B=>{if(k(!1),B.destructive){b(B.id);return}ge(B.id)},be=V.availableProviders.map(B=>({value:B,label:qt[B]||B,brand:B,count:V.facetCounts.providers[B]??0})),te=[{value:"all",label:"Todos",count:V.facetCounts.groups.all??0},...D.map(B=>{const ve=F.has(B.id);return{value:B.id,label:vn(B.id,Q),brand:xa({platform:B.platformKey,groupId:B.id,groupLabel:B.groupName}),count:V.facetCounts.groups[B.id]??0,disabled:!B.enabled&&!ve,title:!B.enabled&&B.disabledReason?B.disabledReason:vn(B.id,Q)}})],re=[{id:"state",label:"Estado",value:s.state,defaultValue:"active",onChange:B=>Y("state",B),options:[{value:"active",label:"Ativos",count:V.facetCounts.state.active},{value:"disabled",label:"Desativados",count:V.facetCounts.state.disabled},{value:"all",label:"Todos",count:V.facetCounts.state.all}]},{id:"designation",label:"Designa\xE7\xE3o",value:s.designation,defaultValue:"all",onChange:B=>Y("designation",B),options:[{value:"all",label:"Todas",count:V.facetCounts.designation.all},{value:"auto",label:"Auto",count:V.facetCounts.designation.auto},{value:"vip",label:"VIP",count:V.facetCounts.designation.vip},{value:"blocked",label:"Bloqueado",count:V.facetCounts.designation.blocked}]},{id:"quality",label:"Qualidade",value:s.quality,defaultValue:"all",onChange:B=>Y("quality",B),options:[{value:"all",label:"Todas",count:V.facetCounts.quality.all},{value:"approved",label:"Aprovado tool-calling",count:V.facetCounts.quality.approved},{value:"rejected",label:"Reprovado",count:V.facetCounts.quality.rejected},{value:"unmeasured",label:"Sem medi\xE7\xE3o",count:V.facetCounts.quality.unmeasured}]},{id:"cost",label:"Custo",value:s.cost,defaultValue:"all",onChange:B=>Y("cost",B),options:[{value:"all",label:"Todos",count:V.facetCounts.cost.all},{value:"free",label:"Gr\xE1tis",count:V.facetCounts.cost.free},{value:"up_to_1",label:"At\xE9 US$ 1/M",count:V.facetCounts.cost.up_to_1},{value:"up_to_5",label:"At\xE9 US$ 5/M",count:V.facetCounts.cost.up_to_5},{value:"above_5",label:"Acima de US$ 5/M",count:V.facetCounts.cost.above_5}]}],pe=p.trim()!==""||od(s),Te=t(e.Fragment,null,i.isOfflineGroups&&t("span",{className:"nm-pill","data-tone":"warn",title:"Usando lista m\xEDnima offline porque a API da conta est\xE1 indispon\xEDvel"},"Sem conex\xE3o"),t("div",{className:"nm-models-actions-anchor"},t("button",{type:"button",className:"nm-models-menu-trigger","aria-haspopup":"menu","aria-expanded":g?"true":"false","data-models-bulk-trigger":"true",onClick:()=>{h(null),k(B=>!B)}},"A\xE7\xF5es \u25BE"),g&&t("div",{className:"nm-models-popover",role:"menu","aria-label":"A\xE7\xF5es em massa","data-models-bulk-menu":"true"},Zr.map((B,ve)=>t(e.Fragment,{key:B.id},ve===3||ve===6?t("div",{className:"nm-models-menu-sep"}):null,t("button",{type:"button",role:"menuitem",className:"nm-models-menu-item","data-action-id":B.id,"data-destructive":B.destructive?"true":void 0,onClick:()=>oe(B)},B.label)))))),_e=S&&Zr.find(B=>B.id===S)||null,Je=V.disabledCount>0&&s.state!=="disabled",Qe=cd(V.disabledCount,s.state==="all");return t("div",{className:"nm-models-wrap","data-models-tab-v3":"true"},t("style",{"data-models-tab-css":"true"},yd),Nl(e,{dataFilterBarId:"models",searchValue:p,onSearchChange:B=>m(B),searchPlaceholder:"Buscar modelo ou ID",searchAriaLabel:"Buscar modelo",providerChips:be,selectedProviders:s.providers,onToggleProvider:J,groupTabs:te,selectedGroup:s.group,onSelectGroup:B=>Y("group",B),facets:re,filtersOpen:y,onToggleFiltersOpen:()=>f(B=>!B),activeFacetCount:Jr(s),sortValue:s.sort,sortOptions:id,onSortChange:B=>Y("sort",B),matchedCount:V.visibleRows.length,totalCount:V.totalCatalogCount,itemNoun:"modelos",hasActiveFilters:pe,onClearFilters:R,trailingActions:Te,hostIcons:w}),Z.length>0&&t("div",{className:"nm-missing-secrets-list","data-missing-secrets-panel":"true",style:{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"10px"}},...Z.map(B=>{const ve=P[B.provider_id]||"",Ke=i.savingLocalSecretGroup===B.provider_id;return t("div",{key:B.provider_id,className:"nm-status-banner","data-tone":"warn","data-missing-secret-group":B.provider_id,style:{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:"10px",padding:"10px 12px",borderRadius:"var(--radius-md, 8px)",border:"1px solid var(--border, currentColor)",background:"var(--surface-2, transparent)"}},t("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:"220px",flex:"1 1 240px"}},t("strong",{style:{fontSize:"13px"}},B.name),t("span",{style:{fontSize:"12px",opacity:.9}},`${B.warning||mo} \xB7 ${B.models.length} modelos no cat\xE1logo`)),t("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},t("input",{type:"password",className:"nm-input","data-paste-secret-input":B.provider_id,"aria-label":`Colar chave do grupo ${B.name}`,placeholder:"sk-...",value:ve,onChange:Ge=>H(ot=>{var Ie;return{...ot,[B.provider_id]:String(((Ie=Ge?.target)==null?void 0:Ie.value)??"")}}),style:{minWidth:"180px",padding:"6px 10px",fontSize:"12px"}}),t("button",{type:"button",className:"nm-btn","data-variant":"primary","data-save-secret-btn":B.provider_id,disabled:Ke||!ve.trim(),onClick:()=>{i.onSaveGroupLocalSecret&&ve.trim()&&i.onSaveGroupLocalSecret(B.provider_id,ve.trim())}},Ke?"Salvando...":"Salvar chave")))})),_e&&t("div",{className:"nm-models-confirm",role:"alertdialog","aria-label":_e.confirmTitle||_e.label,"data-models-confirm-dialog":_e.id},t("div",{className:"nm-models-confirm-text"},t("span",{className:"nm-models-confirm-title"},_e.confirmTitle||_e.label),t("span",{className:"nm-models-confirm-desc"},_e.confirmDescription||"Confirme para aplicar esta a\xE7\xE3o em massa.")),t("div",{className:"nm-models-confirm-btns"},t("button",{type:"button",className:"nm-btn","data-confirm-cancel":"true",onClick:()=>b(null)},"Cancelar"),t("button",{type:"button",className:"nm-btn","data-variant":"danger","data-confirm-accept":_e.id,onClick:()=>ge(_e.id)},"Confirmar"))),t("section",{className:"nm-models-panel","aria-label":"Lista de modelos"},t("div",{className:"nm-models-row is-head",role:"row","data-models-table-head":"true"},t("span",null,"Modelo"),t("span",null,"Grupo"),t("span",null,"Gasto 30 d"),t("span",null,"Lat\xEAncia"),t("span",null,"Estado"),t("span",{className:"nm-models-head-actions"},"A\xE7\xF5es")),i.loadingCatalog&&i.models.length===0?[0,1,2,3,4].map(B=>t("div",{key:`skel-${B}`,className:"nm-models-skel-row"},t("span",{className:"nm-skeleton",style:{height:"16px",width:"70%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"80%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"75%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"65%"}}),t("span",{className:"nm-skeleton",style:{height:"14px",width:"70%"}}),t("span",{className:"nm-skeleton",style:{height:"20px",width:"20px"}}))):ue.length===0?t("div",{className:"nm-models-empty","data-models-empty":"true"},t("span",{className:"nm-models-empty-title"},i.models.length===0?"Nenhum modelo carregado ainda.":"Nenhum modelo com esses filtros"),t("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",justifyContent:"center"}},pe&&t("button",{type:"button",className:"nm-btn","data-empty-clear-filters":"true",onClick:R},"Limpar filtros"),V.disabledCount>0&&s.state==="active"&&t("button",{type:"button",className:"nm-btn","data-empty-show-disabled":"true",onClick:()=>Y("state","all")},"Mostrar desativados"),i.models.length===0&&i.onPullModels&&t("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:()=>{var B;return void((B=i.onPullModels)==null?void 0:B.call(i))}},"Atualizar cat\xE1logo"))):ue.map(B=>{const ve={row:B,confirmAction:_&&_.modelId===B.id?_.action:null,hostIcons:w,hostUI:i.hostUI,onTest:E.onTest,onQualify:E.onQualify,onSetAccessMode:E.onSetAccessMode,onRequestConfirm:E.onRequestConfirm,onCancelConfirm:E.onCancelConfirm,onAcceptConfirm:E.onAcceptConfirm,onToggleEnable:E.onToggleEnable};return n?t(r,{key:B.id,...ve}):o(ve)}),Ml(e,{pagination:j,onPageChange:B=>v(B),onPageSizeChange:B=>Y("pageSize",B)}),Je&&t("div",{className:"nm-models-footer","data-models-disabled-footer":"true"},t("span",{className:"nm-num"},Qe.text),t("button",{type:"button",className:"nm-models-linkbtn","data-models-toggle-disabled":"true",onClick:()=>Y("state",s.state==="all"?"active":"all")},Qe.actionLabel))),q&&t("div",{className:"nm-models-source-note"},q))}}const Ap=`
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
`,ja=["actual_cost","requests","total_tokens"],Yr=[{id:"today",label:"Hoje"},{id:"7d",label:"7 d"},{id:"30d",label:"30 d"}];function ei(a,e){if(e==="all")return[...ja];const t=new Set(a.length>0?a:ja);if(t.has(e)){if(t.size===1)return[e];t.delete(e)}else t.add(e);return ja.filter(o=>t.has(o))}function hn(a){return a<10?`0${a}`:String(a)}function xd(a){return`${a.getFullYear()}-${hn(a.getMonth()+1)}-${hn(a.getDate())}`}function kd(){try{const a=Intl.DateTimeFormat().resolvedOptions().timeZone;if(a&&typeof a=="string")return a}catch{}return"UTC"}function Ka(a,e=new Date,t=kd()){const o=new Date(e.getTime()),n=new Date(e.getTime());let r="day";return a==="today"?r="hour":a==="7d"?(n.setDate(n.getDate()-6),r="day"):(n.setDate(n.getDate()-29),r="day"),{period:a,start_date:xd(n),end_date:xd(o),granularity:r,timezone:t}}function ti(a){const e=bn(a.start_date),t=bn(a.end_date);if(!e||!t)return{...a};const o=Date.UTC(e.year,e.month-1,e.day),n=Date.UTC(t.year,t.month-1,t.day),r=Math.max(1,Math.round((n-o)/864e5)+1),i=o-864e5,l=i-(r-1)*864e5,u=s=>{const c=new Date(s);return`${c.getUTCFullYear()}-${hn(c.getUTCMonth()+1)}-${hn(c.getUTCDate())}`};return{period:a.period,start_date:u(l),end_date:u(i),granularity:a.granularity,timezone:a.timezone}}function yn(a,e,t=!0){if(typeof a!="number"||!Number.isFinite(a)||typeof e!="number"||!Number.isFinite(e)||e<=0)return{pct:null,label:null,tone:"neutral"};const o=Math.round((a-e)/e*100),n=`${o>0?"+":o<0?"\u2212":""}${Math.abs(o)}% vs per\xEDodo anterior`,r=o===0?"neutral":t?o<0?"ok":"warn":o>0?"ok":"warn";return{pct:o,label:n,tone:r}}const zp=new Intl.PluralRules("pt-BR");function Qt(a){return typeof a!="number"||!Number.isFinite(a)?"\u2014":Math.round(a).toLocaleString("pt-BR")}function Wa(a,e,t){const o=typeof a=="number"&&Number.isFinite(a)?Math.abs(Math.round(a)):0;return zp.select(o)==="one"&&o===1?e:t}function Co(a,e,t){return`${Qt(a)} ${Wa(a,e,t)}`}function At(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const e=Math.abs(a),t=a<0?"-":"";return e>=1e9?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e9)}B`:e>=1e6?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(e/1e6)}M`:e>=1e3?`${t}${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}).format(e/1e3)}k`:Qt(a)}function _t(a){if(typeof a!="number"||!Number.isFinite(a))return"\u2014";const e=Math.abs(a),t=e>0&&e<.01?4:2,o=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:t,maximumFractionDigits:t}).format(e);return a<0?`-US$ ${o}`:`US$ ${o}`}function ai(a){return typeof a!="number"||!Number.isFinite(a)||a<0?"\u2014":a>=1e3?`${new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}).format(a/1e3)} s`:`${Math.round(a)} ms`}function wd(a){if(!a)return"\u2014";const e=Date.parse(a);if(!Number.isFinite(e))return"\u2014";try{return new Date(e).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return a.slice(0,16).replace("T"," ")}}const _d=["jan.","fev.","mar.","abr.","mai.","jun.","jul.","ago.","set.","out.","nov.","dez."];function bn(a){const e=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(a||"").trim());return e?{year:Number(e[1]),month:Number(e[2]),day:Number(e[3])}:null}function oi(a,e){const t=bn(a),o=bn(e);if(!t||!o)return a&&e&&a===e?a:`${a} a ${e}`;const n=_d[t.month-1]||String(t.month),r=_d[o.month-1]||String(o.month);return t.year===o.year&&t.month===o.month&&t.day===o.day?`${t.day} de ${n}`:t.year===o.year&&t.month===o.month?`${t.day} a ${o.day} de ${r}`:t.year===o.year?`${t.day} de ${n} a ${o.day} de ${r}`:`${t.day} de ${n} de ${t.year} a ${o.day} de ${r} de ${o.year}`}function ht(a){var e,t,o,n;return!a||a.status!=="error"?null:ha((e=a.error)==null?void 0:e.http_status,(t=a.error)==null?void 0:t.message)?xt:(o=a.error)!=null&&o.http_status?`erro: ${a.error.http_status}`:`erro: ${((n=a.error)==null?void 0:n.message)||"indispon\xEDvel"}`}function Ga(a){return a?a.status==="live"||a.status==="empty"?"live":a.status==="stale"?"stale":"error":"stale"}function Sd(a){if(!Array.isArray(a)||a.length===0)return[];const e=new Map;for(const t of a){const o=typeof t?.status_code=="number"&&Number.isFinite(t.status_code)?t.status_code:0;let n=e.get(o);n||(n={status_code:o,count:0,categories:{},latest_at:null,sample_message:null},e.set(o,n)),n.count+=1;const r=(t?.category||t?.error_type||t?.error_phase||"outro").trim()||"outro";n.categories[r]=(n.categories[r]||0)+1,t!=null&&t.created_at&&(!n.latest_at||t.created_at>n.latest_at)&&(n.latest_at=t.created_at),!n.sample_message&&t!=null&&t.message&&t.message.trim()&&(n.sample_message=t.message.trim())}return Array.from(e.values()).sort((t,o)=>o.count-t.count||o.status_code-t.status_code)}function Cd(a,e){if(!Array.isArray(a)||a.length===0)return[];const t=e&&typeof e=="object"?e:null;return a.map(o=>{var n;const r=t?t[String(o.id)]:void 0,i=r&&typeof r.today_actual_cost=="number"&&Number.isFinite(r.today_actual_cost)?r.today_actual_cost:null,l=r&&typeof r.total_actual_cost=="number"&&Number.isFinite(r.total_actual_cost)?r.total_actual_cost:null,u=typeof o.quota=="number"&&Number.isFinite(o.quota)?o.quota:null,s=typeof o.quota_used=="number"&&Number.isFinite(o.quota_used)?o.quota_used:null;return{id:o.id,name:o.name||`Chave #${o.id}`,status:o.status||"unknown",group_name:((n=o.group)==null?void 0:n.name)||null,today_cost:i,total_cost:l,quota:u,quota_used:s,last_used_at:o.last_used_at||null}}).sort((o,n)=>{const r=o.total_cost??-1,i=n.total_cost??-1;if(i!==r)return i-r;const l=o.today_cost??-1,u=n.today_cost??-1;return u!==l?u-l:o.name.localeCompare(n.name)})}function Nd(a){var e,t,o;if(!a)return[];const n=(e=a.snapshot.data)==null?void 0:e.trend;if(Array.isArray(n)&&n.length>0)return n;const r=(o=(t=a.trendFallback)==null?void 0:t.data)==null?void 0:o.trend;return Array.isArray(r)&&r.length>0?r:[]}function Md(a){var e;const t=(e=a?.snapshot.data)==null?void 0:e.models;return!Array.isArray(t)||t.length===0?[]:[...t].sort((o,n)=>(n.actual_cost||0)-(o.actual_cost||0)||(n.requests||0)-(o.requests||0))}function Ad(a,e){if(!a)return"";if(e==="hour"){const o=a.match(/(\d{2}:\d{2})/);return o?o[1]:a.slice(-5)}const t=a.match(/(\d{4})-(\d{2})-(\d{2})/);return t?`${t[3]}/${t[2]}`:a}function zd(a){return a>=500?"danger":a===429||a>=400?"warn":"info"}function $p(a){const e=a.toLowerCase();return e==="active"?"ok":e==="inactive"||e==="disabled"?"warn":e==="revoked"||e==="expired"?"danger":"neutral"}function No(a,e){var t;const o=e.state==="live"?"ok":e.state==="stale"?"warn":"danger",n=e.label||(e.state==="live"?"Ao vivo":e.state==="stale"?e.revalidating?"Em cache (atualizando\u2026)":"Em cache":"Erro"),r=ho(e.updatedAt),i=(t=e.hostUI)==null?void 0:t.RelativeTime,l=e.updatedAt&&typeof i=="function"&&r!==null?a.createElement(i,{timestamp:r}):e.updatedAt?`atualizado ${Xo(e.updatedAt)}`:null;return a.createElement("span",{className:"ut-meta","data-state":e.state,title:e.source},a.createElement("span",{className:"ut-meta-status"},a.createElement("span",{className:"ut-dot","data-tone":o,"aria-hidden":"true"}),a.createElement("span",null,n)),l?a.createElement("span",{className:"nm-num"},l):null)}function ni(a,e,t){return`usage_above_fold_v1:${a}:${e}:${t}`}function la(a,e){return{status:"empty",data:e,fetched_at:null,source:"none",route:a}}function Pp(a){let e=0,t=0,o=0,n=0,r=0,i=0,l=0,u=0,s=0;for(const c of a){const p=Number(c.cache_creation_tokens||0),m=Number(c.cache_read_tokens||0);e+=Number(c.requests||0),t+=Number(c.input_tokens||0),o+=Number(c.output_tokens||0),n+=p,r+=m,i+=p+m,l+=Number(c.total_tokens||0),u+=Number(c.cost||0),s+=Number(c.actual_cost??c.cost??0)}return{total_requests:e,total_input_tokens:t,total_output_tokens:o,total_cache_creation_tokens:n,total_cache_read_tokens:r,total_cache_tokens:i,total_tokens:l,total_cost:u,total_actual_cost:s,average_duration_ms:0}}function ri(a,e,t){var o,n,r;const i=t?.now||new Date,l=Ka(e,i,t?.timezone),u=t?.granularity||l.granularity,s=ds(a,{start_date:l.start_date,end_date:l.end_date,timezone:l.timezone}),c=us(a,ni(e,l.start_date,l.end_date));if(!s&&!(c!=null&&c.data))return null;const p=s?.points||[],m=s?.fetched_at||c?.fetched_at||i.toISOString(),d=((o=c?.data)==null?void 0:o.stats)??(p.length>0?Pp(p):null),v=((n=c?.data)==null?void 0:n.previousStats)??null,y=Array.isArray((r=c?.data)==null?void 0:r.models)?c.data.models:[];return{period:e,granularity:u,range:l,stats:{status:d?"stale":"empty",data:d,fetched_at:m,source:"cache",route:"cache:shared"},previousStats:v?{status:"stale",data:v,fetched_at:m,source:"cache",route:"cache:shared"}:null,snapshot:{status:p.length>0||y.length>0?"stale":"empty",data:{generated_at:m,start_date:l.start_date,end_date:l.end_date,granularity:u,trend:p,models:y},fetched_at:m,source:"cache",route:"cache:shared_daily_curve"},trendFallback:null,apiKeys:la("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:la("lazy:api_keys_usage",{stats:{}}),errors:la("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:la("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:null,belowFoldLoaded:!1}}async function ii(a,e,t){var o;const n=t?.now||new Date,r=Ka(e,n,t?.timezone),i=ti(r),l=t?.granularity||r.granularity,u=t?.mcpClient||Tt(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>n.getTime()}),s={start_date:r.start_date,end_date:r.end_date,timezone:r.timezone},c=uo(n.getTime()),[p,m,d]=await Promise.all([u.getUsageStats({...s,todayDateKey:c}),u.fetchDailyUsageCurve({start_date:r.start_date,end_date:r.end_date,timezone:r.timezone,concurrency:t?.maxConcurrency??6,todayDateKey:c}),u.getUsageStats({start_date:i.start_date,end_date:i.end_date,timezone:i.timezone,todayDateKey:c})]),v=((o=m.data)==null?void 0:o.trend)||[],y=m.status==="error"?"error":m.status==="stale"?"stale":v.length>0?"live":"empty",f={status:y,data:y==="error"?null:{generated_at:m.fetched_at||n.toISOString(),start_date:r.start_date,end_date:r.end_date,granularity:l,trend:v,models:[]},fetched_at:m.fetched_at||p.fetched_at,source:m.source,route:"mcp:user_get_usage_stats(above_fold)",error:y==="error"?m.error:void 0};return(p.data||d.data)&&tr(t?.storage,ni(e,r.start_date,r.end_date),{stats:p.data,previousStats:d.data},p.fetched_at||m.fetched_at||n.toISOString(),"mcp:above_fold"),{period:e,granularity:l,range:r,stats:p,previousStats:d,snapshot:f,trendFallback:null}}async function si(a,e,t){var o,n,r,i,l,u,s;const c=t?.now||new Date,p=t?.mcpClient||Tt(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>c.getTime()}),m={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[d,v]=await Promise.all([p.fetchPaginatedUsageLogs({...m,pageSize:100,maxPages:t?.maxLogPages??5}),p.listApiKeys({page:1,page_size:100})]),y=((o=d.data)==null?void 0:o.byModel)||[],f={},g=((n=d.data)==null?void 0:n.byApiKey)||{};for(const[S,b]of Object.entries(g))f[S]={api_key_id:Number(S),today_actual_cost:b.actual_cost,total_actual_cost:b.actual_cost};const k={status:v.status==="error"?"error":Object.keys(f).length>0?d.status==="stale"?"stale":"live":"empty",data:v.status==="error"?null:{stats:f},fetched_at:d.fetched_at||v.fetched_at,source:d.source,route:"mcp:user_list_usage",error:v.status==="error"?v.error:void 0},_={status:"empty",data:{items:[],total:0,page:1,page_size:100,pages:0},fetched_at:d.fetched_at||v.fetched_at,source:d.source,route:"mcp:unavailable"},h=d.status==="error"?{status:"error",data:null,fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error}:{status:d.status,data:{items:((r=d.data)==null?void 0:r.items)||[],total:((i=d.data)==null?void 0:i.total)||0,page:1,page_size:((l=d.data)==null?void 0:l.pageSize)||100,pages:((u=d.data)==null?void 0:u.pagesFetched)||1},fetched_at:d.fetched_at,source:d.source,route:d.route,error:d.error};return{models:y,apiKeys:v,apiKeysUsage:k,errors:_,logs:h,logsNotice:((s=d.data)==null?void 0:s.notice)??null,fetchedAt:d.fetched_at||v.fetched_at||c.toISOString()}}async function li(a,e,t){var o,n,r,i,l;const u=t?.now||new Date,s=Ka(e,u,t?.timezone),c=ti(s),p=t?.granularity||s.granularity,m={start_date:s.start_date,end_date:s.end_date,timezone:s.timezone},[d,v,y]=await Promise.all([a.getUsageStats(m),a.getDashboardSnapshotV2({...m,granularity:p,include_trend:!0,include_model_stats:!0,include_group_stats:!1}),a.getUsageStats({start_date:c.start_date,end_date:c.end_date,timezone:c.timezone})]);let f=null;v.status!=="error"&&(!Array.isArray((o=v.data)==null?void 0:o.trend)||v.data.trend.length===0)&&(f=await a.getDashboardTrend({...m,granularity:p}));const g=(r=(n=v.data)==null?void 0:n.trend)!=null&&r.length?v.data.trend:(i=f?.data)==null?void 0:i.trend;return p==="day"&&Array.isArray(g)&&g.length>0&&er(t?.storage,g,{timezone:s.timezone},v.fetched_at||f?.fetched_at||u.toISOString(),v.route),(d.data||y.data)&&tr(t?.storage,ni(e,s.start_date,s.end_date),{stats:d.data,previousStats:y.data,models:((l=v.data)==null?void 0:l.models)||[]},d.fetched_at||v.fetched_at||u.toISOString(),"rest:above_fold"),{period:e,granularity:p,range:s,stats:d,previousStats:y,snapshot:v,trendFallback:f}}async function di(a,e){var t;const o={start_date:e.start_date,end_date:e.end_date,timezone:e.timezone},[n,r,i]=await Promise.all([a.listApiKeys({page:1,page_size:100}),a.listUsageErrors({...o,page:1,page_size:100}),a.listUsage({...o,page:1,page_size:100})]);let l;const u=Array.isArray((t=n.data)==null?void 0:t.items)?n.data.items.map(s=>s.id).filter(s=>typeof s=="number"&&Number.isFinite(s)):[];return u.length>0?l=await a.getApiKeysUsage(u):l={status:n.status==="error"?"error":"empty",data:n.status==="error"?null:{stats:{}},fetched_at:n.fetched_at,source:n.source,route:"/usage/dashboard/api-keys-usage",error:n.error},{models:[],apiKeys:n,apiKeysUsage:l,errors:r,logs:i,logsNotice:null,fetchedAt:l.fetched_at||i.fetched_at||r.fetched_at}}async function Tp(a,e,t){const o=Ka(e,t?.now,t?.timezone),[n,r]=await Promise.all([li(a,e,t),di(a,o)]);return{period:n.period,granularity:n.granularity,range:n.range,stats:n.stats,previousStats:n.previousStats,snapshot:n.snapshot,trendFallback:n.trendFallback,apiKeys:r.apiKeys,apiKeysUsage:r.apiKeysUsage,errors:r.errors,logs:r.logs,logsNotice:r.logsNotice,belowFoldLoaded:!0}}async function Ip(a,e,t){var o;const n=t?.now||new Date,r=Ka(e,n,t?.timezone),i=t?.mcpClient||Tt(a,{getToken:t?.getToken||(()=>null),storage:t?.storage,now:()=>n.getTime()}),[l,u]=await Promise.all([ii(a,e,{granularity:t?.granularity,now:n,timezone:t?.timezone,mcpClient:i,storage:t?.storage,maxConcurrency:t?.maxConcurrency}),si(a,r,{now:n,mcpClient:i,storage:t?.storage,maxLogPages:t?.maxLogPages})]),s=((o=l.snapshot.data)==null?void 0:o.trend)||[],c=u.models,p=l.snapshot.status==="error"&&u.logs.status==="error"?"error":l.snapshot.status==="stale"||u.logs.status==="stale"?"stale":s.length>0||c.length>0?"live":"empty",m={status:p,data:p==="error"?null:{generated_at:l.snapshot.fetched_at||u.fetchedAt||n.toISOString(),start_date:l.range.start_date,end_date:l.range.end_date,granularity:l.granularity,trend:s,models:c},fetched_at:l.snapshot.fetched_at||u.fetchedAt||l.stats.fetched_at,source:l.snapshot.source!=="none"?l.snapshot.source:u.logs.source,route:"mcp:user_get_usage_stats+user_list_usage",error:p==="error"?l.snapshot.error||u.logs.error:void 0};return{period:l.period,granularity:l.granularity,range:l.range,stats:l.stats,previousStats:l.previousStats,snapshot:m,trendFallback:null,apiKeys:u.apiKeys,apiKeysUsage:u.apiKeysUsage,errors:u.errors,logs:u.logs,logsNotice:u.logsNotice,belowFoldLoaded:!0}}function $d(a){const e=a?.react,t=Tr(e),o=vl(e);return function(n){var r,i,l,u,s,c,p,m,d,v,y;const{token:f,loadToken:g,hostUI:k=null,apiClient:_,mcpClient:h,storage:S,now:b}=n,w=b||(()=>new Date),[x,N]=e.useState("7d"),[M,C]=e.useState(null),[$,q]=e.useState(()=>[...ja]),[z,I]=e.useState(()=>ri(S,"7d",{now:w()})),[K,P]=e.useState(!1),[H,L]=e.useState(!1),[Z,F]=e.useState(()=>typeof IntersectionObserver>"u"),D=e.useRef(null),Q=e.useRef(0),V=M||(x==="today"?"hour":"day"),j=e.useCallback(async()=>f&&f.trim()?f.trim():g?g():null,[f,g]),ue=e.useRef(null);ue.current?_&&ue.current!==_&&(ue.current=_):ue.current=_||ga(a,{getToken:j,storage:S}),e.useEffect(()=>{if(Z)return;if(typeof IntersectionObserver>"u"){F(!0);return}const G=D.current;if(!G)return;const Pe=new IntersectionObserver(De=>{De.some($e=>$e.isIntersecting)&&(F(!0),Pe.disconnect())},{rootMargin:"120px 0px"});return Pe.observe(G),()=>Pe.disconnect()},[Z]);const ae=e.useCallback(async(G,Pe)=>{L(!0);try{let De;if(!_&&(h||Pt(await j()))){const $e=h?null:await j();De=await si(a,G,{now:w(),getToken:()=>$e,mcpClient:h,storage:S})}else if(ue.current)De=await di(ue.current,G);else return;if(Q.current!==Pe)return;I($e=>{var Ct;if(!$e)return $e;const Xe=((Ct=$e.snapshot.data)==null?void 0:Ct.models)||[],We=De.models.length>0?De.models:Xe,pt=$e.snapshot.data?{...$e.snapshot.data,models:We}:We.length>0?{generated_at:De.fetchedAt||w().toISOString(),start_date:$e.range.start_date,end_date:$e.range.end_date,granularity:$e.granularity,trend:[],models:We}:null;return{...$e,snapshot:{...$e.snapshot,data:pt},apiKeys:De.apiKeys,apiKeysUsage:De.apiKeysUsage,errors:De.errors,logs:De.logs,logsNotice:De.logsNotice,belowFoldLoaded:!0}})}finally{Q.current===Pe&&L(!1)}},[_,h,j,S]),E=e.useCallback(async(G,Pe)=>{const De=++Q.current,$e=w(),Ct=ri(S,G,{granularity:Pe,now:$e});Ct&&I(Ct),P(!0);try{let Xe;if(!_&&(h||Pt(await j()))){const We=h?null:await j();Xe=await ii(a,G,{granularity:Pe,now:$e,getToken:()=>We,mcpClient:h,storage:S})}else if(ue.current)Xe=await li(ue.current,G,{granularity:Pe,now:$e,storage:S});else return;if(Q.current!==De)return;I(We=>({period:Xe.period,granularity:Xe.granularity,range:Xe.range,stats:Xe.stats,previousStats:Xe.previousStats,snapshot:Xe.snapshot,trendFallback:Xe.trendFallback,apiKeys:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.apiKeys:la("lazy:api_keys",{items:[],total:0,page:1,page_size:100,pages:0}),apiKeysUsage:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.apiKeysUsage:la("lazy:api_keys_usage",{stats:{}}),errors:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.errors:la("lazy:errors",{items:[],total:0,page:1,page_size:100,pages:0}),logs:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.logs:la("lazy:logs",{items:[],total:0,page:1,page_size:100,pages:0}),logsNotice:We!=null&&We.belowFoldLoaded&&We.period===Xe.period?We.logsNotice:null,belowFoldLoaded:!1})),Z&&ae(Xe.range,De)}finally{Q.current===De&&P(!1)}},[_,h,j,S,Z,ae]);e.useEffect(()=>{E(x,V)},[x,V,E]),e.useEffect(()=>{!Z||!z||z.belowFoldLoaded||H||ae(z.range,Q.current)},[Z,z?.range.start_date,z?.range.end_date,z?.belowFoldLoaded,H,ae]);const Y=G=>{N(G==="today"||G==="30d"?G:"7d"),C(null)},J=z?.stats||null,R=((r=z?.previousStats)==null?void 0:r.data)||null,ge=z?.snapshot||null,oe=J?.data||null,be=Nd(z),te=Md(z),re=Cd((i=z?.apiKeys.data)==null?void 0:i.items,(l=z?.apiKeysUsage.data)==null?void 0:l.stats),pe=Sd((u=z?.errors.data)==null?void 0:u.items),Te=e.useMemo(()=>{var G;return oo(((G=z?.logs.data)==null?void 0:G.items)||[])},[(s=z?.logs.data)==null?void 0:s.items]),_e=ht(J)||ht(ge),Je=_e?"error":Ga(J||ge),Qe=J?.fetched_at||ge?.fetched_at||null,B=uo(w().getTime()),ve=k!=null&&k.Tabs?e.createElement(k.Tabs,{items:Yr.map(G=>({id:G.id,label:G.label})),value:x,onChange:Y,variant:"segmented"}):e.createElement("div",{className:"nm-segmented",role:"tablist","aria-label":"Per\xEDodo de uso"},...Yr.map(G=>e.createElement("button",{key:G.id,type:"button",role:"tab","aria-selected":x===G.id,className:"nm-seg-btn","data-active":x===G.id?"true":"false",onClick:()=>Y(G.id)},G.label))),Ke=e.createElement("div",{className:"nm-shell-header-row",style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"4px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h3",{className:"nm-shell-title"},"Uso"),_e?e.createElement("span",{className:"nm-pill","data-tone":"danger"},_e):null),No(e,{source:"Sub2API",updatedAt:Qe,state:Je,label:_e||void 0,revalidating:K&&Je==="stale",hostUI:k})),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},ve,e.createElement("button",{type:"button",className:"nm-btn",disabled:K,onClick:()=>void E(x,V)},K?"Atualizando\u2026":"Atualizar"))),Ge=oe&&typeof oe.total_cache_tokens=="number"?oe.total_cache_tokens:oe&&(typeof oe.total_cache_creation_tokens=="number"||typeof oe.total_cache_read_tokens=="number")?(oe.total_cache_creation_tokens||0)+(oe.total_cache_read_tokens||0):null,ot=K&&!z?ra(e,{count:4,height:76}):e.createElement("section",{className:"ut-summary","data-section":"usage-kpis"},e.createElement("div",{className:"ut-summary-hero"},e.createElement("div",null,e.createElement("div",{className:"ut-summary-kicker"},"Custo cobrado no per\xEDodo"),e.createElement("div",{className:"ut-summary-cost"},_t(oe?.total_actual_cost)),e.createElement("div",{className:"ut-summary-sub"},oe&&typeof oe.total_cost=="number"?`Pre\xE7o de tabela: ${_t(oe.total_cost)}`:z?`Janela ${oi(z.range.start_date,z.range.end_date)}`:"Sem leitura no per\xEDodo")),z?e.createElement("span",{className:"ut-strip-sub"},oi(z.range.start_date,z.range.end_date)):null),e.createElement("div",{className:"ut-summary-strip"},e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Requisi\xE7\xF5es"),e.createElement("span",{className:"ut-strip-val"},Qt(oe?.total_requests)),e.createElement("span",{className:"ut-strip-sub"},J?.status==="stale"?"Cache local":"Chamadas contabilizadas")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Tokens"),e.createElement("span",{className:"ut-strip-val"},At(oe?.total_tokens)),e.createElement("span",{className:"ut-strip-sub"},oe?`Entrada ${At(oe.total_input_tokens)}, sa\xEDda ${At(oe.total_output_tokens)}, cache ${At(Ge)}`:"Entrada, sa\xEDda e cache")),e.createElement("div",{className:"ut-strip-cell"},e.createElement("span",{className:"ut-strip-label"},"Dura\xE7\xE3o m\xE9dia"),e.createElement("span",{className:"ut-strip-val"},ai(oe?.average_duration_ms)),e.createElement("span",{className:"ut-strip-sub"},J?.status==="stale"?"Cache local":"Tempo m\xE9dio por resposta")))),Ie=ht(ge)||ht(z?.trendFallback),T=$.length===ja.length,le=$.length===1,he=$[0]||"actual_cost",ye=oe&&typeof oe.total_actual_cost=="number"?oe.total_actual_cost:be.reduce((G,Pe)=>G+Number(Pe.actual_cost||0),0),Ue=oe&&typeof oe.total_requests=="number"?oe.total_requests:be.reduce((G,Pe)=>G+Number(Pe.requests||0),0),xe=oe&&typeof oe.total_tokens=="number"?oe.total_tokens:be.reduce((G,Pe)=>G+Number(Pe.total_tokens||0),0),Ee=yn(ye,R?.total_actual_cost,!0),Ve=yn(Ue,R?.total_requests,!1),je=yn(xe,R?.total_tokens,!1),W={actual_cost:{id:"actual_cost",label:"Custo",totalLabel:_t(ye),deltaLabel:Ee.label,deltaTone:Ee.tone,tone:"accent",accentColor:"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))",formatValue:_t},requests:{id:"requests",label:"Requisi\xE7\xF5es",totalLabel:Qt(Ue),deltaLabel:Ve.label,deltaTone:Ve.tone,tone:"info",formatValue:Qt},total_tokens:{id:"total_tokens",label:"Tokens",totalLabel:At(xe),deltaLabel:je.label,deltaTone:je.tone,tone:"ok",formatValue:At}},O=$.map(G=>W[G]),ne=be.map(G=>{const Pe=Ad(G.date,V),De=V==="day"&&String(G.date||"").slice(0,10)===B;return{id:G.date,label:Pe,tooltipTitle:De?`${Pe} (hoje, parcial)`:Pe,isPartialToday:De,values:{actual_cost:Number(G.actual_cost||0),requests:Number(G.requests||0),total_tokens:Number(G.total_tokens||0)},formattedValues:{actual_cost:_t(G.actual_cost),requests:Qt(G.requests),total_tokens:At(G.total_tokens)}}}),me=G=>he==="requests"?Qt(G):he==="total_tokens"?At(G):_t(G),se=be.map(G=>{const Pe=Ad(G.date,V),De=V==="day"&&String(G.date||"").slice(0,10)===B,$e=he==="requests"?G.requests:he==="total_tokens"?G.total_tokens:G.actual_cost;return{id:G.date,label:Pe,value:$e,isPartialToday:De,tooltipTitle:De?`${Pe} (hoje, parcial)`:Pe,tooltipValue:me($e),tooltipSub:`${At(G.total_tokens)} ${Wa(G.total_tokens,"token","tokens")}, ${Co(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")}`}}),Ce=e.createElement("section",{className:"ui-card-pad","data-section":"usage-trend","data-trend-mode":le?"single":"multiples","data-selected-metrics":$.join(",")},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Tend\xEAncia"),e.createElement("span",{className:"nm-pill"},V==="hour"?"por hora":"por dia"),Ie?e.createElement("span",{className:"nm-pill","data-tone":"danger"},Ie):null),e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"}},e.createElement("div",{className:"nm-segmented ut-metric-chips",role:"group","aria-label":"M\xE9tricas da tend\xEAncia"},e.createElement("button",{key:"all",type:"button",className:"nm-seg-btn","data-metric-chip":"all","data-active":T?"true":"false","aria-pressed":T,onClick:()=>q(G=>ei(G,"all"))},"Todas"),...[{id:"actual_cost",label:"Custo"},{id:"requests",label:"Requisi\xE7\xF5es"},{id:"total_tokens",label:"Tokens"}].map(G=>{const Pe=!T&&$.includes(G.id);return e.createElement("button",{key:G.id,type:"button",className:"nm-seg-btn","data-metric-chip":G.id,"data-active":Pe?"true":"false","aria-pressed":Pe,onClick:()=>q(De=>ei(De,G.id))},G.label)})),e.createElement("div",{className:"nm-segmented",role:"group","aria-label":"Granularidade da tend\xEAncia"},...[{id:"hour",label:"Hora"},{id:"day",label:"Dia"}].map(G=>e.createElement("button",{key:G.id,type:"button",className:"nm-seg-btn","data-granularity-btn":G.id,"data-active":V===G.id?"true":"false",onClick:()=>C(G.id)},G.label))))),Ie?Nt(e,{title:`Falha ao carregar tend\xEAncia (${Ie})`,description:((c=ge?.error)==null?void 0:c.message)||"A API n\xE3o respondeu para o per\xEDodo selecionado.",hostUI:k}):K&&be.length===0?ra(e,{count:3,height:68}):be.length>0?le?e.createElement(t,{points:se,width:680,height:160,tone:he==="actual_cost"?"accent":he==="requests"?"info":"ok",accentColor:he==="actual_cost"?"var(--affordance-accent-prominent, var(--nm-primary, AccentColor))":void 0,panelBgColor:"var(--nm-card-bg, var(--bg-panel, Canvas))",gridColor:"var(--nm-border, var(--border-primary))",mutedColor:"var(--nm-muted, var(--text-tertiary))",borderStrongColor:"var(--nm-border-strong, var(--border-prominent))",surfaceInsetColor:"var(--nm-surface-inset, var(--surface-inset, Canvas))",ariaLabel:`Gr\xE1fico de tend\xEAncia de ${W[he].label}`}):e.createElement(o,{series:O,points:ne,width:680,rowHeight:74,ariaLabel:"Tend\xEAncia em pequenos m\xFAltiplos sincronizados"}):Nt(e,{title:"Sem s\xE9rie temporal no per\xEDodo",description:"Nenhum ponto de consumo retornado pelo gateway para esta janela.",hostUI:k})),Le=!Z||H&&!(z!=null&&z.belowFoldLoaded),dt=e.createElement("section",{className:"ui-card-pad","data-section":"usage-models"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Ranking de modelos"),z!=null&&z.logsNotice?e.createElement("span",{className:"nm-pill"},z.logsNotice):null),No(e,{source:"snapshot-v2",updatedAt:ge?.fetched_at||null,state:Ga(ge),label:ht(ge)||void 0,hostUI:k})),Le&&te.length===0?ra(e,{count:4,height:32}):ht(ge)?Nt(e,{title:`Ranking indispon\xEDvel (${ht(ge)})`,description:(p=ge?.error)==null?void 0:p.message,hostUI:k}):te.length===0?Nt(e,{title:"Sem consumo por modelo",description:"Nenhuma requisi\xE7\xE3o registrada no per\xEDodo selecionado.",hostUI:k}):nn(e,{items:te.slice(0,12).map(G=>({id:G.model,label:G.model,leading:et(e,{model:G.model,size:16,hostUI:k}),value:G.actual_cost>0?G.actual_cost:G.requests,valueLabel:`${_t(G.actual_cost)} (${Co(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${At(G.total_tokens)} ${Wa(G.total_tokens,"token","tokens")}`,tone:"accent"})),ariaLabel:"Ranking de modelos por custo cobrado"})),nt=ht(z?.apiKeys)||ht(z?.apiKeysUsage),Kt=e.createElement("section",{className:"ui-card","data-section":"usage-api-keys"},e.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"8px",padding:"14px 16px 10px"}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Chaves de API"),nt?e.createElement("span",{className:"nm-pill","data-tone":"danger"},nt):null),No(e,{source:"api-keys-usage",updatedAt:z?.apiKeysUsage.fetched_at||z?.apiKeys.fetched_at||null,state:nt?"error":Ga(z?.apiKeys),label:nt||void 0,hostUI:k})),Le&&re.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},ra(e,{count:3,height:34})):ht(z?.apiKeys)?e.createElement("div",{style:{padding:"0 16px 16px"}},Nt(e,{title:`Chaves indispon\xEDveis (${ht(z?.apiKeys)})`,description:(m=z?.apiKeys.error)==null?void 0:m.message,hostUI:k})):re.length===0?e.createElement("div",{style:{padding:"0 16px 16px"}},Nt(e,{title:"Nenhuma chave de API encontrada",description:"Crie ou vincule uma chave na conta NexusMind para acompanhar o consumo por chave.",hostUI:k})):e.createElement("div",{style:{width:"100%",overflowX:"auto"}},e.createElement("table",{className:"nm-table"},e.createElement("thead",null,e.createElement("tr",null,e.createElement("th",null,"Chave"),e.createElement("th",null,"Status"),e.createElement("th",null,"Hoje"),e.createElement("th",null,"Acumulado"),e.createElement("th",null,"Cota"),e.createElement("th",null,"\xDAltimo uso"))),e.createElement("tbody",null,...re.map(G=>{const Pe=G.quota!==null&&G.quota>0?`${_t(G.quota_used)} / ${_t(G.quota)}`:G.quota===0?"ilimitada":"\u2014";return e.createElement("tr",{key:G.id},e.createElement("td",null,e.createElement("div",{style:{fontWeight:600}},G.name),G.group_name?e.createElement("div",{style:{fontSize:"11.5px",color:"var(--nm-muted)"}},G.group_name):null),e.createElement("td",null,e.createElement("span",{className:"nm-pill","data-tone":$p(G.status)},G.status)),e.createElement("td",{className:"nm-num"},_t(G.today_cost)),e.createElement("td",{className:"nm-num"},_t(G.total_cost)),e.createElement("td",{className:"nm-num"},Pe),e.createElement("td",{className:"nm-num"},wd(G.last_used_at)))}))))),St=ht(z?.errors),Wt=e.createElement("section",{className:"ui-card-pad","data-section":"usage-errors"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Erros por status HTTP"),St?e.createElement("span",{className:"nm-pill","data-tone":"danger"},St):null),No(e,{source:"/usage/errors",updatedAt:z?.errors.fetched_at||null,state:Ga(z?.errors),label:St||void 0,hostUI:k})),Le&&pe.length===0?ra(e,{count:3,height:32}):St?Nt(e,{title:`Falha ao consultar erros (${St})`,description:((d=z?.errors.error)==null?void 0:d.http_status)===403?"Visualiza\xE7\xE3o de erros por usu\xE1rio desabilitada no servidor ou sem permiss\xE3o.":(v=z?.errors.error)==null?void 0:v.message,hostUI:k}):pe.length===0?Nt(e,{title:"Nenhum erro no per\xEDodo",description:"Nenhuma requisi\xE7\xE3o com falha retornada por /usage/errors nesta janela.",hostUI:k}):e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},...pe.map(G=>{const Pe=Object.entries(G.categories).sort((De,$e)=>$e[1]-De[1]).map(([De,$e])=>`${De} (${$e})`).join(", ");return e.createElement("div",{key:G.status_code,className:"nm-list-row",style:{padding:"8px 0"}},e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"2px",minWidth:0}},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("span",{className:"nm-pill","data-tone":zd(G.status_code)},`HTTP ${G.status_code}`),e.createElement("span",{style:{fontSize:"12px",color:"var(--nm-fg-secondary)"}},Pe)),G.sample_message?e.createElement("span",{style:{fontSize:"11.5px",color:"var(--nm-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}},G.sample_message):null),qa(e,{kind:"custom",label:Wa(G.count,"ocorr\xEAncia","ocorr\xEAncias"),value:Qt(G.count),tone:zd(G.status_code)}))}))),gt=ht(z?.logs),st=Te.totals.attributed_requests>0,Lt=e.createElement("section",{className:"ui-card-pad","data-section":"usage-by-agent"},e.createElement("div",{className:"ut-section-head"},e.createElement("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}},e.createElement("h4",{className:"ut-section-title"},"Por agente"),e.createElement("span",{className:"nm-pill nm-mono"},`${$a}<slug>`),z!=null&&z.logsNotice?e.createElement("span",{className:"nm-pill"},z.logsNotice):null,gt?e.createElement("span",{className:"nm-pill","data-tone":"danger"},gt):null),No(e,{source:"/usage",updatedAt:z?.logs.fetched_at||null,state:Ga(z?.logs),label:gt||void 0,hostUI:k})),Le&&!st?ra(e,{count:3,height:32}):gt?Nt(e,{title:`Logs de uso indispon\xEDveis (${gt})`,description:(y=z?.logs.error)==null?void 0:y.message,hostUI:k}):st?e.createElement("div",{style:{display:"flex",flexDirection:"column",gap:"12px"}},nn(e,{items:Te.agents.map(G=>{const Pe=G.agent!==Yt;return{id:G.agent,label:G.agent,value:G.actual_cost>0?G.actual_cost:G.requests,valueLabel:`${_t(G.actual_cost)} (${Co(G.requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")})`,secondaryLabel:`${At(G.tokens.total)} ${Wa(G.tokens.total,"token","tokens")}, p50 ${ai(G.duration_ms.p50)}`,tone:Pe?"accent":"info"}}),ariaLabel:"Consumo agrupado por agente"})):Nt(e,{title:"Agentes ainda n\xE3o se identificam nas requisi\xE7\xF5es",description:Te.totals.unattributed_requests>0?`${Co(Te.totals.unattributed_requests,"requisi\xE7\xE3o","requisi\xE7\xF5es")} no per\xEDodo ${Te.totals.unattributed_requests===1?"chegou":"chegaram"} sem session_id "${$a}<slug>". Assim que os agentes enviarem o cabe\xE7alho de sess\xE3o, o custo por agente aparece aqui.`:`Nenhuma requisi\xE7\xE3o identificada com session_id "${$a}<slug>" neste per\xEDodo.`,hostUI:k}));return e.createElement("div",{className:"nm-shell-body","data-usage-tab":"true","data-usage-period":x},e.createElement("style",{"data-usage-tab-css":"true"},Ap),Ke,ot,Ce,e.createElement("div",{ref:D,className:"ut-below-fold","data-below-fold":"true","data-below-fold-visible":Z?"true":"false","data-below-fold-loaded":z!=null&&z.belowFoldLoaded?"true":"false"},e.createElement("div",{className:"ut-grid2"},dt,Wt),Kt,Lt))}}const Mo=Object.freeze({ok:"#3dd68c",warn:"#fbbf24",danger:"#f87171",info:"#60a5fa"}),ui=`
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
  --nm-ok: var(--green-11, ${Mo.ok});
  --nm-ok-soft: var(--green-3, color-mix(in srgb, var(--nm-ok) 14%, transparent));
  --nm-ok-border: var(--green-7, color-mix(in srgb, var(--nm-ok) 38%, transparent));
  --nm-warn: var(--amber-11, ${Mo.warn});
  --nm-warn-soft: var(--amber-3, color-mix(in srgb, var(--nm-warn) 14%, transparent));
  --nm-warn-border: var(--amber-7, color-mix(in srgb, var(--nm-warn) 38%, transparent));
  --nm-danger: var(--red-11, ${Mo.danger});
  --nm-danger-soft: var(--red-3, color-mix(in srgb, var(--nm-danger) 14%, transparent));
  --nm-danger-border: var(--red-7, color-mix(in srgb, var(--nm-danger) 42%, transparent));
  --nm-info: var(--blue-11, ${Mo.info});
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

.nm-brand-svg {
  display: block;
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
.nm-bar-track,
.nm-hbar-track {
  position: relative;
  width: 100%;
  height: 6px;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-inset);
  overflow: hidden;
  min-width: 0;
}

.nm-bar-fill,
.nm-hbar-fill {
  position: relative;
  height: 100%;
  border-radius: var(--nm-radius-pill);
  background: var(--nm-primary);
  transition: width 0.2s ease;
  z-index: 1;
}

.nm-hbar-fill[data-tone="accent"] { background: var(--nm-primary); }
.nm-hbar-fill[data-tone="ok"] { background: var(--nm-ok); }
.nm-hbar-fill[data-tone="warn"] { background: var(--nm-warn); }
.nm-hbar-fill[data-tone="danger"] { background: var(--nm-danger); }
.nm-hbar-fill[data-tone="info"] { background: var(--nm-info); }
.nm-hbar-fill[data-tone="neutral"] { background: var(--nm-muted); }

.nm-hbar-approved-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  background: color-mix(in srgb, var(--nm-ok) 12%, transparent);
  pointer-events: none;
}

.nm-hbar-threshold {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1.5px;
  background: var(--nm-fg-secondary);
  opacity: 0.65;
  pointer-events: none;
  z-index: 2;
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
  .nm-shell-header,
  .nm-top {
    align-items: flex-start;
    gap: 8px;
  }
  .nm-shell-actions {
    width: 100%;
    justify-content: flex-start;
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
`,Pd="1.1",xn="nexusmind_router",ci=`${Rn.replace(/\/+$/,"")}/v1`,Lp=new Set(["chat","image","video","audio","embedding","classifier"]),Ep=["minimal","low","medium","high"],Op=["xhigh","max"],Td=new Set(["off","minimal","low","medium","high","xhigh","max"]),Fp=/(?:^|[/_-])(veo|sora|kling|runway|video)(?:[/_.\d-]|$)/i,Dp=/(?:^|[/_-])(imagen|dall-?e|gpt-image|flux|stable-diffusion|midjourney|nano-banana|grok-imagine|image)(?:[/_.\d-]|$)/i,qp=/(?:^|[/_-])(tts|whisper|transcribe|transcription|speech|audio|lyria|music|chirp|voice)(?:[/_.\d-]|$)/i,Up=/(?:^|[/_-])(embed|embedding|embeddings|bge|e5)(?:[/_.\d-]|$)/i,Rp=/(?:^|[/_-])(safety-guard|guard|moderation|moderator|classifier|shieldgemma|llama-guard)(?:[/_.\d-]|$)/i,Id=Object.freeze([{id:"tier/vip-iris",tier:"vip-iris",controlPlaneGroup:"group/vip-iris",contextWindow:131072,maxTokens:8192},{id:"tier/diretoria",tier:"diretoria",controlPlaneGroup:"group/vip-leadership",contextWindow:2e5,maxTokens:8192},{id:"tier/frontier",tier:"frontier",controlPlaneGroup:"group/frontier",contextWindow:1048576,maxTokens:65536},{id:"tier/reasoning",tier:"reasoning",controlPlaneGroup:"group/reasoning",contextWindow:1048576,maxTokens:65536},{id:"tier/code",tier:"code",controlPlaneGroup:"group/code",contextWindow:1048576,maxTokens:65536},{id:"tier/fast",tier:"fast",controlPlaneGroup:"group/fast",contextWindow:1048576,maxTokens:65536}]);function Ld(a){const e=typeof a=="string"?{id:a}:a;if(typeof e?.type=="string"){const o=e.type.trim().toLowerCase();if(Lp.has(o))return o}const t=String(e?.id||"").trim().toLowerCase();return t?Fp.test(t)?"video":Dp.test(t)?"image":qp.test(t)?"audio":Up.test(t)?"embedding":Rp.test(t)?"classifier":"chat":"chat"}function kn(a){return a?!a.type||a.type==="chat":!1}function pi(a,e){const t=String(a||e||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^nexusmind[\s_-]*/i,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").toUpperCase();if(!t)return["NEXUSMIND_API_KEY"];const o=`NEXUSMIND_${t}_API_KEY`;return o==="NEXUSMIND_API_KEY"?[o]:[o,"NEXUSMIND_API_KEY"]}function Ed(a,e,t=ct){const o=String(e||"").trim().toLowerCase();let n=String(t||ct).replace(/\/+$/,"");if(n.endsWith("/v1")&&(n=n.slice(0,-3)),o===xn)return{api:"openai-completions",baseUrl:ci};if(o==="nexusmind_responses"||String(a||"").trim().toLowerCase()==="responses")return{api:"openai-responses",baseUrl:`${n}/v1`};const r=It(a,o);return r==="gemini"?{api:"google-generative-ai",baseUrl:`${n}/v1beta`}:r==="antigravity"?{api:"google-generative-ai",baseUrl:`${n}/antigravity/v1beta`}:r==="anthropic"?{api:"anthropic-messages",baseUrl:n}:r==="openai"?{api:"openai-responses",baseUrl:`${n}/v1`}:r==="grok"?{api:"openai-completions",baseUrl:`${n}/v1`}:{api:"openai-completions",baseUrl:`${n}/v1`}}function Od(a,e,t,o=ct){if(It(e,t)!=="antigravity")return null;let n=String(o||ct).replace(/\/+$/,"");return n.endsWith("/v1")&&(n=n.slice(0,-3)),String(a||"").trim().toLowerCase().includes("claude")?{api:"anthropic-messages",baseUrl:`${n}/antigravity`}:null}function Fd(a){if(a.thinkingLevelMap&&typeof a.thinkingLevelMap=="object"&&!Array.isArray(a.thinkingLevelMap)){const n={};for(const[r,i]of Object.entries(a.thinkingLevelMap)){const l=String(r||"").trim().toLowerCase();Td.has(l)&&(i===null||typeof i=="string")&&(n[l]=i)}return Object.keys(n).length>0?n:void 0}const e=Array.isArray(a.reasoningEfforts)?a.reasoningEfforts:Array.isArray(a.thinkingLevels)?a.thinkingLevels:null;if(!e||e.length===0)return;const t=new Set(e.map(n=>String(n||"").trim().toLowerCase()).filter(n=>Td.has(n)));if(t.size===0)return;const o={};for(const n of Ep)o[n]=t.has(n)?n:null;for(const n of Op)t.has(n)&&(o[n]=n);return Object.keys(o).length>0?o:void 0}function Dd(a){return Number(a.toFixed(6))}function wn(a,e){if(typeof a!="number"||!Number.isFinite(a)||a<0)return;const t=typeof e=="number"&&Number.isFinite(e)&&e>0?e:1,o=a>0&&a<.01?a*1e6:a;return Dd(o*t)}function qd(a,e){const t=It(a,e),o=or[t];return o?{ctx:o.defaultCtx,out:o.defaultOut}:{ctx:131072,out:8192}}function Ud(a,e){const t=typeof a=="string"?{id:a}:a,o=String(t?.id||"").trim();if(!o)return null;const n=String(t.display_name||t.name||o).trim()||o,r=Ld(t),i={id:o,name:n,type:r};if(t.api&&t.baseUrl)i.api=t.api,i.baseUrl=t.baseUrl;else if(e!=null&&e.platform||e!=null&&e.providerId){const m=Od(o,e.platform,e.providerId,e.gatewayOrigin);m&&(i.api=m.api,i.baseUrl=m.baseUrl)}const l=typeof t.contextWindow=="number"?t.contextWindow:t.context_window,u=typeof t.maxTokens=="number"?t.maxTokens:t.max_tokens,s=e?.ensureChatLimits!==!1;if(typeof l=="number"&&Number.isFinite(l)&&l>0)i.contextWindow=Math.floor(l);else if(r==="chat"&&s){const m=qd(e?.platform,e?.providerId),d=typeof e?.defaultCtx=="number"&&e.defaultCtx>0?e.defaultCtx:m.ctx;i.contextWindow=Math.floor(d)}if(typeof u=="number"&&Number.isFinite(u)&&u>0)i.maxTokens=Math.floor(u);else if(r==="chat"&&s){const m=qd(e?.platform,e?.providerId),d=typeof e?.defaultOut=="number"&&e.defaultOut>0?e.defaultOut:m.out;i.maxTokens=Math.floor(d)}typeof t.reasoning=="boolean"?i.reasoning=t.reasoning:typeof t.supportsReasoningEffort=="boolean"&&(i.reasoning=t.supportsReasoningEffort);const c=Fd(t);if(c&&(i.thinkingLevelMap=c,i.reasoning===void 0&&(i.reasoning=!0)),Array.isArray(t.input)){const m=t.input.filter(d=>d==="text"||d==="image");m.length>0&&(i.input=Array.from(new Set(m)))}if(t.cost&&typeof t.cost=="object"){const m={};for(const d of["input","output","cacheRead","cacheWrite"]){const v=t.cost[d];typeof v=="number"&&Number.isFinite(v)&&v>=0&&(m[d]=Dd(v))}Object.keys(m).length>0&&(i.cost=m)}else if(e!=null&&e.pricing&&typeof e.pricing=="object"){const m=e.pricing,d=e?.rateMultiplier??1,v={},y=wn(m.input_price,d),f=wn(m.output_price,d),g=wn(m.cache_read_price,d),k=wn(m.cache_write_price,d);y!==void 0&&(v.input=y),f!==void 0&&(v.output=f),g!==void 0&&(v.cacheRead=g),k!==void 0&&(v.cacheWrite=k),Object.keys(v).length>0&&(i.cost=v),typeof m.image_input_price=="number"&&Number.isFinite(m.image_input_price)&&!i.input&&(i.input=["text","image"])}const p=e?.tier||t.tier;return p&&String(p).trim()&&(i.tier=String(p).trim()),i}function Rd(a,e){const t=e&&typeof e.manualTierLadders=="object"&&e.manualTierLadders?e.manualTierLadders:{},o=a&&typeof a.tierFallbackGroups=="object"&&a.tierFallbackGroups?a.tierFallbackGroups:{};return Id.map(n=>{const r=Array.isArray(t[n.controlPlaneGroup])?t[n.controlPlaneGroup]:null,i=Array.isArray(o[n.controlPlaneGroup])?o[n.controlPlaneGroup]:null,l=(r&&r.length>0?r:i||[]).find(u=>u&&typeof u.model=="string"&&u.model.trim());return{id:n.id,tier:n.tier,controlPlaneGroup:n.controlPlaneGroup,underlyingModel:l?String(l.model).trim():null,underlyingProvider:l&&l.provider?String(l.provider).trim():null,contextWindow:n.contextWindow,maxTokens:n.maxTokens}})}function Bd(a,e=ci){return{id:xn,name:"NexusMind Local Router",api:"openai-completions",baseUrl:e,authEnvVars:["NEXUSMIND_ROUTER_API_KEY","NEXUSMIND_API_KEY"],models:a.map(t=>({id:t.id,name:t.underlyingModel?`${t.id} (${t.underlyingModel})`:t.id,type:"chat",contextWindow:t.contextWindow,maxTokens:t.maxTokens,tier:t.tier}))}}function jd(a){const e=[];for(const t of a.groups)!t.providerId||t.models.length===0||!t.models.some(o=>kn(o))||e.push({id:t.providerId,name:t.displayName||t.groupName||t.providerId,api:t.api,baseUrl:t.baseUrl,authEnvVars:Array.isArray(t.authEnvVars)&&t.authEnvVars.length>0?[...t.authEnvVars]:pi(t.groupName,t.providerId),models:t.models.map(o=>({...o}))});return a.includeRouter&&Array.isArray(a.tiers)&&a.tiers.length>0&&e.push(Bd(a.tiers,a.routerBaseUrl)),{version:Pd,generatedAt:a.generatedAt||new Date().toISOString(),source:`nexusmind-buzz-plugin@${a.sourceVersion||"dev"}`,providers:e}}function Bp(a,e={}){const t={};for(const o of a.providers||[]){if(!(o!=null&&o.id)||!Array.isArray(o.models)||o.models.length===0)continue;const n=o.models.filter(s=>kn(s));if(n.length===0)continue;const r=e[o.id]||{},i=r.engine==="anthropic"||o.api==="anthropic-messages"?"anthropic":"openai",l=r.api_key_env||(o.id===xn?"OPENAI_API_KEY":i==="anthropic"?"ANTHROPIC_API_KEY":"OPENAI_API_KEY"),u=r.base_url||(o.api==="google-generative-ai"?at:o.baseUrl);t[o.id]={name:o.id,engine:i,display_name:r.display_name||o.name||o.id,description:r.description||`Provedor ${o.name||o.id} via NexusMind`,base_url:u,api_key_env:l,models:n.map(s=>{const c={name:s.id};return typeof s.contextWindow=="number"&&s.contextWindow>0&&(c.context_limit=s.contextWindow),typeof s.maxTokens=="number"&&s.maxTokens>0&&(c.max_tokens=s.maxTokens),c})}}return t}async function mi(a,e){const t=(e.now?e.now():new Date).toISOString(),o=String(e.gatewayOrigin||ct).replace(/\/+$/,""),n=`${String(e.gatewayOpenAiBaseUrl||`${o}/v1`).replace(/\/+$/,"")}/models`,r=e.localKeys||{},i=e.pricingByModel||{},l=new Set((e.disabledModels||[]).map(f=>String(f||"").trim())),u=e.timeoutMs??14e3,s=[],c={},p=new Map,m=await Promise.all((e.groups||[]).map(async f=>{var g;const{api:k,baseUrl:_}=Ed(f.platformKey,f.id,o),h=pi(f.groupName,f.id),S=(Vt(f.defaultKey)?f.defaultKey.trim():"")||(Vt(r[f.id])?r[f.id].trim():"");if(!S){const b=!!f.hasActiveKey,w=b?{code:"missing_local_secret",providerId:f.id,groupName:f.groupName,message:`chave ${f.groupName} sem segredo neste computador`}:{code:"missing_group_key",providerId:f.id,groupName:f.groupName,message:`grupo ${f.groupName} sem chave`};return s.push(w),c[f.id]=[],{providerId:f.id,groupId:f.groupId,groupName:f.groupName,displayName:f.displayName,platform:f.platformKey,api:k,baseUrl:_,authEnvVars:h,rateMultiplier:f.rateMultiplier,status:b?"missing_secret":"missing_key",warning:w,error:null,models:[],rawModelIds:[]}}if(typeof((g=a?.host)==null?void 0:g.request)!="function"){const b={code:"fetch_error",providerId:f.id,groupName:f.groupName,message:`host.request indispon\xEDvel ao consultar ${f.groupName}`};return s.push(b),c[f.id]=[],{providerId:f.id,groupId:f.groupId,groupName:f.groupName,displayName:f.displayName,platform:f.platformKey,api:k,baseUrl:_,authEnvVars:h,rateMultiplier:f.rateMultiplier,status:"error",warning:b,error:b.message,models:[],rawModelIds:[]}}try{const b=await a.host.request({url:n,method:"GET",headers:{Authorization:`Bearer ${S}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindCatalog"},timeoutMs:u});if(b.status<200||b.status>=300){const $={code:"fetch_error",providerId:f.id,groupName:f.groupName,message:`falha HTTP ${b.status} ao consultar modelos de ${f.groupName}`};return s.push($),c[f.id]=[],{providerId:f.id,groupId:f.groupId,groupName:f.groupName,displayName:f.displayName,platform:f.platformKey,api:k,baseUrl:_,authEnvVars:h,rateMultiplier:f.rateMultiplier,status:"error",warning:$,error:$.message,models:[],rawModelIds:[]}}const w=b.body?JSON.parse(b.body):{},x=Array.isArray(w?.data)?w.data:[],N=new Set,M=[],C=[];for(const $ of x){const q=String($?.id||"").trim();if(!q||N.has(q)||(N.add(q),C.push(q),l.has(q)))continue;const z=i[q]||i[q.toLowerCase()]||null,I=Ud($,{pricing:z,rateMultiplier:f.rateMultiplier,platform:f.platformKey,providerId:f.id,gatewayOrigin:o,defaultCtx:f.defaultCtx,defaultOut:f.defaultOut});I&&M.push(I);const K=p.get(q);K?K.groups.includes(f.id)||K.groups.push(f.id):p.set(q,{...$,id:q,type:I?.type||"chat",groups:[f.id],primaryGroup:f.id})}return c[f.id]=M.filter($=>kn($)).map($=>$.id),{providerId:f.id,groupId:f.groupId,groupName:f.groupName,displayName:f.displayName,platform:f.platformKey,api:k,baseUrl:_,authEnvVars:h,rateMultiplier:f.rateMultiplier,status:"ok",warning:null,error:null,models:M,rawModelIds:C}}catch(b){const w=b!=null&&b.message?String(b.message):"erro de rede",x={code:"fetch_error",providerId:f.id,groupName:f.groupName,message:`erro ao consultar ${f.groupName}: ${w}`};return s.push(x),c[f.id]=[],{providerId:f.id,groupId:f.groupId,groupName:f.groupName,displayName:f.displayName,platform:f.platformKey,api:k,baseUrl:_,authEnvVars:h,rateMultiplier:f.rateMultiplier,status:"error",warning:x,error:w,models:[],rawModelIds:[]}}})),d=Rd(e.controlPlane,e.routingPolicy),v=jd({groups:m,tiers:d,includeRouter:e.includeRouter!==!1,sourceVersion:e.sourceVersion,generatedAt:t}),y=Array.from(p.values()).sort((f,g)=>String(f.id||"").localeCompare(String(g.id||"")));return{generatedAt:t,groups:m,catalog:v,warnings:s,modelsByProvider:c,flatModels:y,tiers:d}}const gi=null;function Kd(a){var e;const t=a.limit!==void 0?a.limit:gi,o=typeof t=="number"&&t>0?Math.max(1,t):null,n=a.usageByModel||{},r=a.liveProbes||{},i=ba(),l=a.groups&&Object.keys(a.groups).length>0?a.groups:zt(),u={};for(const[d,v]of Object.entries(r))(v?.status==="ok"||v?.status==="error")&&(u[d]={status:v.status,latency:v.latency,errorMsg:v.errorMsg});const s=na({catalogModels:a.catalogModels||[],groups:l,usageByModel:n,usageSampleSize:a.usageSampleSize||0,liveProbes:u,tier:"geral",avoidFree:!i.forceFree,policy:i}),c=new Map,p=new Map;for(const d of s.models||[])d!=null&&d.model&&(c.set(d.model,typeof d.score=="number"?d.score:0),p.set(d.model,typeof d.calls=="number"?d.calls:0));const m={};for(const[d,v]of Object.entries(a.groupModelsMap)){const y=Array.from(new Set((v||[]).filter(Boolean))),f=(e=l[d])==null?void 0:e.defaultModel,g=y.map(k=>{var _;const h=k.toLowerCase(),S=u[k],b=p.get(k)??Number(((_=n[k])==null?void 0:_.calls)||0),w=Do(k,"tier2_balanced"),x=c.get(k)??w.capability+w.tierMatch,N=h.includes(":free")||h.includes("-free")||h.endsWith("free");let M=x;return f&&k===f&&(M+=80),S?.status==="ok"?M+=200:S?.status==="error"&&(M-=150),b>0&&(M+=Math.min(60,Math.log10(b+1)*20)),N&&!i.forceFree&&(M-=40),{mid:k,priority:M,calls:b}});g.sort((k,_)=>_.priority!==k.priority?_.priority-k.priority:_.calls!==k.calls?_.calls-k.calls:k.mid.localeCompare(_.mid)),m[d]=(o?g.slice(0,o):g).map(k=>k.mid)}return m}const jp=`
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
`,Va={openai:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M22.28 12.06a5.53 5.53 0 0 0-.47-2.92 5.58 5.58 0 0 0-3.32-2.88 5.6 5.6 0 0 0-1.63-.24 5.57 5.57 0 0 0-4.04 1.76l-.42.48-1.78-1.03a5.57 5.57 0 0 0-5.74.52 5.57 5.57 0 0 0-2.3 4.88 5.54 5.54 0 0 0 .46 2.92 5.57 5.57 0 0 0 3.32 2.88c.52.16 1.07.24 1.63.24a5.58 5.58 0 0 0 4.04-1.76l.42-.48 1.78 1.03a5.57 5.57 0 0 0 5.74-.52 5.58 5.58 0 0 0 2.3-4.89zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"})),claude:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M13.5 2h-3l-.8 7.2L3.5 6 2 8.6l6.6 3.4L2 15.4 3.5 18l6.2-3.2.8 7.2h3l.8-7.2 6.2 3.2 1.5-2.6-6.6-3.4 6.6-3.4-1.5-2.6-6.2 3.2-.8-7.2z"})),gemini:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M12 2C12 7.52 7.52 12 2 12c5.48 0 10 4.48 10 10 0-5.52 4.48-10 10-10-5.52 0-10-4.48-10-10z"})),grok:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"currentColor",width:18,height:18,...a},a.h("path",{d:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"})),generic:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:18,height:18,...a},a.h("polygon",{points:"12 2 2 7 12 12 22 7 12 2"}),a.h("polyline",{points:"2 17 12 22 22 17"}),a.h("polyline",{points:"2 12 12 17 22 12"})),dashboard:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:3,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:3,width:7,height:7,rx:1}),a.h("rect",{x:14,y:14,width:7,height:7,rx:1}),a.h("rect",{x:3,y:14,width:7,height:7,rx:1})),sync:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"})),pull:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}),a.h("polyline",{points:"7 10 12 15 17 10"}),a.h("line",{x1:12,y1:15,x2:12,y2:3})),search:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("circle",{cx:11,cy:11,r:8}),a.h("line",{x1:21,y1:21,x2:16.65,y2:16.65})),check:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polyline",{points:"20 6 9 17 4 12"})),cross:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("line",{x1:18,y1:6,x2:6,y2:18}),a.h("line",{x1:6,y1:6,x2:18,y2:18})),chevronLeft:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"15 18 9 12 15 6"})),chevronRight:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"9 18 15 12 9 6"})),external:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}),a.h("polyline",{points:"15 3 21 3 21 9"}),a.h("line",{x1:10,y1:14,x2:21,y2:3})),copy:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("rect",{x:9,y:9,width:13,height:13,rx:2,ry:2}),a.h("path",{d:"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"})),plug:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 2v6m0 8v6M5 9h14M7 9v4a5 5 0 0 0 10 0V9"})),shield:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("path",{d:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"})),pulse:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("polyline",{points:"22 12 18 12 15 21 9 3 6 12 2 12"})),wallet:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:16,height:16,...a},a.h("rect",{x:2,y:4,width:20,height:16,rx:2}),a.h("line",{x1:2,y1:10,x2:22,y2:10})),sparkles:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"})),user:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:15,height:15,...a},a.h("path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}),a.h("circle",{cx:12,cy:7,r:4})),filter:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("polygon",{points:"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"})),power:(a={})=>a.h("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.75,strokeLinecap:"round",strokeLinejoin:"round",width:14,height:14,...a},a.h("path",{d:"M18.36 6.64a9 9 0 1 1-12.73 0"}),a.h("line",{x1:12,y1:2,x2:12,y2:12}))},Kp=["react","pages","settingsCards","host","agents","decisions","navigation","notifications","shortcuts","relay"],Wp="data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6l14 12V6"/><circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>'),_n={nexusmind_openai:{id:"nexusmind_openai",platformKey:"openai",groupName:"Saldo OpenAI",displayName:"NexusMind OpenAI",defaultKey:"",defaultModel:"gpt-6.1-terra",defaultCtx:131072,defaultOut:8192,accentColor:"#10a37f",logoKey:"openai"},nexusmind_anthropic:{id:"nexusmind_anthropic",platformKey:"anthropic",groupName:"Saldo Claude",displayName:"NexusMind Anthropic",defaultKey:"",defaultModel:"claude-sonnet-4-6",defaultCtx:2e5,defaultOut:8192,accentColor:"#d97706",logoKey:"claude"},nexusmind_antigravity:{id:"nexusmind_antigravity",platformKey:"antigravity",groupName:"Antigravity-Saldo",displayName:"NexusMind Anti-Gravity",defaultKey:"",defaultModel:"gemini-2.5-flash",defaultCtx:1048576,defaultOut:65536,accentColor:"#0284c7",logoKey:"gemini"},nexusmind_grok:{id:"nexusmind_grok",platformKey:"grok",groupName:"Grok",displayName:"NexusMind Grok",defaultKey:"",defaultModel:"grok-4.5",defaultCtx:131072,defaultOut:8192,accentColor:"#a855f7",logoKey:"grok"}},fi=["~/.pi/agent/auth.json","/Users/heltonfraga/.pi/agent/auth.json","/Users/heltonfraga/.buzz/.pi/auth.json","~/.buzz/.pi/auth.json","/Users/heltonfraga/.buzz/.pi/agent/auth.json","~/.buzz/.pi/agent/auth.json"];let da=null;async function ua(a,e){var t,o,n;if(!e)return"";if(typeof((t=a?.host)==null?void 0:t.readFile)=="function")for(const r of fi)try{const i=await a.host.readFile(r);if(!i)continue;const l=typeof i=="string"?i:new TextDecoder().decode(i),u=JSON.parse(l),s=u?.[e],c=s&&typeof s.key=="string"?s.key:"";if(c)return c}catch{}if(typeof((o=a?.host)==null?void 0:o.spawn)=="function")try{const r=Date.now();if(!da||r-da.ts>6e4){const u=["import os, json","for p in [os.path.join(os.environ.get('PI_CODING_AGENT_DIR', os.path.expanduser('~/.pi/agent')), 'auth.json'), os.path.expanduser('~/.buzz/.pi/auth.json'), os.path.expanduser('~/.buzz/.pi/agent/auth.json')]:","  if os.path.exists(p):","    try:","      print(open(p, 'r', encoding='utf-8').read())","      break","    except Exception: pass"].join(`
`);let s="";await(await a.host.spawn("python",{args:[u],onStdout:p=>{s+=p}})).exited;const c=s.trim()?JSON.parse(s.trim()):null;c&&typeof c=="object"&&(da={ts:r,data:c})}const i=(n=da?.data)==null?void 0:n[e],l=i&&typeof i.key=="string"?i.key:"";if(l)return l}catch{}return""}let Ao=rr();function Wd(){return Ao}function zt(){return ir(Ao)}function vi(a){if(!(!Array.isArray(a)||a.length===0)){Ao=a;for(const e of a){const t=_n[e.id];t&&e.defaultKey&&(t.defaultKey=e.defaultKey)}}}async function Ha(a){var e,t;const o={};if(typeof((e=a?.host)==null?void 0:e.readFile)=="function")for(const n of fi)try{const r=await a.host.readFile(n);if(!r)continue;const i=typeof r=="string"?r:new TextDecoder().decode(r),l=JSON.parse(i);if(l&&typeof l=="object")for(const[u,s]of Object.entries(l)){const c=s&&typeof s.key=="string"?s.key:"";c&&!o[u]&&(o[u]=c)}}catch{}if(Object.keys(o).length===0&&typeof((t=a?.host)==null?void 0:t.spawn)=="function")try{if(await ua(a,"nexusmind_openai"),da!=null&&da.data)for(const[n,r]of Object.entries(da.data)){const i=r&&typeof r.key=="string"?r.key:"";i&&!o[n]&&(o[n]=i)}}catch{}return o}async function Gd(a){const e=await Ha(a).catch(()=>({}));for(const t of Object.values(_n))try{t.defaultKey=e[t.id]||await ua(a,t.id)}catch{}Ao=Ao.map(t=>{const o=e[t.id]||t.defaultKey;return o&&o!==t.defaultKey?{...t,defaultKey:o,hasActiveKey:!0,enabled:!0,disabledReason:null}:t})}const Vd=new Set(["claude-fable-5-2","claude-haiku-4-5-20251001","claude-haiku-5-5","claude-mythos-5-2","claude-opus-4-5-20251101","claude-opus-5","claude-sonnet-4-5-20250929","claude-sonnet-5"]),Hd=new Set(["claude-opus-4-5-thinking","claude-opus-4-6-thinking","claude-opus-5-5-high","claude-opus-5-5-low","claude-opus-5-5-medium","claude-sonnet-4-5-thinking","claude-sonnet-5-5-high","claude-sonnet-5-5-low","claude-sonnet-5-5-medium"]);function ca(a,e){if(!a)return[];if(Array.isArray(a.groups)&&a.groups.length>0)return a.groups;const t=typeof a=="string"?a:a.id||"",o=t.toLowerCase();if(!o)return[];const n=e||zt(),r=[];if(o.includes("grok")&&r.push("nexusmind_grok"),o.includes("gemini")){const i=Object.values(n).find(l=>l?.platformKey==="gemini"||l?.id==="nexusmind_gemini");i&&!r.includes(i.id)&&r.push(i.id),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")}return(o.includes("antigravity")||o.includes("tab_flash")||o.includes("gpt-oss")||o.includes("imagen"))&&(r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity")),o.includes("claude")&&(Hd.has(t)||o.includes("thinking")||o.includes("-high")||o.includes("-low")||o.includes("-medium")?r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"):Vd.has(t)||o.includes("2025")||o.includes("mythos")?r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"):(r.includes("nexusmind_anthropic")||r.push("nexusmind_anthropic"),r.includes("nexusmind_antigravity")||r.push("nexusmind_antigravity"))),(o.includes("mistral")||o.includes("stepfun")||o.includes("nvidia")||o.includes("gemma")||o.includes("nemotron")||o.includes("glimmer")||o.includes("poolside")||o.includes("luna")||o.includes("gpt-6")||o.includes("ising")||o.includes("riva")||o.includes("muse")||o.includes("laguna"))&&(r.includes("nexusmind_openai")||r.push("nexusmind_openai")),r.length===0&&r.push("nexusmind_openai"),r}const Gp=[{id:"default",label:"Endpoints da API",tag:"Padr\xE3o",tagColor:"#10b981",url:"https://api.nexusmind.digital",desc:"Host raiz do gateway e healthcheck"},{id:"anthropic",label:"Anthropic API",tag:"Messages",tagColor:"#d97706",url:"https://api.nexusmind.digital",desc:"Endpoint nativo Anthropic Claude (/v1/messages)"},{id:"openai",label:"OpenAI-compatible API",tag:"v1",tagColor:"#3b82f6",url:"https://api.nexusmind.digital/v1",desc:"OpenAI, Codex, Grok, NIM (/v1/chat/completions)"},{id:"responses",label:"Responses API",tag:"Streaming",tagColor:"#8b5cf6",url:"https://api.nexusmind.digital/responses",desc:"OpenAI Responses API e WebSockets"},{id:"gemini",label:"Gemini Native API",tag:"v1beta",tagColor:"var(--accent-9)",url:Ia,desc:"Google GenAI SDK nativo (/v1beta/models)"},{id:"antigravity",label:"Antigravity Bridge",tag:"Conting\xEAncia",tagColor:"#f59e0b",url:"https://api.nexusmind.digital/antigravity",desc:"Bridge Vertex AI de alta performance para Claude e Gemini"}];function Vp(a){var e,t,o;const n=a.react,r=n.createElement;Gd(a);function i({isSettingsCard:y=!1}){const[f,g]=n.useState(()=>{try{return localStorage.removeItem("nexusmind_mcp_token"),localStorage.getItem("nexusmind_connected")==="false"?"":"connected"}catch{return"connected"}}),[k,_]=n.useState(()=>{try{return localStorage.getItem("nexusmind_connected")!=="false"}catch{return!0}}),[h,S]=n.useState(()=>Dn("/user/profile","user_profile")),[b,w]=n.useState(()=>Dn("/usage/dashboard/stats","dashboard_stats")),[x,N]=n.useState(null),M=h.data;b.data;const[C,$]=n.useState(!1),[q,z]=n.useState(""),[I,K]=n.useState(""),[P,H]=n.useState(()=>{try{const U=localStorage.getItem("nexusmind_cached_models");return U?JSON.parse(U):[]}catch{return[]}}),[L,Z]=n.useState(()=>{try{const U=localStorage.getItem("nexusmind_disabled_models");return U?JSON.parse(U):[]}catch{return[]}}),[F,D]=n.useState({}),[Q,V]=n.useState({}),[j,ue]=n.useState(dl),[ae,E]=n.useState(null),Y=n.useMemo(()=>Zo(a),[a]),J=n.useMemo(()=>hl(),[]),[R,ge]=n.useState(!1),[oe,be]=n.useState(()=>Xt()),[te,re]=n.useState(()=>an()),[pe,Te]=n.useState(()=>Rt()),[_e,Je]=n.useState(()=>Pa()),[Qe,B]=n.useState(()=>xo()),[ve,Ke]=n.useState({}),[Ge,ot]=n.useState(0),[Ie,T]=n.useState({});n.useRef(new Set);const le=n.useMemo(()=>Yl(a),[]),he=n.useMemo(()=>Kl(a),[]),[ye,Ue]=n.useState(()=>({status:"empty",data:Wd(),fetched_at:null,source:"none",route:"/groups/available"})),[xe,Ee]=n.useState(()=>ur()),[Ve,je]=n.useState({}),[W,O]=n.useState(null),ne=n.useMemo(()=>$s(a,{getToken:()=>va(a),getLocalKeys:()=>Ha(a).catch(()=>({}))}),[]);n.useEffect(()=>{const U=ne.subscribe(X=>{if(X.snapshot&&(Ee(X.snapshot),X.snapshot.groups.length>0)){const ee=vo(X.snapshot.groups);vi(ee),Ue({status:"live",data:ee,fetched_at:X.snapshot.synced_at,source:X.snapshot.source==="cache"?"cache":"mcp",route:"user_get_model_catalog"})}X.banner&&Ae({type:"success",text:X.banner})});return k?ne.startAutoRefresh():ne.stopAutoRefresh(),()=>{U(),ne.stopAutoRefresh()}},[ne,k]);const me=async(U,X)=>{const ee=String(X??Ve[U]??"").trim();if(!ee){Ae({type:"error",text:"Cole a chave sk-... do grupo antes de salvar."});return}O(U);try{a.host&&a.host.spawn&&await a.host.spawn("python",{args:[`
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
`,U,ee]}),je(we=>{const Me={...we};return delete Me[U],Me});const de=await ne.notifyKeyChanged();de.banner?Ae({type:"success",text:de.banner}):Ae({type:"success",text:"Chave salva localmente e cat\xE1logo atualizado."})}catch(de){Ae({type:"error",text:`Erro ao salvar chave local: ${de?.message||"falha desconhecida"}`})}finally{O(null)}},se=n.useMemo(()=>Array.isArray(ye.data)&&ye.data.length>0?ye.data:rr(),[ye.data]),Ce=n.useMemo(()=>ir(se),[se]),Le=n.useMemo(()=>se.some(U=>U.isOfflineFallback),[se]),dt=n.useMemo(()=>Ks(a,Ce),[Ce]),nt=n.useMemo(()=>Pl(a),[]),Kt=n.useMemo(()=>Qs(a,Ce),[Ce]),St=n.useMemo(()=>zl(a,Ce),[Ce]),Wt=n.useMemo(()=>yl(n),[]),gt=n.useMemo(()=>Bl(a),[]),st=n.useMemo(()=>$d(a),[]),Lt=n.useMemo(()=>bd(a),[]);n.useEffect(()=>{k&&To(a).then(U=>{if(U&&typeof U=="object"){const X=Object.keys(U.open_circuits||{}).length+Object.keys(U.open_provider_circuits||{}).length;E({ok:!!U.online,status:U.online?"online":"offline",openCircuits:X})}}).catch(()=>{})},[k]),n.useEffect(()=>{oa(a).then(U=>{Ke(U.byModel),ot(U.sampleSize)}).catch(()=>{})},[P.length]),n.useEffect(()=>{if(!k||j!=="agents")return;let U=!1;return(async()=>{const X=f&&f!=="connected"?f:await va(a).catch(()=>null)||"";if(!X||U)return;const ee=await Gs(a,{token:X});!U&&ee&&typeof ee=="object"&&T(ee)})().catch(()=>{}),()=>{U=!0}},[k,f,j]);const G=n.useMemo(()=>na({catalogModels:P,groups:Ce,usageByModel:ve,usageSampleSize:Ge,liveProbes:F,disabledModels:L,tier:"geral",policy:ba(),vipPolicy:oe,qualityBench:_e,quarantines:pe,catalogSnapshot:xe}),[P,Ce,ve,Ge,F,L,oe,_e,pe,xe]),Pe=U=>{be(U),eo(a,U,L)};n.useEffect(()=>{eo(a,oe,L)},[L]);const De=(U,X)=>{const ee=Lo(oe,U,X);if(Pe(ee),X!=="blocked"&&L.includes(U)){const de=L.filter(we=>we!==U);Z(de);try{localStorage.setItem("nexusmind_disabled_models",JSON.stringify(de))}catch{}}Ae({type:"info",text:X==="vip"?`${U} travado como VIP (exclusivo Iris e Conselho).`:X==="blocked"?`${U} bloqueado para roteamento autom\xE1tico.`:`${U} liberado no pool Auto dos agentes.`})},$e=()=>{const U=Ln(oe,P);Pe(U),Ae({type:"success",text:"Escudo VIP aplicado: Anthropic + GPT-6.1 Terra + frontier reservados para Iris e Conselho."})},Ct=U=>{const X=Eo(oe,U);Pe(X)},Xe=async(U,X,ee="manual")=>{const de=await ko(a,Ce,{agentKeyOrName:U,errorText:X,trigger:ee,rankingSnapshot:G,vipPolicy:oe,qualityBench:_e,disabledModels:L,wakeAfter:te.wakeOnFailover,notify:te.notifyOnFailover});Te(Rt()),B(xo()),Ae({type:de.applied?"success":"error",text:de.applied?`Failover: ${de.agentName} (${de.fromModel||"anterior"} \u2192 ${de.toModel})`:de.note||`N\xE3o foi poss\xEDvel trocar ${de.agentName}.`})};n.useEffect(()=>{const U=X=>{const ee=X?.detail;Te(Rt()),B(xo()),ee!=null&&ee.applied&&ee!=null&&ee.agentName&&Ae({type:"success",text:`Autopiloto: ${ee.agentName} (${ee.fromModel||"anterior"} \u2192 ${ee.toModel})`})};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("nexusmind.failover.completed",U)}catch{}return()=>{try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("nexusmind.failover.completed",U)}catch{}}},[]);const We=n.useMemo(()=>{var U,X;try{const ee=((X=(U=a?.agents)==null?void 0:U.snapshot)==null?void 0:X.call(U))||{},de=new Set;for(const we of[ee.agents,ee.running])if(Array.isArray(we))for(const Me of we)Me!=null&&Me.key&&de.add(String(Me.key));return de.size}catch{return 0}},[j,P.length]),[pt,Ma]=n.useState("all"),[pa,A]=n.useState("all"),[ie,fe]=n.useState(!1),[Se,Ne]=n.useState(!1),[ze,rt]=n.useState(""),[Et,hi]=n.useState(15),[Aa,Sn]=n.useState(1),[Qa,yi]=n.useState(!1),[zo,Cn]=n.useState(!1),[Hp,Nn]=n.useState([]),[Qp,Jp]=n.useState({}),[Xp,Zp]=n.useState(null),[Ja,Ae]=n.useState(null),[Yp,Qd]=n.useState(()=>{try{return localStorage.getItem("nexusmind_last_sync_time")||""}catch{return""}}),[em,tm]=n.useState(null),$o=async U=>{var X,ee,de,we;let Me=U.trim();if(!Me||Me==="connected")return;const Re=Dt(a),Ze=await Ha(a).catch(()=>({})),ft=async ke=>{if(Pt(ke)){const Ot=Tt(a,{getToken:async()=>await Re.getAccessToken()||ke,sessionManager:Re,userAgent:"BuzzDesktop/2.3"}),[ma,Po,Jt]=await Promise.all([Ot.getProfile(),Ot.getDashboard(),sr(a,{getToken:async()=>await Re.getAccessToken()||ke,localKeys:Ze,preferMcp:!0})]);return{profRes:ma,dashRes:Po,groupsRes:Jt}}const Be=ga(a,{getToken:()=>ke,userAgent:"BuzzDesktop/2.3"}),[Oe,Fe,tt]=await Promise.all([Be.getUserProfile(),Be.getDashboardStats(),sr(a,{getToken:()=>ke,localKeys:Ze})]);return{profRes:Oe,dashRes:Fe,groupsRes:tt}};try{let{profRes:ke,dashRes:Be,groupsRes:Oe}=await ft(Me);if(Pt(Me)){const Fe=await Re.getAccessToken().catch(()=>null);Fe&&Fe!==Me&&g(Fe)}else if(((X=ke.error)==null?void 0:X.http_status)===401||((ee=Be.error)==null?void 0:ee.http_status)===401||((de=Oe.error)==null?void 0:de.http_status)===401){const Fe=await d(!0).catch(()=>null);if(Fe&&Fe!==Me){Me=Fe,g(Fe);const tt=await ft(Me);ke=tt.profRes,Be=tt.dashRes,Oe=tt.groupsRes}}if(S(ke),w(Be),Ue(Oe),Array.isArray(Oe.data)&&Oe.data.length>0&&vi(Oe.data),ke.status==="live"&&ke.data){const Fe={...typeof ke.data.id=="number"?{id:ke.data.id}:{},...ke.data.username?{username:ke.data.username}:{},...ke.data.email?{email:ke.data.email}:{}};(Fe.username||Fe.email||Fe.id!==void 0)&&(N(tt=>({...tt||{},...Fe})),Re.saveAccountIdentity(ke.data).catch(()=>{}))}if(Re.getState().expired&&Ae({type:"error",text:ea}),Be.status==="live"&&Be.data)try{(we=a.host)!=null&&we.writeFile&&a.host.writeFile("~/.buzz/.scratch/nm_dashboard_live.json",JSON.stringify({fetched_at:Be.fetched_at||new Date().toISOString(),...Be.data},null,2))}catch{}}catch(ke){const Be=ke!=null&&ke.message?String(ke.message):"falha inesperada ao consultar telemetria";S(Oe=>Oe.data&&Oe.fetched_at?{...Oe,status:"stale",error:{http_status:null,message:Be}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/user/profile",error:{http_status:null,message:Be}}),w(Oe=>Oe.data&&Oe.fetched_at?{...Oe,status:"stale",error:{http_status:null,message:Be}}:{status:"error",data:null,fetched_at:null,source:"none",route:"/usage/dashboard/stats",error:{http_status:null,message:Be}})}};n.useEffect(()=>{if(!k)return;P.length===0&&Mn();const U=Dt(a);let X=!1;return(async()=>{const ee=await U.getSavedAccount().catch(()=>null);!X&&ee&&N(ee);const de=await U.getAccessTokenResult().catch(()=>null);if(X)return;if(de!=null&&de.account&&N(de.account),de!=null&&de.expired){Ae({type:"error",text:ea});return}const we=de?.token||(f&&f!=="connected"?f:null);we&&(g(we),$o(we))})().catch(()=>{}),()=>{X=!0}},[k]);const Jd=async()=>{$(!0),Ae({type:"info",text:"Iniciando processo de autoriza\xE7\xE3o PKCE seguro..."});try{a.host&&a.host.spawn&&(await a.host.spawn("python",{args:[`
import os, sys, subprocess
script_path = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts/mcp_auth.py")
subprocess.run([sys.executable, script_path])
`],onStdout:U=>{const X=U.split(`
`);for(const ee of X)if(ee.trim())try{const de=JSON.parse(ee.trim());de.type==="auth_url_ready"&&de.auth_url?(z(de.auth_url),Ae({type:"info",text:"Navegador aberto! Complete o login no NexusMind para conectar."})):de.type==="authorized"&&de.token&&(g(de.token),Dt(a).syncAuthorizedSession({access_token:de.token,source:"oauth_pkce"}),localStorage.setItem("nexusmind_connected","true"),_(!0),$(!1),Ae({type:"success",text:"Autentica\xE7\xE3o NexusMind conclu\xEDda com sucesso! Cockpit conectado."}),$o(de.token),ne.notifyKeyChanged())}catch{}}})).exited.then(async U=>{if($(!1),U===0)try{const X=Dt(a);X.reset();const ee=await X.getAccessTokenResult();if(ee.account&&N(ee.account),ee.token){g(ee.token);try{localStorage.removeItem("nexusmind_mcp_token")}catch{}localStorage.setItem("nexusmind_connected","true"),_(!0),$o(ee.token),ne.notifyKeyChanged()}}catch{}})}catch(U){$(!1),Ae({type:"error",text:`Falha ao iniciar autentica\xE7\xE3o: ${U.message}`})}},Xd=async()=>{const U=q||"https://nexusmind.digital/oauth/mcp/authorize";if(/^https?:\/\//i.test(U))try{a.host&&a.host.spawn&&await a.host.spawn("open",{args:[U]})}catch{window.open(U,"_blank")}},Zd=async()=>{const U=q||"https://nexusmind.digital/oauth/mcp/authorize";try{await navigator.clipboard.writeText(U),Ae({type:"success",text:"Link copiado para a \xE1rea de transfer\xEAncia!"})}catch{Ae({type:"info",text:`Copie manualmente: ${U}`})}},Yd=async()=>{const U=I.trim();if(!U){Ae({type:"error",text:"Por favor, insira sua API Key ou Token NexusMind."});return}g(U),await Dt(a).syncAuthorizedSession({access_token:U,source:"manual_key"}),localStorage.setItem("nexusmind_connected","true"),_(!0),$o(U),ne.notifyKeyChanged(),Ae({type:"success",text:"Chave vinculada com sucesso e salva em sess\xE3o privada (0600)! Cockpit conectado."}),P.length===0&&Mn()},eu=()=>{rs(a),g(""),N(null),_(!1);try{localStorage.setItem("nexusmind_connected","false"),localStorage.removeItem("nexusmind_mcp_token")}catch{}Ae({type:"info",text:"Desconectado do NexusMind Gateway."})},Mn=async()=>{yi(!0);const U={...await Ha(a).catch(()=>({}))};for(const X of se)if(!Vt(U[X.id])){const ee=X.defaultKey||await ua(a,X.id);Vt(ee)&&(U[X.id]=ee)}Ae({type:"info",text:`Consultando cat\xE1logo real (/v1/models) em ${se.length} grupo(s) da conta...`});try{const X=await mi(a,{groups:se,localKeys:U,disabledModels:[],includeRouter:!0});Nn(X.warnings);const ee=X.groups.filter(we=>we.status==="ok"),de=X.warnings.length>0?` Avisos: ${X.warnings.map(we=>we.message).join("; ")}.`:"";if(X.flatModels.length>0)H(X.flatModels),localStorage.setItem("nexusmind_cached_models",JSON.stringify(X.flatModels)),Ae({type:X.warnings.length>0?"info":"success",text:`${X.flatModels.length} modelos recuperados de ${ee.length}/${se.length} grupo(s) da conta.${de}`});else throw new Error(X.warnings.length>0?X.warnings.map(we=>we.message).join("; "):"Nenhum modelo foi retornado pelos provedores ativos.")}catch(X){Ae({type:"error",text:`Erro ao buscar modelos do NexusMind: ${X.message}`})}finally{yi(!1)}},bi=U=>{var X,ee;if(pt!=="all"&&pt in Ce&&U.includes(pt))return pt;const de=U.find(Me=>{var Re;return(Re=Ce[Me])==null?void 0:Re.enabled});return de||U.find(Me=>Me in Ce)||((X=se.find(Me=>Me.enabled))==null?void 0:X.id)||((ee=se[0])==null?void 0:ee.id)||"nexusmind_openai"},An=async U=>{var X;if(jo(U)){D(Fe=>({...Fe,[U]:{status:"testing"}}));const Oe=await Ci(a,U);Oe.ok?D(Fe=>({...Fe,[U]:{status:"ok",latency:Oe.latencyMs}})):D(Fe=>({...Fe,[U]:{status:"error",errorMsg:Oe.error||`HTTP ${Oe.status||"ERR"}`,latency:Oe.latencyMs}}));return}const ee=P.find(Oe=>Oe.id===U),de=ca(ee||U,Ce),we=bi(de),Me=Ce[we],Re=Me?.defaultKey||await ua(a,we),Ze=Me?.platformKey==="anthropic"||we==="nexusmind_anthropic",ft=Ze?`${ct}/v1/messages`:`${at}/chat/completions`,ke=Ze?{"x-api-key":Re,Authorization:`Bearer ${Re}`,"anthropic-version":"2023-06-01","Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"}:{Authorization:`Bearer ${Re}`,"Content-Type":"application/json","User-Agent":"BuzzDesktop/2.3"};D(Oe=>({...Oe,[U]:{status:"testing"}}));const Be=Date.now();try{const Oe=await a.host.request({url:ft,method:"POST",headers:ke,body:JSON.stringify({model:U,messages:[{role:"user",content:"oi"}],max_tokens:Ze?16:5}),timeoutMs:14e3}),Fe=Date.now()-Be;if(Oe.status===200)D(tt=>({...tt,[U]:{status:"ok",latency:Fe}}));else{let tt=`Status ${Oe.status}`;try{const Ot=JSON.parse(Oe.body),ma=((X=Ot.error)==null?void 0:X.message)||Ot.message;ma&&(tt=`HTTP ${Oe.status}: ${ma}`)}catch{}D(Ot=>({...Ot,[U]:{status:"error",errorMsg:tt,latency:Fe}}))}}catch(Oe){const Fe=Date.now()-Be;D(tt=>({...tt,[U]:{status:"error",errorMsg:Oe.message,latency:Fe}}))}},xi=async U=>{const X=P.find(Me=>Me.id===U),ee=ca(X||U,Ce),de=bi(ee);V(Me=>({...Me,[U]:{status:"testing"}}));const we=await yu(a,U,de);if(we.ok&&we.evalApproved){V(Re=>({...Re,[U]:{status:"approved",score:we.evalScore,latencyMs:we.latencyMs,qualifiedTiers:we.qualifiedTiers,error:null}})),D(Re=>({...Re,[U]:{status:"ok",latency:we.latencyMs??void 0}}));const Me=we.qualifiedTiers.length>0?` Entrou nos Tiers: ${we.qualifiedTiers.join(", ")}.`:" Aprovado no cat\xE1logo de Tiers (pronto para uso no Roteador Local).";Ae({type:"success",text:`${U} qualificado com ${we.evalScore} pts (${we.latencyMs??"-"}ms).${Me}`})}else{const Me=we.error||(we.online?we.toolCallOk?`score ${we.evalScore} < 70`:"falhou em tool-calling/schema":"offline");V(Re=>({...Re,[U]:{status:"rejected",score:we.evalScore,latencyMs:we.latencyMs,qualifiedTiers:[],error:Me}})),we.online||D(Re=>({...Re,[U]:{status:"error",errorMsg:Me,latency:we.latencyMs??void 0}})),Ae({type:"error",text:`${U} n\xE3o qualificado para Tier: ${Me}.`})}},tu=async U=>{const X=Array.isArray(U)?U.filter(ee=>ee&&!L.includes(ee)):ki.filter(ee=>!L.includes(ee.id)).map(ee=>ee.id);if(X.length!==0){Ae({type:"info",text:`Rodando teste de qualifica\xE7\xE3o de Tier (Tool-Calling + Schema) em ${X.length} modelo(s) vis\xEDveis...`});for(const ee of X)await xi(ee);Ae({type:"success",text:`Qualifica\xE7\xE3o conclu\xEDda para os ${X.length} modelos vis\xEDveis. Escadas de Tier atualizadas.`})}},au=async U=>{const X=Array.isArray(U)?U.filter(ee=>ee&&!L.includes(ee)):ki.filter(ee=>!L.includes(ee.id)).map(ee=>ee.id);if(X.length!==0){Ae({type:"info",text:`Executando healthcheck em lote para ${X.length} modelos vis\xEDveis...`});for(const ee of X)await An(ee);Ae({type:"success",text:"Healthcheck conclu\xEDdo para os modelos vis\xEDveis."})}},ou=()=>{const U=Object.entries(F).filter(([ee,de])=>de.status==="error").map(([ee])=>ee);if(U.length===0){Ae({type:"info",text:"Nenhum modelo com erro identificado nos testes recentes."});return}const X=Array.from(new Set([...L,...U]));Z(X),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(X)),Ae({type:"success",text:`${U.length} modelo(s) indispon\xEDvel(is) foram desativados do cat\xE1logo local.`})},nu=U=>{let X;L.includes(U)?X=L.filter(ee=>ee!==U):X=[...L,U],Z(X),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(X))},ru=U=>{const X=new Set(Array.isArray(U)?U.filter(Boolean):Xa.map(de=>de.id));if(X.size===0)return;const ee=L.filter(de=>!X.has(de));Z(ee),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ee)),Ae({type:"success",text:`${X.size} modelo(s) filtrado(s) ativados em massa.`})},iu=U=>{const X=(Array.isArray(U)?U:Xa.map(de=>de.id)).filter(Boolean);if(X.length===0)return;const ee=Array.from(new Set([...L,...X]));Z(ee),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(ee)),Ae({type:"info",text:`${X.length} modelo(s) filtrado(s) desativados em massa.`})},su=()=>{const U=P.map(ee=>ee.id).filter(ee=>{const de=String(ee||"").toLowerCase();return de.includes(":free")||de.includes("-free")||de.endsWith("free")});if(U.length===0)return;const X=Array.from(new Set([...L,...U]));Z(X),localStorage.setItem("nexusmind_disabled_models",JSON.stringify(X)),Ae({type:"info",text:`${U.length} modelo(s) :free desativados em massa.`})},zn=async()=>{var U,X,ee;Cn(!0),Ae({type:"info",text:"Sincronizando cat\xE1logo completo por grupo (/v1/models) com Pi e Goose..."});try{const de=await ne.sync({force:!0,reason:"manual"});if(de.snapshot&&de.status!=="error"){Ee(de.snapshot),de.banner?Ae({type:"success",text:de.banner}):de.unchanged?Ae({type:"info",text:"Cat\xE1logo j\xE1 est\xE1 sincronizado (sem mudan\xE7as no hash)."}):Ae({type:"success",text:"Cat\xE1logo sincronizado com Goose e Pi."}),Cn(!1);return}const we=await Ha(a).catch(()=>({})),Me=Object.values(bs(se)),Re={};for(const He of se){const vt=He.defaultKey||we[He.id]||await ua(a,He.id);Re[He.id]=Vt(vt)?vt:""}const Ze=await mi(a,{groups:se,localKeys:Re,disabledModels:L,includeRouter:!0});if(Nn(Ze.warnings),Ze.flatModels.length>0){H(Ze.flatModels);try{localStorage.setItem("nexusmind_cached_models",JSON.stringify(Ze.flatModels))}catch{}}const ft={};for(const He of Me){const vt=(Ze.modelsByProvider[He.id]||[]).filter(Za=>Za&&!L.includes(Za)&&!ut(Za));ft[He.id]=vt}Re.nexusmind_openai&&!Me.some(He=>He.id==="nexusmind_responses")&&(Me.push({id:"nexusmind_responses",groupName:"NexusMind Responses",engine:"openai",api_key_env:"OPENAI_API_KEY",base_url:at,display_name:"NexusMind Responses",description:"OpenAI Responses API via NexusMind",default_ctx:131072,default_out:8192,default_model:((U=ft.nexusmind_openai)==null?void 0:U[0])||"gpt-5",pi_api:"openai-responses",pi_baseUrl:at,platform:"responses",rate_multiplier:1,enabled:!0}),Re.nexusmind_responses=Re.nexusmind_openai,ft.nexusmind_responses=[...ft.nexusmind_openai||[]]);let ke={byModel:{},sampleSize:0};try{ke=await oa(a)}catch{}const Be=Kd({groupModelsMap:ft,groups:Ce,catalogModels:Ze.flatModels.length>0?Ze.flatModels:P,usageByModel:ke.byModel,usageSampleSize:ke.sampleSize,liveProbes:F,limit:gi}),Oe={effectiveKeys:Re,providers:Me,groupModels:ft,gooseModels:Be,catalog:Ze.catalog,includeRouter:!0},Fe=`
import os, sys, json
payload = json.loads(${JSON.stringify(JSON.stringify(Oe))})
scripts_dir = os.path.expanduser("~/.buzz/REPOS/nexusmind-buzz-plugin/scripts")
if os.path.isdir(scripts_dir) and scripts_dir not in sys.path:
    sys.path.insert(0, scripts_dir)
import sync_providers
res = sync_providers.sync_from_payload(payload, update_keychain=True)
print("SYNC_SUCCESS", json.dumps(res))
`;let tt=null;if(a.host&&a.host.spawn){let He="";await(await a.host.spawn("python",{args:[Fe],onStdout:Za=>{He+=Za}})).exited;const vt=He.lastIndexOf("SYNC_SUCCESS ");if(vt!==-1)try{tt=JSON.parse(He.slice(vt+13).trim())}catch{}await Si(a).catch(()=>{})}const Ot=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});Qd(Ot),localStorage.setItem("nexusmind_last_sync_time",Ot);const ma=Object.values(ft).reduce((He,vt)=>He+vt.length,0),Po=Object.values(Be).reduce((He,vt)=>He+vt.length,0),Jt=[...Ze.warnings];if(Array.isArray(tt?.warnings))for(const He of tt.warnings)He!=null&&He.message&&!Jt.some(vt=>vt.providerId===He.provider_id&&vt.code===He.code)&&Jt.push({code:He.code,providerId:He.provider_id,groupName:He.group_name,message:He.message});Nn(Jt);const wi=Jt.length>0?` Avisos: ${Jt.map(He=>He.message).join("; ")}.`:"";Ae({type:Jt.length>0?"info":"success",text:`Sincroniza\xE7\xE3o conclu\xEDda (${Me.length} provedores)! Pi: ${ma} modelos em packages/nexusmind/catalog.json. Goose: ${Po} modelos.${wi}`});try{(ee=(X=a?.notifications)==null?void 0:X.notify)==null||ee.call(X,{title:"NexusMind Gateway",body:`Sincronizado: Pi ${ma} modelos, Goose ${Po} modelos.${wi}`})}catch{}}catch(de){Ae({type:"error",text:`Erro ao sincronizar com Buzz: ${de.message}`})}finally{Cn(!1)}};n.useMemo(()=>{const U={all:P.length};for(const X of se)U[X.id]=0;for(const X of P){const ee=ca(X,Ce);for(const de of ee)U[de]=(U[de]??0)+1}return U},[P,se,Ce]),n.useMemo(()=>{const U=P.filter(Me=>!(pt!=="all"&&!ca(Me).includes(pt)));let X=0,ee=0,de=0,we=0;for(const Me of U){const Re=Me.id||"";L.includes(Re)?ee++:X++;const Ze=F[Re];Ze?.status==="ok"?de++:Ze?.status==="error"&&we++}return{all:U.length,active:X,disabled:ee,online:de,error:we}},[P,pt,L,F]);const Xa=n.useMemo(()=>P.filter(U=>{var X;const ee=U.id||"",de=ee.toLowerCase();if(pt!=="all"&&!ca(U).includes(pt))return!1;const we=L.includes(ee),Me=(X=F[ee])==null?void 0:X.status;return!(pa==="active"&&we||pa==="disabled"&&!we||pa==="online"&&Me!=="ok"||pa==="error"&&Me!=="error"||ie&&!de.includes(":free")&&!de.includes("free")||Se&&!de.includes("reasoning")&&!de.includes("think")&&!de.includes("r1")&&!de.includes("luna")||ze.trim()&&!de.includes(ze.trim().toLowerCase()))}),[P,pt,pa,L,F,ie,Se,ze]),$n=Et===0?1:Math.max(1,Math.ceil(Xa.length/(Et||15)));n.useEffect(()=>{Aa>$n&&Sn($n)},[$n,Aa]);const ki=Et===0?Xa:Xa.slice((Aa-1)*Et,Aa*Et);if(y){const U=()=>{var X,ee;try{if((X=a.navigation)!=null&&X.open){a.navigation.open({version:1,kind:"page",pluginId:"digital.nexusmind.buzz",pageId:"nexusmind"});return}if((ee=a.navigation)!=null&&ee.navigate){a.navigation.navigate("nexusmind");return}}catch{}window.location.hash="#/nexusmind"};return r("div",{"data-nexusmind-root":"true",className:"nm-card-pad",style:{display:"flex",flexDirection:"column",gap:"12px"}},r("style",{"data-nexusmind-theme":"true"},ui),r("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}},r("div",{style:{display:"flex",alignItems:"center",gap:"10px"}},r("div",{className:"nm-brand-icon",style:{width:"32px",height:"32px"}},Va.dashboard({h:r,width:16,height:16})),r("div",null,r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("span",{style:{fontWeight:"600",fontSize:"13px",color:"var(--nm-fg)"}},"NexusMind Gateway"),r("span",{className:"nm-pill","data-tone":"accent",style:{fontSize:"10px"}},"v2.8")),r("div",{className:"nm-num",style:{fontSize:"11px",color:"var(--nm-muted)"}},`${Vn(M,x)} \xB7 ${M&&typeof M.balance=="number"?`$${M.balance.toFixed(2)}${h.status==="stale"?` (${Fn(h)})`:""}`:Fn(h)} \xB7 ${P.length} modelos`))),r("button",{type:"button",className:"nm-btn",onClick:U},"Abrir Cockpit \u2197")),r("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap"}},r("button",{type:"button",className:"nm-btn",onClick:Mn,disabled:Qa},Qa?"Puxando...":"Puxar Modelos"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:zn,disabled:zo},zo?"Sincronizando...":"Sincronizar no Buzz")))}const lu=()=>r("div",{style:{maxWidth:"520px",margin:"48px auto",backgroundColor:"var(--bg-panel, #1a1a1a)",border:"1px solid var(--border-primary, #2e2e2e)",borderRadius:"12px",padding:"28px 32px",display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center"}},r("div",{style:{width:"44px",height:"44px",borderRadius:"10px",backgroundColor:"var(--affordance-subtle, #282828)",border:"1px solid var(--border-primary, #333333)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--text-primary, #ffffff)",marginBottom:"14px"}},Va.plug({h:r,width:22,height:22})),r("h1",{style:{fontSize:"18px",fontWeight:"600",margin:"0 0 6px",color:"var(--text-primary, #ffffff)"}},"NexusMind Gateway"),r("p",{style:{fontSize:"13px",color:"var(--text-tertiary, #a4a4a4)",lineHeight:"1.5",margin:"0 0 22px"}},"Conecte sua conta NexusMind para sincronizar modelos OpenAI, Anthropic Claude, Google Gemini e xAI Grok com os agentes do Buzz Desktop."),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Jd,disabled:C,style:{width:"100%",padding:"10px 18px",fontSize:"13px",marginBottom:"10px"}},Va.plug({h:r,width:15,height:15}),C?"Aguardando no Navegador...":"Conectar via OAuth / MCP"),r("div",{style:{display:"flex",gap:"8px",width:"100%",marginBottom:"20px"}},r("button",{onClick:Xd,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Va.external({h:r,width:13,height:13}),"Abrir no Navegador"),r("button",{onClick:Zd,style:{flex:"1",borderRadius:"6px",padding:"8px 12px",backgroundColor:"var(--affordance-subtle, #232323)",color:"var(--text-primary, #ffffff)",border:"1px solid var(--border-primary, #333333)",cursor:"pointer",fontSize:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:"6px"}},Va.copy({h:r,width:13,height:13}),"Copiar Link")),r("div",{style:{width:"100%",height:"1px",backgroundColor:"var(--border-primary, #2e2e2e)",marginBottom:"16px"}}),r("div",{style:{width:"100%",textAlign:"left"}},r("label",{style:{fontSize:"11px",color:"var(--text-tertiary, #a4a4a4)",display:"block",marginBottom:"6px"}},"Ou conecte manualmente com API Key (sk-...) ou Token:"),r("div",{style:{display:"flex",gap:"8px"}},r("input",{type:"password",placeholder:"sk-... ou mcp_at_...",value:I,onChange:U=>K(U.target.value),style:{flex:"1",backgroundColor:"var(--surface-inset, #101010)",border:"1px solid var(--border-primary, #333333)",borderRadius:"6px",padding:"8px 12px",color:"var(--text-primary, #ffffff)",fontSize:"12px",outline:"none"}}),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:Yd,style:{padding:"8px 14px"}},"Conectar"))));return r("div",{"data-nexusmind-root":"true",className:"nm-workspace"},r("style",{"data-nexusmind-theme":"true"},ui),k?r("div",{className:"nm-container"},(()=>{const U=P.filter(ke=>!L.includes(ke.id)).length,X=ul({activeModelsCount:U,agentsCount:We,devShowcaseEnabled:J}),ee=rl({routerHealth:ae,profileStatus:h.status,dashboardStatus:b.status,modelsCount:P.length}),de=async()=>{try{if(a.host&&a.host.spawn){await a.host.spawn("open",{args:[on]});return}}catch{}try{typeof window<"u"&&window.open&&window.open(on,"_blank")}catch{}},we=Vn(M,x),Me=r("div",{className:"nm-shell-actions"},r("span",{className:"nm-account",title:we},we,r("button",{type:"button",className:"nm-btn","data-variant":"ghost",onClick:eu,title:"Desconectar conta","aria-label":"Desconectar conta",style:{padding:"0 4px",fontSize:"11px"}},"\u2715")),r("button",{type:"button",className:"nm-btn",onClick:de,title:`Abrir recarga (${on})`},"Recarregar saldo"),r("button",{type:"button",className:"nm-btn","data-variant":"primary",onClick:zn,disabled:zo},Va.sync({h:r,width:13,height:13}),zo?"Sincronizando...":"Sincronizar modelos")),Re=(xe?.groups||[]).filter(ke=>ke.needs_key_paste),Ze=Ja||Re.length>0?r("div",{style:{display:"flex",flexDirection:"column",gap:"8px"}},Ja?r("div",{className:"nm-status-banner",role:"status","data-tone":Ja.type==="success"?"ok":Ja.type==="error"?"danger":"info"},r("span",null,Ja.text),r("button",{type:"button",className:"nm-status-banner-close",onClick:()=>Ae(null),"aria-label":"Fechar mensagem"},"\u2715")):null,...Re.map(ke=>r("div",{key:`missing-secret-${ke.id}`,className:"nm-status-banner",role:"status","data-tone":"warn"},r("span",null,`${ke.name}: ${ke.warning||mo}`),r("div",{style:{display:"flex",alignItems:"center",gap:"6px"}},r("input",{type:"password",placeholder:"Colar chave sk-... (uma vez)",value:Ve[ke.provider_id]||"",onChange:Be=>je(Oe=>{var Fe;return{...Oe,[ke.provider_id]:((Fe=Be?.target)==null?void 0:Fe.value)??""}}),style:{width:"200px",padding:"4px 8px",fontSize:"12px"}}),r("button",{type:"button",disabled:W===ke.provider_id,onClick:()=>void me(ke.provider_id),style:{padding:"4px 10px",fontSize:"12px"}},W===ke.provider_id?"Salvando...":"Salvar chave"))))):null,ft=j==="overview"?r(le,{token:f!=="connected"?f:"",loadToken:()=>va(a),catalogSnapshot:xe}):j==="showcase"&&J?r(Wt,{hostUI:Y}):j==="routing"?r(he,{hostUI:Y,quarantinesCount:Object.keys(pe).length,rankingElement:r(dt,{models:P,disabledModels:L,modelTests:F,onTestSingleModel:An,onNotify:Ae,vipPolicy:oe,onSetModelAccessMode:De,onQuickProtectVips:$e,qualityBench:_e,onUpdateQualityBench:Je,quarantines:pe,catalogSnapshot:xe,hostUI:Y}),routerElement:r(nt,{models:P,onNotify:Ae,hostUI:Y}),autopilotElement:r(St,{models:P,disabledModels:L,vipPolicy:oe,onUpdateVipPolicy:Pe,autopilotCfg:te,onUpdateAutopilotCfg:ke=>{re(ke),Dc(ke)},quarantines:pe,onRefreshQuarantines:()=>Te(Rt()),qualityBench:_e,onUpdateQualityBench:Je,failoverLog:Qe,onRefreshFailoverLog:()=>B(xo()),rankingSnapshot:G,onNotify:Ae,hostUI:Y})}):j==="usage"?r(st,{token:f!=="connected"?f:"",loadToken:()=>va(a),hostUI:Y,onNotify:ke=>Ae({type:"info",text:ke})}):j==="quality"?r(gt,{token:f!=="connected"?f:"",loadToken:()=>va(a),qualityBench:_e,onNotify:Ae,onMeasureNow:async ke=>{const Be=(G?.models||[]).filter(Fe=>!Fe.isDisabled).slice(0,8).map(Fe=>({model:Fe.model,group:Ce[Fe.group]||se[0]}));if(Be.length===0)return;ke(`Medindo 0/${Be.length}...`);const Oe=await ro(a,Be,(Fe,tt)=>ke(`Medindo ${Fe}/${tt}...`));Je(Oe),Ae({type:"success",text:`Medi\xE7\xE3o conclu\xEDda para ${Be.length} modelos.`})}}):j==="agents"?r(Kt,{models:P,disabledModels:L,modelTests:F,onNotify:Ae,vipPolicy:oe,onToggleVipAgent:Ct,onFailoverAgent:ke=>Xe(ke,"Failover manual pela aba Agentes","manual"),agentUsageBySlug:Ie,hostUI:Y,renderModelMark:(ke,Be)=>et(n,{model:ke,groupId:Be,size:16,hostUI:Y})}):r(Lt,{models:P,disabledModels:L,activeGroups:se,activeGroupsMap:Ce,isOfflineGroups:Le,getModelGroups:ca,modelTests:F,modelQualifications:Q,qualityBench:_e,quarantines:pe,vipPolicy:oe,usageByModelCache:ve,loadingCatalog:Qa,token:f!=="connected"?f:"",loadToken:()=>va(a),hostUI:Y,onToggleModel:nu,onTestSingleModel:An,onQualifySingleModel:xi,onSetModelAccessMode:De,onEnableFilteredBulk:ru,onDisableFilteredBulk:iu,onDisableFreeBulk:su,onBatchTestVisible:au,onBatchQualifyVisible:tu,onQuickProtectVips:$e,onBatchDisableUnavailable:ou,onPullModels:zn,catalogSnapshot:xe,onSaveGroupLocalSecret:(ke,Be)=>me(ke,Be),savingLocalSecretGroup:W});return ll(n,{title:"NexusMind",icon:sl(n,{size:16}),statusBadge:il(n,ee),tabs:X,activeTab:j,onTabChange:ke=>ue(ke),tabVariant:"navigation",tabsStyle:"v3",headerStyle:"v3",navLabel:"Navega\xE7\xE3o do NexusMind",actions:Me,banner:Ze,hostUI:Y,children:ft})})()):r("div",{className:"nm-container"},lu()))}a.pages.register({id:"nexusmind",title:"NexusMind Gateway",layout:"workspace",primary:!0,placement:"topbar",icon:Wp,component:function(){return r(i,{isSettingsCard:!1})}}),a.settingsCards&&a.settingsCards.register({id:"nexusmind-settings",title:"NexusMind Gateway",group:"AI Models & Gateways",component:function(){return r(i,{isSettingsCard:!0})}});const l=new Set,u=new Set,s=async(y,f,g,k)=>{const _=String(y||"").trim().toLowerCase();if(!(!_||u.has(_))){u.add(_);try{const h=an(),S=Xt(),b=Pa();let w=[],x=[];try{const $=localStorage.getItem("nexusmind_cached_models");$&&(w=JSON.parse($));const q=localStorage.getItem("nexusmind_disabled_models");q&&(x=JSON.parse(q))}catch{}const N=await oa(a).catch(()=>({byModel:{},sampleSize:0})),M=zt(),C=na({catalogModels:w,groups:M,usageByModel:N.byModel,usageSampleSize:N.sampleSize,disabledModels:x,tier:"geral",policy:ba(),vipPolicy:S,qualityBench:b,quarantines:Rt()});await ko(a,M,{agentKeyOrName:y,errorText:f,httpStatus:k,trigger:g,rankingSnapshot:C,vipPolicy:S,qualityBench:b,disabledModels:x,wakeAfter:h.wakeOnFailover,notify:h.notifyOnFailover})}catch(h){console.warn("[NEXUSMIND] Falha no failover em background:",h)}finally{u.delete(_)}}},c=y=>{const f=y?.detail||y||{},g=f.agentKey||f.agente||f.agentName||f.agent_pubkey;if(!g)return;const k=Number(f.httpStatus??f.status??f.statusCode),_=Number.isFinite(k)&&k>=100&&k<=599?k:void 0;s(String(g),String(f.error||f.reason||"orgfy.failover.requested"),"orgfy_event",_)};try{typeof window<"u"&&window.addEventListener&&window.addEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.on=="function"&&y.on("orgfy.failover.requested",c)}catch{}let p=null;(()=>{p&&clearInterval(p);const y=an(),f=Math.max(5,y.pollIntervalSec||12)*1e3;p=setInterval(()=>{if(!an().enabled)return;const g=nl(a);for(const k of g)l.has(k.signature)||(l.add(k.signature),s(k.agentKey,k.errorText,"watchdog"))},f),typeof p?.unref=="function"&&p.unref()})(),typeof a?.on=="function"&&a.on("dispose",()=>{p&&(clearInterval(p),p=null);try{typeof window<"u"&&window.removeEventListener&&window.removeEventListener("orgfy.failover.requested",c);const y=a?.events||a?.bus;typeof y?.off=="function"&&y.off("orgfy.failover.requested",c)}catch{}});const m=async(y,f,g=1e4)=>{var k;if(!((k=a?.host)!=null&&k.request))throw new Error("ctx.host.request indispon\xEDvel neste runtime do Buzz");const _=performance.now(),h=await a.host.request({url:y,method:"GET",headers:{Authorization:`Bearer ${f}`,Accept:"application/json","User-Agent":"BuzzDesktop/NexusMindPlugin"},timeoutMs:g}),S=Math.round(performance.now()-_);let b=null;try{b=h.body?JSON.parse(h.body):null}catch{b=null}return{status:h.status,body:h.body,json:b,latencyMs:S}},d=async(y=!1)=>{try{localStorage.removeItem("nexusmind_mcp_token")}catch{}return Dt(a).getAccessToken({force:y})},v=async()=>{const y=Dt(a);let f=await d(!1);if(!f)return{status:"unavailable",source:"unavailable",balanceUsd:null,currency:"USD",accountHolder:null,reason:y.getState().expired?ea:"Nenhum token OAuth/MCP da conta encontrado em ~/.buzz/.nexusmind_auth_session.json"};const g=async _=>{var h,S,b;const w=performance.now(),x=Pt(_)?await Tt(a,{getToken:()=>_,sessionManager:y,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getProfile():await ga(a,{getToken:()=>_,storage:null,userAgent:"BuzzDesktop/NexusMindPlugin"}).getUserProfile(),N=Math.round(performance.now()-w);if(x.status==="live"&&x.data){const M=x.data,C=typeof M.balance=="number"?M.balance:null;return{status:C!==null?"active":"partial",source:x.source==="mcp"?"live_mcp":"live_api",httpStatus:200,latencyMs:N,balanceUsd:C,currency:"USD",accountHolder:M.username||M.email||null,role:M.role||null}}return{status:((h=x.error)==null?void 0:h.http_status)===401?"unauthorized":"error",httpStatus:((S=x.error)==null?void 0:S.http_status)??null,error:((b=x.error)==null?void 0:b.message)||"Erro ao consultar perfil"}};let k=await g(f);if(!Pt(f)&&(!k||k.httpStatus===401)){const _=await d(!0);_&&_!==f&&(f=_,k=await g(f))}return k&&(k.status==="active"||k.status==="partial")?k:{status:"unavailable",source:"live_api_error",httpStatus:k?.httpStatus??null,balanceUsd:null,currency:"USD",accountHolder:null,error:k?.error||"Sess\xE3o expirada ou sem permiss\xE3o de leitura de saldo"}};if((e=a.decisions)!=null&&e.registerProvider)try{const y=a.decisions.registerProvider(Ri(a,zt()));a.on&&typeof y=="function"&&a.on("dispose",()=>{try{y()}catch{}}),console.log("[NEXUSMIND] DecisionProvider 'nexusmind-fast' registrado em ctx.decisions.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar DecisionProvider:",y)}if((t=a.agents)!=null&&t.addInstructions)try{a.agents.addInstructions({id:"nexusmind-gateway-v2",text:`NexusMind AI Gateway (Cortexx Platform) \u2014 Roteamento Unificado & Melhor Modelo por Tier:
Acesso din\xE2mico a todos os grupos de modelos LLM ativos na conta NexusMind (OpenAI, Claude, Gemini-Saldo, Antigravity, Grok e novos grupos) com roteamento inteligente, ping real e DecisionProvider nativo.
Ferramentas nativas do Gateway:
1. nexusmind_models({ group? }): Consulta modelos dispon\xEDveis em tempo real (/v1/models) via host bridge com lat\xEAncia real.
2. nexusmind_status(): Ping HTTP real nos grupos ativos da conta e consulta ao vivo de saldo/perfil (/api/v1/user/profile).
3. nexusmind_best_model({ tier?, exclude_models?, prefer_free?, avoid_free?, max_probes? }): Faz ping real em paralelo e elege o melhor modelo saud\xE1vel para o tier ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision'), evitando modelos :free com rate limit por padr\xE3o.
4. nexusmind_apply_best_model({ agente, tier?, exclude_models?, prefer_free? }): Seleciona o melhor modelo saud\xE1vel para o tier e j\xE1 aplica diretamente no agente via ctx.agents.save().
5. nexusmind_model_ranking({ tier?, live_probe?, avoid_free?, limit? }): Retorna o ranking real de modelos combinando telemetria do Gateway (nm_usage.json) + ping ao vivo, e atualiza ~/.buzz/.scratch/nexusmind-model-ranking.json para todo o ecossistema.
Use nexusmind_model_ranking, nexusmind_best_model ou nexusmind_apply_best_model sempre que precisar garantir o melhor modelo online para um card ou recuperar de erro 429/502.`}),console.log("[NEXUSMIND] ctx.agents.addInstructions registrado com sucesso.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar addInstructions:",y)}if((o=a.agents)!=null&&o.addTool)try{a.agents.addTool({name:"nexusmind_models",description:"Lista todos os modelos de IA dispon\xEDveis em tempo real no gateway NexusMind via ctx.host.request, com provedores, grupos, lat\xEAncia real e endpoints.",inputSchema:{type:"object",properties:{group:{type:"string",description:"Filtrar por grupo din\xE2mico da conta (ex: 'nexusmind_openai', 'nexusmind_anthropic', 'nexusmind_gemini', 'nexusmind_antigravity', 'nexusmind_grok') ou 'all' (default: 'all')"}}},call:async(y,f,g)=>{const k=g?.group||"all",_=zt(),h=Object.entries(_).filter(([C,$])=>k==="all"||C===k||$.platformKey===k),S={},b=new Map;await Promise.all(h.map(async([C,$])=>{var q,z,I,K;const P=performance.now(),H=$.defaultKey||await ua(a,$.id||C);if(!H){S[C]={status:"disabled",reason:$.disabledReason||"Sem chave ativa configurada"};return}try{const L=await m(`${at}/models`,H,1e4);if(L.status<200||L.status>=300){const F=((z=(q=L.json)==null?void 0:q.error)==null?void 0:z.message)||((I=L.json)==null?void 0:I.message)||`HTTP ${L.status}`;S[C]={status:"error",httpStatus:L.status,error:F,latencyMs:L.latencyMs};return}const Z=Array.isArray((K=L.json)==null?void 0:K.data)?L.json.data:[];S[C]={status:"operational",httpStatus:L.status,latencyMs:L.latencyMs,totalModels:Z.length};for(const F of Z){const D=F?.id;if(!D)continue;const Q=b.get(D);Q?(Q.groups.includes(C)||Q.groups.push(C),Q.latencyMs=Math.min(Q.latencyMs,L.latencyMs)):b.set(D,{id:D,displayName:F.display_name||D,group:C,groups:[C],platform:$.platformKey,baseUrl:at,status:"active",latencyMs:L.latencyMs,createdAt:F.created_at??F.created??null})}}catch(L){const Z=Math.round(performance.now()-P);S[C]={status:"error",httpStatus:null,error:L?.message||String(L),latencyMs:Z}}}));const w=Array.from(b.values()).sort((C,$)=>C.id.localeCompare($.id)),x=Object.values(S),N=x.some(C=>C.status==="error"),M=x.length===0||x.every(C=>C.status==="error");return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",protocol:"OpenAI-compatible /v1",fetchedAt:new Date().toISOString(),status:M?"error":N?"degraded":"operational",filter:k,totalGroups:h.length,groups:S,totalModels:w.length,models:w},null,2)}}),a.agents.addTool({name:"nexusmind_status",description:"Retorna a telemetria ao vivo do gateway NexusMind via ctx.host.request nos grupos ativos da conta e consulta real de saldo/quota na API do usu\xE1rio (sem valores hardcoded).",inputSchema:{type:"object",properties:{}},call:async(y,f)=>{const g=zt(),k={};let _=0,h=0;const[,S]=await Promise.all([Promise.all(Object.entries(g).map(async([N,M])=>{var C,$,q,z;const I=performance.now(),K=M.defaultKey||await ua(a,M.id||N);if(!K){k[N]={groupName:M.groupName,platform:M.platformKey,status:"disabled",reason:M.disabledReason||"Sem chave ativa configurada"};return}try{const P=await m(`${at}/models`,K,1e4);if(P.status>=200&&P.status<300){const H=Array.isArray((C=P.json)==null?void 0:C.data)?P.json.data.length:0;k[N]={groupName:M.groupName,platform:M.platformKey,status:"operational",httpStatus:P.status,latencyMs:P.latencyMs,activeModels:H,defaultModel:M.defaultModel},_+=P.latencyMs,h++}else{const H=((q=($=P.json)==null?void 0:$.error)==null?void 0:q.message)||((z=P.json)==null?void 0:z.message)||`HTTP ${P.status}`;k[N]={groupName:M.groupName,platform:M.platformKey,status:"error",httpStatus:P.status,error:H,latencyMs:P.latencyMs}}}catch(P){const H=Math.round(performance.now()-I);k[N]={groupName:M.groupName,platform:M.platformKey,status:"offline",httpStatus:null,error:P?.message||String(P),latencyMs:H}}})),v()]),b=h>0,w=h>0?Math.round(_/h):null,x=h===Object.keys(g).length?"operational":h>0?"degraded":"outage";return JSON.stringify({gateway:"https://api.nexusmind.digital",transport:"ctx.host.request",online:b,status:x,protocol:"OpenAI-compatible /v1",measuredAt:new Date().toISOString(),averageLatencyMs:w,activeGroupsCount:`${h}/${Object.keys(g).length}`,groups:k,syncedWithHarness:!0,quota:S},null,2)}}),a.agents.addTool({name:"nexusmind_best_model",description:"Faz ping real em paralelo nos melhores candidatos do NexusMind para o tier solicitado ('tier1_fast' | 'tier2_balanced' | 'tier3_frontier' | 'reasoning' | 'decision') e retorna o melhor modelo online (capacidade + menor lat\xEAncia), evitando modelos :free inst\xE1veis por padr\xE3o.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado para a tarefa (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Lista de modelos em erro/rate-limit a excluir do ranking"},prefer_free:{type:"boolean",description:"Se true, restringe a candidatos FREE (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), evita modelos :free propensos a HTTP 429"},max_probes:{type:"number",description:"Quantidade m\xE1xima de modelos testados ao vivo (1..8, default: 5)"}}},call:async(y,f,g)=>{const k=await to(a,zt(),{tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free),avoid_free:g?.avoid_free!==!1,max_probes:typeof g?.max_probes=="number"?g.max_probes:void 0});return JSON.stringify(k,null,2)}}),a.agents.addTool({name:"nexusmind_apply_best_model",description:"Elege ao vivo o melhor modelo saud\xE1vel no NexusMind para o tier solicitado e atualiza automaticamente a configura\xE7\xE3o do agente alvo no Buzz Desktop via ctx.agents.save().",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz (ex: 'OrgFy Teo', 'OrgFy Val')"},tier:{type:"string",enum:["tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier desejado (default: 'tier2_balanced')"},exclude_models:{type:"array",items:{type:"string"},description:"Modelos a excluir do ranking (ex: modelo com 429)"},prefer_free:{type:"boolean",description:"Se true, prioriza modelos FREE (default: false)"}},required:["agente"]},call:async(y,f,g)=>{const k=await Di(a,zt(),{agente:String(g?.agente||""),tier:g?.tier,exclude_models:Array.isArray(g?.exclude_models)?g.exclude_models:void 0,prefer_free:!!(g!=null&&g.prefer_free)});return JSON.stringify(k,null,2)}}),a.agents.addTool({name:"nexusmind_model_ranking",description:"Retorna o ranking real de modelos do NexusMind Gateway combinando telemetria de uso real (nm_usage.json), lat\xEAncia, cache hit, custo e opcionalmente ping HTTP 200 ao vivo, persistindo o snapshot compartilhado em ~/.buzz/.scratch/nexusmind-model-ranking.json.",inputSchema:{type:"object",properties:{tier:{type:"string",enum:["geral","tier1_fast","tier2_balanced","tier3_frontier","reasoning","decision"],description:"Tier do ranking desejado (default: 'geral')"},live_probe:{type:"boolean",description:"Se true, faz ping HTTP 200 ao vivo nos top candidatos antes de ranquear (default: false)"},avoid_free:{type:"boolean",description:"Se true (padr\xE3o), penaliza modelos :free propensos a HTTP 429"},limit:{type:"number",description:"Quantidade de modelos retornados no ranking (default: 15)"}}},call:async(y,f,g)=>{const k=g?.tier||"geral",_=g?.avoid_free!==!1,h=Math.max(1,Math.min(50,Number(g?.limit||15))),S=await oa(a),b={},w=zt();if(g!=null&&g.live_probe){const C=await to(a,w,{tier:k==="geral"?"tier2_balanced":k,avoid_free:_,max_probes:6});for(const $ of C.ranking)b[$.model]={status:$.online?"ok":"error",latency:$.latencyMs??void 0,errorMsg:$.error}}let x=[];try{const C=localStorage.getItem("nexusmind_cached_models");C&&(x=JSON.parse(C))}catch{}const N=ba(),M=na({catalogModels:x,groups:w,usageByModel:S.byModel,usageSampleSize:S.sampleSize,liveProbes:b,tier:k,avoidFree:N.forceFree?!1:_,policy:N});return await hr(a,M),JSON.stringify({...M,models:M.models.slice(0,h)},null,2)}}),a.agents.addTool({name:"nexusmind_failover_agent",description:"Executa failover inteligente com Circuit Breaker e prote\xE7\xE3o estrita VIP: coloca o modelo que falhou em quarentena (TTL por classe de erro) e troca o agente para o melhor candidato saud\xE1vel do pool apropriado (Auto para workers, cadeia VIP para Iris/Conselho).",inputSchema:{type:"object",properties:{agente:{type:"string",description:"Nome ou key do agente alvo no Buzz"},erro:{type:"string",description:"Mensagem de erro observada (ex: weekly limit, 404, malformed_function_call, stream ended)"},wake:{type:"boolean",description:"Se true, acorda o agente ap\xF3s aplicar o novo modelo (default: true)"}},required:["agente"]},call:async(y,f,g)=>{const k=await oa(a);let _=[];try{const N=localStorage.getItem("nexusmind_cached_models");N&&(_=JSON.parse(N))}catch{}const h=Xt(),S=Pa(),b=zt(),w=na({catalogModels:_,groups:b,usageByModel:k.byModel,usageSampleSize:k.sampleSize,tier:"geral",policy:ba(),vipPolicy:h,qualityBench:S,quarantines:Rt()}),x=await ko(a,b,{agentKeyOrName:String(g?.agente||""),errorText:g!=null&&g.erro?String(g.erro):void 0,trigger:"tool",rankingSnapshot:w,vipPolicy:h,qualityBench:S,wakeAfter:g?.wake!==!1,notify:!0});return JSON.stringify(x,null,2)}}),a.agents.addTool({name:"nexusmind_quality_bench",description:"Roda sonda real de qualidade (Tool-Calling Fidelity + integridade de resposta + lat\xEAncia) nos modelos informados ou nos principais do cat\xE1logo, salvando o resultado em ~/.buzz/.scratch/nexusmind-quality-bench.json.",inputSchema:{type:"object",properties:{modelos:{type:"array",items:{type:"string"},description:"Lista opcional de modelos a testar"}}},call:async(y,f,g)=>{const k=zt(),_=Object.values(k),h=k.nexusmind_openai||_[0]||_n.nexusmind_openai,S=(Array.isArray(g?.modelos)&&g.modelos.length>0?g.modelos.map(String):_.filter(w=>w.enabled!==!1).map(w=>w.defaultModel)).slice(0,8).map(w=>({model:w,group:k[ca(w)[0]]||h})),b=await ro(a,S);return JSON.stringify({tested:S.length,results:b},null,2)}}),a.agents.addTool({name:"nexusmind_vip_policy",description:"Consulta ou atualiza a pol\xEDtica de prote\xE7\xE3o VIP (3 estados: auto | vip | blocked) e agentes protegidos (OrgFy Iris, Conselho).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["get","set_model_mode","toggle_vip_agent"],description:"A\xE7\xE3o (default: 'get')"},model:{type:"string",description:"ID do modelo quando action='set_model_mode'"},mode:{type:"string",enum:["auto","vip","blocked"],description:"Novo modo do modelo"},agent:{type:"string",description:"Nome do agente quando action='toggle_vip_agent'"}}},call:async(y,f,g)=>{let k=Xt();return g?.action==="set_model_mode"&&g!=null&&g.model&&g!=null&&g.mode?(k=Lo(k,String(g.model),g.mode),await eo(a,k)):g?.action==="toggle_vip_agent"&&g!=null&&g.agent&&(k=Eo(k,String(g.agent)),await eo(a,k)),JSON.stringify(k,null,2)}}),a.agents.addTool({name:"nexusmind_router_status",description:"Consulta sa\xFAde, m\xE9tricas reais (taxa de sucesso, hops, lat\xEAncia p50, circuitos abertos) ou reseta os Circuit Breakers do Roteador Local NexusMind (porta 4199).",inputSchema:{type:"object",properties:{action:{type:"string",enum:["status","metrics","reset_circuits"],description:"A\xE7\xE3o desejada (default: 'status')"}}},call:async(y,f,g)=>{const k=String(g?.action||"status");if(k==="reset_circuits")return JSON.stringify(await _i(a),null,2);if(k==="metrics")return JSON.stringify(await Ya(a),null,2);const[_,h]=await Promise.all([To(a),Ya(a)]);return JSON.stringify({health:_,metrics:h},null,2)}}),console.log("[NEXUSMIND] 9 agentTools + DecisionProvider registrados com sucesso no harness do Buzz.")}catch(y){console.warn("[NEXUSMIND] Falha ao registrar agentTools:",y)}}export{ja as ALL_USAGE_TREND_METRICS,Vd as ANTHROPIC_ONLY_CLAUDE,Hd as ANTIGRAVITY_ONLY_CLAUDE,qt as BRAND_DISPLAY_NAMES,_n as CANONICAL_GROUPS,ks as CATALOG_POLL_INTERVAL_MS,Pd as CATALOG_SCHEMA_VERSION,xs as CATALOG_STALE_MS,Il as CHANNEL_MONITOR_CACHE_PREFIX,Tl as CHANNEL_MONITOR_DEFAULT_BASE_URL,Ll as CHANNEL_MONITOR_RANGES,Fo as DECISION_CONTEXT_MAX_CHARS,os as DEFAULT_ACCOUNT_LABEL,mn as DEFAULT_MODELS_FILTER_STATE,Ir as DEFAULT_PAGE_SIZE,as as DEFAULT_TOKEN_LIFETIME_SEC,dl as DEFAULT_WORKSPACE_SECTION,Cl as FILTER_BAR_CSS,bl as FILTER_SEARCH_DEBOUNCE_MS,ct as GATEWAY_ANTHROPIC_BASE_URL,Ia as GATEWAY_GEMINI_NATIVE_BASE_URL,at as GATEWAY_OPENAI_BASE_URL,gi as GOOSE_MAX_MODELS_PER_GROUP,jp as GOOSE_SECRETS_MERGE_PY,kr as HOST_UI_AUDIT,Jo as ICON_ACTION_CSS,Rn as LOCAL_ROUTER_BASE_URL,ci as LOCAL_ROUTER_DEFAULT_BASE_URL,xn as LOCAL_ROUTER_PROVIDER_ID,Fu as MCP_EMPTY_HEALTH_MESSAGE,xt as MCP_SESSION_EXPIRED_MESSAGE,mo as MISSING_LOCAL_SECRET_WARNING,ed as MODELS_FILTERS_STORAGE_KEY,td as MODELS_METRICS_CACHE_TTL_MS,id as MODELS_SORT_OPTIONS,Zr as MODELS_TAB_BULK_ACTIONS,yd as MODELS_TAB_CSS,lr as MODEL_CATALOG_STORAGE_KEY,qo as NEXUSMIND_API_BASE_URL,fi as NEXUSMIND_AUTH_JSON_PATHS,On as NEXUSMIND_CACHE_PREFIX,is as NEXUSMIND_MCP_API_URL,Nu as NEXUSMIND_MCP_ENDPOINT,on as NEXUSMIND_RECHARGE_URL,ui as NEXUSMIND_THEME_CSS,es as OAUTH_TOKEN_URL,yr as OFFICIAL_ARTWORK,Gp as OFFICIAL_ENDPOINTS,jt as OVERVIEW_SEMANTIC_COLORS,Jl as OVERVIEW_TAB_CSS,xl as PAGE_SIZE_OPTIONS,ws as PI_RESTART_NOTICE,or as PLATFORM_PRESENTATION_MAP,ts as PROACTIVE_REFRESH_MARGIN_SEC,Bs as ROUTING_RANKING_CSS,un as ROUTING_SUBSECTIONS,Mo as SEMANTIC_HEX_ALLOWLIST,ea as SESSION_EXPIRED_MESSAGE,Gn as SESSION_FILE_PATHS,$a as SESSION_ID_PREFIX,Yt as UNATTRIBUTED_AGENT,Yr as USAGE_PERIOD_OPTIONS,Mi as VIP_TIER_GROUP_MAP,Id as VIRTUAL_TIER_SPECS,ir as accountGroupsToMap,Vr as aggregateMoneyDistribution,oo as aggregateUsageByAgent,ms as aggregateUsageLogsByApiKey,ps as aggregateUsageLogsByGroup,cs as aggregateUsageLogsByModel,Vp as apply,Di as applyBestModelToAgent,Ln as applyQuickVipPreset,Pi as applyVipLaddersToControlPlane,ys as buildAccountGroupsFromApi,pi as buildAuthEnvVars,Rl as buildChannelModelMatrixGrid,Ra as buildChannelMonitorQuery,Qo as buildDailyUsageCacheKey,bs as buildDynamicSyncProviders,Bp as buildGooseProviderConfigs,zs as buildGooseProvidersPayload,Hl as buildGroupHealthRows,na as buildModelRankingSnapshot,jd as buildPiCatalog,As as buildPiCatalogJson,Ud as buildRealPiCatalogModel,Bd as buildRouterCatalogProvider,Fd as buildThinkingLevelMapFromMetadata,ul as buildV3ShellTabs,Rd as buildVirtualTierEntries,wl as buildVisiblePageNumbers,vo as catalogGroupsToAccountGroups,fa as classifyGatewayError,md as classifyModelCostBucket,Ld as classifyModelType,Cp as clearModelsMetricsCache,Wr as computeAverageDailySpend,Gr as computeBalanceRunway,Ns as computeCatalogDiff,pr as computeCatalogHash,kl as computePagination,ao as computePercentile,yn as computePeriodDelta,Na as computeTodayDeltaVsAverage,Jr as countActiveSecondaryFacets,fn as countAgentsByModelFromSnapshot,Jn as createAccountSessionManager,zl as createAutopilotFailoverTabComponent,yl as createDevShowcaseTabComponent,Dn as createInitialResourceState,Pl as createLocalRouterTabComponent,$s as createModelCatalogService,Ks as createModelRankingTabComponent,bd as createModelsTabComponent,Qs as createNexusMindAgentsTabComponent,ga as createNexusMindApiClient,Ri as createNexusMindDecisionProvider,Tt as createNexusMindMcpClient,Yl as createOverviewTabComponent,Bl as createQualityTabComponent,Kl as createRoutingTabComponent,Tr as createTrendAreaChartComponent,vl as createTrendMultiplesChartComponent,$d as createUsageTabComponent,rl as deriveGatewayHealth,po as deriveProviderIdForGroup,Fa as detectHostBrandIcons,Yn as enumerateDateRange,ko as executeAgentFailover,io as extractAccountIdentity,qn as extractAgentFromSessionId,no as extractHttpStatusFromText,Md as extractModelStats,Nd as extractTrendPoints,$i as extractVipLaddersFromControlPlane,Dr as fetchChannelMonitorBundle,El as fetchChannelMonitorDimensions,Dl as fetchChannelMonitorErrors,Fl as fetchChannelMonitorMatrix,Fr as fetchChannelMonitorModels,Ol as fetchChannelMonitorSnapshot,li as fetchUsageAboveFold,ii as fetchUsageAboveFoldViaMcp,di as fetchUsageBelowFold,si as fetchUsageBelowFoldViaMcp,Tp as fetchUsageTabBundle,Ip as fetchUsageTabBundleViaMcp,qr as formatAvailabilityPct,Ca as formatBlockErrorMessage,Ms as formatCatalogDiffBanner,cn as formatCompactTokensPtBr,Sa as formatCurrencyPtBr,Ro as formatDataAge,jr as formatDayMonthLongPtBr,Ur as formatErrorRatePct,Mr as formatFailoverErrorDisplay,cd as formatHiddenDisabledNotice,Ht as formatIntegerPtBr,Mt as formatLatencyMs,pn as formatLatencyPtBr,Ul as formatMatrixChannelLabel,dd as formatModelCostPerMillionPtBr,ud as formatModelLatencyP50PtBr,ld as formatModelSpend30dPtBr,sd as formatModelUsageSubtext,So as formatPercentPtBr,ju as formatRateMultiplier,ln as formatRelativeAge,Fn as formatResourceStatusLabel,Bn as formatTelemetryErrorCause,gs as formatTruncationNotice,_t as formatUsageCostUsd,Co as formatUsageCountPtBr,wd as formatUsageDateTimeShort,ai as formatUsageDurationMs,ht as formatUsageErrorTag,Qt as formatUsageNumber,oi as formatUsagePeriodLabelPtBr,Wa as formatUsagePluralWord,At as formatUsageTokens,$r as formatUsdPtBr,Dt as getAccountSessionManager,Wd as getActiveAccountGroups,ur as getActiveCatalogSnapshot,zt as getActiveGroupsMap,Os as getCachedOfficialBrandSvg,mi as getGroupCatalog,za as getModelAccessMode,ca as getModelGroups,Xr as getModelsMetricsCacheEntry,rr as getOfflineFallbackGroups,co as getPlatformPresentation,uo as getTodayDateKey,Sd as groupUsageErrorsByStatus,aa as groupsWithModels,od as hasActiveModelsFilters,Gd as hydrateCanonicalGroupKeys,kt as inferCanonicalGroupForModel,Kp as inject,kn as isChatCatalogModel,hl as isDevShowcaseEnabled,jo as isLocalRouterTierModel,Uo as isMcpToken,ha as isMcpUnauthorizedError,Vt as isUsableApiKeySecret,Vi as isUsageLogError,Zt as isVipAgent,sr as loadAccountGroups,Gs as loadAgentUsage30dFromMcp,oa as loadGatewayUsageByModel,vs as loadLocalGroupHealth,Ql as loadOverviewData,va as loadPersistedAccountToken,_l as loadPersistedFilters,Rt as loadQuarantines,Li as loadVipLaddersFromControlPlane,Xt as loadVipPolicy,Ga as mapResourceStateToDataAge,Cd as mergeApiKeysWithUsage,ql as mergeModelsWithQualityBench,fo as modelsByGroup,Ua as nextTrendGradientId,Cs as normalizeMcpCatalogPayload,ss as normalizeMcpErrorMessage,It as normalizePlatformKey,Kr as normalizeTrendPoints,Zn as parseMcpToolResponse,Ti as parseVipLadderInput,hr as persistModelRankingSnapshot,ol as pickFailoverCandidate,hd as prepareModelsList,fr as priceOf,tl as quarantineModel,sa as rateToPercent,Ha as readAllLocalGroupKeys,ds as readCachedDailyUsageCurve,ip as readCachedOverviewSnapshot,ri as readCachedUsageTabBundle,Hn as readPrivateSessionFile,zr as releaseQuarantine,ll as renderAppShell,gl as renderAreaChart,nn as renderBarList,et as renderBrandIcon,xr as renderDataAge,Nt as renderEmptyState,Nl as renderFilterBar,il as renderGatewayHealthPill,ka as renderHorizontalBar,lt as renderIconAction,br as renderIconActionGroup,rn as renderKpiTile,qa as renderMetricChip,sl as renderNexusMindLogo,Ml as renderPaginationBar,jl as renderRoutingSubnav,ra as renderSkeleton,ml as renderSparkline,cl as renderStatusBorder,rs as resetAccountSessionManager,Vn as resolveAccountDisplayLabel,xa as resolveBrandFromModelOrPlatform,ua as resolveGroupKey,Ds as resolveHorizontalBarPct,Zo as resolveHostUI,kd as resolveLocalTimezone,Od as resolveModelApiOverride,pd as resolveModelCostPerMillionUsd,gd as resolveModelQualityInfo,fd as resolveModelRowStatus,Ed as resolvePiApiAndBaseUrl,ti as resolvePreviousUsagePeriodRange,Xi as resolveQualityProbeEndpoint,vn as resolveShortGroupLabel,Ka as resolveUsagePeriodRange,ro as runBatchQualityBench,Wn as runModelQualityProbe,ar as runWithConcurrencyLimit,Ye as sanitizeDisplayModelName,ad as sanitizeModelsFilterState,Sl as savePersistedFilters,Ei as saveVipLadderToControlPlane,eo as saveVipPolicy,nl as scanLiveAgentErrors,Do as scoreModelForTier,er as seedCachedDailyUsageCurve,to as selectBestModelByTier,Kd as selectTopGooseModelsByGroup,vi as setActiveAccountGroups,go as setActiveCatalogSnapshot,Lo as setModelAccessMode,rd as setModelsMetricsCacheEntry,Pt as shouldUseMcp,Oi as sliceDecisionContext,nr as slugifyGroupSegment,ei as toggleUsageTrendMetric,Eo as toggleVipAgent,Bi as unwrapApiEnvelope,Hr as wrapHostContextForChannelMonitor,Br as writeCachedOverviewSnapshot,Ko as writePrivateSessionData};
